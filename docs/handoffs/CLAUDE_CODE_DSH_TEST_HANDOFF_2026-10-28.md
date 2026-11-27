# Claude Code 接手说明：Conversation Structure / DSH UI 测试

> 本文保留初次隔离 Web 测试时的历史状态。后续 v3 及仓库 23:29 版实测见 `docs/validation/dsh-plugin-probe-test-2026-10-28-v3.md`；当前原文偏移模块仍未接入 DSH，见 `HANDOFF.md` 和 `README.md`。

## 交接目标

请在 `D:\workspace\conversation-structure` 中负责 DSH 实测与问题反馈。Codex 继续完善项目代码；测试侧请重点检查当前插件的选区捕获、Assistant 消息身份和渲染位置，并记录可复核的失败现象。用户已授权调用 DSH 实测；请优先使用隔离的 DSH profile，不要未经备份直接修改用户的 Desktop profile。

## 当前工程状态

- `lib/store.mjs` 是已有本地分支状态引擎，负责锚点校验、祖先上下文裁剪、分支状态和 revision。它不调用模型。
- `dsh-plugin/` 是刚加入的 DSH Client 插件骨架。`package.json`、`client.js`、`cordis.patch.yml` 和本地化元数据已建立。
- `dsh-plugin/client.js` 当前通过 `conversation.composer.dock` 显示“对话结构”提示。最新代码限定同一 `assistant-step` 消息，读取 `data-chat-node-key`、`data-chat-anchor-key`、turn 和渲染文本偏移；这次改动尚未由 Codex 重新加载验证。
- `lib/store.mjs` 的 `enterBranch()` 现在可选接收 `anchorStart`，按已保存原文的 UTF-16 偏移校验锚点，供重复短语消歧。插件中的渲染偏移不能直接传给该参数。
- `demo/` 是独立本地交互演示，使用现有 store，但回答由本地示例服务器生成。它不是 DSH 集成。`data/demo/` 已 Git 忽略，勿打包其中截图、浏览器数据或状态 JSON。
- `docs/design/conversation-ui.md` 定义第一版可折叠对话树、节点预览和来源回答旁支线卡片；本地演示已具备这些展示与收纳动作，DSH 内尚未接入。
- 规划和版本/API 边界见 `docs/plans/2026-10-28-conversation-ui-integration.md`。

## 已验证

1. 本机 DSH CLI 版本为 `0.2.1-rc.3`。
2. 可见 DSH Desktop profile 为 `D:\ClaudeData\dsh\profiles\desktop`。本轮没有修改该 profile。
3. 在隔离 smoke profile 中加入 `@deepseek-ai/dsh-web-app` 后，DSH Web 可启动并监听本机端口；CLI 输出一次性 URL token。token 不应写入仓库、日志、截图或交接材料。
4. 用 `dsh plugin --profile smoke add link:D:\workspace\conversation-structure\dsh-plugin` 安装项目插件成功，配置合成中出现 `@local/conversation-structure-ui`。
5. 隔离 DSH Web 真实聊天里发送 `1+1`，模型返回 `2`；插件文字“对话结构 选中 AI 回答中的文字以检查锚点”实际显示在 composer 下方。证明 bundle 安装、Client 模块加载和 composer Slot 渲染成功。
6. 选择 Assistant 输出文字后，Dock 仍显示默认提示，且出现的文本选择浮层不足以确认选区是否在 DOM 回调中读取成功，或消息身份映射是否失败。**选区捕获与 `data-chat-anchor-key` 映射当前未通过，必须复测。**
7. 状态引擎加入 `anchorStart` 重复锚点校验用例后，本地 `npm test` 为 10 项通过；演示脚本通过语法解析，并通过本地 API 创建平行与嵌套示例支线。DSH 内最新选区代码的人工验收仍由测试方完成。

## 未实现 / 未验收

- 将准确选区映射到唯一的原始 Assistant 文本偏移（重复文本、Markdown、跨节点）。
- 从选区真正调用 Host 创建子 Session 和模型回答；上下文需要排除锚点后内容与兄弟支线。
- 持久化支线卡片、折叠/展开、摘要回填、结构树导航、暂停恢复及阅读位置恢复。
- 刷新/重开后的插件状态与 DSH Session 一致性。

不要把 composer 探针的显示描述成分支功能完成，也不要把本地 demo 的示例回答描述成模型支线。

## 建议的隔离 DSH Web 测试流程

1. 创建全新的 DSH_HOME 和临时 profile；保留当前 Desktop profile 不变。
2. 确认 profile bundles 同时包括 `@deepseek-ai/dsh-base` 与 `@deepseek-ai/dsh-web-app`。
3. 通过 DSH CLI 将项目 `dsh-plugin/` 以 link 方式装入临时 profile。用 `--dump-config` 确认插件条目。
4. 启动 profile Web App，访问 CLI 给出的本机 URL。把 URL token 当作临时凭据，禁止复制到项目文件、截图、最终回复或公共日志。
5. 在新聊天创建一条简短的 Assistant 回答，然后选择单句和重复短语。记录 Dock 中显示的选中文本、消息身份是否存在、锚点是否唯一；若无消息身份，先检查 DSH rc.3 实际 DOM/官方接口，不要猜测消息归属。
6. 检查普通文本、代码、Markdown 粗体、重复文本和跨消息选区。映射不唯一时必须拒绝开支线并给出原因。
7. 再实现真实 Host/Session 协调后，验证支线模型历史：必须包含正确祖先前缀与锚点前缀，不包含锚点后的原回答、兄弟支线或历史无关内容。
8. 后续验收五项产品行为：锚点选区开支线、卡片折叠/展开、树导航、返回时恢复阅读位置、摘要作为注记带回来源消息。刷新、切换 Session、暂停和恢复都要覆盖。

## 可直接交给 Claude Code 的任务

> 请先阅读本文件、`HANDOFF.md`、`README.md`、`docs/plans/2026-10-28-conversation-ui-integration.md`、`dsh-plugin/` 和 `lib/store.mjs`。你负责在隔离 DSH profile 中实测并反馈，Codex 负责继续改代码。请复测 Assistant 回答中的普通文字、重复短语、Markdown 格式和跨消息选区，逐项记录插件显示的消息身份、渲染偏移及实际选中文字。发现失败时给出最短复现步骤和可见证据，不要把渲染偏移当作原始 Markdown 偏移。不要改用户 Desktop profile、Windows ACL，也不要提交私人会话数据、令牌或截图。测试报告应区分已通过、失败和未实现；卡片、树图、返回恢复及真实模型支线当前尚未实现。模型请求仅在临时 profile 的新会话中使用简短无敏感内容。

## 临时测试资源

本轮临时 smoke profile 位于当前用户 Temp 下，未放入 ZIP；本地 DSH Web 服务已停止。若路径已清理，请按上面流程重建。当前 DSH Desktop 窗口与隔离 Web profile 是两个不同运行环境。
