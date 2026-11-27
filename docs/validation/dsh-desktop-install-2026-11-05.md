# 日常 Desktop profile 安装记录（2026-11-05）

已将 @local/conversation-structure-ui 作为本地依赖安装到 D:/ClaudeData/dsh/profiles/desktop，并加入 package.json 的 dsh.profile.bundles 列表。依赖链接到 D:/workspace/conversation-structure/dsh-plugin，由包自身的 cordis.patch.yml 挂载插件。profile cordis.patch.yml 中不再保留重复的手动插入项。

Client SHA256：1ABE8D5E4D8B5478EFB637EA1590D3B7F2D25792B27DF6A6FD22EC0133147508。
本轮没有修改插件源码。

执行记录：
- pnpm 本地 link 安装成功；Host 入口可导入；Client node --check 通过。
- 重启日常 DSH Desktop 后，实际屏幕确认右上角“对话结构”面板已展开。
- 输入框下方实际显示“对话结构／选中 AI 回答中的文字以检查锚点”。
- 本轮未提交模型请求，也未重新验收分支创建、返回或持久化全流程。

日常入口是右上角“展开结构图”，不是 DSH 的“轨迹”标签。
在已完成的 AI 回答中选中文字，通过输入框下方插件入口“深入追问”创建真实支线。
Skill/state.mjs 的数据与插件 localStorage 数据仍未合并；此前仅通过 Skill 记录的支线不会自动显示在插件结构图中。

profile 中的 *.bak-20261105 是本轮安装中间状态备份，不是安装前的完整还原快照。
本次没有在项目中保存私人会话截图。
