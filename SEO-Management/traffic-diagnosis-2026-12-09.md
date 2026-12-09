# 为什么流量获取困难 —— 诊断报告

**日期**：2026-12-09
**站点**：www.maxcustomacrylics.com
**方法**：线上实测（sitemap / 状态码 / TTFB / 缓存头 / 内容指纹）+ Ahrefs 免费 DR 端点 + 代码溯源
**结论**：不是单一原因，是四层叠加。但**其中一层是最近才发生的回归，且完全可修** —— 它单独就足以解释大部分收录问题。

---

## 摘要：四层叠加

| 层 | 问题 | 严重度 | 是否新发生 | 可修性 |
|---|---|---|---|---|
| **1 收录层** | **sitemap 只覆盖 1/3 页面，且把最强的页面排除在外** | 🔴 P0 | ✅ 是（12-02 → 12-09 之间） | 改 2 行代码 |
| **2 抓取层** | TTFB 0.7–1.0s，全站 `no-store`，零边缘缓存 | 🟠 P1 | 否 | 中等 |
| **3 权重层** | Ahrefs DR = 0，已获外链 0 条 | 🟠 P1 | 否 | 慢（需长期投入） |
| **4 信号层** | 全站裸路径 307 临时跳转 | 🟡 P2 | 否 | 改中间件 |

**如果只修一件事**：修第 1 层。它是唯一「本该正常、却坏了」的环节。

---

## 0. 先更正我 12-02 的错误结论

[live-audit-2026-12-02.md](live-audit-2026-12-02.md) 里我把「apex 域名不可达」列为 P0，并建议改 DNS。**这个判断是错的。**

- 当时只从中国网络测试，`76.76.21.21` 超时
- 我用 allorigins 做「境外验证」得到 520，据此断定全球不可达 —— **这个取样点本身从当前网络就连不通，520 不能当作源站不可达的证据**
- 后续用 W3C Nu HTML Checker（真正的境外服务器）复核：抓 apex 首页得到 2 errors / 80 infos，与抓 www 完全一致；对照组（不存在的域名）得到 0/0，证明抓失败只会是 0/0
- Vercel 官方文档里 `76.76.21.21` 就是 apex 域名的标准 A 记录值

**结论**：apex 在境外完全正常，DNS 配置本来是对的。超时只发生在中国网络到该 anycast 地址的路由上，影响面是运营者自己测试，**不影响目标市场（美英加澳欧）**。已记于 `apex-domain-reachability.md`（提交 `d504cd0`）。

> 方法教训：单点代理的 5xx 不能当作源站结论，必须有对照组。

---

## 1. 🔴 收录层：sitemap 是用种子数据烘焙的，不是生产库

### 1.1 现象

sitemap 从 12-02 的 **178 条**掉到现在的 **80 条**。但库里的产品没有少 —— 分类页仍渲染出全部产品（`acrylic-boxes-2` 28 个、`acrylic-displays-2` 30 个）。

### 1.2 证据：sitemap 里的产品页 = 种子目录，一模一样

| 项 | 数量 |
|---|---|
| `src/data/products.ts`（种子目录）里的 slug | **35** |
| sitemap 里的产品详情页 | **35** |
| 两者**完全一致**（零差异） | ✅ `seed == sitemap` |

种子目录的 slug 长这样：`display-stand`、`brochure-holder`、`counter-display`、`storage-box`、`logo-sign`、`table-sign`……

**sitemap 里就是这 35 个，一个不多一个不少。**

### 1.3 后果一：85 个真实产品页被踢出 sitemap

这 85 个页面**线上完全正常**（200 OK，2,500+ 词正文），只是不在 sitemap 里：

```
/en/products/acrylic-baseball-display-case      200 · 2547 词 · title 正常
/en/products/acrylic-cosmetic-display-rack      200
/en/products/acrylic-jersey-display-rack        200
/en/products/acrylic-and-wood-trophy            200
... 共 85 个
```

**关键：被踢掉的恰恰是最有流量价值的那批。**

- 留在 sitemap 的 35 个是**短泛词** slug（`display-stand`、`storage-box`）—— 竞争最激烈、转化最泛
- 被踢掉的 85 个是**长尾词** slug（`acrylic-baseball-display-case`、`acrylic-cosmetic-display-rack`）—— 这正是 B2B 采购者会搜的具体词，也是内容最厚实的页面

**sitemap 的覆盖是倒过来的：它宣传最弱的页面，隐藏最强的页面。**

### 1.4 后果二：13 篇博客不在 sitemap

| 项 | 数量 |
|---|---|
| 线上 `/en/blog` 列表渲染的文章 | **18** |
| sitemap 里的博客 | **6** |

缺失的包括 `acrylic-vs-polycarbonate-for-custom-displays`、`a-complete-guide-to-acrylic-cutting-methods`、`uv-printing-vs-laser-engraving-on-acrylic-...` 等 —— 这些是内容最长的对比类长文（title 长度 110+ 字符那批）。

### 1.5 后果三：sitemap 里有 4 个 404

种子目录里有 4 个产品**数据库中不存在**，但被写进了 sitemap：

```
404  /en/products/serving-tray
404  /en/products/jewelry-tray
404  /en/products/cosmetic-tray
404  /en/products/organizer-tray
```

Sitemap 主动向 Google 提交 4 个死链 —— 直接浪费抓取预算，且是 sitemap 质量问题的明确信号。

### 1.6 根因

`src/app/sitemap.ts` **没有 `export const dynamic`**，所以 Next.js 把它当**静态路由**，在**构建时**生成一次然后固化。

实测确认它是静态的：

```
10:53 抓取 → <lastmod>2026-12-09T10:53:16.488Z</lastmod>
10:58 重抓 → <lastmod>2026-12-09T10:53:16.488Z</lastmod>   ← 完全没变
```

而构建时 `getProducts()` 的 Supabase 读取**失败了**，于是走到 [data-store.ts:193](src/lib/data-store.ts#L193) 的兜底：

```ts
// Read local JSON
const fp = path.join(DATA_DIR, "products.json");
try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8")); } catch {}

return seedProducts;          // ← 落到这里：35 条种子数据
```

**兜底是静默的** —— `catch {}` 吞掉错误，返回种子数据，代码完全不知道自己拿到的不是生产数据。Sitemap 就这么被烘焙成了 35 条种子 + 4 条 404。

> 注意：`unstable_cache` 包装（12-08 的数据层缓存）在这里帮了倒忙 —— 缓存的是「兜底后的错误结果」，而且因为 sitemap 是静态的，永远不会重新求值。

### 1.7 修复

**① sitemap 强制动态**（[src/app/sitemap.ts](src/app/sitemap.ts) 顶部）：

```ts
export const dynamic = "force-dynamic";
export const revalidate = 0;
```

**② 让兜底响亮地失败**（[src/lib/data-store.ts](src/lib/data-store.ts)）：

生产环境下 `readProducts()` 拿不到 Supabase 数据时，应该 `throw`，而不是悄悄返回种子数据。否则任何一次数据库抖动都会静默污染 sitemap、首页、分类页。

```ts
if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
  throw new Error("[products] Supabase read failed in production — refusing to serve seed data");
}
return seedProducts;
```

**③ 清理 4 个 404**：把 `serving-tray` / `jewelry-tray` / `cosmetic-tray` / `organizer-tray` 从种子目录删除，或在数据库里补齐这 4 个产品。

**④ 加一道线上校验**（防止再次静默回归）：

```bash
curl -s https://www.maxcustomacrylics.com/sitemap.xml | grep -c "<loc>"
# 期望 ≥ 200（当前 80）
```

### 1.8 预期影响

| 指标 | 现在 | 修复后 |
|---|---|---|
| sitemap 覆盖 | 80 | ~200 |
| 产品页在 sitemap | 35 | 125 |
| 博客在 sitemap | 6 | 18 |
| sitemap 里的 404 | 4 | 0 |

这是 GSC「已发现 - 尚未编入索引」最直接的可修原因 —— 85 个优质页面目前只能靠内链被发现，而内链权重本就不足。

---

## 2. 🟠 抓取层：慢，且零缓存

### 2.1 TTFB 实测（2026-12-09，每页 3 次）

| 页面 | TTFB |
|---|---|
| `/en` | 0.69 – 0.91 s |
| `/en/products` | 0.74 – 0.82 s |
| `/en/products/acrylic-display-stand` | 0.68 – 2.06 s |
| `/en/blog` | 0.71 – 1.10 s |
| `/en/services/cnc-machining` | 0.70 – 1.02 s |

中位约 **0.75 s**。对比 12-08 改造前的 2.29 s 中位 —— 数据层缓存**确实生效了**（快了约 3 倍）。但仍远高于本地实测的 0.05 s。

### 2.2 缓存头：全站禁止缓存

```
Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
X-Vercel-Cache: MISS
Age: 0
```

**每一次 Googlebot 请求都要打到源站 serverless 函数**，重新渲染。Vercel 边缘缓存命中率为 **0%**。

原因：全站 `force-dynamic`（为了让后台改内容立刻可见）。12-08 的改造只缓存了**数据层**（`unstable_cache`），没有解决**HTTP 响应层**。

### 2.3 影响

Googlebot 的抓取预算是按响应速度分配的。0.75 s/页 + 零缓存意味着同样的抓取配额下，能被抓的页面更少。这与第 1 层叠加：**sitemap 已经少了 98 个 URL，剩下的还要在慢速抓取里排队**。

### 2.4 修复方向

内容页（产品 / 博客 / 案例 / 分类）改用 **ISR**（`revalidate: 300` + `revalidateTag`），只有后台页保持 `force-dynamic`：

- 后台改内容 → `revalidateTag` 触发 → 下次请求即生效（与现在体验一致）
- 前台页面 → 边缘缓存命中 → TTFB 从 0.75 s 降到 ~0.1 s

---

## 3. 🟠 权重层：DR 0，零外链

Ahrefs 免费 DR 端点（不消耗 API units）：

| 域名 | Ahrefs DR |
|---|---|
| **maxcustomacrylics.com** | **0.0** |
| seopak.com | 0.0 |
| acrylic-pro.com | 4.6 |
| acrylicdisplay.com | 12.0 |
| trotec.com | 71.0 |

与 [backlink-tracking.md](backlink-tracking.md) 记录的「已获得回链 0 条」完全吻合。12-03 / 12-08 两次复查（606 页 / 642 页逐页核查）仍为 0。

**这是流量困难的基础性原因**：DR 0 意味着 Ahrefs 索引里几乎没有指向本站的外部链接。外链是 B2B 制造业 SEO 最难造、也最决定性的因素 —— 但它是**慢变量**，不能解释「为什么现在这么差」，只能解释「为什么天花板这么低」。

**当前状态**：两轮 outreach 已发（11-30 / 12-02），均无回复、无退信；12-08 的 8 封跟进信已备好但**尚未发送**（需逐条批准）。落地页已为此重写（`/en/materials` 239→1,105 词、`/en/manufacturing` 313→1,329 词）。

> **优先级建议**：先修第 1 层再推外链。外链指向的落地页如果不在 sitemap 里、或者被 307 跳转分散权重，拿到的权重会打折。

---

## 4. 🟡 信号层：全站裸路径 307 临时跳转

`localePrefix: "always"` 让所有不带 `/en` 的路径都跳转：

```
/services/cnc-machining  →  307 Temporary Redirect  →  /en/services/cnc-machining
/products                →  307
/about                   →  307
```

**307 是「临时」跳转**，Google 不会像处理 301 那样合并信号、也不会把权重完全传给目标。搜索结果里已经能看到裸路径被单独索引：

```
https://www.maxcustomacrylics.com/services/cnc-machining    ← 被索引
https://www.maxcustomacrylics.com/services/uv-printing      ← 被索引
```

即同一页面有**两个 URL 被索引**，而 canonical 指向 `/en` 版本 —— 信号不一致。

> 好消息：站内链接本身已全部带 `/en`（实测分类页 / 博客列表的链接均为 `/en/...`），所以 307 只影响**站外或手输**的裸路径。这把影响面缩小了不少。

**修复**：在中间件里把裸路径的 locale 跳转改成 308 Permanent Redirect。

---

## 5. 内容层：结构已去模板化，但有薄页

**好消息**：sitemap 里 35 个产品页的 H2/H3 结构指纹 **31 种 / 35 页，完全重复率 0%** —— 12-02 那批去模板化工作是有效的。

**仍存在的问题**：

| 页面 | 正文词数 |
|---|---|
| `/en/quote` | 31 |
| `/en/custom-solutions` | 81 |
| `/en/contact` | 104 |
| `/en/blog/guides` | 151 |
| `/en/custom-solutions/oem-odm` | 185 |
| `/en/services` | 200 |
| `/en/capabilities` | 204 |
| `/en/projects` | 223 |
| `/en/custom-solutions/fabrication` | 254 |
| `/en/products` | 294 |

这些是**枢纽页**（hub pages），本身词少是正常的，但 `/en/products`（294 词）作为 125 个产品页的父级偏薄。12-08 已把 4 个法律页 `noindex`，处理得当。

---

## 修复优先级

| 优先级 | 项 | 工作量 | 预期收益 |
|---|---|---|---|
| **P0** | sitemap 强制动态 + 禁止生产环境静默兜底 | 改 2 处代码 | 恢复 98 个 URL 进 sitemap |
| **P0** | 清理 4 个 404 种子产品 | 删 4 行 | 消除 sitemap 死链 |
| **P1** | 内容页改 ISR（保留后台 force-dynamic） | 中等 | TTFB 0.75s → ~0.1s，边缘缓存命中 |
| **P1** | 裸路径 307 → 308 | 改中间件 | 合并重复 URL 信号 |
| **P2** | 发出 12-08 的 8 封外链跟进信 | 需逐条批准 | 启动 DR 0 → 1 |
| **P2** | 补 `/en/products` 枢纽页正文 | 写作 | 提升 125 个产品页的父级权重 |

**执行顺序建议**：P0 两项是同一个 commit，改完立刻验证 sitemap 条数从 80 涨到 ~200。这是投入产出比最高的一步。

---

## 复现方式

```bash
# 1. sitemap 覆盖与 404
curl -s https://www.maxcustomacrylics.com/sitemap.xml | grep -c "<loc>"

# 2. sitemap 是否静态（隔 5 分钟抓两次，lastmod 不变即静态）
curl -s https://www.maxcustomacrylics.com/sitemap.xml | grep -o "<lastmod>[^<]*" | head -1

# 3. TTFB 与缓存头
curl -sSI https://www.maxcustomacrylics.com/en | grep -i -E "cache-control|x-vercel-cache"
curl -o /dev/null -w "%{time_starttransfer}\n" https://www.maxcustomacrylics.com/en

# 4. 全量页面审计
python3 scripts/audit-live-crawl.py
```

数据文件：`.work/ahrefs/live-crawl/`、`.work/ahrefs/sm.xml`、`.work/ahrefs/depth.json`（均已 gitignore）
