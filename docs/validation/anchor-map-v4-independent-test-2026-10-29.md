# v4 原文锚点解析独立实测记录（2026-10-29）

测试对象：`conversation-structure-claude-test-2026-10-28-v4.zip`，sha256 `0a3fd9372962552dabcac11a12ced8c378e8dd42a8ae0292f7e681630ab46d5d`，67772 bytes。

本记录只针对 ZIP 内的本地代码与隔离 DSH 回归，不表示真实支线功能已实现或验收。

## 1. ZIP 核对

解压到独立目录 `D:\tmp\v4-test-2026-10-29`，包内 27 个文件、156284 bytes。

| 要求 | 实际 | 结论 |
|---|---|---|
| 包含 `docs/validation/` 报告 | 包含 `anchor-map-local-test-2026-10-28-v4.md`、`dsh-plugin-probe-test-2026-10-28.md`、`dsh-plugin-probe-test-2026-10-28-v3.md`、`dsh-plugin-retest-2026-10-28.md` | 通过 |
| 包含 `lib/anchor-map.mjs` | 存在，2574 bytes | 通过 |
| 包含测试文件 | `test/anchor-map.test.mjs`、`test/store.test.mjs`、`test/plugin-probe.test.mjs` | 通过 |
| 不得包含 `data/` 私人会话 | ZIP 清单无 `data/`、无 `.credentials`、无 session 文件 | 通过 |

关键文件哈希：

| 文件 | sha256 |
|---|---|
| `lib/anchor-map.mjs` | `366ff164eef536bafd66e32d0bd4369e5dcf9b229c3329cb240861071b69d521` |
| `test/anchor-map.test.mjs` | `eb5249c9bf29737bfcb73931e8b06e0716d1afb8a3759dc6fde654c1595cbf55` |
| `lib/store.mjs` | `0103de244660c991f674f34e85393a5f184a1fd7d562c0e1b9398ea2ca4a6725` |
| `test/store.test.mjs` | `145458edef96b4bd499a716aaf42b57c42c1b38ebf201b3c70edce67f9ec42f6` |
| `test/plugin-probe.test.mjs` | `f53b2906755c9086ce8d06efcb15a9a35b78a6a8cdfdf4e5954cd278647215a5` |
| `dsh-plugin/client.js` | `8f215b4e4883973920a477e189d1918e503f2e5ddfca9de496c5fd0a6d6e7ce1` |

DSH 运行时：`0.2.1-rc.3`（Electron 44.7.0 shell）。测试主机 Node：`v26.8.1`。

## 2. npm test

在解压目录运行 `npm test`（Node v26.8.1）：

```text
tests 22 / pass 22 / fail 0 / cancelled 0 / skipped 0
```

新增 `anchor-map` 测试 5 项：普通 Markdown 偏移、相同文本的重复/重叠、上下文消歧、跨格式拒绝、过期/不一致候选拒绝。`plugin-probe` 5 项、`store` 12 项也全部通过。**预期基线 22/22 与实测一致。**

## 3. 通过项

### 3.1 `resolveRawAnchor()` 合成边界

| 用例 | 输入 | 结果 |
|---|---|---|
| 普通文字与 Markdown 偏移不同 | rendered `前文 核心 后文`，source `前文 **核心** 后文`，3–5 | `mapped anchorStart=5`，原文切片为 `核心` |
| `aaaaa` 中间的 `aaa` | rendered/source 均为 `aaaaa`，1–4 | `mapped anchorStart=1` |
| 同样选区但原文有加粗包裹 | rendered `aaaaa`，source `**aaaaa**`，1–4 | `mapped anchorStart=3` |
| 跨粗体标记 | rendered `核心思想`，source `**核心**思想`，0–4 | `rejected SOURCE_NOT_FOUND` |
| 上下文不足/重复无法消歧 | rendered `aaa aaa`，source `**aaa** aaa`，0–3 | `rejected SOURCE_AMBIGUOUS` |
| 候选内容过期 | candidate.digest 与 renderedText 不一致 | `rejected RENDERED_STALE` |
| 候选与渲染不一致 | quote/offset 与 renderedText 不匹配 | `rejected RENDERED_MISMATCH` |
| 非法边界/纯空白 | end 超出、负 start、空白 quote | `rejected INVALID_CANDIDATE` |
| UTF-16 代理对 | rendered `😀核心`，source `😀**核心**`，2–4 | `mapped anchorStart=4` |

### 3.2 真实 DSH 回答的唯一边界

用隔离 DSH 会话 `session-d960…` 的真实回答（原始 Markdown 872 字，渲染文本 836 字，`finalSeq=19`）验证：

- 第二段开头 `前提是待查序列必须`（rendered 138–147，唯一）→ `mapped anchorStart=152`，原文切片一致。
- 说明：当原文只有一处匹配时，`resolveRawAnchor` 可以直接映射，不依赖上下文比较。

### 3.3 DSH 界面回归

v4 `dsh-plugin/client.js` 与仓库 23:29 版相同（哈希 `8f215b…`）；本次未新增界面功能。隔离 profile `cs-v4` 回归：

| 操作 | 实际 Dock | 结论 |
|---|---|---|
| `aaaaa` 中选中间的 `aaa`（1–4） | `锚点候选：“aaa” · 14:assistant-step4:1 · 渲染文本 1–4 · 第 2/3 处 · 未映射原文` | 通过 |
| 选中 reasoning | `无法建立锚点：选中的是思考过程，不是回答正文` | 通过 |
| 选中代码 `binary_search` | `锚点候选：“binary_search” · 14:assistant-step1:1 · 渲染文本 177–190 · 第 1/3 处 · 未映射原文` | 通过 |
| 从代码语言标签开始选 | `无法建立锚点：选区包含无法映射的界面元素` | 通过 |

这些仍是选区探针，不是已创建支线；Dock 仍显示“未映射原文”。

## 4. 失败项

### F1（严重）：选区文字只在隐藏 Markdown 语法中连续出现时会误映射

最短复现：

```js
import { resolveRawAnchor } from './lib/anchor-map.mjs';

resolveRawAnchor({
  candidate: { status: 'candidate', quote: '核心思想', start: 2, end: 6 },
  renderedText: '前文核心思想后文',
  sourceText: '前文 [**核**心思想](https://x/核心思想) 后文',
});
```

实际返回：

```json
{
  "status": "mapped",
  "anchor": "核心思想",
  "anchorStart": 24,
  "anchorEnd": 28
}
```

`anchorStart=24` 落在链接 URL `https://x/核心思想` 内；可见文字 `核心思想` 在标签里被 `**核**心思想` 拆开，原文中并不连续。模块因为 `positions()` 只找到 URL 这一处连续匹配，且 `matches.length === 1` 时跳过上下文核对，直接返回了错误锚点。

同类可复现变体：

- HTML 属性：rendered `可见 核心 结束`，source `可见 <span title="核心">核</span><b>心</b> 结束`，3–5 → `mapped anchorStart=16`（落在 `title="核心"` 内）。
- Markdown 链接标题：rendered `核心`，source `[**核**心](https://example.com "核心")`，0–2 → `mapped anchorStart=30`（落在链接 title 内）。

期望：拒绝（`SOURCE_NOT_FOUND` 或 `SOURCE_AMBIGUOUS`），不能把不可见语法当作可见锚点。

### F2（功能限制）：真实 Markdown 中的重复短语大量保守拒绝

使用同一真实回答（`14:assistant-step1:1`，原始 872 字，渲染 836 字）：

| 短语 | 渲染偏移 | 结果 |
|---|---|---|
| `二分查找` 第 1/2/3 处 | 0–4 / 48–52 / 107–111 | 全部 `SOURCE_AMBIGUOUS` |
| `binary_search` 第 1 处 | 177–190 | `SOURCE_AMBIGUOUS` |
| `binary_search` 第 2 处 | 660–673 | `mapped anchorStart=686` |
| `binary_search` 第 3 处 | 696–709 | `SOURCE_AMBIGUOUS` |

最短合成复现：

```js
resolveRawAnchor({
  candidate: { status: 'candidate', quote: '核心', start: 0, end: 2 },
  renderedText: '核心 核心',
  sourceText: '**核心** 核心',
});
// => { status: 'rejected', code: 'SOURCE_AMBIGUOUS' }
```

可见的第一个“核心”确实对应原文 `**核心**`，但模块把渲染上下文与原始 Markdown 上下文逐字符比较；`**` 标记使前缀/后缀不等，三个候选全部失败。真实回答中的加粗“二分查找”因此一处也不能映射；代码块中只有远离围栏的第二处能映射。

这是**安全拒绝**（没有产生错误偏移），但不符合“重复短语能按偏移/序号定位”的使用预期。v4 本地记录已预告“重复短语周边上下文被 Markdown 标记打断时可能保守拒绝”，本轮确认影响范围较大。

### F3（未实现）：`sourceText` 的版本一致性不由模块校验

```js
resolveRawAnchor({
  candidate: { status: 'candidate', quote: '核心', start: 0, end: 2 },
  renderedText: '核心',
  sourceText: '另一版本的回答 核心 结束',
});
// => { status: 'mapped', anchorStart: 8 }
```

模块只校验 candidate 与 `renderedText`（digest/quote/offset），不接收也不校验 source 的版本标识；如果调用方拿错版本，且 quote 在旧原文中只出现一次，会静默映射到旧版本。函数文档要求调用方自行提供同一版本原文，但当前 API 无法阻止错误输入。

预期行为取决于产品决定：至少应让 candidate 携带 `finalSeq`/`messageId`，映射前由 Host 核对源版本；或在 `resolveRawAnchor` 输入中增加 source 指纹并显式拒绝不一致。

## 5. 未实现 / 未验证

- 隐藏语法（链接 URL、链接 title、HTML 属性等）不可见匹配的拒绝或 Markdown 源码映射（F1）。
- 真实 Markdown 重复短语的可用映射（F2），以及跨块边界上下文的规范化。
- `sourceText` 版本核验（F3）；当前只有 rendered candidate 的 digest 检查。
- `resolveRawAnchor()` 接入 DSH 插件/ Host；v4 Dock 仍只显示“未映射原文”，没有建支线。
- 真实子 Session、上下文裁剪、卡片、结构树、返回位置恢复、摘要回填。
- 运行中回答（无 `finalNode`）的选区、分页移出窗口后的旧消息、多 Session 同时打开、不同 DSH 版本下的兼容性。
- 未把 Dock 候选提示视为已创建支线。

## 6. 只读调查：nodeKey 能否取得原始 Markdown 和版本标识

**结论：当前 DSH 0.2.1-rc.3 可以，通过 Client 服务按 nodeKey 取得同一条 Assistant 回答的原始 Markdown 和版本标识；但 nodeKey 本身不是版本 ID，必须同时使用 `finalNode.seq` / `messageId`。** 该能力尚未接入插件。

### 6.1 运行时验证

在隔离 profile `cs-v4` 中临时加入一个只读诊断插件（`D:\tmp\cs-readout-probe`，不在仓库），从 composer Slot 读取：

```text
ctx.uiSession.current.getSnapshot().key
  -> session-d960…（隔离测试会话）

ctx.uiConversation.binding(sessionId)
  .target('chat').getSnapshot().nodes.get('14:assistant-step1:1')
  -> node
```

实际读取结果：

| nodeKey | node.id | status | blocks | finalNode.seq | messageId | 原始 Markdown 开头 |
|---|---|---|---|---|---|---|
| `14:assistant-step1:1` | `1:1` | settled | reasoning:1519 + text:872 | 19 | `9b711f6a-9d2d-4bbc-b3c3-fe12e8ef6261` | `**二分查找**的核心思想是…` |
| `14:assistant-step3:1` | `3:1` | settled | reasoning:601 + text:19 | 41 | `eba19f14-725a-4dca-8919-edc894dd7452` | `- 快速排序\n- 归并排序\n- 堆排序` |

- 原始文本长度与隔离会话日志中对应 `assistant/message` 的文本长度一致（872 / 19）。
- `finalNode.seq` 和 `messageId` 与会话日志 `assistant/message` 的 `seq`、`data.message.id` 完全一致（seq 19/41）。
- 刷新页面、重启隔离 DSH 服务后，nodeKey、seq、messageId 不变（同一会话、同一答案）。

### 6.2 接口与源码位置（rc.3）

- Client 服务：
  - `ctx.uiSession.current` 提供当前主 Session binding；`materialize()` 返回 `key: binding.sessionId`。源码：`dsh/node_modules/@deepseek-ai/dsh-client-ui-session/lib/client.js:801`、`:1012`、`:1025`。
  - `ctx.uiConversation.binding(sessionId)` 接受 Session id；`BoundConversation.target('chat')` 返回 Chat 目标源，`getSnapshot()` 的 `nodes` 是 Chat 节点 store。源码：`dsh-client-ui-conversation/lib/client.js:4078`（binding）、`:3935`（target）；`README.md:51` 记载 `binding(...).target(targetId)`。
  - Chat 节点数据：`chatNode()` 返回 `{key, kind, id, data}`；`projectAssistant()` 的 `data` 含 `status/turn/step/blocks/time/finalNode`；`finalNode` 含 `seq`、`messageId`、`blocks`。源码：`dsh-client-ui-chat/lib/client.js:7685`、`:8069`、`:8016`、`:8023`。
  - `blocks` 的 text 来自 `event.data.message.content`，保留原始 Markdown（`settleMessage`/`toAssistantBlock`）。源码：`dsh-client-ui-chat/lib/client.js:8002` 起、`toAssistantBlock` 约 `:7805`。
- nodeKey 的格式：
  - `conversationContextKey(kind, id)` 返回 `${kind.length}:${kind}${id}`；assistant-step 的 id 是 `${turn}:${step}`，所以 `14:assistant-step1:1` = 14 个字符的 `assistant-step` + `turn:step`。源码：`dsh-client-ui-conversation/lib/client.js:1745`；`dsh-client-ui-chat/lib/client.js:8098` 起。
  - 它标识“第几轮第几步的回答”，**不包含版本号**；同一 turn/step 重新生成时 key 可能不变，必须用 `finalNode.seq` / `messageId` 固定版本。
- Host 侧（源码级，未运行时验证）：
  - `ctx.sessionController.page(request, signal)` / `follow(...)` 返回带 `{ type: 'event', event: SessionWireEvent }` 的历史页/流；事件有 `seq` 和 `data.message.content`。源码：`dsh-api-session-controller/lib/index.js:1475`、`:1510`、`:3262`；README 的 history/follow/fork atSeq 段（`dsh-api-session-controller/README.md:30`、`:54`、`:63`）。
  - Chat 节点的 `finalNode.seq` 就是 `assistant/message` 的事件 seq，可用于 Host 历史页或 fork 边界；这条路径适合后续创建子 Session，但本轮未用 Host 插件实际调用验证。

### 6.3 集成注意

- **nodeKey 不是版本 ID**：Dock 的 candidate 目前只有 `nodeKey` 和 rendered digest，没有 `finalSeq`/`messageId`。接入时必须同时读取 Chat 节点（或 Host 事件），把版本标识带入候选，并在创建支线前核对版本。
- **只在 settled 回答上取原文**：`finalNode` 只在 `settled` 状态存在；运行中回答没有最终版本。
- **blocks 可能是多个**：有交错工具调用时 `blocks` 是 text/reasoning 序列；`resolveRawAnchor` 接收单一 `sourceText`，调用方必须先定义“回答正文”由哪些 text block 如何拼接。
- **快照窗口**：`target('chat')` 的 nodes 来自已加载的历史窗口；能选中说明该行已渲染/加载，但分页移出窗口的旧消息是否仍可读取未验证。
- `nodes.get(nodeKey)` 是当前构建的 Chat 视图快照结构，README 只明确记载 `binding(...).target(targetId)`；把 `nodes` store 当作正式插件契约前需向 DSH 版本确认。更受支持的路径是注册 `conversation.chat.node` 渲染器，读取渲染回调传入的 `owner.node.data`（`dsh-client-ui-chat/lib/client.js:3815`）。

## 7. 建议的最小修复方向

1. **隐藏语法误映射**：对唯一匹配也不能直接接受。至少拒绝落在 Markdown 链接 destination/title、HTML 属性、代码围栏 info string 等非可见语法的匹配；更完整方案是使用带源码位置的 Markdown 解析（token → 源区间）并验证候选的可见上下文。
2. **重复短语**：不要把“渲染上下文 == 原文上下文”当作唯一消歧条件；Markdown 标记会破坏它。可考虑把原文先做与渲染相同的规范化（保留源位置映射），或用候选的渲染偏移/出现序号 + 可验证的结构关系消歧；无法确认时继续拒绝，不能猜。
3. **版本**：candidate 增加 `finalSeq`/`messageId`；Host 在映射前核对同一会话、同一 turn/step、同一 `assistant/message` 事件；答案更新后返回明确的 stale/version 拒绝。
4. **测试**：把 F1 的链接/HTML 用例、F2 的真实加粗/代码重复用例加入 `test/anchor-map.test.mjs`；当前 22/22 没有覆盖这些真实形态。
5. **插件接线**：v4 Dock 仍只显示“未映射原文”；接入时先读 Chat 节点的 settled 原文和版本，再调用 `resolveRawAnchor`，最后才把 `anchorStart` 交给 `enterBranch`。

## 8. 测试产物与清理

- 本记录不含 URL token、私人会话标题或完整侧边栏截图；测试会话只有简短数学/列表内容。
- 解压目录 `D:\tmp\v4-test-2026-10-29`；临时诊断插件 `D:\tmp\cs-readout-probe`；隔离 profile `D:\tmp\dsh-home-cs\profiles\cs-v4`。
- 测试结束后已停止隔离 Web 服务、删除临时 DSH_HOME 中复制的 `.credentials.yaml`、关闭测试标签页；Desktop profile 未修改，未改 Windows ACL，仓库 `data/` 未新增会话。
