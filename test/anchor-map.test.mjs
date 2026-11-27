import assert from 'node:assert/strict';
import test from 'node:test';
import { fingerprintText, resolveRawAnchor, sourceRangeToRendered } from '../lib/anchor-map.mjs';

function input(renderedText, sourceText, start, end, overrides = {}) {
  const sourceRef = { sessionId: 'session-test', nodeKey: '14:assistant-step1:1',
    finalSeq: 19, messageId: 'message-test', digest: fingerprintText(sourceText) };
  return {
    candidate: { status: 'candidate', quote: renderedText.slice(start, end),
      start, end, nodeKey: sourceRef.nodeKey, sourceRef,
      digest: fingerprintText(renderedText), textLength: renderedText.length },
    renderedText, sourceText, sourceRef, ...overrides,
  };
}

function resolve(renderedText, sourceText, start, end) {
  return resolveRawAnchor(input(renderedText, sourceText, start, end));
}

test('maps contiguous visible text through Markdown and UTF-16 offsets', () => {
  assert.deepEqual(resolve('前文 核心 后文', '前文 **核心** 后文', 3, 5),
    { status: 'mapped', anchor: '核心', anchorStart: 5, anchorEnd: 7 });
  assert.equal(resolve('😀核心', '😀**核心**', 2, 4).anchorStart, 4);
});

test('maps exact repeated and overlapping selections by projected position', () => {
  assert.equal(resolve('核心 核心', '**核心** 核心', 0, 2).anchorStart, 2);
  assert.equal(resolve('核心 核心', '**核心** 核心', 3, 5).anchorStart, 7);
  assert.equal(resolve('aaaaa', 'aaaaa', 1, 4).anchorStart, 1);
  assert.equal(resolve('aaaaa', '**aaaaa**', 1, 4).anchorStart, 3);
});

test('maps headings, list text, code and repeated phrases without guessing by ordinal', () => {
  const rendered = '二分查找\n\n二分查找\n\nbinary_search\n\n再用 binary_search';
  const source = '# 二分查找\n\n- **二分查找**\n\n```python\nbinary_search\n```\n\n再用 binary_search';
  const first = rendered.indexOf('二分查找');
  const second = rendered.indexOf('二分查找', first + 1);
  const code = rendered.indexOf('binary_search');
  assert.equal(resolve(rendered, source, first, first + 4).anchorStart, source.indexOf('二分查找'));
  assert.equal(resolve(rendered, source, second, second + 4).anchorStart,
    source.indexOf('二分查找', source.indexOf('二分查找') + 1));
  assert.equal(resolve(rendered, source, code, code + 13).anchorStart, source.indexOf('binary_search'));
});

test('keeps paragraph breaks and code blank lines without counting fence lines', () => {
  const source = '先解释。\n\n```python\nreturn -1\n\n\nnums\n```\n\n继续解释。';
  const rendered = '先解释。\n\nreturn -1\n\n\nnums\n\n继续解释。';
  const start = rendered.indexOf('nums');
  assert.equal(resolve(rendered, source, start, start + 4).anchorStart,
    source.indexOf('nums'));
});

test('rejects hidden Markdown destinations and titles, even when quote is unique in raw source', () => {
  const link = '前文 [**核**心思想](https://x/核心思想) 后文';
  const visible = '前文 核心思想 后文';
  assert.notEqual(resolve(visible, link, 3, 7).status, 'mapped');
  assert.notEqual(resolve('前文核心思想后文', link, 2, 6).status, 'mapped');
  assert.notEqual(resolve('核心', '[**核**心](https://example.com "核心")', 0, 2).status, 'mapped');
  const source = '[查看](https://x/核心) 核心';
  assert.equal(resolve('查看 核心', source, 3, 5).anchorStart, source.lastIndexOf('核心'));
});

test('rejects HTML attributes and unsupported rendered syntax', () => {
  assert.equal(resolve('可见 核心 结束',
    '可见 <span title="核心">核</span><b>心</b> 结束', 3, 5).code,
  'SOURCE_PROJECTION_UNSUPPORTED');
});

test('rejects selections crossing Markdown markers and mismatched projections', () => {
  assert.equal(resolve('核心思想', '**核心**思想', 0, 4).code, 'SOURCE_NOT_FOUND');
  assert.equal(resolve('核心 核心', '**核心** 核心 多余', 0, 2).code,
    'SOURCE_PROJECTION_MISMATCH');
});

test('requires a matching source event and source text fingerprint', () => {
  const original = input('核心', '**核心**', 0, 2);
  assert.equal(resolveRawAnchor({ ...original, candidate: { ...original.candidate,
    sourceRef: undefined } }).code, 'SOURCE_VERSION_REQUIRED');
  assert.equal(resolveRawAnchor({ ...original, sourceRef: { ...original.sourceRef,
    finalSeq: 20 } }).code, 'SOURCE_VERSION_MISMATCH');
  assert.equal(resolveRawAnchor({ ...original, sourceText: '另一版本 **核心**' }).code,
    'SOURCE_STALE');
});

test('rejects stale or inconsistent rendered candidates', () => {
  const original = input('对', '对', 0, 1);
  assert.equal(resolveRawAnchor({ ...original, candidate: { ...original.candidate,
    quote: '错' } }).code, 'RENDERED_MISMATCH');
  assert.equal(resolveRawAnchor({ ...original, candidate: { ...original.candidate,
    digest: 'bad' } }).code, 'RENDERED_STALE');
  assert.equal(resolveRawAnchor({ ...original, candidate: { ...original.candidate,
    start: -1 } }).code, 'INVALID_CANDIDATE');
});

test('reverse-maps a stored raw range onto the same rendered characters', () => {
  const source = '前文 **核心** 后文';
  assert.deepEqual(sourceRangeToRendered({ sourceText: source, start: 5, end: 7 }),
    { status: 'mapped', renderedStart: 3, renderedEnd: 5, renderedText: '核心' });

  // Round trip: forward mapping a rendered selection, then reversing it, lands
  // back on the same rendered range.
  const rendered = '前文 核心 后文';
  const resolved = resolveRawAnchor(input(rendered, source, 3, 5));
  const back = sourceRangeToRendered({ sourceText: source,
    start: resolved.anchorStart, end: resolved.anchorEnd });
  assert.equal(back.status, 'mapped');
  assert.deepEqual([back.renderedStart, back.renderedEnd], [3, 5]);
});

test('reverse mapping keeps headings, lists, code and paragraph breaks aligned', () => {
  const source = '# 二分查找\n\n- **二分查找**\n\n```python\nbinary_search\n```\n\n再用 binary_search';
  const rendered = '二分查找\n\n二分查找\n\nbinary_search\n\n再用 binary_search';
  const heading = sourceRangeToRendered({ sourceText: source, start: 2, end: 6 });
  assert.deepEqual([heading.renderedStart, heading.renderedText], [0, '二分查找']);
  const boldStart = source.indexOf('**二分查找**') + 2;
  const bullet = sourceRangeToRendered({ sourceText: source, start: boldStart, end: boldStart + 4 });
  assert.equal(bullet.renderedStart, rendered.indexOf('二分查找', 1));
  const codeStart = source.indexOf('binary_search');
  const code = sourceRangeToRendered({ sourceText: source, start: codeStart, end: codeStart + 13 });
  assert.equal(code.renderedStart, rendered.indexOf('binary_search'));

  const paragraph = sourceRangeToRendered({ sourceText: 'a\n\nb', start: 0, end: 4 });
  assert.deepEqual([paragraph.renderedStart, paragraph.renderedEnd, paragraph.renderedText],
    [0, 4, 'a\n\nb']);
});

test('reverse mapping refuses syntax, hidden destinations and invalid ranges', () => {
  const bold = '**核心**思想';
  assert.equal(sourceRangeToRendered({ sourceText: bold, start: 0, end: 2 }).code,
    'SOURCE_NOT_FOUND');
  assert.equal(sourceRangeToRendered({ sourceText: bold, start: 2, end: 6 }).code,
    'SOURCE_NOT_FOUND');
  const link = '[查看](https://x/核心) 核心';
  assert.equal(sourceRangeToRendered({ sourceText: link,
    start: link.indexOf('https'), end: link.indexOf('https') + 5 }).code, 'SOURCE_NOT_FOUND');
  assert.equal(sourceRangeToRendered({ sourceText: '```py\nx\n```', start: 0, end: 3 }).code,
    'SOURCE_NOT_FOUND');
  assert.equal(sourceRangeToRendered({ sourceText: '核心', start: 0, end: 3 }).code,
    'INVALID_RANGE');
  assert.equal(sourceRangeToRendered({ sourceText: '核心', start: 1, end: 1 }).code,
    'INVALID_RANGE');
  assert.equal(sourceRangeToRendered({ sourceText: 1, start: 0, end: 1 }).code,
    'INVALID_RANGE');
  assert.equal(sourceRangeToRendered({ sourceText: '可见 <b>核心</b>',
    start: 0, end: 2 }).code, 'SOURCE_PROJECTION_UNSUPPORTED');
});
