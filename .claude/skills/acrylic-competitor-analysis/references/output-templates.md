# 输出模板

四类产出。`<>` 占位符必须替换；无法获取的字段写 `Unknown` 并在 `note` 说明原因。

**CSV 字段以 `references/csv-schema.md` 为准**（Schema A/B/C/D）。本文件给 Markdown 模板与 CSV 的对应关系。

---

# 模板 A：竞品结构画像

文件：`SEO-Management/competitor-analysis/YYYY-MM-DD-<competitor>-profile.md`

```markdown
# 竞品结构画像 — <competitor.com>

数据来源：[Measured] 抓取所得 / [Estimated] 依据 xxx 推算 / [Judgment] 人工判断
搜索量 / KD / CPC / 排名：Unknown（本 skill 不使用付费 API，未接入）
抓取日期：YYYY-MM-DD　市场：US / UK / CA / AU　抓取工具：curl, WebFetch

## 0. 竞品类型真实性验证

| 项 | 值 |
|---|---|
| 域名 | |
| `competitor_type` | Manufacturer / Supplier / Distributor / Retailer / Marketplace |
| `type_evidence` | ① 实测证据（URL + 看到的元素）② 实测证据 ③ ... |
| `comparable_to_us` | Yes / Partial / No |
| `comparison_scope` | 可比：xxx　不可比：xxx |
| 排除理由（若 No） | 例如：站点有 cart/checkout 与零售配送政策，属 Retailer，不进入 gap 比对 |

判定依据逐条列出（引用 SKILL.md §1.1 的证据表）：

- [Measured] <证据 1：URL + 页面上的具体元素>
- [Measured] <证据 2：URL + 页面上的具体元素>
- [Judgment] 结论：<为什么这组证据指向该类型>

## 1. 站点基本信息

| 项 | 值 | 来源 |
|---|---|---|
| 平台判断（Shopify / WooCommerce / Next.js / 自研） | | Estimated（依据 header / 脚本特征）|
| sitemap URL 总数 | | Measured |
| robots.txt 关键限制 | | Measured |
| 站点主要语言 | | Measured |
| 是否有在线报价 / RFQ 表单 | | Measured |
| 是否有公开价格 | | Measured |

## 2. 分类结构（对方的产品分类树）

| # | 分类名 | URL | 子项数 | 备注 |
|---|---|---|---|---|
| 1 | | | | |

分类命名规律：[Judgment] —— 例如「全部以 Acrylic 开头」「按用途而非按材料分类」。

## 3. 页面类型覆盖统计

| 页面类型 | 对方数量 | 我们的数量 | 差异 |
|---|---|---|---|
| 产品分类页 | | | |
| 产品详情页 | | | |
| 行业 / 应用页 | | | |
| 服务 / 工艺页 | | | |
| 博客文章 | | | |
| 采购指南 | | | |
| 案例 / 项目 | | | |
| 工具 / 计算器 | | | |

（"我们的数量"取自 `SEO-Management/website-pages-inventory.md`，注明该文件日期。）

## 4. 代表性产品页拆解

| 元素 | 对方 | 我们的模板 | 差距 |
|---|---|---|---|
| title 结构 | | | |
| H1 | | | |
| meta description | | | |
| 规格表字段数 | | | |
| FAQ 条数 | | | |
| CTA 位置 | | | |
| 内链去向 | | | |
| 图片数量 / 是否带尺度参照 | | | |

## 5. 应用页与博客

| 页面 | URL | 主题 | 字数 | 覆盖的采购意图词 | 值得借鉴 / 不值得借鉴 |
|---|---|---|---|---|---|

## 6. 四市场用词差异（实测）

| 主题 | US 用词 | UK 用词 | CA 用词 | AU 用词 |
|---|---|---|---|---|
| | | | | |

## 7. 对方的内容策略特征

- [Judgment] ...

## 8. 对方强项（客观描述）

1. ...

## 9. 对方弱点 / 我们的可切入点

1. ...
```

---

# 模板 B：关键词词池（CSV）

四份分市场文件 + 一份合并文件，字段见 `references/csv-schema.md` Schema A（27 字段，表头逐字节一致）。

**表头（直接复制，不要改动顺序与拼写）**：

```
keyword,market,country,language,source_type,source_detail,evidence_url,evidence_date,evidence_confidence,corroborated,search_intent,procurement_intent,funnel,word_count,competitor_domain,competitor_page,competitor_placement,competitor_strength,our_url,gap_status,intent_match_result,cannibalization_flag,search_volume,kd,cpc,serp_position,note
```

```
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-us.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-uk.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-ca.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-au.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keyword-pool.csv   ← 合并
```

每个市场文件内至少要有这些行的完整字段：

| keyword | market | source_type | evidence_url | evidence_date | evidence_confidence | corroborated | search_intent | procurement_intent | competitor_page | competitor_placement | competitor_strength | note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| acrylic box manufacturer | us | competitor-sitemap | https://…/products/acrylic-boxes | 2026-11-29 | High | true | Transactional | BOFU | https://…/products/acrylic-boxes | title\|h1 | Core | 对方分类页主词 |

抓取日无结果的标记：`market=uk`，`evidence_confidence=Unknown`，`note=Unknown / no autocomplete response`。

---

# 模板 C：跨市场对比（CSV）

字段见 Schema C（15 字段）。

**表头（直接复制）**：

```
keyword,us_present,us_confidence,uk_present,uk_confidence,ca_present,ca_confidence,au_present,au_confidence,markets_count,us_serp_position,uk_serp_position,ca_serp_position,au_serp_position,note
```附一份 Markdown 小结（放在 competitor-analysis 目录下的 `<competitor>-profile.md` §6 或单独文件）：

```markdown
## 跨市场核心词（三市场以上）

| 关键词 | US | UK | CA | AU | markets_count | 备注 |
|---|---|---|---|---|---|---|
| acrylic display stand manufacturer | High | High | High | — | 3 | 跨市场核心词，优先级上调一档 |

## 本地化长尾（单市场）

| 关键词 | 市场 | evidence_confidence | 本地化原因 |
|---|---|---|---|
| bespoke acrylic shop fitting display | uk | Medium | 英式用词 + shop fitting 场景 |
```

---

# 模板 D：关键词缺口

文件：`SEO-Management/keyword-gap/YYYY-MM-DD-keyword-gap.md` + 同名 `.csv`（Schema B，43 字段，是 Schema A 的超集）

**表头（直接复制）**：

```
keyword,market,country,language,source_type,source_detail,corroborated,procurement_intent,funnel,search_intent,word_count,competitor_domain,competitor_page,competitor_placement,competitor_strength,our_url,our_page_type,our_title,our_h1,our_content_depth,intent_match_result,intent_match_note,gap_status,score_purchase,score_intent,score_relevance,score_competition,score_total,priority,proposed_action,proposed_url,cannibalization_flag,cannibalization_note,evidence_source,evidence_url,evidence_date,evidence_country,evidence_confidence,search_volume,kd,cpc,serp_position,note
```

```markdown
# 关键词缺口分析 — <competitor> vs maxcustomacrylics.com

数据来源：[Measured] / [Estimated] / [Judgment]
搜索量 / KD / CPC / 排名：Unknown（未接入付费 API）
比对基准：SEO-Management/website-pages-inventory.md（<日期>）　抓取日期：<YYYY-MM-DD>
竞品类型验证：<competitor> = <Manufacturer/Supplier/...>，可比范围：<...>

## 1. 汇总

| Gap 状态 | 词数 | 其中 BOFU | 说明 |
|---|---|---|---|
| GAP（我们缺页） | | | |
| WEAK（我们有页但未覆盖该词/内容薄） | | | |
| COVERED | | | |
| N/A（与我们业务无关） | | | |
| Unknown（未完成比对） | | | |

## 2. 意图匹配验证汇总（URL 级）

| intent_match_result | 词数 | 说明 |
|---|---|---|
| MATCH | | |
| PARTIAL | | |
| MISMATCH | | 页面类型与搜索意图不符，须先修类型 |
| NO_PAGE | | |

## 3. 蚕食检测汇总

| cannibalization_flag | 词数 | 说明 |
|---|---|---|
| NONE | | |
| RISK | | 多页含同词根且未分工 |
| HIGH | | 多页争同一意图 |
| RESOLVED | | 已分工 |
| X-MARKET-RISK | | 跨市场同指一 URL |

### 3.1 蚕食明细与处置建议（只建议，不执行）

| 词 | 涉及的我们这边 URL | 各自 title / H1 | flag | 建议处置 |
|---|---|---|---|---|
| | | | | 合并 / 改写聚焦 / 301（需人工批准）|

> 本节只提建议。**不修改** `internal-link-approved.md`，不执行 301，不改代码。

## 4. GAP 明细（按评分降序）

| # | 关键词 | 市场 | 采购意图 | 对方页面 | 对方强度 | 我们对应 URL | 我方页面类型 | intent_match | 蚕食 | 建议动作 | 评分 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | | | BOFU | | Core | `new:/en/products/xxx` | Product-category | NO_PAGE | NONE | 新建分类页 | 78 |

## 5. WEAK 明细（改现页，成本最低）

| # | 关键词 | 我们的 URL | 现 title | 现 H1 | 正文词数 | 缺什么 | intent_match | 建议动作 | 评分 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | 无该词 / 正文 <300 词 | PARTIAL | 改 title+H1+补正文 | 65 |

## 6. MISMATCH 明细（先修页面类型，不进 P0/P1）

| 关键词 | 当前 URL | 当前类型 | 期望类型 | 建议 |
|---|---|---|---|---|

## 7. N/A 明细（对方做了我们不做的）

| 关键词 | 对方页面 | 原因 |
|---|---|---|

## 8. 待验证区（evidence_confidence = Low，不打分）

| 关键词 | 缺什么证据 | 怎么补 |
|---|---|---|
| | | 补抓一次竞品页面 title/H1 |

## 9. 对方覆盖优势总结

- 分类体系：[Judgment]
- 内容深度：[Measured 词数统计]
- 长尾覆盖：[Measured 词条数]
- 四市场覆盖：[Measured 各市场词数]
```

---

# 模板 E：优先布局清单

文件：`SEO-Management/keyword-opportunities/YYYY-MM-DD-keyword-opportunities.md` + 同名 `.csv`（Schema D，30 字段）

**表头（直接复制）**：

```
priority,batch,keyword,market,country,language,procurement_intent,search_intent,score_total,target_url,target_page_type,target_url_existing,proposed_title,proposed_h1,recommended_internal_links,rationale,evidence_source,evidence_url,evidence_date,evidence_country,evidence_confidence,intent_match_result,cannibalization_flag,next_action,owner,search_volume,kd,cpc,serp_position,note
```

```markdown
# 关键词优先布局清单 — <YYYY-MM-DD>

数据来源：[Measured] / [Estimated] / [Judgment]
搜索量 / KD / CPC / 排名：Unknown（未接入付费 API）
评分规则：references/keyword-scoring.md（采购价值30 + 意图25 + 相关性25 + 竞争20）

> 本文件是**建议**，不包含任何代码改动或内容发布。落地需另行走 `SEO-Management/internal-link-approved.md` 批准流程。

## 1. Batch 1 — P0，立即做（改动成本最低 × 采购价值最高）

| # | 关键词 | 市场 | 目标 URL | 页面类型 | 建议 title（≤60 字符）| 建议 H1 | 为什么是 P0 | 证据（来源/URL/日期/国家/可信度）| intent_match | 蚕食 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | | us | `/en/products/acrylic-boxes-2` | Product-category | | | 该页正文仅 150 词，title 未含采购词 | competitor-sitemap / https://… / 2026-11-29 / us / High | PARTIAL | NONE |

每条附：
- 建议内链来源（站内的 2–3 个入链位置，供 `internal-linking` 用）
- 与 SEO-RULES.md 相关约束（title ≤60、description 110–160、schema 要求）

## 2. Batch 2 — P1，本季度

（同表结构，按新建页为主）

## 3. Batch 3 — P2，观察 / 只做内容位

| 关键词 | 市场 | 建议载体 | 载体 URL | 说明 |
|---|---|---|---|---|

## 4. 建议新建页清单（按优先级）

| 建议路径 | 页面类型 | 目标词 | 市场 | 理由 | 是否已有相近页可扩写 |
|---|---|---|---|---|---|
| `/en/products/xxx` | Product-category | | us | 对方 N 个产品页占该主题，我们无对应页 | 否 |

路径必须遵守：带 `/en` 前缀；分类 slug 保留历史 `-2` 后缀；服务页走 `/en/services/`。
⚠️ **不要建议 `/en/industries/` 路径** —— 我们自己的行业页已于 2026-11-30 整段下线并 301 到分类页。
行业/应用类的新页面建议走 `/en/products/{category}`（扩写既有分类页）或 `new:/en/blog/...`。

## 5. 不建议做的事（附理由）

| 事项 | 理由 |
|---|---|

## 6. 待确认事项

- [ ] 用户需确认：xxx
```

---

## 通用要求

- 报告抬头统一写明三类数据来源和四个 Unknown 指标。
- 任何"对方比我们强"的结论都要附一条 `[Measured]` 证据（URL + 抓到的具体元素）或明确标 `[Judgment]`。
- 所有我们这边的 URL 建议必须符合 `SEO-RULES.md` §3.1 与 §5.1。
- 不在报告里出现任何具体搜索量、KD、CPC 数字，除非来自用户提供的导出并标注 `[User-provided]` + 导出日期。
- CSV 一律按 `references/csv-schema.md`：UTF-8 BOM、CRLF、表头逐字节一致、空值写 `Unknown`、多值用 `|`。
