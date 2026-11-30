# SEO Change Log — Max Custom Acrylics

> 所有 SEO 相关改动的记录。**每次改动后必须追加一条。**
> 最后更新：2026-11-28

---

## 记录格式

```
### YYYY-MM-DD — 简短标题
**类型**：技术 SEO / 内容 / 内链 / 结构化数据 / 性能 / 索引管理
**影响页面**：URL 或页面类型
**改动内容**：
**动机**：（关联的审计发现编号）
**执行状态**：✅ 已上线 / ⏳ 待上线 / ❌ 已回滚
**验证**：怎么确认生效
```

---

## 2026-11-28 — 第一批 SEO 修复（11 项）

**类型**：技术 SEO + 内链 + 结构化数据
**影响页面**：全站（约 190 个可索引页面）
**执行状态**：⏳ 代码已完成，待构建验证后上线

### 1. og:image 从 SVG 改为动态 PNG
- **文件**：`src/app/[locale]/opengraph-image.tsx`（新增）、`src/app/[locale]/layout.tsx`
- **动机**：审计发现全站 og:image 指向 `image/svg+xml`，Facebook/Twitter/LinkedIn/Slack/WhatsApp **均不支持 SVG** → 所有分享链接无预览图
- **方案**：用 Next.js 内置 `next/og` 在请求时生成 PNG（1200×630），无额外依赖、无静态文件需维护
- **同时修复**：各页面的 `openGraph` 覆盖导致 `og:site_name`/`og:url`/`og:locale` 丢失 → 新建 `src/lib/opengraph.ts` 的 `buildOpenGraph()` helper
- **验证**：分享链接应出现预览图；页面源码含 `og:locale`

### 2. 全站内链补 `/en` 前缀
- **文件**：`src/data/navigation.ts`（Header/Footer 全部链接）、约 20 个页面文件的散落链接
- **动机**：`localePrefix: "always"` 使 90 条内部链接中 86 条每次点击多一次 307；canonical 指向 `/en/...` 而链接指向 `/...`，信号不一致
- **验证**：点击内部链接应直达目标页，网络面板无 307

### 3. 面包屑补分类层 + BreadcrumbList 补 `/en`
- **文件**：`src/lib/schema.ts`（`generateBreadcrumbSchema` 统一补前缀）、`src/app/[locale]/products/[slug]/page.tsx`
- **动机**：分类页是重要内链落点；BreadcrumbList 的 URL 全站漏 `/en`，给搜索引擎的是错地址
- **验证**：产品页源码中 breadcrumb 含分类项，且 URL 带 `/en`

### 4. sitemap 补全 41 条可索引页
- **文件**：`src/app/sitemap.ts`
- **动机**：20 个行业页（长尾获客入口）完全不在 sitemap；custom-solutions×4、quote、capabilities、manufacturing、services 总纲、4 个指南页也缺失
- **新增**：20 行业页 + 4 指南页 + 8 其他
- **验证**：sitemap URL 总数应从 151 增至约 190，且全部返回 200

### 5. 修 sitemap 里唯一一条 404
- **文件**：`src/lib/legacy-redirects.mjs`、`src/lib/data-store.ts`（`getProductBySlug` 加 decode 归一化）
- **动机**：`acrylic-&-wood-trophy` 的 slug 含裸 `&`，路由参数拿到未解码值，精确匹配失败 → 产品页 404 且在 sitemap 里
- **修复**：加 301 重定向 + slug 解码归一化 + sitemap 过滤含 `&` 的 slug
- **验证**：`/en/products/acrylic-%26-wood-trophy` 应 308 → 有效产品页

### 6. 三组重复内容 301
- **文件**：`src/lib/legacy-redirects.mjs`
- **动机**：重复内容各自自指 canonical，权重分散
- **规则**：
  - `/cases` → `/projects`，`/cases/:slug` → `/projects/:slug`
  - `/products/1` → `/products/acrylic-shoe-box`
  - `/products/display-shelf-2` → `/products/display-shelf`
- **验证**：旧 URL 308 到新 URL；sitemap 只留新 URL

### 7. 四个页面补 H1
- **文件**：`src/components/ui/SectionHeading.tsx`（加 `as` prop）、`cases`/`custom-solutions`/`fabrication`/`oem-odm`/`manufacturing` 五个页面
- **动机**：`SectionHeading` 永远只渲染 `<h2>`，导致这些页面无 H1
- **验证**：每页 `<h1` 计数 = 1

### 8. 全站 title 去重复后缀 + 品牌名统一
- **文件**：约 25 个页面
- **动机**：layout 的 `title.template` 会追加 `| Max Custom Acrylics`，页面自己也写了一遍 → 品牌出现两次；另有 5 处用旧品牌 "AcrylicPro Custom"，导致搜索引擎实体分裂
- **方案**：页面 title 只写主体部分；品牌统一为 "Max Custom Acrylics"（`src/lib/utils.ts` 的 `SITE_NAME`）
- **验证**：页面 title 不含重复品牌

### 9. Organization schema 改读真实数据
- **文件**：`src/lib/schema.ts`
- **动机**：schema 里硬编码假电话 `+86-138-0000-0000` 和假地址 "No. 888, Industrial Avenue"，与联系页真实信息不符
- **修复**：`generateOrganizationSchema(settings)` 从 Supabase settings 读真实公司名/电话/邮箱/地址，并拆分街道/城市/国家
- **验证**：页面源码中的 Organization schema 与联系页信息一致

### 10. 后台页面 noindex + robots.txt 补规则
- **文件**：`src/app/[locale]/admin/layout.tsx`（拆分为 server + `AdminShell` client）、`public/robots.txt`
- **动机**：`/en/admin/*` 全部返回 200 且 `robots: index, follow`；robots.txt 的 `Disallow: /admin/` 覆盖不到 `/en/admin/`
- **验证**：后台页源码含 `noindex, nofollow`

### 11. 博客正文排版与 HTML 有效性
- **文件**：`tailwind.config.js`（启用 typography 插件）、`src/app/[locale]/blog/[slug]/page.tsx`
- **动机**：① `prose`/`prose-gray` 类因插件未装而**完全无样式**；② markdown 的 `- ` 直接输出 `<li>` 无 `<ul>` 父元素 → HTML 无效；③ markdown 的 `# ` 渲染成 `<h1>` 与文章标题 H1 重复
- **修复**：装 `@tailwindcss/typography`；连续列表项聚合成 `<ul>`；`# ` 降级为 `<h2>`
- **验证**：博客正文有排版；HTML 校验通过；每页仅 1 个 H1

### 附：顺手修的两个死链
- `/en/manufacturing/{slug}` 和 `/en/custom-solutions/fabrication` 原本指向不存在的 `/manufacturing/{slug}` → 改指 `/en/services/{slug}`

### 附：`/en/quote` 加 honeypot + 图纸上传
- **文件**：`src/components/products/QuoteCalculator.tsx`、`src/app/api/quote/route.ts`
- **动机**：报价页无 honeypot（垃圾询盘风险）、无文件上传（B2B 定制询盘的核心动作）
- **修复**：表单改 multipart，API 同时支持 JSON 和 multipart；加隐藏 honeypot 字段

---

## 待上线（未完成）

| 项 | 阻塞原因 | 状态 |
|---|---|---|
| 第一批 11 项的构建验证 | 工具服务降级，Bash 分类器不可用 | ✅ 已于 2026-11-29 构建通过并部署 |
| `@tailwindcss/typography` 安装 | 同上 | ✅ 已于 2026-11-29 安装并部署 |
| 第二批 / 第三批的 Supabase 数据变更 | `.env.local` 的 `SUPABASE_SERVICE_ROLE_KEY` 是占位符 | ⏳ 待用户在 SQL Editor 手动执行三个脚本 |

---

## 2026-11-25 — 第一轮全站审计

**类型**：审计
**执行状态**：✅ 完成

- 修复后台认证绕过（静态 cookie → HMAC 签名会话）
- 修复 `/api/admin/diag`、`/api/admin/upload` 无认证
- 修复 Supabase 写库降级用公开 anon key
- 修复 3 处存储型 XSS（JSON-LD 转义、法律页 DOMPurify）
- 逐页 canonical、sitemap XML 转义、56 个旧 URL 301
- Product schema（无 offers/无 price）、FAQPage、BreadcrumbList
- 263 张图片 alt 全部回填（99% 空 → 0% 空）
- 修复 `isomorphic-dompurify`（jsdom）在 Vercel 加载失败导致的 4 页 + 2 API 全 500

---

## 2026-11-25 — 产品详情页改造（第一批 + 第二批）

**类型**：转化 + 结构化数据
**执行状态**：✅ 已上线

- 产品页内嵌询盘表单 + 交互式参数选择器（8 下拉 + 4 数字）
- MOQ/交期/打样费口径统一到 `src/lib/supply-policy.ts`
- 规格表合并为五块；缺失值显示 "Confirmed in quotation"（不再编造通用默认值）
- 新增 Applications & Limitations / How to Order / Quality & Compliance 区块
- 每产品参数选项后台可配（`product_spec_options` settings key）
- 移动端 sticky CTA 跳页内表单

---

## 2026-11-28 — 技术 SEO 审计 + 安装 SEO Skills

**类型**：技术 SEO（审计）+ 工具链
**影响页面**：全站 300 个爬取 URL
**执行状态**：✅ 审计完成（只读，无代码改动）；⏳ 修复项待批准后执行

### 1. 安装 5 个开源 SEO Skill
- **来源**：`github.com/younesbenallal/seo-skills`（MIT，Holly&Stick 出品）
- **安装位置**：`.claude/skills/{seo-context,technical-audit,internal-linking,linking-opportunities,backlink-outreach}/`
- **安全审查**：克隆后逐文件检查 —— 脚本只用 Python 标准库，无凭据读取、无数据外传；
  `subprocess` 仅用于调用本机 Chrome headless 渲染；唯一环境变量是可选的 `PAGESPEED_API_KEY`
- **有意排除**：`backlink-buying`（付费外链市场，违反「不得购买外链」边界）
- **依赖**：共享 preflight 文档随 `docs/` 一并安装，解决 skill 内的 `../docs/` 相对引用
- **踩坑**：脚本用 `open()` 未指定 encoding，Windows 默认 GBK 写入 `pages.jsonl` 时报
  `UnicodeEncodeError`。运行时加 `PYTHONUTF8=1` 即可，未修改 skill 源码
- **顺带建立**：`.seo-context.md`（seo-context skill 的项目上下文，含工具清单与未确认项）

### 2. 第一次技术 SEO 审计
- **产出**：`audits/technical-audit-2026-11-28/`（`report.html` / `audit.json` / `summary.json` / `site.json`）
- **方法**：crawl.py 爬 300 URL（原始 HTML）→ site_checks.py 站点级检查 + 20 个 bot UA → Supabase 直查验证 slug/title 对应关系
- **健康项**：robots.txt 不拦截任何搜索/AI 爬虫；20 个 bot 全部拿到与浏览器完全相同的 200 响应
  （174,305 字节）；canonical 缺失 0 / 指向他页 0；soft 404 正确返回 404；站点已被 Google 收录
- **发现 11 项**，见 `report.html`。与第一批修复重叠 7 项，Batch 1 上线即可消掉。

### 3. 审计发现的新问题（Batch 1 未覆盖）

| # | 问题 | 影响面 | 状态 |
|---|---|---|---|
| 1 | 2 篇博客正文里 3 个坏链接（相对路径缺斜杠、域名多字母 c、错误产品 slug）→ 线上真实 404 | 3 个链接 | ⏳ **最高优先** —— 数据在 Supabase `blog_posts.content`，改代码无效，需后台编辑 |
| 2 | 6 个工艺页 schema 完全为空（Service/FAQPage/BreadcrumbList 全无） | 6 页 | ⏳ 第 2 批 |
| 3 | 9 个分类页缺 ItemList（`generateItemListSchema()` 已实现但未接入） | 9 页 | ⏳ 第 2 批 |
| 4 | 6 篇博客 slug 与标题完全错配（he-complete-guide→Acrylic vs Polycarbonate 等） | 6 页 | ⏳ 需改 slug + 301 |
| 5 | 1 组产品页标题完全重复（lockable-box 与 acrylic-storage-box 都叫「Acrylic Storage Box」） | 2 页 | ⏳ 第 2 批 |
| 6 | 39 个 title 超 60 字符，16 个超 90 | 39 页 | ⏳ 第 2 批（Batch 1 已修其中的品牌后缀重复部分） |
| 7 | 博客正文内链一律 `target="_blank"` 新窗口打开（含站内链接） | 17 页 | ⏳ 第 2 批 |
| 8 | 案例页中位 320 词（全站最薄），SEO-RULES 要求 900-1500 | 6 页 | ⏳ 第 3 批 |
| 9 | 缺 llms.txt（AI 可访问，但无摘要文件） | 1 文件 | ⏳ 低优先 |
| 10 | TTFB 2.4-2.7s，全站 force-dynamic | 全站 | ⏳ 第 4 批 |

### 4. 审计未能覆盖的部分（需用户配合）
- GSC 未连接 → 无法核实实际收录量、真实查询数据、外链现状。`keyword_map` 与
  `cannibalization` 的 clicks/impressions/position 均为空
- 无浏览器工具 → Bing / Brave / DuckDuckGo 索引状态标记为 `unknown`
- 无本地 Chrome → 未做 headless 渲染比对；以原始 HTML 含完整正文作为替代证据
- PageSpeed Insights keyless 配额耗尽 → 无字段速度数据，仅有本机 curl 实测 TTFB


---

## 2026-11-28 · 第二批 SEO 修复（Batch 2）

> 执行依据：`SEO-Management/batch2-plan.md`（已获用户批准）
> ⚠️ **代码已改并构建通过，并于 2026-11-29 随第三批一起推送 Git + 部署 Vercel；Supabase 生产数据仍未改。**

### 1. 任务一：3 个坏链接（**数据在 Supabase，本次只出 SQL**）

全库 17 篇文章 67 条内部链接逐条实测（本地生产构建 + 线上核对），确认坏链**恰好 3 条**，全部集中在你点名的 2 篇文章里，**没有第 4 条**：

| # | 文章 | 原链接 | 坏因 | 新链接 |
|---|---|---|---|---|
| 1 | 抛光工艺指南 | `/en/products/suggestion-box` | 库中真实 slug 是 `acrylic-suggestion-box` → 404 | `/en/products/acrylic-suggestion-box` |
| 2 | UV 板材选购指南 | `en/products/custom-acrylic-products` | 缺前导斜杠 → 渲染成相对路径 → 404 | `/en/products/acrylic-displays-2` |
| 3 | UV 板材选购指南 | `https://www.maxcustomacrylics.comc/` | 域名多一个字母 c → DNS 失败 | `/en/services/laser-cutting` |

- **交付物**：`SEO-Management/batch2-db-migration.sql`（阶段 0 备份 → 阶段 1 修链接 → 阶段 5 验证 → 回滚）
- **每条 `replace()` 的源串都已对生产库 dry-run 校验**：9 处内容替换全部命中且替换后无残留
- **未执行**，按约定不直接改生产数据

### 2. 任务二：6 个工艺页结构化数据

| 项 | 改动 |
|---|---|
| 新增 | `src/lib/schema.ts` → `generateServiceSchema()`（无 `offers`、无 `price:"0"`、无伪造评分） |
| 新增 | `Service` + `FAQPage` + `BreadcrumbList` 三段 JSON-LD（6 页，每页各 1 段，无重复） |
| 关键做法 | FAQ 数组从 JSX 内联字面量**提升为组件内 `const faqs`**，可见 `<details>` 与 FAQPage schema 读同一个数组 —— 结构上杜绝两者漂移 |
| 面包屑 | `Home` 由 `"/"` 改为 `"/en"`；新增 `Services` 层级 |
| 验证 | 6 页实测：schema 8 题 = 可见 `<details>` 8 个，逐题文本一致（仅差 `<details>` 的 `+−` 折叠标记） |

> 未编造任何 FAQ —— 8 条全部是页面原有可见内容，一字未改。

### 3. 任务三：9 个分类页 ItemList

- 接入 `generateItemListSchema()`（该函数早已实现但 0 处调用）
- **过滤含裸 `&` 的 slug**：这类 URL 路由解不出来，放进列表是噪声
- 实测各页条目数：21 / 31 / 9 / 13 / 7 / 6 / 3 / 3 / 11 = **104**（全站 105 减去被过滤的 1 个）

### 4. 任务四：slug 改名与产品合并

**博客**：7 篇 slug 与标题错配（计划标题写「6 篇」，表格实列 7 篇 —— 全部处理）

| 旧 slug | 新 slug |
|---|---|
| `he-complete-guide-to-custom-acrylic-products` | `acrylic-vs-polycarbonate-for-custom-displays` |
| `a-complete-guide-to-acrylic-cutting-methods-...-meta-description` | `a-complete-guide-to-acrylic-cutting-methods` |
| `acrylic-sustainability-recycling` | `uv-resistant-acrylic-board-buying-guide` |
| `cast-vs-extruded-acrylic` | `uv-resistant-vs-standard-acrylic-difference` |
| `choosing-the-right-acrylic-thickness` | `acrylic-vs-pvc-sheet-differences` |
| `maximizing-roi-custom-acrylic-displays` | `acrylic-vs-glass-for-custom-displays` |
| `why-acrylic-is-the-future-of-retail-displays` | `acrylic-vs-petg-differences` |

- 7 条 301 已在 `src/lib/legacy-redirects.mjs`（Batch 2 新增）
- **顺带收益**：前 2 篇被 `isUsableSlug()` 排除（`he-` 前缀 / slug 里带 `meta-description`），改名后**首次进入 sitemap**

**产品**：

- `acrylic-&-wood-trophy` → `acrylic-and-wood-trophy`（裸 `&` 会把 URL 拆成 path+query，分类页网格里是活的 404 死链）
- 删除 `lockable-box`（id=172），合并进 `acrylic-storage-box`（id=271）
  - 依据：两条 `name` 都是 "Acrylic Storage Box"、同类目；id=172 正文**完全没有提到锁**，与 slug 语义不符；其 `long_description` 是通用模板文案（ISO 认证 / FOB-CIF / 30 国配送），与存储盒产品无关，而保留行是产品专属内容且有 3 张图
  - 301：`/products/lockable-box` → `/products/acrylic-storage-box`；`/products/lock-box` 直接指向同一目标（避免两跳）
- 种子文件 `src/data/products.ts` / `blogs.ts` / `blogs.json` 已同步

### 5. 顺手修掉的问题

| 问题 | 改动 | 依据 |
|---|---|---|
| **Batch 1 的 301 指错产品** | `acrylic-&-wood-trophy` 原指向 `custom-shaped-acrylic-trophy`，改为 `acrylic-and-wood-trophy` | 两者是不同产品（亚克力+木质底板 vs 纯亚克力） |
| **39 处裸路径内链漏改** | 对象属性形式（`href: "..."`）的 href 全部补 `/en`，涉及 22 个文件 | Batch 1 只处理了 JSX 属性形式；`localePrefix:"always"` 下裸路径必 307 |
| **301 → 308** | `legacy-redirects.mjs` + `next.config.mjs` 共 130+ 条重定向由 `permanent:true`（308）改为 `statusCode:301` | `SEO-RULES` §5 与计划均写明 301；Next.js 14.2.35 支持 `statusCode` |
| **`/quote` 指错页** | `/quote` 由 301 → `/contact`（两跳）改为 301 → `/en/quote`（一跳） | `/en/quote` 是带 QuoteCalculator 的完整报价页；线上实测原链路 `/quote`→308→`/contact`→307→`/en/contact` |
| **`/en/services` description 提到不存在的服务** | 删掉 `thermoforming`（该页 301 到 `bonding-assembly`） | 描述应与实际页面一致 |
| **`lock-box` 301 链** | 目标由 `lockable-box` 直接改为 `acrylic-storage-box` | 避免 `lock-box → lockable-box → acrylic-storage-box` 两跳 |

### 6. 验证

```
npx tsc --noEmit          → 通过（0 error）
npm run build             → 通过
6 个工艺页               → BreadcrumbList + Service + FAQPage(8)，无重复 schema
9 个分类页               → BreadcrumbList + ItemList，URL 全部为 /en/products/... 
全站裸路径 href          → 0（只剩 mailto: 与 # 锚点）
旧 slug 301              → 301（非 308），目标正确
全库 67 条内部链接        → 模拟执行 SQL 后剩 0 条失效
产品重名                 → 0（原来 1 组）
```

### 7. 未做 / 待办

- ⏳ **待用户在 Supabase SQL Editor 执行** `SEO-Management/batch2-db-migration.sql`
- ⏳ 待推送 Git + 部署 Vercel（需用户明确授权，推 master 会触发生产部署）
- ⏳ 坏链 #1 的锚文本是「jewelry displays」，但句子讲的是珠宝展示；批准方案指向 `Acrylic Suggestion Box`。若你希望锚文本与目标语义一致，可改为 `/en/products/acrylic-jewelry-box`（同一篇已链过该产品）
- ⏳ 审计发现 #6（39 个 title 超 60 字符）、#7（博客内链一律 `target="_blank"`）未处理 —— 见下批

---

## 2026-11-29 · 第三批 SEO 修复（Batch 3）

> 执行依据：`SEO-Management/batch3-title-optimization.md`、`batch3-meta-description.md`、
> `batch3-blog-link-audit.md`、`batch3-project-content-audit.md`（均已获用户批准）
> ✅ **代码已改、构建通过、已于 2026-11-29 推送 Git 并部署 Vercel（线上已验证）。**
> ⏳ **Supabase 数据变更仍未执行** —— 需用户手动跑 SQL（`.env.local` 的 service role key 是占位符）。

### 1. 首页 title 双重品牌（根因修复）

- **文件**：`src/app/layout.tsx`、`src/app/[locale]/page.tsx`
- **根因**：Next.js 的 `resolve-metadata.js` 有 `if (i < metadataItems.length - 2)` 的 stash 守卫 ——
  首页的 metadata 栈只有 3 层（root / locale / page），**根 layout 的 title.template 会被跳过**，
  于是 locale layout 的模板又套了一层 → `... | Max Custom Acrylics | AcrylicPro Custom`。
- **修法**：根 layout 的 `metadata` 改为空对象（去掉模板），首页 title 改成 `title.absolute`
  —— `absolute` 绕过栈里所有模板。
- **验证**：`/en` 实测 `<title>Custom Acrylic Products Manufacturer | Max Custom Acrylics</title>`（57 字符，单一品牌）

### 2. 品牌实体统一为 "Max Custom Acrylics"

- **文件**：`src/messages/en.json`、`src/lib/data-store.ts`、`src/lib/schema.ts`、
  `src/components/providers/SettingsProvider.tsx`、`src/data/settings.json`、
  `src/data/testimonials.json`、`src/data/testimonials.ts`、`src/components/layout/Footer.tsx`
- **动机**：Organization schema 的 `name` 与页脚、评价、设置里的品牌名不一致，
  搜索端会把实体劈成两半。
- **修法**：`generateOrganizationSchema()` 改为读单一真源 `SITE_NAME`（不再用 settings 行），
  其余各处的 "AcrylicPro Custom" / "Max Custom Acrylic" 全部统一。
- **验证**：`/en` 源码中 `AcrylicPro` 出现 **0** 次；Organization schema `name` = "Max Custom Acrylics"

### 3. 标题优化（28 条）

- **首页**（1）：见上
- **工艺页**（4）：`src/app/[locale]/services/{slug}/page.tsx` 的 `SERVICE_INFO.name`
  —— 删 "Premium" / "Professional" 零信号词，"&" 改 "and"，`cnc-machining` 改为
  §2.3 要求的 `{工艺} for Custom Acrylic {用途}` 结构
- **产品页**（5）：改 `products.name`（同时是 H1 / Product schema / ItemList 条目名 / 网格条目）
- **博客页**（14）：见 §7 的 SQL
- **案例页**（6）：见 §7 的 SQL
- **规范**：Page Title ≤ 43 字符 → 加模板后缀 22 字符后最终 title ≤ 65（用户拍板允许 61-65）

### 4. Meta description 优化（54 条非产品页 + 104 个产品页）

- **非产品页**（54）：行业页 16 + 工艺页 4 + 分类页 9 + 指南页 4 + 案例页 6 + 其它 7 + 首页 1 + 博客 7
  —— 逐条重写，全部落在 110-160 字符
- **产品页**（104）：**不改数据库**，改为在 `products` 表的 `description` 字段直接重写（见 §7 的 SQL A），
  文案全部由该产品自己的 `specs` 派生，不编造参数
- **生成脚本**：`scripts/batch3-product-content.py`（子句装配 + 110-160 长度收敛 + 去零信号词 + 唯一性校验）

### 5. 博客正文链接不再强制 `_blank`（70 条）

- **文件**：`src/app/[locale]/blog/[slug]/page.tsx`、`src/lib/sanitize-html.ts`
- **动机**：70 条链接**全部**是站内链接却被强制 `target="_blank"`，而站内**没有一条真外链** ——
  这条规则从一开始就不该生效。
- **修法**：改为「仅对站外绝对链接加 `target="_blank" rel="noopener noreferrer"`」，
  站内链接（含站内绝对 URL）一律不开新窗口。
- **验证**：抽查博客页，`target="_blank"` 仅剩 1 条（wa.me 外链），39 条站内链接均无 target

### 6. 案例页扩写（6 页，247-284 词 → 1471-1499 词）

- **新增**：`src/data/case-details.json`（结构化正文、规格参数表、实际工艺链、内链）
  + `src/lib/data-store.ts` 的 `mergeCaseDetails()` 把 JSON 合并到 DB 行上
- **内容**：每页 7 个板块（客户背景 / 设计约束 / 材料工艺 / 尺寸公差 / 质检 / 交付 / 客户成果），
  规格参数表 9 行，工艺链每页互不相同（原来 6 页共用同一个模块级常量）
- **客户信息**：按用户拍板做**刻意匿名化** —— `client` 统一改成客户类型描述
  （"National museum" / "Hotel group" / …），正文里的 "TechStyle" / "GlobalTech" 一并改成泛指主语
- **不可验证断言**：百分比类成果（35% / 18% / 28% / 40% / 60%）在正文里一律写成
  "client reported / client measured" 的归因表述，不再像审计过的数据；
  museum 的 "92%+ light transmission" 明确写成**材料 datasheet 值**而不是成品实测值。
- **图片**：主图从裸 `<img>`（无 width/height，违反 §5.5 CLS）改为 `next/image` + 显式宽高
- **内链**：每页新增 3-5 个产品 + 3 个工艺 + 2 个相关案例（§2.4 要求，原本为 0）
- **Article schema**：补 `image` / `datePublished` / `dateModified`（§2.4 要求，原本全缺）

### 7. Supabase 数据变更（**尚未执行 —— 需用户手动跑 SQL**）

| 文件 | 内容 | 顺序 |
|---|---|---|
| `SEO-Management/batch2-db-migration.sql` | 第二批（7 个博客 slug、1 个产品 slug、删除 lockable-box、3 条坏链接） | **1** |
| `SEO-Management/batch3-products.sql` | 第三批 A：104 个产品的 name / description / category | **2** |
| `SEO-Management/batch3-migration.sql` | 第三批 B：6 个案例页、14 篇博客页、settings（companyName / heroBadge / guides_data） | **3** |

> ⚠️ `.env.local` 里的 `SUPABASE_SERVICE_ROLE_KEY` 是**占位符**（16 字符中文，不是 JWT），
> 所以无法由脚本代跑，只能生成 SQL 交给用户在 Supabase SQL Editor 执行。

### 8. robots.txt / llms.txt / 聚合页

- **删除** `src/app/robots.ts`（metadata route），保留 `public/robots.txt` ——
  前者只 disallow 了 `/admin/`（匹配不到 `/en/admin`），后者两个都禁
- **新增** `public/llms.txt`（llms.txt v2 格式，37 条链接），定位为「给 AI 代理的能力说明书」，
  **不作 SEO KPI**（2026 实测：97% 的 llms.txt 零请求，Google 明确不用）
- **新增** `src/app/[locale]/industries/page.tsx` 与 `src/app/[locale]/blog/guides/page.tsx`
  —— 这两个聚合页**线上原本 404**，导致 20 个行业页与 4 个指南页是孤儿页；
  已同步加入 `sitemap.ts` 与 `navigation.ts`

### 9. 验证

- `npx tsc --noEmit` 通过；`npm run build` 通过
- 本地生产构建全站爬取（179 个 200 页面）：首页 title 单品牌、robots.txt 为强版本、
  `/en/industries` 与 `/en/blog/guides` 均 200 且在 sitemap 内、案例页 7 个板块 + 参数表 + 内链齐全、
  Article schema 带 image/datePublished/dateModified
- 余下的 description / title 偏差**全部落在待执行的 SQL 范围内**
  （98 个产品页 + 7 篇博客 + 4 个指南页 + 6 个案例页 + 2 组重名 title）

---

## 2026-11-29 · 第四批：博客内链质量（Deploy 2）

> 执行依据：用户在本轮对话中授权「全部由你来决定」。
> 交付物：`src/lib/blog-links.ts`、`src/data/blog-link-corrections.json`、
> `src/app/[locale]/blog/[slug]/page.tsx`、`SEO-Management/batch4-blog-links.sql`、
> `scripts/batch4-generate-link-sql.py`、`scripts/batch4-test-link-sql.py`、
> `scripts/batch3-check-blog-links.py`

### 1. 博客正文链接纠错（32 条）

审计出的 12 条锚文本↔目标错配、5 条死链、6 篇重复指向同一 URL，全部处理。
纠正方式做成**渲染期纠错表**（`src/lib/blog-links.ts`），不改库：

| 类型 | 条数 | 例子 |
|---|---|---|
| 死链 | 5 | `/en/products/precision-instruments` → `/en/products/machine-guard` |
| 锚文本↔目标错配 | 16 | 锚文本「jewelry stands」→ 落地页「Acrylic Jewelry Box」 |
| 产品词指向分类页 | 5 | 锚文本「acrylic display stand」→ 落地页「Acrylic Displays」分类 |
| 同目标重复链接 | 5 | 两处 FAQ 都指向 `/en/products/protective-products-2` |
| 指向即将改名的旧 slug | 4 | `/en/blog/maximizing-roi-custom-acrylic-displays` → 新 slug |
| 站内绝对 URL | 1 | `https://www.maxcustomacrylics.com/en` → `/en` |

**为什么用渲染期而不是直接改库**：正文在 Supabase，改库要跑 SQL，
而纠错表按「文章 slug（规范化后）+ 锚文本」匹配 ——
第二批 SQL 只改 href 不改锚文本，所以**两种库状态下纠错表都生效**。

**踩到的坑**：库里的正文带着渲染后看不见的字符 ——
零宽空格（U+200B）、软连字符（U+00AD，写成 `anti­static`）、
以及加粗链接的 `**`。规范化时必须分别处理：
零宽字符族删除、软连字符还原成 ASCII 连字符、`**` 剥离。
（第一次写的正则把 U+200B 写成了 U+200D，导致 5 条纠错静默不生效。）

### 2. 每篇文章补「相关文章 / 相关产品」模块

SEO-RULES §2.5 要求每篇 ≥3 条同级博客链接 + ≥2 条产品链接 ——
审计发现 5 篇文章内链不足、1 篇一条内链都没有。
文章正文下方新增区块：

- **相关文章 3 篇**：按标题/摘要词元重合度 + 同分类加权排序
- **相关产品 2-3 个**：优先取正文自己链到的产品，不足 2 个时按 `RELATED_PRODUCT_FALLBACKS` 补齐

### 3. 顺手修掉的问题

- **`/en/about` 标题双重品牌**：`About Us — Max Custom Acrylics | Max Custom Acrylics`（41 字符）
  → 页面自己不再带品牌名，模板只加一次 → `About Us | Max Custom Acrylics`
- **面包屑 Home 项指向裸域名**：`generateBreadcrumbSchema()` 把 `SITE_URL` 根路径原样输出，
  但首页 canonical 是 `/en` → 统一改成 `https://www.maxcustomacrylics.com/en`

### 4. 配套的 SQL（**待用户手动执行**）

`SEO-Management/batch4-blog-links.sql` —— 用同一张纠错表生成，把库里的正文也改对，
让数据层与页面一致（跑完后渲染期纠错表退化为无操作的安全网）。

- 全部语句在一个 `DO` 块里，任意一条失败整体回滚
- 每条语句同时匹配新旧 slug，**与第二批迁移的先后顺序无关**
- 按「锚文本 + 当前 href」匹配，改完即匹配不到，**幂等**
- 生成脚本 `scripts/batch4-generate-link-sql.py`，
  正则语义由 `scripts/batch4-test-link-sql.py` 逐条验证（32/32 通过）

### 5. 验证

- `npx tsc --noEmit` 通过；`npm run build` 通过
- 本地生产构建全站爬取：**198/198 返回 200**
- 标题重复品牌 0 个、H1 不唯一 0 个、canonical 缺 `/en` 0 个
- `scripts/batch3-check-blog-links.py`：17 篇文章全部满足
  ≥3 条博客链接、≥2 条产品链接、同一目标最多 2 次、所有目标 200、所有链接带 `/en`
- 32 条纠错逐条比对渲染结果：全部指向预期目标
- 剩余的 description 长度偏差（103 产品页 + 14 博客 + 4 指南页）**全部落在待执行的 SQL 范围内**

### 6. 上线后的复核修正（commit `48e7bab`）

审计脚本一开始把**分类页**也当成产品页统计，所以「≥2 条产品链接」这条是假达标。
收紧后重查，发现两个 fallback 条目写错了：

| 条目 | 错误 | 修正 |
|---|---|---|
| `how-to-choose-acrylic-thickness-for-your-project` | `acrylic-tray`（库里不存在，404） | `custom-acrylic-tray` |
| `uv-resistant-acrylic-board-buying-guide` | `acrylic-signs-2`（是分类页，不是产品页） | `acrylic-sign` |

修正后 17 篇文章**全部**满足：≥3 条同级博客链接 + ≥2 条**真实产品详情页**链接、
同一目标 ≤2 次、所有目标 200、所有链接带 `/en`。
