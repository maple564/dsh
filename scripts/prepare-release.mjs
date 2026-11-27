import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, '../conversation-structure-public-preview'));
if (out === root || out.startsWith(root + path.sep)) throw new Error('Use a separate release directory outside the working checkout.');
await mkdir(out, { recursive: true });
if ((await readdir(out)).length) throw new Error('Release directory must be empty; no existing files will be overwritten.');
const version = '0.1.0-preview.1';
// Explicit allowlist: never copy data, internal handoffs, old ZIPs or private screenshots.
for (const name of ['lib', 'test', 'demo', 'dsh-plugin', '.dsh/skills/conversation-structure']) {
  await cp(path.join(root, name), path.join(out, name), { recursive: true });
}
await mkdir(path.join(out, 'scripts'));
for (const name of ['build-client.mjs', 'install-desktop.ps1']) {
  await cp(path.join(root, 'scripts', name), path.join(out, 'scripts', name));
}
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
manifest.version = version; manifest.license = 'MIT';
manifest.repository = { type: 'git', url: 'https://github.com/maple564/dsh.git' };
await writeFile(path.join(out, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
const pluginPath = path.join(out, 'dsh-plugin/package.json');
const plugin = JSON.parse(await readFile(pluginPath, 'utf8'));
plugin.version = version; plugin.license = 'MIT'; plugin.private = false;
plugin.repository = { ...manifest.repository, directory: 'dsh-plugin' };
plugin.files.push('LICENSE', 'README.md');
await writeFile(pluginPath, JSON.stringify(plugin, null, 2) + '\n');
await mkdir(path.join(out, 'docs/assets'), { recursive: true });
for (const [from, to] of Object.entries({
  'README.public.md': 'README.md', 'README.zh-CN.public.md': 'README.zh-CN.md',
  'INSTALL.md': 'docs/INSTALL.md', 'STATUS.md': 'docs/STATUS.md',
  'CHANGELOG.md': 'CHANGELOG.md', 'CONTRIBUTING.md': 'CONTRIBUTING.md',
  'overview.svg': 'docs/assets/overview.svg', 'SCREENSHOTS.md': 'docs/SCREENSHOTS.md',
  'assets/dsh-downloads.jpg': 'docs/assets/dsh-downloads.jpg',
  'assets/dsh-cotes.jpg': 'docs/assets/dsh-cotes.jpg', 'assets/dsh-angle.jpg': 'docs/assets/dsh-angle.jpg',
  'assets/dsh-history.jpg': 'docs/assets/dsh-history.jpg',
  'RECORDING.md': 'docs/RECORDING.md',
})) await cp(path.join(root, 'docs/release', from), path.join(out, to));
await cp(path.join(root, 'docs/release/validation'), path.join(out, 'docs/validation'), { recursive: true });
const license = `MIT License

Copyright (c) 2026 Conversation Structure contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
await writeFile(path.join(out, 'LICENSE'), license);
await writeFile(path.join(out, 'dsh-plugin/LICENSE'), license);
await writeFile(path.join(out, 'dsh-plugin/README.md'), '# Conversation Structure\n\nFollow the tangent. Keep your place.\n\nExperimental DSH plugin: selected-text follow-ups, topic branches, return cards and a navigable tree. Baseline tested on DSH 0.2.1-rc.3; latest additions await a full GUI pass. Branch associations use localStorage; complex Markdown may be rejected. See the source repository documentation for installation and limitations.\n');
await writeFile(path.join(out, '.gitignore'), '/data/\nnode_modules/\n.env*\n*.credentials*\n*.tmp\n*.log\n*.zip\n*.tgz\n');
await writeFile(path.join(out, '.gitattributes'), '* text=auto eol=lf\n');
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else files.push(path.relative(out, file).split(path.sep).join('/'));
  }
}
await walk(out);
const hashes = [];
for (const name of files.sort()) {
  const file = path.join(out, name);
  let bytes = await readFile(file);
  if (!name.endsWith('.jpg')) {
    bytes = Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'));
    await writeFile(file, bytes);
  }
  hashes.push(createHash('sha256').update(bytes).digest('hex') + '  ' + name);
}
await writeFile(path.join(out, 'SHA256SUMS.txt'), hashes.join('\n') + '\n');
console.log(JSON.stringify({ directory: out, version, files: files.length + 1 }));
