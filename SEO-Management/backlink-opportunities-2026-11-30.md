# 外链机会清单 — 2026-11-30（linking-opportunities）

> **仅供研究与规划 —— 不得自动提交外链、不得自动发送邮件。**
> 依据 `SEO-RULES.md` §4 与 §0。任何对外动作（申请会员、发信、提交表单）都必须先经用户确认。
> 调研方式：**headless Edge 实际渲染页面**（`scripts/link-opps-validate.py`），非搜索摘要。

---

## 0. 本次运行参数

| 项 | 值 |
|---|---|
| 目标站点 | `https://www.maxcustomacrylics.com` |
| 目标落地页 A（栏目页） | `https://www.maxcustomacrylics.com/en/products/acrylic-displays-2`（title: *Acrylic Displays \| Max Custom Acrylics*，H1: Acrylic Displays） |
| 目标落地页 B（指南页） | `https://www.maxcustomacrylics.com/en/materials`（title: *Material Compatibility \| Max Custom Acrylics*，H1: Material Compatibility；覆盖 cast / extruded / PETG / polycarbonate / PVC foam / ABS） |
| 链接形态 | 供应商名录 / 资源清单（用户选定） |
| 选源方法 | 用户选定「从竞品反查」：先定位竞品已拿到外链的页面类型，再找同类但尚未链接我们的站点 |
| 市场 | US / English / desktop（沿用 `.seo-context.md` 假设，未重新确认） |
| SERP 来源 | **WebSearch**（agent 实测可用；US-only；**非结构化 SERP API** —— 无 DataForSEO / Serper / SerpApi / Bright Data key） |
| 页面取证 | **headless Edge**（`msedge.exe --headless=new --dump-dom`），脚本 `scripts/link-opps-validate.py`；无 `agent-browser`、无 Playwright |
| 取证日期 | 2026-11-30 |
| 候选页渲染数 | 27 页（其中 14 页成功取到正文，3 页被源站拒（521/0 字节），其余为目录索引页） |

> **工具限制（必须知情）**：WebSearch 只覆盖美国区英文结果，**没有**结构化 SERP 的
> `intitle:` / `site:` 精确运算符，因此候选池来自「主题检索 → 反查链接结构」，
> 而非穷尽的 `site:` 扫描。结论可用于排优先级，**不能**当作「该站已无其他链接位」的证明。

---

## 1. 竞品反查结论（为什么是这几类页面）

先看竞品的外链到底落在什么页面类型上。三个样本的模式非常一致：

| 样本页 | 出链总数 | 出链到「厂商」的条数 | 锚文本模式 |
|---|---|---|---|
| `longwindisplay.com/top-10-acrylic-display-stand-manufacturers-in-china.html` | 118 | **约 60 条**（`sk-display`、`flacrylic`、`jayiacrylic`、`acrylicdisplayfactory`…） | **纯品牌名 / 域名**（`sk-display`、`flacrylic`），指向该公司**自家官网** |
| `kingscope.com/top-10-acrylic-sheet-manufacturers-and-suppliers-in-the-uk` | 21 | **10 条**（The Acrylic Warehouse、Acrylux、Trent Plastics、PAR Group…） | **纯品牌名**，指向官网首页 |
| `apacrylic.com/top-5-acrylic-display-stand-manufacturers-usa/` | 6 | 2 条（shopPOPdisplays、Kumbh Design） | **纯品牌名** |
| `kokoquest.com/companies/chemicals-materials/acrylic-sheet-manufacturers` | 22 | **22 条**（AE Plastics、Westlake Plastics、Recrylic…） | **纯品牌名**，指向官网首页 |
| `popai.co.uk/members` | 72 | **72 条**（按角色分组的会员企业） | **纯品牌名**，指向官网首页 |
| `cnplasacrylic.com/article/top-large-acrylic-display-stands-manufacturers.html` | 5 | **0 条** —— 列出的 10 家欧美厂全是**纯文本** | 出链只指向 Wikipedia / ASTM D788 / ISO 9001 / Plastics Industry Association |

**三条可直接用的结论：**

1. **「厂商名录」页的链接位，锚文本几乎都是品牌名**，指向厂商官网首页或产品页 ——
   不是描述性锚文本。这与 `SEO-RULES.md` §3.2「品牌名只在指代公司时使用」不冲突，
   反而是这批站点的既有惯例。
2. **同一个名单页上，有的把厂商做成超链接，有的只写纯文本。**
   `longwindisplay` / `kingscope` / `kokoquest` / `popai` 是**有链接位**的；
   `cnplasacrylic` / `sourcifychina` 是**纯文本名单**（编辑目前不给任何厂商加链接，难度高一个档）。
3. **有一个封闭的三站互链网络**：
   `sinoplastix.com` → `acrylicfabworks.com` + `domevora.com`，
   `acrylicfabworks.com` → `sinoplastix.com` + `domevora.com`，
   `domevora.com` → `sinoplastix.com` + `acrylicfabworks.com`。
   三家互链锚文本都是**品牌名**，页脚标注为「Group sites: SinoPlastix · AcrylicFabWorks」。
   这是全网最清晰的一个「同类厂互挂」先例。

---

## 2. Top 10（按综合得分排序）

> 评分维度（各 1–5，取平均）：**相关性**（与目标页的匹配）· **语境契合**（链接放进原文是否自然）·
> **编辑合理性**（编辑接受这条链接的概率）· **外联价值**（带来询盘的可能）。
> 分数是排优先级用，不是对拿到链接的概率预测。

### 1️⃣ POPAI UK & Ireland Members Directory — 4.5

| | |
|---|---|
| prospect_url | `https://www.popai.co.uk/members` |
| query_used | `POPAI Shop! Association member directory retail display fixture suppliers list` |
| type | 行业协会会员名录（按角色分组） |
| page_title | **POPAI Members Directory**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> 页面实测出链 72 条，全部为会员企业官网首页，锚文本即品牌名：
> `Arken P-O-P International → arken-pop.com`、`Custodian → custodian.ie`、
> `Big Group → biggroup.com`、`Cepac Display`、`Valley Harden`、`UK Point of Sale Group`。
> 会员按角色分栏，本类目为 **Producers & Designers**（展示架/展具制造方）。
> 页面自述为「a comprehensive online listing of all the leading P-O-P companies」。
> 全站未发现 `maxcustomacrylics`。

**why_link_fits**
POPAI（现并入 Shop! Association）是零售陈列/POP 行业的**买家侧行业协会**。
名单里被买家当成「可下单的展具厂」白名单，我们正是这一类供应商，且英国是我们目标市场之一。
这是全部候选中**唯一能拿到「协会背书 + 指向官网的链接」**的入口。

**suggested_anchor**：`Max Custom Acrylics`（名录页惯例是品牌名）
（正文内可另配描述性锚：`custom acrylic display manufacturer`）

**outreach_angle**
不写推销信，走**入会/申请名录**：以「China-based acrylic display producer serving UK/EU retail brands」的身份申请 POPAI UK 会员名录的 Producers & Designers 分类，并同时申请 Shop! Association 全球供应商档案（登录后可见，会一并链回官网）。
一次申请 = 1 个协会名录链接 + 1 个全球供应商档案链接。

---

### 2️⃣ AcrylicFabWorks — Acrylic Manufacturers in China: How to Choose the Right Type — 4.5

| | |
|---|---|
| prospect_url | `https://acrylicfabworks.com/blog/acrylic-manufacturers-china/` |
| query_used | `"how to source" OR "choosing" acrylic manufacturer China guide buyers 12 points what to look for factory` |
| type | 买家指南（内含厂商链接位） |
| page_title | **Acrylic Manufacturers in China: How to Choose the Right Type**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> "Acrylic manufacturers in China fall into four types: sheet mills, sheet-plus-fabrication factories,
> finished-product factories and multi-material CNC shops. Which type fits depends on what you are buying,
> and each needs different checks before you send an RFQ."
> "The right acrylic manufacturer in China depends on what you are buying. For cast or extruded sheet by the
> container, go to a sheet mill…"
> 页面实测出链仅 2 条，且**都是品牌名锚文本指向厂商官网**：
> `SinoPlastix → sinoplastix.com`、`Domevora → domevora.com`。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
这是「选型指南 + 厂商链接位」的**教科书式结构**，而且我们正落在它列出的第四类
（finished-product factory / multi-material CNC shop）—— 品牌方买成品展具，而不是买整吨板材。
编辑已经在这类文章里放了两个同类厂，加第三个的边际成本极低。

**suggested_anchor**：`Max Custom Acrylics`（与该站既有锚文本一致）

**outreach_angle**
「你们已经把中国板材厂和成品厂各举了一个 —— 我们做的是给品牌方的成品展具
（激光切割 / CNC / 钻石抛光 / 粘接装配，小批量 1 件起，7 天打样），可以直接补进
finished-product / multi-material CNC shop 那一档。」附上公差与包装做法作为「可供买家核验的技术证据」。

---

### 3️⃣ KINGSCOPE — Acrylic Sheets UK: 10 Perspex Suppliers & Fabricators (2026) — 4.0

| | |
|---|---|
| prospect_url | `https://www.kingscope.com/top-10-acrylic-sheet-manufacturers-and-suppliers-in-the-uk` |
| query_used | `"acrylic" supplier directory UK US "members" OR "listing" trade association display fabricator list with website links` |
| type | 供应商名录 / 买家榜单 |
| page_title | **Acrylic Sheets UK: 10 Perspex Suppliers & Fabricators (2026)**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> 页面实测出链 21 条，其中 10 条为被列供应商的官网首页，锚文本为品牌名：
> `The Acrylic Warehouse`、`Acrylux Ltd`、`Sheet Plastics`、`Trent Plastics`、
> `Perspex Distribution Ltd`、`PPB Ltd`、`PAR Group`、`Simply Plastics`、
> `PlasticSheetsShop.co.uk`、`Plastics Direct Ltd`。
> 每条目还标注了供应商类型、主要产品、主要服务与「最适合的场景」。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
名单里全是**英国本土加工商**——他们正是需要外部定制亚克力产能的一层。
同一位编辑同时维护「中国供应商」版本榜单（`kingscope.com/?p=2172`，
自列第 1：Kingscope / Donchamp / OLEG / Jumei），说明**这家愿意收录中国厂**。

**suggested_anchor**：`Max Custom Acrylics`

**outreach_angle**
不要只求「加进中国榜」，而是给编辑一个**他名单上那 10 家英国厂需要的东西**：
「你的 10 家英国供应商在遇到小批量定制 / 高难度 CNC 或钻石抛光时会外采 ——
我们做品牌方的定制亚克力成品件，1 件起、7 天打样，可作他们的中国产能备份。」
用「给他的读者提供价值」的角度谈，比单纯要名单位更容易被接受。

---

### 4️⃣ Toplinktec — How Much Do Custom Acrylic Display Stands Cost? — 4.0

| | |
|---|---|
| prospect_url | `https://www.toplinktec.com/resources/custom-acrylic-display-stand-cost/` |
| query_used | `acrylic fabrication "resources" OR "useful links" OR "further reading" guide custom plastic manufacturing` |
| type | 资源页 / 应用型买家指南 |
| page_title | **How Much Do Custom Acrylic Display Stands Cost?**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> "Custom acrylic display stands are quoted from their size, sheet thickness, shape, finish and order quantity.
> Freight, artwork and packing also matter."
> "…a long riser often uses fewer parts than a bonded multi-tier display, but a longer span may need thicker
> sheet or extra support. Ask for carton size and gross weight to compare the delivered cost."
> "Browse all acrylic fabrication guides / Request a manufacturing review / Use the acrylic RFQ che[cklist]…"
> 该页实测出链 **0 条**（站内自链除外），全文未出现 `maxcustomacrylics`。

**why_link_fits**
主题与我们的栏目页**完全重合**：它讲的就是定制亚克力展示架怎么报价，
而 `acrylic-displays-2` 就是我们的展示架栏目页（counters / risers / showcases / branded fixtures，
短交期）。这是全部候选中主题吻合度最高的一页。

**suggested_anchor**：`custom acrylic display stands` 或 `Max Custom Acrylics`
（该站无外链先例，建议先用品牌名，安全且符合名录页惯例）

**outreach_angle**
「你们写了成本构成 —— 我们做的是这一层的产能方，
页面上列了展示架品类、定制维度与短交期，可作文中'how it's built'的引用来源；
我们也能提供一份板材/工艺对照给你们的读者。」

---

### 5️⃣ Custom Acrylic Product — Shaping Light: The Engineer's Guide to Acrylic Fabrication — 4.0

| | |
|---|---|
| prospect_url | `https://customacrylicproduct.com/shaping-light-the-engineers-guide-to-acrylic-fabrication/` |
| query_used | `acrylic fabrication "resources" OR "useful links" OR "further reading" guide custom plastic manufacturing` |
| type | 技术指南（会引用技术权威源） |
| page_title | **Shaping Light: The Engineer's Guide to Acrylic Fabrication**（实测渲染所得） |
| 目标落地页 | B（指南页） |

**evidence_snippet（实测）**
> 实测出链 11 条，其中 4 条是**带描述性锚文本的技术权威引用**：
> `See the ACRYLITE® laser-cutting guidance → acrylite.co/resources/knowledge-base/…`、
> `See the PLEXIGLAS temperature guidance → plexiglas.de/en/temperature-behavior`、
> `Practical Machinist discussion about processing pl…`、
> `Grand View Research → grandviewresearch.com/industry-analysis/polymethyl-methacrylate`。
> 正文开头写明面向 "buyers and designers who want to write a manufacturable specification"。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
这是**唯一明确会引用外部技术资料、且锚文本带描述性**的候选。
它引用的 ACRYLITE / PLEXIGLAS 都是**树脂厂商的技术文档**——
我们 `/en/materials` 讲的正是同一件事（cast vs extruded、PETG、polycarbonate、PVC foam、ABS
在激光切割与 CNC 下的适配），是同类性质的材料选择参考。
（同时注意：SEO-RULES §5.2 禁止 `aggregateRating`/price，我们只作为「参考源」出现，不声明认证。）

**suggested_anchor**：`acrylic material compatibility`（贴合该站的描述性锚文本习惯）
备选：`material compatibility for laser cutting and CNC machining`

**outreach_angle**
「你们引了 ACRYLITE 与 PLEXIGLAS 的官方技术文档做工艺边界 ——
我们这份材料兼容性页把 cast / extruded / PETG / polycarbonate / PVC foam / ABS
在激光切割与 CNC 下的实际表现放在一张表里，可以作为补充引用（我们不卖板材，只做加工件）。」

---

### 6️⃣ Clearmax Pro — How to Source Custom Acrylic Products From China: A Complete Buyer's Guide — 3.75

| | |
|---|---|
| prospect_url | `https://clearmaxpro.com/blogs/acrylic-knowledge-center/how-to-source-custom-acrylic-products-from-china-a-complete-buyer-s-guide` |
| query_used | `"how to source" OR "choosing" acrylic manufacturer China guide buyers 12 points what to look for factory` |
| type | 买家指南 |
| page_title | **How to Source Custom Acrylic Products From China: A Complete Buyer's Guide**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> "Many global retailers, brand owners and marketing agencies turn to Chinese manufacturers for custom
> acrylic products. Acrylic displays, retail stands, museum fixtures and branded acrylic furniture can be
> fully customized in shape, size, color and finish. China's fabrication ecosystem offers flexible sampling,
> competitive pricing and mature CNC, laser cutting and polishing capacity. However, sourcing custom acrylic
> from China also comes with hidden risks. Material substitution, inconsistent edge polishing, dimension errors
> and poor export packaging can ruin your project timeline and budget. This guide shares key points for buyers
> to evaluate suppliers and place orders smoothly."
> 该页实测出链 **0 条**（导航/页脚之外），全文未出现 `maxcustomacrylics`。

**why_link_fits**
文章写的是**「从中国采购定制亚克力」**，而我们的客户正是文中说的
"global retailers, brand owners and marketing agencies"，且能力描述（CNC / laser / polishing / flexible sampling）
与我们的实际工艺完全对得上。主题吻合度最高的买家指南之一。

**suggested_anchor**：`Max Custom Acrylics`（该页无外链先例，用品牌名最安全）

**outreach_angle**
「这篇指南的读者正是我们的客户群。我们可以提供一份可核验的能力说明（工艺 / 公差 / 质检节点 / 出口包装），
让文中提到的 'material substitution / edge polishing / export packaging' 三个风险点有对应的控制手段 —— 可否作为文中的一处引用。」
注意：Clearmax Pro 本身是亚克力厂，**是竞品**，因此走「提供技术证据」而非「求收录」更可能奏效。

---

### 7️⃣ KokoQuest — Acrylic Sheet Manufacturers | US Supplier Directory — 3.75

| | |
|---|---|
| prospect_url | `https://www.kokoquest.com/companies/chemicals-materials/acrylic-sheet-manufacturers` |
| query_used | `"acrylic" OR "plexiglass" supplier directory resource page links manufacturers guide blog 2026` |
| type | B2B 目录站（自助收录） |
| page_title | **Acrylic Sheet Manufacturers \| US Supplier Directory \| KokoQuest**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> 页面实测出链 22 条，全部为被收录美国厂商官网首页，锚文本为品牌名：
> `AE Plastics → allexclusiveplastics.com`、`Advanced Plastic Extrusion, LLC`、
> `Aristech Surfaces LLC`、`Cooper Plastics`、`Displays and Holders`、`Lightblocks`、
> `Plasticousa`、`Pan Pacific Plastics Mfg Inc`、`Recrylic`、`SeaGate Plastics`、
> `Westlake Plastics`、`Midland Plastics, Inc.` 等。
> KokoQuest 另有 "Trade Show Exhibitor Lists"、"Market Lists"、"Request Custom List" 等目录产品，
> 站内分类目录含 `Plastic Machining Companies`、`Acrylic Sheet Manufacturers`、
> `Display Module Manufacturers`、`Custom Plastic Molding Companies`。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
纯自助收录目录 —— 不需要编辑同意，只需要提交资料，**转化率最高的一类**。
收录页会带一条指向我们官网的链接。目录里已有 `Displays and Holders`、`Lightblocks` 这类展具厂，
说明该分类接受展具类供应商。

**suggested_anchor**：`Max Custom Acrylics`

**outreach_angle**
直接走站内的 listing 提交流程（不是 outreach 邮件）。同时评估更贴合的分类：
`Plastic Machining Companies`（我们做 CNC 加工）优于 `Acrylic Sheet Manufacturers`（我们是加工方不是板材厂），
可两个分类都提。注意：该站另售付费名单，**不要**为链接付费（`SEO-RULES.md` §4）。

---

### 8️⃣ AP Acrylic — Top 5 Acrylic Display Stand Manufacturers in USA (2026) — 3.75

| | |
|---|---|
| prospect_url | `https://www.apacrylic.com/top-5-acrylic-display-stand-manufacturers-usa/` |
| query_used | `acrylic display stand manufacturer custom POP displays supplier` |
| type | 供应商榜单（面向美国市场） |
| page_title | **Top 5 Acrylic Display Stand Manufacturers in USA (2026)**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> 页面实测出链 6 条，其中 2 条为被列美国厂商官网，锚文本为品牌名：
> `shopPOPdisplays → shoppopdisplays.com`、`Kumbh Design Inc. → kumbhdesign.com`。
> 其余出链为自身站内外链与一处无效 `http://url` 占位链接。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
标题直接锁定 **美国市场** —— 与我们的主市场一致（US / UK / CA / AU / EU）。
榜单已有链接位，编辑显然愿意给厂商官网加链接。

**suggested_anchor**：`Max Custom Acrylics`

**outreach_angle**
AP Acrylic 本身是同赛道的美国市场供应商（同为竞品），因此不宜正面争榜。
可行的切入角度是**榜单缺项**：其文末 FAQ 主要讨论美国本土交期与小批量 —— 而小批量原型、
7 天打样恰是我们的强项，可提议以「China-based low-volume / prototype specialist」
补一条美国市场厂商通常不写的条目。**先确认对方榜单是自封还是编辑评选**，再决定要不要提。

---

### 9️⃣ Long Win Display — Top 10 Acrylic Display Stand Manufacturers in China — 3.75

| | |
|---|---|
| prospect_url | `https://www.longwindisplay.com/top-10-acrylic-display-stand-manufacturers-in-china.html` |
| query_used | `top 10 acrylic display stand manufacturers list supplier directory` |
| type | 供应商榜单（**链接位最多**，118 条出链） |
| page_title | **Top 10 Acrylic Display Stand Manufacturers in China - Long-Win Display**（实测渲染所得） |
| 目标落地页 | A（栏目页） |

**evidence_snippet（实测）**
> 名单条目逐一做成超链接，锚文本是品牌名，指向**各厂商自己的官网/产品页**：
> `sk-display → sk-display.com`、`flacrylic → flacrylic.com/the-top-5-acrylic-display-stand-manufacturers-in-china/`、
> `jayiacrylic → jayiacrylic.com/custom-acrylic-display-stands/`、
> `acrylicdisplayfactory → acrylicdisplayfactory.com/about-us.html`、
> `wowdisplaystand → wowdisplaystand.com/about-us.html`、
> `ouke-display → ouke-display.com/acrylic-display-stand/`。
> 全文未出现 `maxcustomacrylics`。

**why_link_fits**
这是**全网链接位密度最高**的同类页面（约 60 条厂商直链），说明该站的商业模式就是
「写榜单 → 给每家厂商一条官网链接」。而且它的读者正是来中国找定制展具的海外买家，
与我们的客户画像高度重合。

**suggested_anchor**：`Max Custom Acrylics`

**outreach_angle**
不要用「加一条」的姿态。用**增量贡献**开口：它们的名单里多为展架厂，
而我们做的是**多工艺成品件 + 品牌方白牌/OEM**，可以补上「多工艺成品 / 小批量原型」这一档，
并提供一份可公开核验的能力说明。注意这是竞品自建榜单，**优先级排在目录类与买家指南类之后**。

---

### 🔟 Toplinktec — How to Choose the Right Acrylic Sheet Thickness — 3.75

| | |
|---|---|
| prospect_url | `https://www.toplinktec.com/resources/acrylic-sheet-thickness-guide/` |
| query_used | `acrylic fabrication "resources" OR "useful links" OR "further reading" guide custom plastic manufacturing` |
| type | 材料选择指南（对应我们的指南页） |
| page_title | **How to Choose the Right Acrylic Sheet Thickness**（实测渲染所得） |
| 目标落地页 | B（指南页） |

**evidence_snippet（实测）**
> "Choose acrylic sheet thickness based on span, load, support and the available clearance. A small tabletop
> sign, a long riser and a large enclosure each need a different starting point."
> "For drawers, include the total installed height and check that the drawer clears the tray when closed.
> Specify thickness and tolerances — Put nominal thickness on each panel if the base and sides differ.
> Ask the supplier to confirm actual sheet variation and which finished dimensions they can hold after
> cutting, bending and assembly."
> 该页实测出链 **0 条**（站内自链除外），全文未出现 `maxcustomacrylics`。

**why_link_fits**
讲厚度选型 ↔ 我们的 `/en/materials` 讲材料兼容性（cast / extruded / PETG / polycarbonate /
PVC foam / ABS 在激光切割与 CNC 下的表现），**是全批候选里指南页匹配度最高的一条**。
文中那句 "Ask the supplier to confirm actual sheet variation…" 正好是我们的工程支持内容。

**suggested_anchor**：`acrylic material compatibility`
备选：`cast vs extruded acrylic for laser cutting`

**outreach_angle**
「你们这份选型指南按 span / load / support 给起点 —— 我们把同样维度的判断落到了
具体材料牌号上（cast vs extruded 在热弯与内应力上的差别、PETG / polycarbonate / PVC foam
在激光切割与 CNC 上的表现），可以作为文中厚度表的补充参考。」

---

## 3. 完整机会表

| # | prospect_url | query_used | type | page_title | why_link_fits | suggested_anchor | outreach_angle | score |
|---|---|---|---|---|---|---|---|---|
| 1 | `popai.co.uk/members` | POPAI Shop! Association member directory retail display fixture suppliers list | 协会会员名录 | POPAI Members Directory | 零售陈列行业协会的买家侧白名单，已有 72 条会员官网直链 | Max Custom Acrylics | 申请入会/名录收录（Producers & Designers），同时申请 Shop! Association 全球供应商档案 | 4.5 |
| 2 | `acrylicfabworks.com/blog/acrylic-manufacturers-china/` | "how to source" OR "choosing" acrylic manufacturer China guide buyers 12 points… | 买家指南（带厂商链接位） | Acrylic Manufacturers in China: How to Choose the Right Type | 已用品牌名链到 SinoPlastix / Domevora，我们正是文中第 4 类（成品厂/多工艺 CNC） | Max Custom Acrylics | 以「补进 finished-product / 多工艺 CNC 那一档」+ 提供技术证据开口 | 4.5 |
| 3 | `kingscope.com/top-10-acrylic-sheet-manufacturers-and-suppliers-in-the-uk` | "acrylic" supplier directory UK US "members" OR "listing" trade association… | 供应商名录 | Acrylic Sheets UK: 10 Perspex Suppliers & Fabricators (2026) | 10 条英国加工商官网直链；同一编辑也收录中国厂 | Max Custom Acrylics | 讲「给你的英国读者提供中国产能备份」，而非单纯要名额 | 4.0 |
| 4 | `toplinktec.com/resources/custom-acrylic-display-stand-cost/` | acrylic fabrication "resources" OR "useful links" OR "further reading" guide… | 应用型买家指南 | How Much Do Custom Acrylic Display Stands Cost? | 主题与我们的展示架栏目页完全重合 | Max Custom Acrylics | 提供板材/工艺对照与报价构成，作为「how it's built」引用 | 4.0 |
| 5 | `customacrylicproduct.com/shaping-light-the-engineers-guide-to-acrylic-fabrication/` | 同上 | 技术指南（引技术权威） | Shaping Light: The Engineer's Guide to Acrylic Fabrication | 已用描述性锚文本引 ACRYLITE / PLEXIGLAS 官方技术文档 | acrylic material compatibility | 「补充树脂厂商文档之外的材料-工艺适配表」 | 4.0 |
| 6 | `clearmaxpro.com/blogs/acrylic-knowledge-center/how-to-source-custom-acrylic-products-from-china-a-complete-buyer-s-guide` | "how to source" OR "choosing" acrylic manufacturer China guide buyers… | 买家指南 | How to Source Custom Acrylic Products From China: A Complete Buyer's Guide | 读者画像与我们的客户群完全一致（retailers / brand owners / agencies） | Max Custom Acrylics | 提供可核验能力说明，正面回应文中三个采购风险 | 3.75 |
| 7 | `kokoquest.com/companies/chemicals-materials/acrylic-sheet-manufacturers` | "acrylic" OR "plexiglass" supplier directory resource page links manufacturers guide blog 2026 | B2B 目录（自助收录） | Acrylic Sheet Manufacturers \| US Supplier Directory \| KokoQuest | 纯自助收录，无需编辑同意；站内还有 Plastic Machining / Display Module 等分类 | Max Custom Acrylics | 走站内 listing 提交（同时评估 Plastic Machining Companies 分类） | 3.75 |
| 8 | `apacrylic.com/top-5-acrylic-display-stand-manufacturers-usa/` | acrylic display stand manufacturer custom POP displays supplier | 供应商榜单（美国市场） | Top 5 Acrylic Display Stand Manufacturers in USA (2026) | 锁定美国市场，榜单已有品牌名链接位 | Max Custom Acrylics | 补「小批量 / 原型」这一档的差异化条目 | 3.75 |
| 9 | `longwindisplay.com/top-10-acrylic-display-stand-manufacturers-in-china.html` | top 10 acrylic display stand manufacturers list supplier directory | 供应商榜单（链接位最密） | Top 10 Acrylic Display Stand Manufacturers in China - Long-Win Display | 约 60 条厂商官网直链，读者正是来华采购的海外买家 | Max Custom Acrylics | 以「补多工艺成品/小批量原型档」开口 | 3.75 |
| 10 | `toplinktec.com/resources/acrylic-sheet-thickness-guide/` | acrylic fabrication "resources" OR "useful links" OR "further reading" guide… | 材料选择指南 | How to Choose the Right Acrylic Sheet Thickness | 与 `/en/materials` 材料兼容性页匹配度最高 | acrylic material compatibility | 提供材料-工艺适配表作为厚度表的补充 | 3.75 |

### 次级候选（已渲染取证，但优先级低）

| prospect_url | type | page_title | 实测要点 | score |
|---|---|---|---|---|
| `cnplasacrylic.com/article/top-large-acrylic-display-stands-manufacturers.html` | 供应商榜单 | Top 10 Large Acrylic Display Stands Manufacturers | 列出的 10 家欧美厂是**纯文本无链接**；出链只有 Wikipedia / ASTM D788 / ISO 9001 / PIA | 3.5 |
| `sourcifychina.com/acrylic-manufacturers` | 买家指南 | Sourcing Acrylic Manufacturers from China: The Ultimate Guide | 厂商名单为纯文本；出链仅 Temu / seowriting.ai 等，无厂商链接先例 | 3.5 |
| `newstardisplay.com/info/acrylic-fabrication-cutting-bending-103665739.html` | 技术指南 | Acrylic Fabrication Guide: Cutting, Bending and Bonding | 14 条出链**全是 hreflang 自链**，等于不引外部源 | 3.25 |
| `midlandplastics.com/blog/acrylic-sheet-finished-part-how-custom-plastic-fabrication-works` | 技术指南 | Custom Plastic Fabrication: Acrylic Sheet to Finished Part | 71 条出链，含 IAPD、New Manufacturing Alliance、Advanced Extrusions 等行业机构；链接慷慨 | 3.25 |
| `toplinktec.com/resources/custom-acrylic-manufacturer-china/` | 买家指南 | How to Find a Reliable Custom Acrylic Manufacturer in China | 主题最对口，但该页 0 条外链 | 3.5 |
| `toplinktec.com/resources/custom-acrylic-without-molds/` | 制造工艺指南 | How to Make Custom Acrylic Products Without Molds | 可对应我们的 `/en/services`（激光/CNC/粘接/抛光） | 3.25 |
| `kingscope.com/how-to-choose-an-acrylic-sheet-manufacturer-in-china/` | 买家指南（12 项检查） | How to Choose an Acrylic Sheet Manufacturer in China | 12 项尽调清单与我们的质检节点高度重合，可作**互链内容**素材 | 3.25 |
| `kingscope.com/how-to-choose-a-custom-acrylic-fabrication-factory-in-china/` | 买家指南 | How to Choose a Custom Acrylic Fabrication Factory in China | 同上 | 3.25 |
| `acrylicfabworks.com`（首页）| 厂商站 | AcrylicFabWorks | 三站互链网络的入口站，站内有 "Application FAQs / Resources / Materials & Specifications" | 3.0 |

### 未取证成功（源站问题，不计入推荐）

| prospect_url | 状态 |
|---|---|
| `jayiacrylic.com/news/top-15-acrylic-perfume-display-stand-manufacturers-and-suppliers-in-china/` | 源站返回 **521 Web server is down**（实测） |
| `yx-chak-ap.com/blog/2026/11/25/top-10-acrylic-display-stand-suppliers-in-china-4756-c82448` | 渲染 0 字节，正文未取到 |
| `clearmaxpro.com/blogs/acrylic-knowledge-center/custom-acrylic-fabrication-guide-processes-materials-applications` | 渲染 0 字节，正文未取到 |
| `themanifest.com/search?query=acrylic` | 渲染失败（该站反爬） |
| `metalfusionpro.com/how-to-bevel-acrylic` | 返回"请稍候…"反爬页，未取到正文 |

---

## 4. 可顺带拓展的目录型机会（非本次重点，但成本低）

这些不属于「内容语境链接」，而是**收录型链接**，可批量提交：

| 目录 / 平台 | 说明 | 证据 |
|---|---|---|
| **Shop! Association 全球供应商档案**（shopassociation.org） | POPAI 与 A.R.E. 合并后的全球主体，约 2000 家会员公司；登录后可见完整名录 | 由 popai.co.uk 目录页与 POPAI 合并史确认 |
| **POPAI 其他分会名录** | 英国/法国/德国/中欧/D-A-CH/阿根廷/澳新/巴西/智利/匈牙利/**大中华**等各分会各有独立公开名录页 | 搜索结果显示各分会 members 页结构一致 |
| **KokoQuest 其他分类** | `Plastic Machining Companies`、`Display Module Manufacturers`、`Custom Plastic Molding Companies`、`Trade Show Exhibitor Lists` | 实测 `kokoquest.com/companies` 分类目录 |
| **ThomasNet（现属 Xometry）** | 北美工业供应商目录，可认领免费/付费 listing，listing 链回官网 | 搜索结果确认 supplier 侧可认领档案 |
| **Sourcify** | 中国采购平台，供应商档案同样带官网外链 | `sourcifychina.com/acrylic-manufacturers` |

> ⚠️ 全部属于「**不得自动提交**」范围（`SEO-RULES.md` §0/§4）。
> 目录站若涉及**付费收录**，一律不做（§4 禁止购买外链）。

---

## 5. 建议的执行顺序

1. **零编辑成本、立即可做**：KokoQuest listing 提交（#7）。唯一不依赖第三方编辑同意的路径。
2. **投入产出比最高**：POPAI UK 入会 / 名录申请（#1）—— 一次动作拿 1–2 个协会级链接，
   且是买家侧信任背书，对 B2B 询盘的价值高于普通内容链接。
3. **内容语境链接**：按 4 → 5 → 2 → 6 的顺序做外联。这四页的主题与我们的
   展示架栏目页 / 材料兼容性页**逐一对应**，锚文本也落在真实对应页面上。
4. **竞品自建榜单**（#8 #9）放最后 —— 对方是同业，且我们对其读者的商业价值取决于对方是否
   在美国/欧洲市场有流量，先确认再投入。

**建议的锚文本总表**（符合 `SEO-RULES.md` §3.2：2–8 词；品牌名仅在指代公司时使用）：
- 名录 / 榜单页 → `Max Custom Acrylics`
- 展示架主题页 → `custom acrylic display stands` / `custom acrylic display manufacturer`
- 材料主题页 → `acrylic material compatibility` / `cast vs extruded acrylic for laser cutting`

---

## 6. 本次未做的事（边界说明）

- ❌ 未提交任何外链、未申请任何会员/名录收录、未发送任何邮件（`SEO-RULES.md` §0/§4）。
  上一节的"执行顺序"是**建议清单**，等你点头再逐项执行。
- ❌ 未修改网站源码或线上内容。本 skill 只产出机会地图。
- ⚠️ `SEO-Management/backlink-outreach-emails.md` 里的邮件模板可作为第 3 步的外联文案基础，
  但**尚未为上述任一目标起草** —— 起草前需先确认目标顺序与署名身份。

## 7. 顺带发现（不在本 skill 范围，供你决定）

SERP 里出现了一个**我们自己的**旧 Google 托管版本：
`https://maxcustomacrylics.blogspot.com/2026/08/how-to-choose-acrylic-display.html`
（标题：*How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent's Checklist*）。
本机网络无法直连 blogspot（连接超时），**未能取证**，因此无法判断它是：
(a) 已被搜索引擎收录的旧站重复内容，还是 (b) 一个仍在维护的独立发布渠道。
若为 (a)，它对主站有重复内容与品牌分散风险；若是 (b)，它其实是现成的外链资产。
**建议单独查一次**（用能访问 Google 的网络环境看该 URL 的实际内容与索引状态）。

---

## 附：取证工具

- 脚本：`scripts/link-opps-validate.py`（headless Edge 渲染 + 出链/标题/段落抽取；支持 `--batch`）
- 原始证据：`.work/link-opps/*.html`（每页一份渲染后的 DOM）、`.work/link-opps/evidence*.json`
- 重建方式：`python scripts/link-opps-validate.py --batch <urls.txt> --json <out.json>`
