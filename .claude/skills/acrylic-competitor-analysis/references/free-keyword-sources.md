# 免费关键词数据源与抓取方法

全部为免费、无需付费 API 的来源。若某方法在你的环境里不通（网络策略、403、限流），记录为 `Unknown / fetch failed` 并换下一个来源，**不要**用记忆里的数字补位。

---

## 1. Google Autocomplete（首选）

无 key、无付费、可按国家参数区分市场。

```bash
curl -s "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=custom+acrylic+manufacturer"
```

返回 JSON 数组，第 2 个元素是建议列表。

常用参数：
- `client=firefox` —— 返回 JSON，优于 `client=chrome`（返回的 jsonp 包装要剥离）
- `gl=us|uk|ca|au` —— 国家，`uk` 即英国（注意是 `uk` 不是 `gb`）
- `hl=en` —— 语言

**逐字母扩展法**（拿到更多长尾）：

```bash
for p in a b c d e f g h i j k l m n o p q r s t u v w x y z; do
  curl -s "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=acrylic+${p}"
done
```

**问句扩展法**（取 PAA 型词）：

```bash
for q in "how to" "what is" "who makes" "where to buy" "acrylic"; do
  curl -s "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=${q}"
done
```

**修饰词扩展**（直接套用本 skill 的采购意图词表）：

```bash
for m in manufacturer supplier factory wholesale OEM ODM custom bulk; do
  curl -s "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=acrylic+${m}"
done
```

抓取纪律：
- 每个 seed 之间 sleep 1–2 秒，别把接口打挂。
- **结果按 `gl` 分开存，不要合并成一个池子** —— 四个市场各自成集（US / UK / CA / AU），采集阶段禁止跨市场补位。
- 每个市场的种子词表不同（见 SKILL.md §2.1），不得用 US 种子词的结果冒充 UK 数据。
- 单市场请求无响应时记 `Unknown / no autocomplete response`，不重试到拿到为止（避免把限流当成信号）。

---

### 1.1 竞品类型验证用的免费证据来源

竞品类型判定（Manufacturer / Supplier / Distributor / Retailer / Marketplace）所需的证据，全部来自**竞品自己的公开页面**，不依赖任何付费工具：

| 要判什么 | 免费证据入口 | 取法 |
|---|---|---|
| 是不是制造商 | 工艺/能力页、MOQ 页、lead time 页、sample/tooling 页 | 抓 `/capabilities`、`/services`、`/manufacturing`、`/custom`、`/oem` 等路径；或从 sitemap 的 URL 结构找 |
| 是不是零售商 | cart/checkout、零售配送政策、库存状态、退换货政策 | 抓 `/cart`、`/checkout`、`/shipping`、`/returns`；看导航里是否有购物车图标 |
| 是不是分销商 | 代理多品牌、品牌名与产品名不匹配 | 抓 `/brands`、`/collections`，看分类页里是否混有第三方品牌名 |
| 是不是平台 | 站内 SKU 来自多个第三方卖家、域名本身是平台 | 抓产品页看 seller 字段；平台域名单独列 |
| 有没有报价表单 | 询价表单 / RFQ 页 / Quote 请求 | 抓 `/contact`、`/quote`、`/rfq`，数表单字段 |

抓取这些页面时**注意区分**：
- 页面写着 "we are a manufacturer" 不算证据（自述），必须配合工艺页 / MOQ 页佐证。
- 商城型站点的产品页常带 "seller: X" —— 出现即倾向 Distributor/Marketplace。
- 只有分类 + 价格 + 购物车 = Retailer/Supplier，不是 Manufacturer。

## 2. Google SERP（免费抓 HTML）

没有 SERP API，但可以抓搜索结果页 HTML 拿到三块免费信息：

1. **Related searches**（相关搜索）
2. **People also ask**（其他用户还问了）
3. **自然结果前 10 的域名与标题**（用于竞争专一度判定、实测排名）

方法：`WebSearch`（会话内置）优先；需要精确的域名与顺序时用 `curl` 抓 SERP：

```bash
curl -s -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36" \
  "https://www.google.com/search?q=custom+acrylic+manufacturer&num=10&hl=en&gl=us"
```

解析要点：
- Related searches 区块：锚文本里以 `&#39;` 或 `&amp;` 编码的查询串，或紧跟 `type=rq` 的链接。
- PAA 区块：`<h3>` 或 `aria-level="3"` 的问句。
- 自然结果：`<h3>` 标题 + 上一级 `<a>` 的 href 域名。
- Google 会返回同意页/JS 壳，解析失败就退回 `WebSearch` 的摘要，但要把排名标 `Unknown`。

**排名记录规则**：只记本次会话真实看到的位次，格式 `SERP #3 (US, 2026-11-29)`。没抓到就 `Unknown`。Google 对不同用户返回略有差异，因此排名一律标注市场+日期+工具。

---

## 3. Bing Autocomplete（交叉验证）

```bash
curl -s "https://api.bing.com/osjson.aspx?query=acrylic+manufacturer&market=en-US"
```

返回 `{"suggestions":[{"text":"..."}]}`。用于交叉验证某词在 Bing 也成立（跨引擎泛化 = 更可能是真实需求）。Bing 无 `gl` 参数，用 `market=en-US|en-GB|en-CA|en-AU`。

---

## 4. 竞品站内数据（信息密度最高）

| 目标 | 位置 |
|---|---|
| 全站 URL | `/sitemap.xml`、`/sitemap_index.xml`、`/robots.txt` 里的 `Sitemap:` |
| 导航分类树 | 首页 + 各分类页的 `<nav>` / 面包屑 / 分类列表页 |
| 产品名与规格词 | 产品页 `<h1>`、title、规格表、FAQ |
| 行业/应用词 | 行业页 slug + H1 |
| 博客选题 | `/blog/` 列表、标签页、分类页 |
| 站内搜索建议 | 页面里的搜索框建议接口（各站实现不同，需看页面 JS） |

抓 sitemap 时注意：大型站通常有 sitemap index，先取 index 再逐个取子 sitemap。

```bash
curl -s "https://competitor.com/robots.txt"
curl -s "https://competitor.com/sitemap.xml" | head -50
```

页面数统计用 sitemap 里的 `<loc>` 条数 —— 这是 `[Measured]`，比任何估算都可靠。

---

## 5. 竞品自身的搜索词接口（可选）

很多 B2B 站用 Algolia / DocSearch / 自建 `/search/suggest`。在产品页 HTML 里搜 `algolia`、`docsearch`、`/suggest`、`search.json`、`typeahead`，找到端点后直接 curl。

这是对方**内部**认为重要的词，可信度高于外部 autocomplete —— 标记为 `[Measured: competitor-internal]`。

---

## 6. 免费但需人工提供的数据（用户已有则可用）

用户可能手上就有 Ahrefs/Semrush 导出、GSC 查询导出、Search Console 数据。这些**可以用**，但必须：

- 标注 `[User-provided]`
- 写明来源工具、导出日期、市场/语言范围
- 不与免费源的数据混在一列里冒充同源

若用户提供了 GSC 查询导出（他们仓库里有 `seogsc-404.csv`），可作为"我们已有真实排名"的证据源，用于判断某个词是 Quick Win 还是已覆盖。

---

## 7. 明确不使用的来源

Ahrefs/Semrush/DataForSEO/SerpApi/SearchAtlas 等付费 API 或其付费档；任何声称"估算搜索量"的黑盒免费工具（其数字是模型猜的，等同虚构）。

---

## 8. 抓取礼仪

- 遵守 robots.txt；`Disallow` 的路径不抓。
- 单站请求间隔 ≥1 秒，一次会话抓同一个站点不超过 200 个页面。
- 只抓公开页面，不尝试登录、不过付费墙、不做高频压测。
- 竞品站禁止 AI 训练时，不抓取全文做语料复用；本 skill 只做结构与关键词层面的分析。
