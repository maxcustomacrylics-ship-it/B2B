# 独立站页面结构审计报告（Website Structure Audit）

- **审计日期**：2026-12-10
- **项目路径**：`C:\Users\82169\acrylic-b2b`
- **审计范围**：页面路由、页面清单、实际 URL、H1 / Title / Meta Description、层级关系、孤立页、内链、Sitemap、动态路由与实际生成页面
- **审计方式**：仅读取源码与只读数据查询；**未修改任何项目代码或配置**

## 0. 取证口径（重要）

本报告以项目源码为第一依据，并结合两类只读验证：

1. **源码**：`src/app/**/page.tsx`、`next.config.mjs`、`src/i18n/routing.ts`、`src/proxy.ts`、`src/app/sitemap.ts`、`src/lib/data-store.ts`、`src/data/navigation.ts`、各数据文件与 `src/messages/en.json`。
2. **运行时数据源（只读 GET）**：页面在运行时从 Supabase 读取 `products`、`blog_posts`、`case_studies`、`settings.guides_data`。这些表是产品/博客/项目/指南页面的真实 slug 来源；本地 `src/data/*.ts` 只是种子回退数据（源码注释明确说明生产环境不得把种子数据交给爬虫）。
3. **线上验证**：读取 `https://www.maxcustomacrylics.com/sitemap.xml` 与关键 URL 的状态码、`<title>`、`<meta name="description">`、`<h1>`，用于确认代码推断与线上一致。

> **注意**：页面为 SSR（`force-dynamic`），动态路由的页面数量取决于数据库返回的数据；本报告统计的是 2026-12-10 查询到的实际数据。若数据库内容变化，动态页面集合会同步变化。

## 1. 审计结论摘要

| 项目               | 结论                                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| 框架 / 路由体系        | Next.js 14 App Router + next-intl 4；`locales: ["en"]`、`localePrefix: "always"`                                   |
| 规范 URL 前缀        | 所有公开页面均为 `/en/...`；裸路径由中间件 307 跳转到 `/en/...`                                                                     |
| 站点域名             | `https://www.maxcustomacrylics.com`（`SITE_URL` 默认值；`.env.local` 未设置 `NEXT_PUBLIC_SITE_URL`）                      |
| 公开 `page.tsx` 文件 | 31 个（不含 18 个后台页面、22 个 API route）                                                                                 |
| 公开动态路由段          | 5 组：`products/[slug]`、`blog/[slug]`、`blog/guides/[slug]`、`projects/[slug]`、`cases/[slug]`                        |
| 实际可索引页面数         | **175 个**（线上 sitemap 与代码预期完全一致）                                                                                  |
| Sitemap          | 175 条 URL；应索引页面无遗漏；法律页/后台/重定向页有意排除                                                                               |
| 完全孤立页面           | **未发现**（公开可索引页面均有入站内链）                                                                                           |
| 弱孤立页面            | `/en/custom-solutions`：只有两个子页面的面包屑回链，缺少来自站点其它区域的内链入口                                                             |
| 主要结构风险           | ①`/en/cases` 与 `/en/cases/[slug]` 源码仍在但 301 到 projects；②产品详情分类面包屑链接缺 `/en` 前缀；③产品/分类页到博客的上下文内链为 0；④博客正文到指南页内链为 0 |

## 2. URL 规则与重定向

- `src/i18n/routing.ts`：`locales = ["en"]`，`defaultLocale = "en"`，`localePrefix = "always"`。
- `src/proxy.ts`（由 `src/middleware.ts` 导出）：对 `/products/...` 等非 `/en` 路径执行 next-intl 的 307 前缀跳转；另有 1 条 `%26` 编码旧 slug 的 301 特例。
- `next.config.mjs` 中的 301：`/manufacturing` → `/services`、`/manufacturing/:path*` → `/services/:path*`、`/quote` → `/en/quote`、`/products/precision-instruments` → `/products`（及 `/en/...` 变体）。
- `src/lib/legacy-redirects.mjs`：约 90 条旧 URL 映射，每条同时生成裸路径与 `/en/...` 两个 301 规则，覆盖旧产品、旧分类、旧服务、旧 materials 子页、`/cases` → `/projects`、已下线的 industries 页面。
- **注意**：`/en/manufacturing` 页面本身仍返回 200 且在 sitemap 中；仅裸路径 `/manufacturing` 会 301 到 `/services`。

## 3. 路由文件 → 实际页面对照（动态路由 vs 实际生成）

| 路由模式                           | 源码文件                                           | 类型              | 实际生成页面数    | 说明                                                                                             |
| ------------------------------ | ---------------------------------------------- | --------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| `/en`                          | `src/app/[locale]/page.tsx`                    | 静态路由            | 1          | 首页，H1 来自后台设置 `heroHeadline`                                                                    |
| `/en/products`                 | `src/app/[locale]/products/page.tsx`           | 静态路由            | 1          | 产品汇总                                                                                           |
| `/en/products/[slug]`          | `src/app/[locale]/products/[slug]/page.tsx`    | **动态路由**        | **125**    | 9 个分类由源码 `catMap` 硬编码 + 116 个产品来自数据库 `products` 表                                              |
| `/en/blog`                     | `src/app/[locale]/blog/page.tsx`               | 静态路由            | 1          | 博客汇总                                                                                           |
| `/en/blog/[slug]`              | `src/app/[locale]/blog/[slug]/page.tsx`        | **动态路由**        | **18**     | 来自数据库 `blog_posts`                                                                             |
| `/en/blog/guides`              | `src/app/[locale]/blog/guides/page.tsx`        | 静态路由            | 1          | 指南汇总                                                                                           |
| `/en/blog/guides/[slug]`       | `src/app/[locale]/blog/guides/[slug]/page.tsx` | **动态路由**        | **4**      | 来自 `settings.guides_data`                                                                      |
| `/en/services`                 | `src/app/[locale]/services/page.tsx`           | 静态路由            | 1          | 服务汇总                                                                                           |
| `/en/services/[固定 6 段]`        | `src/app/[locale]/services/*/page.tsx`         | 静态路由            | 6          | laser-cutting、cnc-machining、diamond-polishing、uv-printing、bonding-assembly、oem-project-support |
| `/en/custom-solutions` + 2 子页  | `src/app/[locale]/custom-solutions/**`         | 静态路由            | 3          | hub + fabrication + oem-odm                                                                    |
| `/en/projects`                 | `src/app/[locale]/projects/page.tsx`           | 静态路由            | 1          | 项目汇总                                                                                           |
| `/en/projects/[slug]`          | `src/app/[locale]/projects/[slug]/page.tsx`    | **动态路由**        | **7**      | 来自数据库 `case_studies`                                                                           |
| `/en/cases`、`/en/cases/[slug]` | `src/app/[locale]/cases/**`                    | 静态+动态，但 **301** | 1 + 7（不索引） | 旧版重复页，重定向到 `/en/projects`                                                                      |
| `/en/about` 等 6 个一级页           | 对应 `page.tsx`                                  | 静态路由            | 6          | about / contact / quote / capabilities / materials / manufacturing                             |
| 4 个法律页                         | 对应 `page.tsx`                                  | 静态路由            | 4          | `noindex, follow`，不在 sitemap                                                                   |
| `/en/admin/**`                 | 18 个 `page.tsx`                                | 后台              | 不公开        | `robots: { index:false, follow:false, nocache:true }`                                          |
| `/api/**` 等                    | `route.ts` / `sitemap.ts` 等                    | 非页面端点           | —          | 不计入页面树                                                                                         |

**计算校验**：1 + 1 + 125 + 1 + 18 + 1 + 4 + 1 + 6 + 3 + 1 + 7 + 6 + 4 = **175**，与线上 sitemap 的 175 条 `<loc>` 完全一致。


## 4. 完整网站 URL 层级树

图例：`[D]` = 动态路由展开；`→301` = 重定向页；`noindex` = 不索引。域名前缀统一为 `https://www.maxcustomacrylics.com`。

```text
/（裸路径 → 307 /en）
└─ /en                                            首页 [H1 来自后台设置]
   ├─ /en/products                                产品汇总
   │  ├─ /en/products/acrylic-displays-2  [Acrylic Displays | D:分类]
   │  ├─ /en/products/acrylic-boxes-2  [Acrylic Boxes | D:分类]
   │  ├─ /en/products/acrylic-signs-2  [Acrylic Signs | D:分类]
   │  ├─ /en/products/acrylic-trays-shelves  [Acrylic Trays & Shelves | D:分类]
   │  ├─ /en/products/protective-products-2  [Protective Products | D:分类]
   │  ├─ /en/products/acrylic-furniture  [Acrylic Furniture | D:分类]
   │  ├─ /en/products/acrylic-trophies  [Acrylic Trophies | D:分类]
   │  ├─ /en/products/acrylic-accessories  [Acrylic Accessories | D:分类]
   │  ├─ /en/products/custom-acrylic-products  [Fully Custom Acrylic Products | D:分类]
   │  └─ /en/products/{116 个产品 slug}          产品详情 [D:products 表]
   │     ├─ /en/products/acrylic-magnetic-gift-box
   │     ├─ /en/products/pull-down-gravity-candy-box
   │     ├─ /en/products/acrylic-large-machine-protective-cover
   │     ├─ /en/products/acrylic-waterproof-cover-plate-for-socket
   │     ├─ /en/products/acrylic-protective-cover-for-mechanical-equipment
   │     ├─ /en/products/acrylic-jewelry-display-stand
   │     ├─ /en/products/acrylic-ladder-display-stand-multi-layer-display-stand
   │     ├─ /en/products/acrylic-ornament-display-rack
   │     ├─ /en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack
   │     ├─ /en/products/boxed-product-acrylic-display-rack
   │     ├─ /en/products/cake-acrylic-display-stand
   │     ├─ /en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand
   │     ├─ /en/products/classic-acrylic-nightstand
   │     ├─ /en/products/acrylic-and-wood-trophy
   │     ├─ /en/products/square-acrylic-trophy-with-metal-edging
   │     ├─ /en/products/custom-shaped-acrylic-trophy
   │     ├─ /en/products/acrylic-pet-breeding-box
   │     ├─ /en/products/acrylic-gift-boxes
   │     ├─ /en/products/acrylic-cigar-boxes
   │     ├─ /en/products/acrylic-watch-boxes
   │     ├─ /en/products/acrylic-shoe-boxes
   │     ├─ /en/products/acrylic-suggestion-box
   │     ├─ /en/products/acrylic-raffle-box
   │     ├─ /en/products/acrylic-donation-boxes
   │     ├─ /en/products/acrylic-candy-boxes
   │     ├─ /en/products/acrylic-food-boxes
   │     ├─ /en/products/acrylic-cosmetic-box
   │     ├─ /en/products/acrylic-storage-box
   │     ├─ /en/products/acrylic-nail-display
   │     ├─ /en/products/acrylic-refrigerator-magnets
   │     ├─ /en/products/acrylic-keychain
   │     ├─ /en/products/acrylic-ornaments
   │     ├─ /en/products/acrylic-magnetic-signs
   │     ├─ /en/products/acrylic-seat-signs
   │     ├─ /en/products/acrylic-table-signs
   │     ├─ /en/products/acrylic-wayfinding-signs
   │     ├─ /en/products/acrylic-business-signs
   │     ├─ /en/products/acrylic-office-signs
   │     ├─ /en/products/acrylic-magazine-display-shelf
   │     ├─ /en/products/acrylic-nail-polish-shelves
   │     ├─ /en/products/acrylic-cosmetic-shelves
   │     ├─ /en/products/acrylic-retail-shelves
   │     ├─ /en/products/countertop-acrylic-shelves
   │     ├─ /en/products/acrylic-jewelry-tray
   │     ├─ /en/products/acrylic-food-tray
   │     ├─ /en/products/acrylic-hotel-supplies-tray
   │     ├─ /en/products/acrylic-cosmetic-tray
   │     ├─ /en/products/acrylic-storage-tray
   │     ├─ /en/products/acrylic-service-tray
   │     ├─ /en/products/acrylic-display-tray
   │     ├─ /en/products/acrylic-bookshelf
   │     ├─ /en/products/acrylic-cosmetic-display-rack
   │     ├─ /en/products/acrylic-color-swatch-display-rack
   │     ├─ /en/products/acrylic-figurine-display-stand
   │     ├─ /en/products/acrylic-display-rack-for-electronic-products
   │     ├─ /en/products/acrylic-sign
   │     ├─ /en/products/acrylic-product-display-sign
   │     ├─ /en/products/magnetic-acrylic-display
   │     ├─ /en/products/acrylic-business-card-holder
   │     ├─ /en/products/colored-acrylic-box
   │     ├─ /en/products/branded-desktop-sign
   │     ├─ /en/products/acrylic-heat-bending-stand
   │     ├─ /en/products/custom-acrylic-trophy
   │     ├─ /en/products/custom-acrylic-storage-cabinets
   │     ├─ /en/products/custom-acrylic-chair
   │     ├─ /en/products/high-grade-acrylic-table
   │     ├─ /en/products/acrylic-movable-coffee-table
   │     ├─ /en/products/acrylic-bedside-table
   │     ├─ /en/products/acrylic-creative-display-window
   │     ├─ /en/products/acrylic-specimen-display-window
   │     ├─ /en/products/acrylic-clothing-display-window
   │     ├─ /en/products/acrylic-jersey-display-rack
   │     ├─ /en/products/dustproof-acrylic-display-case
   │     ├─ /en/products/acrylic-basketball-display-case
   │     ├─ /en/products/acrylic-baseball-display-case
   │     ├─ /en/products/acrylic-cake-display-stand
   │     ├─ /en/products/acrylic-trophy-display-case
   │     ├─ /en/products/acrylic-pet-enclosure-box
   │     ├─ /en/products/acrylic-medicine-storage-box
   │     ├─ /en/products/acrylic-candy-box
   │     ├─ /en/products/acrylic-ballot-box
   │     ├─ /en/products/acrylic-jewelry-box
   │     ├─ /en/products/acrylic-makeup-organizer
   │     ├─ /en/products/acrylic-shoe-box
   │     ├─ /en/products/acrylic-guide-sign
   │     ├─ /en/products/acrylic-light-box
   │     ├─ /en/products/protective-cover
   │     ├─ /en/products/safety-screen
   │     ├─ /en/products/acrylic-barrier
   │     ├─ /en/products/protective-shield
   │     ├─ /en/products/machine-guard
   │     ├─ /en/products/sneeze-guard
   │     ├─ /en/products/wall-shelf
   │     ├─ /en/products/display-shelf-2
   │     ├─ /en/products/directional-sign
   │     ├─ /en/products/table-sign
   │     ├─ /en/products/menu-holder
   │     ├─ /en/products/name-plate
   │     ├─ /en/products/wall-sign
   │     ├─ /en/products/logo-sign
   │     ├─ /en/products/packaging-box
   │     ├─ /en/products/storage-box
   │     ├─ /en/products/donation-box
   │     ├─ /en/products/display-box
   │     ├─ /en/products/display-riser
   │     ├─ /en/products/counter-display
   │     ├─ /en/products/display-shelf
   │     ├─ /en/products/brochure-holder
   │     ├─ /en/products/pop-display
   │     ├─ /en/products/display-stand
   │     ├─ /en/products/oem-acrylic-product
   │     ├─ /en/products/custom-acrylic-cover
   │     ├─ /en/products/custom-acrylic-tray
   │     ├─ /en/products/custom-acrylic-sign
   │     ├─ /en/products/custom-acrylic-box
   │     ├─ /en/products/custom-acrylic-display
   ├─ /en/services                                服务汇总
   │  └─ /en/services/laser-cutting
   │  └─ /en/services/cnc-machining
   │  └─ /en/services/diamond-polishing
   │  └─ /en/services/uv-printing
   │  └─ /en/services/bonding-assembly
   │  └─ /en/services/oem-project-support
   ├─ /en/custom-solutions                        定制方案汇总（弱孤立：仅子页面包屑回链）
   │  ├─ /en/custom-solutions/fabrication
   │  └─ /en/custom-solutions/oem-odm
   ├─ /en/capabilities
   ├─ /en/materials
   ├─ /en/manufacturing
   ├─ /en/projects                                项目汇总
   │  └─ /en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol
   │  └─ /en/projects/exhibition-stand-acrylic-construction
   │  └─ /en/projects/cosmetics-brand-retail-displays
   │  └─ /en/projects/corporate-office-acrylic-partitions
   │  └─ /en/projects/museum-exhibition-acrylic-vitrines
   │  └─ /en/projects/retail-chain-display-system
   │  └─ /en/projects/luxury-hotel-acrylic-feature-wall
   ├─ /en/cases →301 /en/projects                [旧版，不索引]
   ├─ /en/cases/{slug} →301 /en/projects/{slug}  [旧版，不索引]
   ├─ /en/blog                                    博客汇总（Knowledge Center）
   │  ├─ /en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china
   │  ├─ /en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype
   │  ├─ /en/blog/acrylic-signs-types-benefits-applications-and-customization-guide
   │  ├─ /en/blog/everything-you-need-to-know-about-acrylic-display-boxes
   │  ├─ /en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist
   │  ├─ /en/blog/how-to-choose-acrylic-thickness-for-your-project
   │  ├─ /en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends
   │  ├─ /en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose
   │  ├─ /en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project
   │  ├─ /en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
   │  ├─ /en/blog/a-complete-guide-to-acrylic-cutting-methods
   │  ├─ /en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications
   │  ├─ /en/blog/acrylic-vs-polycarbonate-for-custom-displays
   │  ├─ /en/blog/acrylic-vs-glass-for-custom-displays
   │  ├─ /en/blog/uv-resistant-acrylic-board-buying-guide
   │  ├─ /en/blog/uv-resistant-vs-standard-acrylic-difference
   │  ├─ /en/blog/acrylic-vs-pvc-sheet-differences
   │  ├─ /en/blog/acrylic-vs-petg-differences
   │  ├─ /en/blog/guides                         指南汇总
   │  │  └─ /en/blog/guides/buying-guides
   │  │  └─ /en/blog/guides/material-guides
   │  │  └─ /en/blog/guides/design-ideas
   │  │  └─ /en/blog/guides/manufacturing-tips
   ├─ /en/about
   ├─ /en/contact
   ├─ /en/quote
   ├─ /en/privacy                                noindex, follow
   ├─ /en/terms                                  noindex, follow
   ├─ /en/refund                                 noindex, follow
   ├─ /en/shipping                               noindex, follow
   └─ /en/admin/**                               后台，noindex,nofollow（18 个页面）
```

## 5. 页面 H1 / Title / Meta Description 清单

|   |   |
| - | - |

> 说明：除首页使用 `title.absolute` 外，其余页面 Title 均由 `src/app/[locale]/layout.tsx` 的模板 `%s | Max Custom Acrylics` 生成；下表已写出**实际渲染值**。动态页面的 H1/Title/Meta 来自运行时数据，按 `page.tsx` 中的 `generateMetadata` 与 JSX 规则展开。

### 5.1 首页与一级静态页面

| URL                  | 页面              | H1                                                | Title                                                         | Meta Description                                                                                                                                                                         | 源码                                         | 索引状态            |
| -------------------- | --------------- | ------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------- |
| /en                  | 首页              | Custom Acrylic Fabrication & Sourcing Solution    | Custom Acrylic Products Manufacturer | Max Custom Acrylics    | Custom acrylic products manufactured from your drawings — laser cutting, CNC machining, UV printing, bonding and polishing. Small-batch MOQ, worldwide delivery.                         | src/app/[locale]/page.tsx                  | 索引              |
| /en/products         | 产品汇总页           | Custom Acrylic Products                           | Custom Acrylic Products | Max Custom Acrylics                 | Browse our range of custom acrylic products — displays, boxes, signs, trays, shelves and protective products. Fully customizable to your specifications.                                 | src/app/[locale]/products/page.tsx         | 索引              |
| /en/about            | About Us        | Your Reliable Partner for Custom Acrylic Products | About Us | Max Custom Acrylics                                | We help businesses develop custom acrylic products through engineering support, coordinated manufacturing and quality-focused project management.                                        | src/app/[locale]/about/page.tsx            | 索引              |
| /en/contact          | Contact Us      | Contact Us                                        | Contact Us — Custom Acrylic Solutions | Max Custom Acrylics   | Get in touch for custom acrylic products. Request a quote, upload drawings, or contact our engineering team for project support.                                                         | src/app/[locale]/contact/page.tsx          | 索引              |
| /en/quote            | 报价计算器           | Smart Quote Calculator                            | Smart Quote Calculator | Max Custom Acrylics                  | Estimate custom acrylic board and product costs, then request a detailed quote. Small-batch MOQ, engineering review, worldwide delivery.                                                 | src/app/[locale]/quote/page.tsx            | 索引              |
| /en/capabilities     | Capabilities 汇总 | Our Capabilities                                  | Our Capabilities | Max Custom Acrylics                        | Custom acrylic fabrication capabilities under one roof — laser cutting, CNC machining, bonding, polishing, UV printing and OEM support.                                                  | src/app/[locale]/capabilities/page.tsx     | 索引              |
| /en/materials        | 材料页             | Material Compatibility                            | Material Compatibility | Max Custom Acrylics                  | Cast acrylic, extruded acrylic, PETG, polycarbonate, PVC foam board and ABS compared by density, transmission, UV, heat, chemical and food-contact limits — with the process each suits. | src/app/[locale]/materials/page.tsx        | 索引              |
| /en/manufacturing    | 制造能力页           | Manufacturing Capabilities                        | Manufacturing Capabilities | Max Custom Acrylics              | In-house acrylic manufacturing — laser cutting, CNC machining, diamond polishing, UV printing, bonding and assembly. ISO 9001:2015 certified, from 1 piece, 24h quotation.               | src/app/[locale]/manufacturing/page.tsx    | 索引              |
| /en/blog             | 博客汇总页           | Knowledge Center                                  | Knowledge Center | Max Custom Acrylics                        | Explore practical guides, design ideas, material knowledge and manufacturing insights for custom acrylic projects.                                                                       | src/app/[locale]/blog/page.tsx             | 索引              |
| /en/blog/guides      | 指南汇总页           | Acrylic Sourcing and Fabrication Guides           | Acrylic Sourcing and Fabrication Guides | Max Custom Acrylics | Practical guides for buying and making custom acrylic: comparing suppliers, choosing cast or extruded sheet, designing for production, and reducing rejects.                             | src/app/[locale]/blog/guides/page.tsx      | 索引              |
| /en/projects         | 项目汇总页           | Projects                                          | Featured Projects | Max Custom Acrylics                       | Explore a selection of custom acrylic projects developed for retail, hospitality, commercial and industrial applications.                                                                | src/app/[locale]/projects/page.tsx         | 索引              |
| /en/services         | 服务汇总页           | Custom Acrylic Services                           | Custom Acrylic Services | Max Custom Acrylics                 | Complete custom acrylic fabrication services — laser cutting, CNC machining, diamond polishing, UV printing, bonding & assembly, and OEM project support.                                | src/app/[locale]/services/page.tsx         | 索引              |
| /en/custom-solutions | 定制方案汇总页         | Custom Solutions                                  | Custom Acrylic Solutions | Max Custom Acrylics                | OEM & ODM custom acrylic manufacturing — private label and custom fabrication, from prototype to production. Low MOQ, global shipping.                                                   | src/app/[locale]/custom-solutions/page.tsx | 索引              |
| /en/privacy          | 法律页             | Privacy Policy                                    | Privacy Policy | Max Custom Acrylics                          | How we collect, use and protect your personal information when you request a quote or contact our team. Read our full privacy policy.                                                    | src/app/[locale]/privacy/page.tsx          | noindex, follow |
| /en/terms            | 法律页             | Terms of Service                                  | Terms of Service | Max Custom Acrylics                        | The terms governing use of this site and orders placed with Max Custom Acrylics — warranties, liability, intellectual property and governing law.                                        | src/app/[locale]/terms/page.tsx            | noindex, follow |
| /en/refund           | 法律页             | Refund Policy                                     | Refund Policy | Max Custom Acrylics                           | Our refund policy for custom acrylic orders — eligibility, the claim process, and how refunds and credits are issued to B2B buyers.                                                      | src/app/[locale]/refund/page.tsx           | noindex, follow |
| /en/shipping         | 法律页             | Shipping Policy                                   | Shipping Policy | Max Custom Acrylics                         | How we ship custom acrylic orders — packaging standards, Incoterms, transit times, and delivery to the US, UK, Canada, Australia and Europe.                                             | src/app/[locale]/shipping/page.tsx         | noindex, follow |
| /en/cases            | 旧版案例页（301）      | Case Studies（重定向后为 Projects）                      | Featured Projects | Max Custom Acrylics                       | Explore a selection of custom acrylic projects developed for retail, hospitality, commercial and industrial applications.                                                                | src/app/[locale]/cases/page.tsx            | 301 重定向，不索引     |

### 5.2 产品分类页（9 个，动态路由中的固定 slug）

| URL                                    | H1                            | Title                                               | Meta Description                                                                                                                                        |
| -------------------------------------- | ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/en/products/acrylic-displays-2`      | Acrylic Displays              | Acrylic Displays | Max Custom Acrylics              | Custom acrylic displays for retail, exhibitions and merchandising — counters, risers, showcases and branded fixtures in any size, with short lead time. |
| `/en/products/acrylic-boxes-2`         | Acrylic Boxes                 | Acrylic Boxes | Max Custom Acrylics                 | Custom acrylic boxes for display, storage and packaging — jewelry boxes, gift boxes, display cases and bespoke enclosures cut to your drawings.         |
| `/en/products/acrylic-signs-2`         | Acrylic Signs                 | Acrylic Signs | Max Custom Acrylics                 | Custom acrylic signs for branding, offices, retail and hospitality — logo panels, wayfinding, room numbers and directional signage.                     |
| `/en/products/acrylic-trays-shelves`   | Acrylic Trays & Shelves       | Acrylic Trays & Shelves | Max Custom Acrylics       | Custom acrylic trays and shelving for retail, office and commercial use — cut-to-size trays, risers and wall shelves in clear, frosted or color.        |
| `/en/products/protective-products-2`   | Protective Products           | Protective Products | Max Custom Acrylics           | Protective acrylic panels and safety products for commercial and industrial use — machine guards, equipment covers, inspection windows and barriers.    |
| `/en/products/acrylic-furniture`       | Acrylic Furniture             | Acrylic Furniture | Max Custom Acrylics             | Modern acrylic furniture for residential and commercial spaces — tables, chairs, shelves and decorative pieces made to your dimensions.                 |
| `/en/products/acrylic-trophies`        | Acrylic Trophies              | Acrylic Trophies | Max Custom Acrylics              | Custom acrylic trophies, plaques and recognition awards for corporate events, competitions and celebrations — engraved, printed or metal-edged.         |
| `/en/products/acrylic-accessories`     | Acrylic Accessories           | Acrylic Accessories | Max Custom Acrylics           | Acrylic stands, holders, organizers and decorative accessories for retail counters, offices and homes — custom sizes, colors and branding.              |
| `/en/products/custom-acrylic-products` | Fully Custom Acrylic Products | Fully Custom Acrylic Products | Max Custom Acrylics | Fully custom acrylic manufacturing — from your drawings or idea to a finished product, with material selection, prototyping, tooling and QC.            |


### 5.3 产品详情页（116 个，数据库实时生成）

| URL                                                                               | H1 (= 产品名)                                                          | Title                                                                                     | Meta Description (= 产品 description)                                                                                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/en/products/acrylic-magnetic-gift-box`                                          | Acrylic Magnetic Gift Box                                           | Acrylic Magnetic Gift Box | Max Custom Acrylics                                           | Custom clear acrylic gift box with magnetic closure for premium packaging and display.                                                                          |
| `/en/products/pull-down-gravity-candy-box`                                        | Pull down gravity candy box                                         | Pull down gravity candy box | Max Custom Acrylics                                         | Food-grade clear acrylic gravity candy dispenser with pull-down outlet for retail bulk candy, nuts and snacks.                                                  |
| `/en/products/acrylic-large-machine-protective-cover`                             | Acrylic large machine protective cover                              | Acrylic large machine protective cover | Max Custom Acrylics                              | Custom large clear acrylic machine protective cover, heavy-duty transparent safety enclosure for big industrial equipment.                                      |
| `/en/products/acrylic-waterproof-cover-plate-for-socket`                          | Acrylic waterproof cover plate for socket                           | Acrylic waterproof cover plate for socket | Max Custom Acrylics                           | Custom acrylic socket waterproof cover plate, transparent splash-proof guard for electrical outlet protection.                                                  |
| `/en/products/acrylic-protective-cover-for-mechanical-equipment`                  | Acrylic protective cover for mechanical equipment                   | Acrylic protective cover for mechanical equipment | Max Custom Acrylics                   | Custom transparent acrylic machine protective cover, dustproof safety enclosure with clear visibility for industrial equipment.                                 |
| `/en/products/acrylic-jewelry-display-stand`                                      | Acrylic Jewelry Display Stand                                       | Acrylic Jewelry Display Stand | Max Custom Acrylics                                       | Custom clear acrylic jewelry display stand, elegant transparent holder for rings, earrings, necklaces and jewelry merchandising.                                |
| `/en/products/acrylic-ladder-display-stand-multi-layer-display-stand`             | Acrylic ladder display stand, multi-layer display stand             | Acrylic ladder display stand, multi-layer display stand | Max Custom Acrylics             | Custom multi-layer acrylic ladder display stand, step-style clear shelf for retail, exhibitions and product display.                                            |
| `/en/products/acrylic-ornament-display-rack`                                      | Acrylic ornament display rack                                       | Acrylic ornament display rack | Max Custom Acrylics                                       | Acrylic Ornament Display Rack in cast acrylic, clear, frosted or glossy finish. Hook spacing and tier height set for the ornaments you hang.                    |
| `/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack` | Transparent acrylic inclined display rack, multi-layer display rack | Transparent acrylic inclined display rack, multi-layer display rack | Max Custom Acrylics | Transparent Acrylic Inclined Display Rack in clear acrylic, frosted or glossy finish. Tier count, depth and incline angle set for the products you stand on it. |
| `/en/products/boxed-product-acrylic-display-rack`                                 | Boxed product acrylic display rack                                  | Boxed product acrylic display rack | Max Custom Acrylics                                  | Custom acrylic display rack for boxed goods, sturdy clear acrylic shelf for retail and showroom merchandising.                                                  |
| `/en/products/cake-acrylic-display-stand`                                         | Cake Acrylic Display Stand                                          | Cake Acrylic Display Stand | Max Custom Acrylics                                          | Cake Acrylic Display Stand in cast acrylic, crystal clear or polished finish. Base margin and riser height sized for the cake you plate.                        |
| `/en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand`  | Electronic component semiconductor acrylic magnetic display stand   | Electronic component semiconductor acrylic magnetic display stand | Max Custom Acrylics   | Custom acrylic magnetic display holder for semiconductor & electronic components, secure magnetic design for clean showcase.                                    |
| `/en/products/classic-acrylic-nightstand`                                         | Classic Acrylic Nightstand                                          | Classic Acrylic Nightstand | Max Custom Acrylics                                          | Classic Acrylic Nightstand in cast acrylic, clear, frosted or glossy finish. Sliding or flip-down drawers and a keyed lock for hotel rooms.                     |
| `/en/products/acrylic-and-wood-trophy`                                            | Acrylic & Wood Trophy                                               | Acrylic & Wood Trophy | Max Custom Acrylics                                               | Acrylic & Wood Trophy. Made from cast acrylic and wood, 3-20 mm thick, clear, frosted or stained finish. Custom size, shape and color.                          |
| `/en/products/square-acrylic-trophy-with-metal-edging`                            | Acrylic Trophy with Metal Edging                                    | Acrylic Trophy with Metal Edging | Max Custom Acrylics                                    | Acrylic Trophy with Metal Edging. Made from cast acrylic with Metal Edging, clear, frosted acrylic with gold or custom metallic edging finish.                  |
| `/en/products/custom-shaped-acrylic-trophy`                                       | Custom-Shaped Acrylic Trophy                                        | Custom-Shaped Acrylic Trophy | Max Custom Acrylics                                        | Custom-Shaped Acrylic Trophy is made from cast acrylic. Available in clear, frosted or glossy finish. Custom shape, size and color.                             |
| `/en/products/acrylic-pet-breeding-box`                                           | Acrylic Pet Breeding Box                                            | Acrylic Pet Breeding Box | Max Custom Acrylics                                            | Acrylic Pet Breeding Box in cast acrylic, clear, frosted or glossy. Vent panels in the lid, a sliding access door and a removable moisture tray.                |
| `/en/products/acrylic-gift-boxes`                                                 | Acrylic Gift Boxes                                                  | Acrylic Gift Boxes | Max Custom Acrylics                                                  | Acrylic Gift Boxes in cast acrylic, clear, frosted or glossy finish. Lid style, interior size and insert, sized for corporate gift sets and favors.             |
| `/en/products/acrylic-cigar-boxes`                                                | Acrylic Cigar Boxes                                                 | Acrylic Cigar Boxes | Max Custom Acrylics                                                 | Acrylic Cigar Boxes in cast acrylic, clear, frosted or glossy finish. Interior layout, lid fit and lining cut to your cigar sizes.                              |
| `/en/products/acrylic-watch-boxes`                                                | Acrylic Watch Boxes                                                 | Acrylic Watch Boxes | Max Custom Acrylics                                                 | Acrylic Watch Boxes in cast acrylic, clear, frosted or glossy. Cushion and hardware per watch size, with an engraved case for presentation.                     |
| `/en/products/acrylic-shoe-boxes`                                                 | Acrylic Shoe Boxes                                                  | Acrylic Shoe Boxes | Max Custom Acrylics                                                  | Acrylic Shoe Boxes in cast acrylic, clear, frosted or glossy finish. Sized to your sneaker dimensions, with a lid, base detail and stackable options.           |
| `/en/products/acrylic-suggestion-box`                                             | Acrylic Suggestion Box                                              | Acrylic Suggestion Box | Max Custom Acrylics                                              | Acrylic Suggestion Box in cast acrylic, clear, frosted or glossy. Lockable slot, header panel and mounting for a reception counter or wall.                     |
| `/en/products/acrylic-raffle-box`                                                 | Acrylic Raffle Box                                                  | Acrylic Raffle Box | Max Custom Acrylics                                                  | Acrylic Raffle Box in cast acrylic, clear, frosted or glossy finish. Draw mechanism and ticket size matched to your event, with a sealing option.               |
| `/en/products/acrylic-donation-boxes`                                             | Acrylic Donation Boxes                                              | Acrylic Donation Boxes | Max Custom Acrylics                                              | Acrylic Donation Boxes in cast acrylic, clear, frosted or glossy. Locking door, coin handling and signage for a counter or wall position.                       |
| `/en/products/acrylic-candy-boxes`                                                | Acrylic Candy Boxes                                                 | Acrylic Candy Boxes | Max Custom Acrylics                                                 | Acrylic Candy Boxes in cast acrylic, clear, frosted or glossy. Interior, closure and fill clearance sized for confectionery, with printed decoration.           |
| `/en/products/acrylic-food-boxes`                                                 | Acrylic Food Boxes                                                  | Acrylic Food Boxes | Max Custom Acrylics                                                  | Acrylic Food Boxes in cast acrylic, clear, frosted or glossy. Vent pattern, access and riser options for bakery and chilled cabinet display.                    |
| `/en/products/acrylic-cosmetic-box`                                               | Acrylic Cosmetic Box                                                | Acrylic Cosmetic Box | Max Custom Acrylics                                                | Acrylic Cosmetic Box in cast acrylic, clear, frosted or glossy. Interior layout, closure and size for a skincare range or a tester station.                     |
| `/en/products/acrylic-storage-box`                                                | Acrylic Storage Box                                                 | Acrylic Storage Box | Max Custom Acrylics                                                 | Acrylic Storage Box in cast acrylic, clear, frosted or glossy. Internal dimensions, dividers, stacking and access designed around what you store.               |
| `/en/products/acrylic-nail-display`                                               | Acrylic Nail Display                                                | Acrylic Nail Display | Max Custom Acrylics                                                | Acrylic Nail Display in cast acrylic, clear, frosted or glossy. Slot pitch and sample format matched to your swatch, with a capacity callout.                   |
| `/en/products/acrylic-refrigerator-magnets`                                       | Acrylic Refrigerator Magnets                                        | Acrylic Refrigerator Magnets | Max Custom Acrylics                                        | Acrylic Refrigerator Magnets in cast acrylic, clear, frosted or glitter finish. Printed artwork on a magnetic backing, cut to shape or size.                    |
| `/en/products/acrylic-keychain`                                                   | Acrylic Keychain                                                    | Acrylic Keychain | Max Custom Acrylics                                                    | Acrylic Keychain in cast acrylic, clear, frosted or glossy finish. Cut shape, hardware and printed artwork, with hole and ring paired to the load.              |
| `/en/products/acrylic-ornaments`                                                  | Acrylic Ornaments                                                   | Acrylic Ornaments | Max Custom Acrylics                                                   | Acrylic Ornaments in cast acrylic, clear, frosted or glitter finish. Flat shapes with printed artwork and a hanging method for trees or wreaths.                |
| `/en/products/acrylic-magnetic-signs`                                             | Acrylic Magnetic Signs                                              | Acrylic Magnetic Signs | Max Custom Acrylics                                              | Acrylic Magnetic Signs in cast acrylic, clear, frosted or glossy finish. Magnet backing for fridge and steel cabinet notices that change often.                 |
| `/en/products/acrylic-seat-signs`                                                 | Acrylic Seat Signs                                                  | Acrylic Seat Signs | Max Custom Acrylics                                                  | Acrylic Seat Signs in cast acrylic, clear, frosted or glossy. Row and seat numbering with a fixing method matched to the seat back.                             |
| `/en/products/acrylic-table-signs`                                                | Acrylic Table Signs                                                 | Acrylic Table Signs | Max Custom Acrylics                                                 | Acrylic Table Signs in cast acrylic, clear, frosted or glossy. Stand style and insert size for table numbers and menus on a counter.                            |
| `/en/products/acrylic-wayfinding-signs`                                           | Acrylic Wayfinding Signs                                            | Acrylic Wayfinding Signs | Max Custom Acrylics                                            | Acrylic Wayfinding Signs in cast acrylic, clear, frosted or glossy. Mounting type, lettering method and sizes for lobby and corridor signage.                   |
| `/en/products/acrylic-business-signs`                                             | Acrylic Business Signs                                              | Acrylic Business Signs | Max Custom Acrylics                                              | Acrylic Business Signs in cast acrylic, clear, frosted or glossy. Sign type, thickness and edge finish, with printed or engraved graphics.                      |
| `/en/products/acrylic-office-signs`                                               | Acrylic Office Signs                                                | Acrylic Office Signs | Max Custom Acrylics                                                | Acrylic Office Signs in cast acrylic, clear, frosted or glossy. Door name plates and reception panels, repeat sizes from the same run.                          |
| `/en/products/acrylic-magazine-display-shelf`                                     | Acrylic Magazine Display Shelf                                      | Acrylic Magazine Display Shelf | Max Custom Acrylics                                      | Acrylic Magazine Display Shelf in extruded acrylic, clear or frosted. Tilt and pocket depth set to your publication size, with wall fixing.                     |
| `/en/products/acrylic-nail-polish-shelves`                                        | Acrylic Nail Polish Shelves                                         | Acrylic Nail Polish Shelves | Max Custom Acrylics                                         | Acrylic Nail Polish Shelves in cast acrylic, clear, frosted or glossy. Step height and bottle clearance matched to the bottle you sell.                         |
| `/en/products/acrylic-cosmetic-shelves`                                           | Acrylic Cosmetic Shelves                                            | Acrylic Cosmetic Shelves | Max Custom Acrylics                                            | Acrylic Cosmetic Shelves in cast acrylic, clear, frosted or glossy. Tier height and back panel set so labels stay readable on every level.                      |
| `/en/products/acrylic-retail-shelves`                                             | Acrylic Retail Shelves                                              | Acrylic Retail Shelves | Max Custom Acrylics                                              | Acrylic Retail Shelves in cast acrylic, clear, frosted or glossy. Load rating, front edge and price rail specified for your wall bay.                           |
| `/en/products/countertop-acrylic-shelves`                                         | Countertop Acrylic Shelves                                          | Countertop Acrylic Shelves | Max Custom Acrylics                                          | Countertop Acrylic Shelves in cast acrylic, clear, frosted or glossy. Footprint and step profile sized to the counter you are working with.                     |
| `/en/products/acrylic-jewelry-tray`                                               | Acrylic Jewelry Tray                                                | Acrylic Jewelry Tray | Max Custom Acrylics                                                | Acrylic Jewelry Tray in cast acrylic, clear, frosted or glossy. Compartment layout and divider height cut for rings, earrings and small pieces.                 |
| `/en/products/acrylic-food-tray`                                                  | Acrylic Food Tray                                                   | Acrylic Food Tray | Max Custom Acrylics                                                   | Acrylic Food Tray in cast acrylic, clear, frosted or glossy. Rim, handles and non-slip base for pastry presentation and canape service.                         |
| `/en/products/acrylic-hotel-supplies-tray`                                        | Acrylic Hotel Supplies Tray                                         | Acrylic Hotel Supplies Tray | Max Custom Acrylics                                         | Acrylic Hotel Supplies Tray in cast acrylic, clear, frosted or glossy. Kit layout and handle sized for amenity delivery to a guest room.                        |
| `/en/products/acrylic-cosmetic-tray`                                              | Acrylic Cosmetic Tray                                               | Acrylic Cosmetic Tray | Max Custom Acrylics                                               | Acrylic Cosmetic Tray in cast acrylic, clear, frosted or glossy. Compartment plan and divider walls for brushes, palettes and daily makeup.                     |
| `/en/products/acrylic-storage-tray`                                               | Acrylic Storage Tray                                                | Acrylic Storage Tray | Max Custom Acrylics                                                | Acrylic Storage Tray in cast acrylic, clear, frosted or glossy. Divider layout, handle and base thickness set for drawers and vanities.                         |
| `/en/products/acrylic-service-tray`                                               | Acrylic service tray                                                | Acrylic service tray | Max Custom Acrylics                                                | Acrylic Service Tray in cast acrylic, clear, frosted or glossy. Handle design, rim height and base built for one-handed room service.                           |
| `/en/products/acrylic-display-tray`                                               | Acrylic Display Tray                                                | Acrylic Display Tray | Max Custom Acrylics                                                | Acrylic Display Tray in cast acrylic, clear, frosted or glossy. Rake angle, retention lip and base set for watches and small pieces.                            |
| `/en/products/acrylic-bookshelf`                                                  | Acrylic Bookshelf                                                   | Acrylic Bookshelf | Max Custom Acrylics                                                   | Acrylic Bookshelf in cast acrylic, clear, frosted or glossy. Shelf span, number of tiers and anchoring specified for the load it carries.                       |
| `/en/products/acrylic-cosmetic-display-rack`                                      | Acrylic Cosmetic Display Rack                                       | Acrylic Cosmetic Display Rack | Max Custom Acrylics                                       | Acrylic Cosmetic Display Rack in cast acrylic, clear, frosted or glossy. Step and riser layout, mirror backing and base for counter merchandising.              |
| `/en/products/acrylic-color-swatch-display-rack`                                  | Acrylic Color Swatch Display Rack                                   | Acrylic Color Swatch Display Rack | Max Custom Acrylics                                   | Acrylic Color Swatch Display Rack in cast acrylic, clear, frosted or glossy. Sample format, capacity and tier layout for a working display.                     |
| `/en/products/acrylic-figurine-display-stand`                                     | Acrylic Figurine Display Stand                                      | Acrylic Figurine Display Stand | Max Custom Acrylics                                      | Acrylic Figurine Display Stand in cast acrylic with metal fittings, clear or frosted. Riser height, retaining lip and text plate for shelf display.             |
| `/en/products/acrylic-display-rack-for-electronic-products`                       | Acrylic Display Rack for Electronics                                | Acrylic Display Rack for Electronics | Max Custom Acrylics                                | Acrylic Display Rack for Electronics in cast acrylic, clear or frosted. Device cutouts, cable management and tether points for demo units.                      |
| `/en/products/acrylic-sign`                                                       | Acrylic Sign                                                        | Acrylic Sign | Max Custom Acrylics                                                        | Acrylic Sign in cast acrylic, clear, frosted or polished finish. Cut to size and shape with your artwork printed or engraved on the face.                       |
| `/en/products/acrylic-product-display-sign`                                       | Acrylic Product Display Sign                                        | Acrylic Product Display Sign | Max Custom Acrylics                                        | Acrylic Product Display Sign in cast acrylic, clear, frosted or glossy. Printed artwork on the panel, sized for the product it labels.                          |
| `/en/products/magnetic-acrylic-display`                                           | Magnetic Acrylic Display                                            | Magnetic Acrylic Display | Max Custom Acrylics                                            | Magnetic Acrylic Display in cast acrylic, clear, frosted or glossy finish. Magnet backing for panels that get swapped or re-priced often.                       |
| `/en/products/acrylic-business-card-holder`                                       | Acrylic Business Card Holder                                        | Acrylic Business Card Holder | Max Custom Acrylics                                        | Acrylic Business Card Holder in cast acrylic, clear, frosted or glossy. Tier count and card size set for a counter or wall position.                            |
| `/en/products/colored-acrylic-box`                                                | Colored Acrylic Box                                                 | Colored Acrylic Box | Max Custom Acrylics                                                 | Colored Acrylic Box in colored cast acrylic, solid, transparent or frosted. Lid, interior and decoration cut for the product inside.                            |
| `/en/products/branded-desktop-sign`                                               | Branded Desktop Sign                                                | Branded Desktop Sign | Max Custom Acrylics                                                | Branded Desktop Sign in cast acrylic, clear, frosted or glossy finish. Counter stand or base, printed with your logo and message.                               |
| `/en/products/acrylic-heat-bending-stand`                                         | Custom Acrylic Heat-Bending Stand                                   | Custom Acrylic Heat-Bending Stand | Max Custom Acrylics                                   | Custom Acrylic Heat-Bending Stand in cast acrylic, 2-15 mm thick, clear, frosted, colored or polished, shaped for retail and countertop display.                |
| `/en/products/custom-acrylic-trophy`                                              | Custom Acrylic Trophy                                               | Custom Acrylic Trophy | Max Custom Acrylics                                               | Custom Acrylic Trophy in cast acrylic, clear, frosted or polished finish. Form, thickness, base and engraving depth set for the award.                          |
| `/en/products/custom-acrylic-storage-cabinets`                                    | Custom Acrylic Storage Cabinets                                     | Custom Acrylic Storage Cabinets | Max Custom Acrylics                                     | Custom Acrylic Storage Cabinets built in cast acrylic, clear, frosted or polished finish. Custom size, color and storage configuration.                         |
| `/en/products/custom-acrylic-chair`                                               | Custom Acrylic Chair                                                | Custom Acrylic Chair | Max Custom Acrylics                                                | Custom Acrylic Chair in cast acrylic, clear, frosted or polished finish. Custom size, color and style, with a frame specified for the load.                     |
| `/en/products/high-grade-acrylic-table`                                           | Custom Acrylic Table                                                | Custom Acrylic Table | Max Custom Acrylics                                                | Custom Acrylic Table in cast acrylic, high gloss, frosted or colored. Custom size and edge finish, with the top panel sized to the span.                        |
| `/en/products/acrylic-movable-coffee-table`                                       | Acrylic Movable Coffee Table                                        | Acrylic Movable Coffee Table | Max Custom Acrylics                                        | Acrylic Movable Coffee Table is made from cast acrylic. Available in clear, frosted or polished finish. Custom size, color and wheel type.                      |
| `/en/products/acrylic-bedside-table`                                              | Custom Acrylic Bedside Table                                        | Custom Acrylic Bedside Table | Max Custom Acrylics                                        | Custom Acrylic Bedside Table in cast acrylic, high gloss, frosted or colored. Custom size, color and storage design for the room.                               |
| `/en/products/acrylic-creative-display-window`                                    | Acrylic Creative Display Window                                     | Acrylic Creative Display Window | Max Custom Acrylics                                     | Acrylic Creative Display Window: Custom acrylic, 2mm - 25mm thick, glossy, matte or polished finish. Custom custom color, material and size.                    |
| `/en/products/acrylic-specimen-display-window`                                    | Acrylic Specimen Display Window                                     | Acrylic Specimen Display Window | Max Custom Acrylics                                     | Acrylic Specimen Display Window is made from custom acrylic, 2mm - 25mm thick. Available in glossy, matte or polished finish.                                   |
| `/en/products/acrylic-clothing-display-window`                                    | Acrylic Clothing Display Window                                     | Acrylic Clothing Display Window | Max Custom Acrylics                                     | Acrylic Clothing Display Window. Made from clear acrylic / Transparent PMMA, 2mm - 25mm thick, diamond polished, flame polished or frosted finish.              |
| `/en/products/acrylic-jersey-display-rack`                                        | Acrylic Jersey Display Rack                                         | Acrylic Jersey Display Rack | Max Custom Acrylics                                         | Acrylic Jersey Display Rack in cast acrylic, clear, frosted or glossy finish. Hanging bar and hook spacing set for your garment sizes.                          |
| `/en/products/dustproof-acrylic-display-case`                                     | Dustproof Acrylic Display Case                                      | Dustproof Acrylic Display Case | Max Custom Acrylics                                      | Dustproof Acrylic Display Case. Made from high Transparency Cast acrylic Sheet in 3mm-20mm thick. Finished in flame polished or dustproof sealed design finish. |
| `/en/products/acrylic-basketball-display-case`                                    | Acrylic Basketball Display Case                                     | Acrylic Basketball Display Case | Max Custom Acrylics                                     | Acrylic Basketball Display Case in 8mm or 10mm cast acrylic, crystal clear. Hinged or lift-off door and a base built for the ball.                              |
| `/en/products/acrylic-baseball-display-case`                                      | Acrylic Baseball Display Box                                        | Acrylic Baseball Display Box | Max Custom Acrylics                                        | Acrylic Baseball Display Box is made from cast acrylic, 5mm or 8mm thick. Available in crystal clear or diamond polished finish.                                |
| `/en/products/acrylic-cake-display-stand`                                         | Acrylic Cake Display Stand                                          | Acrylic Cake Display Stand | Max Custom Acrylics                                          | Acrylic Cake Display Stand in 5-20mm cast acrylic, crystal clear or polished. Base margin and riser sized for the cake you plate.                               |
| `/en/products/acrylic-trophy-display-case`                                        | Acrylic Trophy Display Case                                         | Acrylic Trophy Display Case | Max Custom Acrylics                                         | Acrylic Trophy Display Case in 5-30mm cast acrylic, crystal clear. Shelf spacing, lighting and a front panel for the trophies.                                  |
| `/en/products/acrylic-pet-enclosure-box`                                          | Acrylic Pet Enclosure Box                                           | Acrylic Pet Enclosure Box | Max Custom Acrylics                                           | Acrylic Pet Enclosure Box in 5-35mm cast acrylic, crystal clear or polished. Ventilation, access and a base tray sized for the animal.                          |
| `/en/products/acrylic-medicine-storage-box`                                       | Acrylic Medicine Storage Box                                        | Acrylic Medicine Storage Box | Max Custom Acrylics                                        | Acrylic Medicine Storage Box in 4mm or 5mm cast acrylic, clear or frosted. Compartments, closures and labeling for a pharmacy or clinic.                        |
| `/en/products/acrylic-candy-box`                                                  | Acrylic Candy Box                                                   | Acrylic Candy Box | Max Custom Acrylics                                                   | Acrylic Candy Box in 3mm to 8mm cast acrylic, clear, frosted or polished. Interior, closure and fill clearance sized for the candy.                             |
| `/en/products/acrylic-ballot-box`                                                 | Acrylic Ballot Box                                                  | Acrylic Ballot Box | Max Custom Acrylics                                                  | Acrylic Ballot Box in 3mm to 8mm cast acrylic, clear, frosted or polished. Slot, seal and ticket size matched to the draw you are running.                      |
| `/en/products/acrylic-jewelry-box`                                                | Acrylic Jewelry Box                                                 | Acrylic Jewelry Box | Max Custom Acrylics                                                 | Acrylic Jewelry Box in cast acrylic, clear, frosted or glossy finish. Interior layout, closure and size for rings, chains and small pieces.                     |
| `/en/products/acrylic-makeup-organizer`                                           | Acrylic Makeup Organizer                                            | Acrylic Makeup Organizer | Max Custom Acrylics                                            | Acrylic Makeup Organizer in 3mm to 8mm cast acrylic, clear, frosted or polished. Compartments and dividers laid out for your range.                             |
| `/en/products/acrylic-shoe-box`                                                   | Acrylic Shoe Box                                                    | Acrylic Shoe Box | Max Custom Acrylics                                                    | Acrylic Shoe Box. Cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ from 1 piece. Send us a drawing for a quote.                  |
| `/en/products/acrylic-guide-sign`                                                 | Acrylic Guide Sign                                                  | Acrylic Guide Sign | Max Custom Acrylics                                                  | Acrylic Guide Sign cut from clear or colored acrylic, printed with arrows and room numbers for museums, offices and public wayfinding.                          |
| `/en/products/acrylic-light-box`                                                  | Acrylic Light Box                                                   | Acrylic Light Box | Max Custom Acrylics                                                   | Acrylic Light Box in 1mm to 25mm cast acrylic, clear or frosted. Edge-lit or face-lit build with the driver and power supply specified.                         |
| `/en/products/protective-cover`                                                   | Protective Cover                                                    | Protective Cover | Max Custom Acrylics                                                    | Protective Cover in hot-bent acrylic, 1mm to 25mm thick. Custom size and color, formed around the machine or equipment it shields.                              |
| `/en/products/safety-screen`                                                      | Custom Acrylic Safety Screen                                        | Custom Acrylic Safety Screen | Max Custom Acrylics                                        | Custom Acrylic Safety Screen in hot-bent acrylic, 1mm - 25mm thick, cut to your size and color for workshop and counter screening.                              |
| `/en/products/acrylic-barrier`                                                    | Custom Acrylic Barrier                                              | Custom Acrylic Barrier | Max Custom Acrylics                                              | Custom Acrylic Barrier in cast and extruded acrylic, 1mm - 25mm thick, sized and colored for counter, reception and workplace screening.                        |
| `/en/products/protective-shield`                                                  | Antistatic Acrylic Protective Cover                                 | Antistatic Acrylic Protective Cover | Max Custom Acrylics                                 | Antistatic Acrylic Protective Cover in dissipative acrylic, 1mm to 25mm thick. Custom size, printing and logo for electronics areas.                            |
| `/en/products/machine-guard`                                                      | Custom Acrylic Machine Guard                                        | Custom Acrylic Machine Guard | Max Custom Acrylics                                        | Custom Acrylic Machine Guard in cast acrylic, 1mm - 10mm thick, diamond or flame polished, cut to your guard size with logo branding.                           |
| `/en/products/sneeze-guard`                                                       | Custom Acrylic Sneeze Guard                                         | Custom Acrylic Sneeze Guard | Max Custom Acrylics                                         | Custom Acrylic Sneeze Guard in 1mm to 25mm cast acrylic, clear or polished. Counter-mounted screen with custom size, color and printed logo.                    |
| `/en/products/wall-shelf`                                                         | Acrylic Wall Shelf                                                  | Acrylic Wall Shelf | Max Custom Acrylics                                                  | Acrylic Wall Shelf in cast acrylic, 2-15 mm thick, in clear, frosted, tinted or polished, cut to your wall dimensions with logo branding.                       |
| `/en/products/display-shelf-2`                                                    | Acrylic Display Shelf Panel                                         | Acrylic Display Shelf Panel | Max Custom Acrylics                                         | Acrylic Display Shelf Panel in UV-stabilized cast acrylic, 2-15 mm thick, in clear, frosted, tinted or polished, cut to your shelf size.                        |
| `/en/products/directional-sign`                                                   | Custom Acrylic Directional Sign                                     | Custom Acrylic Directional Sign | Max Custom Acrylics                                     | Custom Acrylic Directional Sign in cast and extruded acrylic, 1mm - 10mm thick, printed with arrows, room numbers and your logo.                                |
| `/en/products/table-sign`                                                         | Custom Acrylic Table Sign                                           | Custom Acrylic Table Sign | Max Custom Acrylics                                           | Custom Acrylic Table Sign in cast and extruded acrylic, 1mm to 25mm thick. Printed with table numbers, menus and your logo, with a stable base.                 |
| `/en/products/menu-holder`                                                        | Custom Acrylic Menu Holder                                          | Custom Acrylic Menu Holder | Max Custom Acrylics                                          | Custom Acrylic Menu Holder in cast and extruded acrylic, 1mm - 25mm thick, with your printed menu artwork, logo and custom color.                               |
| `/en/products/name-plate`                                                         | Acrylic Name Plate                                                  | Acrylic Name Plate | Max Custom Acrylics                                                  | Acrylic Name Plate in cast and extruded acrylic, 1mm - 25mm thick, printed with names, titles and your logo for desks, doors and offices.                       |
| `/en/products/wall-sign`                                                          | Custom Acrylic Wall Sign                                            | Custom Acrylic Wall Sign | Max Custom Acrylics                                            | Custom Acrylic Wall Sign in colored acrylic, 1mm - 25mm thick, printed with your logo and wayfinding artwork, sized and colored to your brand.                  |
| `/en/products/logo-sign`                                                          | Custom Acrylic Logo Sign                                            | Custom Acrylic Logo Sign | Max Custom Acrylics                                            | Custom Acrylic Logo Sign cut from cast and extruded acrylic, 1mm - 25mm thick, diamond or flame polished edges, printed with your logo and brand colors.        |
| `/en/products/packaging-box`                                                      | Custom Acrylic Packaging Box                                        | Custom Acrylic Packaging Box | Max Custom Acrylics                                        | Custom Acrylic Packaging Box in colored or transparent acrylic, 1mm - 25mm thick, diamond or flame polished, printed with your branding.                        |
| `/en/products/storage-box`                                                        | Acrylic Cosmetic Display Box                                        | Acrylic Cosmetic Display Box | Max Custom Acrylics                                        | Acrylic Cosmetic Display Box. Cast & Extruded acrylic, 1mm - 25mm thick, diamond polished or flame polished finish. Custom size, color and logo.                |
| `/en/products/donation-box`                                                       | Custom Acrylic Donation Box                                         | Custom Acrylic Donation Box | Max Custom Acrylics                                         | Custom Acrylic Donation Box in colored or transparent acrylic, 5mm - 35mm thick, printed with your logo and sized for fundraising counters.                     |
| `/en/products/display-box`                                                        | Acrylic Display Case                                                | Acrylic Display Case | Max Custom Acrylics                                                | Acrylic Display Case cut from cast acrylic, 10mm - 45mm thick, with diamond or flame polished edges, sized and finished to your product.                        |
| `/en/products/display-riser`                                                      | Acrylic Display Riser                                               | Acrylic Display Riser | Max Custom Acrylics                                               | Acrylic Display Riser in colored or transparent acrylic, 5mm - 45mm thick, cut to your size and color to raise products on counters and shelves.                |
| `/en/products/counter-display`                                                    | Custom Acrylic Counter Display                                      | Custom Acrylic Counter Display | Max Custom Acrylics                                      | Custom Acrylic Counter Display in extruded acrylic, 1mm - 25mm thick, produced to your model and size for retail counters, with printed graphics.               |
| `/en/products/display-shelf`                                                      | Acrylic Display Shelf                                               | Acrylic Display Shelf | Max Custom Acrylics                                               | Acrylic Display Shelf in colored or transparent acrylic, cut to your shelf size and color for retail shelving and product display.                              |
| `/en/products/brochure-holder`                                                    | Acrylic Brochure Holder                                             | Acrylic Brochure Holder | Max Custom Acrylics                                             | Acrylic Brochure Holder in colored acrylic, 1mm - 35mm thick, diamond or flame polished, printed with your logo and sized for counter or wall mounting.         |
| `/en/products/pop-display`                                                        | Custom Acrylic POP Display                                          | Custom Acrylic POP Display | Max Custom Acrylics                                          | Custom Acrylic POP Display made from cast acrylic with diamond polished edges, produced from your drawing with custom sizes and branding.                       |
| `/en/products/display-stand`                                                      | Acrylic Display Stand                                               | Acrylic Display Stand | Max Custom Acrylics                                               | Acrylic Display Stand. Colored acrylic, 1mm - 35mm thick, diamond polished, flame polished or baking paint finish. Custom size, color and logo.                 |
| `/en/products/oem-acrylic-product`                                                | Custom Acrylic OEM Products                                         | Custom Acrylic OEM Products | Max Custom Acrylics                                         | Custom Acrylic OEM Products in cast and extruded acrylic, 1mm - 25mm thick, produced to your brand specs with printed logos and custom colors.                  |
| `/en/products/custom-acrylic-cover`                                               | Custom Curved Acrylic                                               | Custom Curved Acrylic | Max Custom Acrylics                                               | Custom Curved Acrylic in cast and extruded acrylic, 5mm to 25mm thick. Thermoformed curve with custom size, color and a bracket or base.                        |
| `/en/products/custom-acrylic-tray`                                                | Custom Acrylic Tray                                                 | Custom Acrylic Tray | Max Custom Acrylics                                                 | Custom Acrylic Tray in colored acrylic, 5mm - 15mm thick, diamond or flame polished, cut to your size and color for counters and displays.                      |
| `/en/products/custom-acrylic-sign`                                                | Custom Acrylic Sign                                                 | Custom Acrylic Sign | Max Custom Acrylics                                                 | Custom Acrylic Sign in diffused and colored frosted acrylic, 5mm - 45mm thick, printed with your artwork, logo and custom size.                                 |
| `/en/products/custom-acrylic-box`                                                 | Custom Acrylic Box                                                  | Custom Acrylic Box | Max Custom Acrylics                                                  | Custom Acrylic Box in colored and hot-bent acrylic, 1mm - 25mm thick, with printed logos and custom colors for retail packaging and gifts.                      |
| `/en/products/custom-acrylic-display`                                             | Custom Acrylic Display                                              | Custom Acrylic Display | Max Custom Acrylics                                              | Custom Acrylic Display is made from diffused acrylic Sheet\&Colored Frosted acrylic, 1mm - 35mm thick. Available in diamond polished or flame polished finish.  |


### 5.4 博客文章（18 篇，数据库实时生成）

| URL                                                                                              | H1 / Title 基名                                                                                   | Title                                                                                                                 | Meta Description (= excerpt)                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china`                            | How to Find the Right Custom Acrylic Manufacturer in China                                      | How to Find the Right Custom Acrylic Manufacturer in China | Max Custom Acrylics                                      | Looking for a reliable custom acrylic manufacturer in China? Learn how to compare factories, choose manufacturing processes, and find the right production partner.                                                                               |
| `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype`   | Developing a Custom Acrylic Map Display: From Design Drawings to the First Prototype            | Developing a Custom Acrylic Map Display: From Design Drawings to the First Prototype | Max Custom Acrylics            | See how we approached a custom black acrylic map display with raised gold details, precision-drilled holes, removable marker pins, and prototype development.                                                                                     |
| `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide`                     | Acrylic Signs: Types, Benefits, Applications, and Customization Guide                           | Acrylic Signs: Types, Benefits, Applications, and Customization Guide | Max Custom Acrylics                           | Discover custom acrylic signs, including logo, wall, door, and wayfinding signs. Learn about types, customization options, applications, and mounting methods.                                                                                    |
| `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes`                               | Everything You Need to Know About Acrylic Display Boxes                                         | Everything You Need to Know About Acrylic Display Boxes | Max Custom Acrylics                                         | Learn everything about acrylic display boxes, including materials, 45-degree miter cutting, bonding methods, customization options, applications, and quality control.                                                                            |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist`   | How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent’s Checklist            | How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent’s Checklist | Max Custom Acrylics            | Sourcing acrylic displays from China? Learn why cheap quotes lead to cracking and how a sourcing expert ensures quality. Get a factory-direct price with trader-level QC. WhatsApp us.                                                            |
| `/en/blog/how-to-choose-acrylic-thickness-for-your-project`                                      | How to Choose Acrylic Thickness for Your Project                                                | How to Choose Acrylic Thickness for Your Project | Max Custom Acrylics                                                | Not sure which acrylic thickness to choose? Learn how to select the right acrylic sheet thickness based on application, strength, size, and budget.                                                                                               |
| `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends`             | Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free Bends                     | Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free Bends | Max Custom Acrylics                     | Learn how to control temperature during acrylic hot bending. Discover recommended heating temperatures, common defects, and practical tips for achieving clean, accurate bends.                                                                   |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose`    | Cast Acrylic vs Extruded Acrylic: What's the Difference and Which Should You Choose?            | Cast Acrylic vs Extruded Acrylic: What's the Difference and Which Should You Choose? | Max Custom Acrylics            | Compare cast acrylic vs extruded acrylic in terms of clarity, strength, machining, cost, and applications. Learn which acrylic sheet is best for your custom project.                                                                             |
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` | UV Printing vs. Laser Engraving on Acrylic: Which Is the Better Choice for Your Project?        | UV Printing vs. Laser Engraving on Acrylic: Which Is the Better Choice for Your Project? | Max Custom Acrylics        | Compare UV printing and laser engraving on acrylic. Learn the differences in appearance, durability, cost, applications, and how to choose the best process for your custom acrylic products.                                                     |
| `/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications`     | The Complete Guide to Acrylic Polishing Process: Methods, Benefits, and Applications            | The Complete Guide to Acrylic Polishing Process: Methods, Benefits, and Applications | Max Custom Acrylics            | Acrylic polishing methods compared: wet sanding, flame, diamond-edge, buffing and chemical polishing, with cost, clarity and best-use guidance.                                                                                                   |
| `/en/blog/a-complete-guide-to-acrylic-cutting-methods`                                           | A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project        | A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project | Max Custom Acrylics        | Learn about the most common acrylic cutting methods, including laser cutting, CNC routing, diamond cutting, saw cutting, and more. Discover the advantages, disadvantages, applications, and how to choose the right acrylic fabrication process. |
| `/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications`                  | Anti-Static Acrylic Board for Electronics and Cleanroom Applications                            | Anti-Static Acrylic Board for Electronics and Cleanroom Applications | Max Custom Acrylics                            | Learn what anti-static acrylic board is, its key features, benefits, applications, and how to choose the right material for electronics, cleanrooms, and custom acrylic products.                                                                 |
| `/en/blog/acrylic-vs-polycarbonate-for-custom-displays`                                          | Acrylic vs Polycarbonate: Which Material Is Better for Custom Displays and Commercial Products? | Acrylic vs Polycarbonate: Which Material Is Better for Custom Displays and Commercial Products? | Max Custom Acrylics | Compare acrylic vs polycarbonate in terms of clarity, strength, scratch resistance, cost, fabrication, and commercial applications. Learn which material is best for custom display stands, acrylic boxes, retail fixtures, and OEM products.     |
| `/en/blog/acrylic-vs-glass-for-custom-displays`                                                  | Acrylic vs Glass: Which Material Is Better for Custom Display Products?                         | Acrylic vs Glass: Which Material Is Better for Custom Display Products? | Max Custom Acrylics                         | Acrylic vs glass for custom displays: acrylic transmits up to 92% of light, weighs half as much, and is far safer and easier to fabricate than glass.                                                                                             |
| `/en/blog/uv-resistant-acrylic-board-buying-guide`                                               | UV Resistant Acrylic Board: Features, Benefits, Applications, and Buying Guide                  | UV Resistant Acrylic Board: Features, Benefits, Applications, and Buying Guide | Max Custom Acrylics                  | Learn what UV resistant acrylic board is, its key features, benefits, applications, and how to choose the right sheet for indoor and outdoor display projects.                                                                                    |
| `/en/blog/uv-resistant-vs-standard-acrylic-difference`                                           | The Difference Between UV-Resistant Acrylic and Standard Acrylic: Which One Should You Choose?  | The Difference Between UV-Resistant Acrylic and Standard Acrylic: Which One Should You Choose? | Max Custom Acrylics  | UV-resistant vs standard acrylic: how yellowing, transparency loss and impact strength differ, and which grade to specify for outdoor displays.                                                                                                   |
| `/en/blog/acrylic-vs-pvc-sheet-differences`                                                      | Acrylic vs PVC Sheet: Key Differences, Advantages, and Best Applications                        | Acrylic vs PVC Sheet: Key Differences, Advantages, and Best Applications | Max Custom Acrylics                        | Acrylic vs PVC: Compare transparency, durability, cost, and applications to find the best material for custom displays, retail stands, and signage projects.                                                                                      |
| `/en/blog/acrylic-vs-petg-differences`                                                           | Acrylic vs PETG: Differences, Applications, and How to Choose                                   | Acrylic vs PETG: Differences, Applications, and How to Choose | Max Custom Acrylics                                   | Compare acrylic vs PETG for custom display products. Learn the differences in transparency, durability, processing, cost, and applications to choose the right material for displays, boxes, and retail solutions.                                |

### 5.5 指南页（4 个，settings.guides_data 实时生成）

| URL                                  | H1 / Title 基名      | Title                                    | Meta Description                                                                                         |
| ------------------------------------ | ------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `/en/blog/guides/buying-guides`      | Buying Guides      | Buying Guides | Max Custom Acrylics      | What to look for when sourcing custom acrylic products — from material selection to supplier evaluation. |
| `/en/blog/guides/material-guides`    | Material Guides    | Material Guides | Max Custom Acrylics    | Understand acrylic grades, properties, and how to select the right material for your application.        |
| `/en/blog/guides/design-ideas`       | Design Ideas       | Design Ideas | Max Custom Acrylics       | Inspiration and practical concepts for custom acrylic products across industries and applications.       |
| `/en/blog/guides/manufacturing-tips` | Manufacturing Tips | Manufacturing Tips | Max Custom Acrylics | Practical advice for better fabrication, finishing, and quality results in custom acrylic production.    |

### 5.6 服务详情页（6 个静态页）

| URL                                | H1                                      | Title                                                         | Meta Description                                                                                                                                       |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/en/services/laser-cutting`       | Custom Acrylic Laser Cutting Services   | Custom Acrylic Laser Cutting Services | Max Custom Acrylics   | Precision CO₂ laser cutting for acrylic displays, signage, retail fixtures and industrial components. ±0.1mm tolerance, worldwide delivery.            |
| `/en/services/cnc-machining`       | CNC Machining for Acrylic Parts         | CNC Machining for Acrylic Parts | Max Custom Acrylics         | Multi-axis CNC machining for 3D acrylic parts — contouring, beveling, drilling, tapping. Engineering review, quality inspection, worldwide delivery.   |
| `/en/services/diamond-polishing`   | Diamond Edge Polishing for Acrylic      | Diamond Edge Polishing for Acrylic | Max Custom Acrylics      | Diamond edge polishing for acrylic — a glass-like transparent finish on cut edges, for displays, awards and retail products that sit close to the eye. |
| `/en/services/uv-printing`         | UV Digital Printing on Acrylic          | UV Digital Printing on Acrylic | Max Custom Acrylics          | UV flatbed printing on acrylic — CMYK plus white ink, up to 2.5m x 1.3m, instant curing. Full-colour graphics that withstand handling.                 |
| `/en/services/bonding-assembly`    | Acrylic Bonding and Assembly Services   | Acrylic Bonding and Assembly Services | Max Custom Acrylics   | Acrylic bonding and assembly — solvent bonding, mechanical fixing, hardware integration, inspection and export-ready packaging for finished parts.     |
| `/en/services/oem-project-support` | Acrylic Quality Control and OEM Support | Acrylic Quality Control and OEM Support | Max Custom Acrylics | Acrylic quality control and OEM project support — incoming material checks, in-process inspection and documented final QC reports.                     |

### 5.7 定制方案页（3 个静态页）

| URL                                | H1                         | Title                                                 | Meta Description                                                                                                                                 |
| ---------------------------------- | -------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/en/custom-solutions`             | Custom Solutions           | Custom Acrylic Solutions | Max Custom Acrylics        | OEM & ODM custom acrylic manufacturing — private label and custom fabrication, from prototype to production. Low MOQ, global shipping.           |
| `/en/custom-solutions/fabrication` | Custom Acrylic Fabrication | Custom Acrylic Fabrication | Max Custom Acrylics      | Full in-house acrylic fabrication — laser cutting, CNC machining, diamond polishing, UV printing, hot bending, bonding, assembly, and packaging. |
| `/en/custom-solutions/oem-odm`     | OEM & ODM Manufacturing    | OEM & ODM Acrylic Manufacturing | Max Custom Acrylics | Private label acrylic manufacturing — custom design, prototyping, low MOQ, mass production, quality control, and global shipping.                |

### 5.8 项目详情页（7 个，数据库实时生成）

| URL                                                                      | H1 (= 项目名)                                                | Title                                                                           | Meta Description（代码 `buildDescription()` 生成）                                                                                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | Robot-Shaped Acrylic Connector Sample Boards for Amphenol | Robot-Shaped Acrylic Connector Sample Boards for Amphenol | Max Custom Acrylics | Build ten robot-shaped acrylic sample boards that present the client's connector range to distributors and design engineers at exhibitions and…             |
| `/en/projects/exhibition-stand-acrylic-construction`                     | International Trade Show Exhibition Stand Construction    | International Trade Show Exhibition Stand Construction | Max Custom Acrylics    | A reusable modular trade show stand for 5 international exhibitions — aluminium frames, backlit acrylic panels, flat-packing wheeled cases, 3-hour setup.   |
| `/en/projects/cosmetics-brand-retail-displays`                           | Premium Cosmetics Brand Retail Display Program            | Premium Cosmetics Brand Retail Display Program | Max Custom Acrylics            | A modular acrylic display program for a cosmetics brand launching in 30 markets — LED channels, interchangeable graphic panels, magnetic reconfiguration.   |
| `/en/projects/corporate-office-acrylic-partitions`                       | Corporate HQ Acrylic Partition & Branding System          | Corporate HQ Acrylic Partition & Branding System | Max Custom Acrylics          | An acrylic interior system for a 5,000 sqm headquarters — frosted meeting partitions, etched branding, acoustic panels and reception light boxes.           |
| `/en/projects/museum-exhibition-acrylic-vitrines`                        | Museum-Grade Exhibition Vitrines for National Museum      | Museum-Grade Exhibition Vitrines for National Museum | Max Custom Acrylics      | 40 museum-grade acrylic vitrines with 92%+ light transmission and 99% UV blocking, sealed with conservation-grade silicone for dust-free artifact display.  |
| `/en/projects/retail-chain-display-system`                               | Nationwide Retail Chain Display System Rollout            | Nationwide Retail Chain Display System Rollout | Max Custom Acrylics            | A modular acrylic display system rolled out to 200+ retail locations across 5 countries — tool-free assembly, flat-pack shipping, 35% lower per-store cost. |
| `/en/projects/luxury-hotel-acrylic-feature-wall`                         | Luxury Hotel Lobby Acrylic Feature Wall Installation      | Luxury Hotel Lobby Acrylic Feature Wall Installation | Max Custom Acrylics      | A 12m x 4m backlit acrylic feature wall for a hotel lobby: 24 CNC-cut fire-rated panels with concealed tongue-and-groove joints, installed in 3 days.       |

### 5.9 Unknown / 受控页面

| 页面                   | H1      | Title                                                          | Meta Description | 原因                                                                     |
| -------------------- | ------- | -------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------- |
| `/en/admin/**`（18 页） | Unknown | Unknown                                                        | Unknown          | 后台登录保护，且 `noindex,nofollow`；不作为公开页面审计                                  |
| 404 页面               | 404     | Page Not Found（模板继承后为 `Page Not Found \| Max Custom Acrylics`） | Unknown（源码未声明）   | 错误页，不索引                                                                |
| 环境变量覆盖的域名            | —       | —                                                              | —                | Unknown：`.env.local` 无 `NEXT_PUBLIC_SITE_URL`；若部署环境设置了该变量，实际 URL 域名会不同 |

## 6. 页面父子层级关系

层级以**信息架构**为准（导航 + 面包屑 + sitemap 结构），不等同于文件系统目录。

- **L0**：`/en`（首页）
- **L1**：`/en/products`、`/en/services`、`/en/custom-solutions`、`/en/projects`、`/en/blog`、`/en/about`、`/en/contact`、`/en/quote`、`/en/capabilities`、`/en/materials`、`/en/manufacturing`
- **L2**：9 个产品分类 → 116 个产品；6 个服务子页；2 个定制子页；7 个项目；18 篇文章；4 个指南（位于 `/en/blog/guides` 下）
- **L3**：无更深层公开页面。

| 层级              | 面包屑代码                                                            | 结论                                                                                       |
| --------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 分类页             | `Home / Products / [Category]`                                   | 正确                                                                                       |
| 产品详情页           | `Home / Products / [Category] / [Product]`                       | 层级正确，但分类项 `href` 为 `/products/{slug}`，缺 `/en` 前缀（`products/[slug]/page.tsx:463`）→ 307 中转 |
| 服务详情页           | `Home / Services / [Service]`                                    | 正确                                                                                       |
| 定制子页            | `Home / Custom Solutions / [Child]`                              | 正确                                                                                       |
| 项目详情页           | `Home / Projects / [Project]`                                    | 正确                                                                                       |
| 案例详情页（旧）        | `Home / Case Studies / [Case]`；JSON-LD 用 `${SITE_URL}/cases/...` | 页面 301，影响有限；结构化数据 URL 非规范                                                                |
| About 页 JSON-LD | `${SITE_URL}/about`（无 `/en`）                                     | 与 canonical 不一致，建议列入后续修正                                                                 |

## 7. 孤立页面检查

判定方法：只把**其它公开页面中的可抓取 HTML 链接**计为入链；sitemap、301 重定向、后台页面不计入。

| 页面                                 | 入链情况                                              | 判定                |
| ---------------------------------- | ------------------------------------------------- | ----------------- |
| 首页 `/en`                           | Header Logo、所有面包屑、Footer                          | 正常                |
| 9 个分类页                             | 首页分类卡片 + `/en/products` 分类卡片                      | 正常                |
| 116 个产品页                           | 所属分类页产品网格 + 相关产品组件                                | 正常（100% 覆盖，无孤立产品） |
| 18 篇博客                             | `/en/blog` 列表 + 相关文章模块                            | 正常                |
| 4 个指南                              | `/en/blog` 指南卡片 + `/en/blog/guides` 列表 + 导航/页脚    | 正常                |
| 7 个项目                              | `/en/projects` 列表 + 首页精选                          | 正常                |
| 6 个服务页                             | 服务汇总页 + 面包屑 + 首页能力卡片 + 页脚                         | 正常                |
| `/en/services` 汇总                  | 6 个服务页面包屑 + 首页 ServiceOverview + contact 页        | 正常                |
| `/en/quote`                        | Footer「Quote Calculator」                          | 正常（低入链）           |
| `/en/manufacturing`                | `/en/capabilities`、`/en/materials` 正文链接 + sitemap | 正常（低入链）           |
| `/en/custom-solutions`             | **仅**两个子页面的面包屑回链；首页/页脚/导航/其它页面均无链接                | **弱孤立**（集群内闭环）    |
| `/en/custom-solutions/fabrication` | 仅 hub 页卡片                                         | 正常但依赖弱孤立 hub      |
| `/en/custom-solutions/oem-odm`     | hub 页卡片 + 1 篇博客正文修正链接                             | 正常                |
| `/en/cases`、`/en/cases/{slug}`     | 301 到 projects                                    | 不作为索引页面           |
| `/en/admin/**`                     | 后台导航                                              | 不公开               |

**结论**：未发现完全无入链的公开可索引页面；`/en/custom-solutions` 是唯一需要关注的弱孤立节点。

## 8. 分类页 / 产品详情页 / 博客之间的内部链接

| 方向          | 代码依据                                                          | 实测结果                                                                                                                                                           |
| ----------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 分类页 → 产品详情  | `products/[slug]/page.tsx` 按 `catMap[slug].oldCats` 过滤并渲染产品网格 | 9 个分类的 `oldCats` 覆盖数据库全部 9 种 product category；116 个产品全部至少有一个分类页入链                                                                                              |
| 产品详情 → 分类页  | 面包屑 + `ItemList` / `BreadcrumbList` schema                    | 有链接，但分类项缺 `/en` 前缀（第 463 行），产生 307 中转                                                                                                                          |
| 产品详情 → 相关产品 | `ProductRelated.tsx` 使用 `productPath()`                       | 有，站内产品互链                                                                                                                                                       |
| 博客 → 分类页    | `blog/[slug]/page.tsx` 正文链接经 `correctBlogLink()` 修正           | 正文共 **29** 条指向 **6** 个分类页（acrylic-boxes-2、acrylic-displays-2、acrylic-signs-2、acrylic-trays-shelves、custom-acrylic-products、protective-products-2），涉及 12/18 篇文章 |
| 博客 → 产品详情   | 同上 + `relatedProducts` 区块                                     | 正文共 **11** 条指向 **8** 个产品 slug，涉及 5/18 篇文章；另有相关产品模块                                                                                                             |
| 博客 → 定制方案   | `blog-link-corrections.json` 中 1 条修正                          | 1 篇（`uv-resistant-acrylic-board-buying-guide`）链接到 `/en/custom-solutions/oem-odm`                                                                               |
| 博客 → 指南     | 正文链接统计                                                        | **0 条**；指南仅靠 `/en/blog` 卡片、Header Resources 菜单与 Footer 进入                                                                                                      |
| 产品/分类 → 博客  | `components/products/**` 中检索 `blogPath` / `/en/blog`          | **0 条上下文内链**；只能通过 Header「Resources → All Articles」和 Footer「Knowledge Center」到达博客                                                                               |
| 服务/项目 → 产品  | 服务页 `getProducts()`；项目页 `related_products`                    | 存在，属于产品侧入链                                                                                                                                                     |

**结论**：分类 ↔ 产品双向链路完整；博客 → 产品/分类链路存在且数量可观；但**产品/分类 → 博客是单向缺口**，博客正文也没有向下链接到指南页。

## 9. Sitemap 审计

源码：`src/app/sitemap.ts`，`dynamic = "force-dynamic"`、`revalidate = 0`，products / case_studies / blog_posts / guides 使用 `strict: true` 读取（数据库失败时抛错，不把种子数据交给爬虫）。所有 URL 都带 `/en` 前缀。

| 分类      | 代码预期条数  | 线上 sitemap 实测 | 说明                                                                 |
| ------- | ------- | ------------- | ------------------------------------------------------------------ |
| 首页      | 1       | 1             | `/en`                                                              |
| 产品      | 126     | 126           | 1 hub + 9 分类 + 116 产品                                              |
| 项目      | 8       | 8             | 1 hub + 7 项目                                                       |
| 博客 + 指南 | 24      | 24            | 1 博客 hub + 18 文章 + 1 指南 hub + 4 指南                                 |
| 服务      | 7       | 7             | 1 hub + 6 详情                                                       |
| 定制方案    | 3       | 3             | hub + 2 子页                                                         |
| 其它一级页   | 6       | 6             | materials / about / contact / quote / capabilities / manufacturing |
| **合计**  | **175** | **175**       | 完全一致                                                               |

**被有意排除的页面（判定正确）**：

- 法律页 `/en/privacy`、`/en/terms`、`/en/refund`、`/en/shipping`：源码标注 `noindex, follow`，不进 sitemap；页脚有链接。
- `/en/admin/**`：`noindex,nofollow`，后台页面。
- `/en/cases`、`/en/cases/{slug}`：301 到 `/en/projects`，不是规范 URL。
- 404、`/api/**`、`/llms.txt`、`/opengraph-image`：非内容页面。

**未发现应索引但缺失的页面**。线上 sitemap 与代码生成规则一致，9 个分类页与 4 个指南页均已收录。

## 10. 建议修正项（仅建议，审计过程未改动代码）

1. `/en/custom-solutions` 增加来自首页/页脚或其它 L1 页面的内链入口，解除弱孤立状态。
2. `products/[slug]/page.tsx:463` 的分类面包屑 `href` 补上 `/en` 前缀，避免 307 中转。
3. 在产品分类页/详情页增加少量指向相关指南或博客的上下文链接，平衡目前博客 → 产品的单向结构。
4. 在博客正文或侧栏增加指向 `/en/blog/guides` 的链接，让 4 个指南页获得内容层入链。
5. 统一结构化数据 URL 前缀：`about/page.tsx:23` 与 `cases/[slug]/page.tsx:53-54` 使用了无 `/en` 的 URL。
6. 确认部署环境是否需要显式设置 `NEXT_PUBLIC_SITE_URL`；当前源码默认域名已通过线上验证，但环境变量覆盖情况无法从仓库确认（Unknown）。

## 11. Unknown 项目清单

- **部署环境变量**：仓库 `.env.local` 未包含 `NEXT_PUBLIC_SITE_URL`；线上验证使用源码默认域名。其它环境的实际域名无法从代码确认。
- **后台页面内容**：18 个 `/en/admin/**` 页面受登录保护，其 H1/Title/Description 未做内容级审计（统一标记 Unknown）；已确认全站后台 `noindex,nofollow`。
- **未来数据库状态**：动态页面数量随 Supabase 数据变化；本报告数据快照时间为 2026-12-10。
- **`/en/cases` 的 H1**：源码渲染 `Case Studies`，但该 URL 301 到 `/en/projects`，线上最终 H1 为 `Projects`；两者都已注明。

---

*报告生成：基于项目源码只读扫描 + Supabase 只读查询 + 线上页面只读验证；未对项目代码做任何修改。*
