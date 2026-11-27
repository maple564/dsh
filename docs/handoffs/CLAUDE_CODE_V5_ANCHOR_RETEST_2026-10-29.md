# Claude Code：v5 原文锚点复测

测试对象为仓库 v5 源码包；本次 DSH Client 界面代码未改。请先读 `docs/validation/anchor-map-v4-independent-test-2026-10-29.md` 和 `docs/validation/anchor-map-local-fix-2026-10-29-v5.md`，继续使用隔离 profile，不修改 Desktop profile 或 ACL。

1. 核对包内 `lib/anchor-map.mjs`、`test/anchor-map.test.mjs`、两份 v4/v5 报告及 `docs/validation/`；确保没有 `data/` 或凭据。记录包和关键文件 SHA256。
2. `npm test` 基线为 25/25（Node v26.8.1）。记录实际版本和结果。
3. 用 v4 报告 F1 的三个原始反例复测：链接 URL、链接 title、HTML 属性。任何一个返回 `mapped` 都是严重失败；记录实际拒绝代码。
4. 用 v4 报告 F2 的真实 872/836 字回答复测“二分查找”三处和 `binary_search` 三处，逐项记录 `renderedStart`、`anchorStart` 或拒绝代码。对每个 `mapped`，核对 `sourceText.slice(anchorStart, anchorEnd) === quote` 且位置在可见正文，不在语法或 URL 中。
5. F3：候选 `sourceRef` 与输入 `sourceRef` 的 `finalSeq` 或 `messageId` 不同，应返回 `SOURCE_VERSION_MISMATCH`；来源文本与摘要不符，应返回 `SOURCE_STALE`；缺少版本引用应返回 `SOURCE_VERSION_REQUIRED`。
6. 检查普通加粗重复词、`aaaaa` 重叠词、标题、列表、代码围栏和跨格式边界。复杂 Markdown 投影失败可以拒绝，但不能误映射；将影响真实使用的安全拒绝单列出来。

当前插件尚未把 Chat 节点原文/版本传入解析器，Dock 仍显示“未映射原文”。不要把纯函数通过记成 DSH 支线功能通过。报告按通过、误映射、保守拒绝、未实现分开；不包含 token、私人对话或完整侧边栏截图。
