# 第三批 · 任务三：Projects 案例页内容审计与扩写方案

> 生成日期：2026-11-28
> 状态：**待审核（未改动任何源码、未执行任何 SQL）**
> 数据来源：本地生产构建全站抓取 + `src/app/[locale]/projects/[slug]/page.tsx` 源码 + `src/data/cases.ts` 种子
> 规则依据：`SEO-RULES.md` §2.4（案例页）、§5.3、§5.6、§6.1

---

## 0. 红线声明（先写清楚）

> **本方案不编造任何客户名称、订单数量、生产数据、项目成果和客户评价。**
>
> - 凡是需要客户提供才能填的字段，一律标注 **`[待补充]`**，**不填占位数字**。
> - 现有 6 篇案例里已经存在的数字（面板数、尺寸、比例、周期、成本降幅），
>   在本方案中**只做搬运与重组**，不新增、不外推、不"取整美化"。
> - 扩写用的**工艺性描述**（如"亚克力热弯后需要二次修边"）只允许写成
>   **通用工艺知识**，并明确标注为"通用工艺说明，非本项目实测数据"。
> - 现有的 `results` 字段本身含大量成果断言（见 §5.3），
>   **本批只标注核验需求，不改写、不删除、不追加**。

---

## 1. 结论

**6 个案例页全部不达标**，且问题不止是"字少"——**是模板写死了内容**，导致 6 个页面共享同一段文字。

| 检查项 | SEO-RULES §2.4 要求 | 实测（6 页全部） | 差距 |
|---|---|---|---|
| 正文字数 | 900-1500 词 | **247 / 259 / 255 / 247 / 270 / 284**（均值 265） | **差 ~70%** |
| 案例图 | 4-8 张实拍图 | **1 张**（且是全站唯一的 `<img>` 裸标签） | 差 3-7 张 |
| 工艺参数表 | 1 个 | **0 个** | 全缺 |
| 相关产品链接 | 3-5 个 | **0 个** | 全缺 |
| 相关工艺链接 | 2-3 个 | **0 个** | 全缺 |
| 相关案例链接 | 2-3 个 | **0 个** | 全缺 |
| 出链总数 | ≥3 | **2 个**（`/en/projects` 返回 + `/en/contact` 求价），都是通用枢纽页 | 无一条内容内链 |
| Article schema | 含 `datePublished`/`image`/`author` | 只有 `headline`/`description`/`publisher`，**无 `image`、无 `datePublished`**（案例没有 date 字段） | 缺 2 项 |
| BreadcrumbList | ✅ | ✅ | 达标 |

---

## 2. 逐页现状

| slug | 词数 | 图片 | 图片大小 | schema | 出链 |
|---|---|---|---|---|---|
| `luxury-hotel-acrylic-feature-wall` | 276 | 1 | 233 KB | Article + BreadcrumbList | 2 |
| `retail-chain-display-system` | 259 | 1 | 125 KB | Article + BreadcrumbList | 2 |
| `museum-exhibition-acrylic-vitrines` | 255 | 1 | **456 KB** | Article + BreadcrumbList | 2 |
| `corporate-office-acrylic-partitions` | 247 | 1 | 765 KB | Article + BreadcrumbList | 2 |
| `cosmetics-brand-retail-displays` | 270 | 1 | **2040 KB (2.0 MB)** | Article + BreadcrumbList | 2 |
| `exhibition-stand-acrylic-construction` | 284 | 1 | **4283 KB (4.3 MB)** | Article + BreadcrumbList | 2 |

### 2.1 图片严重超标（§5.6 要求主图 <200 KB）

- 6 张案例主图中有 **3 张超过 200 KB**，最大 **4.3 MB**
- 全部用裸 `<img src=...>`，**没有走 `next/image`**（不自动转 avif/webp、不 lazy、不做尺寸协商）
- **没有 `width`/`height` 属性** → 直接违反 §5.5 的 CLS <0.1 要求
- `alt` 直接用 `p.title`（如 `alt="Museum-Grade Exhibition Vitrines for National Museum"`），
  不符合 §5.6 要求的 `{产品名} — {视角/特征}` 格式
- 图片来自 **Supabase Storage**（`.../storage/v1/object/public/images/uploads/…`），
  而 `src/data/cases.ts` 种子里的 `/images/cases/*.jpg` 是**失效路径** ——
  `public/images/cases/` 目录存在但**是空的**（一旦 DB 无 `image` 字段就会回落到失效路径 → 裂图）

> ⚠️ 4.3 MB 的首屏图片是 **LCP 的头号杀手**。这一项的收益可能比扩写 900 词文字更直接。

---

## 3. 结构性缺陷：模板写死，导致 6 页内容重复

`src/app/[locale]/projects/[slug]/page.tsx` 的渲染结构：

```
Hero（industry 徽章 + client + 标题）
 └ 1 张图
 └ Project Overview（Client / Industry / Challenge）
 └ Solution（p.solution）
 └ Results（p.results）
 └ Sidebar:
     ├ Manufacturing Process  ← mfgSteps，模块级常量
     ├ Key Features           ← 只有 Industry / Client Type 两行
     └ InquiryForm
 └ CTA（Request a Quote → /en/contact）
```

### 3.1 `mfgSteps` 是模块级常量，6 页完全相同

```tsx
// src/app/[locale]/projects/[slug]/page.tsx:14
const mfgSteps = ["Laser Cutting","CNC Machining","Polishing","UV Printing","Assembly","Quality Inspection"];
```

这 6 个词在**全部 6 个案例页**一字不差地出现 —— 包括"博物馆展柜"和"酒店背景墙"这种
根本不走 UV 打印的订单。这是典型的**批量薄内容**，对 6 个页面同时构成风险。

### 3.2 "Key Features" 面板信息量为零

```tsx
[{k:"Industry", v:p.industry}, {k:"Client Type", v:p.client}]
```

一个叫 "Key Features" 的模块，实际只有 2 行，且其中 1 行是被写坏的 `client`（见 §4）。
**这直接导致 §4 的数据损坏在页面上暴露三次**（Hero 徽章旁、Project Overview、Key Features）。

### 3.3 没有内链模块

全站 `internal-link-approved.md` 的 P-007 等提案里，案例页应链向产品/工艺/其他案例，
但**组件里根本没有渲染这些链接的位置** —— 这是组件级缺失，不是数据缺失。

---

## 4. ⚠️ `client` 字段被写坏（6 个里 3 个错、1 个泛化）

实测（从渲染后的 HTML 提取，非推测）：

| slug | DB `client`（实际渲染值） | 种子 `cases.ts` 的值 | DB `industry` | 判定 |
|---|---|---|---|---|
| `luxury-hotel-acrylic-feature-wall` | Grand Horizon Hotels Group | 同 | Hospitality | ✅ |
| `museum-exhibition-acrylic-vitrines` | National Heritage Museum | 同 | Museum & Culture | ✅ |
| `retail-chain-display-system` | **Accessories** | TechStyle Electronics | Retail | ❌ **被写成了产品分类词** |
| `cosmetics-brand-retail-displays` | **Cosmetics** | Lumière Cosmetics | Beauty & Cosmetics | ❌ **被写成了行业词** |
| `exhibition-stand-acrylic-construction` | **Industries** | GlobalTech Industries | Manufacturing | ❌ **被写成了行业词** |
| `corporate-office-acrylic-partitions` | **Technology Company** | NexGen Software Inc. | Technology | ❌ **被写成了泛化描述** |

**页面上实际长这样**：

```
Client Type        Accessories      ← 客户类型 = "Accessories"？
```

**两种可能，需要用户判断**（不能猜）：

| 解释 | 证据 | 如果是这个，正确的修法 |
|---|---|---|
| **A. 写串了**：admin 后台表单把 `client` 输入框绑错了字段，误填了分类/行业 | "Accessories"（产品分类）、"Cosmetics"（行业）、"Industries"（行业）—— 都是站内其他下拉框的选项值 | 按种子 `cases.ts` 的值回填 `client`，并修后台表单的字段绑定 |
| **B. 刻意匿名化**：客户名涉及商业机密，运营人员手动替换成泛化说法 | `corporate-office` 的 "Technology Company" 读起来像刻意去标识 | 保持匿名，但把字段标签从 "Client" 改成 "Client Type"／"Project Type"，并把整页的措辞改成不指代具体客户 |

**注意**：解释 A 和 B 的修法**完全不同**，不能混做。若是 A，回填真实客户名还需要确认
「这些客户是否同意在官网公开」，以及 `Lumière Cosmetics` 的带重音写法是否要保留。

**`exhibition-stand` 的 `industry` = "Manufacturing"** 也存疑 ——
它讲的是 GlobalTech 的国际展会展台，行业归类应该是"Exhibition & Trade Show"，
`Manufacturing` 像是没填对。这个字段同样**待确认**。

---

## 5. 七要素逐页 gap 分析

§2.4 要求的 7 个内容要素：
**客户背景 / 设计约束 / 材料工艺选择 / 尺寸与公差 / 质检标准 / 交付方式 / 客户成果**

图例：✅ 已有（来自现有 challenge/solution/results）· 🟡 部分 · ❌ 缺失

| 要素 | hotel | retail | museum | office | cosmetics | exhibition |
|---|---|---|---|---|---|---|
| 客户背景 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| 设计约束 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| 材料工艺选择 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| **尺寸与公差** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **质检标准** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **交付方式** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| 客户成果 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

**"客户背景"目前只是挑战段落的第一句**（"The client needed…" / "TechStyle needed…"），
没有行业背景、规模、决策链路、采购场景。

**"尺寸与公差"全缺** —— 只有 hotel 有 "12 meters wide by 4 meters tall"（整体尺寸），
**6 个案例页一个公差数字都没有**。对一个以精度为卖点的亚克力加工厂，
案例页完全不提公差是最大的内容缺口。

**"质检标准"全缺** —— 侧栏那个 "Quality Inspection" 只是流程名，不是质检标准。
没有 AQL、没有抽检比例、没有尺寸全检/抽检的区分。

**"交付方式"全缺** —— 没有包装方式、发货批次、Incoterms、运输方式、目的地。

### 5.1 现有 `results` 字段的核验需求

6 个 `results` 里有 **13 处成果性断言**：

| 案例 | 断言 |
|---|---|
| hotel | "featured in hospitality publications"；"zero defects"；"3 additional properties" |
| retail | "reduced per-store display costs by 35%"；"90% satisfaction" |
| museum | "passed … inspection on first submission"；"measured and certified" |
| office | "won a regional workplace design award"；"18% increase in satisfaction"；"5% under budget" |
| cosmetics | "1,500+ retail locations"；"28% increase in impulse purchases"；"60% lower cost" |
| exhibition | "40% increase in qualified leads"；"assembly time reduced from 8 hours to 3 hours" |

**这些断言无法从代码或数据库中验证。** 本批**不改、不删、不追加**，
但建议在 §6 的扩写中：
- 凡是**有原始凭证**的（订单数、检测报告、认证、award 名称）→ 补上具体名称/编号
- 凡是**只有百分比**的（35% / 18% / 28% / 40% / 60%）→ 注明测量方法与来源，否则降级为
  "客户反馈" 的表述，避免读起来像审计过的数据
- `museum` 的 "measured and certified" → `certified` 暗示第三方认证机构，
  **若无证书编号，建议改为 `measured on our own goniophotometer`**（若无设备则写 `[待补充]`）

---

## 6. 扩写方案

### 6.1 分层原则

```
第 1 层（现在就能做，不需客户配合）
  ├ 补 7 个内容要素的「板块结构」+ 现有数据的重组
  ├ 每个缺失要素写明「通用工艺说明」并显式标注
  ├ 加工艺参数表（模板 + 已知的材料/厚度/尺寸）
  ├ 加内链模块（产品 3-5 / 工艺 2-3 / 案例 2-3）
  ├ 修 Article schema（image / datePublished / dateModified）
  ├ 图片走 next/image + 补 width/height + 补 alt + 压到 <200KB
  └ 修 mfgSteps 静态化 → 按案例改
第 2 层（需要客户提供）
  ├ 每个案例补 3-5 张实拍图
  ├ 尺寸与公差：具体尺寸 + 公差（如 ±0.2mm）
  ├ 质检标准：抽检比例 / AQL / 检验项目
  └ 交付方式：包装 / 批次 / Incoterms
第 3 层（需要事实核验）
  └ results 断言的凭证（证书编号、报告编号、award 全称）
```

### 6.2 目标结构（每个案例页统一）

```
Hero：标题 / 行业 / 客户类型 / 1 张主图
 ├ Project Overview
 │   ├ Client（客户）              ← [待补充：客户主体 / 行业背景]
 │   ├ Challenge（挑战）            ← 现有 challenge
 │   └ Constraints（设计约束）      ← 🟡 从 challenge 里抽 + [待补充]
 ├ Solution
 │   ├ Approach（方案概述）          ← 现有 solution
 │   ├ Materials & Process（材料与工艺）← 🟡 从 solution 抽 + 通用工艺说明
 │   └ Specifications（规格与公差表）← 🟡 已知项 + [待补充：公差]
 ├ Quality Control（质检标准）      ← ❌ [待补充：抽检比例/检验项] + 通用质检说明
 ├ Delivery（交付方式）             ← ❌ [待补充：包装/批次/贸易条款]
 ├ Results（客户成果）              ← 现有 results（凭证 [待补充]）
 ├ Manufacturing Process（本次项目实际工艺链）← 🔧 替换静态 mfgSteps
 ├ Gallery（图集 4-8 张）            ← 🔧 新增：[待补充：实拍图]
 ├ Related Products（3-5）          ← 🔧 新增
 ├ Related Services（2-3）          ← 🔧 新增
 └ Related Projects（2-3）          ← 🔧 新增
```

### 6.3 各案例页的「本次项目实际工艺链」（替换静态 `mfgSteps`）

> 依据：各案例现有 `solution` 字段里明确提到的工序。**只做已有信息的重排，不新增工序**。

| 案例 | 现有 solution 提到的工序 | 建议的工艺链 |
|---|---|---|
| hotel | CNC-cut（切割）、interlock tongue-and-groove（拼装）、UV-stabilized printing（印刷）、embedded gold leaf + LED-diffusing layer（复合） | Panel Fabrication → CNC Cutting → Gold Leaf & LED Layer Integration → UV Printing → Tongue-and-Groove Interlocking → Assembly → Quality Inspection |
| retail | tool-free assembly（免工具装配）、flat-pack shipping（平板包装） | Product Design → Laser Cutting → Edge Polishing → Bonding → Modular Assembly Design → Flat-Pack Verification → Quality Inspection |
| museum | precision-machined joints（精加工榫接）、sealed with silicone（硅胶封接）、UV-filtering panels（UV 滤片）、sealed base compartments（密封底仓） | Material Selection → CNC Machining of Joints → UV-Filter Panel Fabrication → Silicone Sealing → Base Compartment Assembly → Optical Clarity Check → Quality Inspection |
| office | frosted partitions（磨砂隔断）、etched core values（蚀刻）、embedded colored acrylic layers（复合色层）、light boxes（灯箱） | Panel Cutting → Frosting → Etching → Color Layer Lamination → Light Box Fabrication → Installation Hardware → Quality Inspection |
| cosmetics | polished clear acrylic（抛光）、rose gold mirror accents（玫瑰金镜面）、interchangeable graphic panels（可换画面）、LED lighting channels（LED 灯槽）、magnetic system（磁吸） | Design Development → Polishing → Mirror Accent Application → LED Channel Integration → Magnetic Component Assembly → Graphic Panel Slotting → Individual QC → Protective Packaging |
| exhibition | lightweight aluminum frames（铝框）、backlit graphics（背光画面）、display shelves（展示层板）、touch-screen mounts（触屏支架）、flat-packing wheeled cases（轮箱） | Frame Fabrication → Acrylic Panel Cutting → Backlit Graphic Application → Shelf & Mount Assembly → Flat-Pack & Case Verification → On-Site Assembly Support → Quality Inspection |

> ⚠️ 上表里的每一项都能在对应案例的 `solution` 字段中找到出处；
> 标注为"通用工艺说明"的部分（若后续补充）必须显式区分。

### 6.4 规格与公差表（模板）

> **所有数值必须来自真实订单记录。** 下表是**空模板**，
> 已知项（材料、用途）来自现有 solution，未知项标 `[待补充]`。

| 项目 | 值 | 来源 |
|---|---|---|
| 材料 | `[待补充：板材牌号]` | 来自现有 solution 的描述可先写"cast acrylic (PMMA)" |
| 板材厚度 | `[待补充：mm]` | — |
| 表面处理 | `[待补充：diamond polished / flame polished / as-cut]` | — |
| 成品最大尺寸 | `[待补充：mm]` | — |
| 关键配合公差 | `[待补充：± mm]` | — |
| 单件重量 | `[待补充：kg]` | — |
| 拼缝宽度 | `[待补充：mm]` | hotel 案例尤其需要 |
| 数量 | `[待补充：件]` | ⚠️ 不得沿用未核实的数字 |

### 6.5 内链模块（§2.4 要求：产品 3-5 + 工艺 2-3 + 案例 2-3）

**这是当前案例页完全缺失的模块**（§3.3）。需要新增一个组件，例如
`src/components/shared/RelatedContent.tsx`，并在案例页与产品页复用。

各案例的建议链接（**目标均为站上真实存在的页面，已核对**）：

| 案例 | 相关产品（3-5） | 相关工艺（2-3） | 相关案例（2-3） |
|---|---|---|---|
| hotel | `acrylic-light-box`（灯箱）、`custom-acrylic-display`（展示）、`acrylic-sign`（标识牌）、`acrylic-business-signs` | `diamond-polishing`（背景墙靠镜面边）、`bonding-assembly`、`uv-printing` | `corporate-office-acrylic-partitions`、`exhibition-stand-acrylic-construction` |
| retail | `acrylic-displays-2`（分类）、`acrylic-signs-2`（分类）、`acrylic-magazine-display-shelf`、`custom-acrylic-display`、`display-riser` | `laser-cutting`、`bonding-assembly`、`diamond-polishing` | `cosmetics-brand-retail-displays`、`exhibition-stand-acrylic-construction` |
| museum | `dustproof-acrylic-display-case`、`acrylic-specimen-display-window`、`acrylic-clothing-display-window`、`acrylic-storage-box`、`custom-acrylic-display` | `laser-cutting`、`diamond-polishing`、`bonding-assembly` | `luxury-hotel-acrylic-feature-wall`、`exhibition-stand-acrylic-construction` |
| office | `custom-acrylic-display`、`branded-desktop-sign`、`acrylic-office-signs`、`acrylic-wayfinding-signs`、`acrylic-business-signs` | `uv-printing`、`bonding-assembly`、`diamond-polishing` | `luxury-hotel-acrylic-feature-wall`、`corporate-office-acrylic-partitions`（同类办公场景） |
| cosmetics | `acrylic-cosmetic-display-rack`、`acrylic-cosmetic-box`、`acrylic-nail-display`、`acrylic-makeup-organizer`（**若不存在则换 `acrylic-jewelry-tray`**）、`custom-acrylic-display` | `diamond-polishing`、`uv-printing`、`bonding-assembly` | `retail-chain-display-system`、`museum-exhibition-acrylic-vitrines` |
| exhibition | `acrylic-display-tray`、`custom-acrylic-display`、`acrylic-display-rack-for-electronic-products`、`acrylic-sign` | `laser-cutting`、`bonding-assembly`、`uv-printing` | `retail-chain-display-system`、`museum-exhibition-acrylic-vitrines` |

> **锚文本规范**（§3.2）：2-8 词、描述目标内容、禁止 "read more"/"click here"、
> 同一目标在同一页面最多 2 次。**不得使用品牌名作通用锚文本。**
>
> ⚠️ 上表中的 `acrylic-makeup-organizer` **我尚未核实是否存在** ——
> 执行前需逐一验证每个目标 slug 存在且返回 200。
> 由于任务一 §5 发现站内有 16 个产品的 `name` 与 slug 不符，
> 链接到这些产品时**锚文本应与目标页实际产品名一致**，否则会复制任务二 §5.3 的锚文本错配问题。

### 6.6 图片方案

| 项 | 现状 | 目标 |
|---|---|---|
| 数量 | 1 张 | 4-8 张 `[待补充：实拍图]` |
| 尺寸 | 21:9 单图 | 主图 1200×1200 + 场景图 + **尺度参照图**（§5.6 明确要求，亚克力品类无尺度参照会直接导致退货） |
| 格式 | Supabase Storage 原图 | 走 `next/image`（自动 avif/webp + lazy + 尺寸协商） |
| 体积 | 最大 **4283 KB** | 主图 <200 KB，其余 <150 KB |
| `width`/`height` | ❌ 无 | ✅ 必须有（CLS） |
| `alt` | `p.title` | `{产品名} — {视角/特征}`，如 `Backlit acrylic feature wall — lobby installation view` |

> **压缩是纯技术活，不需要客户提供**：6 张图压缩到 <200 KB 是可执行的。
> 但**补到 4-8 张必须客户/拍摄提供**，标 `[待补充]`。

### 6.7 Article schema 修复

`src/lib/schema.ts` 的 `generateArticleSchema` 当前：

```ts
export function generateArticleSchema(post: BlogPost | CaseStudy) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: "excerpt" in post ? post.excerpt : post.challenge,
    datePublished: "date" in post ? post.date : undefined,
    author: "author" in post ? { "@type": "Person", name: post.author } : undefined,
    publisher: { "@type": "Organization", name: SITE_NAME },
  };
}
```

案例页的问题：
- ❌ **无 `image`**（§5.3 要求）
- ❌ **无 `datePublished`** —— `CaseStudy` 类型没有 `date` 字段，条件判断直接落空
- ❌ **无 `dateModified`**（§2.5 对博客页明确要求，案例页同样应有）
- ⚠️ `description` 取 `post.challenge`（250+ 字符的原始挑战描述）—— **schema description 与 meta description 不一致**，
  应与页面的 meta description 同源（见任务二 §3.7）

**修法**：
1. `case_studies` 表加 `date` / `date_modified` 两列（**需 SQL**）→ 或用 `updated_at` 兜底
2. `generateArticleSchema` 增加 `image: post.image ? [post.image] : undefined`
3. `description` 改为与 meta description 同一个来源
4. 保留 `author`（案例页目前没有 author 字段 → 需加，或统一用 Organization 作为 author）

> ⚠️ 改动 `generateArticleSchema` 会**同时影响博客页**（BlogPost 也有 `date`/`author`）。
> 必须加类型分支，避免博客页回归 —— **博客页当前的 Article schema 是符合 §2.5 的，只补不改。**

---

## 7. 预期改动文件清单（**待批准后执行**）

| 文件 | 改动 | 涉及 SQL |
|---|---|---|
| `src/app/[locale]/projects/[slug]/page.tsx` | 新增 Quality Control / Delivery / Specifications / Gallery / Related* 板块；`mfgSteps` 改为按案例取值；图片改 `next/image` + width/height | 否 |
| `src/components/shared/RelatedContent.tsx`（新建） | 复用型"相关产品/工艺/案例"组件 | 否 |
| `src/data/cases.ts` | 补 `mfgSteps` 字段（按 §6.3 表） | 否 |
| `src/lib/types.ts` | `CaseStudy` 加 `mfgSteps?` / `date?` / `dateModified?` / `author?` / `images?` | 否 |
| `src/lib/schema.ts` | `generateArticleSchema` 补 `image` / `dateModified`，`description` 改同源 | 否 |
| DB `case_studies` | 修 `client` 字段（3+1 个）；加 `date`/`date_modified`/`author`/`images` 列；补 `mfg_steps` | **是** |
| DB `case_studies` | 补 6 个案例的规格/质检/交付段落 | **是**（内容待客户确认后执行） |

---

## 8. 风险

| 风险 | 等级 | 缓解 |
|---|---|---|
| 扩写内容变成"通用模板"，6 页又雷同 | **高** | 每页的规格表、质检标准、交付方式必须填各自的值；无法填的标 `[待补充]` 而非写通用话术 |
| 编造客户名/订单量/成果 | **高** | 红线见 §0；`[待补充]` 占位；用户审阅时逐条核对 |
| 复用 `results` 里无法验证的断言 | 中 | §5.1 已逐条列出；建议补凭证或降级表述，**本批不改** |
| 新增 `RelatedContent` 组件影响产品页 | 中 | 该组件只在案例页接入，产品页复用需另行评审 |
| `generateArticleSchema` 改动波及博客页 | 中 | 加类型分支；博客页 schema 本批**只读验证不改** |
| 图片压缩后画质不足 | 低 | 主图 <200 KB 对 1200×1200 足够；亚克力透明件需保留高光细节，压完人眼比对 |
| 案例页增加内容后加载变慢 | 低 | 图片走 next/image + lazy；正文纯文本增量很小 |

---

## 9. 待用户确认事项

1. **`client` 字段到底是写串了还是刻意匿名化？**（§4）—— 决定修法，也决定要不要回填真实客户名。
2. **`exhibition-stand` 的 `industry` = "Manufacturing"** 是否要改为 "Exhibition & Trade Show"？
3. **是否接受"第一层"（结构 + 内链 + schema + 图片优化）先落地、"第二层"（实拍图 + 真实规格/质检/交付）等客户资料到位再补？**
   —— 这是本方案的核心建议：**先把结构和可独立完成的部分做掉，用 `[待补充]` 占位，
   避免为了凑 900 词而写空话**（空话凑字数对收录和转化都是负作用）。
4. **§5.1 的 13 处成果断言** —— 是否需要向客户/内部索取凭证？在拿到凭证前保持原样还是先降级表述？
5. `results` 里的 "certified"、"won a regional workplace design award" 这类表述，
   是否有具体的证书/奖项名称可以补上？
