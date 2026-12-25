# Internal Link Approved — Max Custom Acrylics

> **已批准执行的内链改动清单。** 只有列在此文件中的改动才允许直接修改代码。
> 任何不在此列表的内链改动，必须先获得用户明确确认。
> 最后更新：2026-11-28

---

## 使用规则

1. **改动前**：在本文件登记（编号、来源页、目标页、锚文本、理由、批准状态）
2. **执行时**：逐条实施，每条完成后在 `seo-change-log.md` 记录
3. **未登记 = 未批准**，即使技术上合理
4. 涉及**修改现有页面正文内容或内链**的，一律先问用户

---

## 已批准（Approved）

### A-001 ✅ 全站内链补 `/en` 前缀
- **范围**：全站 `src/app/[locale]/**/*.tsx`、`src/components/layout/*`、`src/data/navigation.ts`
- **理由**：`localePrefix: "always"` 导致每次点击多一次 307；且与 canonical 信号不一致
- **执行**：2026-11-28 完成
- **验证**：链接数 86 → 0 需跳转

### A-002 ✅ 修 `/manufacturing/{slug}` 死链
- **来源页**：`/en/manufacturing`、`/en/custom-solutions/fabrication`
- **目标页**：`/en/services/{slug}`（6 个真实存在的工艺页）
- **锚文本**：保持原样（服务名）
- **理由**：原链接指向不存在的路由，404
- **执行**：2026-11-28 完成

### A-003 ✅ 三组重复内容 301
- `/en/cases` → `/en/projects`；`/en/cases/:slug` → `/en/projects/:slug`
- `/en/products/1` → `/en/products/acrylic-shoe-box`
- ~~`/en/products/display-shelf-2` → `/en/products/display-shelf`~~ **已撤销（2026-11-29）**
- **理由**：两套 URL 同一内容，各自自指 canonical，权重分散
- **执行**：2026-11-28 完成（`src/lib/legacy-redirects.mjs`）
- **2026-11-29 撤销第三条**：实测生产库发现 `display-shelf` 与 `display-shelf-2` 是**两个不同产品**
  （前者 DB 名 "Illuminated Acrylic Display Stand"，后者 "UV-resistant Acrylic Protective Cover"，
  分类也不同）。Batch 3 改名后分别是 "Acrylic Display Shelf" 与 "Acrylic Display Shelf Panel"。
  这条 301 把两个产品页并成了一个，已从 `legacy-redirects.mjs` 删除。

### A-004 ✅ `acrylic-&-wood-trophy` slug 301 + 解码归一化
- **理由**：slug 含裸 `&`，路由参数拿到未解码值 → 精确匹配失败 → 404
- **执行**：2026-11-28 完成

### A-005 ✅ 面包屑加分类层
- **来源页**：`/en/products/{slug}`
- **目标页**：`/en/products/{对应分类}`
- **锚文本**：分类名（如 "Acrylic Boxes"）
- **理由**：分类页是重要内链落点
- **执行**：2026-11-28 完成

### A-006 ✅ 对象属性形式的 href 补 `/en` 前缀（Batch 1 漏项）
- **范围**：`src/**/*.tsx` 中 `href: "..."` 与 `href="..."` 两种写法
- **实测**：Batch 1 只处理了 JSX 属性形式，**对象属性形式（面包屑数组、admin 侧边栏、Footer）漏了 39 处**
- **涉及**：22 个文件（面包屑 18 个页面页 + `AdminSidebar.tsx` + `Footer.tsx` + 6 个动态路由页）
- **理由**：与 A-001 同因 —— `localePrefix: "always"`，裸路径每次点击多一次 307
- **验证**：全站 `href` 裸路径归零（只剩 `mailto:` 与 `#` 锚点）
- **执行**：2026-11-28 完成

### A-007 ✅ 博客正文 9 处内链更新（对应改名与坏链修复）
- **来源页**：5 篇 `/en/blog/{slug}`
- **目标页**：
  | 原链接 | 新链接 | 原因 |
  |---|---|---|
  | `/en/products/suggestion-box` | `/en/products/acrylic-suggestion-box` | 旧 slug 404 |
  | `en/products/custom-acrylic-products` | `/en/products/acrylic-displays-2` | 缺前导斜杠 → 相对路径 → 404 |
  | `https://www.maxcustomacrylics.comc/` | `/en/services/laser-cutting` | 域名多一个字母 → DNS 失败 |
  | `/en/blog/maximizing-roi-custom-acrylic-displays` | `/en/blog/acrylic-vs-glass-for-custom-displays` | 目标即将改名，否则变成 301 目标 |
  | `/en/blog/why-acrylic-is-the-future-of-retail-displays` | `/en/blog/acrylic-vs-petg-differences` | 同上 |
  | `/en/blog/choosing-the-right-acrylic-thickness` | `/en/blog/acrylic-vs-pvc-sheet-differences` | 同上 |
  | `/en/blog/he-complete-guide-to-custom-acrylic-products` | `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` | 同上 |
  | `/en/products/precision-instruments` ×2 | `/en/products` | 该 slug 已不存在，301 → /en/products |
- **理由**：`SEO-RULES` §3.1 第 5 条「链接目标不得已 301」；坏链修复见任务一
- **执行**：SQL 已交付（`SEO-Management/batch2-db-migration.sql` 阶段 1–2），**待用户在 Supabase 执行**

### A-008 ✅ 工艺页 / 服务枢纽页面包屑修正
- **来源页**：6 个 `/en/services/{slug}` + `/en/services`
- **改动**：`Home` 的 `href` 由 `"/"` 改为 `"/en"`；工艺页面包屑加 `Services` 层级
- **理由**：裸路径 307；加 Services 层后 BreadcrumbList 与页面层级一致
- **执行**：2026-11-28 完成

### A-009 ✅ 改名未落地时的新旧 slug 双解析（2026-11-29）
- **来源页**：全站产品页 / 博客页
- **改动**：新增 `src/lib/slug-renames.ts`（与 Batch 2 / Batch 3 的 SQL 保持同一张改名表）；
  `getProductBySlug` / `getBlogBySlug` 在按新 slug 查不到时回落到数据库里仍存在的旧 slug；
  `src/lib/urls.ts` 统一产出 `/en/products/{slug}` 与 `/en/blog/{slug}`；
  sitemap 与所有内链改用**改名后的** slug
- **理由**：Batch 2 的 301 已上线、但数据库迁移尚未执行 → 7 篇博客 + 2 个产品
  经由自己的 301 落到 404，sitemap 里也全是这些 404 URL
- **执行**：2026-11-29 完成

### A-013 ✅ 博客正文链接纠错 + 每篇补「相关文章 / 相关产品」模块（2026-11-29）

用户在本轮对话中授权「全部由你来决定」，本项据此执行。

- **来源页**：17 篇 `/en/blog/{slug}`
- **改动 A（链接纠错）**：新增 `src/lib/blog-links.ts` 的 `BLOG_LINK_CORRECTIONS` 表，
  在渲染时按（文章 slug + 锚文本）改正 href 与锚文本，共 **31 条**：

  | 类型 | 条数 | 例子 |
  |---|---|---|
  | 死链 | 5 | `/en/products/precision-instruments` → `/en/products/machine-guard` |
  | 锚文本↔目标错配 | 16 | 锚文本「jewelry stands」→ 落地页「Acrylic Jewelry Box」 |
  | 产品词指向分类页 | 5 | 锚文本「acrylic display stand」→ 落地页「Acrylic Displays」分类 |
  | 同目标重复链接 | 4 | 两处 FAQ 都指向 `/en/products/protective-products-2` |
  | 指向即将改名的旧 slug | 4 | `/en/blog/maximizing-roi-custom-acrylic-displays` → 新 slug |
  | 站内绝对 URL | 1 | `https://www.maxcustomacrylics.com/en` → `/en` |

- **改动 B（相关模块）**：每篇文章正文下方新增「Related reading and products」区块 ——
  3 篇同级博客 + 2-3 个产品页。相关博客按标题/摘要词元重合度 + 同分类加权排序；
  相关产品优先取正文自己链到的产品，不足 2 个时按 `RELATED_PRODUCT_FALLBACKS` 补齐。
- **理由**：SEO-RULES §2.5「每篇 ≥3 条链向同级博客 + ≥2 条链向产品」——
  审计发现 5 篇内链不足、6 篇重复指向同一 URL、12 条锚文本↔目标错配、5 条死链；
  §3.1「所有内部链接必须带 `/en` 前缀」「链接目标不得已 301」
- **为什么不直接改库**：正文在 Supabase，改库要跑 SQL（本会话禁止执行 SQL），
  所以做成渲染期纠错表 —— 线上立刻正确，且不依赖数据库迁移的先后顺序
- **风险**：低。渲染期覆盖，不动库内正文；纠错表按（规范化 slug + 规范化锚文本）匹配，
  第二批 SQL 只改 href 不改锚文本 → SQL 跑完后纠错表依然生效（且退化为无操作）
- **配套 SQL**：`SEO-Management/batch4-blog-links.sql` —— 同一张纠错表生成，
  把库里的正文也改对。与第二批迁移先后顺序无关，幂等。
  生成脚本 `scripts/batch4-generate-link-sql.py`，
  正则语义由 `scripts/batch4-test-link-sql.py` 逐条验证（32/32）
- **执行**：2026-11-29 完成

### A-014 ✅ `/en/about` 标题去重 + 面包屑 Home 项补 `/en`（2026-11-29）
- **来源页**：`/en/about`（标题）、全站 198 页（面包屑 Home 项）
- **改动 A**：`src/app/[locale]/about/page.tsx` 的 title 去掉自带的品牌名 ——
  原来是 `About Us — Max Custom Acrylics`，locale layout 又加了一次
  → `About Us — Max Custom Acrylics | Max Custom Acrylics`
- **改动 B**：`src/lib/schema.ts` 的 `generateBreadcrumbSchema()` 把根路径输出为
  `https://www.maxcustomacrylics.com/en`（首页 canonical）而不是裸域名
- **理由**：SEO-RULES §5.2「页面不自带品牌后缀」「canonical 必须带 /en」
- **执行**：2026-11-29 完成

### A-010 ✅ 剩余 8 处缺 `/en` 前缀的内链（Batch 1 漏项）
- **文件**：`BlogSidebar` / `BlogPreview` / `CapabilitiesSection` / `CaseHighlights` /
  `CategoryShowcase` / `ProductCard` / `ProductRelated` / `SettingsProvider`
- **改动**：`/blog` → `/en/blog`；`/blog/{slug}` → `/en/blog/{slug}`；
  `/services/{slug}` → `/en/services/{slug}`；`/cases/{slug}` → **`/en/projects/{slug}`**
  （`/en/cases/:slug` 本身 301 到 `/en/projects/:slug`，直指目标少一跳）；
  `/industries/{slug}` → `/en/industries/{slug}`；`/products/{slug}` → `/en/products/{slug}`；
  `heroBtnPrimaryUrl` / `heroBtnSecondaryUrl` → `/en/contact` / `/en/products`
- **理由**：裸路径每次点击多一次 307
- **执行**：2026-11-29 完成

### A-011 ✅ 博客页 BreadcrumbList 补 `/en` + 封面图走 next/image
- **来源页**：17 个 `/en/blog/{slug}`
- **改动**：BreadcrumbList 的 `Blog` 与文章 URL 由 `/blog/...` 改为 `/en/blog/...`；
  封面 `<img>` 改为 `next/image` + 显式 1200×675
- **理由**：schema 给搜索引擎的是错地址；裸 `<img>` 无 width/height 违反 CLS
- **执行**：2026-11-29 完成

### A-015 ✅ 下线 industries 栏目（整段删除 + 22 条 301）（2026-11-30）

用户在本轮对话中明确要求「导航栏不需要 industry 了，帮我删除干净」。

- **来源页**：全站导航（`src/data/navigation.ts` 主导航 + 页脚）、`/en/custom-solutions`、
  首页 `CategoryShowcase`（零引用组件）、`/en/industries`（hub）、
  `/en/custom-solutions/industries`（hub）
- **删除的路由**：`/en/industries`、`/en/industries/{20 个 slug}`、`/en/custom-solutions/industries`
- **删除的数据文件**：`src/data/industry-pages.ts`（20 条行业内容）
- **删除的组件**：`src/components/home/CategoryShowcase.tsx`（唯一内容就是行业卡片，且全站零引用）
- **改动清单**：
  | # | 改动 | 文件 |
  |---|---|---|
  | 1 | 主导航删掉 `industries` 一项（含 8 个子项） | `src/data/navigation.ts` |
  | 2 | 页脚 "Industries" 链接删掉 | `src/data/navigation.ts` |
  | 3 | `nav.industries` 翻译键删掉 | `src/messages/en.json` |
  | 4 | 删 industries hub 页 | `src/app/[locale]/industries/page.tsx` |
  | 5 | 删 industries 详情页 | `src/app/[locale]/industries/[industry]/page.tsx` |
  | 6 | 删 custom-solutions 下的 industries hub | `src/app/[locale]/custom-solutions/industries/page.tsx` |
  | 7 | 删行业内容数据 | `src/data/industry-pages.ts` |
  | 8 | 删零引用且只含行业卡的组件 | `src/components/home/CategoryShowcase.tsx` |
  | 9 | sitemap 去掉 industries 相关条目（hub 2 条 + 详情 20 条） | `src/app/sitemap.ts` |
  | 10 | custom-solutions 删掉 "Industries We Serve" 卡片 | `src/app/[locale]/custom-solutions/page.tsx` |
  | 11 | 加 22 条 301（hub 2 + 详情 20） | `src/lib/legacy-redirects.mjs` |
  | 12 | `public/llms.txt` 删掉 Industries 段 | `public/llms.txt` |
- **301 目标**（`getLegacyRedirects()` 自动展开成 `/x` 与 `/en/x` 两个变体）：
  | 源 | 目标 | 理由 |
  |---|---|---|
  | `/industries` | `/products` | 栏目下线后最接近的商业总览页 |
  | `/custom-solutions/industries` | `/custom-solutions` | 父级 hub |
  | `/industries/retail-display` | `/products/acrylic-displays-2` | 展架类 |
  | `/industries/cosmetics-display` | `/products/acrylic-displays-2` | 柜台陈列 |
  | `/industries/luxury-retail` | `/products/acrylic-displays-2` | 高端陈列 |
  | `/industries/jewelry-display` | `/products/acrylic-displays-2` | 首饰托/架 |
  | `/industries/food-display` | `/products/acrylic-trays-shelves` | 蛋糕架/托盘/罩 |
  | `/industries/restaurant-hospitality` | `/products/acrylic-signs-2` | 菜单夹/桌牌 |
  | `/industries/hotel-hospitality` | `/products/acrylic-signs-2` | 客房标牌 |
  | `/industries/medical-healthcare` | `/products/protective-products-2` | 防护屏/设备罩 |
  | `/industries/pharmaceutical` | `/products/protective-products-2` | 洁净室罩/收纳 |
  | `/industries/electronics-industry` | `/products/acrylic-displays-2` | 设备展架 |
  | `/industries/industrial-equipment` | `/products/protective-products-2` | 机械护罩/观察窗 |
  | `/industries/advertising-signage` | `/products/acrylic-signs-2` | 标牌 |
  | `/industries/exhibition-trade-show` | `/products/acrylic-displays-2` | 可折叠展架 |
  | `/industries/museum-art-gallery` | `/products/acrylic-displays-2` | 展柜/展台 |
  | `/industries/education-schools` | `/products/acrylic-signs-2` | 教室标牌/导视 |
  | `/industries/real-estate` | `/products/acrylic-signs-2` | 房源牌/窗贴 |
  | `/industries/automotive` | `/products/acrylic-displays-2` | 展厅展架 |
  | `/industries/packaging-branding` | `/products/acrylic-boxes-2` | 礼盒/包装盒 |
  | `/industries/office-corporate` | `/products/acrylic-accessories` | 桌面收纳/铭牌 |
  | `/industries/custom-gifts` | `/products/acrylic-trophies` | 奖杯/纪念品 |
- **理由**：
  1. 用户在 2026-11-30 明确要求删除导航栏 industries 并「删除干净」
  2. 根因：`industry-pages.ts` 的 `featuredProducts[].slug` 与 `products.ts` 的真实 slug 对不上 ——
     20 个行业页共 120 个产品链接，**118 个指向不存在的产品页**（98% 死链），
     用户点进去全是 404
  3. SEO-RULES §5.1「slug 改了必须配 301」—— 22 个 URL 已在 sitemap 与线上收录，
     直接删会变成硬 404，故全部 301 到最接近的存活分类页
- **风险**：低。删除的是内容已废弃且外链为死的栏目；301 保住已有收录与外链权重
- **执行**：2026-11-30

### A-016 ✅ 5 个工艺页死链配 301（2026-11-30）

- **来源页**：`/en/manufacturing`、`/en/custom-solutions/fabrication`
- **问题**：`src/data/services.ts` 宣传 10 个工艺，但只有 6 个真实路由 ——
  两个页面渲染出的 5 条工艺链接在**线上实测也是 404**（改动前既已存在，
  与 A-015 的 industries 下线无关）
- **改动**：`src/lib/legacy-redirects.mjs` 加 5 条 301，不动服务清单、不动页面正文
  | 死链 | 301 目标 |
  |---|---|
  | `/services/silk-screen-printing` | `/services/uv-printing` |
  | `/services/hot-bending` | `/services/bonding-assembly` |
  | `/services/bonding` | `/services/bonding-assembly` |
  | `/services/assembly` | `/services/bonding-assembly` |
  | `/services/packaging` | `/services/bonding-assembly` |
- **理由**：与既有的 `/services/thermoforming`、`/services/flame-polishing` 两条规则同一处理方式；
  用户本轮明确抱怨「点击都返回 404」，这类线上 404 属同一类问题
- **执行**：2026-11-30

### A-012 ✅ 案例页主图改用仓库内压缩副本 + 尺寸写入 case-details.json
- **来源页**：6 个 `/en/projects/{slug}`
- **改动**：6 张主图压到 ≤200 KB（最大 4.3 MB → 194 KB），存 `public/images/cases/`；
  压缩后的宽高写进 `src/data/case-details.json`，模板按真实宽高声明；
  项目列表页的两个裸 `<img>` 改为 `next/image`
- **理由**：SEO-RULES §5.6「主图 <200 KB」；原图宽高与模板声明的 1680×720 不符 → CLS
- **执行**：2026-11-29 完成

### A-017 ✅ 项目页后台编辑器：14 个可开关的段落 + 三组内链选择器（2026-12-01）

用户在本轮对话中明确要求：「后台 project 里面文章编辑需要有 Project Overview、Solution、
Results、Client Background、Design Constraints、Material and Process Selection、
Dimensions and Tolerances、Quality Control、Delivery、Client Outcomes、
Manufacturing Parameters、Products Used、Processes Applied、Related Projects，
每个部分可以选择要或者不要，Products Used、Processes Applied、Related Projects
参照前台需要添加内链」。

- **范围**：`/en/admin/cases`（列表）、`/en/admin/cases/[slug]`（编辑器）、
  `/api/admin/cases/[slug]`、渲染端 `src/app/[locale]/projects/[slug]/page.tsx`
- **改动 A（段落清单单一来源）**：新增 `src/lib/case-sections.ts` ——
  14 个段落的 id / 标题 / 类型 / 正文存放位置，与 6 个**可路由**工艺页
  （`LINKABLE_SERVICES`）集中在同一处。后台选择器与前台渲染都读它，避免两边漂移。
- **改动 B（每段可开关）**：段落显示状态存进文档的 `hidden_sections`；
  渲染端按 id 判断是否输出。**未编辑过的案例没有这个字段，14 段全部照旧渲染**
  （已用脚本核对 6 个案例：改动前后渲染的段落数都是 14/14）。
- **改动 C（三组内链）**：
  - Products Used → `/en/products/{slug}`（选择器只列真实存在的产品）
  - Processes Applied → `/en/services/{slug}`（只列 6 个可路由的工艺页；
    `flame-polishing` / `thermoforming` 是 301 目标，按 SEO-RULES §3.1 第 5 条
    不给链接，后台与接口都会拦掉）
  - Related Projects → `/en/projects/{slug}`（排除自身，避免自引用内链）
- **理由**：SEO-RULES §2.4「案例页内链 → 3-5 个相关产品 + 2-3 个工艺页 + 2-3 个相关案例」
  此前无法在后台维护（正文只存在于仓库文件 `src/data/case-details.json`，
  Vercel 文件系统只读，后台根本存不进去）。
- **对现有页面的影响**：**无**。改动只是把「能不能改」这件事打开，
  现有 6 个案例的正文与内链一个字节都没动。
- **配套 SQL**：`SEO-Management/case-documents-table.sql`（新建 `case_documents` 表）
  —— **待用户在 Supabase SQL Editor 执行**，不执行后台只能读不能存正文。
- **执行**：2026-12-01 代码完成，待部署

#### A-017 续作（2026-12-01，用户反馈后修正）

用户反馈：「我的意思是新增项目要有这些内容，另外我点到已有项目编辑一直转圈进不去」。

| 项 | 内容 |
|---|---|
| 改动 A | 编辑器抽成共用组件 `src/components/admin/CaseEditor.tsx`；**「新增项目」页现在直接带全部 14 段**（逐段开关 + 三组内链选择器 + 参数表 + 侧栏），不再是「先建行再跳编辑器」 |
| 改动 B | 修「编辑一直转圈」：`useEffect` 成功分支漏写 `setLoading(false)`（纯代码疏漏，与数据库无关） |
| 改动 C | 新建走 `POST /api/admin/cases`，行与文档一次写入（文档先写，失败则整体不落库） |
| 改动 D | 新增 `src/lib/case-document.ts`：新建与编辑共用同一份 `buildCaseDocument()`，避免两条路径写出不同结构 |
| 改动 E | 编辑器 GET 由 `getCaseStudies()` 改为 `getCaseBySlug()` —— 前者只合并仓库副本，改正文后读回来会是旧内容 |
| 渲染端 | **未改动**（`src/app/[locale]/projects/[slug]/page.tsx` 一个字节没动） |
| 内链规则 | 不变：三组链接仍只列真实存在的产品 / 6 个可路由工艺页 / 排除自身 |
| **对现有页面的影响** | **无** —— 现有 6 个案例的正文与内链不变；未编辑的案例仍以 `src/data/case-details.json` 为准 |

### A-018 ✅ 外链前置优化：`/en/manufacturing` 改造成真正的「公司能力页」+ 首次补外部权威引用（2026-12-01）

用户在本轮对话中明确要求：「那你按照你的想法先优化再挂外链」。
本条与 A-019 ~ A-024 同属 **外链前置优化批次**（为 9 个可挂位准备落地页），
批准依据：用户本轮明确授权「先优化」。

- **来源页**：`/en/manufacturing`
- **改动内容**：
  - 正文从 313 词扩写到 **1,300+ 词**，新增：工艺→能力→公差对照表、
    板材与厚度选型表、MOQ / 打样 / 量产交期表、质检流程（来料→在制→成品→出货）、
    交付区域表、**厂内自做 vs 外发的明确声明**
  - **首次在全站加入外部权威引用**（此前 176 个 URL 的编辑性出站外链 = 0）：
    ASTM D788-14、ASTM D638-22、ASTM D883-24、ISO 9001:2015、
    21 CFR Part 170（FDA 食品接触物）、21 CFR Part 172（FDA 着色剂）、
    Plexiglas 材料物性页 —— **7 个链接全部实测 HTTP 200**
  - 工艺卡片**只给 6 个真实可路由的工艺页加链接**；
    `flame-polishing` / `silk-screen-printing` / `hot-bending` / `bonding` /
    `assembly` / `packaging` 6 个 slug 在 `legacy-redirects.mjs` 里是 **301 目标**，
    按 SEO-RULES §3.1 第 5 条「链接目标不得已 301」**改为纯文本、不给链接**
    （现状：这 6 个 301 目标正被本页链接，是违规）
- **新增内链**（来源页 → 目标页 / 锚文本）：
  - → `/en/services/laser-cutting` / `acrylic laser cutting`
  - → `/en/services/cnc-machining` / `acrylic CNC machining`
  - → `/en/services/diamond-polishing` / `diamond edge polishing`
  - → `/en/services/uv-printing` / `UV printing on acrylic`
  - → `/en/services/bonding-assembly` / `acrylic bonding and assembly`
  - → `/en/services/oem-project-support` / `quality control for acrylic parts`
  - → `/en/materials` / `acrylic material compatibility`
  - → `/en/products/custom-acrylic-products` / `fully custom acrylic products`
  - → `/en/projects/retail-chain-display-system` / `retail display system rollout`
  - → `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` /
    `cast vs extruded acrylic`
- **理由**：leadmachinery.net 的 3 个「供应商名录位」需要一个「公司 + 能力」落地页，
  而我们的公司页是全站最薄的几页（`/en/capabilities` 57 词）。扩写同时解锁 3 个链接位，
  且**不需要先联系任何编辑**。
- **风险**：低。新增内容全部来自仓库内既有事实（`src/data/services.ts`、`src/lib/supply-policy.ts`），
  **未编造任何规格**；公差 / 厚度 / 交期 / MOQ 全部引用既有单一事实源。

### A-019 ✅ `/en/materials` 扩写为材料参考页 + 补外部引用（2026-12-01）

- **来源页**：`/en/materials`
- **改动内容**：正文从 239 词扩写到 **900+ 词**，新增：
  - 6 种材料的对照表（密度 / 透光率 / 冲击 / UV / 耐热 / 耐化学 / 食品接触 / 可用厚度）
  - **RIC 树脂识别码 #7 = PMMA** 的说明（与 21 CFR 170/172 联动）
  - 亚克力的**禁用边界**（酒精 / 清洁剂致雾、不可长期接触化学品、非食品级板不可食品接触）
  - 外部引用：ASTM D788-14、21 CFR Part 170、21 CFR Part 172、Plexiglas 材料物性页
- **新增内链**（同时落地 P-001）：
  - → `/en/services/laser-cutting` / `acrylic laser cutting`
  - → `/en/services/cnc-machining` / `acrylic CNC machining`
  - → `/en/services/diamond-polishing` / `diamond edge polishing`
  - → `/en/services/uv-printing` / `UV printing on acrylic`
  - → `/en/services/bonding-assembly` / `acrylic bonding and assembly`
  - → `/en/services/oem-project-support` / `quality control for acrylic parts`
  - → `/en/manufacturing` / `how we manufacture acrylic`
- **理由**：SEO-RULES §2.1 要求分类页有正文、§3.1 要求每页 ≥3 条出链；
  材料页原本是孤岛（只链 `/contact`）。P-001 早已登记为「待批准」，本次一并落地。

### A-020 ✅ 9 个产品分类页补正文（2026-12-01）

- **来源页**：`/en/products/{9 个分类 slug}`
- **改动内容**：`catMap` 每项增加 `body`（分类级正文，150–250 词），
  在「Product Collection」网格**之前**渲染为「What this collection covers /
  How we make it / Where it ships」三段式正文 + 相关工艺页内链。
- **新增内链**：每个分类页 → 2 个相关工艺页（按品类相关）+ 1 个 `/en/materials`
- **理由**：SEO-RULES §2.1「禁止只放产品网格无正文（薄内容页难收录）」；
  实测分类页仅 294–412 词，且 `acrylic-displays-2`（412 词）是 S9 链接位的落地页之一。

### A-021 ✅ `/en/capabilities` 补 6 个工艺页出链（落地 P-003）

- **来源页**：`/en/capabilities`
- **目标页**：6 个可路由工艺页
- **锚文本**：`laser cutting for acrylic parts` / `CNC machining for acrylic parts` /
  `diamond edge polishing` / `UV printing on acrylic` /
  `acrylic bonding and assembly` / `quality control for acrylic parts`
- **理由**：该页 57 词且 0 出链，是内容孤岛；页面标题却是「Our Capabilities」

### A-022 ✅ `/en/contact` 补出链（落地 P-010）

- **来源页**：`/en/contact`
- **目标页**：`/en/products`、`/en/materials`、`/en/services`、`/en/projects`、`/en/blog`
- **锚文本**：`custom acrylic products` / `acrylic material compatibility` /
  `acrylic fabrication services` / `custom acrylic projects` / `acrylic insights`
- **理由**：SEO-RULES §2.6「`/en/contact` 不能是单向 sink」

### A-023 ✅ 5 篇核心博客补外部权威引用（2026-12-01）

- **来源页**（生产库 `blogs` 表正文）：
  `a-complete-guide-to-acrylic-cutting-methods`、
  `cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose`、
  `uv-resistant-acrylic-board-buying-guide`、
  `how-to-choose-acrylic-thickness-for-your-project`、
  `the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications`
- **改动内容**：每篇文末追加 **「References」小节**，含 1–3 条已实测 200 的外部权威链接
  （ASTM D788-14 / ASTM D638-22 / ASTM D883-24 / 21 CFR 170 / 21 CFR 172 /
  Plexiglas 物性页 / ISO 9001:2015），并在正文相关段落把裸标准号改成可点击引用。
- **理由**：SEO-RULES §2.5 / §6.2 要求博客引用外部权威来源；
  这 5 篇正好是 S3（gdmrfoundation）、S4（west-af.net）、S9（globetv）
  外联时要引用的目标内容。

### A-024 ✅ `/en/manufacturing` 与 `/en/materials` 加结构化数据（2026-12-01）

- **来源页**：`/en/manufacturing`、`/en/materials`
- **改动内容**：补 `Service` schema（`generateServiceSchema`）+ `BreadcrumbList`
- **理由**：SEO-RULES §5.3「材料/能力/定制方案页 → BreadcrumbList」；
  `/en/manufacturing` 作为能力总览页应声明 Service

### A-025 ✅ `/en/materials` RIC 段补「再生料」说明（2026-12-01，A-019 补充）

- **来源页**：`/en/materials`
- **改动内容**：在 RIC #7 段落末尾补 4 句 —— 说明**三角回收标识只标识聚合物，不标识再生料含量**，
  再生亚克力是真实品类（我们也用），但再生料比例必须看供应商对该牌号/批次的书面声明，
  因为再生板与原生板的树脂标识完全相同
- **理由**：creatorsandmakers.com《Visual Merchandising Trends 2026》在"可持续陈列"一节
  列出 "Recycled acrylic (such as Recrylic) for transparent display elements" ——
  这是该文唯一的外部引用位（Deloitte / ONS 之外），
  而"如何分辨再生亚克力"正好是我们作为加工方能回答、而对方写不出的技术点。
  补上这段，该页才真正成为**可被引用的数据源**
- **不新增链接**：纯正文补充，不改内链结构
- **风险**：低（无链接变更）

---

### A-026 ✅ 逗号脏 slug 清理 + 配 301（2026-12-02，第四批 GEO）

- **来源页**：`/en/products/{分类页}`、`/en/projects/{案例页}`、sitemap、llms.txt
- **目标页**：
  - `/en/products/acrylic-ladder-display-stand,-multi-layer-display-stand`
    → `/en/products/acrylic-ladder-display-stand-multi-layer-display-stand`
  - `/en/products/transparent-acrylic-inclined-display-rack,-multi-layer-display-rack`
    → `/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack`
- **改动内容**：
  1. `src/lib/slug-renames.ts` 加 2 条 `PRODUCT_SLUG_RENAMES`（老 slug → 新 slug）
  2. `src/lib/legacy-redirects.mjs` 加 2 条 301（`getLegacyRedirects()` 自动展开带/不带 `/en` 两个变体）
  3. `src/lib/schema.ts` `generateProductSchema()` 的 `url` / `sku` / `mpn` 改走 `canonicalSlug()`
  4. 分类页 ItemList 改走 `canonicalSlug()` + `productPath()`
  5. `SEO-Management/batch4-comma-slugs.sql` —— **待用户在 Supabase SQL Editor 手动执行**
- **理由**：SEO-RULES §5.1 明确禁止 slug 出现非法字符；逗号在 path 里虽然合法，
  但邮件 / RSS / CSV 导出 / 聊天工具都会在不同环节把它吃掉或截断，
  AI 答案引擎引用这种 URL 时同样不可靠。商品名里的逗号保留不动，只洗 URL。
- **验证**（本地 dev，已起服务）：
  - 旧 URL → `301`，`Location` 指向新 slug ✅
  - 新 URL → `200`，`rel=canonical` 自指新 URL ✅
  - 分类页 ItemList 里已无逗号 URL ✅
- **风险**：低。SQL 未执行前，靠 `pendingSlug()` 兜底新旧 URL 都能出页面。

### A-027 ✅ 案例页「Products Used」链接改走 `productPath()`（2026-12-02）

- **来源页**：`/en/projects/{slug}`（7 个案例页）
- **改动内容**：`src/app/[locale]/projects/[slug]/page.tsx` 的产品链接由模板串
  `` `/en/products/${prod.slug}` `` 改为 `productPath(prod.slug)`
- **理由**：`productPath()` 会套用改名表 + 补 `/en` 前缀。改之前，案例页会链到
  数据库里还没迁移的老 slug（带逗号、带 `&`、数字），那些 URL 全部要再走一次 301。
  SEO-RULES §3.1 规则 1 与规则 5。
- **同步**：`src/lib/enquiry-notify.ts`（询盘通知邮件里的产品页链接）同样改走 `productPath()`
- **风险**：低（URL 形态变化，最终落点不变）

### A-028 ✅ 删掉指向 301 目标的服务卡片（落地 P-011，2026-12-02）

- **来源页**：`/en/services`、`/en/custom-solutions/fabrication`
- **改动内容**：
  1. `src/data/service-pages.ts` 新增 `SERVICE_PAGE_ROUTES`（6 个真实存在的工艺页）
     与 `liveServicePages`（由它过滤出来的 6 条）—— **单一事实源**
  2. `/en/services` 的卡片列表从 `servicePages`（8 条）换成 `liveServicePages`（6 条），
     `flame-polishing`、`thermoforming` 两张 301 卡片**删除**
  3. `/en/custom-solutions/fabrication` 的卡片列表从 `src/data/services.ts`（10 条 legacy）
     换成 `liveServicePages`（6 条）—— 原来 10 条里有 6 条是 301 目标
     （`flame-polishing` / `silk-screen-printing` / `hot-bending` / `bonding` / `assembly` / `packaging`），
     现在 6 条全部指向真实页面，其中 `bonding-assembly` 与 `oem-project-support`
     是原来漏掉、现在补上的
  4. `/en/services` 补 `ItemList`（6 条，全部是真实页面）
  5. `/en/manufacturing` 的本地 `ROUTABLE_SERVICE_SLUGS` 改为引用 `SERVICE_PAGE_ROUTES`
     （行为不变，只消除重复常量）
- **理由**：SEO-RULES §3.1 规则 5「链接目标不得已 301」。
- **验证**（production build，端口 3100）：
  - 23 个重点页面、94 条站内链接全量复查 → **0 条指向重定向** ✅
  - `/en/services` 与 `/en/custom-solutions/fabrication` 的工艺链接只剩 6 个真实页面 ✅
- **风险**：低。两页各少 2 / 4 张卡片，但少掉的全是跳转卡；两张页面承诺的「六大工艺」一个不少。

### A-029 ✅ 移动端 CTA 栏的 `/contact` 补 `/en` 前缀（2026-12-02）

- **来源页**：全站（`src/components/shared/MobileCTABar.tsx`，挂在 layout 上）
- **改动内容**：`href="/contact"` → `href="/en/contact"`
- **理由**：SEO-RULES §3.1 规则 1「所有内部链接必须带 `/en` 前缀」。
  `localePrefix: "always"` 下裸路径会被中间件 307 一次，
  而这个 CTA 栏是**移动端每个页面**都出现的常驻条 —— 等于每个移动端页面
  都先吃一次 307 才到询盘表单。
- **发现方式**：全量站内链接复查时唯一一条残留的重定向链接
- **验证**：94 条站内链接复查 → 0 条指向重定向 ✅
- **风险**：低（落点页面不变）

### A-030 ✅ 首页 FAQ 扩到 13 条 + FAQPage schema（2026-12-02）

- **来源页**：`/en`（首页）
- **改动内容**：
  1. 新增 `src/data/home-faq.ts` —— 13 条问答的单一来源
  2. 首页可见折叠列表从 4 条改成 13 条
  3. 首页补 `FAQPage` schema（13 条），与可见列表同源
  4. `src/components/home/FAQSection.tsx`（原本是死代码）改为引用同一份数据
- **理由**：用户本轮明确要求「12 条接到首页上」。
  原先 `FAQSection.tsx` 里那 12 条问答**没有任何页面引用**，
  首页真正的 FAQ 只有 4 条 —— 结构化数据与 AI 答案引擎能看到的问答都太薄。
  4 条后台可编辑项（`faq1Q/faq1A` … `faq4Q/faq4A`）继续生效，
  后台留空则回落到静态文案。
- **不新增内链**：FAQ 本身不含链接
- **风险**：低（首页可见内容增加，正文未删改）
- **验证**：可见 `<details>` 13 个 / FAQPage `"@type":"Question"` 13 条，一一对应 ✅

### A-031 ✅ 114 个产品页去模板化 + 19 个错位产品数据修正（2026-12-02）

- **用户批准**：本轮对话「先完成第 1 条 105 产品页去模板化」；
  数据修正经用户选择「我通过 admin API 应用」
- **来源页**：`/en/products/{slug}` 全部 114 个在售产品页
- **改动内容**：
  1. 新增 `src/lib/product-content.ts` + `src/data/product-content/*.json`（11 个分类文件），
     每个产品一份手写内容：`intro`（150–250 词）、`faqs`（5 条产品专属）、
     `customization`（4–6 条产品专属）、`limits`（2–4 条产品专属）、
     `applications`（3–5 条产品专属）
  2. 合并优先级：手写内容 > 库 `long_description` > 旧硬编码模板
  3. MOQ / 交期 / 打样这 3 条公司事实问答由 `SUPPLY_POLICY` 统一提供，不再手写
  4. `ProductFAQ` / `ProductSEOIntro` / `ProductCustomization` /
     `ProductApplications` 四个组件改为按 slug 取内容
  5. **线上数据**：102 行的 name / description / category 经 admin API 修正
     （解析 `batch3-products.sql` 的既有修正，不新造数据）；
     其中 19 个产品的整页内容原本属于别的产品
- **未动**（用户决定保留）：`Why Choose Max Custom Acrylics`（8 块）、
  `Our Manufacturing Process`（7 步）、`How to Order`、`Quality & Compliance`
- **内链影响**：无。新内容不含链接，产品页出链结构未变
- **度量**（`scripts/check-product-duplication.mjs`，本地 production build）：

  | 指标 | 改前 | 改后 |
  |---|---|---|
  | 两两相似度中位 | 0.702 | 0.442 |
  | 两两相似度最高 | 1.000 | 0.515 |
  | 样板率中位 | 82.9% | 61.1% |

  逐段归因显示剩余重复全部落在用户选择保留的三块公司级内容
  （Why Choose 100% / Manufacturing Process 100% / How to Order 99%）
  与 3 条公司事实问答（FAQ 35%）上。
- **仍待用户执行 SQL**（admin API 改不了 slug）：
  - `products.slug = '1'` → `'acrylic-shoe-box'`
  - `acrylic-&-wood-trophy` 的 `&` 脏 slug 改名 + 301 + sitemap 过滤
- **风险**：低。新内容全部有产品专属信息，无编造认证与性能数字；
  数据修正用的是 2026-11-28 就已人工复核过的既有修正。

### A-032 ✅ 69 条产品描述改写（去掉与站点口径冲突的交期）（2026-12-02）

- **用户批准**：「全部 66 条重写」，随后追加授权另外 3 条长度不合规的
- **来源页**：`/en/products/{slug}` 69 个产品页的 **meta description + H1 下方可见描述**
- **改动内容**：
  - 66 条去掉「Flexible MOQ, N-M-day lead time」从句，改成该产品真正特有的信息
    （抽屉类型 / 槽宽 / 挂衣间距 / 灯箱驱动方式 / 热弯成形 …）
  - 3 条长度不合规的（101–104 字符，低于 §5.2 的 110 字符下限，
    且同一个词组重复两次）重写为合规长度
  - 全部经站点 admin API 逐条 PUT，只写 `description` 一个字段
- **理由**：这批描述渲染在 H1 正下方，买家看得见。
  66 条里 60 条写的交期（15–20 天、7–15 天、25–30 天…）与页面 FAQ 引用的
  `SUPPLY_POLICY`（Samples 3–5 days · Production 10–18 business days）直接矛盾；
  另有 4 条写了「MOQ N pieces」，与「从 1 件起订」矛盾。
  改后交期只留在页面 FAQ 一处，全站描述里不再有第二个数字。
- **内链影响**：无
- **核对**：69 条全部按预期写入，其余 47 个产品一字未动，
  `name` / `category` / `long_description` / `specs` / `images` / `featured`
  全部未变；69 条互不重复，长度全部在 110–160，违禁词 0
- **脚本**：`scripts/apply-description-rewrite.sh`（经 admin API 写，
  写前存全量线上表用于逐行比对）

### A-033 ✅ 内链补强：孤岛清零 + 121 个产品页入链 ≥3（2026-12-08）

- **用户批准**：「先帮我做 1 2 4 5，3 留到最后做」——本条对应其中第 4 项
- **背景**：GSC「已发现 - 尚未编入索引」偏多的根因之一是内链图太弱。
  2026-12-08 复测：**2 个页面 0 入链**（`/en/capabilities`、`/en/quote`），
  121 个产品页里 **57 个入链 <3**（中位仅 3，SEO-RULES §3.1 规则 3/4 的下限）。
  根因：Related Products 只取同分类**前 4 个**，每个分类里排在后面的产品一个链接都收不到。

**改动 1 —— 页脚补 2 条链接（`src/data/navigation.ts`）**

| 来源 | 目标 | 锚文本 | 理由 |
|---|---|---|---|
| 页脚（每页） | `/en/capabilities` | `All Capabilities` | 原 0 入链；它是链向 6 个工艺页的中枢，对爬虫是死胡同 |
| 页脚（每页） | `/en/quote` | `Quote Calculator` | 原 0 入链；SEO-RULES §2.6 明写「/en/quote 不能是孤岛」 |

**改动 2 —— 首页新增「Featured custom acrylic products」区（`src/components/products/FeaturedProducts.tsx`）**

- 来源页：`/en`；目标页：12 个产品页（每个品类 1 个，手工挑选的 slug 清单）
- 理由：首页原先**一个产品页都不链**，产品目录只能从分类页进入，深度多一层。
- 锚文本：产品名本身（`display-stand` → `Display Stand` 等），符合 §3.2「用关键词」

**改动 3 —— 6 个工艺页 + 材料页新增产品区（`src/components/products/ProcessProducts.tsx`）**

| 来源页 | 目标页 |
|---|---|
| `/en/services/laser-cutting` | 6 个（`acrylic-sign` / `acrylic-wayfinding-signs` / `menu-holder` / `display-riser` / `acrylic-keychain` / `acrylic-ornaments`） |
| `/en/services/cnc-machining` | 6 个（`acrylic-jewelry-box` / `custom-acrylic-chair` / `acrylic-bookshelf` / `acrylic-storage-tray` / `custom-acrylic-trophy` / `acrylic-magazine-display-shelf`） |
| `/en/services/diamond-polishing` | 6 个（`high-grade-acrylic-table` / `acrylic-movable-coffee-table` / `acrylic-bedside-table` / `acrylic-service-tray` / `acrylic-cosmetic-tray` / `acrylic-display-tray`） |
| `/en/services/uv-printing` | 6 个（`brochure-holder` / `pop-display` / `acrylic-display-rack-for-electronic-products` / `acrylic-cosmetic-display-rack` / `acrylic-nail-display` / `acrylic-product-display-sign`） |
| `/en/services/bonding-assembly` | 6 个（`acrylic-magnetic-gift-box` / `acrylic-cake-display-stand` / `counter-display` / `acrylic-business-card-holder` / `acrylic-cigar-boxes` / `acrylic-watch-boxes`） |
| `/en/services/oem-project-support` | 6 个（`oem-acrylic-product` / `custom-acrylic-display` / `packaging-box` / `custom-acrylic-cover` / `acrylic-light-box` / `custom-acrylic-sign`） |
| `/en/materials` | 6 个（`custom-acrylic-cover` / `acrylic-light-box` / `acrylic-food-tray` / `acrylic-sign` / `acrylic-display-riser` / `acrylic-storage-tray`） |

- 理由：6 个工艺页原先只链联系表单，对内链图几乎没有贡献。
  工艺页链接产品既是买家真实需求（"这个工艺能做什么"），也能把权重喂给产品页。

**改动 4 —— Related Products 改为轮转窗口（`src/components/products/ProductRelated.tsx`）**

- 改法：同分类内不再固定取前 4 个，而是按当前产品在分类中的位置**轮转**取窗口
- 理由：固定前 4 个 = 只有每个分类的头 4 个产品被反复链接，尾巴上的一个都收不到链接。
  轮转后每个产品都被它的邻居链接到，整张目录可达。
- **风险**：低。「相关产品」的语义从「同分类的头部产品」变成「同分类的邻近产品」，仍合理

**核对（本地 production build，2026-12-08）**

| 指标 | 改动前 | 改动后 |
|---|---|---|
| 全站 0 入链页面 | 2（`/en/capabilities`、`/en/quote`） | **0** |
| 产品页入链中位 | 3 | **5** |
| 产品页入链 <3 的数量 | 57 / 121 | **0 / 121** |
| 产品页入链 ≥3 的数量 | 64 / 121 | **121 / 121** |
| 全站有链接页面数 | 179 | 179（入链中位 3 → 5） |

- **死链**：0（新增链接全部指向库中真实存在的 slug；`ProcessProducts` 对已删除的 slug 跳过而非渲染）
- **验证**：`tsc --noEmit` 0 error；`next build` 通过；本地 `next start` 逐页抓取 178 个 URL 复测

### A-034 ✅ 4 个法律页 noindex + 移出 sitemap（2026-12-08）

- **用户批准**：同上（第 2 项）
- **改动**：
  - `src/app/[locale]/{privacy,terms,refund,shipping}/page.tsx` 加
    `robots: { index: false, follow: true }`
  - `src/app/sitemap.ts` 移除这 4 条
- **理由**：4 个法律页各只有 103–185 词样板文字，且被页脚链在每一页上。
  留 `follow` 是为了它们身上的链接权重照常流动；移出 sitemap 是为了不占抓取预算。
- **风险**：低。法律页本来就搜不到，移出索引不影响业务
- **核对**：4 页 `noindex, follow` 已生效；sitemap 里法律页 URL **0** 条

### A-035 ✅ 锚文本改写：材料页「how we manufacture acrylic」→「how we manage acrylic production」（2026-12-20）

- **用户批准**：用户在本轮对话中明确说「我不是制造商，是协调方」，
  并同意按该定位统一全站文案（审计 `audits/technical-audit-2026-12-20/` 的第 1 项）
- **改动**：`src/app/[locale]/materials/page.tsx` 里指向 `/en/manufacturing` 的锚文本
  由 "how we manufacture acrylic" 改为 "how we manage acrylic production"。
  **链接目标不变**，只改锚文本。同页表格表头 "How we cut it" → "How it is cut"（非链接）。
- **理由**：公司是协调方，不是制造商；原锚文本与页面新口径矛盾。
- **风险**：低。目标页不变；锚文本仍是描述性短语（4 词）。
- **核对**：见 `seo-change-log.md` 2026-12-20 条目

## 待批准（Pending Approval）

> 以下为审计建议，**未获批准前不得实施**。

### P-001 materials 页 → 6 个工艺页
- **来源页**：`/en/materials`
- **目标页**：`/en/services/laser-cutting`、`cnc-machining`、`diamond-polishing`、`uv-printing`、`bonding-assembly`、`oem-project-support`
- **建议锚文本**：
  - "acrylic laser cutting" / "acrylic CNC machining" / "diamond edge polishing" / "UV printing on acrylic" / "acrylic bonding and assembly" / "quality control for acrylic parts"
- **理由**：材料页 698 词但只链 `/contact`，是内容孤岛；材料↔工艺是天然相关
- **风险**：低

### P-002 6 个工艺页 → materials 页
- **来源页**：各 `/en/services/{slug}`
- **目标页**：`/en/materials`
- **建议锚文本**："acrylic material compatibility"、"acrylic material selection guide"
- **理由**：反向补齐，形成双向内链
- **风险**：低

### P-003 capabilities 页 → 6 个工艺页
- **来源页**：`/en/capabilities`
- **目标页**：6 个工艺详情页
- **建议锚文本**：工艺名 + 修饰（"CNC machining for acrylic parts"）
- **理由**：该页是"能力总览"却只链 `/contact`，浪费枢纽价值
- **风险**：低

### P-004 about 页出链
- **来源页**：`/en/about`
- **目标页**：`/en/projects`（案例）、`/en/manufacturing`（制造能力）、`/en/blog`（洞察）、`/en/materials`
- **建议锚文本**："our custom acrylic projects"、"how we manufacture acrylic"、"acrylic industry insights"
- **理由**：786 词的品牌页 0 出链，无法把权重导向商业页
- **风险**：低

### P-005 projects ↔ blog 互链 + custom-solutions 子页互链
- **来源页**：`/en/projects`、`/en/blog`、4 个 `/en/custom-solutions/*`
- **目标页**：互链
- **建议锚文本**：用栏目名，不用泛化的 "click here"
- **理由**：hub 页之间互不相连，权重无法流动
- **风险**：低

### P-006 博客「相关阅读」+「相关产品」模块
- **来源页**：17 篇 `/en/blog/{slug}`
- **目标页**：3 篇同级博客 + 2 个相关产品
- **建议锚文本**：用文章主题词（"acrylic thickness guide"、"custom acrylic display stands"），**禁止** "read more" / "click here"
- **理由**：每篇仅 4-8 条内链且几乎不链同级博客，内容集群断裂
- **风险**：中（需为 17 篇各配 5 条链接）

### P-007 产品详情页加内链
- **来源页**：105 个 `/en/products/{slug}`
- **目标页**：所属分类页 1 + 对应工艺页 1-2
- **建议锚文本**：分类名 / 工艺名
- **理由**：产品页是转化核心，也是内链枢纽
- **风险**：中（需建立 category → service 的映射表）

### P-008 ~~修行业页 featuredProducts 死链~~ —— 已作废（2026-11-30）
- **作废原因**：整个 industries 栏目已下线（见 A-015），20 个行业页与 `industry-pages.ts`
  一并删除，118 个死链随之消失，无需再修。
- 行业意图现在由 9 个产品分类页承接，若将来要重建行业覆盖，
  建议直接按分类页内容规划（见 `.seo-context.md` 的
  "Industry-specific acrylic solutions" 簇）。

### P-009 合并两篇 thickness 主题文章
- **来源页**：`/en/blog/choosing-the-right-acrylic-thickness`
- **目标页**：`/en/blog/how-to-choose-acrylic-thickness-for-your-project`
- **理由**：主题重叠、关键词自相竞争
- **风险**：中（需 301 + 内容取舍确认）

### P-010 `/en/contact` 加出链
- **来源页**：`/en/contact`
- **目标页**：`/en/products`、`/en/materials`、`/en/services`、`/en/projects`、`/en/blog`
- **理由**：当前是单向 sink
- **风险**：低

---

### ~~P-011 清理指向 301 目标的内链~~ —— 已落地，转 A-028（2026-12-02）

- **来源页**：`/en/services`、`/en/custom-solutions/fabrication`
- **现状**（2026-12-02 复核）：
  - `/en/services` 的 9 张工艺卡片里，`flame-polishing`、`thermoforming`
    指向的是 **301 目标**（→ `/en/services/diamond-polishing`、`/en/services/bonding-assembly`）
  - `/en/custom-solutions/fabrication` 的 10 张卡片里，
    `flame-polishing`、`silk-screen-printing`、`hot-bending`、`bonding`、`assembly`、`packaging`
    **6 个都是 301 目标**
- **建议改法**（二选一，等批准）：
  1. **删卡片**：只保留 6 个真实存在的工艺页（laser-cutting / cnc-machining /
     diamond-polishing / uv-printing / bonding-assembly / oem-project-support）
  2. **改指向**：把每个 301 目标的卡片改成指向它的落点（工艺与落点一一对应，改完 URL 全部 200）
- **理由**：SEO-RULES §3.1 规则 5「链接目标不得已 301」。
  现在这些链接把权重和爬虫预算丢在跳转上，案例页和工艺页都拿不到。
- **风险**：中。属于改动现有页面可见链接 + 减少卡片数量，需要用户拍板。

## 已拒绝（Rejected）

| # | 提案 | 拒绝原因 |
|---|---|---|
| — | 暂无 | —

---

## 锚文本规范（所有内链通用）

| 规则 | 说明 |
|---|---|
| 用关键词 | `custom acrylic display stands`、`acrylic CNC machining` |
| 禁止泛化 | ❌ "read more" "click here" "learn more" "here" |
| 长度 | 2-8 个词 |
| 描述目标内容 | 不用 "this page" / "the above" |
| 品牌词 | 品牌名不用于通用锚文本，只在指代公司时使用 |
| 同页不重复 | 同一目标页在同一页面最多出现 2 次 |
| 位置自然 | 放在正文语境中，不堆砌 |

---

# Skill: internal-linking

> 触发语："检查内链""加内链""优化内链""页面互链""相关产品""相关阅读""孤岛页面"

## 铁律

1. **只执行本文档「已批准」区的改动。**「待批准」区的建议必须先经用户确认。
2. **所有内部链接必须带 `/en` 前缀** —— `next-intl` 的 `localePrefix: "always"`，裸路径会 307。
3. **禁止擅自修改现有页面的正文内容或链接** —— 未经用户确认不改。
4. 每次改动后更新 `seo-change-log.md` 和本文档的执行状态。

## 站内 URL 速查

```
/en                              首页
/en/products                     产品总览（9 分类）
/en/products/{slug}              产品详情（105）
/en/projects                     案例列表
/en/projects/{slug}              案例详情
/en/services                     能力总纲
/en/services/{slug}              工艺页（6）
/en/custom-solutions             定制方案 hub
/en/custom-solutions/{oem-odm|fabrication}
/en/capabilities                  能力总览
/en/manufacturing                 制造能力
/en/materials                    材料兼容
/en/blog                         博客列表
/en/blog/{slug}                  文章（17）
/en/blog/guides/{slug}           指南（4）
/en/about  /en/contact  /en/quote
/en/{privacy,terms,refund,shipping}
```

⚠️ 分类页 slug 带 `-2` 后缀（`acrylic-boxes-2` 等）——历史遗留，新增链接用带 `-2` 的形式。
⚠️ `/en/cases/*` 已 301 到 `/en/projects/*`，**不要**再链 `/cases`。
⚠️ `/en/industries/*` 与 `/en/custom-solutions/industries` 已 301 到分类页
（2026-11-30 下线），**不要**再链行业页 —— 行业意图改由 9 个分类页承接。

## 审计流程

### 1. 抽取出链
```bash
# 源码层
grep -rn 'href="/[a-z]' "src/app/[locale]" --include="*.tsx" | grep -v 'href="/en/'
grep -rn 'href={`/[a-z]' "src/app/[locale]" --include="*.tsx"

# 线上层（渲染后真实链接）
curl -s "https://www.maxcustomacrylics.com/en" | grep -oE 'href="/[^"]*"' | sort -u
```

### 2. 校验目标状态
```bash
for u in /en/products /en/services/laser-cutting; do
  printf "%-40s " "$u"
  curl -s -o /dev/null -w "%{http_code}\n" "https://www.maxcustomacrylics.com$u"
done
```
- `200` ✅
- `308`/`301` ⚠️ 目标已迁走，改用重定向后的 URL
- `404` ❌ 死链，必须修

### 3. 检查孤岛
- **入链 0**：其他页面链不到它 → 找相关页面加链接
- **出链 0**：它不链向任何地方 → 补出链

已知孤岛见 `internal-link-audit.md` 第 4 节。

## 各页面类型的内链要求

| 页面类型 | 最少出链 | 应包含的目标 |
|---|---|---|
| 产品详情页 | 5+ | 分类页 1、相关产品 4、工艺页 1-2、案例 1 |
| 分类页 | 3+ | 各产品、相关工艺页 |
| 工艺页 | 3+ | 其他工艺页、材料页、定制方案、相关产品分类 |
| 案例页 | 3-5 | 相关产品 3-5、工艺页 2-3、相关案例 2-3 |
| 博客文章 | 5 | 相关博客 3+、相关产品 2+ |
| 博客列表 | 3+ | 各文章、指南页 |
| /en/contact | 3+ | 产品、材料、工艺、案例、博客（当前是单向 sink） |
| /en/quote | 3+ | 材料、工艺、相关产品（当前是孤岛） |

## 输出格式

```
## 内链审计 — <页面或范围>

### 死链
| 链接来源 | 目标 | 状态码 | 建议 |

### 缺前缀
| 文件:行 | 当前 href | 应为 |

### 孤岛
| 页面 | 类型（入链0/出链0）| 建议链接目标 |

### 建议（待批准）
| # | 来源 | 目标 | 锚文本 | 理由 | 风险 |
```
