# Max Custom Acrylics 第二阶段 SEO 深度审计报告

- **审计日期**：2026-12-13
- **项目路径**：`C:\Users\82169\acrylic-b2b`
- **目标站点**：<https://www.maxcustomacrylics.com/en>
- **技术栈**：Next.js 14 App Router + TypeScript + next-intl + Supabase + Vercel
- **审计性质**：**只读审计**。未修改任何代码、配置、数据库或线上内容。
- **取证方式**：源码静态读取 + 线上 HTTP 实测（多 UA / HEAD / 状态码批量探测）+ Supabase 只读 GET + 线上 HTML/JSON-LD 解析。

> **重要口径声明**
>
> 1. **Sitemap 中有 URL ≠ Google 已收录**。本报告不假设任何页面已进索引；收录状态只有 Google Search Console 的「覆盖率报告 / URL 检查工具」能确认，本次无法从源码或公开 HTTP 验证，统一标注 **Unknown**。
> 2. **HTTP 200 ≠ Google 一定能索引**。200 只表示服务器返回内容；是否被索引还取决于 robots、noindex、canonical、内容质量、内链与 Google 的判断。本报告分别验证这些维度。
> 3. 无法从源码或线上验证的信息（如真实索引量、Semrush 后台的实际抓取日志、Cloudflare 账户级规则、部署环境变量覆盖）明确标注 **Unknown**，不做猜测。

---

## 0. 执行摘要

### 0.1 核心结论

| 检查维度                                          | 结论                                                                                                                       | 严重度            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------- |
| robots.txt 对 Googlebot / Bingbot / SemrushBot | 均允许，无 UA 歧视，三 UA 返回内容 md5 完全一致                                                                                           | 通过             |
| 错误 Disallow                                   | 仅 Disallow `/admin`、`/en/admin`、`/api`、`/en/api`，均为应屏蔽路径，无误伤                                                             | 通过             |
| noindex / nofollow                            | 仅法律页（noindex,follow）与后台（noindex,nofollow,nocache）有意设置，正确                                                                 | 通过             |
| Sitemap 175 个 URL 可访问性                        | **175/175 全部 HTTP 200**，无重定向、无 4xx/5xx                                                                                   | 通过             |
| 状态码统计（sitemap 内）                              | 200×175；301/302/307/403/404/500 各 0                                                                                      | 通过             |
| Cloudflare / WAF / 爬虫拦截                       | 未发现；Server 头为 Vercel，无 CF 特征头，无 UA/IP 拦截                                                                                 | 通过             |
| SemrushBot 抓取失败原因                             | **站侧无拦截证据**：6 种 SemrushBot UA + HEAD 全部 200，<1.1s；失败原因指向站外，判为 **Unknown**                                                | 需外部排查          |
| Canonical                                     | 抽查各类页面，均指向自身 `/en/` 规范 URL，正确                                                                                            | 通过             |
| Sitemap 含 noindex/重定向页                        | 不含；法律页、后台、/cases 重定向页均正确排除                                                                                               | 通过             |
| 重复 / 错误语言版本                                   | 未发现；hreflang（en + x-default）与 canonical 一致                                                                               | 通过             |
| 9 分类页 H1/Title/Desc                           | 齐全、唯一、无堆砌                                                                                                                | 通过（小瑕疵见 P3）    |
| 116 产品页内容                                     | H1/Title/Desc 100% 唯一，无重复、无模板化前缀、关键词匹配良好                                                                                 | 通过（小瑕疵见 P2/P3） |
| 图片 ALT                                        | 产品/分类/博客页 ALT 齐全且具描述性，无缺失、无重复                                                                                            | 通过             |
| 结构化数据                                         | Organization / WebSite / Product / Article / BreadcrumbList / FAQPage / ItemList 均有效，URL 统一带 `/en`；Product.category 输出正确 | 通过（小瑕疵见 P3）    |
| 内链                                            | 分类↔产品完整；**产品页分类面包屑缺 `/en` 前缀**                                                                                           | P2             |
| Sitemap lastmod                               | 157/175 为当天动态生成的伪更新时间                                                                                                    | P2             |
| 产品分类键名                                        | 9 个防护产品挂 `acrylic-awards-gifts` 键下（展示层正确，属数据治理隐患）                                                                        | P2（影响有限）       |
| llms.txt 产品数                                  | 声明 105，实际 116，差 11                                                                                                       | P3             |

### 0.2 问题分级汇总

| 等级              | 数量    | 说明                                                          |
| --------------- | ----- | ----------------------------------------------------------- |
| **P0（致命/阻断收录）** | **0** | 未发现阻断 Google 抓取或索引的站侧问题                                     |
| **P1（高/影响显著）**  | **1** | SemrushBot 抓取失败——站侧无证据，需外部排查（判 Unknown）                     |
| **P2（中/应尽快修）**  | **3** | 产品面包屑缺 /en、sitemap lastmod 伪更新、产品分类语义错配                     |
| **P3（低/优化项）**   | **4** | llms.txt 数字过期、Product JSON-LD 无 offers、5 个超长 Title、装饰图空 ALT |

---

## 1. 搜索引擎抓取能力审计

### 1.1 robots.txt 实测

线上 `https://www.maxcustomacrylics.com/robots.txt`（HTTP 200，643 bytes，Server: Vercel）内容：

```
User-agent: *
Allow: /
Disallow: /admin
Disallow: /en/admin
Disallow: /api
Disallow: /en/api

Sitemap: https://www.maxcustomacrylics.com/sitemap.xml
```

- 无针对 Googlebot / Bingbot / SemrushBot 的专属规则，三者均落入 `User-agent: *`，被 `Allow: /` 允许。
- 无 `Crawl-delay`，无错误 Disallow。4 条 Disallow 指向后台与 API，均为应屏蔽路径。
- 多 UA 一致性验证：SemrushBot、Googlebot、curl 三种 UA 请求 robots.txt，返回 md5 均为 `96f48c57b0fbd97a8156bc369e4e6a2b`，**完全无 UA 歧视**。
- 源码 `public/robots.txt` 与线上一致；无 `src/app/robots.ts` 动态覆盖。

**结论：抓取规则正确，无任何爬虫被 robots.txt 拦截。**

### 1.2 HTTP 状态码统计

**（A）Sitemap 内 175 个 URL**（Python 并发实测，2026-12-13）：

| 状态码 | 数量  |
| --- | --- |
| 200 | 175 |
| 301 | 0   |
| 302 | 0   |
| 307 | 0   |
| 403 | 0   |
| 404 | 0   |
| 500 | 0   |

全部带 `X-Robots-Tag` 的响应数：0（即无 HTTP 头级别的 noindex/nofollow 干预）。证据文件：临时 `status-results.json`。

**（B）Sitemap 外关键路径**（含各类跳转与错误路径）：

| 状态码 | 路径示例                                                                                                                       | 说明                             |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 200 | `/en`、`/en/privacy`、`/en/terms`、`/en/refund`、`/en/shipping`、`/en/admin`、`/en/admin/products`                               | 法律页与后台页正常返回，靠 meta robots 控制索引 |
| 307 | `/`、`/products`、`/about`、`/contact`、`/services`、`/blog`、`/materials`、`/capabilities`、`/nonexistent-page-xyz`               | 裸路径由 next-intl 中间件补 `/en` 前缀   |
| 308 | `/en/`                                                                                                                     | 尾斜杠规范化到 `/en`                  |
| 301 | `/quote`→`/en/quote`、`/manufacturing`→`/services`、`/en/cases`→`/en/projects`、`/products/precision-instruments`→`/products` | 旧 URL 301 迁移，符合预期              |
| 404 | `/en/nonexistent-page-xyz`、`/en/products/nonexistent-slug-xyz`、`/api/products`                                             | 不存在页面正确 404                    |

**结论：状态码体系健康。** 无 403（无拦截）、无 500（无服务端错误）、无异常 302（跳跃中转使用 307/308/301 语义正确）。

### 1.3 Cloudflare / WAF / 爬虫拦截检测

- 响应头 `Server: Vercel`，`X-Vercel-Cache: HIT/MISS`，`X-Vercel-Id: sin1::...`：站点托管在 **Vercel**，无 Cloudflare 特征头（`cf-ray`、`cf-cache-status`、`server: cloudflare` 均不存在）。
- `next.config.mjs` 的 `headers()` 仅设置安全头（X-Content-Type-Options、X-Frame-Options、Referrer-Policy、X-DNS-Prefetch-Control、Permissions-Policy），**无 X-Robots-Tag、无 UA 判断**。  
  |  |  |  |  |  |  
  | --- | --- | --- | --- | --- |
- `src/middleware.ts` / `src/proxy.ts` 仅做 i18n 前缀重定向与一条旧 slug 特例，**无任何 User-Agent 黑名单或 bot 拦截逻辑**（全库检索 `Semrush|Googlebot|bingbot|User-Agent|bot` 无命中）。
- 无 `vercel.json` 防火墙/WAF 配置。

**结论：站侧不存在针对搜索引擎爬虫的 WAF、UA 拦截或服务器规则拦截。**

### 1.4 SemrushBot 抓取失败专项（P1 / Unknown）

用户要求特别排查 SemrushBot 无法抓取的原因。**实测证据如下：**

| 测试项                                                                    | 结果                          |
| ---------------------------------------------------------------------- | --------------------------- |
| `SemrushBot/7~bl (+http://www.semrush.com/bot.html)` 访问 `/en/products` | 200，1.01s                   |
| `SemrushBot-BA`                                                        | 200，0.84s                   |
| `SemrushBot-SWA`（Site Audit 用）                                         | 200，0.86s                   |
| `SemrushBot-CT`                                                        | 200，0.83s                   |
| `SemrushBot-OCOB`                                                      | 200，0.77s                   |
| `SemrushBot-SA`                                                        | 200，0.79s                   |
| SemrushBot 发 HEAD 请求                                                   | 200，0.68s                   |
| SemrushBot 请求 robots.txt                                               | 200，md5 与 Googlebot/curl 一致 |
| 动态页 TTFB（首页/产品列表/产品详情）                                                 | 0.62–0.67s，总耗时 0.87–1.10s   |

**站侧结论**：SemrushBot 全部 UA 变体均被 robots.txt 明确允许、请求均 200、响应快速、无验证码/JS 挑战/WAF 拦截。**从网站这一侧找不到 SemrushBot 抓取失败的证据。**

**判定为 Unknown（需站外排查）**：失败原因很可能不在本站代码或配置，常见站外原因包括——Semrush 账户未验证站点所有权、Semrush 项目抓取设置（排除参数/抓取频率/用户代理组配置）、Semrush 自身 IP 段被其目标网络策略影响、Semrush 报告的是历史缓存或跨域资源（外链图片）抓取问题、或 Semrush 报告的其实是「抓取预算/限额」而非 HTTP 失败。这些都需要 Semrush 后台的 Site Audit 日志或 Crawled Pages 报告确认，本次无法从源码或线上 HTTP 验证。

- **涉及 URL**：全站公开页面（以 `/en/products` 为代表测试）
- **问题原因**：站侧无拦截证据；根因在 Semrush 侧或账户配置，**Unknown**
- **证据及检测方式**：6 种 SemrushBot UA + HEAD + robots md5 对比 + TTFB 计时，全部通过
- **SEO 潜在影响**：若 Semrush 数据确实抓取失败，Semrush 的排名/外链/审计数据会失真，间接影响 SEO 决策；**不影响 Google 实际抓取与索引**
- **建议修复方法**：在 Semrush 后台确认站点已验证、抓取设置无误；用 Semrush 的「URL Inspection / Fetch as SemrushBot」查看具体失败 URL 与状态码；比对 Google Search Console 抓取统计交叉验证
- **是否需要修改代码**：**否**（站侧无需改动）

---

## 2. Canonical 与索引规则审计

### 2.1 Canonical 抽查与统计

线上实测（不同页面类型各取样本）：

| 页面类型 | URL                                                         | canonical                                |
| ---- | ----------------------------------------------------------- | ---------------------------------------- |
| 首页   | `/en`                                                       | `https://www.maxcustomacrylics.com/en` ✓ |
| 产品列表 | `/en/products/acrylic-displays-2`                           | 自身 URL ✓                                 |
| 产品详情 | `/en/products/acrylic-jewelry-display-stand`                | 自身 URL ✓                                 |
| 博客文章 | `/en/blog/how-to-choose-acrylic-thickness-for-your-project` | 自身 URL ✓                                 |

源码机制（`src/app/[locale]/layout.tsx:29-73`）：`generateMetadata` 用当前 pathname 生成「自引用 canonical」，并配 `metadataBase = SITE_URL`、`alternates.languages = { en: canonical, "x-default": canonical }`。源码注释明确记载：早期用全站统一 canonical 导致「每个页面都被判为首页副本而被压制索引」，现已改为逐页自引用。

- 每页同时输出 `<meta name="robots" content="index, follow">`（法律页为 noindex,follow）。
- 页面 HTML 带 hreflang：`en` 与 `x-default`，均指向自身规范 URL，语言声明正确。
- **未发现错误 canonical、跨域 canonical、指向 noindex 页的 canonical。**

### 2.2 Sitemap 内容审计

- 源码 `src/app/sitemap.ts`：`dynamic = "force-dynamic"`、`revalidate = 0`，products / case_studies / blog_posts / guides 用 `strict: true` 读取（数据库失败时抛错，不把种子数据交给爬虫）。
- 175 条 URL，全部带 `/en` 前缀，分类明细：首页 1、产品（hub+9 分类+116 详情）126、项目 8、博客+指南 24、服务 7、定制方案 3、其它一级页 6。
- **sitemap 不含**：4 个法律页（noindex,follow，有意排除）、`/en/admin/**`（noindex,nofollow）、`/en/cases` 及其详情页（301 到 projects）、404/API/llms.txt。**排除判定全部正确。**
- 未发现 sitemap 中包含 noindex 页或重定向页。

### 2.3 重复页面 / 语言版本

- 无多语言并行版本（next-intl `locales = ["en"]`），不存在 hreflang 互指错误。
- `/en/cases` → `/en/projects` 用 301 收敛旧重复内容，避免同类项目双份索引。
- `/en/` → `/en` 用 308 收敛尾斜杠重复。
- **未发现重复页面或错误语言版本声明。**

---

## 3. 页面 SEO 内容质量审计

### 3.1 产品分类页（9 个）

从 Supabase 与源码 `catMap` 核对，9 个分类页 H1 / Title / Meta Description 齐全、唯一、长度合理（描述 110–160 字符区间）、无关键词堆砌。抽样线上渲染与源码一致。

|   |   |
| - | - |

- 代表：`/en/products/acrylic-displays-2` H1=`Acrylic Displays`，Title=`Acrylic Displays | Max Custom Acrylics`，Description 为 158 字符的分类导语。
- **内容质量通过**，仅存在下述 P2 分类语义错配问题（内容归入保护类产品分类页）。

### 3.2 产品详情页（116 个）— 重复与模板化检测

基于 Supabase `products` 表 116 条记录全量检测：

| 检测项                     | 结果                       |
| ----------------------- | ------------------------ |
| 重复 H1（name）             | 0                        |
| 重复 Title                | 0                        |
| 重复 Meta Description     | 0                        |
| 重复 slug                 | 0                        |
| 空描述                     | 0                        |
| 描述长度                    | 86–159 字符（平均 136），均在合理区间 |
| 描述与名称完全相同               | 0                        |
| 模板化前缀（≥3 页共用同一 40 字符开头） | 0                        |
| 大小写不敏感重名                | 0                        |
| H1 关键词与描述匹配             | 116/116 命中，无不匹配          |

**结论：116 个产品页内容质量良好，无重复、无错误、无模板化堆砌。** 抽样线上渲染（title/desc/H1）与数据库值完全一致。

**存在的小瑕疵见 P2（分类语义错配）与 P3（5 个超长 Title）。**

### 3.3 博客文章（18 篇）

- 标题、摘要全部唯一；摘要长度 143–241 字符（平均 173）。
- 无重复内容。内容质量通过。

### 3.4 图片 ALT

| 页面类型 | 图片数（样本） | 缺失 ALT | 空 ALT | 重复 ALT |
| ---- | ------- | ------ | ----- | ------ |
| 首页   | 36      | 0      | 0     | 0      |
| 产品详情 | 16      | 0      | 0     | 0      |
| 产品分类 | 30      | 0      | 0     | 0      |
| 博客文章 | 8       | 0      | 0     | 0      |

- 产品页 ALT 为描述性文案（如 `Clear acrylic jewelry display stand for earrings rings necklaces, industrial product photo, 800x800`），无重复、无堆砌。
- 图片均为 Supabase Storage 直链（`/storage/v1/object/public/...`），非 `_next/image` 优化路径，图片可被直接抓取（利于图片搜索）。
- 源码仅 3 处 `alt=""`：2 处在后台页，1 处在首页博客预览缩略图 `BlogPreview.tsx:31`（旁边有标题文字链接，属装饰性图片的合规用法）。**不构成缺失 ALT 问题。**

**结论：图片 ALT 审计通过。**

---

## 4. Google 收录准备情况审计

### 4.1 收录条件核对

公开可索引页面均具备：200 状态、index,follow meta、自引用 canonical、唯一标题与描述、有效内链、有效结构化数据。**无阻断收录的站侧技术问题。**

实际收录状态：**Unknown**（需 Google Search Console 确认；本报告不把「sitemap 有 URL / HTTP 200」等同于已收录）。

### 4.2 结构化数据

线上解析 JSON-LD 均有效（可被 `JSON.parse` 解析，无语法错误），类型齐全：

| 页面类型 | JSON-LD 类型                                              |
| ---- | ------------------------------------------------------- |
| 首页   | Organization、ContactPoint、PostalAddress、WebSite、FAQPage |
| 产品分类 | BreadcrumbList、ItemList、CollectionPage                  |
| 产品详情 | BreadcrumbList、Product、Brand、Organization、FAQPage       |
| 博客文章 | Article、Person、Organization、BreadcrumbList、FAQPage      |

- URL 统一性：除 Organization/WebSite 用站点根 URL（标准做法）外，其余 URL 均带 `/en`，**无错误语言版本声明**。
- 审计一标记的 About 页 JSON-LD 缺 `/en` 问题，经核查 `src/lib/schema.ts:88-97` 的 `generateBreadcrumbSchema` 会自动补 `/en` 前缀，线上渲染为 `/en/about`，**该问题已不存在**。
- 小瑕疵见 P3（Product 缺 `offers`）。

### 4.3 内部链接

- 分类↔产品：116 个产品 100% 至少有一个分类页入链，映射完整。
- 博客→产品/分类：正文有内链（审计一已记录 29 条分类链接、11 条产品链接）。
- **发现 1 处错误跳转格式（P2）**：所有产品详情页的分类面包屑 `href` 为 `/products/{categorySlug}`（缺 `/en`），会触发 307 中转，源码位置 `src/app/[locale]/products/[slug]/page.tsx:463`。

---

## 5. 分级问题清单（P0–P3）

> 每项包含：涉及 URL、问题原因、证据及检测方式、SEO 潜在影响、建议修复方法、是否需要修改代码。

### P0 — 致命/阻断收录：**无**

未发现任何阻断 Google 抓取或索引的站侧问题。robots、noindex、canonical、状态码、WAF 五项核心检查全部通过。

---


### P1 — 高优先级

#### P1-1　SemrushBot 抓取失败根因不明（站侧无证据）

- **涉及 URL**：全站公开页面（代表测试 `/en/products`、`/en`、robots.txt）
- **问题原因**：站侧无法复现——6 种 SemrushBot UA + HEAD 请求全部 200，robots 明确允许，响应 <1.1s。根因指向 Semrush 账户/抓取配置或站外因素，**具体原因 Unknown**。
- **证据及检测方式**：
  - `curl -A "SemrushBot-xxx"` 逐 UA 请求 `/en/products`：全部 HTTP 200、size=114271
  - `curl -I -A "SemrushBot/7~bl"`：HTTP 200
  - robots.txt 三 UA md5 对比：`96f48c57b0fbd97a8156bc369e4e6a2b`（完全一致）
  - TTFB 计时：0.62–0.67s
- **SEO 潜在影响**：影响 Semrush 工具数据的准确性与 SEO 分析判断；**不影响 Google 实际索引**。
- **建议修复方法**：在 Semrush 后台核对站点验证状态与抓取设置；用 Semrush「Fetch as Bot / URL Inspection」获取具体失败 URL 与状态码；用 Search Console 抓取统计交叉验证。
- **是否需要修改代码**：**否**。

---

### P2 — 中优先级（建议尽快处理）

#### P2-1　产品详情页分类面包屑缺 `/en` 前缀

- **涉及 URL**：全部 116 个产品详情页，如 `/en/products/acrylic-jewelry-display-stand`、`/en/products/cake-acrylic-display-stand`
- **问题原因**：分类面包屑 `href` 写成 `/products/{categorySlug}`，缺 `/en` 前缀，导致点击走 307 中转而非规范直链。
- **证据及检测方式**：线上页面面包屑抓到 `href="/products/acrylic-displays-2"`（抽样 3 个产品页均存在）；源码 `products/[slug]/page.tsx:463`：
  ```
  ? [{ label: categoryTitle, href: `/products/${categorySlug}` }]
  ```
  对比同页第 460–461 行 Home/Products 用的是 `/en`、`/en/products`。
- **SEO 潜在影响**：内链信号经 307 中转后权重传递略打折；分类页少了一条规范锚文本路径；非致命但属规范性问题。
- **建议修复方法**：将该 `href` 改为 `/en/products/${categorySlug}`。
- **是否需要修改代码**：**是**（1 行）。

#### P2-2　Sitemap lastmod 大量伪更新

- **涉及 URL**：175 个 URL 中的 157 个（`/en/products/*`、`/en/projects/*` 等动态页）
- **问题原因**：动态页 lastmod 用 `new Date()` 生成，每次请求 sitemap 都显示「今天更新」，与实际内容更新时间无关。
- **证据及检测方式**：解析 sitemap.xml 得到 175 个 lastmod，其中 157 个为 `2026-12-13`，仅 18 个为真实历史日期；源码 `src/app/sitemap.ts:99` `.map((r) => ({ ...r, url: toLoc(r.url), lastModified: new Date() }))`。
- **SEO 潜在影响**：向 Google 传递错误的「高更新频率」信号，可能浪费抓取预算、稀释真正更新页面的优先级；长期可能降低 sitemap 可信度。
- **建议修复方法**：lastmod 使用数据库真实 `updated_at` 字段；无该字段则删除动态页 lastmod（Google 可忽略），不要写 `new Date()`。
- **是否需要修改代码**：**是**（sitemap.ts 少量改动）。

#### P2-3　产品分类命名误导（9 个防护产品挂在 `acrylic-awards-gifts` 键下）

- **涉及 URL**：`/en/products/protective-products-2`（Protective Products 分类页）及其下 9 个产品详情页，如 `/en/products/acrylic-large-machine-protective-cover`、`/en/products/machine-guard`、`/en/products/sneeze-guard`
- **问题原因**：`catMap["protective-products-2"].oldCats = ["acrylic-awards-gifts"]`——防护产品分类页在数据库里复用了名为「awards-gifts（奖牌礼品）」的分类键。**展示层是正确的**（9 个产品确实被归入 Protective Products 分类页，且全部是防护类产品），但**底层分类键名与内容语义严重错位**：`acrylic-awards-gifts` 下 9 个产品无一例外都是防护罩、安全屏、机器护罩、隔板（protective cover / safety screen / machine guard / sneeze guard / barrier），没有一个是奖牌或礼品；真正的奖杯奖牌在独立的 `acrylic-trophies` 类。
- **证据及检测方式**：源码 `products/[slug]/page.tsx:119-122`；Supabase 查询 `products.category = acrylic-awards-gifts` 返回 9 条，逐条为 `acrylic-large-machine-protective-cover`、`acrylic-waterproof-cover-plate-for-socket`、`acrylic-protective-cover-for-mechanical-equipment`、`protective-cover`、`safety-screen`、`acrylic-barrier`、`protective-shield`、`machine-guard`、`sneeze-guard`。
- **SEO 潜在影响**：这是**数据治理隐患而非当前展示错误**——前台分类页与产品对应正确，产品 JSON-LD 的 `category` 字段经源码映射后也正确输出为 `Protective Products`（线上实测确认），暂不影响索引或用户；但底层错名会在后续新增产品、后台筛选或扩展分类时引入错误归类风险。列为 P2 是因其为易被忽略的结构性隐患，实际影响目前有限。
- **建议修复方法**：将这 9 个产品的数据库 `category` 从 `acrylic-awards-gifts` 更正为语义准确的值（如 `protective-products`），并同步更新 `catMap` 的 `oldCats` 映射，保持前台展示不变。
- **是否需要修改代码**：**是**（数据库分类值 + catMap 映射，需同步）。

---

### P3 — 低优先级（优化项）

#### P3-1　llms.txt 产品数量声明过期

- **涉及 URL**：`https://www.maxcustomacrylics.com/llms.txt`（及所有引用该文案处）
- **问题原因**：硬编码「105 custom acrylic products across nine categories」，实际数据库 116 个产品，差 11 个。
- **证据及检测方式**：`grep` 定位 `src/lib/llms-txt.ts:85` 硬编码 105；Supabase 实测 116；线上 llms.txt 返回该文案。
- **SEO 潜在影响**：影响 AI 搜索引擎/LLM 引用数据的准确性；对传统 Google 索引无直接影响。
- **建议修复方法**：改为动态读取产品数或更新为 116。
- **是否需要修改代码**：**是**（1 处数字）。

#### P3-2　Product JSON-LD 缺 `offers`

- **涉及 URL**：116 个产品详情页（代表 `/en/products/acrylic-jewelry-display-stand`）
- **问题原因**：Product 结构化数据含 name/description/sku/mpn/category/url/image/brand/manufacturer，但无 `offers`（价格/availability）。
- **证据及检测方式**：解析产品页 JSON-LD，`offers: None`、`aggregateRating: None`。
- **SEO 潜在影响**：B2B 询价型站点通常无公开价格，缺 offers 属常见做法，不影响索引；仅失去富摘要（价格/库存）展示机会。
- **建议修复方法**：若有起批价或价格区间可补 `offers`；无公开价格可保持现状。
- **是否需要修改代码**：**可选**。

#### P3-3　5 个产品 Title 超过 60 字符

- **涉及 URL**：
  - `/en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand`（89 字符）
  - `/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack`（77 字符）
  - `/en/products/acrylic-ladder-display-stand-multi-layer-display-stand`（71 字符）
  - `/en/products/acrylic-protective-cover-for-mechanical-equipment`（63 字符）
  - `/en/products/acrylic-waterproof-cover-plate-for-socket`（63 字符）  
    |  |  |  
    | --- | --- |
- **问题原因**：Title = 产品名 + ` | Max Custom Acrylics`，长产品名导致 Title 超 60 字符，SERP 可能被截断。
- **证据及检测方式**：统计 116 个 Title 长度，5 个 >60（平均 47.2，最长 89）。
- **SEO 潜在影响**：轻微——截断可能隐藏品牌后缀或关键词尾段；不影响索引。
- **建议修复方法**：为长名产品配置精简 `metaTitle` 覆盖字段，或调整模板对这些页省略品牌后缀。
- **是否需要修改代码**：**可选**。

#### P3-4　首页博客预览图为装饰性空 ALT

- **涉及 URL**：`/en`（首页博客预览区）
- **问题原因**：`BlogPreview.tsx:31` 的缩略图 `alt=""`。
- **证据及检测方式**：源码检索 `alt=""` 共 3 处，2 处在后台页，1 处在此；该图旁有标题文字链接。
- **SEO 潜在影响**：无——装饰性图片用空 ALT 符合 WCAG 与 SEO 规范，避免读屏重复。
- **建议修复方法**：无需修复；若希望图片搜索收录该缩略图，可补描述性 ALT。
- **是否需要修改代码**：**否**（可选优化）。

---

## 6. 明确标注为 Unknown 的信息

| 项目                               | 状态                 | 原因                                                                       |
| -------------------------------- | ------------------ | ------------------------------------------------------------------------ |
| Google 实际收录页面数 / 索引状态            | **Unknown**        | 需 Google Search Console 覆盖率报告与 URL 检查工具；sitemap 有 URL 和 HTTP 200 均不等于已收录 |
| SemrushBot 抓取失败的真实根因             | **Unknown**        | 站侧无拦截证据，需 Semrush 后台日志确认                                                 |
| Cloudflare / 账户级 WAF 规则          | **Unknown（站侧无迹象）** | 响应头为 Vercel，无 CF 特征；若 Vercel 平台层有账户级防火墙，从站点配置不可见                         |
| 部署环境变量覆盖（NEXT_PUBLIC_SITE_URL 等） | **Unknown**        | 仓库 `.env.local` 未设置；线上验证使用源码默认域名                                         |
| 动态页面未来数量                         | **Unknown**        | 随 Supabase 数据变化；本次快照 2026-12-13                                          |

---

## 7. 与第一阶段审计的衔接说明

- 第一阶段标记的「About 页 JSON-LD 缺 /en」问题，本次确认**已由 `generateBreadcrumbSchema` 自动补前缀修复**，线上正确。
- 第一阶段标记的「产品面包屑缺 /en」问题，本次**再次确认仍存在**（P2-1），并量化到全部 116 个产品页。
- 本次新增发现：sitemap lastmod 伪更新（P2-2）、分类语义错配（P2-3）、llms.txt 数字过期（P3-1）、5 个超长 Title（P3-3）。

---

## 8. 审计方法附录

- **状态码批量检测**：Python `ThreadPoolExecutor(8)` 并发调用 curl（`--ssl-no-revoke`），对 sitemap 175 个 URL 与 32 个特殊路径实测，记录 status / redirect / X-Robots-Tag。
- **多 UA 检测**：Googlebot / Bingbot / SemrushBot 6 变体 / curl，GET + HEAD，对比状态码、响应体 md5、TTFB。
- **内容质量**：Supabase 只读 GET 全量 `products`（116）/ `blog_posts`（18），Python 统计重复、长度、模板前缀、关键词匹配。
- **结构化数据**：线上 HTML 正则提取 `<script type="application/ld+json">`，逐个 `JSON.parse` 并遍历 `@type` 与 URL。
- **ALT / canonical / hreflang / robots meta**：线上 HTML 正则解析 + 源码交叉验证。

---

*本报告基于只读审计生成。未修改任何代码、配置或数据库。所有「Unknown」项均如实标注，未做推测。*
