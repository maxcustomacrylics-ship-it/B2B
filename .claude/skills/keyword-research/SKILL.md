---
name: keyword-research
slug: keyword-research
displayName: "Keyword Research · 关键词研究"
summary: "关键词研究/内容选题"
description: "Use when the user asks to \"find keywords\", \"挖词\", or \"搜什么词\"; prioritizes search volume, keyword difficulty, intent, and topic clusters from provided or connected data. Not for competitor-relative coverage gaps — use acrylic-competitor-analysis. 关键词研究/内容选题"
version: "20.2.0-local.1"
license: Apache-2.0
compatibility: "Claude Code and compatible agent-skill hosts"
when_to_use: "Use when starting keyword research for a new page, topic, or campaign. Also when the user asks about search volume, keyword difficulty, topic clusters, long-tail keywords, what to write about, 关键词研究, 挖词, 内容选题, or 搜什么词."
argument-hint: "<topic or seed keyword> [market/language]"
metadata: {"origin": "aaron-he-zhu/aaron-marketing-skills (Apache-2.0), upstream vendored at .claude/skills/_upstream/keyword-research/", "local_adapter": "paths fixed, connectors replaced, CSV schema unified"}
---

# Keyword Research（本地适配版）

Discovers, scores, and clusters keywords for SEO and GEO planning.

> **本文件是上游 `aaron-he-zhu/aaron-marketing-skills`（Apache-2.0）的本项目适配版。**
> 上游原版**逐字节保留**在 `.claude/skills/_upstream/keyword-research/`，未被修改。
> 本文件只做一件事：把上游依赖的插件目录结构换成本项目真实存在的路径与工具。
> 方法论（八阶段、意图分类、难度分档、主题聚类）**保持上游不变**。

## 适配说明（与上游的差异，逐条可核）

| 上游依赖 | 上游状态 | 本版处理 |
|---|---|---|
| `../../../references/skill-contract.md` | 插件根外，不存在 | → 本地 [`references/skill-contract.md`](references/skill-contract.md)（本项目自建最小实现） |
| `../../../CONNECTORS.md` | 插件根外，不存在 | → 本地 [`references/connectors.md`](references/connectors.md)（本项目真实连接器清单） |
| `${CLAUDE_PLUGIN_ROOT}/scripts/connectors/suggest.py` | 插件目录不存在 | → 本地 [`scripts/connectors/suggest.py`](scripts/connectors/suggest.py)（自包含，Google 优先 / Bing 降级） |
| `${CLAUDE_PLUGIN_ROOT}/scripts/connectors/firecrawl.py` | 插件目录不存在 | → **不实现**。替代路径见下方「数据源」 |
| `${CLAUDE_PLUGIN_ROOT}/scripts/connectors/pageviews.py` | 插件目录不存在 | → **不实现**。Wikipedia API 本环境不可用，趋势结论一律 `Unknown` |
| `../../evaluate/performance-monitor/...` | 跨仓库路径，不存在 | → 移除引用；证据规则改由本项目数据诚实性规则承担 |
| `../competitor-analysis/SKILL.md` | 本项目无此 skill | → [`acrylic-competitor-analysis`](../acrylic-competitor-analysis/SKILL.md) |
| `../content-gap-analysis/SKILL.md` | 本项目无此 skill | → [`acrylic-competitor-analysis`](../acrylic-competitor-analysis/SKILL.md)（承担 gap 分析） |
| `../serp-analysis/SKILL.md` | 本项目无此 skill | → **不实现**，见下方「无法实现的功能」 |
| `memory/research/`、`memory/hot-cache.md`、`memory/open-loops.md` | 本项目无此目录 | → 落盘到 `SEO-Management/keyword-research/`；长期事实由 `.seo-context.md` 维护（只读） |

### 无法实现的功能（明确标记，不伪造执行结果）

| 上游功能 | 本环境状态 | 处置 |
|---|---|---|
| Google SERP 位次采样（firecrawl.py） | Google DNS 被拦截 | **不实现**。SERP 位次一律 `Unknown`，除非本次会话用 `WebSearch` 实际看到并可复现 |
| Wikipedia 关注度代理（pageviews.py） | Wikipedia API DNS 被拦截 | **不实现**。趋势/季节性结论一律 `Unknown`，不用"推测热度"代替 |
| 搜索量 / KD / CPC | 无付费 API，不允许接入 | **不实现**。一律 `Unknown` |
| Bing SERP 网页版 | 重定向到 `cn.bing.com`，英文商业查询返回中文结果 | **不用于位次断言**，仅在必要时作定性参考 |
| GSC 查询数据 | 会话未授权 | **不实现**，需用户手工导出后以 `[User-provided]` 引用 |

## 三个关键词 Skill 的职责与执行顺序

本项目有三个关键词相关 skill，**职责不重叠**，顺序固定：

```
seo-context  →  acrylic-competitor-analysis  →  keyword-research  →  keyword-cluster  →  internal-linking
   (站点事实)     (竞品相对缺口)                (主题深度研究)      (聚类与页面映射)     (内链落地)
```

| Skill | 层级 | 输入 | 输出 | 不做什么 |
|---|---|---|---|---|
| `seo-context` | 上游 | 站点/业务 | `.seo-context.md` 站点事实 | 不挖词 |
| `acrylic-competitor-analysis` | 竞品相对 | 竞品域名 | 竞品画像、四市场词池、关键词缺口、优先布局清单 | 不做单主题深度研究、不做主题聚类 |
| `keyword-research`（本 skill） | 横向 | 主题 / 种子词 | 意图分类、难度分档、机会分档、内容日历 | **不做竞品相对比对** |
| `keyword-cluster` | 下游 | 既有词表（CSV/JSON/粘贴） | 主题簇、页面映射、簇内重复检测 | **不挖新词、不做竞品比对** |

判定用哪一条：
- 用户给了**竞品域名**，要"别人在做什么词 / 我们缺什么" → `acrylic-competitor-analysis`
- 用户给了**一个主题或种子词**，要"这个词值得做吗、相关内容写什么" → **本 skill**
- 用户手里已有一批词，要"归成簇、映射到页面" → `keyword-cluster`

两者的分界口诀：**本 skill 不看竞品也能干活；`acrylic-competitor-analysis` 离开竞品不能干活。**

## 数据源

**已接入（免费）**：
- `scripts/connectors/suggest.py` —— Autocomplete 挖词，自动探测 Google，不可用时降级 Bing，并如实标注实际端点。
- `Bash` + `curl` —— 抓公开页面 / sitemap / robots.txt。
- `WebSearch` —— 免费网页搜索，定位竞品与页面（**返回的是检索摘要，不是结构化 SERP**，因此不产出位次数字）。

**未接入**：搜索量、KD、CPC、SERP 位次、关注度代理 —— 详见 [`references/connectors.md`](references/connectors.md)。
**规则**：任何不可获取的指标写 `Unknown` 并写明缺失原因，**不要**用 `0` 或"推测值"填充。

## Skill Contract

**Expected output**: a prioritized keyword brief plus the handoff summary defined in [`references/skill-contract.md`](references/skill-contract.md).

- **Reads**: topic or seed keyword, target market/language, business goal, site authority, and any user-provided or tool metrics.
- **Writes**: a user-facing research deliverable and reusable summary.
- **Done when**: every shortlisted keyword carries intent, market/language, and evidence label; an applicable missing value is `Unknown` with its gap reason, never N/A; keywords are grouped into pillar + cluster hubs; and the deliverable names at least 3 prioritized Quick Win / Growth / GEO opportunities.
- **Primary next skill**: [keyword-cluster](../keyword-cluster/SKILL.md) for clustering, or [acrylic-competitor-analysis](../acrylic-competitor-analysis/SKILL.md) when the topic needs competitor comparison.

### Handoff Summary

> Emit the standard shape from [references/skill-contract.md](references/skill-contract.md) §Handoff Summary Format.

## Instructions

When a user requests keyword research, run eight phases and announce each as `[Phase X/8: Name]`:

1. **Scope** — clarify product, audience, business goal, site authority, geography, and language.
2. **Discover** — seed from core, problem, solution, audience, and industry terms.
3. **Variations** — expand with modifiers and long-tail patterns.
4. **Classify** — tag by intent (informational, navigational, commercial, transactional).
5. **Score** — assign difficulty and compute the opportunity score.
6. **GEO-Check** — flag AI-answer-friendly queries.
7. **Cluster** — group keywords into pillar + cluster topic hubs.
8. **Deliver** — output Executive Summary, opportunities, Topic Clusters, Content Calendar, and Next Steps.

Label every metric **Measured** (tool/export), **User-provided**, **Calculated**, **Estimated**, **Proxy**, or **Unknown**; retain query, locale, language, source ref, observation time, and window per field. Preserve conflicting sources. If an applicable metric is unavailable, mark it Unknown with a missing reason — N/A is only for a genuinely non-applicable field. An Unknown decision-critical input makes the opportunity score `NOT_SCORED`.

### 本项目适配的评分说明

上游的 `Opportunity = (Volume × Intent Value) / Difficulty` 依赖搜索量与 KD，
本项目两者均为 `Unknown`，因此**不得**直接套用该公式。

替代做法（与 `acrylic-competitor-analysis` 的四维评分保持可比）：

```
Opportunity = 采购价值 + 意图强度 + 业务相关性 + 竞争可切入度
```

维度定义与分档见
[`acrylic-competitor-analysis/references/keyword-scoring.md`](../acrylic-competitor-analysis/references/keyword-scoring.md)。
关键词聚类后的簇级优先级由 `keyword-cluster` skill 计算。

> **Reference**: See [references/instructions-detail.md](references/instructions-detail.md) for the full 8-phase templates, expansion patterns, intent table, difficulty tiers, GEO indicators, cluster template, and actionable-vs-generic examples.

## Example

See [references/example-report.md](references/example-report.md) for a full worked sample.

## Save Results

Write path: `SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keywords-{us,uk,ca,au}.csv` + `-keyword-pool.csv` + `-report.md`;
CSV fields follow `acrylic-competitor-analysis` **Schema A** exactly.
See [references/skill-contract.md](references/skill-contract.md) §Save Results Template.

交付前必须运行：

```bash
python3 .claude/skills/acrylic-competitor-analysis/scripts/validate_csv.py \
  SEO-Management/keyword-research/
```

退出码非 0 = 有 FAIL，修完才交付。

## Reference Materials

- [Instructions Detail](references/instructions-detail.md) — Workflow, scoring, cluster template, advanced usage
- [Keyword Intent Taxonomy](references/keyword-intent-taxonomy.md) — Intent signals and content mapping
- [Topic Cluster Templates](references/topic-cluster-templates.md) — Pillar and cluster patterns
- [Keyword Prioritization Framework](references/keyword-prioritization-framework.md) — Scoring and prioritization rules
- [Example Report](references/example-report.md) — Worked sample
- [Connectors](references/connectors.md) — 本项目实际可用的工具与被禁用的功能
- [Skill Contract](references/skill-contract.md) — Handoff summary 与落盘规范

## Next Best Skill

Primary: [keyword-cluster](../keyword-cluster/SKILL.md).
Also: [acrylic-competitor-analysis](../acrylic-competitor-analysis/SKILL.md) for competitor-relative gaps.
