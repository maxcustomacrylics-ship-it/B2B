# CSV 字段规范（统一 Schema）

本 skill 产出的**全部 CSV** 遵循本规范，保证下游可以直接合并分析。

## 通用约定

| 项 | 规则 |
|---|---|
| 编码 | UTF-8 with BOM（Excel 直接双击不乱码） |
| 换行 | `\r\n`（Windows 友好，pandas / csv 标准库均可读） |
| 分隔符 | 逗号 `,` |
| 表头 | 第一行，字段名全小写 snake_case，**逐字节一致** |
| 空值 | 写 `Unknown`（原因另附在 `note` 字段），**不写空字符串，不写 0** |
| 多值字段 | 用 `|` 分隔，**不用逗号**（否则破坏 CSV 结构） |
| 排序 | 词池按 `market` → `keyword` 字母序；gap 表按 `score_total` 降序 → `keyword` |
| 行结束 | 每行末尾有换行符 |

## 文件清单与 schema 归属

| 文件 | Schema | 说明 |
|---|---|---|
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-{us,uk,ca,au}.csv` | **A** | 四市场独立词池 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keyword-pool.csv` | **A** | 四市场合并词池（= 四份纵向拼接，字段不变） |
| `SEO-Management/keyword-research/YYYY-MM-DD-cross-market-keyword-comparison.csv` | **C** | 跨市场对比 |
| `SEO-Management/keyword-gap/YYYY-MM-DD-keyword-gap.csv` | **B** | 缺口表（宽表，含评分） |
| `SEO-Management/keyword-opportunities/YYYY-MM-DD-keyword-opportunities.csv` | **D** | 机会清单 |

---

## Schema A — 关键词词池

表头（**必须逐字节一致**）：

```
keyword,market,country,language,source_type,source_detail,evidence_url,evidence_date,evidence_confidence,corroborated,search_intent,procurement_intent,funnel,word_count,competitor_domain,competitor_page,competitor_placement,competitor_strength,our_url,gap_status,intent_match_result,cannibalization_flag,search_volume,kd,cpc,serp_position,note
```

| 字段 | 取值 | 说明 |
|---|---|---|
| `keyword` | 文本 | 归一化后（小写、去标点、单复数归一） |
| `market` | `us`/`uk`/`ca`/`au` | 数据集归属市场 |
| `country` | `United States`/`United Kingdom`/`Canada`/`Australia` | 人类可读国家 |
| `language` | `en` | 取证语言 |
| `source_type` | `autocomplete`/`serp-related`/`serp-paa`/`serp-organic`/`competitor-sitemap`/`competitor-page`/`competitor-internal-search`/`bing-autocomplete`/`user-provided` | 来源类型 |
| `source_detail` | 文本 | 具体种子词或接口参数（如 `seed=acrylic+manufacturer&gl=us`） |
| `evidence_url` | URL 或 `Unknown` | 证据所在的具体页面 URL |
| `evidence_date` | ISO 日期 | 抓取日期 |
| `evidence_confidence` | `High`/`Medium`/`Low` | 见 SKILL.md §4.1 |
| `corroborated` | `true`/`false` | ≥2 个独立来源出现 |
| `search_intent` | `Informational`/`Commercial`/`Transactional`/`Navigational` | |
| `procurement_intent` | `BOFU`/`MOFU`/`TOFU` | |
| `funnel` | `BOFU`/`MOFU`/`TOFU` | 与 `procurement_intent` 同值，便于筛选 |
| `word_count` | 整数 | 词数 |
| `competitor_domain` | 域名 | 词来源的竞品（跨竞品合并时区分用） |
| `competitor_page` | URL 或 `Unknown` | 该词在竞品站对应的具体页面 |
| `competitor_placement` | `title`/`h1`/`body`/`slug`/`nav`/`internal-search` | 出现位置，多值用 `\|` |
| `competitor_strength` | `Core`/`Page-level`/`Structural` | 见 SKILL.md Phase 4 |
| `our_url` | URL 或 `Unknown` | 我们这边的对应 URL |
| `gap_status` | `GAP`/`WEAK`/`COVERED`/`NA`/`Unknown` | |
| `intent_match_result` | `MATCH`/`PARTIAL`/`MISMATCH`/`NO_PAGE`/`Unknown` | 见 SKILL.md §5.1 |
| `cannibalization_flag` | `NONE`/`RISK`/`HIGH`/`RESOLVED`/`X-MARKET-RISK`/`Unknown` | 见 SKILL.md §5.2 |
| `search_volume` | 恒为 `Unknown` | 本 skill 不使用付费 API |
| `kd` | 恒为 `Unknown` | 同上 |
| `cpc` | 恒为 `Unknown` | 同上 |
| `serp_position` | `Unknown` 或 `SERP #N` | 只有本次实测才填，带市场与日期语义 |
| `note` | 文本 | 人工备注；歧义说明；Unknown 原因 |

> **Schema A 的合并文件**必须由四份分市场文件**纵向拼接**得到，不做任何字段变换或重命名。这样 `cat us uk ca au > pool.csv` 结果与合并文件一致。

---

## Schema B — 关键词缺口表

```
keyword,market,country,language,source_type,source_detail,corroborated,procurement_intent,funnel,search_intent,word_count,competitor_domain,competitor_page,competitor_placement,competitor_strength,our_url,our_page_type,our_title,our_h1,our_content_depth,intent_match_result,intent_match_note,gap_status,score_purchase,score_intent,score_relevance,score_competition,score_total,priority,proposed_action,proposed_url,cannibalization_flag,cannibalization_note,evidence_source,evidence_url,evidence_date,evidence_country,evidence_confidence,search_volume,kd,cpc,serp_position,note
```

Schema B 是 Schema A 的**超集**（A 的全部字段都在 B 里，字段名完全一致），
因此可以按 `(keyword, market, competitor_domain)` 与词池做 **LEFT JOIN**，不产生列名冲突。

相比 Schema A 增加的字段：

| 字段 | 说明 |
|---|---|
| `our_page_type` | `Product`/`Product-category`/`Service`/`Industry`/`Article`/`Guide`/`Listing`/`Contact`/`None` |
| `our_title` | 实测 `<title>` 原文（无则 `Unknown`） |
| `our_h1` | 实测 `<h1>` 原文 |
| `our_content_depth` | 实测正文词数（整数） |
| `intent_match_note` | 一句话说明匹配/不匹配原因与应改成什么页面类型 |
| `proposed_action` | `new-page`/`rewrite-existing`/`add-content`/`merge`/`redirect`/`skip` |
| `proposed_url` | 建议 URL（新建时形如 `/en/products/xxx`） |
| `cannibalization_note` | 蚕食处置建议（只建议，不执行） |
| `evidence_*` 五项 | 与 Schema A 同名同义，**必须完整** |

**主键**：`(keyword, market, competitor_domain)`。同一词在不同竞品下是不同行，不去重。

---

## Schema C — 跨市场对比表

```
keyword,us_present,us_confidence,uk_present,uk_confidence,ca_present,ca_confidence,au_present,au_confidence,markets_count,us_serp_position,uk_serp_position,ca_serp_position,au_serp_position,note
```

- `*_present`：`true`/`false`
- `*_confidence`：该市场的 `evidence_confidence`
- `*_serp_position`：`Unknown` 或 `SERP #N`
- `markets_count`：整数 0–4

---

## Schema D — 机会清单

```
priority,batch,keyword,market,country,language,procurement_intent,search_intent,score_total,target_url,target_page_type,target_url_existing,proposed_title,proposed_h1,recommended_internal_links,rationale,evidence_source,evidence_url,evidence_date,evidence_country,evidence_confidence,intent_match_result,cannibalization_flag,next_action,owner,search_volume,kd,cpc,serp_position,note
```

| 字段 | 说明 |
|---|---|
| `priority` | `P0`/`P1`/`P2`/`P3` |
| `batch` | `Batch 1`/`Batch 2`/`Batch 3`/`Hold` |
| `target_url` | 建议目标 URL（现有或新建） |
| `target_page_type` | 同 Schema B 的 `our_page_type` 取值 |
| `target_url_existing` | `true`/`false` —— 现页可改 or 需新建 |
| `proposed_title` | 建议 title（≤60 字符） |
| `proposed_h1` | 建议 H1 |
| `recommended_internal_links` | 站内入链建议位置，URL 用 `\|` 分隔 |
| `next_action` | `draft-brief`/`schedule-rewrite`/`request-approval`/`verify-evidence` |
| `owner` | `Unknown`（本 skill 不指派） |

---

## 三方合并（词池 × 缺口 × 机会）

三份 CSV 用同一主键对齐，可直接 pandas merge：

```python
import pandas as pd
pool = pd.read_csv('...-keyword-pool.csv')
gap  = pd.read_csv('...-keyword-gap.csv')
opp  = pd.read_csv('...-keyword-opportunities.csv')

df = (pool
      .merge(gap, on=['keyword','market','competitor_domain'], how='outer', suffixes=('_pool','_gap'))
      .merge(opp, on=['keyword','market'], how='left'))
```

要点：
- 主键 = `(keyword, market, competitor_domain)`。Schema D 无 `competitor_domain` 列，机会清单本身是跨竞品汇总的，只按 `(keyword, market)` 对齐。
- 因为 B ⊇ A、B 与 D 的公共列同名，merge 不会出现 `keyword_x` / `keyword_y` 之外的歧义后缀；`suffixes` 里的 `_pool`/`_gap` 只作用于公共列。
- 若同一 `(keyword, market)` 在 Schema D 出现多行（多个竞品都建议了同一目标 URL），`merge` 会产生行展开 —— 这是预期的，用 `indicator=True` 区分来源。

## 自动校验（推荐）

本 skill 自带校验脚本，出报告前跑一遍：

```bash
python3 .claude/skills/acrylic-competitor-analysis/scripts/validate_csv.py   SEO-Management/keyword-research/   SEO-Management/keyword-gap/   SEO-Management/keyword-opportunities/
```

校验内容：表头逐字节一致、BOM/CRLF、每行字段数、空值必须写 Unknown、
`search_volume`/`kd`/`cpc` 不得出现数字、多值字段不得含逗号、
枚举取值合法、Schema B 的五项证据字段齐全、Schema D 的意图匹配与蚕食字段齐全。

退出码 0 = 全部通过，1 = 有 FAIL。**任何 FAIL 未修完不得交付报告。**

## 跨文件合并检查清单

出报告前自检：

- [ ] 全部 CSV 表头字段名与本规范一致（拼写、顺序都一致）
- [ ] 合并词池 = 四份分市场文件的纵向拼接
- [ ] 所有 `Unknown` 位置有 `note` 说明原因
- [ ] 所有多值字段用 `|` 分隔，无裸逗号
- [ ] 无 `search_volume`/`kd`/`cpc` 的具体数字
- [ ] Schema B 每行都有 `evidence_*` 五项
- [ ] Schema D 每行都有 `intent_match_result` 与 `cannibalization_flag`
- [ ] 同一 `(keyword, market)` 在 Schema A 内不重复出现（分市场文件内）；Schema B 中可因多竞品重复
- [ ] 编码 UTF-8 BOM，换行 CRLF
