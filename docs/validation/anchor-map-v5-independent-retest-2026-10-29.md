# v5 原文锚点独立复测记录（2026-10-29）

测试对象：`conversation-structure-claude-test-2026-10-29-v5.zip`，sha256 `1c25ded9223c38dbc974574b8e8e037cce8462c6d73ef08b6e5f8b71a619e43d`，80857 bytes。

本记录只覆盖本地纯函数、隔离 DSH 读取和界面回归，不表示真实支线功能已实现或验收。

## 1. ZIP 核对与测试基线

解压到独立目录 `D:\tmp\v5-test-2026-10-29`，包内 30 个文件、184070 bytes。

| 要求 | 实际 | 结论 |
|---|---|---|
| `lib/anchor-map.mjs` | 存在，7051 bytes | 通过 |
| `test/anchor-map.test.mjs` | 存在，4566 bytes | 通过 |
| v4/v5 报告 | `docs/validation/anchor-map-v4-independent-test-2026-10-29.md`、`anchor-map-local-fix-2026-10-29-v5.md` 均在包内 | 通过 |
| `docs/validation/` | 包含 6 份记录 | 通过 |
| 无 `data/`、凭据、session | ZIP 清单无 `data/`、`.credentials`、session 文件 | 通过 |

关键文件 SHA256：

| 文件 | sha256 |
|---|---|
| `lib/anchor-map.mjs` | `e1c5639e39e817c5b729d794dc6c11a6831d5d3e2e971b7950458e92cfde8350` |
| `test/anchor-map.test.mjs` | `9e4b3096b52a81de82386fdecedb0b895bf7e6165c59c94cf9861c0b5cfbbb8f` |
| `lib/store.mjs` | `0103de244660c991f674f34e85393a5f184a1fd7d562c0e1b9398ea2ca4a6725` |
| `test/store.test.mjs` | `145458edef96b4bd499a716aaf42b57c42c1b38ebf201b3c70edce67f9ec42f6` |
| `test/plugin-probe.test.mjs` | `f53b2906755c9086ce8d06efcb15a9a35b78a6a8cdfdf4e5954cd278647215a5` |
| `dsh-plugin/client.js` | `8f215b4e4883973920a477e189d1918e503f2e5ddfca9de496c5fd0a6d6e7ce1`（与 v4 相同） |

`npm test`（Node `v26.8.1`）：

```text
tests 25 / pass 25 / fail 0 / cancelled 0 / skipped 0
```

预期基线 25/25 与实测一致。新增的 8 项 anchor-map 测试覆盖了 v4 的隐藏语法、重复词、标题/列表/代码、版本引用等合成用例。

## 2. 通过

### 2.1 F1：v4 三个隐藏语法反例全部被拒绝，未误映射

| v4 反例 | 实际结果 |
|---|---|
| 链接 URL，v4 原始字符串（rendered `前文核心思想后文`，source 含空格 + URL） | `SOURCE_PROJECTION_MISMATCH` |
| 链接 URL，投影文本对齐（rendered `前文 核心思想 后文`） | `SOURCE_NOT_FOUND` |
| 链接 title（`[**核**心](https://example.com "核心")`） | `SOURCE_NOT_FOUND` |
| HTML 属性（`<span title="核心">核</span><b>心</b>`） | `SOURCE_PROJECTION_UNSUPPORTED` |

没有任何一个返回 `mapped`。v5 的投影逻辑先排除链接 destination/title 和 HTML，再要求整个投影等于 renderedText；原 F1 的三个错误路径已被关闭。

正向对照：

- `[查看](https://x/核心) 核心`，选可见的第二个“核心” → `mapped anchorStart=19`，切片为可见的“核心”，不是 URL。
- `[核心](https://x/核心)`，选链接文字“核心” → `mapped anchorStart=1`，落在可见标签，不是 URL。

### 2.2 合成 Markdown 边界

| 用例 | 实际结果 |
|---|---|
| 普通加粗重复词：`核心 核心` / `**核心** 核心`，第 1/2 处 | `mapped 2` / `mapped 7` |
| `aaaaa` 中间的 `aaa`（1–4） | `mapped 1` |
| `**aaaaa**` 中的 `aaa`（1–4） | `mapped 3` |
| 标题 `# 标题` | `mapped 2` |
| 列表 `- 第一项` | `mapped 2` |
| 代码围栏 ```` ```python ```` | `mapped 10` |
| 粗体跨标记 `核心思想` / `**核心**思想` | `SOURCE_NOT_FOUND` |
| 投影不一致 `**核心** 核心 多余` | `SOURCE_PROJECTION_MISMATCH` |
| emoji 代理对 | `mapped 4` |

所有 `mapped` 的原文切片都与 quote 一致；跨格式边界和投影不一致均安全拒绝。

### 2.3 F3：版本引用

| 用例 | 实际结果 |
|---|---|
| 缺少 candidate.sourceRef | `SOURCE_VERSION_REQUIRED` |
| 缺少输入 sourceRef | `SOURCE_VERSION_REQUIRED` |
| `finalSeq` 不同 | `SOURCE_VERSION_MISMATCH` |
| `messageId` 不同 | `SOURCE_VERSION_MISMATCH` |
| candidate/input 的 digest 不一致 | `SOURCE_VERSION_MISMATCH` |
| 两个 sourceRef 使用同一个错误 digest，与 sourceText 不符 | `SOURCE_STALE` |
| sourceText 换成另一版本 | `SOURCE_STALE` |
| `nodeKey` 不同 | `SOURCE_VERSION_MISMATCH` |

F3 的拒绝路径均按预期工作。注意：如果 candidate.sourceRef 与输入 sourceRef 的 digest 不一致，返回的是 `SOURCE_VERSION_MISMATCH`；只有两边 digest 相同且都与 sourceText 不符时才返回 `SOURCE_STALE`。

### 2.4 真实列表回答

隔离 DSH 会话中的真实列表回答（`14:assistant-step3:1`，原始 19 字、渲染 13 字）：

| 选区 | renderedStart | 结果 |
|---|---|---|
| 快速排序 | 0–4 | `mapped anchorStart=2`，切片一致 |
| 归并排序 | 5–9 | `mapped anchorStart=9`，切片一致 |
| 堆排序 | 10–13 | `mapped anchorStart=16`，切片一致 |

### 2.5 DSH UI 回归

v5 的 `dsh-plugin/client.js` 与 v4 哈希相同，界面代码未改。隔离 profile 中选中回答正文仍显示：

```text
锚点候选：“二分查找” · 14:assistant-step1:1 · 渲染文本 0–4 · 第 1/3 处 · 未映射原文
```

Dock 没有显示已创建支线，插件仍未调用 `resolveRawAnchor()`。本次没有把纯函数通过记成 DSH 支线功能通过。

## 3. 误映射

**本轮未发现 v5 的误映射。** v4 F1 的链接 URL、链接 title、HTML 属性三个反例均被拒绝；正向链接用例只映射到可见文字，不映射 URL。未出现返回 `mapped` 的隐藏语法候选。

尚未覆盖的隐藏语法类型：引用式链接、Setext 标题、表格、脚注、HTML 实体、自动链接等。当前实现大多会因投影不支持而安全拒绝，但本轮没有逐个构造实测；不应据此宣称所有隐藏语法都已覆盖。

## 4. 保守拒绝（安全但影响真实使用）

### F2 真实 872/836 字回答：全部 `SOURCE_PROJECTION_MISMATCH`

用隔离 DSH 真实回答 `14:assistant-step1:1`（原始 Markdown 872 字，探针规范渲染文本 836 字，`finalSeq=19`）逐项复测：

| 选区 | renderedStart–end | 结果 |
|---|---|---|
| `二分查找` 第 1 处 | 0–4 | `SOURCE_PROJECTION_MISMATCH` |
| `二分查找` 第 2 处 | 48–52 | `SOURCE_PROJECTION_MISMATCH` |
| `二分查找` 第 3 处 | 107–111 | `SOURCE_PROJECTION_MISMATCH` |
| `binary_search` 第 1 处 | 177–190 | `SOURCE_PROJECTION_MISMATCH` |
| `binary_search` 第 2 处 | 660–673 | `SOURCE_PROJECTION_MISMATCH` |
| `binary_search` 第 3 处 | 696–709 | `SOURCE_PROJECTION_MISMATCH` |

即 **v5 对这条真实回答的覆盖率为 0**。这是安全拒绝，不是误映射，但 F2 的“真实重复短语恢复”没有达成。

根因（用仓库外临时复制的 `projectSource` 定位，未改仓库）：

1. `lib/anchor-map.mjs:130` 的注释假设“探针规范文本在块之间只有一个换行”；实际探针规范文本在段落/代码块之间有**两个换行**（空行）。
   - 真实 rendered 在索引 137 处是 `…有序性。\n\n前提是…`；
   - v5 投影是 `…有序性。\n前提是…`；
   - 投影 831 字 vs rendered 836 字。
2. 简单保留空行后，投影 838 字 vs rendered 836 字：代码围栏行又额外产生一个换行，代码前出现 `\n\n\n` 而 rendered 是 `\n\n`。
3. 改成“最多两个连续换行”后，投影 835 字 vs rendered 836 字：代码块内部的空行被压掉一个（真实代码在 `return -1` 与 `nums` 之间有三个换行，rendered 保留三个）。

因此单一全局换行策略无法匹配探针的规范文本。需要区分块间分隔（两个换行）、代码围栏行（不额外计换行）和代码块内部（原样保留），或者让探针/解析器共享同一规范化函数。

### 其它潜在保守拒绝

当前 `projectSource` 只覆盖标题、列表、代码围栏、粗体/斜体/删除线、链接标签和行内代码；以下结构未验证，预计会安全拒绝或投影不一致：

- 表格、引用式链接、脚注、Setext 标题、水平线；
- HTML 实体、自动链接、图片；
- 嵌套列表/多层引用、软换行风格差异；
- 代码围栏内部空白与不同渲染器的差异。

这些拒绝不会写错锚点，但会降低真实回答的可用覆盖率；应单独统计，不要把 25/25 合成测试当成真实覆盖率。

## 5. 未实现 / 未验证

- 插件仍未读取 Chat 节点的 `finalNode.seq` / `messageId`，也没有调用 `resolveRawAnchor()`；Dock 仍显示“未映射原文”。
- 真实 872/836 字回答的投影/映射未修复（F2 覆盖率 0）。
- 未把映射结果交给状态引擎，未创建真实子 Session、卡片、结构树、返回位置或摘要回填。
- 运行中回答、分页移出窗口的旧消息、多 Session、不同 DSH 版本的兼容性未验证。
- 复杂 Markdown（表格、引用式链接、HTML 实体等）未逐项验证。
- 未修改 Desktop profile 或 Windows ACL。

## 6. 修复建议

1. **统一规范文本定义**：让 `projectSource` 和探针的 `buildCanonical` 使用同一规则，或把探针规范文本作为输入传给解析器；至少做到：
   - 块之间保留探针实际使用的空行（两个换行）；
   - 代码围栏标记行本身不产生额外换行；
   - 代码块内部换行原样保留。
2. **加入真实回归夹具**：把本次 872/836 字的原始 Markdown + 探针规范文本 + 三处 `二分查找`/`binary_search` 作为测试数据；当前 25/25 全是合成文本，未覆盖真实空行/围栏差异。
3. **保持安全拒绝**：在投影未完全匹配前继续返回 `SOURCE_PROJECTION_MISMATCH`，不能把近似匹配当作可映射；尤其不能退回“原文唯一出现就接受”的规则。
4. **版本接线**：在选区形成时从 Chat 节点读取 `finalNode.seq`/`messageId`/原文摘要，形成 candidate.sourceRef；Host 映射前核对同一 Session、nodeKey、seq、messageId，再调用解析器。
5. **补充真实结构测试**：表格、引用式链接、Setext 标题、HTML 实体等，确认是安全拒绝还是可支持；报告覆盖率而不是只报 25/25。

## 7. 测试产物与清理

- 本记录不含 token、私人对话或完整侧边栏截图；测试会话只有简短数学/列表内容。
- 解压目录 `D:\tmp\v5-test-2026-10-29`；真实数据夹具 `D:\tmp\v5-real.json`、`D:\tmp\v5-real-step3.json`；临时诊断插件 `D:\tmp\cs-readout-probe`；隔离 profile `D:\tmp\dsh-home-cs\profiles\cs-v4`。
- 测试结束已停止隔离 Web 服务、删除临时 DSH_HOME 中的 `.credentials.yaml`、关闭测试标签页；Desktop profile 未修改，C 盘工作区未新增。
