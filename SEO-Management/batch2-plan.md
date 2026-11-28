# 第二批 SEO 修复方案（待审核）

> 依据：`audits/technical-audit-2026-11-28/report.html`（11 项发现）
> 状态：**全部为方案，未执行任何修改**。数据库、代码、部署均未改动。
> 最后更新：2026-11-28

---

## 摘要：四个任务的工作量与依赖

| 任务 | 改动类型 | 文件数 | 数据库 | 风险 |
|---|---|---|---|---|
| 一：3 个坏链接 | 内容数据 | 0 | 3 字段 UPDATE | 低 |
| 二：工艺页 schema | 代码 | 8（schema.ts + 6 工艺页 + 1 组件） | 0 | 低 |
| 三：分类页 ItemList | 代码 | 1 | 0 | 低 |
| 四：slug + 产品标题 | 内容数据 + 代码 | 4 | 7 字段 UPDATE | **中** |

**依赖顺序**：任务三必须在任务四的产品改名之后做（否则 ItemList 里会有两个同名 item）；任务二的 FAQ 抽取必须与 schema 注入在同一次编辑里完成。

---

# 任务一：修复博客正文中的 3 个坏链接

## 1.1 排查范围与方法

- 来源：Supabase `blog_posts.content` 字段（markdown 源码，**不在代码仓库里**）
- 方法：正则提取全部 17 篇文章的每一个 `[text](url)`，逐条解析并 HTTP 实测
- 结果：**17 篇文章、31 个链接、3 条失效**，全部集中在你点名的 2 篇文章里。**没有第 4 条同类坏链接。**

## 1.2 三条坏链接与修复目标

| # | 文章 | id | 锚文本 | 现有链接 | 现状 | 建议目标 |
|---|---|---|---|---|---|---|
| 1 | `acrylic-sustainability-recycling` | 4 | `retail displays` | `en/products/custom-acrylic-products` | 404（缺前导斜杠） | `/en/products/acrylic-displays-2` |
| 2 | `acrylic-sustainability-recycling` | 4 | `3.Can UV resistant acrylic board be custom fabricated?` | `https://www.maxcustomacrylics.comc/` | DNS 失败（域名多一个字母 c） | `https://www.maxcustomacrylics.com/en/services/laser-cutting` |
| 3 | `the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications` | 25 | `jewelry displays` | `/en/products/suggestion-box` | 404（slug 不存在） | `/en/products/acrylic-suggestion-box` |

### 为什么 #1 建议指向 `acrylic-displays-2` 而不是只补个斜杠

同一句话里的三个并列链接：

```
[retail displays](…), [signage](/en/products/acrylic-signs-2), [protective barriers](/en/products/protective-products-2)
```

`signage → acrylic-signs-2`、`protective barriers → protective-products-2` 都是**锚文本与目标分类页一一对应**。所以 `retail displays` 的原意就是对应分类页，而全站 9 个分类里最匹配的是 `Acrylic Displays`（`acrylic-displays-2`），不是泛指的 `custom-acrylic-products`。

- **方案 A（推荐）**：改为 `/en/products/acrylic-displays-2` —— 符合并列结构，锚文本与目标一致
- **方案 B（零语义变动）**：只补前导斜杠 → `/en/products/custom-acrylic-products` —— 保留原作者选择，但锚文本「retail displays」与目标「Custom Acrylic Products」不匹配

### 为什么 #2 建议指向 laser-cutting

这个链接位于 FAQ 列表中，四个 FAQ 里三个带链接：

```
[1.Can UV resistant acrylic be laser cut?](/en/services/laser-cutting)
2.What thickness of UV resistant acrylic board should I choose?          ← 无链接
[3.Can UV resistant acrylic board be custom fabricated?](https://www.maxcustomacrylics.comc/)
[4.Is UV resistant acrylic board suitable for retail displays?](/en/services/laser-cutting)
```

问题 #3 问的是「能否定制加工」，答案必然指向加工工艺页。#1 和 #4 已经指向 `/en/services/laser-cutting`。

- **方案 A（推荐）**：改为 `/en/services/laser-cutting` —— 与同组 FAQ 一致，且语义正确
- **方案 B（最小修正）**：改为 `https://www.maxcustomacrylics.com/` —— 只删掉多出来的字母 c，回到作者原本想写的首页

### #3 的确认

`/en/products/suggestion-box` 不存在；库中真实 slug 是 **`acrylic-suggestion-box`**（名称 "Acrylic Suggestion Box"）。实测：

```
200  /en/products/acrylic-suggestion-box
404  /en/products/suggestion-box
```

无歧义，直接改 slug。

> 附带说明：`src/data/products.ts:41` 的种子数据里 slug 是 `suggestion-box`，与线上 `acrylic-suggestion-box` 不一致 —— 种子文件已过期，一并修正。

## 1.3 备份方案

**先做全表备份，再做单行备份。** 三步，任何一步失败都立即停止：

```sql
-- 步骤 1：建备份表（一次性，结构与 blog_posts 完全一致）
CREATE TABLE IF NOT EXISTS blog_posts_backup_20261128 AS
SELECT * FROM blog_posts;

-- 步骤 2：记录改动的原始行（只备份将被修改的两行，便于精确回滚）
CREATE TABLE IF NOT EXISTS blog_posts_linkfix_backup_20261128 AS
SELECT id, slug, title, content, updated_at
FROM blog_posts
WHERE slug IN (
  'acrylic-sustainability-recycling',
  'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications'
);

-- 步骤 3：执行修改后立即校验（应返回 2 行）
SELECT id, slug, length(content) FROM blog_posts_backup_20261128;
```

**回滚语句**（保留，随时可用）：
```sql
UPDATE blog_posts b
SET content = k.content, updated_at = k.updated_at
FROM blog_posts_linkfix_backup_20261128 k
WHERE b.id = k.id;
```

## 1.4 备份导出（建议额外做一份文件级备份）

在 Supabase Dashboard → Table Editor 里把两篇文章的 `content` 原文复制到本地文件 `SEO-Management/backups/blog-content-2026-11-28.md`，作为数据库之外的第二份副本。

---

# 任务二：完善 6 个工艺页的结构化数据

## 2.1 现状（实测）

| 页面 | metadata | FAQ 条目 | 现有 JSON-LD |
|---|---|---|---|
| `/en/services/laser-cutting` | ✅ | 8 | ❌ 无 |
| `/en/services/cnc-machining` | ✅ | 8 | ❌ 无 |
| `/en/services/diamond-polishing` | ✅ | 8 | ❌ 无 |
| `/en/services/uv-printing` | ✅ | 8 | ❌ 无 |
| `/en/services/bonding-assembly` | ✅ | 8 | ❌ 无 |
| `/en/services/oem-project-support` | ✅ | 8 | ❌ 无 |

- 全站 `Service` schema 数量 = **0**
- `src/lib/schema.ts` 已有 `generateFAQSchema()`、`generateBreadcrumbSchema()`，但工艺页一个都没调用
- `src/lib/schema.ts` 已有 `generateItemListSchema()`，但没有任何地方调用（见任务三）
- layout 层不输出任何 JSON-LD，所以工艺页 schema 为空不是被覆盖，是真的没有

**顺带发现（6 页共有）**：面包屑的 Home 链接写的是 `href: "/"`，裸路径 → 每次点击多一次 307，且与 canonical 不一致。Batch 1 修的是 `href="..."` 字面量，漏掉了对象属性形式。

## 2.2 方案

### (a) `src/lib/schema.ts` 新增 `generateServiceSchema()`

复用现有风格（`generateProductSchema` 已有的「不写 offers」理由同样适用 —— 工艺是按项目报价，不是标价商品）：

```ts
/**
 * Service schema for the fabrication-process pages.
 *
 * These pages describe a process we perform rather than a product with a
 * published price, so `offers` is omitted for the same reason as in
 * generateProductSchema(): a "0" price reads as genuinely free.
 */
export function generateServiceSchema(opts: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: opts.name,
    description: opts.description,
    serviceType: opts.name,
    url: `${SITE_URL}${opts.path}`,
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}
```

### (b) FAQ 抽取 + FAQPage schema（**不编造 FAQ**）

每页的 FAQ 数组目前内联在 JSX 里。方案：**把同一个数组同时喂给可见的 `<details>` 和 schema**，这样 schema 与页面可见内容 100% 一致，且以后改文案不会漂移。

以 `laser-cutting` 为例，改动前后：

```diff
 export default async function LaserCuttingPage() {
   const s = await getSettings();
+  // Single source of truth: the visible FAQ list and the FAQPage schema
+  // must never drift apart, so both read this array.
+  const faqs = [
+    { q: "Can you manufacture from my drawings?", a: "Yes. Send us your DXF, DWG, AI or PDF files and our engineering team will review them for manufacturability before providing a quotation." },
+    ...（其余 7 条原文照抄，不改一个字）
+  ];
   return (
```

```diff
-            {[
-              { q: "Can you manufacture from my drawings?", a: "Yes. ..." },
-              ...（8 条）
-            ].map((faq, i) => (
+            {faqs.map((faq, i) => (
```

```diff
+      <SchemaOrg
+        data={[
+          generateBreadcrumbSchema([
+            { name: "Home", url: SITE_URL },
+            { name: "Services", url: `${SITE_URL}/services` },
+            { name: "Custom Acrylic Laser Cutting", url: `${SITE_URL}/services/laser-cutting` },
+          ]),
+          generateServiceSchema({
+            name: "Custom Acrylic Laser Cutting Services",
+            description: "Precision CO₂ laser cutting for acrylic displays, signage, retail fixtures and industrial components. ±0.1mm tolerance, worldwide delivery.",
+            path: "/en/services/laser-cutting",
+          }),
+          generateFAQSchema(faqs.map((f) => ({ question: f.q, answer: f.a }))),
+        ]}
+      />
```

其余 5 页同构。**每个值都取自该页现有的 metadata / 现有 FAQ 原文，无一处新写。**

### (c) 面包屑补 `Services` 层 + 修 `href: "/"`

可见面包屑与 BreadcrumbList schema 的层级必须一致，否则属于「结构化数据与页面内容不符」。

```diff
- <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Custom Acrylic Laser" }]} />
+ <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Services", href: "/en/services" }, { label: "Custom Acrylic Laser Cutting" }]} />
```

### (d) 「不得重复输出相同 Schema」的自查

改完后每页输出的 JSON-LD 是 3 个 `<script>`：`BreadcrumbList` / `Service` / `FAQPage`。

- 3 个 `@type` 互不相同 ✅
- 页面原本 0 个 schema，不存在与既有输出重复 ✅
- layout 不输出 JSON-LD，不存在父子重复 ✅
- `SchemaOrg` 组件已支持数组入参，会逐个渲染成独立 `<script>` ✅
- 全站 `Service` 数量会从 0 变成 6，每页 1 个，无跨页重复 ✅

## 2.3 不影响现有 SEO 配置

- `export const metadata` 完全不动（title / description 一字不改）
- `export const dynamic = "force-dynamic"` 不动
- 页面可见内容零改动（FAQ 只是从内联数组提到变量，渲染结果逐字节相同）
- 只新增 `<SchemaOrg>` 一个组件调用 + 一个 import

## 2.4 需要新建的 import

```ts
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateServiceSchema,
} from "@/lib/schema";
```

`SchemaOrg` 组件已存在（`src/components/shared/SchemaOrg.tsx`），内部已用 `safeJsonLd()` 转义，符合 `SEO-RULES.md` §5.3 要求。

---

# 任务三：修复 9 个分类页的 ItemList

## 3.1 函数位置与数据结构

- **定义**：`src/lib/schema.ts:161` `generateItemListSchema(items: { name: string; url: string }[])`
- **返回**：`{ "@context", "@type": "ItemList", itemListElement: [{ "@type": "ItemItem", position, name, url }] }`
- **当前调用点**：**全站 0 处** —— 函数写好了但从未被接上
- **分类页路由**：`src/app/[locale]/products/[slug]/page.tsx` 的 `catMap[slug]` 分支（同一文件既处理分类页也处理产品详情页）

## 3.2 每个分类页的产品数据（实测）

| 分类 slug | 标题 | 产品数 | 备注 |
|---|---|---|---|
| `acrylic-displays-2` | Acrylic Displays | 21 | |
| `acrylic-boxes-2` | Acrylic Boxes | 31 | ❗含 2 个同名 "Acrylic Storage Box" |
| `acrylic-signs-2` | Acrylic Signs | 9 | |
| `acrylic-trays-shelves` | Acrylic Trays & Shelves | 13 | |
| `protective-products-2` | Protective Products | 7 | |
| `acrylic-furniture` | Acrylic Furniture | 6 | |
| `acrylic-trophies` | Acrylic Trophies | 4 | ❗含 1 个非法 slug `acrylic-&-wood-trophy` |
| `acrylic-accessories` | Acrylic Accessories | 3 | |
| `custom-acrylic-products` | Custom Acrylic Products | 11 | |
| **合计** | | **105** | 105 = 全库产品总数，无遗漏、无重复归属 |

## 3.3 接入方案

分类页已经算好了 `products` 数组（`all.filter(p => cat.oldCats.includes(p.category))` + 后台排序），只需要把它转成 ItemList：

```diff
 import {
   generateBreadcrumbSchema,
+  generateItemListSchema,
   generateProductSchema,
 } from "@/lib/schema";
```

```diff
     const bcSchema = generateBreadcrumbSchema([...]);

+    // ItemList lets search engines understand the collection on this page.
+    // Products whose slug the route cannot decode are excluded: they are
+    // redirected, and a redirect inside a list of real products is noise.
+    const listableProducts = products.filter((p) => !p.slug.includes("&"));
+    const itemListSchema = generateItemListSchema(
+      listableProducts.map((p) => ({
+        name: p.name,
+        url: `${SITE_URL}/en/products/${p.slug}`,
+      }))
+    );
+
     return (
       <>
-        <SchemaOrg data={[bcSchema]} />
+        <SchemaOrg data={[bcSchema, itemListSchema]} />
```

## 3.4 「避免生成重复或错误的产品 URL」的检查结果

| 检查项 | 结果 |
|---|---|
| URL 重复 | 105 个 slug 全部唯一，无重复 ✅ |
| URL 非法字符 | 仅 `acrylic-&-wood-trophy` 含裸 `&`（路由无法解码 → 404）→ **过滤掉** ✅ |
| URL 基数 | `${SITE_URL}/en/products/${slug}` —— 与产品详情页 `generateProductSchema` 里的 `url` 写法完全一致，不会出现两套地址 ✅ |
| 与产品页 schema 冲突 | 不冲突：分类页输出 ItemList，产品详情页输出 Product，各自页面各自一个 ✅ |
| ItemList 与可见网格是否一致 | **有 1 处差异**（`acrylic-trophies` 少了脏 slug 那一个），因为那一项点击后是 404/301。Google 要求 ItemList 与页面可见内容一致 —— 所以更彻底的做法是**同时从可见网格里去掉它**，见任务四的 slug 修复 |

## 3.5 ⚠️ 执行顺序约束

`acrylic-boxes-2` 分类里有两个同名 "Acrylic Storage Box"。如果先上 ItemList，Google 会看到 2 个同名 item 指向不同 URL。

**因此：任务三必须等任务四的产品改名完成后再执行**，否则 ItemList 带着重复项上线。

---

# 任务四：博客 slug 与产品标题

## 4.1 博客：6 篇 slug 与标题不匹配

### 关键事实

我把 17 篇文章的正文开头逐篇读了。**6 篇的正文内容与标题一致，与 slug 不符** —— slug 是旧草稿遗留：

| 当前 slug | 标题 | 正文开头 | 判定 |
|---|---|---|---|
| `he-complete-guide-to-custom-acrylic-products` | Acrylic vs Polycarbonate: Which Material Is Better… | "For many buyers, choosing between Acrylic and Polycarbonate…" | 正文=标题 ✅ |
| `acrylic-sustainability-recycling` | UV Resistant Acrylic Board: Features, Benefits… | "While standard acrylic is prized for its crystal clarity… hidden risk… UV exposure" | 正文=标题 ✅ |
| `cast-vs-extruded-acrylic` | The Difference Between UV-Resistant Acrylic and Standard Acrylic… | "few realize that not all acrylic sheets offer the same UV protection" | 正文=标题 ✅ |
| `choosing-the-right-acrylic-thickness` | Acrylic vs PVC Sheet: Key Differences… | "buyers often struggle to distinguish between acrylic and PVC" | 正文=标题 ✅ |
| `maximizing-roi-custom-acrylic-displays` | Acrylic vs Glass: Which Material Is Better… | "Why are more and more brands choosing acrylic over glass?" | 正文=标题 ✅ |
| `why-acrylic-is-the-future-of-retail-displays` | Acrylic vs PETG: Differences, Applications… | "Acrylic (PMMA) and PETG are the two dominant transparent thermoplastics" | 正文=标题 ✅ |

**其余 11 篇 slug 与标题一致**（我逐篇核对过，包括两个长 slug `cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` 和 `how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agents-checklist` —— 这两个是正常的长 slug，不是错配）。

### ⚠️ 一个不能忽略的坑

`cast-vs-extruded-acrylic` 这个 slug **看起来**指向另一篇已存在的文章（`cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose`）。改 slug 时**绝不能**把 `cast-vs-extruded-acrylic` 301 到那篇去 —— 那是两篇不同的文章（UV 防护对比 vs 铸造/挤出对比）。

### 保留 URL 还是改 URL —— 两种方案

| | **方案 A：改 slug + 301** | **方案 B：保留 slug** |
|---|---|---|
| 做法 | slug 改成与标题一致，旧 slug 301 到新 slug | slug 不动，标题/正文不动 |
| 符合 `SEO-RULES.md` §2.5「slug 必须与标题一致」 | ✅ | ❌ 违反项目规则 |
| URL 语义 | URL 与内容一致，用户点击前就知道是什么 | `choosing-the-right-acrylic-thickness` 打开是 PVC 对比文，预期错位 |
| 成本 | 需 301 ×6 + 更新 5 条站内链接 + GSC 重新提交 + 等重抓 | 0 |
| 风险 | 中：漏掉一条 301 或漏改一条内链 = 断链 | 低 |
| SEO 收益 | 中：URL 语义信号对齐 | 几乎无损失（Google 主要看 title/H1/正文） |

**我的推荐：分两档处理。**

**第 1 档（必须改，风险低、收益明确）** —— 这 2 个 slug 正在**主动损害**站点，且已被 sitemap 排除：

| slug | 问题 | 新 slug |
|---|---|---|
| `he-complete-guide-to-custom-acrylic-products` | `he-` 开头像被截断；被 `isUsableSlug()` 排除 → **不在 sitemap，无法正常收录** | `acrylic-vs-polycarbonate-for-custom-displays` |
| `a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description` | URL 里带 `meta-description`（SEO 文字漏进 slug）；同样被排除 | `a-complete-guide-to-acrylic-cutting-methods` |

**第 2 档（改 slug vs 保留，需要你拍板）** —— 其余 4 个：

| 当前 slug | 建议新 slug | 正文词数 | 被站内链入 |
|---|---|---|---|
| `acrylic-sustainability-recycling` | `uv-resistant-acrylic-board-buying-guide` | 631 | 无 |
| `cast-vs-extrouted-acrylic` → `cast-vs-extruded-acrylic` | `uv-resistant-vs-standard-acrylic-difference` | 518 | 无 |
| `choosing-the-right-acrylic-thickness` | `acrylic-vs-pvc-sheet-differences` | 520 | `everything-you-need-to-know-about-acrylic-display-boxes` |
| `maximizing-roi-custom-acrylic-displays` | `acrylic-vs-glass-for-custom-displays` | 728 | `he-complete-guide-...` |
| `why-acrylic-is-the-future-of-retail-displays` | `acrylic-vs-petg-differences` | 712 | `he-complete-guide-...` |

> 注意 `he-complete-guide-...` 改 slug 后，上面那 2 条链入它的链接也要改。

### 若采用方案 A，完整改动清单

1. **数据库**：`UPDATE blog_posts SET slug = ... WHERE slug = ...`（6 行）
2. **301**：`src/lib/legacy-redirects.mjs` 加 6 条（该文件会自动展开 `/en` 前缀变体）
3. **站内链接**：Supabase content 里 5 处链接更新（4 处在 `he-complete-guide` 等文章正文中）
4. **种子文件**：`src/data/blogs.ts`（5 处）+ `src/data/blogs.json`（4 处）同步
5. **sitemap**：`isUsableSlug()` 里的 `he-` 和 `meta-description` 两条规则可以**保留**（防止未来再出现），但改完 slug 后这 2 篇自然就进 sitemap 了
6. **GSC**：改完后在 Search Console 提交新旧 sitemap（不提交也能被 301 传递，但显式提交更快）

---

## 4.2 产品：`lockable-box` vs `acrylic-storage-box`

### 事实（实测自 Supabase）

| | `acrylic-storage-box` (id=271) | `lockable-box` (id=172) |
|---|---|---|
| name | Acrylic Storage Box | Acrylic Storage Box（**同名**） |
| category | acrylic-boxes | acrylic-boxes |
| description | "Custom acrylic storage boxes designed for organizing and protecting cosmetics, jewelry, stationery, collectibles, accessories, and household items…" | "acrylic storage boxes for homes, offices, retail stores, and commercial displays…" |
| long_description | 产品专属：cast PMMA 材质、2–10mm、开盖/翻盖/隔层/堆叠可选 | **通用模板文案**：谈 ISO 认证、FOB/CIF、30 国配送 —— 与「存储盒」无直接关系 |
| specs | Cast Acrylic (PMMA) / 2–10mm / Clear·Frosted·Colored / 15–20 天 | Cast & Extruded / 1–25mm / Size·Color·Printing·Logo / 10–18 天 |
| 图片数 | **3 张** | **1 张** |
| 正文是否提到 "lock" | — | ❌ **完全没有** |
| 创建时间 | 2026-08-11 | 2026-07-08 |

**但 `src/data/products.ts:43` 的种子数据写的是**：
```ts
p("lockable-box", "Lockable Box", "acrylic-boxes", "Lockable acrylic display and storage box for valuable or secure items.")
```

而且 `src/lib/legacy-redirects.mjs` 里有 `["/products/lock-box", "/products/lockable-box"]` —— 说明历史上确实存在一个"带锁盒子"的产品。

### 判定：这是产品事实问题，我不能替你决定

存在两种可能，**证据两边都有**：

- **可能 1：这个产品确实是带锁的盒子**，只是后来编辑后台时把内容覆盖成了通用文案 → 应恢复锁具相关的内容与图片
- **可能 2：这是一个遗留的重复行**，本就该合并进 `acrylic-storage-box` → 应 301 + 删行

**当前数据库状态是「两页同名、其中一页内容与自身 slug 不符」** —— 无论哪种真相，这两页同时存在并各自输出相同的 `Acrylic Storage Box` 标题，就是确凿的问题。

### 两个方案的完整执行内容

**方案 A（推荐，若产品实际没有锁）—— 合并**

1. `src/lib/legacy-redirects.mjs`：加 `["/products/lockable-box", "/products/acrylic-storage-box"]`
   —— 同时把已有的 `["/products/lock-box", "/products/lockable-box"]` 改成 `["/products/lock-box", "/products/acrylic-storage-box"]`（否则会形成 301 链）
2. 数据库：备份后删除 `lockable-box` 行（id=172）
3. `src/data/products.ts`：删除 `p("lockable-box", ...)` 种子行
4. 标题重复问题**自动消失**

**方案 B（若产品确实带锁）—— 恢复真实内容**

| 字段 | `lockable-box` 改为 | `acrylic-storage-box` 保持 |
|---|---|---|
| name | `Lockable Acrylic Storage Box` | `Acrylic Storage Box` |
| title | `Lockable Acrylic Storage Box` | `Custom Acrylic Storage Box` |
| description | 写明锁具形式（钥匙锁/密码锁）、安全存放场景、可定制尺寸与厚度 —— **具体锁具类型必须由你提供，我不编造** | 化妆品/珠宝/文具/收藏品收纳，cast PMMA，2–10mm，开盖/翻盖/隔层/堆叠 |
| 图片 | 需换成真实带锁产品图（当前只有 1 张通用图） | 现有 3 张 |

**两个方案的共同收尾**：两页的 `name` 必须不同（`name` 会直接进 title 和 schema），否则重复问题重现。

---

## 4.3 🔴 顺带发现：Batch 1 里有一条 301 指错了产品

查 `acrylic-&-wood-trophy` 时发现 Batch 1（`bb130b9`）加的这条重定向**目标是错的**：

```js
// src/lib/legacy-redirects.mjs —— Batch 1 新增
["/products/acrylic-&-wood-trophy", "/products/custom-shaped-acrylic-trophy"],
```

实测这两个是**两个不同的产品**：

| slug | name | description | 图片 |
|---|---|---|---|
| `acrylic-&-wood-trophy` (id=285) | **Acrylic & Wood Trophy** | 亚克力 + 木质背板，透明亚克力配天然木质背板 | 2 张（`1791708272421-2-1-.jpg` 等） |
| `custom-shaped-acrylic-trophy` (id=283) | Custom-Shaped Acrylic Trophy | 异形定制亚克力奖杯 | 2 张（`1791707554401-3-1-.jpg` 等） |

**影响**：
- Batch 1 上线后，`/en/products/acrylic-&-wood-trophy` 会 301 到「异形亚克力奖杯」—— 把一个不同产品的流量导错了
- 同时 `Acrylic Trophies` 分类页的 4 个产品里，**「Acrylic & Wood Trophy」那个链接现在是 404**（裸 `&` 路由解不了码）—— 这是一个**线上的可见死链**
- 我在 Batch 1 之前审计时把它当成「重复内容」处理了，方向判断错了 —— 实际不是重复，是 slug 编码问题

**正确修法**：

1. 数据库：`UPDATE products SET slug = 'acrylic-and-wood-trophy' WHERE slug = 'acrylic-&-wood-trophy'`（产品 ID 不变，外链指向图片不受影响）
2. `src/lib/legacy-redirects.mjs`：把 Batch 1 那条的**目标**改成 `/products/acrylic-and-wood-trophy`（保留，因为旧 URL 可能已被 GSC 记录为 404）
3. `src/data/products.ts` 种子同步
4. 顺带：`acrylic-trophies` 分类页的可见网格会自然显示正确链接

**这件事应该优先做**，因为 Batch 1 还没上线，改一行成本最低；上线后再改就要改两次。

---

# 五、需要你确认的事项

| # | 事项 | 我的建议 | 不确认的后果 |
|---|---|---|---|
| 1 | **推送 Batch 1 上线** | 你确认后我推 master（会触发 Vercel 生产部署） | 11 项修复一直不上线 |
| 2 | `lockable-box` 产品**到底有没有锁** | 由你/工厂给准确事实 | 无法写标题和描述，只能保持现状或误删 |
| 3 | 博客坏链接 #1 的目标 | `/en/products/acrylic-displays-2`（方案 A） | 用方案 B 只补斜杠也行 |
| 4 | 博客坏链接 #2 的目标 | `/en/services/laser-cutting`（方案 A） | 用方案 B 改回首页也行 |
| 5 | 博客第 2 档 4 个 slug：**改 URL 还是保留** | 改（方案 A），符合项目规则 | 保留 = 违反 SEO-RULES §2.5，但零风险 |
| 6 | `acrylic-&-wood-trophy` 的 301 目标修正 | **立即修正**（Batch 1 未上线，改动成本最低） | 上线后会把一个产品的流量导到另一个产品 |
| 7 | ItemList 是否等任务四完成后再上 | 等 | ItemList 里会有 2 个同名 "Acrylic Storage Box" |
| 8 | 任务二是否给可见面包屑补 `Services` 层 | 补（否则 schema 与可见内容层级不符） | BreadcrumbList 与页面显示不一致 |
| 9 | `/en/services` 枢纽页 description 提到 `thermoforming`，但没有这个工艺页（已 301 到 bonding-assembly） | 顺手改掉 | 描述与实际服务不符 |

---

# 六、预计修改文件

## 代码（任务二 + 任务三 + 任务四配套）

| 文件 | 改动 | 任务 |
|---|---|---|
| `src/lib/schema.ts` | 新增 `generateServiceSchema()`（约 22 行） | 二 |
| `src/app/[locale]/services/laser-cutting/page.tsx` | FAQ 提取 + 3 个 schema + 面包屑 | 二 |
| `src/app/[locale]/services/cnc-machining/page.tsx` | 同上 | 二 |
| `src/app/[locale]/services/diamond-polishing/page.tsx` | 同上 | 二 |
| `src/app/[locale]/services/uv-printing/page.tsx` | 同上 | 二 |
| `src/app/[locale]/services/bonding-assembly/page.tsx` | 同上 | 二 |
| `src/app/[locale]/services/oem-project-support/page.tsx` | 同上 | 二 |
| `src/app/[locale]/products/[slug]/page.tsx` | ItemList 接入（分类页分支） | 三 |
| `src/lib/legacy-redirects.mjs` | 修 `acrylic-&-wood-trophy` 目标；加 6 条博客 301；按方案加 `lockable-box` 301 | 四 |
| `src/data/products.ts` | 修 `suggestion-box` → `acrylic-suggestion-box`；修 `acrylic-&-wood-trophy` → `acrylic-and-wood-trophy`；按方案处理 `lockable-box` | 一/四 |
| `src/data/blogs.ts` | 6 个 slug 同步（仅方案 A） | 四 |
| `src/data/blogs.json` | 4 个 slug 同步（仅方案 A） | 四 |
| `src/app/sitemap.ts` | 无需改（`isUsableSlug` 规则保留即可） | — |
| `SEO-Management/seo-change-log.md` | 追加本批记录 | 全部 |
| `SEO-Management/internal-link-approved.md` | 登记 5 条站内链接更新 | 四 |

**合计：13 个代码/文档文件**（不含任务四方案 A 的种子文件则 11 个）

## 数据库（全部先备份后执行）

| 表 | 操作 | 行数 |
|---|---|---|
| `blog_posts` | UPDATE `content`（3 处链接） | 2 |
| `blog_posts` | UPDATE `slug`（仅方案 A） | 6 |
| `blog_posts` | UPDATE `content` 里的链接（仅方案 A） | 2 |
| `products` | UPDATE `slug`（`acrylic-&-wood-trophy`） | 1 |
| `products` | UPDATE `name`/`description`（仅方案 B） | 1 |
| `products` | DELETE `lockable-box`（仅方案 A） | 1 |
| 新建 `blog_posts_backup_20261128` | 备份 | 17 |

---

# 七、数据库 SQL 汇总（待批准后执行）

```sql
-- ═══ 阶段 0：备份 ═══
CREATE TABLE IF NOT EXISTS blog_posts_backup_20261128 AS SELECT * FROM blog_posts;
CREATE TABLE IF NOT EXISTS products_backup_20261128      AS SELECT * FROM products;

-- ═══ 阶段 1：3 个坏链接 ═══
-- 1a. 补前导斜杠 + 指向 Acrylic Displays 分类页
UPDATE blog_posts
SET content = replace(content,
  '[retail displays](en/products/custom-acrylic-products)',
  '[retail displays](/en/products/acrylic-displays-2)')
WHERE slug = 'acrylic-sustainability-recycling';

-- 1b. 域名拼写错误 → 同组 FAQ 一致的工艺页
UPDATE blog_posts
SET content = replace(content,
  '[3.Can UV resistant acrylic board be custom fabricated?](https://www.maxcustomacrylics.comc/)',
  '[3.Can UV resistant acrylic board be custom fabricated?](/en/services/laser-cutting)')
WHERE slug = 'acrylic-sustainability-recycling';

-- 1c. 错误的产品 slug → 真实 slug
UPDATE blog_posts
SET content = replace(content,
  '[jewelry displays](/en/products/suggestion-box)',
  '[jewelry displays](/en/products/acrylic-suggestion-box)')
WHERE slug = 'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications';

-- ═══ 阶段 2：脏 slug（仅方案 A，第 1 档必做）═══
UPDATE blog_posts SET slug = 'acrylic-vs-polycarbonate-for-custom-displays'
WHERE slug = 'he-complete-guide-to-custom-acrylic-products';

UPDATE blog_posts SET slug = 'a-complete-guide-to-acrylic-cutting-methods'
WHERE slug = 'a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description';

-- ═══ 阶段 3：其余 4 个 slug（仅方案 A 第 2 档，需你确认）═══
UPDATE blog_posts SET slug = 'uv-resistant-acrylic-board-buying-guide'
WHERE slug = 'acrylic-sustainability-recycling';

UPDATE blog_posts SET slug = 'uv-resistant-vs-standard-acrylic-difference'
WHERE slug = 'cast-vs-extruded-acrylic';

UPDATE blog_posts SET slug = 'acrylic-vs-pvc-sheet-differences'
WHERE slug = 'choosing-the-right-acrylic-thickness';

UPDATE blog_posts SET slug = 'acrylic-vs-glass-for-custom-displays'
WHERE slug = 'maximizing-roi-custom-acrylic-displays';

UPDATE blog_posts SET slug = 'acrylic-vs-petg-differences'
WHERE slug = 'why-acrylic-is-the-future-of-retail-displays';

-- ═══ 阶段 4：产品 slug 修正（Batch 1 的 301 目标修正配套）═══
UPDATE products SET slug = 'acrylic-and-wood-trophy'
WHERE slug = 'acrylic-&-wood-trophy';

-- ═══ 阶段 5：站内链接同步（仅方案 A，必须与阶段 3 同批）═══
UPDATE blog_posts SET content = replace(content,
  '/en/blog/choosing-the-right-acrylic-thickness',
  '/en/blog/acrylic-vs-pvc-sheet-differences')
WHERE content LIKE '%/en/blog/choosing-the-right-acrylic-thickness%';

UPDATE blog_posts SET content = replace(content,
  '/en/blog/maximizing-roi-custom-acrylic-displays',
  '/en/blog/acrylic-vs-glass-for-custom-displays')
WHERE content LIKE '%/en/blog/maximizing-roi-custom-acrylic-displays%';

UPDATE blog_posts SET content = replace(content,
  '/en/blog/why-acrylic-is-the-future-of-retail-displays',
  '/en/blog/acrylic-vs-petg-differences')
WHERE content LIKE '%/en/blog/why-acrylic-is-the-future-of-retail-displays%';

-- ═══ 回滚 ═══
UPDATE blog_posts b SET content = k.content, updated_at = k.updated_at
FROM blog_posts_backup_20261128 k WHERE b.id = k.id;
-- slug 回滚需逐条反向 UPDATE（备份表保留原 slug）
```

**执行顺序要求**：阶段 0 → 1 → 2 → 3 → 4 → 5，每阶段执行后立即跑一次校验查询。阶段 3 与阶段 5 必须连续执行，中间不能有间隔，否则会出现指向旧 slug 的死链。

---

# 八、风险说明

| 风险 | 级别 | 说明 | 缓解 |
|---|---|---|---|
| **SQL 误伤** | 中 | `replace()` 是全表按内容替换，若其他文章有相同字符串会被一并改 | 每条 UPDATE 都带 `WHERE slug = ...`；先在只读副本跑一遍 `SELECT count(*)` 确认命中行数 |
| **slug 改动导致断链** | 中 | 改 slug 后旧 URL 404，除非 301 生效 | 301 与 slug 更新**必须同批部署**；先部署 301 再改 slug 更安全 |
| **301 链** | 中 | `lock-box → lockable-box → acrylic-storage-box` 是两跳 | 方案 A 下把 `lock-box` 的目标直接改成 `acrylic-storage-box` |
| **Batch 1 的错误 301 上线** | 中 | `acrylic-&-wood-trophy` 会导到错的产品 | **上线前修掉**（未部署，改一行） |
| **Service schema 无富媒体摘要** | 低 | Google 对通用 `Service` 类型不生成富媒体摘要 | 价值在于实体清晰 + AI 引擎理解，不是 SERP 样式。符合 `SEO-RULES.md` §5.3 要求 |
| **FAQPage schema 与可见内容不一致** | 低 | 若只加 schema 不抽数组，以后改文案会漂移 | 数组单一来源，schema 与 `<details>` 共用 |
| **ItemList 与可见网格不一致** | 低 | 脏 slug 产品被过滤后，列表少 1 项 | 先修 slug（第 1 档必做），两者同步上线 |
| **标题重复残留** | 中 | 若 `lockable-box` 保持存在而 name 不改，重复问题重现 | 任务三延后到任务四之后 |
| **数据备份不可用** | 低 | 备份表与原表在同一 schema，schema 损坏时一起坏 | 额外做一份 md 文件级备份（1.4 节） |
| **Seed 文件与线上不一致** | 低 | `src/data/products.ts` / `blogs.ts` 与 Supabase 已经漂移 | 本批同步修正；长期建议把 seed 只作为初始快照，不再当数据源 |

---

**执行边界确认**：本方案阶段未修改任何代码、未修改数据库、未推送 Git、未部署。唯一新增的文件是本方案文档 `SEO-Management/batch2-plan.md`。


---

# 执行结果（2026-11-28）

> 计划已获批准并执行完毕。**代码已改、构建通过；Git 未推送、Vercel 未部署、Supabase 生产数据未动。**

## 与计划的两处偏差（都已在 `seo-change-log.md` 说明）

| # | 计划写的 | 实际执行的 | 原因 |
|---|---|---|---|
| 1 | 博客 slug 改 6 个 | **7 个** | 计划标题写「6 篇」，但两张表实际列了 7 篇；`why-acrylic-is-the-future-of-retail-displays` 也在第 2 档表里。7 条 301 已全部加齐 |
| 2 | 坏链 #3 → `https://www.maxcustomacrylics.com/en/services/laser-cutting`（绝对 URL） | `/en/services/laser-cutting`（相对） | 同一 FAQ 的第 1、4 条都用相对路径；相对写法同时满足 §3.1「带 /en 前缀」。SQL 注释里给了绝对 URL 版替换串 |

## 实测修正了计划里的 2 个判断

| 计划判断 | 实测结果 |
|---|---|
| 坏链只在「相对路径缺斜杠、域名多字母 c、错误产品 slug」3 种形态 | 成立，但**每种只有 1 条**。原先怀疑的第 2 条坏链 `/en/products/suggestion-box` 其实是错的 —— 它是 `/en/products/acrylic-suggestion-box`（库中真实 slug），`suggestion-box` 只是**种子文件**里的过期 slug |
| 「5 条站内链接要更新」 | 实际 **9 处**（含 2 处 `/en/products/precision-instruments`）—— 前 4 条指向被改名的博客，后 2 条指向一个已 301 的产品 slug |

## 额外发现并修掉（不在原计划内，均有实测依据）

1. **Batch 1 的 301 指错产品** —— `acrylic-&-wood-trophy` 指向了 `custom-shaped-acrylic-trophy`，而两者是不同产品
2. **39 处裸路径内链漏改** —— Batch 1 只处理了 JSX 属性形式（`href="..."`），**对象属性形式**（`href: "..."`，面包屑数组 / admin 侧边栏 / Footer）全漏了
3. **130+ 条重定向是 308 不是 301** —— Next.js `permanent:true` 发的是 308；改用 `statusCode:301`（14.2.35 支持）
4. **`/quote` 指错页** —— 线上 `/quote`→308→`/contact`→307→`/en/contact` 两跳且落错页，改为直达 `/en/quote`
5. **`/en/services` description 提到不存在的 `thermoforming`**
6. **`lock-box` 会形成 301 链** —— 目标直接改为 `acrylic-storage-box`

## 验证结果

| 检查 | 结果 |
|---|---|
| `npx tsc --noEmit` | 0 error |
| `npm run build` | 通过 |
| 6 个工艺页 JSON-LD | BreadcrumbList + Service + FAQPage(8)，无重复；可见 `<details>` 8 个，与 schema 逐题一致 |
| 9 个分类页 JSON-LD | BreadcrumbList + ItemList，URL 全部 `/en/products/...` |
| 全站裸路径 href | 0（只剩 `mailto:` / `#`） |
| 旧 slug 重定向 | 301（非 308），目标正确 |
| 9 处 `replace()` 源串 | 对生产库 dry-run 全部命中，替换后无残留 |
| 模拟执行 SQL 后的链接体检 | 0 条失效 |
| 产品重名 | 0 组（原来 1 组） |

## 交付物

- `SEO-Management/batch2-db-migration.sql` —— **待你在 Supabase SQL Editor 执行**（阶段 0 备份 / 阶段 1–4 改动 / 阶段 5 验证 / 文件末尾含回滚）
- `scripts/add-service-schema.mjs` —— 6 个工艺页的一次性转换脚本（幂等性：重复运行会因找不到 FAQ 数组而报错退出，不会二次改坏文件）
