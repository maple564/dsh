# DSH 插件选区探针 v3 复测记录（2026-10-28）

测试对象：`conversation-structure-claude-test-2026-10-28-v3.zip` 中的 `dsh-plugin/client.js`，sha256 `a5539f572f8eb917bdc87b57b6c4b48cd2267003d732b01c20342ade31dc06fa`，11876 bytes，zip 时间 2026-10-28 23:26。

仓库内 `dsh-plugin/client.js` 在 23:29 又有一版更新（sha256 `8f215b4e4883973920a477e189d1918e503f2e5ddfca9de496c5fd0a6d6e7ce1`），与本 zip 的差异是：重叠匹配计数从 `index += needle.length` 改为 `index += 1`、非 response 片段的拒绝文案改为通用文案、Dock 增加 `role="status"` / `aria-live="polite"`。本记录测试的是 **v3 zip 本身**，不是 23:29 的仓库版本；文末指出两者在重叠匹配上的差异。

## 环境与隔离

- DSH `0.2.1-rc.3`；隔离 `DSH_HOME=D:\tmp\dsh-home-cs`；profile `cs-v3`（`dsh-base` + `dsh-web-app` + 插件 link）。
- 插件从解压目录装入，未使用仓库当前版本：

  ```text
  dsh plugin --profile cs-v3 add link:D:\tmp\v3-test-2026-10-28\dsh-plugin
  ```

  `--dump-config` 中同时出现 `conversation-structure-ui`、`session-projection`、`storage-json`、`storage-domain`。
- 服务命令：

  ```text
  DSH_HOME=D:\tmp\dsh-home-cs TEMP=D:\tmp\dsh-temp TMP=D:\tmp\dsh-temp \
  dsh --profile cs-v3 --no-open --host 127.0.0.1 --port 33917
  ```

- 复用浏览器已有标签页，用 `Page.navigate` 打开 CLI 输出的 token URL；没有新开标签页。token 未写入本记录。
- 测试会话沿用隔离环境中的 `session-d960002a-e659-4415-b6fb-6440c72abb86`（含长回答+代码块、单数字、列表和一条 `aaaaa` 回答）。会话与 profile 在 D 盘，不在仓库。
- 默认工作区通过 profile 的 `workspace-controller.documentsDirectory` 指到 `D:\tmp\dsh-home-cs\documents`；未在 C 盘创建目录。用户 Desktop profile 未修改，未改 ACL。
- 测试对象确认是 v3 build：Dock 没有 23:29 版本才加入的 `role` / `aria-live` 属性。

## 总体结论

上一轮报告的失败项在 v3 中大部分已修复：

- 思考过程、用户消息、处理过程、跨消息、跨片段、代码语言栏边界都有明确拒绝原因。
- 重复短语显示“第 2/3 处”等出现序位。
- 规范渲染文本偏移与可见文本在段落、列表上一致；代码块语言栏等 UI 被排除。
- Dock 明确标注“未映射原文”，没有把渲染偏移冒充原始 Markdown 偏移。
- 真实鼠标拖选、刷新、服务重启后的选区读取和 DOM 键稳定性均通过。

v3 仍有一个可复现的边界缺陷：**重叠出现的短片段会被误报为“唯一”**（见 F1）。这是 v3 zip 的问题；仓库 23:29 版本已经通过改成逐字符推进修复。对 23:29 版本（sha256 `8f215b4e...`）用同一隔离环境复验，重叠用例已正确显示“第 2/3 处”，普通选区、代码块和 reasoning 拒绝也正常（见文末“仓库 23:29 版本复验”）。

原始 Markdown 偏移映射、真实子 Session、卡片/树/返回/摘要仍未实现；v3 插件仍然只是选区与消息定位探针，没有“创建支线”动作。

## 通过项

| # | 用例 | Dock 实际显示 | 结论 |
|---|---|---|---|
| 1 | 单个加粗词“二分查找” | `锚点候选：“二分查找” · 14:assistant-step1:1 · 渲染文本 0–4 · 第 1/3 处 · 未映射原文` | 通过 |
| 2 | 重复短语第 2 处 | `… · 渲染文本 48–52 · 第 2/3 处 · 未映射原文` | 通过 |
| 3 | 重复短语第 3 处 | `… · 渲染文本 107–111 · 第 3/3 处 · 未映射原文` | 通过 |
| 4 | 第二段开头“前提是待查序列” | `… · 渲染文本 138–145 · 唯一 · 未映射原文`；`innerText.indexOf` 也是 138 | 通过 |
| 5 | 列表第二项“归并排序” | `… · 渲染文本 5–9 · 唯一 · 未映射原文`；`innerText` 下标 5 | 通过 |
| 6 | 代码 `binary_search` | `… · 渲染文本 177–190 · 第 1/3 处 · 未映射原文` | 通过（渲染文本不含代码语言栏 `python`，因此与 `innerText` 的 184 不同，title 已说明） |
| 7 | 整段代码块 | `… · 渲染文本 173–726 · 唯一 · 未映射原文`，选区 553 字 | 通过 |
| 8 | 整段第二段（三击式元素边界） | `… · 渲染文本 138–171 · 唯一 · 未映射原文`，选区 33 字 | 通过 |
| 9 | 粗体跨节点 | `锚点候选：“查找的核心思想是” · … · 渲染文本 2–10 · 唯一` | 通过 |
| 10 | 尾随换行裁剪 | 选区 `"性。\n\n"` 显示为 `锚点候选：“性。” · 渲染文本 134–136` | 通过 |
| 11 | 真实鼠标拖选 | `锚点候选：“核心思想是每次” · … · 渲染文本 5–12 · 唯一` | 通过 |
| 12 | 整条回答 | `… · 渲染文本 0–836 · 唯一 · 未映射原文`；选区字符串 844 字（含代码语言栏等界面文字） | 通过（按其“回答渲染文本”定义） |
| 13 | 思考过程 | `无法建立锚点：选中的是思考过程，不是回答正文` | 通过 |
| 14 | 用户消息 | `无法建立锚点：只能选择 AI 回答正文（当前是用户消息）` | 通过 |
| 15 | 处理过程标题 | `无法建立锚点：只能选择 AI 回答正文（当前是处理过程）` | 通过 |
| 16 | 跨用户/回答、跨两条回答 | `无法建立锚点：选区跨越了多条消息` | 通过 |
| 17 | 同一回答的 reasoning→response | `无法建立锚点：选区跨越了同一回答的多个片段` | 通过 |
| 18 | 从代码语言栏开始选 | `无法建立锚点：选区包含无法映射的界面元素` | 通过 |
| 19 | 会话标题内选区 / 清空选区 | `data-anchor-status="idle"`，显示默认提示 | 通过 |
| 20 | 刷新后 | 键仍为 `14:assistant-step1:1`、`14:assistant-step2:1`、`14:assistant-step3:1`、`14:assistant-step4:1` | 通过 |
| 21 | 服务重启后 | v3 build 正常加载（无 `role`/`aria-live`），键同上，选区可用 | 通过 |
| 22 | v3 包测试 | `node --test`：`tests 10 / pass 10 / fail 0` | 通过 |
| 23 | `enterBranch` 偏移校验 | `anchorStart=48` → `ANCHOR_MISMATCH`；原始偏移 `54` → accepted | 通过（证明渲染偏移不能直接传给状态引擎） |

## 失败项

### F1. 重叠出现的短片段被误报为“唯一”（v3 zip）

复现：

1. 在临时会话中让模型只输出五个 `a`，得到回答 `aaaaa`。
2. 选中中间三个字符 `aaa`（DOM 偏移 1–4）。

实际：

```text
锚点候选：“aaa” · 14:assistant-step4:1 · 渲染文本 1–4 · 唯一 · 未映射原文
```

`aaa` 在 `aaaaa` 中有三个合法起始位置（0、1、2），不是唯一。v3 的 `countOccurrences()` 和 `occurrenceOrdinal()` 用 `index += needle.length` 推进，漏掉重叠位置；于是当选区落在一个未被计数的重叠位置时，`occurrences` 为 1、`ordinal` 为 0，Dock 显示“唯一”。

期望：显示类似“第 2/3 处”，或至少不标“唯一”。

对照：仓库 23:29 版本已把两处改为 `index += 1`，会得到 `occurrences=3`。本 zip 没有包含该修复。

### F2. 非 reasoning 的其它片段文案（代码层，未构造到实际 DOM）

v3 对任何 `data-chat-group-part !== "response"` 的片段都显示“选中的是思考过程，不是回答正文”。本次会话只构造到 `reasoning`，没有其它 part 的实际 DOM 可测；23:29 版本已改为区分 `reasoning` 和通用 part 文案。列为待验证的小问题，不影响本轮通过项。

## 与上一轮报告的差异

上一轮（`dsh-plugin-probe-test-2026-10-28.md`）记录的失败项在 v3 中已修复或明确标注：

| 上一轮失败 | v3 结果 |
|---|---|
| 思考过程被当作回答正文 | 已拒绝，并显示原因 |
| 拒绝时静默回到默认提示 | 已显示具体原因，并用 `data-anchor-status="rejected"` 标记 |
| 重复短语没有唯一性提示 | 已显示“第 N/M 处” |
| 渲染偏移与可见文本不一致 | 段落/列表已与 `innerText` 一致；代码块按“回答渲染文本”排除语言栏，title 说明 |
| 代码语言栏被计入锚点 | 从语言栏开始选会拒绝 |
| 渲染偏移不能传给 `anchorStart` | 仍不能，但 Dock 已明确“未映射原文”；store 校验也证明差异 |

## 未实现 / 未验收

- 渲染文本 → 原始 Markdown UTF-16 偏移的唯一映射；v3 明确显示“未映射原文”。
- 从选区创建真实子 Session、构造隔离上下文、执行模型回答。
- 持久化支线卡片、折叠/展开、摘要回填、结构树导航、暂停/恢复、阅读位置恢复。
- 刷新/切换 Session 后支线状态与 DSH Session 的一致性（本轮只验证 DOM 键稳定）。
- 未把探针显示描述成支线功能完成。

## 打包问题

v3 zip 的 `README.md` 引用了 `docs/validation/dsh-plugin-probe-test-2026-10-28.md`，但 zip 清单中没有 `docs/validation/` 目录。解压后该链接失效；建议下次打包带上测试记录，或把链接改成仓库内路径并说明报告不在 zip 中。

## 仓库 23:29 版本复验（v3 之后的修复）

为了确认 F1 已在仓库当前版本修复，另建隔离 profile `cs-live`，link 到仓库 `D:\workspace\conversation-structure\dsh-plugin`（sha256 `8f215b4e...`，23:29），服务端口与浏览器标签页复用同一环境。

| 用例 | 实际显示 | 结论 |
|---|---|---|
| v3 失败的重叠用例：`aaaaa` 中选中间 `aaa`（偏移 1–4） | `锚点候选：“aaa” · 14:assistant-step4:1 · 渲染文本 1–4 · 第 2/3 处 · 未映射原文` | 通过（已修复） |
| 单个“二分查找” | `… · 渲染文本 0–4 · 第 1/3 处 · 未映射原文` | 通过 |
| 代码 `binary_search` | `… · 渲染文本 177–190 · 第 1/3 处 · 未映射原文` | 通过 |
| 思考过程 | `无法建立锚点：选中的是思考过程，不是回答正文` | 通过 |
| Dock 可访问性 | `role="status"`、`aria-live="polite"` 存在 | 通过（v3 没有） |

结论：v3 zip 除了重叠计数外，其余通过项在 23:29 版本仍然成立；23:29 版本已修复重叠计数并补了 `status` 语义。建议下一次打包包含 23:29 的 `client.js`。

## 测试产物与清理

- 本记录不含 token、私人会话标题或截图。
- v3 解压目录 `D:\tmp\v3-test-2026-10-28`；隔离 profile `D:\tmp\dsh-home-cs\profiles\cs-v3`；测试脚本 `D:\tmp\dsh-rc3-tools`。
- 测试结束后停止隔离 Web 服务，并删除临时 DSH_HOME 中复制的 `.credentials.yaml`；Desktop profile 未修改，未改 ACL，仓库 `data/` 未新增测试会话。
