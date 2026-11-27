# 精简上下文 A/B 对比

状态：已执行一对样本。结果见 [A/B 结果报告](token-context-ab-result-2026-11-01.md)。精简上下文模式已在 DSH 验证可运行，但尚不足以改变默认 fork。

当前文件：`dsh-plugin/client.js` SHA256 `1ABE8D5E4D8B5478EFB637EA1590D3B7F2D25792B27DF6A6FD22EC0133147508`。在仓库运行 `npm run build:client` 后核对实际哈希。只用隔离 DSH profile；不改 Desktop profile、ACL 或 C 盘文件。

## 配对操作

1. 在同一个父支线中找到一条已完成的 Assistant 回答和一个纯文本选区，准备一个具体追问并保持原样。
2. **A：默认 fork。** 不勾选“精简上下文实验”，用该锚点创建嵌套支线。记录回答和事件日志；不需要在 A 中继续追问。
3. 返回同一个父支线，重新选择相同文本，提交完全相同的问题。**B：精简上下文。** 勾选“精简上下文实验”后创建嵌套支线。
4. 核对 A 的 `contextMode=forked-prefix`、B 的 `contextMode=compact-path`；记录两边的 `parentSessionId`、锚点/原文偏移、首条用户消息、fork 继承事件、`pathContextChars`。

## 对比与判断

从同一 Session 日志的 `assistant/message.data.usage` 读取 A/B 首问的 `inputTokens`、`cacheRead`、`cacheWrite`、`outputTokens`、`totalTokens`。记录模型/provider、回答字符数和读取来源；`totalTokens` 含缓存读取时不能当成费用。

检查两种模式的回答是否都准确回答同一个问题、是否误用父支线信息、是否需要追问，以及 B 是否仍遵守锚点边界（不包含来源回答锚点之后的内容）。只有 B 的 `cacheRead` 降低且质量无明显下降，才考虑继续优化；否则保留默认 fork，不推广实验模式。

完成后集中反馈 A/B 数据和异常。测试环境按原隔离流程停止并清理，不保存私人提示词或凭据。
