# Website Pages Inventory — Max Custom Acrylics

> 全站可索引页面清单。用于内链规划、sitemap 核对、覆盖率检查。
> 最后更新：2026-11-28
> 数据来源：源码路由结构 + 线上 Supabase 数据实查（2026-11-26）

---

## 1. 统计概览

| 类型 | 数量 | 是否进 sitemap | 备注 |
|---|---|---|---|
| 首页 | 1 | ✅ | |
| 产品分类页 | 9 | ✅ | slug 带 `-2` 后缀 |
| 产品详情页 | 105 | ✅（过滤后 104） | 1 个 slug 含 `&` 无法路由 |
| 加工能力详情页 | 6 | ✅ | |
| 加工能力总纲 | 1 | ✅ `/en/services` | |
| 案例详情页 | 6 | ✅（`/en/projects/{slug}`） | |
| 案例列表页 | 1 | ✅ | `/en/projects` |
| 博客文章 | 17 | ✅（过滤后 15） | 2 个脏 slug |
| 采购指南 | 4 | ✅（2026-11-28 补入） | `/en/blog/guides/{slug}` |
| 博客列表 | 1 | ✅ | |
| 定制方案页 | 3 | ✅ | 含 hub + 2 子页（industries 子页已下线） |
| 能力总览 | 1 | ✅（2026-11-28 补入） | |
| 制造能力 | 1 | ✅（2026-11-28 补入） | |
| 材料页 | 1 | ✅ | |
| 关于我们 | 1 | ✅ | |
| 联系页 | 1 | ✅ | |
| 报价计算器 | 1 | ✅（2026-11-28 补入） | |
| 法律页 | 4 | ✅ | |
| **合计** | **约 168** | | 2026-11-30 下线 22 个行业相关 URL |

---

## 2. 产品分类页（9 个）

| slug | 标题 | 对应旧 category | 归属产品数 |
|---|---|---|---|
| `/en/products/acrylic-displays-2` | Acrylic Displays | `acrylic-displays` | 21 |
| `/en/products/acrylic-boxes-2` | Acrylic Boxes | `acrylic-boxes` | 31 |
| `/en/products/acrylic-signs-2` | Acrylic Signs | `acrylic-signage` | 9 |
| `/en/products/acrylic-trays-shelves` | Acrylic Trays & Shelves | `acrylic-home-office` | 13 |
| `/en/products/protective-products-2` | Protective Products | `acrylic-awards-gifts` | 7 |
| `/en/products/acrylic-furniture` | Acrylic Furniture | `acrylic-furniture` | 6 |
| `/en/products/acrylic-trophies` | Acrylic Trophies | `acrylic-trophies` | 4 |
| `/en/products/acrylic-accessories` | Acrylic Accessories | `acrylic-accessories` | 3 |
| `/en/products/custom-acrylic-products` | Custom Acrylic Products | `custom-acrylic` | 11 |

> ⚠️ **命名注意**：分类页 slug 带 `-2` 后缀是历史遗留（与产品 slug 撞名后的重命名）。裸 slug（`/en/products/acrylic-boxes`）已 301 到 `-2` 版本。**新增链接一律用带 `-2` 的形式。**

---

## 3. 加工能力页（6 + 1）

| slug | 标题 | 层级 | 内链目标 |
|---|---|---|---|
| `/en/services/laser-cutting` | Laser Cutting | 工艺 | → cnc-machining |
| `/en/services/cnc-machining` | CNC Machining | 工艺 | → laser-cutting |
| `/en/services/diamond-polishing` | Diamond Polishing | 工艺 | → 材料页 |
| `/en/services/uv-printing` | UV Printing | 工艺 | → 材料页 |
| `/en/services/bonding-assembly` | Assembly & Packaging | 工艺 | → 定制方案 |
| `/en/services/oem-project-support` | Quality Control & Project Support | 工艺 | → 所有工艺页 |
| `/en/services` | Custom Acrylic Services | 汇总 | → 6 个子页 |

---

## 4. 行业页（已下线 — 2026-11-30）

原 20 个行业页（`/en/industries/{slug}`）与 `/en/industries`、`/en/custom-solutions/industries`
两个 hub **已整段删除**（`internal-link-approved.md` § A-015）。

删除原因：行业页 `featuredProducts[].slug` 与真实产品 slug 对不上，20 个页面共 120 个产品链接
里 **118 个指向不存在的页面**（98% 死链），点击全是 404。

已收录的 22 个 URL 全部配了 301，指向最接近的存活分类页（见 `src/lib/legacy-redirects.mjs`）：

| 旧 URL | 301 目标 |
|---|---|
| `/en/industries` | `/en/products` |
| `/en/custom-solutions/industries` | `/en/custom-solutions` |
| `/en/industries/retail-display`、`cosmetics-display`、`luxury-retail`、`jewelry-display`、`electronics-industry`、`exhibition-trade-show`、`museum-art-gallery`、`automotive` | `/en/products/acrylic-displays-2` |
| `/en/industries/food-display` | `/en/products/acrylic-trays-shelves` |
| `/en/industries/restaurant-hospitality`、`hotel-hospitality`、`advertising-signage`、`education-schools`、`real-estate` | `/en/products/acrylic-signs-2` |
| `/en/industries/medical-healthcare`、`pharmaceutical`、`industrial-equipment` | `/en/products/protective-products-2` |
| `/en/industries/packaging-branding` | `/en/products/acrylic-boxes-2` |
| `/en/industries/office-corporate` | `/en/products/acrylic-accessories` |
| `/en/industries/custom-gifts` | `/en/products/acrylic-trophies` |

---

## 5. 案例页（6 个）

`/en/projects/{slug}` — 现有 slug：
- `museum-exhibition-acrylic-vitrines`
- `luxury-hotel-acrylic-feature-wall`
- `corporate-office-acrylic-partitions`
- `retail-chain-display-system`
- （另 2 个）

> ⚠️ `/en/cases/*` 是重复路由，2026-11-28 起 301 到 `/en/projects/*`，**新增链接一律用 `/en/projects/`**。

---

## 6. 博客（17 篇 + 4 篇指南）

**文章**（`/en/blog/{slug}`）——注意 2 个脏 slug 已从 sitemap 过滤：
- `he-complete-guide-to-custom-acrylic-products` ⚠️ slug 截断，标题实为 "Acrylic vs Polycarbonate"
- `a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description` ⚠️ "Meta Description" 混入 slug 和标题
- `choosing-the-right-acrylic-thickness` ⚠️ 标题实为 "Acrylic vs PVC Sheet"（slug 与标题不符）

**指南**（`/en/blog/guides/{slug}`）：`buying-guides` / `material-guides` / `design-ideas` / `manufacturing-tips`

---

## 7. 产品详情页（105 个）

字段（Supabase `products` 表）：
`id` `slug` `name` `category` `description` `long_description` `specs`(jsonb) `applications`(jsonb) `images`(jsonb) `featured` `created_at` `updated_at`

**已知脏数据**：
- `slug = "1"` → 已加 301 到 `/en/products/acrylic-shoe-box`
- `slug = "acrylic-&-wood-trophy"` → 含裸 `&`，路由无法解码；已加 301，`getProductBySlug` 增加 decode 归一化

---

## 8. 不可索引页面

| 路径 | 原因 |
|---|---|
| `/en/admin/*` | 后台，已加 `robots: noindex, nofollow` + robots.txt 双保险 |
| `/en/blog` 下的分页参数 | `?page=2` 返回相同内容（分页未实现）|

---

## 9. 页面级检查清单（发布前逐项确认）

每个新页面/改动需确认：

- [ ] 唯一 H1
- [ ] title 唯一、无重复品牌后缀（layout 模板会自动加 `| Max Custom Acrylics`，**页面自己不要再写**）
- [ ] meta description 110-160 字符
- [ ] canonical 指向自身完整 URL（含 `/en`）
- [ ] og:image 存在（由 `opengraph-image.tsx` 自动提供）
- [ ] og:site_name / og:url / og:locale 齐全（用 `buildOpenGraph()` helper）
- [ ] JSON-LD 合法且与可见内容一致
- [ ] 图片有描述性 alt
- [ ] 内部链接带 `/en` 前缀
- [ ] 有指向相关页面的内链（每页 ≥3 条出链）
- [ ] 在 sitemap 中

---

# Skill: seo-context

> 触发语：任何 SEO 相关提问前，先加载此上下文。包括"这个页面 SEO 怎么样""我的站有什么问题""为什么没收录""关键词该选什么"。

## 回答 SEO 问题前必须先加载

1. `SEO-RULES.md` —— 项目 SEO 规则（页面类型要求、锚文本规范、技术 SEO 红线）
2. `SEO-Management/website-architecture.md` —— 架构、技术栈、已知缺陷
3. `SEO-Management/website-pages-inventory.md` —— 页面清单与 URL 速查

## 关键事实速记

| 项 | 值 |
|---|---|
| 框架 | Next.js 14 App Router，`src/app/[locale]/` |
| 语言 | next-intl，`localePrefix: "always"` → **所有链接必须带 `/en`** |
| 路由 | `/en/products/{slug}`、`/en/projects/{slug}`、`/en/services/{slug}`、`/en/blog/{slug}` |
| 数据 | Supabase；页面读 `src/lib/data-store.ts` |
| 部署 | Vercel（GitHub `maxcustomacrylics-ship-it/B2B` 自动部署） |
| 业务 | 亚克力定制加工；小批量灵活（1 件起订）；市场 US/UK/CA/AU/EU |
| 品牌 | Max Custom Acrylics（旧名 AcrylicPro Custom 已统一） |

## 常见问题的答案方向

| 问题 | 方向 |
|---|---|
| "为什么没收录" | 先查 sitemap → 查 canonical → 查 robots → 查内链入链数 |
| "标题怎么写" | 页面只写主体，**不要**加品牌（layout 模板自动加） |
| "该建多少个内链" | 产品页 5+、博客 5、案例 3-5、工艺页 3+、每页入链 ≥1 |
| "能不能加 Product schema" | 可以，但**禁止** `offers` / `price:"0"` / 伪造 `aggregateRating` |
| "为什么分类页排名低" | 检查是否有分类级正文（当前仅 ~150 词）+ ItemList schema |
| "产品页 FAQ 都一样" | 是已知问题（105 页模板化），需差异化，见 `seo-change-log.md` |

## 硬性红线（回答中也要提醒）

- 不得建议伪造 `aggregateRating` 或写 `price: "0"`
- 不得建议购买外链或用 PBN
- 不得建议移除有价值的页面（应改用 301 + canonical）
- 不得建议在 URL 里加关键词参数
- 不得建议自动发邮件或自动提交外链
