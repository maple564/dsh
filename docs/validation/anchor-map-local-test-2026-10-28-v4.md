# v4 原文锚点解析：本地验证

日期：2026-10-28。此记录仅针对仓库本地代码，不是 DSH 界面验收。

## 本次变更

- 仓库当前 `dsh-plugin/client.js` 已包含 v3 复测发现的重叠计数修复；本次未改动该文件。
- 新增 `lib/anchor-map.mjs` 的 `resolveRawAnchor({ candidate, renderedText, sourceText })`。调用方必须先按消息身份读取**同一条、同一版本**的 Assistant 原文。
- 成功时返回原文 UTF-16 `anchorStart`；候选失效、原文找不到连续片段、重复片段无法唯一定位时返回明确拒绝代码。不能用渲染偏移或出现序号冒充原文偏移。

## 已执行

在项目根目录运行 `npm test`，Node.js v26.8.1：**22/22 通过**，其中新增解析测试 5 项，覆盖普通 Markdown 包裹、重复和重叠片段、上下文消歧、跨格式边界拒绝及过期候选拒绝。

## 未实现与测试边界

- DSH Host 还没有把选区的 `nodeKey` 稳定关联到原始 Assistant 消息及版本，纯函数尚未在插件里调用；Dock 仍显示“未映射原文”。
- 跨 Markdown 标记的选区无法表示为原文连续子串，当前明确拒绝。重复短语的完整周边上下文被 Markdown 标记打断时也可能保守拒绝。
- 因 DSH UI 行为未变，本次没有新增 DSH 手工测试通过项。后续先验证 Host 原文读取与身份一致性，再接真实子 Session 和五项产品交互。
