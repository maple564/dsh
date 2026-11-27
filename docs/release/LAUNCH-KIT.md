# 初版发布与传播材料（尚未代发）

定位：Conversation Structure — 对话可以岔开，思路不必走丢。
英文：Follow the tangent. Keep your place.
GitHub About：Highlight a sentence, explore a side conversation, and return to your reading position. A branching UI for DeepSeek Harness.
建议 topics：deepseek-harness, dsh-plugin, conversation-branching, chat-ui, context-management。

## 传播判断

截至 2026-11-10 的公开资料，DSH 已有会话树与嵌套追问项目：
- https://github.com/sluminositys/dsh-nested-followups
- https://github.com/robiteame/dsh-session-tree-extension

因此不宣传“首个”“唯一”或“吊打”。这不是竞品功能穷尽调查，不能据此断言别人没有片段锚点或返回能力。我们的首屏应具体展示自己的读文、追问、回原处闭环。

## 20 秒演示脚本

0–4 秒：AI 长回答，框出一句，引出“我只想追问这句，怎么又把整条对话带跑了？”
4–10 秒：真实拖选，点深入追问，出现真实子 Session。
10–15 秒：给一句结论，返回原文，突出恢复位置与结论卡片。
15–20 秒：展开结构树，切到另一条支线，收尾“对话可以岔开，思路不必走丢”。

录制使用新建的公开示例会话，裁掉私人侧栏。模型等待可以剪辑，但标记剪辑，不伪造即时输出。当前 overview.svg 和 HTML 预览是示意材料，不能标为实测录像。

## 中文首发文案

标题候选：
1. 和 AI 聊着聊着跑题了？我做了个能“岔开再回来”的插件
2. 读到一句不懂的话，我想点进去问，而不是把整条聊天带跑
3. 把 AI 聊天里的“顺便问一下”，变成能返回的支线

正文：
我经常读到 AI 回答中的一句话，想多问两句。问着问着，原来的讨论就被刷走了。

于是做了 Conversation Structure：选中一句话 → 在独立支线里追问 → 带一句结论回到原来的阅读位置。右侧结构树收纳平行和嵌套话题。

首个公开预览版目前面向 DeepSeek Harness。复杂 Markdown 还有限制，新界面功能也在继续验收；欢迎带着真实场景来试用，告诉我哪一步仍然容易迷路。

仓库链接：https://github.com/maple564/dsh 。觉得这个方向有用，可以点个 Star，也欢迎直接提 issue。

## English draft

I kept losing the main thread while asking side questions in AI chats, so I built Conversation Structure for DeepSeek Harness.

Highlight a sentence, explore it in a child conversation, then return to the original reading position with a short conclusion. A collapsible tree keeps parallel and nested topics reachable.

This is an experimental preview, with documented Markdown and storage limitations. I would love concrete examples of where branching helps—and where it still gets in your way.

Repository: https://github.com/maple564/dsh

## 首发节奏

1. 上线仓库、预览版 Release 和可安装 tgz，检查公开页面链接。
2. 优先在允许作品展示的 DSH 社区分享，明确自己是作者。遵守平台版规，不向无关 issue/PR 投广告。
3. 发一篇具体场景帖子，配 20 秒真实演示；主诉求是让人试一次闭环。
4. 收集首次安装失败、成功建支线/返回、再次使用等反馈，优先修影响上手的问题。
5. 有实际更新时再分享修复与新用法。Star 数可记录，但不承诺增长，不刷星。

## 不用于宣传的说法

“普遍节省 21% Token/费用”“全自动整理所有聊天”“兼容所有 AI 产品”“一键导入所有历史支线”“已经生产级稳定”。现有证据不能支持这些表述。

## 社区市场提交（2026-11-10 核实，尚未提交）

入口：https://dshpluginhub.dev/en/submit
填入：https://github.com/maple564/dsh
点 Run checks；该站说明需 GitHub 登录才能提交候选，候选通过审核前不会进入公开目录和排行。包位于 dsh-plugin 子目录，根 package.json 是开发工作区，不是可安装插件。若检查器未发现子目录，请保留报告，不把根目录标成插件。

标题：Conversation Structure — 对话可以岔开，思路不必走丢
简介：选中 AI 回答的一句话，在独立支线追问，再带结论回到原来的阅读位置。结构树收纳平行与嵌套话题。面向 DeepSeek Harness 的实验性插件。
版本：0.1.0-preview.1；历史基线 DSH 0.2.1-rc.3，新功能完整 GUI 验收待完成。
许可证：MIT；作者：maple564；包名：@local/conversation-structure-ui（Git 分发，未发布 npm）。
证据：https://github.com/maple564/dsh/blob/main/docs/STATUS.md

GitHub About 建议：Highlight a sentence, explore a side conversation, and return to your reading position. A branching UI for DeepSeek Harness.
Topics 建议：dsh-plugin, deepseek-harness, conversation-branching, chat-ui, context-management。当前连接器不能修改仓库 About/topics，需在仓库右侧齿轮设置。
