# Conversation Structure — 本地原型

**目标：缓解 AI 对话只能沿一条线不断追加的问题。** 用户在一个具体片段上进入独立支线，带上必要上下文，探索完以后回到原来的话题和位置。

产品方向是通用的对话结构层，不限定学习。学习、代码讨论、论文阅读、计划讨论都可能遇到上下文切换；先用真实对话验证“分支能否干净返回”，再决定首个用户群和交互形态。

## 核心模型

```text
主话题 ───────────────→ 继续主线
   └─[原文锚点]→ 支线 → 暂停 / 解决并带回结论 / 放弃
                    └─[原文锚点]→ 嵌套支线
```

核心是管理一次**上下文切换**：从哪里进入、支线继承什么、为什么返回、结束后带回什么。结构树作为首版的导航和收纳入口，与原聊天中的卡片配合使用。

## 当前原型做到什么

- DSH 项目级 Skill：[conversation-structure](.dsh/skills/conversation-structure/SKILL.md)，按具体对话决定是否开支线，遇到确实歧义时再询问。
- 本地 Node.js 状态引擎：锚点校验、父级上下文裁剪、嵌套路径、暂停 / 恢复 / 解决 / 放弃、原文段落回读、陈旧版本保护。
- `dsh-plugin/` 已有 DSH Client MVP 代码：选区映射原文、创建独立子 Session、追问、返回、可折叠卡片和结构树。2026-10-29 已在隔离 DSH 中完成一次性验收：主流程通过，但嵌套支线被 UI 逻辑阻塞，**验收未通过**；详见 [结果报告](docs/validation/dsh-mvp-one-pass-result-2026-10-29.md)。
- 上述嵌套入口和暂停卡片文案已修复；[集中复验](docs/validation/dsh-mvp-focused-retest-2026-10-29.md)及当前版[完整验收](docs/validation/dsh-mvp-final-acceptance-result-2026-10-31.md)均已在隔离 DSH 中执行，核心流程通过。
- 复验记录了 5 次请求的 input/cacheRead/output 用量；Token 指标口径与后续低风险对比方案见 [Token 优化方案](docs/design/token-optimization.md)。
- 支线内现有默认关闭的“精简上下文实验”开关；默认 fork 路径不变。已在隔离 DSH 完成一对 A/B：B 的 cacheRead 和总 Token 更低、回答无明显正确性下降，但 inputTokens 更高、回答更短，单对样本不足以推广；默认仍保留 fork。
- 同父支线同锚点的 A/B 对比步骤见 [Token 上下文实验清单](docs/validation/token-context-ab-test-2026-11-01.md)，结果见 [A/B 结果](docs/validation/token-context-ab-result-2026-11-01.md)。
- 插件视觉已调整为石墨灰与低饱和灰绿，并加入轻量展开/悬停/选区动效、减少动态效果支持和当前路径自动展开；映射成功时锚点提示会明确显示“已确认”。当前版在 DSH 界面复核通过，只有 reduced-motion 运行时切换未验证。
- 当前版完整验收已执行，结果见 [最终验收结果](docs/validation/dsh-mvp-final-acceptance-result-2026-10-31.md)：核心流程、嵌套、多主线隔离、刷新/重启、Token/上下文和主要视觉项通过；reduced-motion 运行时切换未验证。
- `lib/anchor-map.mjs` 提供原文偏移解析；`npm run build:client` 将其内联到插件 Client。无法完整重建可见文本时拒绝开支线。
- 对话文本和临时请求放在 `data/`，由 `.gitignore` 排除；不调用外部 API，不上传内容。
- 不要求课程主题；第一轮自用可从学习、编程或研究对话中选一个真实发生过插问的场景。

## 尚未实现

- DSH Client MVP 的当前版完整验收核心流程已通过；reduced-motion 的实际运行时切换仍未验证，复杂 Markdown 仍按安全拒绝处理。
- 插件的关联数据暂存当前浏览器 profile 的 `localStorage`，尚未与 `lib/store.mjs` 合并，也不会跨 profile 同步。DSH Skill 的实际加载和连续使用体验另待验证。
- 支线结论由用户手动输入一句摘要；尚未自动提取。子 Session 首条用户消息会显示上下文说明。只有已完成、可精确映射且只有一个文本块的回答可开支线。

因此这是验证数据模型和交互规则的原型，不是完成的对话管理产品，也未准备发布。

## 本机检查与试用

### 日常 DSH：新话题与片段追问（2026-11-05 更新）

结构图视觉更新：当前路径使用灰绿流动连线和箭头，当前节点有位置标记；其余支线静态展示。面板显示所在路径及一级支线数量，提供持久保存的动效开关；系统“减少动态效果”优先，保留静态高亮。流动仅表示查看位置，不表示模型正在生成。独立交互示意见 `demo/structure-flow-preview.html`（示例数据，不连接 DSH）。该视觉更新已构建并通过语法检查，尚未进行 DSH 视觉复验。

日常 Desktop profile 已链接本项目的 Client 插件。更新 Client 后，退出并重新打开 DSH 以加载新代码。总览入口为聊天界面右上角“展开结构图”，不是“轨迹”标签。

- **片段追问**：选中 AI 回答中的文字，填写追问后按 Enter 或点击“深入追问”。中文输入法确认候选词的 Enter 不会提交。
- **新话题支线**：点击输入框下方“新话题支线”，填写所属主线（例如“计算方法”）和新问题（例如“991CN X 怎么切换角度制”），按 Enter 或点击创建。无需文字锚点。在已有支线中可选择“主线下的平行支线”或“当前支线下的子话题”。
- 新话题使用空白子 Session，仅携带主线名称和本次问题；需要的条件请写进问题。它不会继承此前其他支线的回答。无可用来源消息时只能返回所属会话，不保证精确滚动位置。
- 结构图显示一级支线数量和当前分支标记。主线名称是插件内的结构名称，不会改写 DSH 会话标题。
- **旧 Skill 记录**：展开结构图中的“Skill 历史总览（只读）”，导入 `data/sessions/` 中的状态 JSON 或包含 `session`、`nodes` 的 `show` 结果。仅导入节点结构，不导入完整问答；原文件不变。不会凭本地节点 ID 创建或匹配 DSH 子 Session。

普通聊天框中的自然语言提问尚未被插件自动分类；新话题请通过上述入口创建。Skill 的本地工具新增 `topic` 操作，可在同一根节点下记录无文字锚点的话题，并输出完整节点树。两套存储尚未实现实时双向同步。历史上已经分开的 Skill 根节点不会自动合并。

本次构建与语法检查通过；已有状态/选区回归 17 项通过，另完成新话题平行关系、上下文隔离、暂停/恢复、嵌套锚点和 Enter/输入法处理的本地检查。尚未进行新版 DSH 交互验收。

要求 Node.js 22.19 或更新版本。在 PowerShell：

```powershell
cd D:\workspace\conversation-structure
npm test
```

### 可交互的本地界面演示

运行 `node demo/server.mjs`，然后在浏览器打开 `http://127.0.0.1:4173/`。选择 AI 回答中的一段文字，输入问题后开启支线；结构树支持展开/收起节点与子树、预览内容和切换到完整对话，原回答旁的卡片也可展开问答。可以暂停支线或带回一句结论。演示数据保存在 Git 忽略的 `data/demo/` 中，刷新页面后仍可查看。演示回答是纯文本，因此选区可直接得到原文偏移，重复短语也可准确定位。

这个界面直接调用现有 `lib/store.mjs` 保存锚点和分支状态。支线回答由演示服务器生成并明确标记，尚未调用 AI 模型，也未嵌入 DSH 聊天界面；它用于先核对交互和状态数据的对应关系。

### DSH 插件进度

`dsh-plugin/` 的选区探针此前已在隔离 DSH 0.2.1-rc.3 Web profile 复验。当前 MVP 代码在此基础上读取同一消息的原始 Markdown 与事件版本，精确映射后才允许建支线；它从来源回答之前的完整轮次 fork，或者在首轮新建 Session，并把截至锚点的原回答前缀与追问作为子 Session 的首条消息。返回时恢复来源消息的相对视口位置；来源回答的轮次末尾显示折叠卡片，卡片和右侧结构树可预览最后一条已完成的支线回答，点击可进入完整子 Session。2026-10-29 旧版 DSH 实测中，主线、两条平行支线、返回卡片和刷新/重启持久化通过，嵌套支线被 UI 早返回阻塞。当前代码已修复该阻塞和暂停卡片文案，并在隔离 DSH 集中复验中通过清单 1–4（嵌套创建、逐层返回、暂停/重开和回归），结果见 [集中复验结果](docs/validation/dsh-mvp-focused-retest-result-2026-10-29.md)。当前版完整验收也已执行，核心流程和多主线/嵌套/持久化通过，见 [最终验收结果](docs/validation/dsh-mvp-final-acceptance-result-2026-10-31.md)；reduced-motion 运行时未验证。选区读取仍依赖版本相关的 DOM 属性，必须在安装版更新后重新核对。

界面具体布局、树节点的展开/收起规则和返回行为见 [界面设计](docs/design/conversation-ui.md)。
MVP 新增流程只做一轮 DSH 验收，步骤见 [一次性验收清单](docs/validation/dsh-mvp-one-pass-acceptance-2026-10-29.md)，结果见 [一次性验收结果](docs/validation/dsh-mvp-one-pass-result-2026-10-29.md)。
当前修复版的最小复验范围及 Token 记录要求见 [集中复验清单](docs/validation/dsh-mvp-focused-retest-2026-10-29.md)，结果见 [集中复验结果](docs/validation/dsh-mvp-focused-retest-result-2026-10-29.md)。当前版完整验收清单见 [最终验收清单](docs/validation/dsh-mvp-final-acceptance-2026-10-31.md)，结果见 [最终验收结果](docs/validation/dsh-mvp-final-acceptance-result-2026-10-31.md)。

隔离 Web 对旧探针的实测记录（2026-10-28）见 [选区探针实测](docs/validation/dsh-plugin-probe-test-2026-10-28.md)。[v4 独立实测](docs/validation/anchor-map-v4-independent-test-2026-10-29.md)发现原文偏移可误指向隐藏 Markdown 语法；[v5 独立复测](docs/validation/anchor-map-v5-independent-retest-2026-10-29.md)确认该问题已安全拒绝，但真实 872/836 字回答因换行规则不一致而六处全部拒绝。仓库 v6 已按报告区分段落空行、围栏标记行和代码内部空行；用同一条隔离回答的本地夹具复核，六处都能定位，详见 [v6 本地验证](docs/validation/anchor-map-local-fix-2026-10-29-v6.md)。当前版完整 DSH 验收已通过核心流程，结果见 [最终验收结果](docs/validation/dsh-mvp-final-acceptance-result-2026-10-31.md)；旧版未通过报告仅作历史记录。

在 DSH 中把项目工作目录设为 `D:\workspace\conversation-structure`，然后新建对话或重启 DSH，让它加载项目级 `.dsh/skills/conversation-structure/SKILL.md`。首次试用请选一个真实对话：让主线先有一段完整回答，然后针对其中的片段提出需要独立展开的问题，最后要求返回，并检查它是否给出短结论和正确的原文段落。

## 本地状态工具

Skill 在调用状态工具时，先由 DSH 在 `data/requests/` 创建唯一 JSON 文件，再运行：

```powershell
node .dsh\skills\conversation-structure\scripts\state.mjs show data\requests\request.json
```

工具会读取并删除请求文件，响应为 JSON。不要把对话文本拼入命令行参数。每次状态修改传入最新的 `expectedRevision`；出现版本冲突时先重新读取状态。

`branch` 请求可选传入 `anchorStart`，表示锚点在已保存原始回答中的 **UTF-16 字符偏移**。传入时，状态引擎会核对该位置的原文与 `anchor` 完全一致，允许准确定位重复短语；未传入时仍要求锚点文字在来源回答中唯一。DSH 插件当前只知道渲染后选区的位置，必须先映射回原始回答，不能直接把渲染偏移作为 `anchorStart`。

`resolveRawAnchor({ candidate, renderedText, sourceText, sourceRef })` 是这一步的本地纯函数。`candidate.sourceRef` 与 `sourceRef` 必须一致，均包含 `sessionId`、`nodeKey`、`finalSeq`、`messageId` 和 `fingerprintText(sourceText)` 得到的 `digest`；解析器还会核对实际原文摘要。成功时返回原文 `anchorStart`，拒绝时附带代码。解析器先从支持的 Markdown 构建可见文本及源位置表，要求整段投影与 `renderedText` 完全相同；链接 URL/title 不会成为锚点，加粗重复短语可按位置映射，跨 Markdown 标记的选区仍拒绝。不支持的 Markdown/HTML 结构会保守拒绝，摘要只是变更检测，不是安全哈希。当前 Client 读取来源版本并调用解析器，纯文本回答的真实 DSH 选区已验证可用；复杂 Markdown 的投影仍可能安全拒绝。

## 目录

```text
.dsh/skills/conversation-structure/   DSH Skill 与本地命令入口
lib/store.mjs                         通用状态与分支逻辑
lib/anchor-map.mjs                    渲染选区到原文偏移的保守解析器
dsh-plugin/client.template.js         Client 源文件
dsh-plugin/client.js                  由 npm run build:client 生成的 DSH 加载文件
scripts/build-client.mjs              内联原文偏移解析器的构建脚本
test/store.test.mjs                   Node 内置测试
data/                                 本地会话与一次性请求（Git 忽略）
```

本地测试覆盖分支状态、锚点规则和 Client 模拟流程；当前版另有隔离 DSH 完整验收记录。复杂 Markdown 成功映射路径和 reduced-motion 运行时仍未验证。
