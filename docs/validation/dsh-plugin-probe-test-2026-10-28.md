# DSH 插件选区探针实测记录（2026-10-28）

测试对象：`dsh-plugin/client.js`，sha256 `cebcdb3da15e43c52309c8b11fa6d414fff5580616c25979586e6c3ebfd23491`，3593 bytes。这是交接时 Codex 在 2026-10-28 23:07:11 刚改过、尚未重新加载验证的版本；测试期间该文件又被并发更新，测试完成后仓库文件已恢复为上述 sha256 的同一内容（文件时间因此变为 23:17:37），测试侧没有在仓库保留插件代码修改。

测试者负责实测与反馈；本记录不修改插件代码。文末附一个未合入仓库的原型验证结果，供 Codex 参考。

## 环境与隔离措施

- DSH：`D:\DeepSeekHarness` 自带 CLI，`dsh --version` 返回 `0.2.1-rc.3`；安装目录根部 `version` 文件是 Electron 44.7.0，不是 DSH 版本。
- 隔离 `DSH_HOME`：`D:\tmp\dsh-home-cs`；profile：`cs-test`，从 shipped `web` 模板创建。
- profile bundles：`@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app`、`@local/conversation-structure-ui`。
- 插件以 link 方式安装：

  ```text
  dsh plugin --profile cs-test add link:D:\workspace\conversation-structure\dsh-plugin
  ```

  `--dump-config` 中出现 `id: conversation-structure-ui` / `name: '@local/conversation-structure-ui'`，同时存在 `session-projection`、`storage-json`、`storage-domain`。
- Web 启动：

  ```text
  DSH_HOME=D:\tmp\dsh-home-cs TEMP=D:\tmp\dsh-temp TMP=D:\tmp\dsh-temp \
  dsh --profile cs-test --no-open --host 127.0.0.1 --port 33917
  ```

  CLI 输出的一次性 URL token 只用于本机 CDP 导航，未写入本文件、截图或回复。
- 浏览器：Edge + CDP（独立 profile `D:\ClaudeData\cdp-profile`）。服务重启后复用同一个标签页，用 `Page.navigate` 打开新 token URL，不再新开标签页。
- 测试会话：`session-d960002a-e659-4415-b6fb-6440c72abb86`，含三条 Assistant 回答（长文本+代码块、单数字、列表）。会话数据在 `D:\tmp\dsh-home-cs`，不在仓库。
- 未修改用户 Desktop profile（`D:\ClaudeData\dsh\profiles\desktop` 文件时间保持 10-24/10-25），未改 Windows ACL。

### C 盘约束的处理

首次启动隔离 Web 时，DSH 按默认行为创建了空目录 `C:\Users\A\Documents\deepseek-harness\default-workspace`。发现后已停止服务、删除这两个空目录，并在临时 profile 的 `cordis.patch.yml` 中设置受支持的部署覆盖：

```yaml
- id: workspace-controller
  name: "@deepseek-ai/dsh-api-workspace-controller"
  config:
    documentsDirectory: "D:\\tmp\\dsh-home-cs\\documents"
```

之后默认工作区创建在 `D:\tmp\dsh-home-cs\documents\deepseek-harness\default-workspace`；同时把 DSH 进程的 `TEMP`/`TMP` 指到 `D:\tmp\dsh-temp`。DSH 自身仍可能在 `%TEMP%` 下产生 `dsh-acl-skill-*`、`dsh-spill-*` 等临时目录，这些是应用内部临时文件，未纳入仓库。

## 总体结论

**交接材料“选区捕获与 `data-chat-anchor-key` 映射未通过”在本环境未能复现。** 按最短步骤用真实鼠标拖选 Assistant 回答正文，Dock 会更新并显示消息身份和渲染位置。此前看到默认提示，更可能是选到了用户消息、思考过程、跨行选区，或页面加载的是旧 bundle；当前版本对这些情况一律静默回落到默认提示，看起来就像“没有捕获”。

已通过：插件加载与 Slot 渲染、真实鼠标选区捕获、回答正文的节点/锚点/turn 身份、刷新和服务重启后的键稳定性、粗体跨节点、重复短语的偏移读取、代码块和列表选区读取、引擎测试 9/9。

仍失败或未满足：

1. **思考过程被当作回答正文**（`data-chat-group-part="reasoning"` 未过滤）。
2. **拒绝时不显示原因**：用户消息、处理过程、跨消息、跨回答选区都只回到默认提示，没有“为什么不能建锚点”。
3. **重复短语没有唯一性提示**：三次“二分查找”都显示“消息已定位”，Dock 不显示出现次数或第几处。
4. **“渲染位置”不是可见文本偏移，更不是原始 Markdown 偏移**：段落、列表、代码块的偏移与 `innerText` 不一致；代码语言栏等界面文字也会被计入。
5. **渲染偏移不能传给 `lib/store.mjs` 的 `anchorStart`**：实测 `anchorStart=48` 被 `ANCHOR_MISMATCH` 拒绝，原始文本偏移 54 才通过。
6. 消息身份是 DSH DOM 投影键（如 `14:assistant-step1:1`），在本次刷新/重启中稳定，但尚未验证 compaction、fork、编辑或版本升级后的稳定性。

## 通过项

| # | 用例 | 操作 | Dock 实际显示 | 结论 |
|---|---|---|---|---|
| 1 | 插件加载 | 新建会话并收到回答 | `对话结构 选中 AI 回答中的文字以检查锚点` 出现在 composer 下方 | 通过 |
| 2 | 真实鼠标拖选回答正文 | 在回答段落上按下并拖过一段文字 | `锚点候选：“是每次取有序区” · 消息已定位 · 渲染位置 9–16` | 通过 |
| 3 | 单句/单词选区 | 选中加粗的“二分查找” | `锚点候选：“二分查找” · 消息已定位 · 渲染位置 0–4` | 通过 |
| 4 | 消息身份 | 查看 Dock 的 title | `消息：14:assistant-step1:1 / 14:assistant-step1:1 / turn 1` | 通过（存在 nodeKey、anchorKey、turn） |
| 5 | Markdown 粗体跨节点 | 从 `<strong>` 第 2 字选到后面普通文本第 6 字 | `锚点候选：“查找的核心思想是” · 消息已定位 · 渲染位置 2–10` | 通过（选区能跨节点） |
| 6 | 重复短语第 2 处 | 选中第 2 个“二分查找” | `锚点候选：“二分查找” · 消息已定位 · 渲染位置 48–52` | 部分通过（偏移可区分，但无唯一性提示） |
| 7 | 重复短语第 3 处 | 选中第 3 个“二分查找” | `… · 渲染位置 107–111` | 部分通过（同上） |
| 8 | 代码块选区 | 选中 `binary_search` | `锚点候选：“binary_search” · 消息已定位 · 渲染位置 181–194` | 通过（能读取；偏移语义见失败项） |
| 9 | 列表选区 | 选中第二个 `<li>`“归并排序” | `锚点候选：“归并排序” · 消息已定位 · 渲染位置 4–8` | 通过（能读取；偏移与可见文本差 1） |
| 10 | 刷新后键稳定 | `Page.reload` 后重读 | 仍为 `14:assistant-step1:1`、`14:assistant-step2:1`、`14:assistant-step3:1` | 通过（同一会话内） |
| 11 | 服务重启后键稳定 | 停止并重启 DSH Web，原标签页导航到新 token URL | 键同上；插件 Dock 正常加载；选区仍可用 | 通过（同一会话内） |
| 12 | 引擎测试 | `npm test` | `tests 9 / pass 9 / fail 0` | 通过 |

## 失败项与最短复现

### F1. 思考过程被接受为回答正文

复现：

1. 让回答包含 reasoning，展开“已完成 → 思考”。
2. 选中 reasoning 文本，例如 `simple explanation task`。

实际：

```text
锚点候选：“simple explanation task” · 消息已定位 · 渲染位置 18–41
```

Dock 没有说明这是 thinking，而不是 answer；`nodeKey` 与回答正文相同（`14:assistant-step1:1`），只有 `data-chat-group-part="reasoning"` 不同。若后续按 nodeKey 建支线，会把思考过程误当回答锚点。

### F2. 拒绝时没有原因

分别选中以下文字，Dock 都回到 `选中 AI 回答中的文字以检查锚点`，没有拒绝说明：

- 用户消息中的 `请用三句`；
- 处理过程标题中的 `已完成`；
- 从用户消息跨到 Assistant 回答的选区；
- 从第一条 Assistant 回答跨到第二条 Assistant 回答的选区。

实际没有“只能选 AI 回答”“跨消息不能映射”等可见反馈，测试者无法区分“没选中”与“被拒绝”。

### F3. 重复短语没有唯一性反馈

同一回答中“二分查找”出现 3 次。分别选第 1/2/3 次，Dock 都只显示“消息已定位 · 渲染位置 …”，没有出现次数、第几处或上下文提示。虽然偏移可以区分，但用户无法从 Dock 判断这个锚点在原文中是否唯一。

### F4. 渲染偏移与可见文本/原始 Markdown 都不一致

| 用例 | 可见文本中的下标（`innerText.indexOf`） | Dock 渲染位置 | 差异 |
|---|---|---|---|
| 第二段开头“前提是待查序列” | 138 | 137–144 | 差 1 |
| 代码 `binary_search` | 184 | 181–194 | 差 3 |
| 列表第二项“归并排序” | 5 | 4–8 | 差 1 |
| 整条回答 | 选区字符串 844 字 | 0–839 | 差 5 |

原因是插件用 `Range.toString()` 拼接文本节点：块级元素之间的换行、代码块语言栏 `python`、列表项目符号等是否计入，与 `innerText`/Markdown 源文本都不同。Dock 的“渲染位置”目前没有说明它是哪一种偏移。

### F5. 选区从代码语言栏开始时把界面文字计入锚点

复现：从代码块左上角 `python` 标签开头拖到代码 `def`。

实际：

```text
锚点候选：“pythondef” · 消息已定位 · 渲染位置 171–180
```

`pythondef` 不是回答内容；`python` 是代码块 UI 标签。锚点应拒绝或排除该标签。

### F6. 渲染偏移不能作为 `anchorStart`

`lib/store.mjs` 的 `findAnchor()` 要求 `anchorStart` 是 `source.text`（保存的原始 Assistant 文本）的 UTF-16 偏移，并校验 `source.text.slice(anchorStart, anchorStart + anchor.length) === anchor`。

用同一段真实回答的原始 Markdown（会话日志 seq 19，872 字）验证：

```text
rendered second REJECTED ANCHOR_MISMATCH
raw second ACCEPTED anchor.start=54
```

原始 Markdown 中“二分查找”出现位置是 `[2, 54, 117]`；Dock 渲染位置是 `[0, 48, 107]`。把 Dock 的 48 直接传给 `enterBranch({ anchorStart })` 会落在“选数据。”上，而不是第二个“二分查找”。代码 `binary_search` 也一样：原始 Markdown 下标 203，Dock 渲染位置 181。

**结论：Dock 的 `渲染位置` 只能用于观察和调试，不能传给状态引擎，也不能写进支线锚点。**

## 与交接记录的差异

- 交接记录第 6 条称“选择 Assistant 输出文字后，Dock 仍显示默认提示，选区捕获与消息身份映射未通过”。本次用 23:07 版本、真实鼠标拖选回答正文，Dock 正常显示“锚点候选 / 消息已定位 / 渲染位置”，消息身份也存在。该失败未能复现。
- 可能差异：此前选中的是用户消息、思考过程或跨行选区（这三种当前都会静默回落到默认提示），或浏览器加载的是旧 bundle。建议 Codex 在修复 F2 后重新核对这条记录。

## 未实现 / 未验收

- 渲染文本 → 原始 Markdown 字符偏移的唯一映射（重复文本、Markdown、跨节点）。
- 从选区调用 Host 创建子 Session、构造隔离上下文、执行真实模型回答。
- 持久化支线卡片、折叠/展开、摘要回填、结构树导航、暂停/恢复、阅读位置恢复。
- 刷新/切换 Session 后插件状态与 DSH Session 的一致性（本次只验证了 DOM 键稳定，尚无支线状态可核对）。
- 未把任何 UI 探针显示描述成“支线功能完成”。

## 给 Codex 的最小修复建议

1. **过滤 part**：`data-chat-group-part` 存在且不等于 `response` 时拒绝，特别是 `reasoning`。
2. **让拒绝可见**：区分 `idle` 与 `rejected`，在 Dock 显示具体原因（用户消息 / 处理过程 / 跨消息 / 界面元素 / 空白），不要一律回落到默认提示。
3. **定义一种可复核的偏移**：建议按“回答的规范渲染文本”计算，块级边界插入换行，排除代码语言栏、按钮、图标等 UI；在 Dock 和 title 里明确写“渲染文本偏移，未映射原文”。
4. **显示唯一性**：给出选区在回答中的出现次数与第几处，并附短前缀/后缀或内容指纹；重复时用偏移 + 上下文消歧。
5. **不要接 `anchorStart`**：在实现 Markdown → 原文偏移映射前，不把渲染偏移传给 `lib/store.mjs`。若确需保存，先把“渲染文本”作为该来源的 `source.text` 并保证同一规范化函数，否则会出现 `ANCHOR_MISMATCH`。
6. **保持兼容层标识**：`data-chat-flow-kind`、`data-chat-anchor-key`、`data-chat-node-key` 是 rc.3 的 DOM 实现细节；升级 DSH 后必须重新核对。已验证键在本次 reload 和两次服务重启后稳定，但未覆盖 compaction/fork/编辑。

## 附：未合入仓库的原型验证

为了确认上述失败项可以修复，测试侧在仓库外做了一个原型（`D:\tmp\cs-probe-improvements\client-improved-2026-10-28.js`，未合入 `dsh-plugin/`，仓库文件已恢复为 Codex 的 23:07 版本）。原型只改了 Client 探针，验证结果：

- `data-chat-group-part="reasoning"` 被拒绝，显示“选中的是思考过程，不是回答正文”。
- 用户消息、处理过程、跨消息、跨回答、代码语言栏边界均显示具体拒绝原因。
- 规范渲染文本偏移与 `innerText` 在段落/列表上一致：第二段“前提是待查序列”为 138–144，列表“归并排序”为 5–9；代码块排除 `python` 标签后 `binary_search` 为 177–190。
- 重复短语显示“第 2/3 处”，并附内容指纹；Dock 明确标注“未映射原文”。
- 仍未实现原始 Markdown 映射，因此原型同样不能直接触发支线创建。

原型仅用于验证修复方向，不代表已验收；最终实现仍由 Codex 决定。

## 测试产物与清理

- 本记录不包含 URL token、私人会话标题或截图。
- 隔离会话与 profile 位于 `D:\tmp\dsh-home-cs`；测试脚本位于 `D:\tmp\dsh-rc3-tools`；均未写入仓库。测试结束后已停止隔离 Web 服务，并删除临时 DSH_HOME 中从正式环境复制的 `.credentials.yaml`；profile 目录保留以便复跑时重新提供凭据。
- 引擎测试在 `D:\workspace\conversation-structure` 下运行，9/9 通过。
- 用户 Desktop profile 未修改；未执行 ACL 修复；仓库 `data/` 未新增测试会话。
