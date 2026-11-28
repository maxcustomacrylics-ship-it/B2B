# 全站改进审计报告（第二轮 — 基于产品页改造后的当前状态）

审计日期：2026-11-26
范围：全站 20+ 页面类型 / 105 个产品 / 20 个行业页 / 6 个服务页 / 17 篇博客 / 6 个案例
方法：源码逐行审计 + 线上实测 + 数据实查

> 第一轮（2026-11-25）的安全、SEO 骨架、56 个 404 重定向等问题已修复，不再重复。
> 本轮聚焦：**产品页之外的页面全部还是改造前状态**。

---

## 结论先行

**产品页已经是"改造后"的样子，但产品页只占你网站流量的一小部分。** 20 个行业页、6 个服务页、博客、案例、材料页都还是原样——而这些页面承载了绝大部分的内容流量和内链权重。

按"影响 × 成本"排序，最该做的 12 件事：

| # | 改进项 | 影响 | 成本 |
|---|---|---|---|
| 1 | **og:image 换成 1200×630 PNG/JPG**（现在是 SVG，社交平台全不认） | 高 | 极低 |
| 2 | **全站内链补 `/en` 前缀**（90 条中 86 条多跳一次 307） | 高 | 低 |
| 3 | **sitemap 补全 41 条可索引页**（含 20 个行业页） | 高 | 极低 |
| 4 | **关掉 force-dynamic 改 ISR**（`X-Vercel-Cache` 恒 MISS，TTFB 1.2–2.3s） | 高 | 中 |
| 5 | **图片全量走 next/image**（25 张图 0 个尺寸/srcset，LCP 图 143KB 原图） | 高 | 中 |
| 6 | **修 3 组重复内容 + sitemap 里唯一那条 404** | 高 | 低 |
| 7 | **13 类页面补 schema**，重点 `/en/services/*` 6 页零 schema | 高 | 低 |
| 8 | **案例页扩写**（4 页 × 250→1000+ 词、1→4-8 图、2→3-5 内链） | 高 | 高 |
| 9 | **行业页渲染已写好的 1.4 万词正文 + FAQ**（一次改动，20 页各增 600-900 词） | 高 | 中 |
| 10 | **4 个页面补 H1 + 全站 title 去重复后缀 + 统一品牌名 + 后台 noindex** | 中 | 低 |
| 11 | **后台 Services 页面接通前台**（功能已做好，前台一行不读） | 中 | 中 |
| 12 | **博客装 typography 插件 + 补内链 + `/quote` 加文件上传** | 中 | 低 |

---

## 一、死链与路由结构（最高优先级）

### 1.1 行业页产品链接：⚠️ 待复核（两份审计结论不一致）

`src/data/industry-pages.ts` 里 20 个行业各写死 6 个 `featuredProducts` slug，页面直接拼成 `/products/{slug}`（`src/app/[locale]/industries/[industry]/page.tsx:81`），**不校验产品是否存在**——所以一旦 slug 库不同步就会产生死链。

**两份审计的结论冲突**：

| 来源 | 方法 | 结论 |
|---|---|---|
| 代码审计 | 拿 `src/data/products.ts`（本地种子，36 个）比对 | 118/120 死链 |
| 线上审计 | 抽取 12 页 90 条实际渲染链接，全量 curl 校验 | **0 条硬死链** |

**根因**：线上产品数据只来自 Supabase（105 个产品，`src/lib/data-store.ts:154-163`），`src/data/products.ts` 只是本地兜底种子。用种子文件比对得出的"118 条死链"**不成立**。

**但代码里的隐患是真的**：行业页不校验存在性，slug 库一旦不同步就会静默产生死链。

→ **待办**：拿线上 105 个产品 slug 与行业页 120 条 slug 逐一比对确认。**这是本次审计唯一的开放项**。

### 1.2 站内链接全部缺 `/en` 前缀 —— 每次点击都多跳一次 307 🔴

实测全站内部链接：**90 条中 86 条是 307**（next-intl middleware 的 `localePrefix:"always"` 行为），只有 4 条带 `/en`。

| 页面 | 内部链接总数 | 带 `/en` 前缀 |
|---|---|---|
| `/en` | 57 | **0** |
| `/en/products/acrylic-jewelry-box` | 37 | **0** |
| `/en/blog/{post}` | 38 | 4（不一致） |
| `/en/projects/{case}` | 34 | **0** |

**影响**：
1. 每一次内部导航都多一次 307 往返
2. **canonical 指向 `/en/...` 而链接指向 `/...`，信号不一致**——这是 SEO 上的实质问题，不只是性能

**建议**：把 Header / Footer / 正文里的 `href="/xxx"` 统一改为 `/en/xxx`，并把 middleware 的 locale 跳转从 307 改为 308。

### 1.3 其他 404

| 链接 | 来源 | 实测 |
|---|---|---|
| `/manufacturing/{10 个 slug}` | `custom-solutions/fabrication/page.tsx:22`、`manufacturing/page.tsx:23` | ❌ 无该路由 |
| `/services/flame-polishing` | `services/page.tsx:25` | 308 → `/services/diamond-polishing` ✅ 已修 |
| `/services/thermoforming` | `services/page.tsx:25` | 308 → `/services/bonding-assembly` ⚠️ **语义错误**（热成型 ≠ 粘接） |
| `/industries`（无索引页） | `industries/[industry]/page.tsx:44` 面包屑 + schema | ❌ 404 |

### 1.4 三组重复内容（全部 200 + index,follow + 自指 canonical）

| 重复对 | 实测 | 建议 |
|---|---|---|
| `/en/projects/{slug}` ↔ `/en/cases/{slug}` | **6 对全部 200**，各自自指 canonical | `/en/cases*` 全量 301 → `/en/projects*` |
| `/en/products/display-shelf` ↔ `display-shelf-2` | 两者都 200、都自指 canonical、**都在 sitemap** | 后者 301 → 前者，sitemap 只留一个 |
| `/en/products/1` ↔ `/en/products/acrylic-shoe-box` | `/en/products/1` 200、title="Acrylic Shoe Box"、被分类页链接 | 301 → `/en/products/acrylic-shoe-box` |
| 脏 slug 博客 ×2 | 200 / index,follow / 从博客列表链接 / 已在 sitemap 过滤 | 301 到正常 slug + noindex |

### 1.5 sitemap 里唯一的 404：`Acrylic & Wood Trophy` 🔴

**根因**（线上实测确认）：产品 slug 是 `acrylic-&-wood-trophy`，含裸 `&`。路由参数拿到的 **未解码的** `acrylic-%26-wood-trophy`，而 `getProductBySlug` 做的是精确串比较（`src/lib/data-store.ts:178-180`）→ `notFound()` 触发。

4 种编码方式（`%26` / 原始 `&` / `%2526` / `%26amp%3B`）**全部 404**，且该产品被分类页链接。

**建议**：slug 改成 `acrylic-wood-trophy`，加 301；`getProductBySlug` 加 `decodeURIComponent` 归一化。

---

## 二、SEO 骨架缺口

### 2.0 og:image 是 SVG —— 全站社交分享没有预览图 🔴（上次改动引入）

`src/app/[locale]/layout.tsx:17` 的 `OG_IMAGE` 指向 `/images/og-image.svg`，实测 `Content-Type: image/svg+xml`。

**Facebook / Twitter / LinkedIn / Slack / WhatsApp 全部不支持 SVG 做 og:image** → 你的链接被分享到任何社交平台时**都没有预览图**。

而且各页面在 `generateMetadata` 里重新定义 `openGraph` 时，Next.js 的 metadata 合并是**顶层替换而非深合并** → layout 的 og:image 被整个覆盖掉。实测：

| 页面类型 | og:image 状态 |
|---|---|
| 首页 | SVG（不支持） |
| 产品页 | ✅ Supabase JPEG（唯一可用的） |
| 博客详情 | **完全缺失** |
| 分类页 / contact / quote / cases | **完全缺失** |
| 行业页 / 服务页 | SVG（不支持） |

**修复成本极低**：导出一张 1200×630 的 PNG/JPG，换掉 layout 里的一个常量 → 覆盖 151 页。

**同时要修**：`og:locale` **全站 27 页都缺**；`og:site_name` / `og:url` 5 类页面缺；博客详情缺 `og:type`。

### 2.1 完全没有任何 schema 的页面（13 类）

| 页面 | 建议补 |
|---|---|
| `projects` | ItemList + BreadcrumbList |
| `projects/[slug]` | Article → 改 BlogPosting/Article + BreadcrumbList |
| `materials` | ItemList + BreadcrumbList |
| `capabilities` | ItemList + BreadcrumbList |
| `services` | ItemList（6 个服务）+ BreadcrumbList |
| `services/*`（6 个详情页） | **Service + FAQPage + BreadcrumbList**（有 FAQ 内容但无 FAQPage） |
| `manufacturing` | BreadcrumbList |
| `custom-solutions/fabrication` | BreadcrumbList |
| `custom-solutions/industries` | ItemList（20 个行业）+ BreadcrumbList |
| `custom-solutions/oem-odm` | BreadcrumbList |
| `blog/guides/[slug]` | Article + BreadcrumbList（import 了 SchemaOrg 但**从未渲染**） |
| `cases` / `cases/[slug]` | 建议随 `/cases` 合并而删除 |

**全站 0 个 `Service` schema**（grep 0 命中）—— 6 个服务详情页是你的核心能力页，缺 Service schema 很难拿到富媒体结果。

**全站 0 个 `BlogPosting`** —— `generateArticleSchema` 硬编码 `"@type": "Article"`（`src/lib/schema.ts:112`），博客和案例共用。BlogPosting 才有 `dateModified`/`mainEntityOfPage`/`image`。

### 2.2 所有 BreadcrumbList 的 URL 都漏了 `/en` 前缀

出现在 blog、projects、cases、about、custom-solutions、industries、contact、quote 全部 schema 中——写的 `${SITE_URL}/blog`，实际是 `${SITE_URL}/en/blog`。**这是给搜索引擎的错地址**。

### 2.3 Organization schema 是硬编码占位值

`src/lib/schema.ts:14,20-22`：
```
telephone: "+86-138-0000-0000"        ← 假号码
address: "No. 888, Industrial Avenue"  ← 假地址
```
你后台 settings 里存的是真电话 `+86 178-5692-9026` 和真地址，但 schema 没读它们。

### 2.4 sitemap 缺失一整块

`src/app/sitemap.ts` 只列 26 条静态路由，缺：
- **`/industries/{20 个 slug}`** ← 整个行业板块不在 sitemap
- `/blog/guides/{4 个 slug}`
- `/custom-solutions` + 3 个子页
- `/capabilities`、`/manufacturing`、`/quote`
- `/cases`（但 `/projects` 有）

另外 `sitemap.ts:4` 硬编码 `BASE_URL`，不读 `SITE_URL` 环境变量。

---

## 三、标题与 H1

### 3.1 5 个页面没有 H1

`SectionHeading` 组件（`src/components/ui/SectionHeading.tsx:18`）**永远只渲染 `<h2>`**。用了它的页面就都没有 H1：

- `/cases`
- `/custom-solutions`
- `/custom-solutions/fabrication`
- `/custom-solutions/oem-odm`
- `/manufacturing`

### 3.2 约 25 个页面 title 重复品牌后缀

layout 定义 `template: "%s | Max Custom Acrylics"`，而页面自己又写了 `| Max Custom Acrylics`：

```
blog       → "Knowledge Center | Max Custom Acrylics | Max Custom Acrylics"
materials  → "Material Compatibility | Max Custom Acrylics | Max Custom Acrylics"
about      → "About Us — Max Custom Acrylics | Max Custom Acrylics"
...
```

还有 5 个页面**品牌名都不一致**（用了旧品牌 AcrylicPro Custom）：custom-solutions×3、manufacturing、quote。

### 3.3 博客潜在双 H1

`blog/[slug]/page.tsx:93` 是文章标题 h1，而 markdown 渲染器把 `# ` 也映射成 `<h1>`（L237-243）。种子文章不以 `# ` 开头所以没触发，但**后台新建文章会触发**。

---

## 四、内容深度与"白写"的内容

### 4.1 数据里备好的正文从不渲染 🔴

**`industry-pages.ts`：13 个字段只用了 6 个**

没用上的 7 个字段，每个行业页都白写了 600-900 词：
`intro` / `overview` / `applications` / `commonProducts` / `faqs` / `needs` / `recommendedCapabilities`

→ **20 个行业页 × 平均 700 词 = 1.4 万词的高质量行业内容，一行都没显示**。行业页实际正文只有约 150 词。

**`service-pages.ts`：13 个字段只用了 3 个**

没用上：`intro` / `whatIs` / `benefits` / `overview` / `materials` / `specs` / `applications` / `faqs` / `relatedServices` / `h1`

**`services.ts` 的 `longDescription`** 全站 0 渲染。

**`testimonials.ts`（6 条评价）** 前台 0 渲染 —— 你有评价数据但没展示。

**`products.ts` 的 `applications`** 105/105 为空（现在只作 fallback）。

### 4.2 最单薄的页面

| 页面 | 正文字数 | 问题 |
|---|---|---|
| `/quote` | 150 | 全站出链孤岛，导航里也没有它 |
| `/capabilities` | 196 | 无网格、无链接、无 FAQ |
| `/custom-solutions/fabrication` | 202 | 链接指向 404 |
| `/custom-solutions/industries` | 210 | 本该是行业枢纽 |
| `/services` | 210 | 2 个链接 404 |
| `/manufacturing` | 211 | 10 个链接 404 |

**这些恰恰是"承重"的内链枢纽页，实际只有 150-210 词。**

### 4.3 内容数据量

| 类型 | 数量 | 对比 |
|---|---|---|
| 产品 | 105 | ✅ 充足 |
| 行业页 | 20 | ✅ 充足但内容没渲染 |
| 博客 | 17（线上） | ⚠️ 580–1000 词，内链稀疏 |
| 案例 | 6 | 🔴 **每个只有 250–280 词、1 张图、2 条内链** |
| 评价 | 6 | ⚠️ 有数据但没渲染 |

### 4.4 案例页是全站最值钱却最空的内容 🔴

线上实测 4 个案例详情页：

| 案例页 | 正文字数 | `<img>` | 内链 |
|---|---|---|---|
| museum-exhibition-acrylic-vitrines | **257** | 1 | 2 |
| luxury-hotel-acrylic-feature-wall | **281** | 1 | 2 |
| corporate-office-acrylic-partitions | **250** | 1 | 2 |
| retail-chain-display-system | **263** | 1 | 2 |

案例页是 B2B 站最值钱的内容类型（客户会搜 "museum acrylic vitrine supplier"），现在基本是空壳。`/en/projects` 列表页也**零 schema**。

**建议**：每个案例扩到 900–1500 字（挑战背景 / 材料工艺 / 尺寸公差 / 质检标准 / 交付 / 客户成果），配 4–8 张实拍图 + 1 个工艺参数表 + 3–5 条内链（链产品 + 链服务 + 链相关案例）。

### 4.5 博客内链稀疏 + 两篇文章自相竞争

| 博客 | 正文字数 | img | 内链总数 | 链到博客 | 链到产品 |
|---|---|---|---|---|---|
| cast-vs-extruded-acrylic | 581 | 4 | 4 | 1 | 0 |
| acrylic-sustainability-recycling | 694 | 5 | 8 | 0 | 2 |
| choosing-the-right-acrylic-thickness | 585 | 4 | 8 | 0 | 4 |
| how-to-choose-acrylic-thickness-for-your-project | 1002 | 8 | 4 | 0 | 2 |

- 580–1000 词对 B2B 决策型长尾词偏薄
- 内链几乎没有链向同级博客 → **站内内容集群断裂**
- `choosing-the-right-acrylic-thickness` 与 `how-to-choose-acrylic-thickness-for-your-project` 主题高度重叠，**关键词自相竞争**（两篇都 200 + 自指 canonical）

---

## 五、内部链接结构断裂

### 5.1 完全不互链的页面对

| 对 | 问题 |
|---|---|
| `materials` ↔ `services/*` | 材料页不链工艺页；6 个工艺页一个都不链材料页。导航里两者并列 |
| `capabilities` ↔ `services/*` | "能力总览"页只链 /contact，不链任何工艺详情页 |
| `about` ↔ 任何内容页 | 0 出链 |
| `projects` ↔ `blog` | 两个 hub 互不相连 |
| `custom-solutions/*` 内部 | 4 个子页互不相连，也不链 products/services |

### 5.2 两个"孤岛"

- **`/quote` 是全站出链孤岛**：0 出链，且 `navigation.ts` 的 mainNav / footer 都没有 `/quote` → **全站没有任何页面链接到它**。你有一个现成的报价计算器，白白浪费。
- **`/contact` 是单向 sink**：被几乎所有页面链入，但自己不链出任何内容页。

### 5.3 导航缺项

`navigation.ts` 的 mainNav / footer 缺 `/quote`、`/industries`（无索引页）、`/capabilities`。

---

## 六、后台与代码健康度

### 6.1 后台 Services 页面是只写不读死胡同 🔴

`src/app/[locale]/admin/services/page.tsx:112-136` 写入 6 个前缀（`lc`/`cnc`/`dp`/`uv`/`as`/`qc`）共约 90 个 settings key：

```
{prefix}_heroTitle  _heroDesc  _whenTitle  _whenSub
{prefix}_bestTitle1-6  _bestDesc1-6
{prefix}_otherTitle1-4  _otherDesc1-4
{prefix}_designTitle1-5  _designDesc1-5
{prefix}_mistakeTitle1-6  _mistakeDesc1-6
{prefix}_fmt1-6  _check1-6
{prefix}_faqQ1-4  _faqA1-4
{prefix}_ctaTitle  _ctaSub
```

**前台 6 个服务页全部 grep 0 命中** —— 你在后台改服务页文案，前台一个字都不会变。

### 6.2 16 个死组件（约 4900 词硬编码文案）

`src/components/home/` 下 15 个组件全部零引用（AboutSection、BlogPreview、CTASection、CapabilitiesSection、CaseHighlights、CategoryShowcase、CustomerSuccess、FAQSection、FactorySection、Hero、ProductShowcase、RFQSection、ServiceOverview、StatsSection、TestimonialSection）+ `shared/ImageGallery` + `blog/BlogSidebar`。

首页把 10 个 section **内联手写了一份**，和这些组件里的文案**完全不同**（两份独立内容）。这些组件里的 FactorySection（432 词）、Hero（447 词）是好内容，白放着。

### 6.3 死代码 / 未使用

| 符号 | 位置 |
|---|---|
| `generateFAQSchema` | schema.ts:92（0 调用） |
| `getServicePage` / `getFeaturedCases` / `getServiceBySlug` / `footerProducts` / `getBlogCategories` | 各 data 文件 |
| `const t = await getTranslations("blog")` | blog/page.tsx:25（赋值未用） |
| `const s = await getSettings()` ×6 | 6 个服务页（每次渲染多打一次 API，强制 force-dynamic） |
| `SchemaOrg`/`generateBreadcrumbSchema` import | blog/guides/[slug]/page.tsx:3-4（所以该页 0 schema） |

### 6.4 重复实现

| 类型 | 数量 |
|---|---|
| FAQ 组件 | 5 套（6 个服务页各一份几乎逐字相同） |
| CTA 区块 | 10+ 处重复 |
| "Request a Quote"+"Upload Your Drawing" 按钮对 | 6 处 |
| 卡片渲染 | 3 套近似 |

---

## 七、移动端与 HTML 有效性

| 问题 | 位置 | 影响 |
|---|---|---|
| **博客正文 `prose` 类完全失效** | blog/[slug]/page.tsx:109；`@tailwindcss/typography` 未安装、`plugins: []` | 所有博客正文无排版样式 |
| **markdown 列表项无 `<ul>` 父元素** | blog/[slug]/page.tsx:273-279 | HTML 无效，所有博客的 bullet list |
| **移动端抽屉全用内联 style** | Header.tsx:125-152 | 宽度写死 280px、无滚动锁定、无 focus trap、无 aria-modal |
| **抽屉内 dropdown 按钮点了没反应** | Header.tsx:137 `onClick={() => {}}` | 移动端无法展开下拉 |
| **cnc-machining 桌面/移动两套内容同在 DOM** | cnc-machining/page.tsx:119 vs :160 | HTML 体积翻倍 |

---

## 八、性能（线上实测，含响应头证据）

| 项 | 实测 |
|---|---|
| **缓存** | 全站 `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`；**`X-Vercel-Cache: MISS` 连续请求恒 MISS** → 每次都回源 |
| **根因** | 12+ 个页面都有 `export const dynamic = "force-dynamic"`，首页还有 `revalidate = 0`；`getProducts()` 用 `cache: "no-store"` |
| TTFB | 首页 1.86/2.29/2.33s · 产品页 1.48/1.89/2.27s · 博客列表 1.18/1.56/1.60s · 服务页 0.85s |
| HTML 体积 | 首页 168KB / 产品页 **204KB** / 服务页 204KB（解压后） |
| 压缩 | ✅ **Brotli 生效**（24.6KB 传输 / 168KB 解压） |
| **图片** | 产品页 25 张：lazy 20 ✅、**width/height 0** ❌、**srcset 0** ❌、**decoding 0**、**next/image 0** ❌ |
| LCP 首图 | Supabase JPEG **143KB**，无 AVIF/WebP 变体 |
| `next/image` 配置 | `next.config.mjs` 配了 `formats: ["image/avif","image/webp"]` —— **但全站 0 处使用，是死配置** |

**建议**：内容页改 ISR（`revalidate = 300`）+ `getProducts()` 改 `force-cache` + tag 失效；表单/API 保持 force-dynamic。图片全部改走 `next/image`（需配 `remotePatterns` 允许 supabase.co），预计 TTFB 从 1.2–2.3s 降到 200–400ms。

---

## 九、分批实施建议

### 第 1 批（1 天，零风险，纯修复 —— 收益最大）
1. **og:image 换 1200×630 PNG/JPG** —— 覆盖 151 页，社交分享从"无图"变"有图"
2. **全站内链补 `/en` 前缀** —— 消除 86 条 307 跳转，统一 canonical 信号
3. **sitemap 补全 41 条可索引页** —— 20 个行业页是长尾获客入口，目前完全不在 sitemap
4. **修 sitemap 里唯一那条 404**（`acrylic-&-wood-trophy`）
5. **3 组重复内容 301**（`/cases*` → `/projects*`、`/products/1` → `/acrylic-shoe-box`、`display-shelf-2` → `display-shelf`）
6. **4 个页面补 H1**（custom-solutions、fabrication、oem-odm、cases）
7. **全站 title 去重复后缀 + 统一品牌名**（AcrylicPro Custom → Max Custom Acrylics，5 处）
8. **BreadcrumbList URL 补 `/en` 前缀** + Organization schema 改读 settings 真实电话/地址
9. **后台加 noindex** —— `/en/admin/*` 目前全部 `index, follow`，而 robots.txt 的 `Disallow: /admin/` 覆盖不到 `/en/admin/`
10. **博客装 `@tailwindcss/typography` + 修 `<ul>` 缺失 + markdown `# ` 降级为 h2**
11. **`/en/quote` 加 honeypot + 文件上传**（B2B 询盘必须能传图纸）

### 第 2 批（2-3 天，SEO 结构补全）
12. **13 类页面补 schema**，重点 `/en/services/*`（6 页 1100–1567 词，**当前零 schema**）→ Service + FAQPage + BreadcrumbList
13. 分类页 + 博客列表加 ItemList；博客改 BlogPosting；Article 补 datePublished/image
14. **行业页渲染已写好的 intro/overview/applications/faqs/needs** —— 一次改动，20 页各增 600–900 词（**1.4 万词现成内容**）
15. 服务列表页渲染 service-pages.ts 的 benefits/specs/applications/faqs
16. `/industries` 索引页（20 行业枢纽）+ 导航加 `/quote`、`/capabilities`
17. 评价区块上首页或 about 页（6 条数据现成）

### 第 3 批（2-3 天，后台与内链）
18. **后台 Services 页面接通前台** —— 功能已完整做好（~90 个 key），前台一行不读，差的是接线
19. 内链修复：materials↔services、capabilities→services、about→内容页、projects↔blog
20. `/contact` 加出链到内容页（现在是只进不出的 sink）
21. 案例页扩写（4 页 × 250→1000+ 词 + 4–8 图 + 内链）
22. 博客补「相关阅读 + 相关产品」模块，扩到 1200+ 词；合并两篇 thickness 主题

### 第 4 批（性能，2-3 天）
23. **关 force-dynamic 改 ISR** —— `X-Vercel-Cache` 恒 MISS，TTFB 1.2–2.3s → 目标 200–400ms
24. **图片全量走 next/image**（配 remotePatterns）+ width/height + srcset + decoding=async
25. 修 Header 移动抽屉（内联 style → Tailwind + 滚动锁 + focus trap + 修 `onClick={() => {}}`）

### 需要你提供素材的
26. ISO 证书号/有效期（后台填了才显示）
27. 行业页 `applicationGallery` 的真实图片（现在 120 个纯渐变占位块）
28. 案例页/产品图库实拍（尺度参照图、工厂/产线/质检）
29. 真实销售问题（用于 FAQ 差异化）

---

## 附：已修复项回顾（不再需要处理）

- 后台认证绕过（签名会话）、diag/upload 认证、anon key 写库、XSS 注入
- 逐页 canonical、sitemap XML 转义与脏 slug、56 个旧 URL 301
- Product schema（无 offers）、FAQPage、BreadcrumbList
- 产品页内嵌询盘表单 + 交互式参数选择器
- 263 张图片 alt 全部回填
- jsdom 导致的 4 个页面 + 2 个 API 500
