# 第三批 · 任务二：博客内链审计

> 生成日期：2026-11-28
> 状态：**待审核（未改动任何源码、未执行任何 SQL）**
> 数据来源：Supabase `blog_posts.content` 全量（17 篇，70 条 markdown 链接）+ 本地生产构建渲染 HTML
> 工具：`scripts/batch3-blog-links.py`
> 规则依据：`SEO-RULES.md` §3.1、§3.2、§2.5

---

## 1. 结论先说

| 项 | 实测 |
|---|---|
| 博客文章 | 17 篇 |
| markdown 链接总数 | **70 条** |
| 站内相对链接（`/en/...`） | **67 条** |
| 相对链接（缺前导 `/`） | 1 条（`en/products/custom-acrylic-products`） |
| 站内绝对 URL | 1 条（`https://www.maxcustomacrylics.com/en`） |
| 真外链 | **0 条** ⚠️ |
| 渲染后带 `target="_blank"` 的正文链接 | **70 / 70（100%）** |
| `rel="noopener noreferrer"` | **70 / 70 有** ✅ |
| 内链 <3 条的文章 | **5 篇**（其中 2 篇为 0） |
| 同一文章内重复指向同一 URL | 6 篇 |

**核心问题**：**站内链接全部开新窗口**。全站 67 条站内链接没有一条真外链，
所以「外链开新窗」的规则在这里根本没有用武之地 —— 100% 的 `_blank` 都是误伤。

---

## 2. 机制：两处代码强制 `_blank`

### 2.1 主因 —— 博客正文渲染器写死

`src/app/[locale]/blog/[slug]/page.tsx:122-129`：

```tsx
if (part.startsWith("[")) {
  const m = part.match(/^\[(.+?)\]\((.+?)\)$/);
  if (m) {
    return (
      <a key={...} href={m[2]} target="_blank" rel="noopener noreferrer" className="...">
        {renderInline(m[1], ...)}
      </a>
    );
  }
}
```

这是**唯一的** markdown 链接渲染入口 —— 不区分内链/外链，一律 `_blank`。
本地构建渲染结果已确认：

```html
<a href="/en/services/cnc-machining" target="_blank" rel="noopener noreferrer" class="text-primary-600 ...">
<a href="/en/products/acrylic-displays-2" target="_blank" rel="noopener noreferrer" class="text-primary-600 ...">
```

### 2.2 次因 —— HTML 清洗器重写 `target`/`rel`

`src/lib/sanitize-html.ts:104-112`：

```ts
if (name === "target") { out.push('target="_blank"'); continue; }
if (name === "rel")    { out.push('rel="noopener noreferrer"'); continue; }
```

作用范围：`privacy` / `refund` / `shipping` / `terms` 四个页面对数据库 raw HTML 的渲染
（`src/app/[locale]/{privacy,refund,shipping,terms}/page.tsx:23`）。
**博客页不走这条路径**，所以它不是博客 `_blank` 的成因，但同样属于"一律 `_blank`"的问题，
建议一并修（见 §6）。

### 2.3 站内没有"外链"，`_blank` 规则无从适用

全部 70 条链接里，唯一被识别成"外链"的是
`https://www.maxcustomacrylics.comc/`（域名多一个字母，DNS 失败）——
它既不是外链也不该存在，第二批 SQL 已在阶段 1.3 修掉。

**结论**：博客正文目前**没有任何一条真正的外部链接**（引用标准、引用同行资料、
引用材料厂商等都没有）。这既是 `_blank` 无用的证据，也是一个内容缺口。

---

## 3. 为什么站内链接不该开新窗口

| 理由 | 说明 |
|---|---|
| 用户预期 | 站内链接开新窗，浏览器的返回键不会回到文章，读者会丢失阅读位置 —— 这是公认的可用性反模式 |
| 转化路径 | B2B 采购方的路径是「文章 → 产品页 → 询价表单」。开新窗会让这条链在多标签页里断裂，站内 `/en/contact` 的曝光反而下降 |
| 跳出率 | 新窗口的返回行为不计入原页面的行为数据，文章页跳出率被虚高 |
| 权重传递 | Google 不会因为 `_blank` 传递更多权重，但 `_blank` + 频繁切换会降低站内浏览深度（PageRank 类比里内部链接是主要通道） |
| 无障碍 | 屏幕阅读器用户听到 "链接，在新窗口打开"，但对站内链接这不是期望行为 |

---

## 4. 改动方案（最小改动，只改博客正文渲染器）

### 4.1 改 `src/app/[locale]/blog/[slug]/page.tsx:126`

```tsx
// 站内链接在当前窗口打开；外链开新窗口并加 rel。
// 判据：以 http:// 开头且主机名不是本站 → 外链。
const isExternal = /^https?:\/\//i.test(m[2]) &&
  !/^https?:\/\/(www\.)?maxcustomacrylics\.com/i.test(m[2]);

return (
  <a
    key={`${keyPrefix}-a-${j}`}
    href={m[2]}
    {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    className="text-primary-600 hover:underline font-medium"
  >
    {renderInline(m[1], `${keyPrefix}-a-${j}`)}
  </a>
);
```

**为什么这样判据够用**：
- 站内绝对 URL（`https://www.maxcustomacrylics.com/en`）→ 识别为站内 → 当前窗口 ✅
- 站内相对 URL（`/en/...`）→ 不以 http 开头 → 站内 → 当前窗口 ✅
- 真外链（`https://...`）→ 新窗口 + `rel` ✅
- `mailto:` / `tel:` / `#锚点` → 不以 http 开头 → 当前窗口 ✅（正确）

**`rel="noopener noreferrer"` 的处置**：
- 外链保留 `target="_blank"` + `rel="noopener noreferrer"`（防止 `window.opener` 反向控制）
- 站内链接**不再输出 `rel`** —— 站内链接不需要 `noopener`（不涉及跨窗口），
  `noreferrer` 还会额外丢掉 Referer，对内部流量统计没有价值
- ⚠️ 若站上有任何依赖 Referer 的统计逻辑，去掉 `noreferrer` 前需确认

### 4.2 顺带修 `src/lib/sanitize-html.ts:104-112`

```ts
// 只对外链强制 target=_blank / rel；站内链接保持原样。
```

同样按主机名判据处理。**注意**：这 4 个政策页的 raw HTML 来自数据库，
改 sanitizer 不会改变已存库的内容，只需改渲染逻辑。

### 4.3 明确不碰的地方（任务边界）

> 任务要求「不修改与本任务无关的链接」。以下**本批不动**：

| 位置 | 现状 | 为什么不碰 |
|---|---|---|
| 全站导航 / 页脚 / Header | 已是普通链接（无 `target`） | 符合预期，无需改 |
| `/en/contact` 页的 WhatsApp 等外链 | `target="_blank"` + `rel` | **正确用法**，保持不变 |
| 浮动 WhatsApp 按钮（`wa.me`） | `target="_blank"` + `rel="noopener noreferrer"` | **正确用法**，保持不变 |
| 各页面 CTA 按钮 / 询盘表单入口 | 普通链接 | 保持不变 |
| 案例页 / 产品页的内链 | 本批不涉及（任务三/四另行规划） | 避免与其他任务混在一起 |

---

## 5. 顺带发现的问题（**建议一并处理，但属新增内容，需批准**）

> 以下都不是 `target` 问题，而是**链接质量问题**。它们直接影响内链效果，
> 但会改动正文文字，因此需要单独批准。

### 5.1 5 篇文章内链不足（§2.5 要求 ≥3 条同级博客 + ≥2 条产品）

| 文章 | 内链数 | 备注 |
|---|---|---|
| `acrylic-signs-types-benefits-applications-and-customization-guide` | **0** | 整篇零内链，纯内容孤岛 |
| `developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | **0** | 唯一的 1 条链接是绝对 URL 指向首页 |
| `anti-static-acrylic-board-for-electronics-and-cleanroom-applications` | 2 | 两条都指向同一目标 |
| `cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` | 2 | 两条都指向同一目标 |
| `how-to-choose-acrylic-thickness-for-your-project` | 2 | |

**建议**：按 `internal-link-approved.md` 的 P-006 登记后，为每篇补 3 篇同级博客 + 2 个相关产品，
锚文本用主题词（禁 "read more" / "click here"）。

### 5.2 6 篇文章重复指向同一 URL

| 文章 | 目标 | 次数 | 锚文本 |
|---|---|---|---|
| `cast-vs-extruded-acrylic` | `/en/materials` | **3** | "1.Why acrylic is safer…", "3.How do I choose the right material…", "4.Never use PVC…" |
| `acrylic-sustainability-recycling` | `/en/services/laser-cutting` | 2 | ⚠️ **第二批 SQL 执行后会成为 3 次**（阶段 1.3 把 `.comc` 链接也指向 laser-cutting） |
| `anti-static-acrylic-board-…` | `/en/products/protective-products-2` | 2 | 两条 FAQ 都指向同一产品 |
| `choosing-the-right-acrylic-thickness` | `/en/products/acrylic-displays-2` | 2 | "display stands" 与 "retail displays" 锚文本其实是两个不同意图 |
| `he-complete-guide-to-custom-acrylic-products` | `/en/materials` | 2 | "material" / "6.Is acrylic UV resistant?" |
| `maximizing-roi-custom-acrylic-displays` | `/en/products/acrylic-boxes-2` | 2 | 两条锚文本完全相同（"acrylic boxes"） |

**§3.2 规定「同一页面指向同一目标最多 2 次」** —— `cast-vs-extruded-acrylic` 的 3 次已经超标，
其余 5 篇处于临界。**建议**：把重复指向改成指向不同目标，
顺带把锚文本差异化（"display stands" 和 "retail displays" 本来就该指向不同的分类页）。

### 5.3 锚文本与目标页不匹配（**质量问题，优先级高于 `_blank`**）

这是**任务一 §5 那个大问题的直接后果** —— 落地页的产品名被写错了，锚文本也跟着错。

| 文章 | 锚文本 | 目标 | 目标页实际是什么 | 判定 |
|---|---|---|---|---|
| `acrylic-hot-bending-…` | cosmetic display | `/en/products/brochure-holder` | "Acrylic Display Rack for Electronic Devices" | ❌ 三者互不相干 |
| `the-complete-guide-to-acrylic-polishing-…` | jewelry displays | `/en/products/suggestion-box` | Acrylic Suggestion Box | ❌ 建议盒 ≠ 珠宝展示 |
| `the-complete-guide-to-acrylic-polishing-…` | jewelry stands | `/en/products/acrylic-jewelry-box` | Acrylic Jewelry **Box** | ❌ 盒 ≠ 支架 |
| `the-complete-guide-to-acrylic-polishing-…` | luxury display | `/en/products/brochure-holder` | 同上 | ❌ |
| `the-complete-guide-to-acrylic-polishing-…` | illuminated signage | `/en/products/acrylic-light-box` | Acrylic Light Box | ⚠️ 灯箱 ≠ 发光标识牌 |
| `the-complete-guide-to-acrylic-polishing-…` | cosmetic display | `/en/products/display-stand` | "High End Acrylic Cosmetics Display Rack" | ✅ |
| `everything-you-need-to-know-about-acrylic-display-boxes` | **clear acrylic display box** | `/en/products/colored-acrylic-box` | Colored Acrylic Box | ❌ 锚文本说 clear，目标是有色 |
| `everything-you-need-to-know-about-acrylic-display-boxes` | **custom acrylic display case** | `/en/products/acrylic-jewelry-box` | Acrylic Jewelry Box | ❌ 锚文本说展示柜，目标��珠宝盒 |
| `maximizing-roi-…` / `he-complete-guide-…` / `why-acrylic-is-the-future-…` | display stands | `/en/products/custom-acrylic-products` | **这是分类页**，不是产品 | ❌ 指向类型错 |
| `uv-printing-vs-laser-engraving-…` | light boxes | `/en/products/custom-acrylic-products` | 分类页 | ❌ |
| `the-complete-guide-to-acrylic-polishing-…` | precision parts | `/en/products/precision-instruments` | **该 slug 不存在** | ❌ 死链（第二批 SQL 改为 `/en/products`） |
| `choosing-the-right-acrylic-thickness` | precision transparent instruments | `/en/products/precision-instruments` | **该 slug 不存在** | ❌ 死链（第二批 SQL 已处理） |
| `acrylic-sustainability-recycling` | retail displays | `en/products/custom-acrylic-products` | 缺前导 `/` → 相对路径 → 404 | ❌ 死链（第二批 SQL 阶段 1.2 已修） |
| `acrylic-sustainability-recycling` | 3.Can UV resistant acrylic board be custom fabricate? | `https://www.maxcustomacrylics.comc/` | DNS 失败 | ❌ 死链（第二批 SQL 阶段 1.3 已修） |
| `developing-a-custom-acrylic-map-display-…` | Max Custom Acrylics | `https://www.maxcustomacrylics.com/en` | 站内绝对 URL | ⚠️ 应改为 `/en` |

**汇总**：70 条链接里
- **5 条死链**（第二批 SQL 已覆盖 4 条；`precision-instruments` 2 处 + `custom-acrylic-products` 1 处 + `.comc` 1 处）
- **12 条锚文本↔目标不匹配**（需在任务一 §5 的产品改名确定后统一修）
- **1 条站内绝对 URL**
- **6 篇重复指向同一目标**

---

## 6. 执行后验证

- [ ] 渲染后的博客正文 `<a>`：站内链接**无** `target`；外链**有** `target="_blank" rel="noopener noreferrer"`
- [ ] 全站外链（WhatsApp 按钮、contact 页外链）行为不变
- [ ] 70 条链接的 `href` 全部保持不变（本任务只改 target/rel，不动 href）
- [ ] `tsc --noEmit` 0 error、`next build` 通过
- [ ] 移动端点击站内链接后能用返回键回到文章位置

---

## 7. 风险

| 风险 | 等级 | 缓解 |
|---|---|---|
| 去掉 `noreferrer` 后丢失 Referer | 低 | 站内有 GA 的话 Referer 本来就因 `noreferrer` 全丢；如需统计站内来源，改为只保留 `noopener` |
| 改 sanitizer 影响 4 个政策页的 HTML | 低 | 只改 `target`/`rel` 两个属性，其余白名单逻辑不动；这 4 页当前无内链，改动实际无输出差异 |
| 与任务一 §5 的产品改名耦合 | 中 | 锚文本↔目标不匹配的修复**依赖**产品改名结果，**必须等用户拍板后再执行**，不与本任务的 target/rel 改动混在一起 |
| 用户习惯在新窗口打开 | 低 | 站内链接回到当前窗口是主流做法；如需保留全站新窗体验，可改为只对 `/en/products` 之外的页面开新窗（不推荐） |

---

## 8. 待用户确认

1. 是否同意把博客正文的**全部站内链接改为当前窗口打开**（70 条链接中 67 条受影响）？
2. 是否同意顺带把 `sanitize-html.ts` 的 `target` 改法一起修（4 个政策页）？
3. §5.1–5.3 的链接**质量**问题（补内链、去重复、修锚文本）是否本批执行？
   —— 建议：**§5.1–5.3 单独立项**，因为它们需要改正文文字，
   且 §5.3 依赖任务一 §5 的产品改名结论。
