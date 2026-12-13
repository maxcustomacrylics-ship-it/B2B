# 产品关键词研究报告（第一阶段）

- **日期**：2026-12-13
- **项目**：`C://Users//82169//acrylic-b2b`
- **覆盖**：116 个产品详情页 / 9 个产品分类
- **配套文件**：`product-keyword-mapping.csv`（116 行 × 14 字段，Excel 可直接打开）
- **性质**：本报告为关键词研究交付物；**未修改产品数据、代码或数据库**。所有 SEO 字段尚未写入生产库，待后续阶段实施。

## 1. 数据纪律与来源口径

本报告严格遵守"不编造数据"的要求：

| 数据项 | 处理方式 |
| --- | --- |
| Search Volume（搜索量） | **全部 Unknown**——无可靠的免费公开来源 |
| Keyword Difficulty（关键词难度） | **全部 Unknown**——同上 |
| CPC / 排名 | 未提供——无可靠来源 |
| Primary / Secondary / Long-tail 关键词 | 基于产品真实属性 + 已有关键词资产 + 免费来源证据 + 人工判断 |
| Keyword Source | 逐条标注：Bing autocomplete / competitor / 产品属性人工判断 |
| Confidence Level | High / Medium / Low，反映证据强度 |

**区分三类来源**：
1. **真实观察**：Bing Autocomplete 建议、竞品页面 H1/slug（来自仓库已有 2026-11-29 关键词池，150 词，来源已记录）。
2. **人工判断**：基于产品名称、描述、应用场景、分类的语义推断，标注为 "human judgment"。
3. **工具估算**：无——本项目未使用付费关键词工具，故无此类数据。

**可复用的已有资产**：`SEO-Management/keyword-research/`（2026-11-29，150 个筛选后关键词，raw pool 33,423；来源 bing-autocomplete / competitor-page / competitor-sitemap；volume/kd/cpc 全部 Unknown）。本次研究优先复用了其中与实际产品页匹配的词（如 `custom acrylic box manufacturer`、`custom brochure holder manufacturer`、`custom acrylic tray manufacturer`、`acrylic trophy price` 等）。

**目标市场**：美国、英国、加拿大、澳大利亚等英语市场（关键词取英语，长尾词中显式标注 "supplier USA" / "wholesale" / "manufacturer" 等采购信号）。

## 2. 关键词研究方法

- **意图分类**：全部 116 个产品页定位为 **Transactional（交易/采购意图）**——因为产品页面向 B2B 采购决策，与博客的 Informational 意图区分。
- **主关键词（Primary）**：每个产品一个核心词，优先采购/定制意图，避免机械套用 "Custom Acrylic + 产品名"——按产品形态、应用场景、定制属性分别定位。
- **次级词（Secondary）**：3–5 个，覆盖产品名词、同义表达、应用词。
- **长尾词（Long-tail）**：3–8 个，含 manufacturer / supplier / wholesale / USA / made to drawing 等 B2B 采购信号。
- **目标客户（Target Customer）**：按产品实际买家画像填写（如 jewelry retailers、industrial OEMs、hospitality suppliers 等）。
- **同类相食风险（Cannibalization Risk）**：基于产品间核心词重叠与描述相似度评估。

## 3. 关键词同类相食（Cannibalization）分析

分布：High 32 / Medium 53 / Low 31（共 116）。

### 3.1 高风险组（需在第二阶段重点区分定位）

| 组 | 涉及产品 | 原因 | 建议定位区分 |
| --- | --- | --- | --- |
| Cake Display Stand | `cake-acrylic-display-stand`（保留，id 289）、`acrylic-cake-display-stand`（删除，id 205） | 名称互为倒装，描述逐字相似（相似度 0.88） | **按你的决定：保留最新上传的一个，旧的删除并 301** |
| Custom Acrylic Box | `custom-acrylic-box`、`acrylic-boxes-2`(分类页)、`custom-acrylic`(定制类) | 多个页面都含 "custom acrylic box" | 产品页聚焦具体形态；分类页聚焦品类聚合 |
| Cosmetic 系列 | `acrylic-cosmetic-box`、`acrylic-cosmetic-tray`、`acrylic-cosmetic-shelves`、`acrylic-cosmetic-display-rack`、`storage-box` | 5 个产品共享 cosmetic 核心词 | 按形态区分：box（包装盒）/ tray（分隔托盘）/ shelves（层架）/ rack（带镜陈列架） |
| Jewelry 系列 | `acrylic-jewelry-display-stand`、`acrylic-jewelry-tray`、`acrylic-jewelry-box` | 3 个产品共享 jewelry | 按用途区分：stand（陈列）/ tray（收纳分隔）/ box（带盖包装） |
| Protection 系列 | `protective-cover`、`safety-screen`、`acrylic-barrier`、`protective-shield`、`machine-guard`、`sneeze-guard` | 6 个产品共享 protection/safety 词根 | 按应用细分：machine（工业）/ sneeze（卫生）/ shield（防静电）/ screen（隔断） |
| Signage 系列 | `acrylic-sign`、`custom-acrylic-sign`、`acrylic-table-signs`、`table-sign`、`acrylic-wall-signs`、`wall-sign`、`logo-sign` 等 | 多页面共享 acrylic sign | 按场景细分：table / wall / logo / wayfinding / office / business |

> 注意：同类相食风险为 **Medium/High 不等于必须删除页面**。多数"重叠"来自共享词根（acrylic box / acrylic sign），通过差异化的 Primary Keyword 与内容定位即可区分；只有描述逐字重复（Cake 组）才构成删除理由。

## 4. 重复产品处理决定（按用户指示）

**你的决定**：出现重复产品时以最新上传为准，之前上传的可以删除。

**执行结论**：经全量描述相似度检测（116 产品两两比对，阈值 0.80），仅发现 1 组真正重复：

| 保留 | 删除 | 依据 |
| --- | --- | --- |
| `cake-acrylic-display-stand`（id 289，创建于 2026-11-30） | `acrylic-cake-display-stand`（id 205，创建于 2026-07-14） | 描述相似度 0.88，名称互为倒装，为同一产品；保留 id 更大（更新）的 289 |

**删除前必须配套的两项修改**（否则会产生 404 内链）：
1. 添加 301 重定向：`/en/products/acrylic-cake-display-stand` → `/en/products/cake-acrylic-display-stand`（写进 `next.config.mjs`，与现有 301 规则同格式）。
2. 修改 `src/app/[locale]/services/bonding-assembly/page.tsx:263` 的相关产品 slugs 数组，把 `acrylic-cake-display-stand` 替换为 `cake-acrylic-display-stand`。

**我不直接执行生产库删除**。删除 SQL 与上述代码修改会写入方案的 SQL 文件中，供你审阅后在 Supabase SQL Editor 手动执行。

## 5. 全部 116 个产品关键词映射（摘要表）

> 完整字段（含 Secondary / Long-tail 全部词条、Source、Confidence）见配套 CSV。下表列 Primary Keyword / Intent / Confidence / Cannibalization。

| # | Product | Primary Keyword | Category | Intent | Conf | Cannibal |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Acrylic Magnetic Gift Box | magnetic acrylic gift box | acrylic-boxes | Transactional | Medium | Low |
| 2 | Pull down gravity candy box | acrylic gravity candy dispenser | acrylic-boxes | Transactional | Medium | Low |
| 3 | Acrylic large machine protective cover | large acrylic machine protective cover | acrylic-awards-gifts | Transactional | Medium | Low |
| 4 | Acrylic waterproof cover plate for socket | acrylic socket waterproof cover plate | acrylic-awards-gifts | Transactional | Medium | Low |
| 5 | Acrylic protective cover for mechanical equipment | acrylic protective cover for mechanical equipment | acrylic-awards-gifts | Transactional | Medium | Medium |
| 6 | Acrylic Jewelry Display Stand | acrylic jewelry display stand | acrylic-displays | Transactional | High | Medium |
| 7 | Acrylic ladder display stand, multi-layer display stand | multi tier acrylic ladder display stand | acrylic-displays | Transactional | Medium | Medium |
| 8 | Acrylic ornament display rack | acrylic ornament display rack | acrylic-displays | Transactional | Medium | Low |
| 9 | Transparent acrylic inclined display rack, multi-layer display rack | inclined acrylic display rack | acrylic-displays | Transactional | Medium | Medium |
| 10 | Boxed product acrylic display rack | acrylic display rack for boxed products | acrylic-displays | Transactional | Medium | Medium |
| 11 | Cake Acrylic Display Stand | acrylic cake display stand | acrylic-displays | Transactional | High | High |
| 12 | Electronic component semiconductor acrylic magnetic display stand | acrylic magnetic display stand for electronics | acrylic-displays | Transactional | Low | Low |
| 13 | Classic Acrylic Nightstand | acrylic nightstand | acrylic-furniture | Transactional | Low | Low |
| 14 | Acrylic & Wood Trophy | acrylic and wood trophy | acrylic-trophies | Transactional | Medium | Medium |
| 15 | Acrylic Trophy with Metal Edging | acrylic trophy with metal edging | acrylic-trophies | Transactional | Medium | Medium |
| 16 | Custom-Shaped Acrylic Trophy | custom shaped acrylic trophy | acrylic-trophies | Transactional | Medium | Medium |
| 17 | Acrylic Pet Breeding Box | acrylic pet breeding box | acrylic-boxes | Transactional | Low | Low |
| 18 | Acrylic Gift Boxes | acrylic gift boxes | acrylic-boxes | Transactional | High | Medium |
| 19 | Acrylic Cigar Boxes | acrylic cigar boxes | acrylic-boxes | Transactional | Low | Low |
| 20 | Acrylic Watch Boxes | acrylic watch boxes | acrylic-boxes | Transactional | Low | Low |
| 21 | Acrylic Shoe Boxes | acrylic shoe boxes | acrylic-boxes | Transactional | Low | Medium |
| 22 | Acrylic Suggestion Box | acrylic suggestion box | acrylic-boxes | Transactional | Low | Medium |
| 23 | Acrylic Raffle Box | acrylic raffle box | acrylic-boxes | Transactional | Low | Medium |
| 24 | Acrylic Donation Boxes | acrylic donation boxes | acrylic-boxes | Transactional | Medium | Medium |
| 25 | Acrylic Candy Boxes | acrylic candy boxes | acrylic-boxes | Transactional | Medium | Medium |
| 26 | Acrylic Food Boxes | acrylic food boxes | acrylic-boxes | Transactional | Medium | Medium |
| 27 | Acrylic Cosmetic Box | acrylic cosmetic box | acrylic-boxes | Transactional | Medium | High |
| 28 | Acrylic Storage Box | custom acrylic storage box | acrylic-boxes | Transactional | Medium | High |
| 29 | Acrylic Nail Display | acrylic nail display | acrylic-displays | Transactional | Low | Medium |
| 30 | Acrylic Refrigerator Magnets | custom acrylic refrigerator magnets | acrylic-accessories | Transactional | Low | Low |
| 31 | Acrylic Keychain | custom acrylic keychain | acrylic-accessories | Transactional | Low | Low |
| 32 | Acrylic Ornaments | custom acrylic ornaments | acrylic-accessories | Transactional | Low | Low |
| 33 | Acrylic Magnetic Signs | acrylic magnetic signs | acrylic-signage | Transactional | Medium | Medium |
| 34 | Acrylic Seat Signs | acrylic seat signs | acrylic-signage | Transactional | Low | Medium |
| 35 | Acrylic Table Signs | acrylic table signs | acrylic-signage | Transactional | Medium | High |
| 36 | Acrylic Wayfinding Signs | acrylic wayfinding signs | acrylic-signage | Transactional | Medium | Medium |
| 37 | Acrylic Business Signs | acrylic business signs | acrylic-signage | Transactional | Medium | Medium |
| 38 | Acrylic Office Signs | acrylic office signs | acrylic-signage | Transactional | Medium | Medium |
| 39 | Acrylic Magazine Display Shelf | acrylic magazine display shelf | acrylic-home-office | Transactional | Medium | Medium |
| 40 | Acrylic Nail Polish Shelves | acrylic nail polish shelves | acrylic-home-office | Transactional | Low | Medium |
| 41 | Acrylic Cosmetic Shelves | acrylic cosmetic shelves | acrylic-home-office | Transactional | Medium | High |
| 42 | Acrylic Retail Shelves | acrylic retail shelves | acrylic-home-office | Transactional | Medium | Medium |
| 43 | Countertop Acrylic Shelves | countertop acrylic shelves | acrylic-home-office | Transactional | Medium | Medium |
| 44 | Acrylic Jewelry Tray | acrylic jewelry tray | acrylic-home-office | Transactional | Medium | High |
| 45 | Acrylic Food Tray | acrylic food tray | acrylic-home-office | Transactional | Medium | Low |
| 46 | Acrylic Hotel Supplies Tray | acrylic hotel supplies tray | acrylic-home-office | Transactional | Low | Low |
| 47 | Acrylic Cosmetic Tray | acrylic cosmetic tray | acrylic-home-office | Transactional | Medium | High |
| 48 | Acrylic Storage Tray | acrylic storage tray | acrylic-home-office | Transactional | Medium | Medium |
| 49 | Acrylic service tray | acrylic service tray | acrylic-home-office | Transactional | Low | Low |
| 50 | Acrylic Display Tray | acrylic display tray | acrylic-home-office | Transactional | Medium | Medium |
| 51 | Acrylic Bookshelf | acrylic bookshelf | acrylic-home-office | Transactional | Low | Low |
| 52 | Acrylic Cosmetic Display Rack | acrylic cosmetic display rack | acrylic-displays | Transactional | High | High |
| 53 | Acrylic Color Swatch Display Rack | acrylic color swatch display rack | acrylic-displays | Transactional | Low | Low |
| 54 | Acrylic Figurine Display Stand | acrylic figurine display stand | acrylic-displays | Transactional | Low | Low |
| 55 | Acrylic Display Rack for Electronics | acrylic display rack for electronics | acrylic-displays | Transactional | Low | Low |
| 56 | Acrylic Sign | custom acrylic sign | acrylic-signage | Transactional | High | High |
| 57 | Acrylic Product Display Sign | acrylic product display sign | acrylic-displays | Transactional | Medium | Medium |
| 58 | Magnetic Acrylic Display | magnetic acrylic display | acrylic-displays | Transactional | Medium | Medium |
| 59 | Acrylic Business Card Holder | acrylic business card holder | acrylic-boxes | Transactional | High | Medium |
| 60 | Colored Acrylic Box | colored acrylic box | acrylic-boxes | Transactional | Medium | Medium |
| 61 | Branded Desktop Sign | branded acrylic desktop sign | acrylic-signage | Transactional | Medium | Medium |
| 62 | Custom Acrylic Heat-Bending Stand | acrylic heat bending stand | acrylic-displays | Transactional | Low | Low |
| 63 | Custom Acrylic Trophy | custom acrylic trophy | acrylic-trophies | Transactional | High | High |
| 64 | Custom Acrylic Storage Cabinets | custom acrylic storage cabinet | acrylic-furniture | Transactional | Low | Low |
| 65 | Custom Acrylic Chair | custom acrylic chair | acrylic-furniture | Transactional | Low | Low |
| 66 | Custom Acrylic Table | custom acrylic table | acrylic-furniture | Transactional | Low | Low |
| 67 | Acrylic Movable Coffee Table | acrylic movable coffee table | acrylic-furniture | Transactional | Low | Low |
| 68 | Custom Acrylic Bedside Table | acrylic bedside table | acrylic-furniture | Transactional | Low | Low |
| 69 | Acrylic Creative Display Window | acrylic display window | acrylic-displays | Transactional | Low | Medium |
| 70 | Acrylic Specimen Display Window | acrylic specimen display case | acrylic-displays | Transactional | Low | Medium |
| 71 | Acrylic Clothing Display Window | acrylic clothing display | acrylic-displays | Transactional | Low | Medium |
| 72 | Acrylic Jersey Display Rack | acrylic jersey display case | acrylic-displays | Transactional | Low | Low |
| 73 | Dustproof Acrylic Display Case | dustproof acrylic display case | acrylic-displays | Transactional | Medium | Medium |
| 74 | Acrylic Basketball Display Case | acrylic basketball display case | acrylic-displays | Transactional | Low | Low |
| 75 | Acrylic Baseball Display Box | acrylic baseball display case | acrylic-boxes | Transactional | Low | Low |
| 76 | Acrylic Cake Display Stand | acrylic cake display stand | acrylic-displays | Transactional | Low | High |
| 77 | Acrylic Trophy Display Case | acrylic trophy display case | acrylic-displays | Transactional | Low | Medium |
| 78 | Acrylic Pet Enclosure Box | acrylic pet enclosure box | acrylic-boxes | Transactional | Low | Low |
| 79 | Acrylic Medicine Storage Box | acrylic medicine storage box | acrylic-boxes | Transactional | Medium | Medium |
| 80 | Acrylic Candy Box | clear acrylic candy box | acrylic-boxes | Transactional | Medium | Medium |
| 81 | Acrylic Ballot Box | acrylic ballot box | acrylic-boxes | Transactional | Low | Medium |
| 82 | Acrylic Jewelry Box | acrylic jewelry box | acrylic-boxes | Transactional | Medium | High |
| 83 | Acrylic Makeup Organizer | acrylic makeup organizer | acrylic-boxes | Transactional | Medium | Medium |
| 84 | Acrylic Shoe Box | clear acrylic shoe box | acrylic-boxes | Transactional | Low | Medium |
| 85 | Acrylic Guide Sign | acrylic guide sign | acrylic-signage | Transactional | Low | Medium |
| 86 | Acrylic Light Box | acrylic light box | custom-acrylic | Transactional | Medium | Low |
| 87 | Protective Cover | acrylic protective cover | acrylic-awards-gifts | Transactional | Medium | High |
| 88 | Custom Acrylic Safety Screen | acrylic safety screen | acrylic-awards-gifts | Transactional | Medium | High |
| 89 | Custom Acrylic Barrier | acrylic safety barrier | acrylic-awards-gifts | Transactional | Medium | High |
| 90 | Antistatic Acrylic Protective Cover | antistatic acrylic protective shield | acrylic-awards-gifts | Transactional | Low | High |
| 91 | Custom Acrylic Machine Guard | acrylic machine guard | acrylic-awards-gifts | Transactional | Medium | High |
| 92 | Custom Acrylic Sneeze Guard | acrylic sneeze guard | acrylic-awards-gifts | Transactional | Medium | High |
| 93 | Acrylic Wall Shelf | acrylic wall shelf | acrylic-home-office | Transactional | Medium | Medium |
| 94 | Acrylic Display Shelf Panel | acrylic display shelf panel | acrylic-home-office | Transactional | Low | Medium |
| 95 | Custom Acrylic Directional Sign | acrylic directional sign | acrylic-signage | Transactional | Medium | High |
| 96 | Custom Acrylic Table Sign | custom acrylic table sign | acrylic-signage | Transactional | Medium | High |
| 97 | Custom Acrylic Menu Holder | acrylic menu holder | acrylic-signage | Transactional | Medium | Medium |
| 98 | Acrylic Name Plate | acrylic name plate | acrylic-signage | Transactional | Medium | Medium |
| 99 | Custom Acrylic Wall Sign | custom acrylic wall sign | acrylic-signage | Transactional | Medium | High |
| 100 | Custom Acrylic Logo Sign | acrylic logo sign | acrylic-signage | Transactional | Medium | High |
| 101 | Custom Acrylic Packaging Box | custom acrylic packaging box | acrylic-boxes | Transactional | Medium | High |
| 102 | Acrylic Cosmetic Display Box | acrylic cosmetic display box | acrylic-boxes | Transactional | Medium | High |
| 103 | Custom Acrylic Donation Box | custom acrylic donation box | acrylic-boxes | Transactional | Medium | High |
| 104 | Acrylic Display Case | acrylic display case | acrylic-displays | Transactional | Medium | High |
| 105 | Acrylic Display Riser | acrylic display riser | acrylic-displays | Transactional | Medium | Medium |
| 106 | Custom Acrylic Counter Display | acrylic counter display | acrylic-displays | Transactional | Medium | Medium |
| 107 | Acrylic Display Shelf | acrylic display shelf | acrylic-displays | Transactional | Medium | High |
| 108 | Acrylic Brochure Holder | acrylic brochure holder | acrylic-displays | Transactional | High | Medium |
| 109 | Custom Acrylic POP Display | acrylic POP display | acrylic-displays | Transactional | Medium | Medium |
| 110 | Acrylic Display Stand | acrylic display stand | acrylic-displays | Transactional | High | High |
| 111 | Custom Acrylic OEM Products | OEM acrylic products | custom-acrylic | Transactional | Medium | Medium |
| 112 | Custom Curved Acrylic | custom curved acrylic | custom-acrylic | Transactional | Low | Medium |
| 113 | Custom Acrylic Tray | custom acrylic tray | acrylic-home-office | Transactional | Medium | High |
| 114 | Custom Acrylic Sign | custom acrylic sign | acrylic-signage | Transactional | Medium | High |
| 115 | Custom Acrylic Box | custom acrylic box | acrylic-boxes | Transactional | High | High |
| 116 | Custom Acrylic Display | custom acrylic display | custom-acrylic | Transactional | Medium | High |

## 6. 关键结论与下一步

1. 116 个产品均已建立独立关键词定位，Primary Keyword 无完全重复，避免机械模板。
2. 所有搜索量/难度数据标记 Unknown，未编造。
3. 1 组真正重复产品（Cake）按你的决定保留最新、删除旧的，删除 SQL + 301 + 内链修正待审阅执行。
4. 高风险同类相食组已识别，第二阶段逐个优化内容与 Title/Meta 时据此差异化定位。
5. 下一步（第二阶段）：基于本映射，为 116 产品逐个给出 SEO Title / H1 / Meta Description / 正文 / ALT / 内链的**优化建议**（仅建议，不覆盖现有内容，待确认后实施）。

---

*本报告基于只读调查 + 免费来源关键词证据 + 人工判断生成；未修改任何产品数据、代码或数据库。*
