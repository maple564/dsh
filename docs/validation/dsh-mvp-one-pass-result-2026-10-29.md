# DSH Client MVP 一次性验收结果（2026-10-29）

测试对象：`dsh-plugin/client.js`，SHA256 `9E2F24BE241EE6A96EF8C61B7034812B091F35E0B178D9B4D043074D76A66A0D`（由 `npm run build:client` 生成，与验收清单基线一致）。

结论：**主线和两条平行支线的主流程大部分通过；第 5 步“嵌套支线”被 UI 逻辑阻塞，不能通过验收；第 6/8 步有部分未覆盖。当前不能称为 MVP 已完成。**

## 环境

- DSH：`0.2.1-rc.3`；DSH Home：`D:\tmp\dsh-mvp-home`（全新隔离环境）；profile：`mvp`；端口 `33918`。
- Client 通过 `dsh plugin --profile mvp add link:D:\workspace\conversation-structure\dsh-plugin` 加载；页面出现“对话结构”入口。
- 主线 Session：`session-3385ddfc-8b9a-427c-baba-3d5252ef0767`。
- 第一条支线 child：`session-3ecf3d2a-989b-4a0e-a5a0-ac343ea85b23`。
- 第二条支线 child：`session-2dff20db-0a52-4735-9bed-269b1262c36c`。
- 支线关联保存在当前 origin 的 `localStorage` key `conversation-structure/branches/v1`；测试期间共有 2 条记录。
- 未修改 Desktop profile 或 Windows ACL。

## 逐步结果

| 步骤 | 结果 | 证据 |
|---|---|---|
| 1. 新建主线，让 AI 输出含“幂等键”和“游标分页”的已完成回答 | 通过 | 主回答节点 `14:assistant-step1:1`，`finalSeq=19`，`messageId=b2f1d941-9dd4-4955-9a2b-94834730f209`；回答为单文本块 |
| 2. 选中“幂等键”，显示原文偏移/消息键/事件版本，点“深入追问”创建子 Session | 通过 | Dock：`锚点候选：“幂等键” · 14:assistant-step1:1 · 原文 32–35 · 唯一`；title 含 `原文事件：19 / b2f1d941-…`；子 Session 首条消息的前缀结束于“幂等键”，没有锚点后的“让服务端…”文字；出现真实模型回答 |
| 3. 子 Session 追问一轮，输入结论并“返回原文”；卡片和预览、结论一致；点卡片进入完整子 Session | 通过 | 支线记录状态 `resolved`，`summary=幂等键定业务意图，请求指纹检测内容变化，两者缺一会误判。`；卡片 `支线 · 幂等键 · 已解决` 展开后包含问题、最后一条完整回答预览和“带回结论”；阅读位置恢复为行顶部相对滚动区 `179`（与记录的 `viewportOffset=179` 一致）；点“打开完整支线”进入 child |
| 4. 回主线，在“游标分页”建立平行支线；结构图两个支线都挂主线下，节点可切换 | 通过 | 第二条 anchor `原文 129–133`，`contextMode=source-prefix`；结构图显示 `幂等键 · 已解决` 和 `游标分页 · 进行中`；点击任一“查看完整支线”能切换标题到对应 Session |
| 5. 在第一条子 Session 的 Assistant 回答中再选片段，创建嵌套支线；结构图两级；逐层返回 | **失败（阻塞）** | 在第一条 child 的纯文本回答中选中“只有客户端才知道”，Dock 映射成功：`原文 12–20`（节点 `14:assistant-step3:1`，`finalSeq=37`，`messageId=5aff9cd3-54b0-4e28-8c01-084e66a2478e`），但 Dock 只显示 `支线来自：“幂等键”`、结论输入框和 `返回原文`；**没有“对选中片段追问什么？”输入框或“深入追问”按钮**，无法创建嵌套支线。结构图因此没有两级关系，“逐层返回”未执行 |
| 6. 未输入结论直接返回，状态“已暂停”，可从卡片/结构图重开；有结论显示“已解决” | 部分通过 | 第二条支线直接返回后：结构图 `游标分页 · 已暂停`，storage `status=paused`；卡片却显示 `支线 · 游标分页 · 可继续`，没有显示“已暂停”。从卡片点“打开完整支线”重开成功，storage 变回 `active`。第一条有结论支线显示“已解决” |
| 7. 刷新页面/重启隔离服务后，同一 profile 打开主线，卡片和结构图仍在，能进入原子 Session | 通过 | 刷新后 localStorage 有 2 条；卡片 `支线 · 幂等键 · 已解决`、`支线 · 游标分页 · 可继续` 和结构图仍在；重启隔离 Web 后同样；从卡片“打开完整支线”能进入 child |
| 8. 重复短语/粗体/代码块选区：可映射的定位正确；无法验证要明确拒绝，不得创建错误支线 | 部分通过 | 纯文本 child 回答中重复词“客户端”第 2 处：`原文 384–387 · 第 2/4 处`，映射正确。第一条 child 的复杂回答（含标题、列表、表格、代码块）中选粗体 `key 由客户端` 和代码 `idempotency`：均显示 `无法建立锚点：原文锚点无法确认（SOURCE_PROJECTION_MISMATCH）`，未创建支线；这两种形态的“可映射”未验证 |

## 失败与阻塞

### F1（阻塞）：子 Session 内无法创建嵌套支线

在 child Session 中，Dock 的 `BranchControls` 先判断当前 Session 是否已有支线记录：

- 有记录时直接返回“支线来自…”+结论输入框+“返回原文”；
- 只有没有记录时才继续渲染“对选中片段追问什么？”+“深入追问”。

因此任何由支线创建的子 Session 都只会显示返回 UI，即使选区已经 `mapped`。本次在 child 选中“只有客户端才知道”得到 `原文 12–20`，但页面输入框只有 `""` 和“带回主线的一句结论（可留空并暂停）”，没有追问输入框。

代码位置：`dsh-plugin/client.template.js:434-451`（`if (branch) { return ... }` 在 `if (selection?.status !== 'mapped') return null;` 之前）。生成的 `dsh-plugin/client.js` 同样包含该早返回。

影响：验收第 5 步无法执行；两级结构图、嵌套 fork 上下文和逐层返回均未验证。

### F2：暂停状态在卡片和结构图不一致

直接返回后，结构图显示 `已暂停`，但卡片 `BranchCards` 的状态文字只有两分支：

```js
branch.status === 'resolved' ? '已解决' : '可继续'
```

所以 `paused` 显示成“可继续”，与验收要求的“已暂停”不一致。功能上还可以从卡片重开，但状态表达不准确。

代码位置：`dsh-plugin/client.template.js:482-483`。

### F3：复杂 Markdown 子回答的选区被安全拒绝

第一条 child 的真实回答包含标题、列表、表格和 SQL 代码块；在其中选择粗体或代码片段都返回 `SOURCE_PROJECTION_MISMATCH`。这是安全拒绝，没有创建错误支线，但意味着**只有简单纯文本回答才能稳定作为嵌套来源**。MVP 已知边界是“已完成、单文本块且原文可精确映射”，本次该回答是单文本块但包含 v6 投影不支持的表格等结构，实际仍不可用。

## 通过的主流程细节

- 第一条支线：
  - `parentSessionId=session-3385…`，`parentNodeKey=14:assistant-step1:1`，`parentFinalSeq=19`；
  - `anchorStart=32`，`anchorEnd=35`，`contextMode=source-prefix`，`forkedAtSeq=0`；
  - child 首条用户消息只包含截至锚点的原回答前缀；后续追问一轮；`summary` 和 `answerPreview` 写入 localStorage；
  - 返回后卡片、结论和预览一致。
- 第二条支线：
  - `anchorStart=129`，`anchorEnd=133`，child `session-2dff20…`；
  - 直接返回后 `paused`；从卡片重开变 `active`。
- 结构图：
  - 根标题 `REST API 幂等键与游标分页`；
  - 两个一级支线，状态分别为“已解决”“进行中/已暂停”；
  - 点击“查看完整支线”切换 Session。
- 持久化：
  - 刷新页面、重启隔离服务后，`localStorage` 2 条记录、卡片和结构图均保留；
  - 从卡片和树都能进入 child。
- 控制台：重载页面时捕获不到异常或错误日志；流程中没有出现未预期的错误提示。选中 reasoning/粗体/代码等被拒绝时显示的是预期拒绝文案。

## 未执行 / 未验证

- 第 5 步要求的嵌套支线创建、两级结构图、forked-prefix 上下文、逐层返回和卡片不串位：被 F1 阻塞，**未执行**。
- 复杂 Markdown（表格、列表、代码围栏）在子 Session 中的可映射性：当前安全拒绝，未验证成功路径。
- 多个主线根、多个并行/嵌套卡片、切换 Session 后的卡片归属：本轮只有两个一级支线。
- 暂停后通过结构图重开（只验证了卡片重开）。
- 结论为空时的“暂停”状态在卡片上的准确文案（F2）。
- 真实子 Session 的模型上下文是否完全排除锚点后原回答：首条消息文本已核对前缀结束于锚点，但没有检查模型内部实际消息历史。

## 判断

MVP 的“选区映射 → 创建子 Session → 追问 → 返回/卡片 → 平行支线/结构图 → 刷新持久化”主路径基本跑通；但**嵌套支线无法创建**，这是验收清单的核心步骤之一，因此本轮不能通过“一次性验收”。暂停状态文案和复杂 Markdown 覆盖是次要但真实的问题。

## 产物与清理

- 本记录不含 token、私人会话或完整侧边栏截图；测试会话只有公开技术问答。
- 隔离环境：`D:\tmp\dsh-mvp-home`；profile `mvp`；端口 `33918`。
- 测试结束已停止隔离 Web 服务、删除临时 `.credentials.yaml`、关闭测试标签页；Desktop profile 未修改，未改 Windows ACL，C 盘工作区未新增。
