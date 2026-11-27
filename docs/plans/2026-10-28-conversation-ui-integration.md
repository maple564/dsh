# Conversation UI Integration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将现有状态原型接入 DSH 聊天 UI，先实现选区锚定的真实支线闭环，并为卡片、结构导航、返回位置恢复和摘要回填建立统一的数据关联。

**Architecture:** 采用 Client 插件 + Host 协调层 + 持久化侧车数据。Client 负责选区、卡片、导航和阅读位置；Host 负责分支会话创建、上下文构造、模型执行及状态更新；原始回答保持不变。首版以锚点旁折叠卡片为目标，优先使用 DSH 插件扩展点；若当前版本没有正式的消息级扩展位置，再评估最小 Client 扩展。

**Tech Stack:** DSH Desktop 0.2.1-rc.3（本机运行时记录），TypeScript/JavaScript DSH 插件 API，现有 Node.js 状态引擎，DSH Host 存储能力（若本机 profile 已挂载）。

---

### Task 1: 锁定本机 DSH 扩展接口

**Files:**
- Read: D:\DeepSeekHarness\resources\runtime\primary-runtime\runtime.json
- Read: DSH 本机 profile 的插件清单、依赖版本及插件类型声明（具体路径先从本机 DSH 配置定位）
- Reference: DSH ui-conversation、ui-chat、Session、Slots 和 Storage 官方接口文档

**Step 1: 核对运行时与插件版本**

确认 Desktop 运行时版本、ui-conversation、ui-chat、dsh-session、Agent Loop、Storage Domain 的实际版本。

**Step 2: 核对选区交互契约**

rc.3 未提供已确认的 selected-text interaction 专用 API。先选定 text selection fallback：在 Chat 渲染文本上监听 mouseup/mousedown 并读取 DOM Selection，限定 Assistant 消息行；社区 dsh-annotate 报告在 rc.1 使用此方式，但本项目仍需核验 rc.3 的行身份和选区范围。master 的 ctx.uiConversation.interactions 不可直接假设为 rc.3 能力。

**Step 3: 核对消息级渲染扩展**

本机插件开发说明支持通过 ctx.uiConversation.events.register() 注册 Chat 行定义，并按定义 kind 向 conversation.chat.node Slot 注册渲染器。继续核验自定义行能否从 Host 侧车取得分支关联并在侧车变化后刷新。普通插件不得通过追加新 Session event type 来触发 UI；若侧车到 Chat 行没有受支持的数据/更新通道，明确列出最小 Client 扩展点。

**Step 4: 核对 Host 能力与存储**

确认 Client 到 Host 的 Remote 路由、Session fork/prompt 生命周期，以及 storageDomain 后端是否在目标 profile 挂载。区分 storageDomain（外部持久状态）与 sessionProjections（从 Session 日志同步折叠、可经 wire.view 给 Client 的状态）；不能把二者当作可互换存储。

**Exit criteria:** 形成接口可用性表；任何没有本机声明或源码证据支持的 API 标为待验证，不进入实现假设。

### Task 2: 固定 UI 与状态引擎的数据契约

**Files:**
- Modify: D:\workspace\conversation-structure\lib\store.mjs（仅当接口映射确实需要）
- Modify: D:\workspace\conversation-structure\.dsh\skills\conversation-structure\scripts\state.mjs（仅当 Host 协调协议需要）
- Create: 插件侧的数据契约文档，路径在实现骨架确定后再定

**Step 1: 定义来源标识**

每个来源需保存 DSH session ID、稳定消息/事件身份、原文版本或内容摘要、锚点文本及其精确偏移；本地 sourceId 仅作为项目内部关联键。

**Step 2: 定义分支元数据**

保存 branch ID、父 branch ID、来源锚点、子 Session ID、状态、摘要、创建时间和 revision。UI 卡片、结构图和分支切换共用同一个 branch ID。

**Step 3: 定义阅读快照**

保存来源 Session、来源消息、锚点偏移、锚点相对视口位置，以及 scrollTop 作为回退值；窗口/布局变化后优先按消息与锚点恢复。

**Step 4: 定义一致性规则**

明确删除/不可见来源消息、来源答案变化、分支 Session 丢失、revision 冲突和旧数据升级的处理方式。不能映射到唯一原文锚点时必须拒绝创建或要求用户重新选择。

**Exit criteria:** UI 不生成第二套分支身份；状态数据能够从来源定位到唯一分支及其 Session。

### Task 3: 实现选区到原文锚点映射

**Files:**
- Create: Client 插件选区映射模块（具体路径按 DSH 插件骨架确定）
- Create: 对应的数据映射说明

**Step 1: 从官方交互注册中读取选区**

首选当前版本公开的专用选择 API（若核实存在）；否则评估插件级 mouseup/mousedown + DOM Selection fallback，限定在可识别的 Assistant Chat 行中。不得把 master 的新 API 当作 rc.3 能力，也不得仅凭选中文本内容推断来源消息。

**Step 2: 关联来源消息**

利用当前版本公开的消息身份或 renderer context 将 DOM Range 绑定到对应 Assistant 原文。禁止仅凭页面顺序猜测来源消息。

**Step 3: 映射渲染文本与原始文本**

建立 DOM 文本节点到原始 Assistant 文本的映射，处理 Markdown 渲染差异；首版对无法精确映射的结构明确提示，不静默创建错误锚点。

**Step 4: 构建可复核锚点**

提交原文片段、偏移、周边上下文及内容摘要给 Host；Host 再对照原始来源校验。重复片段应通过偏移和上下文消歧。

**Exit criteria:** 每个成功创建的分支都能回读相同的原文片段；映射失败有可见反馈。

### Task 4: 建立真实支线执行协调层

**Files:**
- Create: Host 插件分支协调服务（路径按 DSH bundle 结构确定）
- Modify: D:\workspace\conversation-structure\lib\store.mjs（将状态变更与 Session 身份关联）
- Modify: 插件 bundle 配置及依赖声明（确认当前 profile 能加载后再定）

**Step 1: 确认模型上下文边界**

Session fork 可以按包含式事件边界复制历史，但字符锚点可能落在 assistant/message 内部。surfaceOp replace 操作的是消息节点范围；rc.3 中 assistant/message 禁止 sourceEventSeqs，因此不能假定用普通 replace 就能替换或截短原回答。检查可复现的事件边界/显式上下文构造方案，并验证其模型实际可见历史；messageProjection 也需评估持久化、恢复及对原消息身份的影响，不预设其可用于裁剪支线上下文。

**Step 2: 设计分支创建调用**

Client 发出来源 Session、来源消息、锚点与用户问题；Host 校验来源、revision 和权限，再创建或恢复子 Session。

**Step 3: 调用 Agent Loop 执行问答**

Host 将子 Session 接入正式模型执行路径，流式结果进入子 Session；状态存储只记录关联和生命周期，不用预置答案冒充真实模型调用。

**Step 4: 实现暂停、恢复、解决和放弃映射**

每个动作更新 DSH Session 状态和项目状态时使用可重试、可识别的事务边界；冲突时刷新状态，不重复创建子会话。

**Exit criteria:** 项目状态中的 branch ID 与 DSH 子 Session 一一对应；模型可见上下文不包含锚点之后的回答或平行支线内容。

### Task 5: 实现分支卡片和结构导航

**Files:**
- Create: Client 插件入口/卡片/树视图组件（路径按 bundle 骨架确定）
- Modify: DSH Slot 注册模块
- Modify: D:\workspace\conversation-structure\README.md

**Step 1: 注册选区操作入口**

在精确选区上显示“深入探索”入口；点击后收集支线问题并展示锚点预览。

**Step 2: 渲染锚点关联卡片**

卡片展示锚点、支线问题、状态、摘要及展开/继续/返回操作；折叠状态和 UI 数据从统一分支记录读取。

**Step 3: 接入消息级持久化位置**

按本机插件开发契约注册 Chat event Definition 和 conversation.chat.node 视图，验证其能否以来源消息为位置，读取 Host 侧车里的 branch metadata，并在创建/解决分支后刷新。不得写入自定义 Session event 作为刷新信号。若插件不能通过公开数据源实现持久化关联，最小 Client 扩展目标是给 Assistant 消息提供正式 annotation/card slot 与可订阅的 per-session 元数据通道；侧栏可作调试面板，但不替代锚点旁卡片。

**Step 4: 实现结构导航**

以嵌套列表呈现主线、平行支线、嵌套分支及状态；点击节点调用统一的分支切换服务，树视图不拥有独立状态。

**Step 5: 将摘要带回来源位置**

解决分支后，在原回答附近显示可折叠摘要卡片；保持原回答字节内容不变。最终摘要目标仍是原回答锚点附近的持久化注记；若接口缺失，先记录并评估最小 Client 扩展，不把关联面板当作等价交付。

**Exit criteria:** 卡片、摘要和树视图在刷新后与持久化分支记录一致；不修改或重写原回答。

### Task 6: 实现返回位置恢复

**Files:**
- Create: Client 阅读位置捕获/恢复模块
- Modify: 卡片返回与分支切换调用

**Step 1: 捕获离开前位置**

保存 Session、来源消息、锚点和锚点相对视口位置，并记录辅助 scrollTop。

**Step 2: 返回时先恢复来源视图**

切回来源 Session/Chat 后，等目标消息加载和布局稳定，再定位消息及锚点。

**Step 3: 恢复锚点的视口位置**

优先使用 DSH 公开导航/scroll API；若只有内部 DOM 能力，作为兼容性风险单独评估，不在首版默认为稳定接口。

**Step 4: 突出返回断点**

短暂高亮锚点并把焦点交还原阅读位置；卡片展开或收起不得把视口强制拉到底部。

**Exit criteria:** 返回目标由消息与锚点确定，不依赖单独的旧 scrollTop 数值。

### Task 7: 用户主导的验收清单

**Files:**
- Create: D:\workspace\conversation-structure\docs\validation\ui-integration-checklist.md

**Step 1: 编程场景验收**

验证锚点映射、真实支线回答、锚点后内容隔离、摘要回填和返回阅读位置。

**Step 2: 平行与嵌套验收**

验证同一回答上的平行支线、支线内嵌套、暂停恢复和分支切换身份。

**Step 3: 持久化验收**

关闭并重开 DSH、切换 Session、展开/折叠卡片后检查 UI 与状态记录是否一致。

**Step 4: 跨领域验收**

在学习或研究场景验证工作流是否仍然通用。

**Owner:** Codex 可在用户授权后运行隔离的 DSH CLI/Web smoke，并记录可复核证据；涉及真实桌面会话、实际模型上下文和交互验收时，用户仍负责最终确认。任何无法观察到的 UI 或模型行为均不得记为通过。

---

## 实施边界

- 不修改 Windows ACL，不绕过 DSH 沙箱权限。
- 不提交 data/sessions/、data/requests/ 或包含私人侧栏标题的截图。
- 不将未确认的 DSH 内部 DOM 结构或当前 master 类型视为 0.2.1-rc.3 的稳定 API。
- 在上下文截断、消息级持久化 Slot、侧车存储三项接口边界核实前，不开始依赖它们的 UI 实现。
- 本计划本身不代表功能已经实现或验收通过。

## 本轮研究证据与版本边界（2026-10-28）

- 本机 resources/runtime/primary-runtime/runtime.json 明确标注 DSH Desktop 0.2.1-rc.3、Node 24.21.0；安装目录根部 version 文件的 44.7.0 是 Electron 版本，不是 DSH Desktop 版本。
- DSH 官方 dsh-v0.2.1-rc.3 的 ui-conversation README 没有列出 selected-text interaction 注册 API；当前 master README 已出现 ctx.uiConversation.interactions 相关能力。实现必须以 rc.3 本机声明为准，不能从 master 倒推可用性。
- rc.3 Slots 文档提供 conversation.chat.node 等渲染槽，但“将已知节点派发到 Slot”不等于外部插件能够注册新的 Conversation node kind、把节点数据持久化并插入任意原消息位置。
- Session 层按事件边界 fork，不提供在一条 assistant/message 中间按字符截断的保证。surface replace 是消息表面节点范围操作；assistant/message 不接受 sourceEventSeqs。任何上下文隔离方案都必须实证模型实际收到的消息历史。
- 公开来源：[rc.3 ui-conversation README](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.1-rc.3/packages/client/ui-conversation/README.md)、[rc.3 Slots 文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.1-rc.3/docs/subsystems/slots.md)、[rc.3 Session 文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.1-rc.3/docs/subsystems/session.md)、[当前 master ui-conversation README（仅用于识别版本差异）](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-conversation/README.md)。

只读检查本机 app.asar 后，确认内含的 @deepseek-ai/dsh-client-ui-conversation 版本为 0.2.1-rc.3；安装版 README 和 lib/client.js 未出现 ctx.uiConversation.interactions API 标识。package.json 指向 lib/types/index.d.ts，但本次检查的归档文件清单没有包含该类型声明文件。该证据说明不能直接按 master API 开发，但不排除其他正式入口或单独分发的开发声明。本轮未解包或改动安装文件。是否需要最小 Client 扩展、消息级持久化节点如何注册、profile 是否挂载持久化侧车存储，仍列为待核验项。

### 本机归档核验

- app.asar 中的 ui-conversation package.json 标记版本为 0.2.1-rc.3。
- 安装版 ui-conversation README 提到通过 events/views 注册目标 Definition；Slot 用于渲染其输出。README 与 lib/client.js 未出现 ctx.uiConversation.interactions；包清单引用的 lib/types/index.d.ts 未包含在本次读取到的归档清单中。
- 因此可以确认 API 与类型证据不足，不能确认“外部插件绝对不能实现选区交互”。下一步需查找 rc.3 对外开发包/插件模板和 Chat 节点扩展契约；若正式 API 不存在，再设计最小 Client 扩展。
- 核验方式：直接读取 app.asar 头部元数据及归档内特定文件到内存，没有解包到磁盘、修改安装文件或读取私人 Session 内容。

### 支线上下文方案（候选，待真实会话验收）

本机 0.2.1-rc.3 的 Session Controller 文档确认 session.fork 可用包含式 atSeq，也提供 session.prompt；Agent Loop 从 Session 派生的消息历史构造模型请求。候选数据流：

1. 锚点解析器确定来源 assistant/message 的事件身份与原始回答偏移。
2. Host 在该 assistant/message 事件之前 fork；子 Session 继承此前主线历史，不继承来源回答或任何平行支线。
3. Host 将“来源回答截至锚点结束处的原文前缀”作为明确标记的引用上下文，与用户问题一同提交给子 Session。
4. 支线答案写入子 Session；现有 store 记录来源、锚点、子 Session ID、状态与摘要关联。原始回答事件保持不变。

此方案不伪造 assistant/message，也不依赖 surface replace 截短回答。它把前缀作为支线 prompt 中的引用内容，而不是保持原来的 Assistant 消息角色；需由用户在真实 DSH 中核对模型实际收到的消息历史、上下文理解和 Session 生命周期。若语义或执行路径不满足要求，再评估正式的注入上下文机制或最小 Host 扩展。当前不实现，也不声称已经验收。

依据：本机 app.asar 内 @deepseek-ai/dsh-api-session-controller README 描述按 atSeq fork 与 prompt 接口；@deepseek-ai/dsh-agent-loop README 描述模型输入来自 Session 派生历史；官方 rc.3 Session 文档记录 Session 的 surface/message 投影边界。详见前述公开来源链接。

## 相关插件先例与适用边界（2026-10-28）

- dsh-annotate 展示了“从回答文字选区打开轻交互，再把引用作为结构化文本送入下一条消息”的插件级做法；其作者报告基于 rc.1 的 mouseup/mousedown 与 composer slot。它没有隔离 Session，也没有证明 DOM Selection 能稳定映射到 Markdown 字符偏移。[仓库讨论](https://github.com/deepseek-ai/deepseek-harness/discussions/9929)
- dsh-nested-followups 实现了整条 Assistant 回答事件边界上的真实子 Session、递归支线和树视图；README 验收版本为 DSH 0.1.0/0.1.1 系列，不能据此宣称与本机 0.2.1-rc.3 兼容。它的分支点是回答事件，不是回答中的任意文本片段。[项目 README](https://github.com/sluminositys/dsh-nested-followups)
- dsh-tree-view 提供树导航、版本切换、阅读路径和 sidecar 状态等交互先例；其 README 列出的端到端验收版本不包括 0.2.1-rc.3，且核心场景是整条消息编辑/版本分支。其自定义 message-tree/version 持久事件方案不能直接照搬到当前项目：rc.3 插件开发实践明确要求普通插件不要追加未知 Session event type。[项目 README](https://github.com/Rice00/dsh-tree-view)
- dsh-conversation-outline 展示了会话大纲、搜索、跳转和高亮，可作导航 UX 参考；它并不提供支线卡片或锚点关系。[项目 README](https://github.com/lzbaclz/dsh-conversation-outline)

因此，本项目的差异范围明确为：以选区中的精确片段作为 branch anchor；模型上下文必须排除锚点之后的原回答和兄弟支线；将分支结果作为可折叠注记返回到来源回答；提供与同一 branch ID 绑定的树导航。现成插件可参考交互和树布局，但没有证据表明有一个已验证插件覆盖这一整套契约。

### 关键持久化约束

rc.3 插件开发实践称 Session 日志是模型可见历史的事实来源，并明确不建议普通插件追加新的 Session event type；app.asar 中同时包含 session-projection 与 storage-domain。sessionProjections 由现有 Session 事件同步折叠，适合发布日志派生给 Client 的 JSON view；storageDomain 适合插件侧车状态，但目标 profile 的后端配置尚未核验。下一步必须把这两层的契约分别写清，并确认一个持久侧车变更如何触发锚点 Chat 行刷新；不能用未登记事件、假造消息或私有 DOM 插入替代这个机制。

### 隔离 DSH smoke（2026-10-28）

- 用户明确授权 Codex 调用 DSH 实测。测试使用临时 DSH_HOME 与 smoke profile，不打开或修改正式 DSH profile，不写项目 data/sessions，不改 Windows ACL。
- 本机 CLI D:\DeepSeekHarness\resources\runtime\cli\bin\dsh.cmd --version 返回 0.2.1-rc.3。隔离 profile 的 --dump-config 成功，并在合成配置中出现 @local/conversation-structure-probe，同时包含 session-projection、storage-json、storage-domain 插件条目。这仅证明 profile 配置合成接受该插件条目，不证明插件已在 renderer 中加载。
- dsh plugin add link:... 在沙箱中因创建 pnpm 项目符号链接返回 EPERM。为避免 ACL 或提权绕过，探针文件仅被手动复制到临时 profile 的 node_modules/@local/conversation-structure-probe，再在该临时 profile 的 cordis.patch.yml 增加一条插件记录。
- 复核发现此前的 `dsh --profile smoke web --port 33893` 用法错误：`web` 是 profile 名称，此处却被传作 smoke profile 的应用参数。因此没有监听端口不能用来判断 DSH Web 的启动能力。临时 CLI 进程已按命令行确认并停止。可见的 DSH Desktop 进程实际使用 `D:\ClaudeData\dsh\profiles\desktop`，不是临时 smoke profile；该 Desktop profile 未登记探针插件。
- 本轮结果：隔离 profile 配置合成 smoke 通过；插件 renderer 加载、选区、上下文隔离、卡片、导航、返回位置和摘要回填均未验证。不能将其写成 DSH 插件运行或端到端验收通过。
- 可继续的下一步：按 `dsh --profile smoke` 的真实应用参数启动隔离 Web，并检查 renderer；若要在现有 Desktop 窗口展示功能，需要把真正的 DSH UI 插件装入其 desktop profile 并重载。随后验证 Session fork/prompt 和模型可见上下文。

### 插件侧车与 Chat 行的候选实现切片（待运行验证）

1. 先做一个纯插件探针：在 settled Assistant 行注册一个按稳定来源身份匹配的 Chat node Definition，并在 conversation.chat.node 渲染一个测试组件；组件只显示来源消息标识和侧车读取状态。
2. Host 侧以 storageDomain 保存分支元数据；Host API 暴露按 Session/来源消息读取与订阅的通道。Conversation Definition 保持确定性，不在 Definition replay 中直接读取文件或可变外部状态。
3. 探针验证消息行定位、重载后的持久关联，以及侧车更新后的刷新。若其中任一环节没有受支持的数据和刷新接口，最小产品扩展需求收敛为 Assistant 行 annotation/card slot 加 per-session sidecar subscription；再决定是否需要修改 DSH Client。
4. 上述纯插件路径目前只是实现假设；本轮 CLI smoke 未到 renderer，因此没有验证它成立。

### 最新代码进度（2026-10-28）

- 项目内 `dsh-plugin/` 已包含可安装的 DSH Client bundle。此前隔离 DSH Web 真实聊天中，composer Slot 显示了项目插件的选区提示；这只验证了插件装载与 Slot 渲染。
- Client 选区代码现限定 `data-chat-flow-kind="assistant-step"` 且同一消息包装节点，保存 `data-chat-node-key`、`data-chat-anchor-key`、turn 及渲染文本偏移；监听 `selectionchange`、`mouseup`、`keyup` 并在卸载时清理。代码改动后未由 Codex 执行测试，按用户要求由用户验收。
- DOM 文本偏移不等于原始 Markdown 偏移。进入 `lib/store.mjs` 或 DSH Session 协调前，必须补齐唯一来源原文和字符映射；映射失败时拒绝创建分支。真实子 Session、卡片、结构图、阅读位置恢复和摘要回填仍未实现。
- 状态引擎 `enterBranch()` 已增加可选的 `anchorStart`，按 UTF-16 原文偏移核对完整锚点，供未来精确选区消歧；旧调用仍按唯一文字匹配。该字段不能接收当前插件显示的渲染文本偏移。新增对应自动化用例后，`npm test` 为 10 项通过；最新 DSH 选区代码仍待用户或指定测试方在 DSH 窗口验收。
- `demo/index.html` 现有可折叠对话树、节点内容预览、平行与嵌套支线导航、全部展开/收起、原回答旁的问答卡片。具体交互规则见 `docs/design/conversation-ui.md`。该演示使用示例回答，未接 DSH Session。
