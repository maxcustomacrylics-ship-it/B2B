# 关键词互抢（Keyword Cannibalization）诊断与全站关键词分布方案

> 日期：2026-12-24
> 数据源：线上实时抓取 197 个 sitemap URL（192 个 200、5 个 404）的 `<title>` / `<h1>` / `<meta description>` / canonical；
> `product-keyword-mapping.csv`（116 条产品关键词映射）；GSC 导出（528 个查询词，2026-12-20 / 12-22）。
> 配套原始数据：`SEO-Management/live-page-meta.csv`、`SEO-Management/cannibalization-raw.txt`。

---

## 一、核心结论

**存在互抢，而且最严重的问题不是"标题相似"，而是「页面身份错乱 + 中心页扎堆抢泛词 + 博客两套分类并存」。**

| 判断维度 | 实测结果 | 严重度 |
|---|---|---|
| 完全相同的产品标题 | 1 组（`/en/products/acrylic-sign` ↔ `/en/products/custom-acrylic-sign`） | 🔴 极高 |
| 产品 slug 与标题/H1/描述错配 | 14 个产品页（已抽查 2 个确认是数据库字段整体错位） | 🔴 极高 |
| 产品主关键词重复 | 2 组（`acrylic cake display stand`、`custom acrylic sign`） | 🔴 高 |
| 博客双分类体系重复 | 4 组中心页 + 1 组与案例中心重叠 | 🔴 高 |
| 泛商业词多页共抢 | `custom acrylic products` 类 4–7 页，`acrylic signs/displays/boxes` 每类 3 层页面 | 🟠 中高 |
| 产品描述模板化 | 107/135（79%）产品页共用同一句描述模板，78/135（58%）共用标题后缀 | 🟠 中（稀释独特性） |
| 技术性重复（canonical/URL 变体） | canonical 均指向自身，旧 `/cases` 已 301；但 sitemap 仍有 5 个 404 | 🟡 低 |

**与 GSC 的印证**：展示量前 30 的查询词里，排名在 70–94 位的几乎全是泛商业词（`custom made acrylic products` 137 展示/83 位、`custom acrylic displays` 129/74、`custom acrylic signs` 160/39、`cnc acrylic service` 50/94）——这正是多个页面同时指向同一意图、权重被摊薄后的典型症状。而长尾、意图单一的页面（如 `acrylic-signs-types-benefits...` 排名 7.4、`the-complete-guide-to-acrylic-polishing...` 排名 6.8）表现明显更好。

---

## 二、什么算真互抢，什么不算（判断标准）

先统一口径，避免"误伤"正常页面：

- **不算互抢**：135 个产品页标题同为 `Custom Acrylic X | Built to Your Drawings` 模板。只要 `X` 对应的产品意图不同（如 `acrylic candy box` vs `acrylic jewelry box`），Google 能区分，标题后缀相同不构成互抢。
- **算真互抢**：两个及以上**可索引页面**同时满足「主关键词/搜索意图相同」+「内容骨架与 CTA 相近」，且没有明确的 canonical 或内链主次关系。此时 Google 会在多个 URL 间反复摇摆，谁都拿不到稳定排名。
- **比互抢更严重**：页面身份错乱——URL、图片、正文与标题属于不同产品，Google 会直接降权，且会污染相邻产品的关键词归属。

---

## 三、问题清单（按优先级）

### 🔴 P0-1　产品页身份错乱 + 完全重复（必须先修）

抽查证实：`/en/products/acrylic-led-neon-sign` 的图片 alt 是 *Floating Illuminated Acrylic Billboard*，但数据库 `name` / `h1` / `seoTitle` / `description` 全部写成了 *Custom Acrylic Tray*；`/en/products/acrylic-face-shield` 图片是 *Acrylic protective face shield*，标题却是 *Custom Acrylic Machine Guard*。这是产品上架或批量回填 SEO 字段时的**行错位**，不是关键词策略问题，但造成的 SEO 伤害最大。

疑似错配的 14 个页面（需在后台逐条核对产品名与图片后修正）：

| URL (slug) | 当前实际显示的标题 | 应核对的方向 |
|---|---|---|
| `/en/products/acrylic-certificate-frame` | Custom Acrylic Heat Bending Stand | 证书框 |
| `/en/products/acrylic-sphere-display` | Custom Acrylic Safety Screen | 球形展示 |
| `/en/products/acrylic-face-shield` | Custom Acrylic Machine Guard | 防护面罩 |
| `/en/products/thermostat-protective-cover` | Custom Acrylic Wall Shelf | 温控器保护罩 |
| `/en/products/acrylic-card-holder` | Custom Acrylic Directional Sign | 卡片座 |
| `/en/products/acrylic-pen-holder` | Custom Acrylic Table Sign | 笔筒 |
| `/en/products/acrylic-tissue-box` | Custom Acrylic Menu Holder | 纸巾盒 |
| `/en/products/acrylic-drawer-organizer` | Custom Acrylic Wall Sign | 抽屉收纳 |
| `/en/products/storage-box` | Custom Acrylic Cosmetic Display Box | 储物盒 |
| `/en/products/acrylic-grid-display-rack` | Custom Acrylic Donation Box | 展示架 |
| `/en/products/acrylic-retail-display-stand` | Custom Acrylic Brochure Holder | 零售展示架 |
| `/en/products/acrylic-partition-wall` | Custom OEM Acrylic Products | 隔断墙 |
| `/en/products/custom-acrylic-cover` | Custom Curved Acrylic \| Manufacturer & Supplier | 定制罩 |
| `/en/products/acrylic-led-neon-sign` | Custom Acrylic Tray \| Wholesale & Made to Order | LED 霓虹灯牌 |

**完全重复的一对**：
- `/en/products/acrylic-sign` 与 `/en/products/custom-acrylic-sign`：标题、H1、主关键词（`custom acrylic sign`）完全相同，描述仅差 "general signage" / "custom signage"。两者都是可索引页，属于教科书级互抢。
- 建议：**保留 `/en/products/custom-acrylic-sign` 作为唯一目标页**（主词更完整，且 GSC 已有 `custom-acrylic-sign` 点击），将 `/en/products/acrylic-sign` 301 到它，或若确为两个不同产品，则把其中一页主词改为更具体的属性词（如 `engraved acrylic sign` / `acrylic door sign`）并重写首段与描述。

**主关键词重复第二组**：`acrylic cake display stand` 同时属于 `/en/products/cake-acrylic-display-stand` 与 `/en/products/acrylic-cake-display-stand`。前者已是 canonical，后者在 `next.config.mjs` 中已配 301，但 sitemap 仍输出该 URL（实测 404）——需从 sitemap 移除，避免继续提交死链。

### 🔴 P0-2　博客两套分类体系并存（4 组直接重复）

上一轮新建了 `/en/blog/category/*` 七类筛选，但旧的 `/en/blog/guides/*` 四个中心页仍在 sitemap 中，两者标题与主题高度重叠：

| 旧版（guides） | 新版（category） | 问题 |
|---|---|---|
| `/en/blog/guides/buying-guides` — Custom Acrylic Buying Guides | `/en/blog/category/buying-guide` — Acrylic Buying Guides | 标题几乎同词，Jaccard 1.00 |
| `/en/blog/guides/material-guides` — Acrylic Material Guides & Grade Comparison | `/en/blog/category/material-hub` — Acrylic Material Guides | 同一主题 |
| `/en/blog/guides/manufacturing-tips` — Acrylic Fabrication & Manufacturing Tips | `/en/blog/category/manufacturing-hub` — Acrylic Manufacturing Guides | 同一主题 |
| `/en/blog/guides/design-ideas` — Custom Acrylic Design Ideas | `/en/blog/category/application-hub` — Acrylic Application Guides | 主题交叉 |
| `/en/blog/guides` — Acrylic Sourcing & Fabrication Guides | 上述 4 页 + `/en/blog` | 中心页再叠一层 |
| `/en/blog/category/case-studies` — Custom Acrylic Case Studies | `/en/projects` — Custom Acrylic Project Case Studies | 案例主题重叠 |

**建议**：保留新的 `/en/blog/category/*`（与前台筛选栏、博客卡片分类链接、sitemap 已打通），把旧 `/en/blog/guides/*` 4 个中心页 301 到对应 category 页；`/en/blog/guides` 若仍有外链则 301 到 `/en/blog`，否则 noindex；`/en/blog/category/case-studies` 定位为"案例类文章"集合，与 `/en/projects`（真实项目案例）在文案上明确区分，或合并到 `/en/projects`。

### 🟠 P1-3　泛商业词：4–7 个"公司/目录"页共抢同一批词

| 竞争词（GSC 展示/排名） | 当前同时覆盖的页面 | 建议唯一落点 |
|---|---|---|
| `custom acrylic products` (99/74)、`custom made acrylic products` (137/83) | `/en`、`/en/products`、`/en/products/custom-acrylic-products`、`/en/blog/complete-guide-to-custom-acrylic-products`、`/en/custom-solutions` | **首页 `/en` 主攻品牌 + 总品类词**；`/en/products` 只做目录导航；`custom-acrylic-products` 分类页收窄到 `custom acrylic parts` |
| `custom acrylic fabrication` / `acrylic processing` (25/18) | `/en/capabilities`、`/en/manufacturing`、`/en/custom-solutions/fabrication`、`/en/services`、`/en/custom-solutions` | 按第二节矩阵拆成 5 个不同意图（见下） |
| `acrylic display manufacturer` (75/79)、`acrylic display companies` (25/81) | `/en/about`、`/en/custom-solutions`、`/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china...`、`/en/products/acrylic-displays-2` | 信息型对比/选型交给博客；商业型交给 `/en/custom-solutions` 与首页；分类页不碰 manufacturer 词 |

### 🟠 P1-4　品类词：分类页 ↔ 博客 Pillar ↔ 产品页三层互抢

这是最有流量价值的一组，GSC 显示三层都在同一品类词上拿展示：

| 品类词（GSC） | 分类页（转化层） | 博客 Pillar（信息层） | 产品页（长尾层） |
|---|---|---|---|
| `acrylic signs` (101/13)、`custom acrylic signs` (160/39)、`custom acrylic signage` (26/43) | `/en/products/acrylic-signs-2` (482 展示) | `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide` (97 展示/7.4 位) | `custom-acrylic-sign` / `acrylic-sign` 等 |
| `acrylic displays` (91/41)、`custom acrylic displays` (129/74)、`custom made acrylic displays` (124/88)、`custom plastic displays` (141/79) | `/en/products/acrylic-displays-2` (1332 展示) | `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` (76/7.2) | `display-box`、`acrylic-figurine-display-stand` 等 |
| `custom acrylic box` (57/25)、`custom acrylic boxes` (28/49)、`wholesale acrylic boxes` (35/83)、`acrylic box supplier` (30/82) | `/en/products/acrylic-boxes-2` (324 展示) | `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` + 待写盒集群 | `acrylic-jewelry-box`、`acrylic-magnetic-gift-box` 等 |

**问题本质**：分类页标题仍是裸词 `Acrylic Signs` / `Acrylic Displays` / `Acrylic Boxes`，而博客文章标题也以 `Acrylic Signs: ...` / `Acrylic Display Boxes` 开头，双方都在争同一个头部词；同时 135 个产品页的 description 里都写了 `Bulk orders, fast sampling and worldwide shipping`，于是每个 box/display 产品页都在弱弱地争 `wholesale acrylic boxes` / `custom acrylic displays`。

**分工原则**：
- **分类页**拿「品类 + 采购修饰词」：`Custom Acrylic Signs Supplier / Manufacturer`、`Custom Acrylic Displays Wholesale`、`Custom Acrylic Boxes Manufacturer`——承接商业意图，直接转化。
- **博客 Pillar**拿「类型 / 选型 / 对比 / 指南」：`acrylic signs types and applications`、`acrylic display boxes buying guide`——承接信息意图，不写 manufacturer/wholesale。
- **产品页**只拿「具体产品形态 + 属性」：`acrylic magnetic gift box`、`acrylic jewelry display case`——不碰品类泛词与 supplier 词。

### 🟠 P1-5　工艺词：服务页 vs 企业能力页 vs 博客

- `cnc acrylic service` (50/94)、`acrylic cnc service` (50/94)、`acrylic cnc machining` (38/94) 同时被 `/en/services/cnc-machining`、`/en/custom-solutions/fabrication`、`/en/capabilities`、`/en/manufacturing` 覆盖。
- `uv printing on acrylic` (34/48) 被 `/en/services/uv-printing` 与博客 `uv-printing-vs-laser-engraving-on-acrylic...` 共抢。
- **注意意图错配**：`acrylic diamond edge polisher` (62/61)、`acrylic diamond polishing machine` (44/63) 是**找抛光机器**的意图，而 `/en/services/diamond-polishing` 是**提供抛光服务**，即便拿到排名也不会转化。这类词不应列为服务页目标词，应放弃或另建设备采购内容。

### 🟡 P2-6　模板化描述稀释页面独特性

107/135 个产品页 description 含同一句 `made to your size, thickness and finish. Bulk orders, fast sampling and worldwide shipping`；78/135 个标题后缀 `Built to Your Drawings`。虽然不构成严格互抢，但当所有产品页都在说同样的话时，Google 更难判断哪个页面是某个细分词的权威，尤其在 132 个「已发现未索引」的背景下，同质化页面更容易被判定为低价值而不编入索引。

---

## 四、全站关键词分布方案（按页面角色唯一归属）

**总原则：一页一主词；按搜索意图分层，不按产品数量摊词；每类页面只做自己那一层的事。**

| 页面层级 | 页面 | 唯一主词（Own） | 允许辅助词 | 禁止承载（让给别层） | 内链主方向 |
|---|---|---|---|---|---|
| **L0 品牌/总品类** | `/en` | `custom acrylic products manufacturer` | custom acrylic fabrication, OEM acrylic supplier | 具体产品词、具体工艺词、具体材料词 | → 分类页 + 核心服务页 |
| **L1 品类导购** | `/en/products/acrylic-displays-2` 等 9 页 | `custom acrylic displays` / `custom acrylic signs` / `custom acrylic boxes` + `supplier/manufacturer/wholesale` | 品类下的场景词（retail display、die-cut signs） | 具体单品词、how-to 指南词、`acrylic signs types` | → 本类目产品页；收博客 Pillar 链接 |
| **L2 单品长尾** | 135 个产品详情页 | 具体产品形态：`acrylic magnetic gift box`、`acrylic cake display stand` | 尺寸/颜色/结构属性词、made to drawing | 品类泛词、`manufacturer/supplier/wholesale`、工艺服务词、材料对比词 | → 所属分类页 + 询价表单 |
| **L3 工艺服务** | `/en/services/*` 6 页 | `custom acrylic laser cutting services`、`CNC machining for acrylic parts`、`diamond edge polishing service` 等 | 工艺参数/公差/适用材料 | 产品品类词、公司能力词、how-to 教程词、`polishing machine` 类设备词 | → 相关产品/分类页 + 报价页 |
| **L4 企业能力/信任** | `/en/capabilities`、`/en/manufacturing`、`/en/custom-solutions`、`/en/custom-solutions/fabrication`、`/en/custom-solutions/oem-odm`、`/en/about` | 依次为：`acrylic processing capabilities & equipment` / `custom acrylic production & quality control` / `custom acrylic solutions for B2B` / `custom acrylic fabrication from drawings` / `OEM ODM acrylic manufacturing` / `about custom acrylic supplier` | 各自范围内的资质、流程、MOQ、QC | 互相通用的 `acrylic fabrication` / `manufacturing capabilities` 泛词；工艺服务词 | → 服务页 + 案例 + 联系页 |
| **L5 材料知识** | `/en/materials` + `/en/blog/guides/material-guides` | `/en/materials`：`acrylic material compatibility & properties`；博客：`cast vs extruded vs PETG grade comparison` | 厚度、透光率、耐 UV、食品级 | 具体产品词、工艺服务词 | 双向内链 |
| **L6 内容集群** | `/en/blog` 与文章 | 每篇唯一长尾问题词；Pillar 拿「types / guide / how to choose」，子文拿单问题（如 `acrylic hot bending temperature`） | 场景/对比/规格词 | 分类页的 `supplier/manufacturer/wholesale` 商业词；产品具体型号词 | 子文 → Pillar → 对应分类页 → 产品页 |
| **L7 案例背书** | `/en/projects` 与 7 篇详情 | `custom acrylic project case studies` + 具体行业+场景（museum vitrines、retail display rollout） | 客户行业、项目成果 | 产品品类泛词、工艺泛词 | → 分类页 + 联系页 |
| **L8 转化/合规** | `/en/quote`、`/en/contact`、`/en/about`、法律页 | 品牌 + 询价/报价意图（`request acrylic quote`） | — | 不争任何搜索型关键词 | 承接全站 CTA |

### 关键词分布的三条硬规则

1. **商业词只给 L0/L1**：`manufacturer / supplier / wholesale / factory / bulk order` 只出现在首页、品类分类页和 `/contact`；从 135 个产品页的 description 与 SEO 字段中移除或降至次要位置，避免 135 页同时争 `wholesale acrylic boxes`。
2. **信息词只给 L6**：`types / benefits / how to / vs / guide / tips / choose` 只给博客；分类页与服务页不写教程型标题。
3. **工艺词只给 L3**：`laser cutting / CNC machining / diamond polishing / UV printing / bonding` 作为主词只给对应服务页；其他页面提及一律用锚文本链向服务页，不自己展开为标题/H1/首段核心。

---

## 五、GSC 高展示词「唯一落点」裁决表

按当前展示量排序，给每个高价值词指定唯一负责页面，其余页面只允许用内链指向它：

| 查询词 | 展示 | 当前排名 | 唯一负责页面 | 其他页面的处理 |
|---|---|---|---|---|
| `custom acrylic parts` | 192 | 15.4 | `/en/products/custom-acrylic-products`（分类页） | 首页仅做泛品牌提及并链向它 |
| `custom acrylic signs` / `acrylic signs` | 160 / 101 | 38.6 / 12.9 | `/en/products/acrylic-signs-2`（分类页） | 博客 Pillar 改用 `acrylic signs types and applications`；`acrylic-sign` 与 `custom-acrylic-sign` 合并 |
| `custom plastic displays` / `custom acrylic displays` / `acrylic displays` | 141 / 129 / 91 | 79 / 74 / 41 | `/en/products/acrylic-displays-2`（分类页） | 博客 Pillar 改用 `acrylic display boxes buying guide`；产品页只做单品词 |
| `custom made acrylic products` / `custom acrylic products` | 137 / 99 | 83 / 74 | `/en`（首页） | `/en/products` 做目录、`/en/blog/complete-guide-to-custom-acrylic-products` 改为 `types and applications of custom acrylic products` |
| `acrylic display manufacturer` | 75 | 79 | `/en/custom-solutions`（方案页） | 采购清单类博客承接信息意图，分类页不写 manufacturer |
| `cnc acrylic service` / `acrylic cnc service` / `acrylic cnc machining` | 50 / 50 / 38 | 94 / 94 / 94 | `/en/services/cnc-machining` | 能力页用 `capabilities/equipment` 表述并链向服务页 |
| `custom acrylic box` / `custom acrylic boxes` / `wholesale acrylic boxes` | 57 / 28 / 35 | 25 / 49 / 83 | `/en/products/acrylic-boxes-2` | 产品页移出 wholesale 词，聚焦单品 |
| `acrylic furniture` / `custom acrylic furniture` | 44 / 27 | 57 / 83 | `/en/products/acrylic-furniture` | 产品页只做具体家具单品 |
| `acrylic diamond edge polisher` / `acrylic diamond polishing machine` | 62 / 44 | 61 / 63 | **放弃**（设备采购意图，与业务不符） | 服务页不追这两个词；目标改为 `acrylic diamond edge polishing service` |
| `uv printing on acrylic` | 34 | 48 | `/en/services/uv-printing` | 博客改用 `uv printing vs laser engraving` 对比词 |

---

## 六、整改顺序与验收

**P0（本周，直接修数据/路由，收益最快）**
1. 按产品图片与分类逐条核对并修复 14 个错位产品页的 `name` / `h1` / `seoTitle` / `description`（先修 GSC 已有展示的 `acrylic-led-neon-sign`、`acrylic-face-shield`、`acrylic-partition-wall` 等）。
2. 合并 `acrylic-sign` 与 `custom-acrylic-sign`（301 或重写其一）。
3. 旧 `/en/blog/guides/*` 4 页 301 到对应 `/en/blog/category/*`；从 sitemap 移除 5 个 404（含 `acrylic-cake-display-stand`）。
4. 清理产品 description 中 107 页共用的 `Bulk orders, fast sampling and worldwide shipping` 模板句，改为产品-specific 的材质/结构/用途描述，同时移除品类泛词与 manufacturer/wholesale。

**P1（2–4 周，调整关键词归属）**
5. 三张主力分类页标题加采购修饰词（如 `Custom Acrylic Signs Manufacturer & Supplier`），正文首段与 H1 对齐（注意标题长度）。
6. 三个博客 Pillar 标题与 H1 改为信息型词（types / buying guide / how to choose），与分类页错开。
7. 5 个企业能力页按第四节 L4 的唯一主词重写首段，互相用锚文本区分而非重复 `acrylic fabrication`。
8. 服务页标题/H1 统一为「服务」而非「设备」，放弃 `polisher / machine` 类词。

**P2（博客集群执行期）**
9. 按 `blog-cluster-2month-plan.md` 写新文章时，发布前先查「唯一落点裁决表」，新文主词不得与已有页面重复。
10. 每篇发布同步做内链：子文 → Pillar → 分类页 → 产品页，把权重汇向 L1/L2。

**验收方法**
- 用 `scripts/fetch_live_page_meta.py` 重抓全站，确认：0 个完全重复标题、0 个 slug/标题错配、0 个 404 留在 sitemap、产品描述模板重复率 < 20%。
- GSC 观察 4–8 周：看原排名 70–94 位的泛词是否收敛到单一 URL、平均排名是否前移、已发现未索引的 132 页是否开始被编入索引。互抢修复通常不会立刻涨点击，但会先表现为「同一查询的展示 URL 收敛」和「排名波动变小」。
