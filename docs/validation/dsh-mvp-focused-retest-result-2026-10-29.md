# DSH Client MVP 集中复验结果（2026-10-29）

测试对象：`dsh-plugin/client.js`，SHA256 `2EA2956C6C15C6C81A567441D1D7E81C296CC9CE8265105B2494F8B00F8A88AE`（`npm run build:client` 生成，与清单一致）。

结论：**F1（嵌套支线无法创建）和 F2（暂停状态文案）已修复；本次清单 1–4 步全部通过，未发现新的失败。** 这是集中复验，不等同于重新执行完整的一次性验收；复杂 Markdown 的 `SOURCE_PROJECTION_MISMATCH` 仍是已知安全拒绝。

## 环境

- DSH `0.2.1-rc.3`；全新隔离 `DSH_HOME=D:\tmp\dsh-mvp2-home`；profile `mvp2`；端口 `33919`。
- 插件 link 到仓库 `dsh-plugin/`；构建后页面出现“对话结构”入口。
- 主线 Session：`session-fa9712a7-f0bb-485f-a5c2-038e64854a95`。
- 第一条支线 child：`session-ac478e76-90fd-423d-ac69-02aa30da5952`。
- 嵌套支线 child：`session-90aeb10d-73c5-49ab-8805-cd2060cd726a`。
- 平行支线 child：`session-3bbb521d-0864-4d1e-a988-6377eeea61ea`。
- Desktop profile 未修改，未改 ACL；测试结束已停止隔离服务并删除临时凭据。

## 1. 嵌套支线

在主线上选中“幂等键”（`原文 13–16`）创建第一条支线，进入其 child；在 child 的纯文本回答中选中“客户端的一次意图”：

- 选区映射：`原文 24–32`，节点 `14:assistant-step2:1`；
- Dock 同时显示 `返回原文` 和 `深入追问`（F1 修复），输入框同时存在：
  - `带回主线的一句结论（可留空并暂停）`
  - `对选中片段追问什么？`
- 输入“服务端为什么不能替客户端生成这个标识？”并点“深入追问”后：
  - 创建了嵌套 child `session-90aeb10d-73c5-49ab-8805-cd2060cd726a`；
  - 支线记录 `parentSessionId=session-ac478e76-90fd-423d-ac69-02aa30da5952`，即第一条子 Session；
  - `contextMode=forked-prefix`，`forkedAtSeq=21`；
  - 嵌套 Session 中出现真实模型回答（`assistant-step2:1`，约 1691 字）。

**结果：通过。**

## 2. 结构图与逐层返回

- 结构图展开后显示：
  - `幂等键` 下有 `客户端的一次意图`；
  - 嵌套节点在父支线下，父/子状态可见。
- 从嵌套 Session 点“返回原文”：
  - 回到第一条 child；
  - child 的聊天区出现卡片 `支线 · 客户端的一次意图 · 已暂停`；
  - 来源行 `14:assistant-step2:1` 的阅读位置：记录 `viewportOffset=402`，实际 `402`。
- 再从第一条 child 点“返回原文”：
  - 回到主线；
  - 主线聊天区出现卡片 `支线 · 幂等键 · 已暂停`；
  - 来源行 `14:assistant-step1:1` 的阅读位置：记录 `179`，实际 `179`；
  - 主线聊天区只有 `幂等键` 和 `游标分页` 两张卡片，没有嵌套卡片（未串位）。

**结果：通过。**

## 3. 暂停状态与重开

- 从“游标分页”创建平行支线；不填结论直接“返回原文”：
  - 卡片：`支线 · 游标分页 · 已暂停`；
  - 结构图：`游标分页 · 已暂停`；
  - localStorage：`status=paused`。
- 从结构图的“查看完整支线”重开：
  - Session 切换到 `session-3bbb521d-…`；
  - localStorage：`status=active`；
  - 结构图：`游标分页 · 进行中`。

**结果：通过（F2 修复）。**

## 4. 回归

- 主线上选中“幂等键”仍能建支线（`原文 13–16`），首条子 Session 前缀结束于“幂等键”，长度 16 字符，不含锚点后的“让服务端…”文字。
- 卡片可展开，点“打开完整支线”进入 `session-ac478e76-…`。
- 嵌套前缀结束于“客户端的一次意图”，长度 32 字符，不含锚点后文字。
- 平行支线前缀结束于“游标分页”，长度 82 字符，不含锚点后文字。

**结果：通过。**

## Token 与上下文长度记录

模型：`deepseek-flash`（provider `deepseek-official`；DSH UI 显示 DeepSeek-V4.1-Flash）。

读取位置：隔离 DSH 的 Session 事件日志 `D:\tmp\dsh-mvp2-home\sessions\...\session.v4.jsonl.zstd`，事件 `assistant/message.data.usage`；模型来自同日志的 `request/header.header.config`。UI 只显示累计用量，无法按请求拆分，因此未从 UI 估算。

| 请求 | Session / 事件 | 输入 Token | 输出 Token | cacheRead | cacheWrite | 总 Token |
|---|---|---:|---:|---:|---:|---:|
| 主线首问 | main `seq 19` | 1,381 | 322 | 8,576 | 0 | 10,279 |
| 第一条支线首问 | child1 `seq 19` | 1,549 | 2,610 | 8,448 | 0 | 12,607 |
| 第一条支线内的纯文本追问 | child1 `seq 28` | 220 | 1,477 | 12,416 | 0 | 14,113 |
| 嵌套支线首问 | nested `seq 30` | 153 | 2,010 | 12,544 | 0 | 14,707 |
| 平行支线首问 | parallel `seq 19` | 1,596 | 1,180 | 8,448 | 0 | 11,224 |

说明：

- 总 Token 为日志中的 `totalTokens`，包含 cacheRead；输入 Token 为日志的 `inputTokens`（不含 cacheRead）。
- 嵌套 Session 还继承父支线的 `seq 19` 历史（其 usage 是 fork 复制，不是一次新的模型请求），因此未计入“嵌套支线首问”。
- 本次实际模型请求共 5 次：主线 1、第一条支线首问 1、第一条支线追问 1、嵌套 1、平行 1。

各支线首条消息中的原回答前缀字符数：

| 支线 | 前缀字符数 | 前缀末尾 |
|---|---:|---|
| 幂等键 | 16 | `…在 REST API 中，幂等键` |
| 客户端的一次意图（嵌套） | 32 | `…它标记的是“客户端的一次意图` |
| 游标分页 | 82 | `…避免重复扣款或重复创建。游标分页` |

嵌套 Session 还包含从父支线 fork 继承的 16 字符前缀历史（`幂等键`），不是它自己的新首条消息。

## 未发现/未覆盖

- 本轮没有触发新的 `SOURCE_PROJECTION_MISMATCH`；复杂 Markdown 回答仍按已知边界安全拒绝，未重新统计其结构/频率。
- 未重新执行完整一次性验收的其他项（多根、复杂卡片、不同 Session 切换压力等）；本报告只对应集中复验清单 1–4 步。
- 嵌套支线的模型内部消息历史只核对了可见首条前缀，未检查模型实际收到的完整上下文。
- 未验证刷新/重启后的嵌套持久化；此前一次性验收已覆盖一级支线刷新/重启，本次未重复。

## 产物与清理

- 本记录不含 token、私人会话内容或完整侧边栏截图；会话只有公开技术问答。
- 隔离环境：`D:\tmp\dsh-mvp2-home`；profile `mvp2`；端口 `33919`。
- 测试结束已停止隔离 Web 服务、删除临时 `.credentials.yaml`、关闭测试标签页；Desktop profile 未修改，未改 ACL，C 盘工作区未新增。
