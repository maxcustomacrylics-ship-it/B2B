---
name: acrylic-competitor-analysis
version: 1.0.0
description: "竞品分析与关键词缺口挖掘：抓取竞争对手站点结构（分类/产品/应用/博客），用免费来源（Google SERP、Autocomplete、Related Searches）挖词，输出竞品核心词、长尾词、采购意图词，与 maxcustomacrylics.com 现有 URL 逐一比对，产出关键词缺口与优先布局机会。使用时机：用户说'分析竞品''竞品词''关键词缺口''对标同行''看看别人在做什么词'。关键词研究与聚类请用 keyword-research / keyword-cluster。"
license: Apache-2.0
when_to_use: "Use when the user wants competitor keyword/structure analysis, a keyword gap against our own site, or a prioritized keyword opportunity list for Max Custom Acrylics. 竞品分析、关键词缺口、竞品词挖掘。"
argument-hint: "<competitor domain> [competitor domain ...] | --gap | --opportunities"
---

# 竞品分析与关键词缺口（Acrylic Competitor Analysis）

面向 **Max Custom Acrylics**（https://www.maxcustomacrylics.com，海外 B2B 定制亚克力制造）的竞品逆向分析流程。

产出三件东西：

1. **竞品结构画像** —— 对方的产品分类树、产品页/应用页/博客覆盖结构。
2. **关键词缺口表** —— 对方在打、我们没覆盖（或覆盖很弱）的词，逐条对应到我们现有 URL 或"需新建页"。
3. **优先布局清单** —— 按 B2B 采购价值排序的落地顺序建议。

## 不可逾越的边界（先读这一节）

| 允许 | 禁止 |
|---|---|
| 读取竞品公开页面、抓 sitemap / robots / 导航 | ❌ 抓取需登录、付费墙或明确禁止抓取的页面 |
| 使用 Google Autocomplete / Related Searches / SERP 免费结果 | ❌ 任何付费 SEO API（Ahrefs/Semrush/DataForSEO/SerpApi/关键词工具的付费档） |
| 输出建议文档、CSV、Markdown | ❌ 自动改网站代码、改文案、建页面 |
| 提议页面结构与关键词映射 | ❌ 自动提交 Git / 部署 / 发布内容 |
| 标注 Unknown 与数据来源 | ❌ 编造搜索量、KD、CPC、排名、外链数 |
| 覆盖现有 Skills | ❌ 修改或删除 `.claude/skills/` 下其他 skill |

**数据诚实性规则（硬性）**

- 每个数字必须有来源。来源分三档，写进报告里：
  - `[Measured]` —— 我这次实际抓到的（HTTP 状态码、sitemap 里的 URL 条数、页面上真实存在的 H1、Autocomplete 返回的字符串、SERP 第 1 条结果的域名）。
  - `[Estimated]` —— 我根据抓到的证据推算的（须写清推算依据，例如"按 sitemap 目录层级推算约 9 个分类"）。
  - `[Judgment]` —— 我的主观判断（须写清判断理由）。
- **搜索量 / KD / CPC 一律 `Unknown`**。本 skill 不产出这三个数字。若用户自己提供了这些数据（来自他自有的 Ahrefs 导出、GSC 导出等），可以引用，但必须标注来源为 `[User-provided]`，并写清是哪一天、哪个市场、哪个工具。
- 排名同理。除非本次会话真的抓到了 SERP 第 N 位，否则记 `Unknown`。SERP 位次只在抓取当天有效，报告里必须带抓取日期。
- 拿不到的数据写 `Unknown`，**不要**用 `0` 冒充（`0` 会被下游当成"确实没有"，是错的）。
- 区分"对方没做这个页面"（实测 sitemap/导航里没有） vs "对方做了但我没抓到"（抓取失败）。后者标 `Unknown / not crawled`。

**禁止自动修改代码** —— 本 skill 的全部输出都是文档和 CSV。落地到站点属于 `internal-linking` / `technical-audit` 等 skill 或人工改动的范围。

---

## 预处理（每次开工先做）

1. 读 `.seo-context.md` —— 已有的站点事实、目标市场、money page 目标词不要重新发明。
2. 读 `SEO-Management/website-pages-inventory.md` —— 我们自己的 URL 清单（195+ 可索引页），这是后面做 gap 比对的事实底座。
3. 读 `SEO-Management/website-architecture.md` —— 分类体系与数据来源。
4. 若本次分析需要新的站点事实（例如某分类当前产品数），以 `SEO-Management/website-pages-inventory.md` 为准，并在报告里标注该清单的日期；清单超过 30 天或明显过期时，先用一次 sitemap 抓取校正再写报告。
5. 确认本次的**目标竞品**和**目标市场**。默认市场顺序：美国 → 英国 → 加拿大 → 澳大利亚。

> 本项目技术栈：Next.js 14.2.35 App Router + TypeScript strict + Tailwind + next-intl（`/en` 强制前缀）+ Supabase + Vercel。
> 产品数据在 Supabase，页面走 `src/lib/data-store.ts`；服务页是硬编码 JSX（无 CMS 路径，改动需重新部署 —— 这决定了竞品"服务页"这类目标，我们落到哪里最省事）。
> ⚠️ **我们自己的站已没有行业页**：2026-11-30 起 `/en/industries/*` 与 `/en/custom-solutions/industries` 整段下线（20 个详情页 + 2 个 hub），URL 全部 301 到 9 个产品分类页。竞品**对方**的行业/应用页仍要照常抓取；只是"我们这边对应的 URL"只能落到分类页或 `new:` 建议上。

**竞品发现**（用户没指定竞品时）：不要凭记忆编域名。用下面两条免费路径拿候选，再让用户确认：

- 在 Google（按目标市场加 `site:` 或直接搜关键词）搜我们的 money page 目标词（见 `.seo-context.md` 的 money page 表），记录 SERP 中反复出现的域名。
- 查行业名录类结果：亚克力加工/展示架 OEM 的 B2B 目录页。

拿到候选域名后，**先问用户确认要分析哪 2–4 家**，再动手。分析 3 家以上要花很多抓取预算。

---

## 执行流程

按阶段推进，每阶段开始时向用户播报 `[Phase X/7: 名称]`。

### Phase 1/7: 竞品画像与结构抓取

#### 1.1 竞品类型真实性验证（必做，先于一切词分析）

在把一个域名当成"竞争对手"之前，必须先判定它**到底是什么类型的生意**。类型不同，能比的维度完全不同：

- **Manufacturer（制造商）** —— 与我们同类，可直接比产品结构、MOQ、工艺能力、询盘路径。
- **Supplier（贸易商/供应商）** —— 转售或整合供应，可能有分类结构但无工艺深度；可比分类覆盖，工艺页不可比。
- **Distributor（分销商）** —— 代理多个品牌，可比品类广度与渠道词，不可比价格体系。
- **Retailer（零售商）** —— 面向 C 端/小 B 端现货零售，**不可比**我们的"定制 + RFQ"模型。
- **Marketplace（平台）** —— Alibaba / Made-in-China / Global Sources 等。它们**不是**业务竞品，只能当 SERP 竞争环境参考（占用 SERP 位置、制造竞争难度）。

**判定方法（全部 `[Measured]`，逐条举证）**：

| 证据 | 指向 |
|---|---|
| 存在工艺/能力页（laser cutting、CNC、polishing、bending、bonding）且描述自有设备 | Manufacturer |
| 存在 MOQ / sample / lead time / tooling / 文件要求页 | Manufacturer |
| 页面上自称 "manufacturer" / "factory" / "we are a factory" | 需佐证，不单独成立 |
| 分类页只有产品图 + 价格，无工艺描述 | Supplier / Distributor |
| 站点有 cart / checkout / 零售配送政策 / 库存状态 | Retailer |
| 域名本身是平台，或站内大量来自第三方卖家的 SKU | Marketplace |
| 品牌名与产品名不匹配（代理多品牌） | Distributor |

**输出要求**：每个候选域名给出 `competitor_type` + `type_evidence`（至少 2 条实测证据）+ `comparable_to_us`（Yes / Partial / No）+ `comparison_scope`（可比什么、不可比什么）。

**"自称 manufacturer 但实为 reseller" 是常见陷阱** —— 必须用证据推翻或确认，不得采信自述。

若判定为 `Retailer` / `Marketplace`，只提取 SERP 竞争环境与分类命名参考，**不**进入 gap 比对与机会清单。

#### 1.2 结构抓取

对每个通过类型验证的竞品域名，采集下列**事实**（全部 `[Measured]`）：

1. `robots.txt` —— 看有没有 `Disallow` 关键目录，有没有 `Sitemap:` 声明。
2. `sitemap.xml`（及 sitemap index）—— 展开所有子 sitemap，取全部 URL。
3. 从 sitemap URL 里按路径层级归类：
   - 产品分类页（一般 1–2 层路径，如 `/product-category/`、`/collections/`、`/products/`）
   - 产品详情页（更深一级）
   - 应用/行业页（`/industries/`、`/applications/`、`/solutions/`、`/usages/`）
   - 服务/工艺页（`/services/`、`/capabilities/`、`/manufacturing/`）
   - 博客/文章（`/blog/`、`/news/`、`/resources/`）
   - 其他（案例、指南、about、contact）
4. 抓每个分类页的导航与 H1，提取其**分类命名与顺序**。
5. 抽 3–5 个代表性产品页，采集：title、H1、meta description、是否有报价表单、规格表字段、FAQ 数量、内链去向。
6. 抽 1–2 个应用页与 1–2 篇博客，采集同上的关键元素。

采集方式：优先 `WebFetch` 读页面；需要批量 URL 时用 `Bash` + `curl -sL` 抓 sitemap，再用 `python` 解析。**不要**用付费抓取服务。

输出：`SEO-Management/competitor-analysis/YYYY-MM-DD-<competitor>-profile.md`（模板含 `competitor_type` 与 `type_evidence` 段）

### Phase 2/7: 免费关键词挖掘

只从免费来源取词。允许的来源与获取方法见 `references/free-keyword-sources.md`，摘要：

| 来源 | 取什么 | 方法 |
|---|---|---|
| Google Autocomplete | 词根扩展、长尾 | `curl "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=<seed>"` |
| Google SERP Related Searches | 相关搜索 | 抓 SERP HTML，解析 "Related searches" 区块 |
| Google SERP "People also ask" | 问题型词 | 抓 SERP HTML，解析 PAA 区块 |
| Google 站内搜索框（竞品自己的） | 对方内部认为重要的词 | 抓竞品页面里的搜索占位符/建议接口 |
| 竞品页面正文/H1/title/meta | 对方在打的核心词 | 逐页抽取 |
| 竞品 sitemap 里的 slug | 结构化词库 | slug 本身就是词根 |
| Bing Autocomplete | 第二来源交叉验证 | `https://api.bing.com/osjson.aspx?query=<seed>` |

#### 2.1 四个市场分别建集（强制）

美国、英国、加拿大、澳大利亚**必须建立四份独立数据集**，不得合并后再补标签。合并分析在后一步做，采集阶段保持隔离。

| 市场 | Autocomplete `gl` | Bing `market` | 备注 |
|---|---|---|---|
| 美国 | `us` | `en-US` | 默认主市场，权重最高 |
| 英国 | `uk` | `en-GB` | 注意 `gl=uk`（不是 `gb`）；英式用词 bespoke / tray / shopfitting |
| 加拿大 | `ca` | `en-CA` | 与美国用词高度重叠但需独立取证 |
| 澳大利亚 | `au` | `en-AU` | 关注 wholesale / direct-to-business 措辞 |

**每个市场的独立种子词表**（不可跨市场复用结果）：

| 种子层 | US | UK | CA | AU |
|---|---|---|---|---|
| 品类词 | acrylic display stand, acrylic box, acrylic sign, acrylic trophy, acrylic furniture | acrylic display, acrylic storage box, acrylic signage, acrylic award, acrylic furniture | acrylic display stand, acrylic box, acrylic sign | acrylic display stand, acrylic box, acrylic signage |
| 采购词 | acrylic manufacturer, custom acrylic supplier, acrylic wholesale | bespoke acrylic supplier, acrylic manufacturer UK, acrylic trade supplier | acrylic manufacturer Canada, custom acrylic supplier Canada | acrylic manufacturer Australia, acrylic supplier Australia |
| 商务词 | MOQ, lead time, custom quote, bulk order | bespoke quote, minimum order, trade account | custom quote, bulk order, MOQ | bulk order, trade pricing, custom quote |

采集纪律：
- 每个市场的每个种子**单独请求**，请求结果立刻打上 `market` 标签，不允许先合并再分类。
- 同一市场内做去重；跨市场**不做**去重。
- 某个市场取不到数据时（如该市场无 autocomplete 结果），记 `Unknown / no autocomplete response`，**不**用其他市场的词填充。

#### 2.2 归一化与来源记录

产出候选词池后做**归一化**（小写、去标点、单复数归一、去修饰重复），并在词表里记录 **来源**（哪条 SERP/哪次 autocomplete 出现过），出现次数 ≥2 的来源标记为 `[Measured: corroborated]`。

#### 2.3 输出：词池按市场分文件 + 合并文件

四份独立数据集：

```
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-us.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-uk.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-ca.csv
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-au.csv
```

以及一份四市场合并文件（**字段与分市场文件完全一致**，便于跨市场对比与下游合并）：

```
SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keyword-pool.csv
```

> ⚠️ CSV 字段统一由 `references/csv-schema.md` 定义。四份分市场文件与合并文件**表头必须逐字节相同**，合并文件 = 四份分市场文件的纵向拼接（不做任何字段变换），可直接 `cat` 合并。

### Phase 3/7: 意图分类与采购意图识别

给每个词打两层标签：

**意图层（搜索意图）**

| 意图 | 判据 |
|---|---|
| Informational | what / how / why / guide / vs / meaning |
| Commercial | best / top / comparison / review / alternative |
| Transactional | buy / order / price / quote / for sale / bulk |
| Navigational | 品牌名或竞品名 |

**采购意图层（本 skill 的重点）**

标记为 **BOFU（采购意图）** 的信号词（命中任意一组）：

- 主体词：manufacturer, supplier, factory, vendor, provider, distributor, wholesaler, bulk
- 交易词：custom, bespoke, made to order, OEM, ODM, private label, white label, wholesale, bulk, B2B, business
- 商务词：MOQ, minimum order, lead time, quote, quotation, pricing, cost, price, sample, prototype, tooling
- 规格词：tolerance, thickness, mm, sheet, sheet cut, CNC, laser cut, laser cutting, diamond polished, UV print

BOFU 词 = 对方供应商页/分类页/服务页在打的词，也就是**我们要抢的词**。

同时标记 **非采购词**（informational 且无采购信号），这类只作为内容/博客选题，不进 B2B 优先清单。

### Phase 4/7: 竞品核心词 / 长尾词识别

用**词在竞品站内的出现位置与次数**来分层，而不是靠搜索量：

- **核心词（Core）**：出现在 ≥2 个不同页面的 title/H1 中，或作为 ≥1 个分类页的主词。
- **页级词（Page-level）**：只在一个产品页/应用页出现 —— 这些通常是长尾。
- **结构词（Structural）**：出现在 sitemap 路径或导航层级里 —— 说明对方把它当一个主题簇在经营。

每条词记录 `competitor_pages`（出现的页面 URL 列表）与 `competitor_titles`（出现在 title 还是 H1 还是正文）。

#### 4.1 核心关键词证据档案（强制）

**每一条被判定为"核心词（Core）"或进入机会清单的词**，必须保留一条可追溯的证据记录，五个字段缺一不可：

| 字段 | 含义 | 示例 |
|---|---|---|
| `evidence_source` | 来源类型 + 具体来源 | `competitor-sitemap` / `competitor-page-title` / `autocomplete` / `serp-related` / `serp-paa` / `competitor-internal-search` / `user-provided` |
| `evidence_url` | 证据所在的具体 URL | `https://competitor.com/products/acrylic-boxes` |
| `evidence_date` | 抓取日期（ISO） | `2026-11-29` |
| `evidence_country` | 取证时的国家/市场上下文 | `us` / `uk` / `ca` / `au` |
| `evidence_confidence` | 可信程度 | `High` / `Medium` / `Low` |

**可信程度判定**：

| 级别 | 条件 |
|---|---|
| `High` | 来自竞品自身页面（title/H1/sitemap slug/站内搜索），URL 可复现验证；或 ≥2 个独立免费来源交叉出现 |
| `Medium` | 单一免费来源（一次 autocomplete / 一条 SERP 相关搜索 / 一条 PAA） |
| `Low` | 推断所得（从分类命名规律外推的词、未实际抓到的页面） |

规则：
- `Low` 级别的词**不得**单独支撑一条 P0/P1 建议 —— 必须补一次实际抓取把它升到 `Medium` 以上，或降级为"待验证"放入观察区。
- `evidence_url` 指向具体页面而非站点首页（首页级证据降为 `Medium`）。
- `evidence_date` 必须是真实抓取日，不可用"本次会话日期"含糊代替。
- 跨市场词（如 US/UK 都出现）保留**每市场一条独立记录**，不合并成一行 —— 合并后 `evidence_country` 会失真。

### Phase 5/7: 关键词缺口比对（Gap）

以 `SEO-Management/website-pages-inventory.md` 的 URL 清单为"我们已有页面"底座，对每个竞品词判定：

| Gap 状态 | 判定 |
|---|---|
| `GAP` | 对方有该主题页，我们 sitemap 里没有对应 URL，且我们的产品目录里没有对应产品 |
| `WEAK` | 我们有对应 URL，但 title/H1/meta 不含该词，或页面内容极薄（正文 < 300 词） |
| `COVERED` | 我们有对应 URL 且 title/H1 含该词 |
| `N/A` | 与我们业务无关（对方做的品类我们不做） |

每条 Gap 必须给出**对应的我们这边 URL**：已有 URL（`/en/products/...`、`/en/services/...`、`/en/blog/...`）或 `new:<建议路径>`。⚠️ 不要填 `/en/industries/...` —— 那些 URL 已下线并 301，填了等于给一条死链。

#### 5.1 URL 级搜索意图匹配验证（强制，逐条做）

判定 Gap 状态只是"有没有页面"。**页面类型是否匹配该词的搜索意图**必须单独验证 —— 这是本 skill 最容易出错的地方：一个词存在页面但页面类型不对，等于没覆盖。

**步骤（对每一条 GAP / WEAK 记录逐条执行）**：

1. **确定该词的意图类型**（来自 Phase 3）：Informational / Commercial / Transactional / Navigational，以及采购意图 BOFU/MOFU/TOFU。
2. **确定应有的页面类型**（意图 → 页面类型映射）：

| 意图 | 采购意图 | 期望页面类型 | 我们的路径模板 |
|---|---|---|---|
| Transactional | BOFU | 产品分类页 | `/en/products/{category}` |
| Transactional | BOFU | 产品详情页 | `/en/products/{slug}` |
| Commercial | BOFU | 服务/工艺页 | `/en/services/{slug}` |
| Informational | BOFU | 分类页 / 应用内容（**我们已无行业页**） | `/en/products/{category}` 或 `new:/en/blog/...` |
| Informational | TOFU | 博客 / 采购指南 | `/en/blog/{slug}` |
| Commercial | TOFU | 对比/选型博客 | `/en/blog/{slug}` |

3. **打开我们对应的 URL**，实测四个要素：
   - `our_title` —— 实际 `<title>`
   - `our_h1` —— 实际 `<h1>`
   - `our_intent_match` —— 页面实际满足的意图：`Product` / `Service` / `Industry` / `Article` / `Listing` / `Contact`
   - `our_content_depth` —— 正文词数（实测）
4. **判定匹配结果**：

| `intent_match_result` | 条件 |
|---|---|
| `MATCH` | 页面类型 = 期望类型，且 title 或 H1 含该词 |
| `PARTIAL` | 页面类型正确但 title/H1 未含该词；或含词但类型为 Listing（列表页无法承接单品长尾） |
| `MISMATCH` | 页面类型与期望类型不符（如把 BOFU 词放在博客上，或把 TOFU 词放在产品分类页上） |
| `NO_PAGE` | 无对应 URL（`GAP` 且 `new:`） |

5. **结论写进 gap 行**：`intent_match_result` + `intent_match_note`（一句话说明为什么匹配或不匹配 + 应该改成什么页面类型）。

**额外约束**：
- `MISMATCH` 的记录**不得**直接进 P0/P1 清单，必须先修正页面类型再排期。
- 一个 `new:` 建议的路径必须由「词 → 期望页面类型 → 我们的路径模板」推导，不得先想 URL 再套词。
- 若同一词在四个市场期望不同的页面类型（例如 US 走分类页、AU 走博客指南），按市场分别记录，不合并。

#### 5.2 关键词蚕食检测（Cannibalization Detection，强制）

**针对我们自己站点的内部 URL**，检测多条候选 URL 是否在抢同一个词 —— 这是"我们有页面但排名上不去"的常见原因，必须在出清单之前查出来。

**检测方法**：

1. 收集所有与该词相关的**我们这边** URL（来自 Gap 比对 + `website-pages-inventory.md` + 站内已有内链）。
2. 对每个候选 URL，实测 `title` / `H1` / `canonical`。
3. 判定：

| `cannibalization_flag` | 条件 |
|---|---|
| `NONE` | 只有一个候选 URL 与该词相关 |
| `RISK` | ≥2 个 URL 的 title 或 H1 含同一核心词根，且未做意图分工 |
| `HIGH` | ≥2 个 URL 的 title/H1 含同一核心词根，且 Google/我们的 canonical 指向同一页（即两个 URL 争同一意图） |
| `RESOLVED` | ≥2 个 URL 含同词根，但已明确分工（如一个产品页、一个博客页）且各自 title 语义不同 |

4. **给出处置建议**（只提建议，**不执行**）：
   - `RISK` / `HIGH` → 建议合并、301、或改写其中一个页面的 title/H1 聚焦到不同词根。
   - **不得**建议修改 `internal-link-approved.md`，**不得**直接改代码或加 301 —— 那些走 `internal-linking` / 人工流程。
5. 跨市场还要额外查：同一词的 US 版与 UK 版若指向同一 URL，属于**跨市场蚕食**（hreflang 或独立 URL 决策问题），单列 flag `X-MARKET-RISK`。

**已知本项目历史问题（出清单时必须回查）**：
- 两篇 thickness 主题博客自相竞争。
- `/en/manufacturing` 与 `/en/services` 概念重复（是否 301 待定）。
- 105 个产品页 FAQ 模板化，主题词高度重叠。

#### 5.3 输出

⚠️ 注意本项目约定（写进报告，避免下游改错）：
- 所有内链必须带 `/en` 前缀。
- 分类 slug 保留历史 `-2` 后缀（`acrylic-boxes-2`、`acrylic-displays-2`、`protective-products-2`），**不要**"清理"成裸 slug。
- `/en/cases/*` 已 301 到 `/en/projects/*`，不要建议 `/cases`。
- 服务页在 `/en/services/{slug}`。**行业页已下线**（2026-11-30，`/en/industries/*` 全部 301），不要建议该路径。

输出：`SEO-Management/keyword-gap/YYYY-MM-DD-keyword-gap.md`（正文表）+ `SEO-Management/keyword-gap/YYYY-MM-DD-keyword-gap.csv`（机器可读，字段见 `references/csv-schema.md`）

### Phase 6/7: 关键词评分

按 `references/keyword-scoring.md` 的规则打分（0–100，四个维度：采购价值、意图强度、相关性、竞争态势）。竞争维度在无 KD 数据时用**可观测代理**：竞品 SERP 里出现的站点类型与专一度（全部是行业垂直站 = 竞争集中/较难；混入大量通用目录 = 较易切入）。评分表里必须写出代理依据。

**评分的准入门槛**（不满足则不打分）：
- `evidence_confidence` 至少 `Medium`（`Low` 证据的词进入"待验证"区，不打分）。
- `intent_match_result` 为 `MATCH` / `PARTIAL` / `NO_PAGE`（`MISMATCH` 先修类型再评）。
- `cannibalization_flag` 为 `NONE` 或 `RESOLVED`（`RISK`/`HIGH` 先进蚕食处理区，不打分）。

### Phase 7/7: 输出优先布局清单

把评分 ≥ 阈值的词整理成**落地顺序**：

1. 排序依据：先 B2B 采购价值，再看我们是否已有可优化的页面（改现页成本最低，优先）。
2. 每条建议写清：关键词、市场、目标 URL（新页 or 改现页）、页面类型、建议 title/H1 骨架、为什么现在做、依据证据（含五项证据档案）、意图匹配结论、蚕食状态。
3. 给出**批次划分**（Batch 1 / 2 / 3），Batch 1 = 采购价值最高 + 改动成本最低（改现有薄页）。
4. 明确写 `SEO-Management/internal-link-approved.md` 与 `SEO-Management/seo-change-log.md` 的关系：**本 skill 不登记批准、不执行改动**。

输出：`SEO-Management/keyword-opportunities/YYYY-MM-DD-keyword-opportunities.md`

---

## 分市场数据集与最终合并

四个市场的词池采集完成后，做一次**跨市场合并分析**（合并在分析层，不在采集层）：
1. 出一份市场对比表（Schema C）：
   `SEO-Management/keyword-research/YYYY-MM-DD-cross-market-keyword-comparison.csv`
   字段见 `references/csv-schema.md` Schema C。
2. `markets_count` = 出现该词的市场数。≥3 个市场都有 = **核心词**，优先级上调一档（跨市场需求 = 真实需求的最强免费信号）。
3. 只在 1 个市场出现的词 = 该市场**本地化长尾**，按市场单独排期，不进入跨市场清单。
4. 英美用词差异（如 `custom` vs `bespoke`、`shop fitting` vs `store display`）在 `note` 里写明，并给每个市场各自的目标 URL 建议 —— 同一主题在英美可能需要不同落地页措辞。

跨市场 CSV 字段也必须符合 `references/csv-schema.md` 的命名约定。

---

## 评分规则摘要

完整规则见 `references/keyword-scoring.md`。

```
Score = 采购价值(0-30) + 意图强度(0-25) + 业务相关性(0-25) + 竞争可切入度(0-20)
```

- **采购价值 30**：对方分类页/服务页主词，或含 manufacturer/supplier/factory/OEM/ODM/wholesale
- **意图强度 25**：Transactional > Commercial > Informational（对 B2B 而言 BOFU 词即使 Informational 形态也加到 BOFU 档）
- **业务相关性 25**：命中我们的 8 大业务线之一（Custom Acrylic Products / Custom Acrylic Display / Acrylic Boxes / Acrylic Awards / Acrylic Signs / Acrylic Furniture / Acrylic Fabrication / OEM-ODM Acrylic Manufacturing）
- **竞争可切入度 20**：SERP 专一度、对方站点自身排名位置（实测第几）、页面类型是否匹配我们能做

分级：≥75 = P0 立即做；60–74 = P1 本季度；45–59 = P2 观察/内容位；<45 = 不做或只做博客。

---

## 输出模板

完整模板见 `references/output-templates.md`，**CSV 字段规范见 `references/csv-schema.md`**（Schema A/B/C/D，全部 CSV 字段统一，保证可合并分析）。

产出清单：

| 文件 | Schema | 内容 |
|---|---|---|
| `SEO-Management/competitor-analysis/YYYY-MM-DD-<competitor>-profile.md` | — | 竞品类型验证 + 站点结构画像 + 分类树 + 页面模板拆解 + 四市场用词差异 + 对方强项 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-us.csv` | A | 美国独立词池 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-uk.csv` | A | 英国独立词池 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-ca.csv` | A | 加拿大独立词池 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keywords-au.csv` | A | 澳大利亚独立词池 |
| `SEO-Management/keyword-research/YYYY-MM-DD-<competitor>-keyword-pool.csv` | A | 四市场合并词池（= 上述四份纵向拼接，字段不变） |
| `SEO-Management/keyword-research/YYYY-MM-DD-cross-market-keyword-comparison.csv` | C | 跨市场对比表 |
| `SEO-Management/keyword-gap/YYYY-MM-DD-keyword-gap.md` / `.csv` | B | 词 × 对方页面 × 我们页面 × Gap 状态 × 意图匹配 × 蚕食 × 评分 |
| `SEO-Management/keyword-opportunities/YYYY-MM-DD-keyword-opportunities.md` / `.csv` | D | P0/P1/P2 清单、批次、落地方案与证据 |

**标准执行管线**（`scripts/` 下的脚本按此顺序跑）：

```bash
S=.claude/skills/acrylic-competitor-analysis/scripts

# 1) 竞品站抓取（robots.txt 感知，≥1s 间隔，每站页数封顶）
python3 $S/crawl_competitor.py --domain <dom> --out .work/crawl/<dom>.json --max-pages 12 --delay 1.2

# 2) 竞品类型真实性验证（只采信页面证据，不采信自述）
python3 $S/verify_type.py --domain <dom> --out .work/crawl/type-<dom>.json --max-pages 9 --delay 1.1

# 3) 词池采集（竞品站 slug/title/H1 + Bing autocomplete）
python3 $S/harvest_keywords.py --crawl-dir .work/crawl --seeds .work/seeds-us.txt         --market us --sleep 0.6 --out-prefix .work/kw-us

# 4) 策展 + 四维评分（意图分类、家族配额、证据置信度门槛）
python3 $S/curate_keywords.py --pool .work/kw-us.json --target 150         --market us --out-prefix .work/curated-us

# 5) 抓取**我们自己**的页面（实测 title / H1 / 正文词数）
python3 $S/crawl_our_site.py --out .work/our-pages.json --delay 1.2 --max-pages 150

# 6) 生成四套 CSV（Schema A/B/C/D）
python3 $S/build_reports.py --curated .work/curated-us.json --date YYYY-MM-DD --market us

# 7) 生成竞品画像 + 缺口报告 + 机会清单三份 Markdown
python3 $S/build_profiles.py --date YYYY-MM-DD --market us --subject acrylic-display
```

**交付前必须跑一次 CSV 校验**：

```bash
python3 .claude/skills/acrylic-competitor-analysis/scripts/validate_csv.py   SEO-Management/keyword-research/ SEO-Management/keyword-gap/ SEO-Management/keyword-opportunities/
```

退出码非 0 表示有 FAIL，**修完才交付**。

每份报告抬头必须写：

```
数据来源：[Measured] 抓取所得 / [Estimated] 依据xxx推算 / [Judgment] 人工判断
搜索量 / KD / CPC / 排名：Unknown（本 skill 不使用付费 API，未接入）
抓取日期：YYYY-MM-DD   市场：US / UK / CA / AU   抓取工具：curl, WebFetch
```

---

## 完成判定

- [ ] 每个候选竞品都有 `competitor_type` + ≥2 条 `type_evidence`；Retailer / Marketplace 已排除出 gap 比对
- [ ] 每个竞品的分类结构与页面数量都有 `[Measured]` 依据（来自 sitemap）
- [ ] 四市场词池各自独立采集完成，未跨市场补位
- [ ] 词池每条都有来源标记与市场标记
- [ ] 每条核心词有完整五项证据档案（来源 / URL / 抓取日 / 国家 / 可信度）
- [ ] 采购意图词与信息型词已分开
- [ ] Gap 表每一行都能对应到一个我们这边的 URL 或 `new:` 建议
- [ ] 每条 GAP / WEAK 都做了 URL 级意图匹配验证（`intent_match_result` 非空）
- [ ] 做了蚕食检测，`RISK` / `HIGH` 的记录已单独列出处置建议且**未执行**
- [ ] 没有出现任何编造的搜索量 / KD / CPC / 排名数字
- [ ] 评分有竞争维度的代理依据，且准入门槛（证据等级 / 意图匹配 / 蚕食）已满足
- [ ] 全部 CSV 符合 `references/csv-schema.md`，表头逐字节一致、编码与换行统一
- [ ] 已运行 `python3 .claude/skills/acrylic-competitor-analysis/scripts/validate_csv.py <四个产出目录>` 且退出码为 0
- [ ] 未修改任何网站代码或发布任何内容
- [ ] 未修改 `SEO-Management/internal-link-approved.md`，未执行任何 301 / 合并
- [ ] 未影响 `.claude/skills/` 下其他 skill

## 相关 Skills 与职责边界

| Skill | 负责 | 与本 skill 的边界 |
|---|---|---|
| `seo-context` | 站点事实、目标市场、money page 目标词 | **上游** —— 本 skill 读它，不重复建立站点事实 |
| `acrylic-competitor-analysis`（本 skill） | 竞品站点结构、竞品相对缺口、优先布局清单 | — |
| `keyword-research` | 单主题 / 种子词的深度研究：意图分类、难度分档、主题聚类、内容日历 | **横向** —— 不做竞品相对比对。词池需深度研究与聚类时转它 |
| `keyword-cluster` | 把既有词表按主题聚类、映射到页面、检测簇内重复 | **下游** —— 本 skill 的蚕食检测是 "URL 级页面争同一词"，与它的 "簇内主题重复" 是不同层面，不重复 |
| `internal-linking` | 内链审计与已批准改动执行 | **下游** —— 本 skill 只给入链建议，不改内链 |
| `technical-audit` | 页面级技术 SEO | **正交** —— 不在本 skill 范围 |
| `linking-opportunities` / `backlink-outreach` | 外链机会与外联草稿 | **正交** —— 不在本 skill 范围 |

调用顺序建议：`seo-context` → 本 skill →（需要时）`keyword-research` / `keyword-cluster` → `internal-linking`。
