# Website Architecture — Max Custom Acrylics

> 项目专属 SEO 规则库。所有 SEO 相关的改动必须先对照本文件。
> 最后更新：2026-11-28

---

## 1. 站点基本信息

| 项 | 值 |
|---|---|
| 站点名称 | Max Custom Acrylics |
| 主域名 | `https://www.maxcustomacrylics.com` |
| 语言 | 英语（单语言，`/en` 为强制前缀） |
| 站点类型 | 海外 B2B 独立站 |
| 核心业务 | Custom Acrylic Products Manufacturing（亚克力定制加工） |
| 目标市场 | 美国、英国、加拿大、澳大利亚、欧洲 |
| 部署 | Vercel（GitHub `maxcustomacrylics-ship-it/B2B` 自动部署） |
| 数据层 | Supabase（`products` / `blog_posts` / `case_studies` / `settings` 等表） |
| 邮件 | Resend（询盘通知） |

## 2. 技术栈（已从源码确认）

| 层 | 技术 | 版本 |
|---|---|---|
| 框架 | Next.js **App Router** | 14.2.35 |
| 语言 | TypeScript (strict) | ^5 |
| 样式 | Tailwind CSS | 3.4.19 |
| 国际化 | next-intl（`[locale]` 动态段 + `localePrefix: "always"`） | 4.13.0 |
| 数据库 | Supabase (Postgres + REST) | 2.108.1 |
| 部署 | Vercel | — |

**关键架构约定（写代码前必读）**

- 路由全部位于 `src/app/[locale]/`，URL 形如 `/en/products/{slug}`
- `next-intl` 的 `localePrefix: "always"` 意味着**裸路径（`/products`）会 307 跳到 `/en/products`**
  → **所有内部链接必须直接写 `/en/...`**，否则每次点击多一次跳转，且与 canonical 信号不一致
- `export const dynamic = "force-dynamic"`（多数页面）→ HTML 不被 CDN 缓存
- 服务端数据读写经 `src/lib/data-store.ts`；写库强制使用 `SUPABASE_SERVICE_ROLE_KEY`
- 结构化数据生成器在 `src/lib/schema.ts`，JSON-LD 转义用 `src/lib/jsonld.ts` 的 `safeJsonLd()`
- HTML 净化用 `src/lib/sanitize-html.ts` 的 `sanitizeHtml()`（零依赖，勿引入 isomorphic-dompurify）

## 3. 信息架构

```
/en                                   首页
├── /en/products                      产品总览（9 个分类入口）
│   └── /en/products/{slug}           产品详情（105 个）★ 转化核心
├── /en/projects                      案例列表（6 个）
│   └── /en/projects/{slug}           案例详情
├── /en/services                      加工能力总纲
│   ├── /en/services/laser-cutting        激光切割
│   ├── /en/services/cnc-machining        CNC 加工
│   ├── /en/services/diamond-polishing    钻石抛光
│   ├── /en/services/uv-printing          UV 打印
│   ├── /en/services/bonding-assembly     粘接组装
│   └── /en/services/oem-project-support  品控与项目支持
├── /en/industries/{slug}            行业解决方案（20 个）★ 长尾获客入口
├── /en/custom-solutions             定制方案枢纽
│   ├── /en/custom-solutions/fabrication
│   ├── /en/custom-solutions/industries
│   └── /en/custom-solutions/oem-odm
├── /en/capabilities                 能力总览
├── /en/manufacturing                制造能力（等价于 /en/services）
├── /en/materials                   材料兼容页
├── /en/blog                        博客列表（17 篇）
│   ├── /en/blog/{slug}                 文章详情
│   └── /en/blog/guides/{slug}          采购指南（4 篇）
├── /en/cases                       案例（旧路由，与 /en/projects 重复）
├── /en/about                       关于我们
├── /en/contact                     联系 + 询盘表单
├── /en/quote                       报价计算器 ★ 转化页
└── /en/{privacy,terms,refund,shipping}   法律页

/en/admin/*                         后台（noindex）
```

## 4. 页面类型与 SEO 基线

| 页面类型 | 数量 | 首要目标 | 必需 schema | 首要 CTA |
|---|---|---|---|---|
| 首页 | 1 | 品牌 + 品类覆盖 | Organization, WebSite | Request a Quote |
| 产品分类页 | 9 | 品类长尾词 | ItemList, BreadcrumbList | 浏览产品 |
| **产品详情页** | 105 | **询盘转化** | Product, FAQPage, BreadcrumbList | Get My Quote |
| 加工能力页 | 6 + 1 | 工艺长尾词 | Service, FAQPage, BreadcrumbList | Request a Quote |
| 行业页 | 20 | 行业应用长尾词 | Service/CollectionPage, BreadcrumbList | Request a Quote |
| 案例列表/详情 | 6 | 信任背书 | ItemList / Article, BreadcrumbList | Start Your Project |
| 博客列表/详情 | 17 + 4 | 内容流量 + 内链 | ItemList / Article, FAQPage, BreadcrumbList | Request a Quote |
| 材料页 | 1 | 材料长尾词 | BreadcrumbList, DefinedTerm | Request a Quote |
| 联系/报价页 | 2 | 询盘转化 | ContactPage / BreadcrumbList | 提交表单 |
| 法律页 | 4 | 信任 | WebPage, BreadcrumbList | — |

## 5. 内容数据来源

| 内容 | 来源 | 后台可编辑 |
|---|---|---|
| 产品名称/描述/长描述/specs/图片 | Supabase `products` 表 | ✅ |
| 产品 `applications` 字段 | Supabase（105/105 为空） | ❌ 字段存在但后台无入口 |
| 博客正文/摘要/FAQ | Supabase `blog_posts` 表 | ✅ |
| 案例 client/industry/image | Supabase `case_studies` 表 | ✅ |
| 案例 challenge/solution/results | 同一张表 | ❌ 后台无对应输入框 |
| 行业页全部内容 | `src/data/industry-pages.ts`（代码文件） | ❌ 无后台界面 |
| 服务页全部内容 | `src/app/[locale]/services/*/page.tsx`（硬编码） | ❌ |
| 首页文案 | Supabase `settings` 表 | ✅ |
| 法律页正文 | Supabase `settings` 表 | ✅ |

## 6. 已知架构缺陷（影响 SEO，待修）

| # | 缺陷 | 影响 | 状态 |
|---|---|---|---|
| 1 | 行业页 `featuredProducts` 的 slug 写死且不校验存在性 | 潜在死链 | ⚠️ 待比对线上 105 个 slug |
| 2 | 行业页 `applicationGallery` 是 120 个纯渐变占位块 | 无真实场景图，转化受损 | ⏳ 需素材 |
| 3 | 服务页 6 个页面内容全硬编码（2100-3200 词/页） | 无法运营，后台 Services 是只写不读 | ⏳ 待接线 |
| 4 | 后台 Services 写 ~90 个 settings key，前台零读取 | 用户改后台前台不变 | ⏳ 待接线 |
| 5 | 案例页仅 250-280 词、1 图、2 内链 | 最有价值的内容类型是空壳 | ⏳ 需扩写 |
| 6 | `applications` 字段 105/105 为空 | 场景匹配弱 | ⏳ |
| 7 | `/en/cases` 与 `/en/projects` 重复内容 | 权重分散 | ✅ 已加 301 |
| 8 | `force-dynamic` 全站 | TTFB 1.2-2.3s，零 CDN 缓存 | ⏳ 第 4 批 |
| 9 | 图片未走 next/image | CLS + LCP 慢 | ⏳ 第 4 批 |
| 10 | 16 个 `components/home/` 死组件（约 4900 词） | 好文案闲置 | 低优先 |

---

# Skill: technical-audit

> 触发语："做技术 SEO 体检""检查 meta""检查 schema""检查索引""检查性能""审计网站"

## 审计范围（每次跑全这 7 项）

### 1. 元数据
```bash
for p in /en /en/products /en/blog /en/services /en/materials /en/contact /en/quote; do
  echo "=== $p ==="
  curl -s "https://www.maxcustomacrylics.com$p" | grep -oE '<title>[^<]*|<meta name="description"[^>]*|rel="canonical"[^>]*' | head -5
done
```
检查项：
- title 唯一、≤60 字符、**无重复品牌后缀**
- description 110-160 字符、每页唯一
- canonical = 自身完整 URL（含 `/en`）
- og:image / og:site_name / og:url / og:locale 齐全

### 2. H1 与标题层级
```bash
for p in /en /en/products/acrylic-jewelry-box /en/services/laser-cutting; do
  printf "%-40s h1=" "$p"
  curl -s "https://www.maxcustomacrylics.com$p" | grep -o "<h1" | wc -l
done
```
每个页面必须恰好 1 个 H1。

### 3. 结构化数据
```bash
curl -s "https://www.maxcustomacrylics.com/en/products/acrylic-jewelry-box" \
  | grep -o '"@type":"[^"]*"' | sort -u
```
对照 `SEO-RULES.md` §5.3 的「必需 schema」表。

⚠️ Product schema 红线：禁止 `offers`、禁止 `price:"0"`、禁止伪造 `aggregateRating`。

### 4. 索引与 robots
```bash
curl -s "https://www.maxcustomacrylics.com/robots.txt"
curl -s "https://www.maxcustomacrylics.com/sitemap.xml" | grep -c "<loc>"
```
- 后台页应 `noindex, nofollow`
- robots.txt 要同时禁 `/admin` 和 `/en/admin`

### 5. sitemap 校验
```bash
curl -s "https://www.maxcustomacrylics.com/sitemap.xml" -o /tmp/sm.xml
grep -oE "<loc>[^<]*" /tmp/sm.xml | sed 's|<loc>||' | while read u; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "https://www.maxcustomacrylics.com$u")
  [ "$code" != "200" ] && echo "$code $u"
done
```
全部应为 200。

### 6. 性能
```bash
curl -s -o /dev/null -w "TTFB %{time_starttransfer}s  total %{time_total}s  size %{size_download}B\n" \
  "https://www.maxcustomacrylics.com/en/products/acrylic-jewelry-box"
curl -sI "https://www.maxcustomacrylics.com/en" | grep -iE "cache-control|x-vercel-cache"
```
目标：TTFB < 800ms、Cache-Control 不为 `no-store`。

### 7. 图片
```bash
curl -s "https://www.maxcustomacrylics.com/en/products/acrylic-jewelry-box" \
  | grep -oE '<img[^>]*>' | grep -c 'width='
```
应有 width/height（CLS）、loading="lazy"、走 `/_next/image` 优化器。

## 输出格式

```
## 技术 SEO 体检 — <日期>

| 检查项 | 状态 | 实测值 | 严重度 | 建议 |
|---|---|---|---|---|

### 严重问题
### 中等问题
### 通过项
```

## 严重度判定

| 级别 | 判据 |
|---|---|
| 🔴 严重 | 页面无法索引、canonical 指向错误页、404、schema 违规 |
| 🟠 中 | 缺 schema、title 重复、description 缺失/过长、性能不达标 |
| 🟡 低 | 优化项、可访问性细节 |

## 记录

发现的问题追加到 `seo-change-log.md`；修复后标注上线日期。
