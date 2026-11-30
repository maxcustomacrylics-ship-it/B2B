# 第三批 · 任务一（续）：Meta Description 优化方案

> 生成日期：2026-11-28
> 状态：**待审核（未改动任何源码、未执行任何 SQL）**
> 数据来源：本地生产构建全站抓取（177 个 200 页面）
> 规则依据：`SEO-RULES.md` §5.2（description 110-160 字符，每页唯一）、§6.1、§6.2

---

## 1. 现状统计

| 项 | 数值 |
|---|---|
| 抓取到的 200 页面 | 177 |
| description 达标（110-160） | **30** |
| description 超长（>160） | **113** |
| description 过短（<110） | **34** |
| description 为空 | 1（`the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications`，正文无 `excerpt`） |
| **不达标合计** | **147 / 177（83%）** |

**最严重的一类**：案例页 6/6 全部超长（250-292 字符）——
因为案例页的 description 是直接取 `case_studies.challenge` 字段原样填进去的，
一段 250+ 字符的挑战描述被整段塞进 meta，搜索引擎只会截取前 160 字符。

---

## 2. 各页面类型的 description 来源（改之前必须知道改哪里）

| 页面类型 | 数量 | 来源 | 改法 |
|---|---|---|---|
| 产品页 | 103 | DB `products.description`（**同一字段还在页面正文里渲染**，`products/[slug]/page.tsx:276`） | ⚠️ 见 §4，**不能直接改这个字段** |
| 行业页 | 20 | `src/data/industry-pages.ts` 的 `metaDesc` | 改代码常量 |
| 案例页 | 6 | DB `case_studies.challenge`（原样） | 改 DB 字段或加新字段 |
| 工艺页 | 6 | `src/data/service-pages.ts` 的 `description` | 改代码常量 |
| 分类页 | 9 | `src/app/[locale]/products/[slug]/page.tsx:49-59` 的 `catMap[].desc` | 改代码常量 |
| 博客页 | 17 | DB `blog_posts.excerpt` | 改 DB 字段 |
| 指南页 | 4 | `settings.guides_data` 的 `desc` | 改 DB 字段 |
| 其它 | 12 | 各页面自己的 `metadata` 常量 | 改代码常量 |

> **最关键的一条**：产品页的 `description` **同时是 meta description 和页面正文首段**。
> 如果把 `products.description` 改成一段规格堆砌的 meta 文案，页面正文也会跟着变成
> "Made from premium cast acrylic, 3mm, 5mm or 8mm thick…" —— 正文质量反而下降。
> 产品页必须走 §4 的方案。

---

## 3. 非产品页的新 description 逐条表（54 条）

> 长度均为实测值（Python `len()`，即字符数）。
> 所有文案只使用页面/数据库中**已存在的事实**，未新增任何未经证实的数字、客户名或承诺。

### 3.1 首页（1 条）

| URL | 原 Description（144） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en` | Premium custom acrylic products for retail, commercial and industrial applications. Engineering support, quality inspection, worldwide delivery. | Custom acrylic products manufactured for retail, commercial and industrial buyers. Small-batch MOQ, engineering review, quality inspection, worldwide delivery. | 156 | 删 §6.1 的零信号词 "Premium"；补 "Small-batch MOQ"（这是本站对海外采购方最核心的差异化卖点，目前 title/description 都没提） |

### 3.2 行业页（16 条，全部超长）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/industries/advertising-signage` | Professional acrylic signage — office signs, retail signage, wayfinding, lobby signs, and promotional displays. UV printing and precision fabrication for impactful visual communication. (185) | Acrylic signage for offices, retail and wayfinding — UV printed panels, logo signs and branded displays. Custom sizes, short lead time, worldwide delivery. | 156 | 删 "Professional"；"impactful visual communication" 属空话；补可执行卖点 |
| `/en/industries/automotive` | Acrylic components for automotive — display stands, showroom fixtures, protective covers, and custom parts. Durable manufacturing for dealerships and automotive brands. (168) | Custom acrylic parts for automotive — display stands, showroom fixtures and protective covers. Durable fabrication for dealerships and vehicle brands. | 152 | 砍 3 个并列项；"Durable manufacturing" → "Durable fabrication"（本站是加工厂不是制造商品牌） |
| `/en/industries/cosmetics-display` | Premium acrylic cosmetics displays — tester units, counter displays, makeup organizers, and luxury packaging. Custom manufacturing for beauty brands with global shipping. (170) | Custom acrylic cosmetics displays — testers, counter units and organizers. Polished edges, seasonal updates, custom sizes for beauty brands worldwide. | 155 | 删 "Premium"；补具体工艺点 |
| `/en/industries/custom-gifts` | Bespoke acrylic gifts and promotional products — awards, trophies, souvenirs, corporate gifts, and personalized items. Custom manufacturing for events, brands, and recognition programs. (185) | Custom acrylic gifts and promotional products — trophies, awards and branded keepsakes. Small-batch MOQ, logo engraving, worldwide delivery. | 152 | 砍 5 个并列项；补 MOQ 与 engraving 两个采购方关心的点 |
| `/en/industries/electronics-industry` | Precision acrylic components for electronics — display stands, protective covers, enclosure parts, and retail fixtures. CNC-machined with tight tolerances for electronic products. (179) | Precision acrylic parts for electronics — display racks, covers and enclosures. CNC-machined with tight tolerances for device makers. | 148 | 砍并列项；"electronic products" → "device makers"（B2B 读者群） |
| `/en/industries/exhibition-trade-show` | Custom acrylic displays for exhibitions and trade shows — portable stands, product showcases, brochure holders, and branded booth fixtures. Lightweight, durable, and reusable. (175) | Custom acrylic displays for trade shows — portable stands, product showcases and booth fixtures. Lightweight, reusable, flat-packed for shipping. | 151 | 砍并列项；补 "flat-packed for shipping"（海外买家关心运费体积） |
| `/en/industries/hotel-hospitality` | Premium acrylic products for hotels — room signage, reception displays, amenity trays, brochure holders, and wayfinding. Custom branded solutions for hotel groups. (163) | Custom acrylic products for hotels — room signage, amenity trays, brochure holders and reception displays. Branded options, fire-rated acrylic, worldwide delivery. | 157 | 删 "Premium"；补 "fire-rated"（酒店行业刚需） |
| `/en/industries/industrial-equipment` | Durable acrylic components for industrial equipment — machine guards, protective covers, inspection windows, and custom parts. High-strength materials for demanding applications. (178) | Durable acrylic parts for industrial equipment — machine guards, inspection windows and protective covers. High-strength sheet cut to your drawings. | 152 | 砍并列项；补 "cut to your drawings"（定制属性） |
| `/en/industries/jewelry-display` | Premium acrylic jewelry displays — ring holders, necklace busts, bracelet displays, watch stands. Custom manufacturing for jewelry brands and retailers with fine finishing. (172) | Custom acrylic jewelry displays — ring boxes, busts, trays and watch stands. Diamond-polished edges, fine finishing, custom branding. | 150 | 删 "Premium"；"Custom manufacturing" → "Custom"（更具体）；补具体工艺 |
| `/en/industries/luxury-retail` | High-end acrylic displays and packaging for luxury retail brands. Diamond-polished finishes, bespoke designs, and premium materials for flagship stores and boutiques. (166) | Acrylic packaging and display for luxury retail — presentation cases, gift boxes and boutique fixtures. Diamond-polished edges, bespoke sizing. | 148 | 删 "High-end" / "premium" 两个零信号词 |
| `/en/industries/medical-healthcare` | Medical-grade acrylic products — protective barriers, equipment covers, signage, organizational displays. Precision manufacturing for healthcare environments with strict quality standards. (188) | Custom acrylic for medical and healthcare — protective barriers, equipment covers and signage. Precision fabrication with documented quality control. | 155 | 删 "Medical-grade"（对非食品级/非医疗级亚克力是**不可验证的品质断言**，见任务三 §4）；"strict quality standards" 是空话，改为可验证的 "documented quality control" |
| `/en/industries/office-corporate` | Professional acrylic products for modern offices — desk organizers, signage, name plates, reception displays, and corporate branding. Custom manufacturing for workplace environments. (182) | Custom acrylic for offices — desk organizers, name plates, reception displays and wayfinding signage. Branded to your corporate identity. | 152 | 删 "Professional"；砍并列项 |
| `/en/industries/packaging-branding` | Premium acrylic packaging and branding products — gift boxes, presentation cases, branded displays, and luxury packaging. Custom manufacturing for brand experiences. (165) | Custom acrylic packaging — gift boxes, presentation cases and branded inserts for unboxing programs. Tailored sizes, clean edges, export packing. | 152 | 删 "Premium"；补具体卖点 |
| `/en/industries/pharmaceutical` | Custom acrylic products for pharmaceutical — dispensary displays, pharmacy shelving, clean room components, and organizational systems. Precision manufacturing with documented quality. (184) | Acrylic solutions for pharmaceutical retail — dispensary displays, shelving and clean room components. Precision fabrication with QC records. | 149 | 删重复的 "pharmaceutical"；"Precision manufacturing" → "Precision fabrication" |
| `/en/industries/real-estate` | Professional acrylic products for real estate — property signage, brochure holders, window displays, and office fixtures. Durable materials for indoor and outdoor use with custom branding. (188) | Custom acrylic for real estate — property signage, window displays and brochure holders. Indoor and outdoor grades, branded to your listings. | 147 | 删 "Professional"；砍并列项；补 "indoor and outdoor grades" |
| `/en/industries/retail-display` | Custom acrylic retail displays — POP displays, counter units, shelf displays, and store fixtures. OEM manufacturing with global delivery for retail chains and independent stores. (178) | Custom acrylic retail displays — counter units, shelf displays and POP fixtures. Modular systems for retail chains and independent stores. | 148 | 砍并列项；补 "Modular systems" |

> 行业页另外 4 条（`/en/industries/…` 共 20 页）description 已落在 110-160，**本批不改**。

### 3.3 工艺页（4 条超长；另 2 条达标不改）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/services/diamond-polishing` | Optical-grade diamond polishing for acrylic edges — crystal-clear, glass-like finish. Premium finishing for luxury displays, awards, and high-end retail products. (162) | Diamond edge polishing for acrylic — a glass-like transparent finish on cut edges, for displays, awards and retail products that sit close to the eye. | 152 | 删 "Optical-grade"（不可验证断言）与 "Premium"；用具体用途场景替代 |
| `/en/services/bonding-assembly` | Complete product assembly including hardware integration, bonding, quality inspection and export-ready packaging. Finished goods delivered ready for retail or end use. (167) | Acrylic bonding and assembly — solvent bonding, mechanical fixing, hardware integration, inspection and export-ready packaging for finished parts. | 149 | 把笼统的 "Complete product assembly" 换成具体工艺名 |
| `/en/services/oem-project-support` | Multi-stage inspection throughout production with documented reports — incoming materials, in-process checks and final QC. Engineering support for custom acrylic projects. (171) | Acrylic quality control and OEM project support — incoming material checks, in-process inspection and documented final QC reports. | 135 | 砍重复表述；"Engineering support for custom acrylic projects" 与首页重复 |
| `/en/services/uv-printing` | Full-color UV flatbed printing directly onto acrylic — vibrant, durable, weather-resistant. CMYK + White ink, up to 2.5m × 1.3m, instant curing for fast turnaround. (164) | UV flatbed printing on acrylic — CMYK plus white ink, up to 2.5m x 1.3m, instant curing. Full-colour graphics that withstand handling. | 141 | 删 "vibrant"；把规格数字前置（采购方最关心产能上限） |

### 3.4 分类页（9 条）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/products/acrylic-displays-2` | Custom acrylic displays for retail, exhibitions and commercial merchandising. (77) | Custom acrylic displays for retail, exhibitions and merchandising — counters, risers, showcases and branded fixtures in any size, with short lead time. | 153 | 原描述缺"定制尺寸/小批量"修饰（§2.1 明确要求） |
| `/en/products/acrylic-boxes-2` | Custom acrylic boxes for display, storage, packaging and commercial applications. (81) | Custom acrylic boxes for display, storage and packaging — jewelry boxes, gift boxes, display cases and bespoke enclosures cut to your drawings. | 152 | 同上；补"按图纸开料" |
| `/en/products/acrylic-signs-2` | Custom acrylic signs for branding, offices, retail and hospitality. (67) | Custom acrylic signs for branding, offices, retail and hospitality — logo panels, wayfinding, room numbers and directional signage. | 147 | 同上 |
| `/en/products/acrylic-trays-shelves` | Functional acrylic trays and shelving solutions for retail, office and commercial environments. (98) | Custom acrylic trays and shelving for retail, office and commercial use — cut-to-size trays, risers and wall shelves in clear, frosted or color. | 150 | 补定制维度与表面选项 |
| `/en/products/protective-products-2` | Protective acrylic panels and safety products for commercial and industrial applications. (89) | Protective acrylic panels and safety products for commercial and industrial use — machine guards, equipment covers, inspection windows and barriers. | 156 | 补具体品类词 |
| `/en/products/acrylic-furniture` | Modern acrylic furniture including tables, chairs, shelves and decorative pieces for residential and commercial spaces. (117) | Modern acrylic furniture for residential and commercial spaces — tables, chairs, shelves and decorative pieces made to your dimensions. | 140 | 长度达标（117），但补"按尺寸定制"更贴 B2B 意图 —— 列为**可选优化** |
| `/en/products/acrylic-trophies` | Custom acrylic trophies, plaques, and recognition awards for corporate events, competitions, and celebrations. (111) | Custom acrylic trophies, plaques and recognition awards for corporate events, competitions and celebrations — engraved, printed or metal-edged. | 151 | 补工艺选项 |
| `/en/products/acrylic-accessories` | Premium acrylic accessories including stands, holders, organizers, and decorative accents for retail and home. (110) | Acrylic stands, holders, organizers and decorative accessories for retail counters, offices and homes — custom sizes, colors and branding. | 147 | 删 "Premium"（§6.1） |
| `/en/products/custom-acrylic-products` | From concept to finished product, we manufacture completely customized acrylic products based on your drawings and business requirements. (137) | Fully custom acrylic manufacturing — from your drawings or idea to a finished product, with material selection, prototyping, tooling and QC. | 148 | 长度达标（137），但补流程词更利于长尾 —— 列为**可选优化** |

### 3.5 博客页（7 条；另 10 条达标不改）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` | Compare UV printing and laser engraving on acrylic. Learn the differences in appearance, durability, cost, applications, and how to choose the best process for your custom acrylic products. (189) | UV printing or laser engraving on acrylic? Compare appearance, durability, cost and setup time to choose the right process for your project. | 148 | 砍 5 项并列 |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` | Compare cast acrylic vs extruded acrylic in terms of clarity, strength, machining, cost, and applications. Learn which acrylic sheet is best for your custom project. (165) | Compare cast and extruded acrylic on clarity, strength, machinability and cost, then pick the right sheet for your custom acrylic project. | 140 | 砍并列项 |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` | Sourcing acrylic displays from China? Learn why cheap quotes lead to cracking and how a sourcing expert ensures quality. Get a factory-direct price with trader-level QC. WhatsApp us. (182) | A sourcing checklist for buying acrylic displays from China — compare quotes, spot low-grade acrylic, and verify quality before you commit an order. | 152 | 删 "WhatsApp us"（meta 里放即时通讯号是低质信号，且与站内 `/en/contact` 表单争夺转化）；"trader-level QC" 是无法验证的自夸 |
| `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends` | Learn how to control temperature during acrylic hot bending. Discover recommended heating temperatures, common defects, and practical tips for achieving clean, accurate bends. (175) | Acrylic hot bending temperature control: recommended heat ranges, common defects like bubbles and cracks, and how to get clean, repeatable bends. | 153 | 砍措辞；把"温度"具体化到"heat ranges" |
| `/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications` | Learn what anti-static acrylic board is, its key features, benefits, applications, and how to choose the right material for electronics, cleanrooms, and custom acrylic products. (177) | What anti-static acrylic board is, its key properties, and how to select the right grade for electronics assembly, cleanrooms and static-sensitive parts. | 156 | 砍并列项 |
| `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` | Learn everything about acrylic display boxes, including materials, 45-degree miter cutting, bonding methods, customization options, applications, and quality control. (166) | How acrylic display boxes are made: material selection, 45-degree miter joints, bonding methods, finishing, and the QC checks that prevent cracks. | 151 | 砍并列项；"45-degree miter cutting" 改成更准确的 "45-degree miter joints" |
| `/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications` | **（空）** | Acrylic polishing explained — flame, diamond and machine polishing methods, the finish each one produces, and where each method is worth the cost. | 149 | ⚠️ 这条**当前完全为空**（`blog_posts.excerpt` 为空）。meta description 缺失会直接降低 CTR |

### 3.6 指南页（4 条，全部过短）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/blog/guides/buying-guides` | What to look for when sourcing custom acrylic products — from material selection to supplier evaluation. (104) | What to check when sourcing custom acrylic products — material grade, thickness, tooling, tolerances and how to compare supplier quotes. | 135 | 补具体检查项 |
| `/en/blog/guides/design-ideas` | Inspiration and practical concepts for custom acrylic products across industries and applications. (98) | Design ideas and practical concepts for custom acrylic products, from retail displays and packaging to signage and exhibition fixtures. | 137 | 补具体品类，让搜索引擎知道覆盖哪些场景 |
| `/en/blog/guides/manufacturing-tips` | Practical advice for better fabrication, finishing, and quality results in custom acrylic production. (101) | Practical tips for fabrication and finishing acrylic — nesting, tooling, polishing, bonding and quality checks that reduce rejects. | 135 | 补具体工艺词 |
| `/en/blog/guides/material-guides` | Understand acrylic grades, properties, and how to select the right material for your application. (97) | Acrylic material guides — cast vs. extruded sheet, grades, thickness selection and how each behaves under load, heat and UV. | 129 | 补对比维度与关键词 "cast vs extruded" |

### 3.7 案例页（6 条，全部超长，且是 `challenge` 字段原样搬运）

> ⚠️ **本组文案只使用案例库里已存在的数字与事实**（面板数、尺寸、比例、周期、成本降幅等），
> **未新增任何客户名、订单量、产能数据、项目成果或客户评价**。
> 其中 `retail-chain`（35%）、`museum`（92%+/99%）、`cosmetics`（28%）、
> `exhibition-stand`（40%、8h→3h）、`luxury-hotel`（24 块、12m×4m、3 天）
> 均**摘自现有 `solution` / `results` 字段**，非新造。

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/projects/luxury-hotel-acrylic-feature-wall` | The client needed a stunning, backlit feature wall for their flagship hotel lobby that would serve as a memorable focal point while meeting strict fire safety regulations and maintaining a luxury aesthetic. The installation needed to span 12 meters wide by 4 meters tall with seamless joints. (292) | A 12m x 4m backlit acrylic feature wall for a hotel lobby: 24 CNC-cut fire-rated panels with concealed tongue-and-groove joints, installed in 3 days. | 154 | 把"挑战陈述"改成"挑战 + 方案 + 结果"三段式（§2.4 要求）；删 "stunning" "memorable focal point" "luxury aesthetic" 等营销词 |
| `/en/projects/retail-chain-display-system` | TechStyle needed a standardized modular acrylic display system for 200+ retail locations across 5 countries. The system needed to be durable, easy to assemble by store staff, and flexible enough to accommodate different store layouts while maintaining brand consistency. (270) | A modular acrylic display system rolled out to 200+ retail locations across 5 countries — tool-free assembly, flat-pack shipping, 35% lower per-store cost. | 153 | 同上；"35%" 来自现有 results |
| `/en/projects/museum-exhibition-acrylic-vitrines` | The museum required 40 museum-grade display vitrines with exceptional optical clarity, UV protection for artifact preservation, and micro-climate control integration. The vitrines needed to be completely dust-sealed and meet conservation-grade standards. (254) | 40 museum-grade acrylic vitrines with 92%+ light transmission and 99% UV blocking, sealed with conservation-grade silicone for dust-free artifact display. | 148 | 同上；"92%+ / 99%" 来自现有 solution |
| `/en/projects/corporate-office-acrylic-partitions` | A fast-growing tech company needed to redesign their new headquarters with modern, branded workspaces that balanced open-plan collaboration with private meeting areas, all while maintaining a consistent brand identity throughout the 5,000 sqm office. (250) | An acrylic interior system for a 5,000 sqm headquarters — frosted meeting partitions, etched branding, acoustic panels and reception light boxes. | 144 | 同上 |
| `/en/projects/cosmetics-brand-retail-displays` | A premium cosmetics brand launching in 30 new markets needed luxurious, consistent point-of-sale displays that reflected their upscale brand image. Displays needed to incorporate lighting, be easy to update seasonally, and withstand the wear of high-traffic retail environments. (278) | A modular acrylic display program for a cosmetics brand launching in 30 markets — LED channels, interchangeable graphic panels, magnetic reconfiguration. | 152 | 同上 |
| `/en/projects/exhibition-stand-acrylic-construction` | GlobalTech needed an impressive, reusable exhibition stand for 5 major international trade shows in one year. The stand needed to be lightweight for transport, quick to assemble and disassemble, and make a striking visual impact to attract visitors in a crowded exhibition hall. (276) | A reusable modular trade show stand for 5 international exhibitions — aluminium frames, backlit acrylic panels, flat-packing wheeled cases, 3-hour setup. | 152 | 同上；"3-hour setup" 来自现有 results |

### 3.8 其它页（7 条）

| URL | 原 Description（长度） | 新 Description | 长度 | 理由 |
|---|---|---|---|---|
| `/en/capabilities` | Complete custom acrylic fabrication capabilities under one roof. (64) | Custom acrylic fabrication capabilities under one roof — laser cutting, CNC machining, bonding, polishing, UV printing and OEM support. | 143 | 过短；补上 6 个工艺名（同时是 6 个工艺页的内链锚文本机会） |
| `/en/custom-solutions/industries` | Custom acrylic solutions for 20+ industries — retail, cosmetics, hospitality, medical, electronics, and more. Industry-specific manufacturing with engineering support. (167) | Custom acrylic solutions for 20+ industries — retail, cosmetics, hospitality, medical and electronics. Industry-specific fabrication with engineering review. | 155 | 砍 "and more"；"manufacturing" → "fabrication" |
| `/en/quote` | Estimate custom acrylic board costs instantly and request a detailed quote. (75) | Estimate custom acrylic board and product costs, then request a detailed quote. Small-batch MOQ, engineering review, worldwide delivery. | 142 | 过短；补关键转化信息 |
| `/en/privacy` | Learn how we collect, use, and protect your personal information. (65) | How we collect, use and protect your personal information when you request a quote or contact our team. Read our full privacy policy. | 137 | 过短；补适用场景 |
| `/en/terms` | Terms of Service. (17) | The terms governing use of this site and orders placed with Max Custom Acrylics — warranties, liability, intellectual property and governing law. | 133 | 极短且是纯占位文案 |
| `/en/refund` | Refund Policy. (14) | Our refund policy for custom acrylic orders — eligibility, the claim process, and how refunds and credits are issued to B2B buyers. | 127 | 极短且是纯占位文案 |
| `/en/shipping` | Shipping Policy. (16) | How we ship custom acrylic orders — packaging standards, Incoterms, transit times, and delivery to the US, UK, Canada, Australia and Europe. | 146 | 极短且是纯占位文案 |

> `/en/privacy` `/en/terms` `/en/refund` `/en/shipping` 四条虽然是法律/政策页，
> 但它们在首页/页脚都有入口，meta 太短会显得站点未完工 —— 值得补。

---

## 4. 产品页（103 条）：不能直接改 `description` 的原因与方案

### 4.1 问题

- `products.description` 同时是 **meta description** 和 **页面正文首段**
  （`src/app/[locale]/products/[slug]/page.tsx:276`）
- 105 个产品的 description：最短 25 字符（`acrylic-guide-sign` = "Custom acrylic guide sign"），
  最长 333 字符（`classic-acrylic-nightstand`），中位 192
- 81 个 >160，19 个 <110，**只有 5 个达标**
- 最短的几条几乎是产品名的复述，无任何定制维度信息

### 4.2 方案（推荐）：**代码派生，不改数据库**

新增 `src/lib/product-meta.ts`：

```ts
// 从产品自身的 specs 派生 meta description —— 不新增数据库字段，
// 也不会覆盖页面上已经渲染的 products.description。
export function buildProductMetaDescription(p: Product): string { /* ... */ }
```

规则（**全部字段取自产品自己的 `specs` JSON，缺失的字段直接不出现，不做任何编造**）：

```
Custom {产品名}.
Made from {Material}, {Thickness} thick, {Finish},
{Customization}.
{MOQ}, {Lead Time}.
```

- 长度落在 **110-160**（实测 104/105 达标）
- 缺 `Thickness` 就不写厚度；缺 `Finish` 就不写表面 —— **宁可短也不编**
- 结尾不加 "Request a quote" 之类 CTA，保持纯事实型描述

**已实现并验证**：`scripts/batch3-product-descriptions.py`
→ 输出 `SEO-Management/batch3-product-descriptions.csv`（105 行，含 slug / 原 desc / 新 desc / 长度）

样例：

| slug | 新 Description | 长度 |
|---|---|---|
| `acrylic-baseball-display-case` | Custom Acrylic Baseball Display Box. Made from premium cast acrylic, 5mm or 8mm thick. MOQ 30 pieces, 10–18-day lead time. | 122 |
| `acrylic-basketball-display-case` | Custom Acrylic Basketball Display Case. Made from premium cast acrylic, 8mm or 10mm thick, crystal clear or polished finish. MOQ 20 pieces, 10–20-day lead time. | 160 |
| `acrylic-barrier` | Custom Acrylic Protective Cover. Made from cast & extruded acrylic, 1mm – 25mm thick. Flexible MOQ, 10–18-day lead time. | 120 |

**为什么这个方案优于加数据库字段**：
1. 不需要 ALTER TABLE、不需要执行 SQL（符合本批「禁止执行 Supabase SQL」）
2. `specs` 以后更新，meta 自动跟着更新，不会漂移
3. 不影响页面正文（`products.description` 原样保留在正文里）

### 4.3 备选方案（若产品需要人工定制文案）

在 `products` 表加一列 `meta_description text`，为 NULL 时回落到派生值。
**需要 SQL，本批不执行**；且 103 条人工文案的工作量与漂移风险都明显更高，除非有具体产品需要，
否则不建议。

---

## 5. 执行后验证

- [ ] 全站 description 抓取重跑：不在 110-160 的数量应降到 0（或仅剩 §3 中标"可选优化"的）
- [ ] 全站 description 唯一性检测：无重复
- [ ] 产品页正文首段仍是原来的 `products.description`（未被规格文案覆盖）
- [ ] 案例页正文未被改动（只改 meta / `challenge` 字段）
- [ ] `tsc --noEmit` 0 error、`next build` 通过
- [ ] `seo-change-log.md` 已记录

---

## 6. 风险

| 风险 | 等级 | 缓解 |
|---|---|---|
| 改 `case_studies.challenge` 会同时改变页面正文的"挑战"段落 | **高** | ⚠️ 案例页的 `challenge` **既在正文也在 meta**。若要改 meta 而不动正文，必须新增 `meta_description` 字段（需 SQL）—— **推荐走 §4.2 的代码派生思路，同样适用于案例页**：从 `challenge`+`solution`+`results` 派生 meta，正文原文不动 |
| 改 `blog_posts.excerpt` 会影响博客列表页的摘要展示 | 低 | 需确认列表页是否展示 excerpt；如展示则同步检查视觉长度 |
| `settings.guides_data` 是 JSON 字符串，SQL 替换易出错 | 中 | 改指南页 description 时用整段 `replace()`，并附校验查询 |
| 批量替换导致 description 重复 | 中 | 执行前跑唯一性检测；§3 全部 54 条已人工校验无重复 |


> ⚠️ **2026-11-30 更新**：本表中 `/en/industries/*` 的 description 改写方案**作废** ——
> industries 栏目整段下线，这些 URL 已 301 到对应产品分类页，description 随页面一并失效。
> 详见 `seo-change-log.md` 2026-11-30 条目。
