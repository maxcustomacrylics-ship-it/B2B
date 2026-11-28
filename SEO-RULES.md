# SEO Rules — Max Custom Acrylics

> 项目专属 SEO 规则。**改动页面的 SEO 内容或内链前必读。**
> 配套文件：`SEO-Management/`（架构、清单、审计、批准表、外链追踪）
> 最后更新：2026-11-28

---

## 0. 执行边界（不可逾越）

| 允许 | 禁止 |
|---|---|
| 按本规则修改页面 SEO 内容 | ❌ 未经用户确认就改现有页面内链或正文 |
| 按 `internal-link-approved.md` 执行已批准改动 | ❌ 自动部署网站 |
| 提出内链/外链方案供批准 | ❌ 自动发送 outreach 邮件 |
| 提交代码改动供用户审阅 | ❌ 购买外链 / 自动提交外链 |
| 更新 `seo-change-log.md` | ❌ 删除现有网站文件 |

**「已批准」的定义**：只有登记在 `SEO-Management/internal-link-approved.md` 的「已批准」区、或用户在本轮对话中明确说"做 X"的项目，才算已批准。

---

## 1. 站点基本盘

- 域名：`https://www.maxcustomacrylics.com`，语言前缀强制 `/en`
- 业务：Custom Acrylic Products Manufacturing（亚克力定制加工）
- 市场：美国、英国、加拿大、澳大利亚、欧洲
- 调性：工程能力 + 小批量灵活 + 质量可信

---

## 2. 六类重点页面的 SEO 规则

### 2.1 产品分类页（9 个：`/en/products/{category}`）

| 项 | 规则 |
|---|---|
| title | `{Category} — Custom Acrylic {category} Manufacturer`，≤60 字符，不带品牌后缀（模板自动加） |
| H1 | 分类名（含品类词，如 "Acrylic Display Stands"） |
| description | 110-160 字符，含"定制/定制尺寸/小批量"等修饰 + 品类词 |
| schema | `ItemList`（列出该分类产品）+ `BreadcrumbList` |
| 内链 | → 每个产品详情页；→ 相关加工能力页；→ 相关行业页 |
| 内容要求 | 需有分类级正文（当前仅 ~150 词，**待补**）+ 产品网格 |
| 禁止 | 禁止只放产品网格无正文（薄内容页难收录） |

### 2.2 产品详情页（105 个：`/en/products/{slug}`）

| 项 | 规则 |
|---|---|
| title | `{产品名}`，≤60 字符。**禁止**自己加品牌（模板会加） |
| H1 | 产品名 |
| description | 包含品类词 + 定制维度（尺寸/材料/表面/Logo）+ 行动词，110-160 字符 |
| schema | `Product`（**无 `offers`、无 `price: "0"`、不伪造 `aggregateRating`**）+ `FAQPage` + `BreadcrumbList` |
| 内容结构 | 首屏（图片 + 快速规格 + CTA）→ 规格选择器 → 询盘表单 → SEO 长文 → 规格表 → 定制选项 → 适用与限制 → 下单指引 → 合规 → FAQ → 相关产品 |
| 内链 | 所属分类页 1 + 相关产品 4 + 行业页 1-2 + 工艺页 1-2 + 案例 1 |
| 图片 | 每张有描述性 alt；主图 1200×1200；需有尺度参照图 |
| 禁止 | 禁止 FAQ 与其他产品页雷同（当前 105 页模板化，见审计 P0） |

### 2.3 加工能力页（6 个：`/en/services/{slug}`）

| 项 | 规则 |
|---|---|
| title | `{工艺} for Custom Acrylic {用途}`，≤60 字符 |
| H1 | 工艺 + "Services"（如 "Laser Cutting for Acrylic"） |
| description | 说明工艺 + 适用材料 + 典型公差/精度 + 交付场景 |
| schema | **`Service`**（全站目前为 0，优先补）+ `FAQPage` + `BreadcrumbList` |
| 内容要求 | 需含：适用场景、**不适用场景**、公差与材料关系、文件准备要求、常见设计错误 |
| 内链 | → 其他工艺页 1-2 + 材料页 1 + 定制方案 1 + 相关产品分类 1 |
| 禁止 | 禁止工艺页只讲"我们能做"，必须讲"什么材料/什么公差/什么场景" |

### 2.4 案例页（`/en/projects/{slug}`）

| 项 | 规则 |
|---|---|
| title | `{项目类型} — Custom Acrylic {场景} Case Study` |
| H1 | 项目标题（含客户行业 + 交付物） |
| description | 挑战 + 解决方案 + 结果，110-160 字符 |
| schema | `Article`（含 `datePublished`/`image`/`author`）+ `BreadcrumbList` |
| **内容要求** | **900-1500 词**（当前仅 250-280 词，是全站最薄弱环节）+ 4-8 张实拍图 + 1 个工艺参数表 |
| 内容要素 | 客户背景 / 设计约束 / 材料工艺选择 / 尺寸与公差 / 质检标准 / 交付方式 / 客户成果 |
| 内链 | → 3-5 个相关产品 + 2-3 个工艺页 + 2-3 个相关案例 |
| 禁止 | 禁止案例页只有 1 张图 + 2 条内链 |

### 2.5 博客页（`/en/blog/*`）

| 项 | 规则 |
|---|---|
| title | 文章标题，≤60 字符 |
| H1 | 文章标题（**页面内只允许 1 个 h1**，markdown 的 `# ` 降级为 h2） |
| description | 概括文章价值 + 目标关键词，110-160 字符 |
| schema | `Article`（含 `datePublished`/`dateModified`/`image`/`author`）+ `FAQPage`（若文中有 FAQ）+ `BreadcrumbList` |
| 内容要求 | 1200-1800 词（当前 580-1000 词偏薄） |
| **内链要求** | 每篇 ≥3 条链向同级博客 + ≥2 条链向产品 —— 当前几乎没有，是内容集群断裂的主因 |
| slug | 必须与标题一致。当前 3 例错配 + 2 例脏 slug 待修 |
| 禁止 | 禁止两篇文章主题重叠（当前两篇 thickness 自相竞争） |

### 2.6 联系与询盘页（`/en/contact`、`/en/quote`）

| 项 | 规则 |
|---|---|
| title | `Contact Us` / `Custom Acrylic Quote Calculator` |
| H1 | 明确动作（"Request a Custom Acrylic Quote"） |
| description | 说明"24 小时内回复"、"从 1 件起订"、"可传图纸" |
| schema | `ContactPage` / `BreadcrumbList` |
| **转化要求** | ① 必须写明"接下来会发生什么"（24h 报价 SLA）✅ 已做 ② 必须有文件上传 ✅ 已做 ③ 必须有 honeypot ✅ 已做 ④ 表单字段 ≤7 个 |
| 内链 | `/en/contact` **不能是单向 sink** —— 需链向产品、材料、工艺、案例 |
| `/en/quote` | **不能是孤岛** —— 需被导航与正文链入，且自身需出链 |

---

## 3. 内链规则

### 3.1 强制

1. **所有内部链接必须带 `/en` 前缀** —— `localePrefix: "always"`，裸路径会 307
2. **canonical 必须带 `/en`** 且指向自身
3. **每页 ≥3 条出链**（指向不同类型的内容页）
4. **每页至少 1 条入链**（除首页）
5. 链接目标**不得已 301** —— 改前查 `legacy-redirects.mjs`

### 3.2 锚文本

| ✅ 允许 | ❌ 禁止 |
|---|---|
| `custom acrylic display stands` | `read more` |
| `acrylic CNC machining services` | `click here` |
| `acrylic jewelry boxes` | `learn more` |
| `diamond edge polishing` | `here` / `this` |
| `custom acrylic for museum vitrines` | `this page` / `the above` |

- 长度 2-8 词
- 同一页面指向同一目标最多 2 次
- 品牌名只在指代公司时使用

### 3.3 内链层级

```
首页
├── 产品总览 ──→ 9 个分类页 ──→ 105 个产品页 ★权重主力
├── 加工能力 ──→ 6 个工艺页
├── 行业页 ──→ 相关分类 + 产品 + 工艺 + 案例
├── 案例 ──→ 产品 + 工艺 + 相关案例
├── 博客 ──→ 相关博客 + 相关产品
└── 定制方案 ──→ 工艺 + 分类 + 行业
```

---

## 4. 外链规则

| 允许 | 禁止 |
|---|---|
| 记录机会、起草邮件（存草稿） | ❌ 自动提交外链 |
| 识别行业媒体/协会/名录 | ❌ 自动发送邮件 |
| 争取客户案例互链 | ❌ 付费购买链接 |

详见 `SEO-Management/backlink-opportunities.md`。

---

## 5. 技术 SEO 规则

### 5.1 URL

- 一律 `/en/...`；分类页 slug 用带 `-2` 的既有形式（历史遗留，不要改）
- 禁止在 slug 里出现：空格、`&`、大写、`Meta Description` 等 SEO 文字
- slug 改了必须配 301

### 5.2 元数据

| 项 | 规则 |
|---|---|
| title | 唯一；≤60 字符；**页面不自带品牌后缀**（layout 模板会加） |
| description | 110-160 字符，每页唯一 |
| canonical | 自身完整 URL（含 `/en`） |
| og:image | 由 `opengraph-image.tsx` 自动提供（**不得**指向 SVG） |
| og:site_name / og:url / og:locale | 用 `buildOpenGraph()` helper 生成，不要手写 |
| hreflang | `en` 与 `x-default` 均指向自身 canonical |
| robots | 后台页 `noindex, nofollow`；其余 `index, follow` |

### 5.3 结构化数据

| 页面 | 必需 schema |
|---|---|
| 首页 | Organization, WebSite |
| 分类页 | ItemList, BreadcrumbList |
| 产品页 | Product, FAQPage, BreadcrumbList |
| 工艺页 | **Service**, FAQPage, BreadcrumbList |
| 行业页 | Service/CollectionPage, BreadcrumbList |
| 案例页 | Article, BreadcrumbList |
| 博客页 | Article, FAQPage, BreadcrumbList |
| 材料/能力/定制方案页 | BreadcrumbList |

**Product schema 红线**
- ✅ 可含 `name` `description` `sku` `mpn` `brand` `image` `category`
- ❌ 禁止 `offers`（Google merchant listing 要求 price > 0）
- ❌ 禁止 `price: "0"`（0 表示真免费）
- ❌ 禁止伪造 `aggregateRating`（违反结构化数据政策，可能被人工处罚）

**JSON-LD 转义**：所有 JSON-LD 必须经 `safeJsonLd()`（`src/lib/jsonld.ts`），否则 `</script>` 可逃逸出脚本标签。

### 5.4 sitemap

- URL 必须含 `/en`
- 需 XML 转义（Next.js 不转义）—— 用 `toLoc()`
- 过滤非法 slug（纯数字、含 `meta-description`、以 `he-` 开头、含 `&`）
- 新页面上线时**同步加进 sitemap**

### 5.5 性能（影响排名与转化）

| 项 | 目标 |
|---|---|
| LCP | < 2.5s |
| CLS | < 0.1（图片必须有 width/height） |
| 图片 | 走 `next/image`（自动 avif/webp + lazy + 尺寸） |
| 缓存 | 内容页用 ISR（`revalidate`），不要全站 `force-dynamic` |

> 当前全站 `force-dynamic` + 图片未优化，是第 4 批的主要工作。

### 5.6 图片

- 每张有描述性 alt（`{产品名} — {视角/特征}`，禁止空串）
- 1200×1200，产品占 85% 画面
- 主图 <200KB，其余 <150KB
- **需有尺度参照图**（手持/场景/硬币直尺）—— 亚克力品类无尺度参照会直接导致退货

---

## 6. 内容规则

### 6.1 英文文案

- 英式还是美式拼写：**统一美式**（目标市场含美国、加拿大、澳大利亚）
- 不用夸张营销词（"premium"、"perfect"、"high quality" 是零信号词）
- 技术内容给具体数字（公差 mm、天数、件数），不要"很快""很便宜"
- 每个产品页都要写"不适合什么"（亚克力怕酒精/清洁剂、UV 上限、非食品级板不能食品接触、火焰抛光限厚度）

### 6.2 关键词映射（按页面类型）

| 页面 | 主关键词 | 修饰词 |
|---|---|---|
| 分类页 | acrylic display stands / acrylic boxes | custom、wholesale、manufacturer |
| 产品页 | {具体产品名} | custom、wholesale、supplier、manufacturer |
| 工艺页 | acrylic laser cutting / acrylic CNC machining | services、process、cost |
| 行业页 | acrylic displays for retail / museum acrylic vitrine | custom、supplier |
| 博客 | how to choose / acrylic vs / guide to | 2026、for beginners |

### 6.3 避免

- 关键词堆砌
- 多页内容雷同（当前产品 FAQ 105 页雷同，必须改）
- 复制竞品文案
- 在内容中塞 "meta description" 之类文字（当前有 1 例已发生）

---

## 7. 发布前检查清单

- [ ] title 唯一、≤60 字符、无重复品牌
- [ ] 唯一 H1
- [ ] description 110-160 字符且唯一
- [ ] canonical = 自身完整 URL（含 `/en`）
- [ ] og:image / site_name / url / locale 齐全
- [ ] schema 齐全且合法（JSON-LD 经 `safeJsonLd`）
- [ ] 图片有 alt、有 width/height
- [ ] 内部链接带 `/en`、锚文本是关键词
- [ ] 出链 ≥3 条、入链 ≥1 条
- [ ] 已加入 sitemap
- [ ] 改过 slug 的已配 301
- [ ] `seo-change-log.md` 已记录
- [ ] 内链改动已在 `internal-link-approved.md` 登记
