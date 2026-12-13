# Live Site Audit — maxcustomacrylics.com
**日期**: 2026-12-02
**方法**: 自建爬虫（`scripts/audit-live-crawl.py`），复刻 Ahrefs Site Audit 的检查项，用于在拿不到 Ahrefs 报告时做基线对照
**覆盖**: sitemap 全部 178 个 URL，逐页抓取 + 状态码/跳转链验证
**产出**: `.work/ahrefs/live-crawl/crawl.json`、`summary.json`

---

## 0. 为什么不是 Ahrefs 报告

Ahrefs Site Audit 导出走付费 API 通道；当前手上的 key 是后台 "Generate API key for public endpoints" 生成的**免费公共端点专用 key**（40 字符、无 `ahrefs_` 前缀），实测表现：

| 端点 | 结果 |
|---|---|
| `/v3/public/domain-rating-free` | 200 ✅ |
| `/v3/public/crawler-ips` | 200 ✅ |
| `/v3/site-audit/projects` | **401 ❌** |
| `/v3/site-explorer/domain-rating` | **401 ❌** |

即 key 本身有效，但**只被授权访问 `/v3/public/*`**。Site Audit / Site Explorer 属付费端点，需要工作区正式 API key 且套餐含 API units（Ahrefs 侧从 Lite 档 $129/月起单独计费）。导出按钮因此也不可用。

若日后拿到正式 key，`scripts/ahrefs-audit-fetch.py` 已就绪，可直接拉 `/v3/site-audit/{projects,issues,page-explorer}` 与本报告逐条对照。

---

> ## ⚠️ 本节结论已于 2026-12-03 证伪，请勿据此操作
>
> **apex 域名在境外完全正常，DNS 配置本来是对的，不用改。**
>
> 本节当时只从中国网络测试，`76.76.21.21` 超时；随后用 allorigins 做「境外验证」得到 520，
> 据此断定全球不可达 —— **但 allorigins 这个取样点从当前网络本身就连不通，520 不能作为
> 源站不可达的证据。**
>
> 2026-12-03 用 W3C Nu HTML Checker（真正的境外服务器）复核：抓 apex 首页得到
> 2 errors / 80 infos，与抓 www 完全一致；对照组（不存在的域名）得到 0/0，证明抓失败
> 只会是 0/0。Vercel 官方文档里 `76.76.21.21` 就是 apex 的标准 A 记录值。
>
> 超时只发生在中国网络到该 anycast 地址的路由上，影响面是运营者自己测试，
> 不影响目标市场（美英加澳欧）。完整实测见 `apex-domain-reachability.md`（提交 `d504cd0`）。
>
> **方法教训**：单点代理的 5xx 不能当作源站结论，必须设对照组。

---

## 1. ~~P0 — Apex 域名完全不可达~~ 🔴（已证伪，见上方更正）

**这是本次审计最严重的问题。**

`maxcustomacrylics.com`（无 www）的 A 记录指向 `76.76.21.21`，该 IP **不响应任何 TCP 连接**：

```
http://maxcustomacrylics.com   → 连接超时（21s）
https://maxcustomacrylics.com  → 连接超时（21s）
```

**已排除本地网络因素**：通过外部代理（allorigins，异地服务器）访问 apex 返回 `520`（源站不可达），而同一时刻访问 `www` 返回 **200 + 完整 200KB HTML**。即 apex 是**全球性不可达**，不是本地 ISP 屏蔽。

对照测试：
```
76.76.21.21:443  → 连接超时（任何 Host 头都不通）
76.76.21.22:443  → 308（正常，这是 www 实际用的 IP）
66.33.60.129:443 → 307（正常，www 的另一个 IP）
```

### 影响

1. **Google 首页只有 www 一个版本能抓**。apex 若曾被收录、且 ahrefs/GSC 里有 apex URL，那些 URL 全部返回「无法访问」→ 直接掉出索引
2. **所有外链如果指向 apex，权重无法传递**。外链是最难造的东西，指向一个连不上的域名等于白做
3. **品牌一致性**：任何写着 `maxcustomacrylics.com`（不带 www）的场景（名片、发票、报价单、客户邮件签名、外链锚点）都会打不开
4. 记忆里 [acrylic-b2b-project.md](acrylic-b2b-project.md) 记录"apex 76.76.21.21"是当时的配置——**这个 IP 现在已经不服务本站了**

### 修复

在 Spaceship 的 DNS 里把 apex 的 A 记录改到 www 实际在用的 Vercel IP（`76.76.21.22` 或 `66.33.60.129`），或改用 Vercel 推荐的 apex 配置：

| 类型 | 主机 | 值 |
|---|---|---|
| A | `@` | `76.76.21.22` |
| CNAME | `www` | `cname.vercel-dns.com` |

改完必须确认 apex 能返回 **308 → www**（而不是超时），并且 **apex 与 www 都能解析到同一组 IP**。

> ⚠️ 另注：`www` 与 apex 目前**没有**做统一 301。www → /en 是 307（Next.js i18n 中间件行为，非 SEO 跳转）；apex → www 的 301/308 完全缺失，因为 apex 根本连不上。

---

## 2. P1 — sitemap 里有一条 301 跳转的 URL 🟡

`/en/products/lockable-box` 在 sitemap 中，但它实际 **301 到** `/en/products/acrylic-storage-box`。

```
301  /en/products/lockable-box  →  /en/products/acrylic-storage-box
```

**问题**：sitemap 的定义是"这个 URL 是可索引的规范地址"。放一条跳转 URL 进去，是在告诉 Google "这个也是正式页面"，同时浪费抓取预算，且制造 canonical 与 sitemap 的不一致信号。

**连带问题**：`lockable-box` 和 `acrylic-storage-box` 两个页面渲染出**完全相同的 title、description、canonical、H1、body**（210KB 逐字节同量级）—— 这是 Ahrefs 一定会报的 "Duplicate content"。虽然有 301 兜底，但重复内容本身应从源头消除。

**修复**：从 `src/app/sitemap.ts`（或对应 sitemap 生成逻辑）里过滤掉 `lockable-box` —— 这个 slug 已经在 [batch2-db-migration.sql](acrylic-b2b/SEO-Management/batch2-db-migration.sql) 里从库中删除了，但 sitemap 生成仍会吐出它，说明 sitemap 读的是别处的产品清单或带了兜底逻辑。

---

## 3. P2 — 31 个 title 超长（SEO-RULES 要求 ≤60 字符）

模板追加的 `| Max Custom Acrylics`（24 字符）本身吃掉 40% 预算。

### 项目页（8 个，severity 高——项目页是转化页）

| 页面 | title 长度 |
|---|---|
| `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | 79 |
| `/en/projects/exhibition-stand-acrylic-construction` | 76 |
| `/en/projects/museum-exhibition-acrylic-vitrines` | 74 |
| `/en/projects/corporate-office-acrylic-partitions` | 74 |
| `/en/projects/luxury-hotel-acrylic-feature-wall` | 74 |
| `/en/projects/retail-chain-display-system` | 68 |
| `/en/projects/cosmetics-brand-retail-displays` | 68 |

### 博客页（17 个，最严重）

| 页面 | title 长度 |
|---|---|
| `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` | 117 |
| `/en/blog/uv-resistant-vs-standard-acrylic-difference` | 116 |
| `/en/blog/a-complete-guide-to-acrylic-cutting-methods` | 110 |
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-...` | 110 |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-...` | 111 |
| `/en/blog/the-complete-guide-to-acrylic-polishing-process-...` | 106 |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-...` | 106 |
| `/en/blog/developing-a-custom-acrylic-map-display-...` | 106 |
| 其余 8 个 | 70–100 |

### 产品页（2 个）

- `/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack` — 89
- `/en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand` — 87

**修复方向**：博客 title 应该用短标题（把长尾词移到 H1 和 description 里）。例：
- `Acrylic vs Polycarbonate for Custom Displays` (117 → 44 + 模板)
- `UV-Resistant vs Standard Acrylic` (116 → 32 + 模板)

注意 SEO-RULES §5.2：页面 title **不能自带品牌后缀**（模板会自动加），所以只能在页面主标题部分截断。

---

## 4. P2 — 14 个 meta description 超长（规则 110–160 字符）

| 页面 | 长度 |
|---|---|
| `/en/blog/a-complete-guide-to-acrylic-cutting-methods` | 241 |
| `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` | 237 |
| `/en/products/acrylic-and-wood-trophy` | 222 |
| `/en/blog/acrylic-vs-petg-differences` | 210 |
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-...` | 189 |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-...` | 182 |
| `/en/materials` | 184 |
| `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | 191 |
| `/en/blog/anti-static-acrylic-board-for-electronics-...` | 177 |
| `/en/blog/acrylic-hot-bending-temperature-control-tips-...` | 175 |
| `/en/manufacturing` | 170 |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-...` | 165 |
| `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` | 166 |
| `/en/products/custom-acrylic-display` | 161 |

超长 description 会被 Google 按像素截断，反而丢掉后半段真正的 CTA。

---

## 5. P2 — 13 个页面缺 og:image 🟡

全部是**产品分类页**（12 个）+ `/en/contact` + `/en/quote`：

```
/en/contact  /en/quote  /en/manufacturing
/en/products/acrylic-displays-2   /en/products/acrylic-boxes-2
/en/products/acrylic-signs-2      /en/products/acrylic-trays-shelves
/en/products/protective-products-2 /en/products/acrylic-furniture
/en/products/acrylic-trophies      /en/products/acrylic-accessories
/en/products/custom-acrylic-products /en/products/acrylic-guide-sign
```

**为什么重要**：分类页是链接权重的主要承接页（105 个产品页的父级）。没有 og:image = 社交分享无缩略图、LinkedIn/Slack/微信转发无卡片图，且缺失 og:image 会连带拖累 Twitter Card。

**修复**：SEO-RULES §5.2 要求 og:image 由 `opengraph-image.tsx` 自动提供 —— 这些页面显然没走到那个动态路由。需要在分类页 layout 里显式接上。

---

## 6. P2 — 分类页 slug 体系混乱 🟡

SEO-RULES §5.1 写的是"分类页 slug 用带 `-2` 的既有形式（历史遗留，不要改）"。但实际状态是**一半有、一半没有**：

| 无 `-2` 的 URL | 结果 |
|---|---|
| `/en/products/acrylic-displays` | → 301 → `acrylic-displays-2` ✅ |
| `/en/products/acrylic-boxes` | → 301 → `acrylic-boxes-2` ✅ |
| `/en/products/acrylic-signs` | **404 ❌** |

`acrylic-signs`（无 -2）既不在 sitemap，也**没有 301**，直接 404。而 `acrylic-signs-2` 是在的。这说明历史 301 规则表漏了一条。

**修复**：给 `/en/products/acrylic-signs` 补 301 → `/en/products/acrylic-signs-2`。检查 `legacy-redirects.mjs` 里其他分类页 slug 是否也漏了。

---

## 7. 已确认健康的部分 ✅

这些是 Ahrefs 会报的项目，本次实测全部通过：

| 检查项 | 结果 |
|---|---|
| 状态码 | 178/178 全部 200 ✅ |
| 4xx 页面 | 0 ✅ |
| canonical 存在 | 178/178 ✅ |
| canonical 带 `/en` | 178/178 ✅ |
| 唯一 H1 | 178/178 ✅（无缺失、无重复） |
| meta description 存在 | 178/178 ✅ |
| JSON-LD 存在且可解析 | 178/178 ✅（0 个 `__invalid__`） |
| html lang 属性 | 178/178 ✅ |
| hreflang `en` + `x-default` | 178/178 ✅ |
| 图片 alt 覆盖率 | 全站 0 个缺失 alt ✅（[2026-11-26](acrylic-b2b/SEO-Management/seo-change-log.md) 批次成果保持有效） |
| og:title / og:description / og:url | 178/178 ✅ |
| noindex 泄漏 | 0 ✅（meta robots 与 X-Robots-Tag 均无） |
| robots.txt | 存在，禁 `/en/admin`、`/api` 正确，sitemap 声明正确 ✅ |
| llms.txt | 存在且未误声明为 Sitemap ✅ |

---

## 8. 顺带拿到的免费数据：Ahrefs DR = 0

用 public key 的 `domain-rating-free` 端点拉的（这个端点不消耗 API units）：

| 域名 | Ahrefs DR |
|---|---|
| **maxcustomacrylics.com** | **0.0** |
| seopak.com | 0.0 |
| acrylic-pro.com | 4.6 |
| acrylicdisplay.com | 12.0 |
| trotec.com | 71.0 |

**我们站 DR = 0**，与 [backlink-tracking.md:107](acrylic-b2b/SEO-Management/backlink-tracking.md#L107) 自己记录的"已获得回链 0 条"**完全吻合**。

这不是 bug，是事实：外链还没开始跑出来。DR 0 意味着 Ahrefs 索引里我们几乎没有任何外部链接。

**这直接放大了第 1 节 P0 的杀伤力** —— 一边 DR=0（本来就没有外链权重可传），一边 apex 域名还连不上。**先把 apex 修好，再谈外链**，否则未来拿到的第一批外链如果指向 apex 会全部浪费。

---

## 修复优先级

| 优先级 | 项 | 影响面 | 位置 |
|---|---|---|---|
| **P0** | apex A 记录指向死 IP | 全站（apex URL 全部不可达） | Spaceship DNS |
| **P1** | sitemap 混入 301 URL（lockable-box） | 1 URL | sitemap 生成逻辑 |
| **P1** | lockable-box 与 acrylic-storage-box 内容完全重复 | 2 URL | 库（batch2 已删，待确认） |
| **P2** | 31 个 title 超长 | 31 URL | 各页 metadata |
| **P2** | 14 个 description 超长 | 14 URL | 各页 metadata |
| **P2** | 13 个页面缺 og:image | 13 URL | 分类页 layout |
| **P2** | `/en/products/acrylic-signs` 无 301 直接 404 | 1 URL | legacy-redirects |
| **P3** | 分类页 slug `-2` 体系不统一 | 部分分类页 | SEO-RULES 已定为不改，靠补 301 兜底 |

---

## 复现方式

```bash
python3 scripts/audit-live-crawl.py            # 全量 178 页
python3 scripts/audit-live-crawl.py --limit 20 # 快速抽查
```

输出在 `.work/ahrefs/live-crawl/`（该目录已 gitignore）。
