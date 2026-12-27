# 内容质量门禁 (Content Quality Gate)

`scripts/quality-gate.mjs` —— 一个**可在任意机器 / CI 上运行**的内容质量门禁，纯 Node.js 标准库实现，无需 `npm install`。

它取代旧的 `scripts/audit_quality_gates.py`（后者硬编码了 `c:\Users\K.K\...` 绝对路径、输出到本地 IDE 私有目录，无法在 CI 或他人机器运行，且只校验"形式"）。

按选项数量分别报告正确项最长和最短的题数（含并列），用于发现可以靠篇幅猜题的偏差。此统计不决定门禁是否通过。题干、干扰项和解析是否准确仍需内容复核。

## 为什么要它

旧门禁只数结构（图 ≥3 / 交互 ≥1 / 测验 ≥3），于是**它度量的东西都做得很好，它不度量的东西全部塌方**：
labs 不存在、`expect` 校验被复制粘贴、来源用域名首页占位——这些都不影响 `npm run build` 通过，却直接毁掉学习体验与可信度。
新门禁在保留结构检查之外，**校验"实质"**。

## 检查项与分级

| 级别 | 规则 | 含义 |
|---|---|---|
| **P0** | `LAB-REF` | 教材中引用的 `labs/...` 实验路径必须真实存在。缺失 = 学员一上手即 `No such file or directory`。 |
| **P1** | `PY-ESCAPE` | 避免 MDX 模板字符串吞掉 Python 正则中的常见反斜杠转义。 |
| **P1** | `GATE-CHECK` | 使用 `[Gate]` 成功标记的实验须在标记之前断言结果。具体断言的正确性由运行测试和人工审查验证。 |
| **P1** | `EXPECT-DUP` | 同一 `expect` 校验串被 ≥3 个不相干文件复制粘贴 = 招牌"运行即验证"形同虚设。 |
| **P1** | `QUIZ` | QuizCard 静态题目须有题干和解析。去除编号后至少有两个非空且不重复的选项，答案必须能匹配到选项。 |
| **P1** | `TRADEOFF` | TradeoffExplorer `scores` 长度须 == `dimensions` 长度、分值统一 0–5 刻度。 |
| **P1** | `GLOSSARY` | `<GlossaryTerm>` 须有 `definition`。 |
| **P1** | `CITE-HOLLOW`（Atlas） | Atlas 案例来源含域名首页占位/编造引用即失败（可信度硬门禁）。 |
| **P1** | `CITE-THIN`（Atlas） | Atlas 案例须有 ≥2 条具体一手来源。 |
| **P2** | `EXPECT-SOUND` | `expect` 串非 code 字面量（运行时 f-string 拼接会误报，故仅提示）。 |
| **P2** | `CITE-HOLLOW`（非 Atlas） | 非 Atlas 文档含个别域名首页占位引用（白名单放行权威官方站/规范）。 |
| **P2** | `RESEARCHNOTE` / `STRUCT` | ResearchNote 须有 href；正式章节图 ≥3 / 交互 ≥1 / 测验 ≥3。 |

> 引用检查只对"含正式『来源』小节的文档"（即 Atlas 案例）生效——课程章节用内联上下文链接、正文里的示例 URL（example.com 等）不会被误判为引用。

阈值与白名单集中在脚本顶部 `THRESHOLDS` / `CANONICAL_HOMEPAGES` / `JUNK_HOSTS`，可按需调整。

## 用法

```bash
npm run quality-gate          # 严格模式：有 P0/P1 违规 → 退出码 1（卡住 CI）
npm run quality-gate:report   # 只报告，不影响退出码（存量治理期用）
node scripts/quality-gate.mjs --json          # 追加机器可读 JSON（始终为最后输出）
```

## CI 接入

每个 PR、主分支推送、定时或手动任务都会运行严格模式（P0/P1 阻止通过）、本地实验、类型检查和生产构建，再由 Chromium 验证页内实验和学习流程。浏览器测试的运行步骤见 README。静态提示与实际运行结果分别报告。

## 基线与治理进度

| 时点 | P0 | P1 | P2 | 说明 |
|---|---|---|---|---|
| 初始 (建门禁时) | 1 | 37 | 56 | labs 全缺；52 处 expect 复制粘贴；多处全占位来源 |
| 补硬伤第一批 | 1 | **0** | 56 | 52 处 expect 全部修到与真实输出一致（EXPECT-DUP 清零）；9 处"全占位来源"P1 清零 |
| labs 全量补齐 | **0** | **0** | 56 | 12 个月 + Atlas 引用共 298 条路径全部落地，154 个 test 均 `python3` 跑通 |
| 引入浏览器回归 | 0 | 0 | 6 | 运行时拼接的输出由浏览器另行核对 |

静态检查无法推断所有动态输出，也不能验证来源是否支持正文结论。修改引用时请人工核对原始材料。
