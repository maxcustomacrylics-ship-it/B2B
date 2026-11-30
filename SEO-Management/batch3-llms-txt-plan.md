# 第三批 · 任务四：llms.txt 方案

> 生成日期：2026-11-28
> 状态：**待审核（未创建任何文件、未改动任何源码）**
> 规范来源：llms.txt 提案（llmstxt.org，2024-09 提出；v2 于 2026-08 更新）+ 2026 年实测采用数据
> 站点现状：全站 177 个可索引页面；**当前没有任何 llms.txt**

---

## 1. 先说结论

| 项 | 结论 |
|---|---|
| 是否适合做 | **适合做，但预期收益低** |
| 建议 | **做，排在案例页内容扩写之后**；定位为「给 AI 代理的公司能力说明书」，**不是** AI 搜索排名工具 |
| 成本 | 1 个文件、~35 行、零风险、不需要 SQL、不需要部署后改代码 |
| 风险 | 零。`/llms.txt` 在根路径，不带 `/en`，不与现有任何路由冲突 |
| 是否影响 robots.txt / sitemap.xml | **完全不影响**（论证见 §6） |

---

## 2. 2026 年的实测数据（决定做不做的那部分）

这一节是本方案里最该被读完的部分 —— 它决定了**不要把 llms.txt 当成 SEO 杠杆**。

### 2.1 发布量在暴涨

| 来源 | 数字 | 时间 |
|---|---|---|
| BuiltWith | **1460 万**个站点有 llms.txt（一年前 84.4 万，涨约 17 倍） | 2026-10 |
| Originality.ai（300 万站点追踪） | 4,088 → 36,120（8.8 倍） | 2025-06 → 2026-05 |
| SE Ranking（约 30 万域名） | 10.13% 采用率 | 2026-05 |
| Ahrefs（13.7 万客户域名） | 28%（用户偏技术，是上限值） | — |
| Sistrix（全部站点） | < 0.005% | 2025-11 |

### 2.2 但读取量接近于零

| 来源 | 数字 | 时间 |
|---|---|---|
| **Ahrefs** | **97% 的有效 llms.txt 文件零请求**；被请求的 3% 里，**AI 搜索/检索爬虫只占 1.1%**（其余是 SEO 审计工具和不明爬虫） | 2026-05 |
| Limy（5 亿+ AI 爬虫访问日志，90 天） | 针对 `/llms.txt` 的请求仅 **~408 次**；GPTBot、ClaudeBot、PerplexityBot、Google-Extended **都直接抓 HTML** | — |
| wislr.com（48 天日志） | 12,099 次 AI 爬虫请求，**llms.txt 为 0** | — |
| EZY Research（83 个测试站，12 周） | OpenAI 爬虫抓 llms.txt **7 次** vs 抓 robots.txt **3,990 次** | — |
| 会被抓到的爬虫分布 | GPTBot 4.51%、ClaudeBot 0.8%、OAI-SearchBot 0.74%；**AI agents 类合计 10.5%** | — |

### 2.3 Google 明确不用

- Google AI features 官方指引（2026-05/06 更新）：
  *"You don't need to create new machine readable files, AI text files, markup, or Markdown to
  appear in Google Search (including its generative AI capabilities), as Google Search itself
  doesn't use them."* —— **既不会伤害，也不会帮助**
- Gary Illyes（Search Central Deep Dive, 2025-07）："Google doesn't support LLMs.txt and isn't planning to."
- John Mueller："目前没有任何 AI 系统使用 llms.txt"，并把它与已死的 **meta keywords** 标签类比
- Lighthouse 13.3 加了可选的 llms.txt 审计项，但**缺失时判定为 "not applicable"**（不扣分）
- Google 反而在推 **WebMCP**

### 2.4 与 AI 引用无相关性

| 来源 | 结论 |
|---|---|
| SE Ranking（30 万域名） | 与 AI 引用频次**无相关性**；把 llms.txt 这个变量**移除后模型准确率反而提升** |
| ALLMO.ai | 94,614 条被引用 URL 中，只有 **1 条**所在站点有 llms.txt（<0.002%） |
| ~5 万 URL 的 AI 引用样本 | **零**个 llms.txt |
| Wise Hustlers | llms.txt 出现在 <0.002% 的 AI 引用中 |

### 2.5 唯一站得住脚的用例

**面向编码代理的开发者文档。** Cloudflare 实测：HTML 16,180 tokens vs. Markdown 3,150 tokens
（省约 80%）。消费方集中在 Mintlify 等文档平台 —— 那里 `llms-full.txt` 被抓得比 `llms.txt` 还多。

### 2.6 对本站的判断

Max Custom Acrylics 是 **B2B 亚克力定制制造站**，不是开发者文档站。

| 论据 | 方向 |
|---|---|
| 主要流量来自 Google 自然搜索（B2B 采购方主动搜索 "custom acrylic manufacturer"） | llms.txt 对 Google 无效 → 中性 |
| 站点的 AI 可见性来源是结构化数据 + 可引用的正文 | 第二批已补完 schema；**案例页 265 词才是真正的瓶颈** → llms.txt 优先级低 |
| 爬虫访问已是开放的（robots.txt `Allow: /`），GPTBot/ClaudeBot 可直接抓 HTML | 真正的杠杆已经开着 → llms.txt 是锦上添花 |
| 但采购方也可能让 AI 代理"调研一家亚克力供应商" | 这时一份精炼的 llms.txt 能让代理**少抓几十个页面**就理解公司能做什么 → **这才是本站的合理用途** |

**因此建议**：做，但把它写成一份**结构化的公司能力说明书**，
让 AI 代理（或采购方自己用 AI 读）30 秒内明白"这家公司做什么、能做什么、怎么询价"。
**不要指望它带来排名或引用。**

---

## 3. 规范格式（llms.txt v2）

```
# Title              ← 唯一必须项，全文只能有一个 H1
> Blockquote summary ← 紧跟 H1 的一段话摘要
（可选散文段落，不能再带标题）
## Section           ← 零个或多个 H2 分节
- [Link title](url): optional notes   ← 链接列表项，描述可选但强烈建议
## Optional          ← 保留的 H2，工具在上下文紧张时优先丢弃
```

要点：
- 路径：**站点根目录 `/llms.txt`**（v2 允许放在任意路径并覆盖其下的页面）
- 编码 UTF-8；`Content-Type: text/plain; charset=utf-8` 或 `text/markdown; charset=utf-8`；HTTP 200
- ⚠️ **常见陷阱**：catch-all 路由返回 404 页 / 首页的 HTML 却带 200 —— 看起来正常，实际无用。
  本站用 `public/llms.txt` 静态文件，不存在这个风险
- `llms-full.txt` **不是原始提案的一部分**，是文档平台（Mintlify）的惯例，
  内容是全站 Markdown 拼接 —— 本站**本批不做**（见 §7）

---

## 4. 站点现状核查（决定文件放哪、怎么放）

| 检查项 | 结果 |
|---|---|
| 已存在 llms.txt？ | ❌ 无（`public/llms.txt` 与根目录都没有） |
| `src/app/` 下有 route handler？ | ❌ 无 |
| middleware 会不会拦 `/llms.txt`？ | ✅ **不会**。`src/proxy.ts:41-48` 的 matcher 是 `"/((?!api|_next|_vercel|.*\\..*).*)"` —— 排除一切含 `.` 的路径，`llms.txt` 正好被排除 |
| 会不会被 locale 重定向？ | ❌ 不会。`localePrefix: "always"` 的重定向只在 middleware 里发生，`/llms.txt` 不经过它 |
| `public/` 静态文件能正常服务吗？ | ✅ 能。`public/robots.txt` 已经这样工作（本地构建实测返回 200 + 正确内容） |
| 和 sitemap.xml 冲突吗？ | ❌ 不冲突。sitemap 由 `src/app/sitemap.ts` 生成，`/sitemap.xml` 是另一个独立路径 |

---

## 5. 内容设计

### 5.1 选页原则（**不无差别塞**）

| 原则 | 具体做法 |
|---|---|
| **只放"能回答采购方问题"的页面** | 一个 AI 代理读完这份文件，应该能回答：我们做什么 / 能做哪些工艺 / 有什么产品 / 服务哪些行业 / 有哪些实证案例 / 怎么询价 |
| **用分类页代表 105 个产品页** | 9 个分类页覆盖全部 105 个产品，不需要逐个列产品 |
| **案例页全放** | 6 个案例页是全站最强的 E-E-A-T 证据，且只有 6 个，全放不算"塞" |
| **行业页只放 8 个** | 20 个行业页里选覆盖面最高的 8 个，其余靠 sitemap 发现 |
| **博客不放单篇** | 17 篇文章对"公司能做什么"这个问题没有增量，只放博客列表页 + 4 个指南 |
| **不放** | 4 个法律/政策页（privacy/terms/refund/shipping）、全部 105 个产品页、全部 17 篇文章、12 个行业页、`/en/admin`、任何 301 目标 URL |

**总计 34 条链接**，覆盖全站 177 个页面的 **19%** —— 是一份**索引**，不是一份镜像。

### 5.2 文件内容草案

> 放在 `public/llms.txt`。下面每一个 URL **均已实测存在**（本地构建 200 / sitemap 收录）。

```markdown
# Max Custom Acrylics

> Max Custom Acrylics is a custom acrylic products manufacturer in Guangzhou, China.
> We fabricate acrylic products to customer drawings and specifications — laser cutting,
> CNC machining, bonding, diamond edge polishing, UV printing and assembly — with
> flexible MOQ from 1 piece and detailed quotes within 24 hours. We supply retail,
> commercial, hospitality, museum, medical and industrial buyers in the US, UK,
> Canada, Australia and Europe.

## Company

- [About us](https://www.maxcustomacrylics.com/en/about): who we are, 15+ years of acrylic fabrication, factory and quality capability
- [Manufacturing capabilities](https://www.maxcustomacrylics.com/en/manufacturing): equipment, workflow and which processes we run in-house
- [Materials and compatibility](https://www.maxcustomacrylics.com/en/materials): cast vs. extruded acrylic, grades, thickness range, and where acrylic is not suitable
- [Request a quote](https://www.maxcustomacrylics.com/en/contact): send drawings or photos and receive a detailed proposal within 24 hours
- [Cost estimator](https://www.maxcustomacrylics.com/en/quote): estimate acrylic board and product costs before committing to an order

## Capabilities

- [Laser cutting](https://www.maxcustomacrylics.com/en/services/laser-cutting): tolerances, sheet thickness limits, common design errors and file preparation
- [CNC machining](https://www.maxcustomacrylics.com/en/services/cnc-machining): multi-axis machining, contouring, beveling, drilling and tapping for 3D acrylic parts
- [Diamond edge polishing](https://www.maxcustomacrylics.com/en/services/diamond-polishing): glass-like transparent edge finish for cut acrylic
- [UV printing](https://www.maxcustomacrylics.com/en/services/uv-printing): CMYK plus white ink flatbed printing up to 2.5m x 1.3m with instant curing
- [Bonding and assembly](https://www.maxcustomacrylics.com/en/services/bonding-assembly): solvent bonding, mechanical fixing, hardware integration and export-ready packaging
- [Quality control and OEM support](https://www.maxcustomacrylics.com/en/services/oem-project-support): incoming material checks, in-process inspection and documented final QC

## Products

- [All products](https://www.maxcustomacrylics.com/en/products): 105 custom acrylic products across nine categories, all made to size
- [Custom acrylic products](https://www.maxcustomacrylics.com/en/products/custom-acrylic-products): fully custom manufacturing from drawings or idea to finished part
- [Acrylic displays](https://www.maxcustomacrylics.com/en/products/acrylic-displays-2): retail display stands, risers, showcases and branded fixtures
- [Acrylic boxes](https://www.maxcustomacrylics.com/en/products/acrylic-boxes-2): jewelry boxes, gift boxes, display cases and bespoke enclosures
- [Acrylic signs](https://www.maxcustomacrylics.com/en/products/acrylic-signs-2): logo panels, wayfinding, room numbers and directional signage
- [Acrylic trays and shelves](https://www.maxcustomacrylics.com/en/products/acrylic-trays-shelves): cut-to-size trays, risers and wall shelves
- [Protective products](https://www.maxcustomacrylics.com/en/products/protective-products-2): machine guards, equipment covers and inspection windows
- [Acrylic furniture](https://www.maxcustomacrylics.com/en/products/acrylic-furniture): tables, chairs, shelving and decorative pieces made to your dimensions
- [Acrylic trophies](https://www.maxcustomacrylics.com/en/products/acrylic-trophies): plaques and recognition awards, engraved, printed or metal-edged
- [Acrylic accessories](https://www.maxcustomacrylics.com/en/products/acrylic-accessories): stands, holders, organizers and decorative accents

## Industries

- [Retail display](https://www.maxcustomacrylics.com/en/industries/retail-display): POP displays, counter units and modular store fixture systems
- [Cosmetics display](https://www.maxcustomacrylics.com/en/industries/cosmetics-display): testers, counter units and organizers for beauty brands
- [Jewelry display](https://www.maxcustomacrylics.com/en/industries/jewelry-display): ring boxes, busts, trays and watch stands with polished edges
- [Exhibition and trade show](https://www.maxcustomacrylics.com/en/industries/exhibition-trade-show): portable stands, product showcases and flat-packed booth fixtures
- [Museum and art gallery](https://www.maxcustomacrylics.com/en/industries/museum-art-gallery): conservation-grade vitrines, display windows and specimen cases
- [Medical and healthcare](https://www.maxcustomacrylics.com/en/industries/medical-healthcare): protective barriers, equipment covers and signage
- [Electronics industry](https://www.maxcustomacrylics.com/en/industries/electronics-industry): display racks, covers and CNC-machined enclosures
- [Hotel and hospitality](https://www.maxcustomacrylics.com/en/industries/hotel-hospitality): room signage, amenity trays and reception displays

## Project case studies

- [Nationwide retail chain display system](https://www.maxcustomacrylics.com/en/projects/retail-chain-display-system): modular acrylic display system rolled out to 200+ retail locations across 5 countries
- [Museum exhibition vitrines](https://www.maxcustomacrylics.com/en/projects/museum-exhibition-acrylic-vitrines): 40 conservation-grade acrylic vitrines with UV filtering and sealed base compartments
- [Hotel lobby acrylic feature wall](https://www.maxcustomacrylics.com/en/projects/luxury-hotel-acrylic-feature-wall): 12m x 4m backlit wall of 24 CNC-cut fire-rated acrylic panels
- [Office acrylic partitions](https://www.maxcustomacrylics.com/en/projects/corporate-office-acrylic-partitions): frosted partitions, etched branding and acoustic panels for a 5,000 sqm headquarters
- [Cosmetics retail display program](https://www.maxcustomacrylics.com/en/projects/cosmetics-brand-retail-displays): modular display system with LED channels and interchangeable graphic panels for 30 markets
- [Trade show exhibition stand](https://www.maxcustomacrylics.com/en/projects/exhibition-stand-acrylic-construction): reusable flat-packing stand with backlit acrylic panels and wheeled cases

## Guides

- [Insights blog](https://www.maxcustomacrylics.com/en/blog): acrylic sourcing, material comparison and fabrication guides
- [Sourcing guides](https://www.maxcustomacrylics.com/en/blog/guides/buying-guides): what to check when comparing acrylic suppliers and quotes
- [Material guides](https://www.maxcustomacrylics.com/en/blog/guides/material-guides): acrylic grades, cast vs. extruded sheet and thickness selection
- [Manufacturing tips](https://www.maxcustomacrylics.com/en/blog/guides/manufacturing-tips): nesting, tooling, polishing, bonding and quality checks that reduce rejects
- [Design ideas](https://www.maxcustomacrylics.com/en/blog/guides/design-ideas): application concepts across retail, packaging, signage and exhibition

## Optional

- [Custom solutions](https://www.maxcustomacrylics.com/en/custom-solutions): OEM, ODM and fabrication routes for custom acrylic projects
```

### 5.3 每个链接都带描述的理由

规范里 `- [title](url): notes` 的 `notes` 是**可选**的，但实测中解析器在缺少它时会丢失语义上下文
（只拿到 URL 和标题）。而且**描述本身就是给 AI 读的语义锚点** ——
它告诉代理这一页能回答什么问题。**本文件里没有一条链接是不带描述的。**

### 5.4 刻意不写的内容

| 没写 | 原因 |
|---|---|
| "15+ years" 之外的规模数字 | 组织级主张已存在于页面（`messages/en.json` 的 `organizationDescription`），不额外放大 |
| 客户名称 | 案例页的 `client` 字段正在核实中（任务三 §4），且公开展示客户名需确认授权 —— **不在此处暴露** |
| 价格 / MOQ 具体数字 | 各产品 MOQ 不同（Flexible / 30 pieces / 50 pieces…），写在总览里会误导 |
| 任何 `307`/`301` 目标 URL | 链接目标不得已 301（§3.1 第 5 条） |

---

## 6. 「不影响现有 robots.txt 和 sitemap.xml」的证明

### 6.1 路径层面完全隔离

| 文件 | 服务路径 | 来源 |
|---|---|---|
| `public/llms.txt`（**新增**） | `/llms.txt` | 静态文件 |
| `public/robots.txt`（已存在） | `/robots.txt` | 静态文件 |
| `src/app/sitemap.ts`（已存在） | `/sitemap.xml` | metadata route |

三个路径互不相同、互不覆盖。**新增 `public/llms.txt` 不修改任何一个现有文件。**

### 6.2 middleware 不会介入

`src/proxy.ts:41-48`：

```ts
export const config = {
  matcher: [
    "/((?!api|_next|_vercel|.*\\..*).*)",   // ← 排除一切含 "." 的路径
    "/",
  ],
};
```

`llms.txt` 含 `.`，被 `.*\\..*` 排除 → **不经过 middleware** → 不会 locale 重定向、不会加任何 header。

### 6.3 不会进入 sitemap

`src/app/sitemap.ts` 的 URL 列表是**显式枚举**的（不是扫目录），新增静态文件不会出现在里面。
`llms.txt` 不需要进 sitemap（它不是 HTML 页面）。

### 6.4 ⚠️ 顺带发现：robots.txt 目前有两个来源，且线上生效的是较弱的那份

| 文件 | 加入时间 | 内容 | 线上生效？ |
|---|---|---|---|
| `src/app/robots.ts`（metadata route） | **初始提交 `2f72ab9`** | `Disallow: /api/`、`/_next/`、`/admin/` | ✅ **是**（线上实测返回这份） |
| `public/robots.txt`（静态文件） | `0b9a14f`（**第一批，未推送**） | `Disallow: /admin`、`/en/admin`、`/api`、`/en/api` | ❌ 尚未上线 |

**两个文件同时存在是隐患**（改哪个生效不确定）。而且现网那份**挡不住后台**：

```
线上 robots.txt:  Disallow: /admin/      ← 带尾斜杠，且不含 /en 前缀
实测:              GET /en/admin  →  200    ← 后台可被爬虫抓取
```

`src/app/[locale]/admin/` 下有 `about` / `blogs` / `cases` / `guides` 等页面。
第一批新增的 `public/robots.txt` 已经正确处理了（同时禁 `/admin` 和 `/en/admin`），
**部署后会一并修复**。但两个文件应当只留一个。

**建议**：
1. **删除 `src/app/robots.ts`**，只保留 `public/robots.txt`（本地构建已实测静态文件优先）
2. 部署后验证 `curl https://www.maxcustomacrylics.com/robots.txt` 返回的是
   带 `/en/admin` 的那份
3. 顺带确认 `public/llms.txt` 与 `public/robots.txt` 都能 200

> ⚠️ 这一条需要用户确认后再动 —— 属于「删除现有文件」，
> 与 SEO-RULES §0 的「不得删除现有网站文件」边界相关，故**本批只提出，不执行**。

---

## 7. 不做 `llms-full.txt` 的理由

| 论据 | 说明 |
|---|---|
| 不是原始提案的一部分 | 是 Mintlify 等文档平台的惯例 |
| 实测抓取更少 | Ahrefs 数据里 `llms-full.txt` 的抓取集中在文档站，制造站没有读者 |
| 成本极高 | 需要把 105 个产品页 + 17 篇文章 + 6 个案例页导出为 Markdown 并拼接，维护成本大、极易与线上内容漂移 |
| 体量风险 | 校验器对 >500 KB / >5 MB 会报警；本站全站文本拼接后体量不小 |
| 与本批约束冲突 | 需要为每个页面生成 .md 副本 → 属于大规模新增文件 |

**建议**：本批**只做 `llms.txt`**。若将来站点加了真正的开发者文档（API 文档、CAD 下载规范、材质数据表），
再补 `llms-full.txt` —— 那才是它的正确场景。

**同样不做** `.md` 页面副本（v2 规范的新特性）—— 105 个产品页各生成一个 `.md` 的成本与收益完全不成比例。

---

## 8. 预期改动文件清单（**待批准后执行**）

| 文件 | 改动 | 新增/修改 |
|---|---|---|
| `public/llms.txt` | 新建，内容见 §5.2 | 新增 1 个文件 |
| `src/app/robots.ts` | **删除**（与 `public/robots.txt` 二选一）—— **需用户确认** | ⚠️ 删除现有文件 |

**不需要**：改任何 `.tsx`、不需要 SQL、不需要改 sitemap、不需要改 middleware、不需要改 `next.config.mjs`。

---

## 9. 风险

| 风险 | 等级 | 缓解 |
|---|---|---|
| 期待 llms.txt 带来排名/引用提升 | **中** | §2 已用数据说明无相关性。本批把它定位为"给 AI 代理的能力说明书"，**不作为 SEO KPI** |
| 案例页 `client` 字段尚未核实 | 中 | llms.txt 里**只写项目类型、不写客户名**，规避这个未决问题 |
| llms.txt 内容与页面实际内容漂移 | 中 | 每条描述都指向真实存在的页面与真实内容；建议每季度核对一次 |
| 误认为 llms.txt 会替代 schema | 低 | 第二批的结构化数据才是搜索引擎与 AI 读取本站的主要通道，llms.txt 是补充 |
| 删除 `src/app/robots.ts` 后 robots.txt 失效 | 低 | 本地构建已实测 `public/robots.txt` 生效；**删除前在预览环境验证** |

---

## 10. 待用户确认

1. **是否做 llms.txt？** —— 建议做，成本几乎为零，但要接受"预期收益低"这个前提。
2. **是否删除 `src/app/robots.ts`（保留 `public/robots.txt`）？**
   —— 这会解决「两份 robots.txt」和「线上挡不住 `/en/admin`」两个问题，
   但属于删除现有文件，需要明确授权。
3. **是否需要在 llms.txt 里放具体产品页？** —— 当前设计用 9 个分类页代表全部 105 个产品。
   如果希望 AI 能直接抓到具体产品（例如 `Acrylic Jewelry Box`），
   可以再加 5-10 个旗舰产品页，但**不建议全放**。
4. **行业页目前没有聚合页**（`/en/industries` 404，线上同样 404，
   `src/data/navigation.ts` 里也没有 industries 入口 —— 20 个行业页在导航里完全不可达）。
   llms.txt 里因此**只列了 8 个具体行业页、没有列 industries 总览页**。
   是否要**新增 `/en/industries` 聚合页**？这是本批附带发现的一个 IA 缺口，
   建议单独立项（它同时能修 sitemap 里 20 个行业页无父级的问题）。


> ⚠️ **2026-11-30 更新**：本文档第 4 条提出的「新增 `/en/industries` 聚合页」建议**已被否决** ——
> 用户要求整段下线 industries 栏目，20 个详情页 + 2 个 hub 已删除并全部 301 到产品分类页。
> `public/llms.txt` 的 Industries 段同步删除。详见 `seo-change-log.md` 2026-11-30 条目。
