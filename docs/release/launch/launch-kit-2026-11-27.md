# 为什么 0 星 + 怎么改（2026-11-27）

## 结论

不是代码不行，是**没人看见、看见了也不确定跟自己有关、想试又要装半天**。三件事全缺，所以星数是 0，而不是 5。0 星本身不说明质量问题，只说明这个仓库还没有进入任何一条分发路径。

## 证据（2026-11-27 查到的实际状态）

| 项 | 现状 | 影响 |
| --- | --- | --- |
| 仓库名 | `maple564/dsh` | 搜 "dsh" 出来的全是官方 `@deepseek-ai/*`；这个名字既搜不到，又容易被当成官方仓库 |
| Description | ``dsh-plugin、`deepseek-harness`、`conversation-branching`、`chat-ui` `` | 关键词堆砌，反引号会原样显示；读不出"给谁解决什么" |
| Topics | **空** | GitHub 搜索和 Explore 主要靠 topics；空 topics 基本等于不可发现 |
| Homepage | 空 | 没有可点进去的演示 |
| 创建至今 | 2026-11-10 建，11-16 最后推送，0 star / 0 fork / 0 issue | 17 天，没有任何外部引用 |
| 首图 | `dsh-downloads.jpg`（文件夹预览截图） | 核心卖点是"选中→分支→返回"这个**动作**，静态图讲不出来 |
| 尝试成本 | 克隆 + `npm run build:client` + `dsh plugin add ./dsh-plugin` + 重启 | 三步以上，且没有在线演示，靠"下载 HTML 双击打开" |
| 包名 | `@local/conversation-structure-ui` | `@local` 作用域不是你的，**无法 npm publish**，也就没有一行安装 |
| README 语气 | "Know the boundaries"、"Test evidence"、"not received a complete acceptance pass" | 诚实，但读起来像内部交接文档 → 访客判断"这是给自己看的，别打扰" |

还有一个隐性转化杀手：DSH 自带**引用**（`dsh-message-quotes`）。有 DSH 的人一看就会想"这不就是引用吗"，而"引用把追问留在同一会话、分支开独立子 Session"这句区别，现在埋在 README 中段。

## 改动一：仓库元数据（10 分钟，收益最大）

**改名** → `dsh-conversation-structure`
0 星仓库没有链接资产可损失，改名成本为零；名字里带 `conversation` 和 `dsh`，两个搜索词都覆盖。

**Description**（英文，搜索引擎友好）：

```
Side conversations for DeepSeek Harness: select one sentence in a long answer, ask in a child Session, then return to that exact passage. Anchored branching, not a quote.
```

**Topics**（直接粘贴，20 个）：

```
dsh  deepseek-harness  dsh-plugin  conversation-branching  chat-branching
conversation-tree  context-management  context-window  ai-chat  chat-ui
llm  deepseek  plugin  markdown-anchor  local-first  prototype
research-tools  learning-tools  productivity  ux
```

**Homepage** → 开启 GitHub Pages，指向 `demo/structure-flow-preview.html`，一行：
Settings → Pages → Deploy from branch → `/docs`，把 `demo/structure-flow-preview.html` 复制成 `docs/index.html`。

## 改动二：把安装变成一行（第二大的杠杆）

现在 `@local/conversation-structure-ui` 发布不出去。做法：

1. `dsh-plugin/package.json` 改名 `dsh-conversation-structure`（去掉作用域），版本 `0.1.0`，`files` 已正确，`client.js` 已随仓库提交；
2. `npm publish --access public`；
3. README 只留一条命令：

```sh
dsh plugin --profile desktop add dsh-conversation-structure
```

4. 在**干净 profile** 上实测这条命令能装、能出「展开结构图」，把结果写进 `docs/INSTALL.md`。未实测前不要写进 README。

Sub-point：从 monorepo 直装（`github:maple564/dsh`）大概率不行，因为插件在 `dsh-plugin/` 子目录；如果试通了，那比 npm 更快，优先用它。

## 改动三：首图换成 GIF

首屏必须回答"这东西到底怎么用"，只有动图能做到。首屏改写稿见 [README.first-screen.zh.md](README.first-screen.zh.md)。

分镜（12 秒，无音，循环）：

| 时间 | 画面 | 要点 |
| --- | --- | --- |
| 0–2s | 长回答滚到中间，鼠标拖选一句 | 首帧就停在高亮上，别从空白开始 |
| 2–4s | 输入「为什么是四阶导数？」，点「深入追问」 | 光标动作放慢，让观众看清是点按钮 |
| 4–7s | 子会话里回答出现（2 倍速） | 一眼看出是新会话，不是同一时间线 |
| 7–9s | 点「返回原文」→ 跳回，原段落高亮 + 一行结论 | 这是全片唯一必须看清的镜头 |
| 9–11s | 右上角展开结构图，游标停在支线 | 暗示"可以有多个支线" |
| 11–12s | 标题卡：名字 + 一行说明 | 方便别人转发时截图 |

## 改动四：分发（没有这一步，前三步都是白做）

按 ROI 排序：

1. **DSH 插件索引 / 官方 plugin market**：装完就出现在「发现」里，这是唯一能让 DSH 用户**主动搜到你**的位置。
2. **npm**：一行安装的证据，也是 `dsh plugin add <name>` 的前提。
3. **中文社区**（目标用户密度最高）：V2EX「分享创造」、即刻、小红书、B 站 30 秒录屏、知乎相关问答下的一条回答。
4. **英文**（拉开发者 star）：Show HN、r/LocalLLaMA、X。

现成文案：

- V2EX 标题：`做了个 DSH 插件：选中一句话开子会话，问完回到原来那段`
- V2EX 正文：`长回答里想问一句，问完主线就找不回来了。这个插件选中那句话开独立子会话，返回时给一句结论并回到原段落。和内置引用的区别是追问不进主线上下文。12 秒演示 + 一行安装见 README。`
- 小红书：首图用 GIF 的第 4 帧（返回原文高亮），标题 `长对话里插问一句，再也不用重开对话`
- Show HN：`Show HN: Side conversations that return you to the exact sentence (DSH plugin)`
- X：`Most chat UIs make you choose: pollute the thread or lose the context. This forks a child session from one quoted sentence and drops you back at the same paragraph.` + GIF

不要做的事：不刷 star；不在 README 顶部放"未完成验收"；不把 4 个 zip 快照和 `_diff_quotes.py` 留在根目录（看着像没收拾的工作区）。

## 改动五：七天清单

| 天 | 事 | 完成标准 |
| --- | --- | --- |
| D1 | 改名、description、topics、Pages 演示 | 首屏有一个能点的演示链接 |
| D2 | 改包名 + npm publish + 干净 profile 实测 | 一行命令装成功，截图存档 |
| D3 | 录 GIF、换首图、README 首屏替换 | 首屏 5 秒能看懂"选中→问→回来" |
| D4 | V2EX + 即刻 | 各 1 帖，带 GIF |
| D5 | B 站 30 秒 + 小红书 | 各 1 条，标题带"DSH 插件" |
| D6 | Show HN + X + 英文首屏同步 | 英文首屏同样先放 GIF |
| D7 | 看数据再改 | 见下 |

## D7 怎么看数据

看 GitHub 的 Insights → Traffic（自己可见）：

- **浏览量接近 0** → 渠道没发对，继续发，别改 README；
- **浏览量正常、star 转化 < 1%** → 首屏或首图有问题，先换 GIF；
- **转化 2–5%** → 正常，接着铺渠道。

首周能有 20–50 star 就是好结果。这个品类的天花板不在 star 数，而在"多少 DSH 用户真的会在读长回答时插问"——星只是这个的代理指标。
