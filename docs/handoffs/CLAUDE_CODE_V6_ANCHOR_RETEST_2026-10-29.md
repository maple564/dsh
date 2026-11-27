# Claude Code：v6 锚点换行复测

请先读 `docs/validation/anchor-map-v5-independent-retest-2026-10-29.md` 和 `docs/validation/anchor-map-local-fix-2026-10-29-v6.md`。测试代码仍是独立纯函数；DSH 插件界面未接入解析器。

1. 核对 v6 ZIP 包含本文件、v5 独立复测报告、v6 本地报告、`lib/anchor-map.mjs` 和测试文件，且不含 `data/`、凭据或私人 Session。
2. 运行 `npm test`，预期基线 **26/26**（记录实际 Node 版本）。
3. 用 v5 相同的真实 872/836 字夹具复测六处：渲染 0–4、48–52、107–111、177–190、660–673、696–709。预期原文偏移分别为 **2、54、117、203、686、722**；逐项检查原文切片等于选中文字，且不在 URL/Markdown 隐藏语法中。
4. 复测真实列表三处，预期原文偏移 **2、9、16**。
5. 回归 v4 的链接 URL、链接 title、HTML 属性误映射反例和 v5 的来源版本拒绝。任何隐藏内容被 `mapped` 都记为严重失败。
6. 若有新的真实多块回答，记录能安全映射的选区数与拒绝原因；把安全拒绝和误映射分开统计。无需重复完整 DSH UI 探针测试，因为 `dsh-plugin/client.js` 未改。

请只使用隔离环境，不修改 Desktop profile 或 Windows ACL。报告不要包含 token、私人会话文本或完整侧边栏截图。不能把纯函数通过记成真实支线验收。
