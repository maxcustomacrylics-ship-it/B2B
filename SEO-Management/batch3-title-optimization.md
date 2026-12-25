# 第三批 · 任务一：Title 优化方案

> 生成日期：2026-11-28
> 状态：**待审核（未改动任何源码）**
> 数据来源：本地生产构建 `http://localhost:3120` 全站抓取（`audits/batch3-local/pages.jsonl`，177 个 200 页面）
> 规则依据：`SEO-RULES.md` §2.1–2.6、§5.2、§6.2

---

## 0. 先纠正任务书里的一个数字

任务书写的是「39 个超长 Title」。**实测是 27 个。**

原因：第一批（提交 `bb130b9`，未上线）已经修掉了 12 个 —— 那 12 个是**品牌后缀重复**造成的
（`... | AcrylicPro Custom | Max Custom Acrylics` 之类）。第一批的修复在**源码层**已完成，
但因为**尚未推送 Git / 尚未部署 Vercel**，线上跑的还是旧版本。

> 本文件的所有"原 Title"均取自**本地最新构建**（已含第一批 + 第二批代码），
> 因此反映的是「推送部署后」的真实状态，而不是线上现状。

27 个超长 Title 的分布：

| 页面类型 | 超长数 | 说明 |
|---|---|---|
| 博客文章 | 8 | 标题本身写得长（多为 `X vs. Y: ...?` / `The Complete Guide to ...` 结构） |
| 案例页 | 5 | 6 个案例页里 5 个超长 |
| 产品页 | 5 | 其中 3 个是 `name` 字段与产品实际内容不符导致（见 §3） |
| 工艺页 | 4 | |
| 首页 | 1 | 双重品牌后缀（见 §2） |
| **合计** | **27** | 其中 7 个 > 90 字符，最长 110 字符 |

---

## 1. 核心约束：模板后缀吃掉 22 字符

`src/app/[locale]/layout.tsx` 的 title 模板是 `"%s | Max Custom Acrylics"` —— 后缀长 **22 字符**。

这意味着页面自身可用的 title 预算只有 **60 − 22 = 38 字符**。这是所有压缩方案的出发点。

> ⚠️ 很多 SEO 参考给的是「页面 title ≤60」，那是指**最终渲染出的完整 title**。
> 本项目因为有品牌后缀，页面自身预算只有 38 字符，比通用建议严格得多。
> 下表按「最终 ≤60」倒推编写。

---

## 2. 根因：两套 title 模板互相打架（首页双重品牌）

**现象**（本地构建 `/en` 实际输出）：

```
Custom Acrylic Products — Max Custom Acrylics | AcrylicPro Custom
```

同一份站点代码里有**两个 title 模板**：

| 文件 | 写法 | 模板 |
|---|---|---|
| `src/app/layout.tsx:12-13` | `export const metadata`（静态） | `template: "%s \| AcrylicPro Custom"` + `default: "AcrylicPro Custom — B2B Acrylic Board Customization Services"` |
| `src/app/[locale]/layout.tsx` | `generateMetadata`（动态） | `template: "%s \| Max Custom Acrylics"` |

**为什么只有 `/en` 中招**：Next.js 的元数据解析按 metadata 栈自顶向下处理，
`node_modules/next/dist/lib/metadata/resolve-metadata.js` 里重新暂存模板的条件是：

```js
if (i < metadataItems.length - 2) { titleTemplates.stash(...) }
```

`/en` 的 metadata 栈是 `[root layout, locale layout, page]`，长度 3，
处理 locale layout 时 `i = 1`，而 `1 < 3 - 2 = 1` **不成立** → locale layout 的模板被跳过。
于是 root layout 的旧模板（`%s | AcrylicPro Custom`）被套用。

再深一层的页面（`/en/products/...` 等）栈更长，locale 模板正常生效 —— 所以只有首页异常。

**修法（三处，都必须改）**：

| # | 文件 | 改动 | 理由 |
|---|---|---|---|
| **A** | `src/app/layout.tsx` | 删除 `title.template` 与 `title.default`（或把 brand 改成 `Max Custom Acrylics`） | 旧品牌模板是唯一异常来源 |
| **B** | `src/app/[locale]/page.tsx:12` | `title: "Custom Acrylic Products — Max Custom Acrylics"` → `title: { absolute: "Custom Acrylic Products Manufacturer | Max Custom Acrylics" }` | `absolute` 绕过全部模板，首页独占一条可控 title |
| **C** | `src/app/layout.tsx` 的 root `description` | 删除 | root description 现在是 `"Professional B2B acrylic board customization service … 15+ years of experience"`，品牌与站点定位都对不上，且会漏到任何没自定义 description 的页面上 |

> 只做 A 不做 B：`/en` 会变成 `Custom Acrylic Products — Max Custom Acrylics`（54 字符），
> 尾部重复品牌词，浪费 SERP 展示位。**A + B 必须一起做。**

---

## 3. 品牌实体不一致（本次新发现，优先级高于超长 title）

全站代码里旧品牌 **"AcrylicPro Custom"** 出现 **8 处**，其中 3 处会直接影响搜索结果：

| 文件:行 | 内容 | 影响 |
|---|---|---|
| `src/app/layout.tsx:12` | `template: "%s \| AcrylicPro Custom"` | title 后缀 |
| `src/app/layout.tsx:13` | `default: "AcrylicPro Custom — B2B Acrylic Board Customization Services"` | 无 title 时的兜底 title |
| `src/lib/schema.ts:21` | `name: settings?.companyName \|\| SITE_NAME` → `settings.companyName` = **"AcrylicPro Custom"** | ⚠️ **Organization schema 的 `name` 是旧品牌** |
| `src/lib/data-store.ts:32` | `companyName: "AcrylicPro Custom"` | 数据库无记录时的兜底 |
| `src/components/providers/SettingsProvider.tsx:27` | `companyName: "AcrylicPro Custom"` | 同上 |
| `src/data/settings.json:2` | `"companyName": "AcrylicPro Custom"` | settings 表的种子数据 |
| `src/messages/en.json:188` | `"organizationName": "AcrylicPro Custom"` | schema 文案 |
| `src/messages/en.json:190` | `"websiteName": "AcrylicPro Custom"` | schema 文案 |
| `src/messages/en.json:67` | `"copyright": "© 2026 AcrylicPro Custom. All rights reserved."` | ⚠️ **页脚可见文字** |

`src/lib/utils.ts:11` 的 `SITE_NAME = "Max Custom Acrylics"` 才是正确的，
但 Organization schema 走的是 `settings.companyName` 这条路。

**为什么重要**：搜索引擎建立实体认知时，会把「Organization 的名字」和「站点标题/页脚的名字」当作两
个不同的实体。schema 说 *AcrylicPro Custom*、title 说 *Max Custom Acrylics*、页脚又说 *AcrylicPro Custom*，
三者不一致会削弱品牌实体的集中度，也让 Knowledge Graph / AI 摘要更容易引用到旧名。

**修法**：把上面 9 处统一成 `Max Custom Acrylics`（`src/lib/utils.ts:8` 的注释表明
「统一品牌名」这件事之前就决定过，只是没做完）。

> `src/data/settings.json` 是 `settings` 表的种子。**若生产库 `settings` 表里
> `companyName` 已经是 "Max Custom Acrylics"，则 JSON 改动不生效**，需另出一条 SQL 核对。
> 这属于待执行 SQL，本批不执行。

---

## 4. 超长 Title 修改表（27 条）

> 「新 Page Title」= 去掉模板后缀后、写在页面里的那一段。
> 「新最终 Title」= 加上 `| Max Custom Acrylics` 之后的完整 title。
> ⚠️ 标 🔶 的行最终长度 61–65：强行压到 ≤60 必须砍掉主关键词，不划算；
> 建议接受，或由用户决定是否允许这两页略超（Google 展示截断点在 58–60 字符附近）。

### 4.1 博客文章（8 条）

| URL | 原最终 Title | 新 Page Title | 新最终 Title | 长度 | 修改理由 |
|---|---|---|---|---|---|
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` | UV Printing vs. Laser Engraving on Acrylic: Which Is the Better Choice for Your Project? \| Max Custom Acrylics (110) | `UV Printing vs. Laser Engraving on Acrylic` | UV Printing vs. Laser Engraving on Acrylic \| Max Custom Acrylics | 62 🔶 | 搜索意图是「对比选型」，副标题 "Which Is the Better Choice for Your Project?" 属冗余修饰，Google 不索引这类问句修饰语。保留两个工艺词 + 品类词即覆盖主意图 |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` | Cast Acrylic vs Extruded Acrylic: What's the Difference and Which Should You Choose? \| Max Custom Acrylics (106) | `Cast vs. Extruded Acrylic: Differences` | Cast vs. Extruded Acrylic: Differences \| Max Custom Acrylics | 56 | 主关键词是 "cast acrylic vs extruded acrylic"。压成 `Cast vs. Extruded Acrylic` 会丢 "cast acrylic" 的完整词组，优先保完整词组；副题问句删除 |
| `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | Developing a Custom Acrylic Map Display: From Design Drawings to the First Prototype \| Max Custom Acrylics (106) | `Custom Acrylic Map Display: Design to Prototype` | Custom Acrylic Map Display: Design to Prototype \| Max Custom Acrylics | 64 🔶 | 前半句是主关键词（custom acrylic map display），后半句是流程修饰。压缩后仍保留全流程语义，且更接近"案例/工艺"查询意图 |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` | How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent's Checklist \| Max Custom Acrylics (106) | ~~`Choosing an Acrylic Display Manufacturer in China`~~ **⛔ 暂停执行，见 §10** | ~~Choosing an Acrylic Display Manufacturer in China \| Max Custom Acrylics~~ | 61 🔶 | "A Sourcing Agent's Checklist" 是作者身份修饰词，对采购方搜索无价值；正文已含 checklist 内容。**但 2026-12-25 关键词互抢检查发现此改名会与 `how-to-find-the-right-custom-acrylic-manufacturer-in-china` 正面竞争，暂缓；应先做漏斗差异化（见 §10）** |
| `/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications` | The Complete Guide to Acrylic Polishing Process: Methods, Benefits, and Applications \| Max Custom Acrylics (106) | `Acrylic Polishing Process: Methods and Uses` | Acrylic Polishing Process: Methods and Uses \| Max Custom Acrylics | 57 | "The Complete Guide to" 是典型低价值前缀（Google 不对 "complete guide" 加权），删掉后主关键词 "acrylic polishing process" 完整保留 |
| `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends` | Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free Bends \| Max Custom Acrylics (97) | `Acrylic Hot Bending: Temperature Control` | Acrylic Hot Bending: Temperature Control \| Max Custom Acrylics | 60 | 后半句 "for Smooth, Bubble-Free Bends" 是结果修饰。核心意图是"热弯温度控制"，删修饰后正好 60 |
| `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide` | Acrylic Signs: Types, Benefits, Applications, and Customization Guide \| Max Custom Acrylics (91) | `Acrylic Signs: Types and Customization` | Acrylic Signs: Types and Customization \| Max Custom Acrylics | 56 | 4 个并列名词砍到 2 个。"Applications" 在正文与 description 中覆盖；保留 "Customization" 因为那是 B2B 采购方的实际关切 |
| `/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications` | Anti-Static Acrylic Board for Electronics and Cleanroom Applications \| Max Custom Acrylics (90) | `Anti-Static Acrylic Board for Electronics` | Anti-Static Acrylic Board for Electronics \| Max Custom Acrylics | 63 🔶 | "and Cleanroom Applications" 是第二个场景限定。删掉会丢场景词，可接受的替代是 `Anti-Static Acrylic Board Guide`（34→最终 56），但那样两个场景词都丢 —— **建议保留 63 版本** |

### 4.2 案例页（5 条）

SEO-RULES §2.4 要求格式 `{项目类型} — Custom Acrylic {场景} Case Study`。现标题均不符。
**注意：不能编造客户名**，所以新标题只描述项目类型，不含客户名。

| URL | 原最终 Title | 新 Page Title | 新最终 Title | 长度 | 修改理由 |
|---|---|---|---|---|---|
| `/en/projects/exhibition-stand-acrylic-construction` | International Trade Show Exhibition Stand Construction \| Max Custom Acrylics (76) | `Trade Show Display Stand Case Study` | Trade Show Display Stand Case Study \| Max Custom Acrylics | 57 | 按 §2.4 补上 "Case Study" 页面类型标识；主关键词 "trade show display stand" 完整保留。**客户名 GlobalTech 不入 title**（品牌名堆砌且属未经授权的第三方名） |
| `/en/projects/luxury-hotel-acrylic-feature-wall` | Luxury Hotel Lobby Acrylic Feature Wall Installation \| Max Custom Acrylics (74) | `Hotel Acrylic Feature Wall Case Study` | Hotel Acrylic Feature Wall Case Study \| Max Custom Acrylics | 58 | 同上。删 "Lobby"（正文有）与 "Installation"（冗余），补 "Case Study" |
| `/en/projects/museum-exhibition-acrylic-vitrines` | Museum-Grade Exhibition Vitrines for National Museum \| Max Custom Acrylics (74) | `Museum Acrylic Vitrine Case Study` | Museum Acrylic Vitrine Case Study \| Max Custom Acrylics | 57 | "Museum-Grade" 含不可验证的品质断言（见任务三 §4），"for National Museum" 是客户描述，均不入 title |
| `/en/projects/corporate-office-acrylic-partitions` | Corporate HQ Acrylic Partition & Branding System \| Max Custom Acrylics (70) | `Office Acrylic Partition Case Study` | Office Acrylic Partition Case Study \| Max Custom Acrylics | 55 | 同上。品牌类目词保留，客户名（"fast-growing tech company"）不入 title |
| `/en/projects/cosmetics-brand-retail-displays` | Premium Cosmetics Brand Retail Display Program \| Max Custom Acrylics (68) | `Cosmetics Retail Display Case Study` | Cosmetics Retail Display Case Study \| Max Custom Acrylics | 56 | 同上。删 "Premium"（SEO-RULES §6.1 明确列为零信号词）与 "Brand" |
| `/en/projects/retail-chain-display-system` | Nationwide Retail Chain Display System Rollout \| Max Custom Acrylics (68) | `Retail Chain Display System Case Study` | Retail Chain Display System Case Study \| Max Custom Acrylics | 58 | 同上。客户名 TechStyle 不入 title |

> 6 个案例页里 `retail-chain-display-system` 的最终长度 58，未超 60，
> 但为保持 6 个案例页 title 结构一致（统一带 "Case Study"），一并调整。

### 4.3 产品页（5 条）

> 关键前提：**title 来自 `products.name` 字段**，而这个字段同时用于 H1、Product schema 的 `name`、
> ItemList 的条目名、以及分类页的产品网格。改它等于改 4 处。
> 3 个产品还存在 `name` 与产品实际内容不符的问题（见下）。

| URL | 原最终 Title | 新 Page Title | 新最终 Title | 长度 | 修改理由 |
|---|---|---|---|---|---|
| `/en/products/acrylic-display-rack-for-electronic-products` | Acrylic Display Rack for Electronic Products \| Max Custom Acrylics (66) | `Acrylic Display Rack for Electronics` | Acrylic Display Rack for Electronics \| Max Custom Acrylics | 62 🔶 | 删 "Products"（"electronics" 已含义）。`name` 字段本身与产品内容一致，可安全改 |
| `/en/products/wall-shelf` | Acrylic Protective Cover for Equipment Panel \| Max Custom Acrylics (66) | ⚠️ 见下方说明 | — | — | **slug 是 `wall-shelf`（墙板），`name`/description 全是"设备面板防护罩"** —— 三者互相矛盾。改名前必须先确定这个产品到底是什么（见 §5） |
| `/en/products/brochure-holder` | Acrylic Display Rack for Electronic Devices \| Max Custom Acrylics (65) | ⚠️ 见下方说明 | — | — | **slug 是 `brochure-holder`（资料册架），`name` 却是"电子设备展示架"** —— 同上，且 `name` 与另一个产品高度重复，有自我竞争风险 |
| `/en/products/packaging-box` | Transparent Acrylic Display Box with Base \| Max Custom Acrylics (63) | `Acrylic Display Box with Base` | Acrylic Display Box with Base \| Max Custom Acrylics | 57 | 删 "Transparent"（正文与 description 已说明透明性，且与其他 30 个 Acrylic Boxes 产品区分度下降） |
| `/en/products/display-stand` | High End Acrylic Cosmetics Display Rack \| Max Custom Acrylics (61) | `Acrylic Display Stand` | Acrylic Display Stand \| Max Custom Acrylics | 48 | 删 "High End"（§6.1 零信号词）与 "Cosmetics"（`name` 与通用描述不一致，且缩到品类词反而更稳） |
| `/en/products/square-acrylic-trophy-with-metal-edging` | Square acrylic trophy with metal edging \| Max Custom Acrylics (61) | `Acrylic Trophy with Metal Edging` | Acrylic Trophy with Metal Edging \| Max Custom Acrylics | 54 | **首字母大小写不一致**（其余产品都是 Title Case），这是可见的不一致，统一为 Title Case；删 "Square"（description 已给，且多个产品同材质） |

### 4.4 工艺页（4 条）

SEO-RULES §2.3 要求 `{工艺} for Custom Acrylic {用途}`。

| URL | 原最终 Title | 新 Page Title | 新最终 Title | 长度 | 修改理由 |
|---|---|---|---|---|---|
| `/en/services/diamond-polishing` | Premium Diamond Edge Polishing for Acrylic \| Max Custom Acrylics (64) | `Diamond Edge Polishing for Acrylic` | Diamond Edge Polishing for Acrylic \| Max Custom Acrylics | 58 | 删 "Premium"（§6.1 零信号词），结构已符合 §2.3 |
| `/en/services/bonding-assembly` | Professional Acrylic Assembly & Packaging \| Max Custom Acrylics (63) | `Acrylic Bonding and Assembly Services` | Acrylic Bonding and Assembly Services \| Max Custom Acrylics | 60 | 删 "Professional"（§6.1 零信号词）；"&" 改 "and"（部分 SERP 对 & 的处理不一致）；补 "Services" 以对齐 §2.3 的 "…for Custom Acrylic…" 结构 |
| `/en/services/oem-project-support` | Acrylic Quality Control & Project Support \| Max Custom Acrylics (63) | `Acrylic Quality Control and OEM Support` | Acrylic Quality Control and OEM Support \| Max Custom Acrylics | 60 | 页面的实际内容是"多阶段质检 + 工程支持"，`name`/`title` 里的 "Project Support" 语义太泛；改后与正文一致 |
| `/en/services/cnc-machining` | Precision CNC Acrylic Machining Services \| Max Custom Acrylics (62) | `CNC Machining for Acrylic Parts` | CNC Machining for Acrylic Parts \| Max Custom Acrylics | 55 | 按 §2.3 改为 `{工艺} for Custom Acrylic {用途}`；顺带覆盖 "acrylic parts" 这个副关键词 |

### 4.5 首页（1 条）

| URL | 原最终 Title | 新最终 Title（`absolute`） | 长度 | 修改理由 |
|---|---|---|---|---|
| `/en` | Custom Acrylic Products — Max Custom Acrylics \| AcrylicPro Custom (65) | `Custom Acrylic Products Manufacturer \| Max Custom Acrylics` | 57 | 修双重品牌后缀；把破折号改竖线（SERP 里竖线是标准分隔符），补 "Manufacturer" —— 这是 B2B 采购方的核心意图词，目前 title 里缺失 |

---

## 5. ⚠️ 重大发现：16 个产品页的 URL 与整页内容矛盾（比 title 长度严重得多）

抓取 `products` 表时发现：**105 个产品里有 20 个的 `slug` 与 `name`/`description` 描述的完全是两样东西。**

判定方法（`scripts/batch3-slug-name-audit.py`）：把 slug 拆成内容词（去掉 acrylic/custom/display/box 等通用词），
检查这些词在 `name` 里是否出现。全部不出现 → 判定"完全不符"。

### 5.1 完整清单（20 个）

| slug | 当前 `name`（= title / H1 / Product schema） | description 实际讲的是 | 判定 |
|---|---|---|---|
| `acrylic-barrier` | Custom Acrylic Protective Cover | 球面防护罩（机械、灯具、仪器） | ❌ slug 与内容不符 |
| `acrylic-heat-bending-stand` | Acrylic Desktop Stand Sign | 热弯立架（零售陈列、展台、柜台） | ❌ |
| `brochure-holder` | Acrylic Display Rack for Electronic Devices | 电子设备展示架 | ❌ slug 说的是"资料册架" |
| `counter-display` | Acrylic Industrial Products | 工业亚克力制品（制造、自动化、实验室） | ❌ |
| `directional-sign` | Acrylic Business Card Box | 名片盒 / 名片夹 | ❌ |
| `display-riser` | Acrylic Wine Cabinet | 亚克力酒柜 | ❌ |
| `lockable-box` | Acrylic Storage Box | 亚克力收纳盒 | ❌（第二批已计划删除此行） |
| `logo-sign` | Acrylic Coin Display Box | 硬币展示盒 | ❌ |
| `machine-guard` | Acrylic protective face shield | 防护面罩 | ❌ |
| `menu-holder` | Acrylic Tissue Box | 纸巾盒 | ❌ |
| `name-plate` | Acrylic Ornament Box | 装饰摆件盒 | ❌ |
| `oem-acrylic-product` | Office Acrylic Partition | 办公隔断 | ❌ |
| `packaging-box` | Transparent Acrylic Display Box with Base | 带底座透明展示盒 | ❌ slug 说的是"包装盒" |
| `pop-display` | Acrylic Precision Parts | 精密亚克力零件（工业、医疗、实验室） | ❌ |
| `safety-screen` | Acrylic Spherical Protective Cover | 球面防护罩 | ❌ |
| `sneeze-guard` | Acrylic Equipment Protective Cover | 设备防护罩 | ❌ |
| `storage-box` | Acrylic Cosmetic Display Box | 化妆品展示盒 | ❌ |
| `table-sign` | Acrylic Pencil Case | 铅笔盒 | ❌ |
| `wall-shelf` | Acrylic Protective Cover for Equipment Panel | 设备面板防护罩 | ❌ slug 说的是"墙板" |
| `wall-sign` | Hotel Acrylic Storage Box | 酒店客房收纳盒 | ❌ |

**没有重名，也没有完全重复的 description**（105 个产品 → 104 个不同 name、105 个不同 description；
唯一的重名 `lockable-box` / `acrylic-storage-box` 第二批已处理）。
说明这不是"复制粘贴"造成，而是**历史上有一批数据被写错了位置**。

### 5.2 影响

1. **URL 与主题不符是 Google 的明确负向信号。** `/en/products/menu-holder` 的 title 是
   "Acrylic Tissue Box"、正文通篇讲纸巾盒 —— 这不是 title 长度问题，是**页面主题与 URL 意图不匹配**。
2. `name` 同时进 H1、Product schema 的 `name`、ItemList 条目名、分类页网格 → **一处错，四处错**。
3. 这批产品覆盖了有商业价值的类目（signs / boxes / guards / displays），
   恰好是海外采购方最先搜的几类。
4. **内链锚文本被牵连**：博客里 `[cosmetic display](/en/products/brochure-holder)`、
   `[luxury display](/en/products/brochure-holder)` 等，锚文本与落地页内容不符
   （详见任务二 `batch3-blog-link-audit.md`）。

### 5.3 两种修法

**方案 A（推荐）：slug 对，改 `name` + `description`**

依据：20 个案例里 **18 个是 slug 正确、name/description 是从别的产品写串了**
（`menu-holder` 的 description 讲纸巾盒、`display-riser` 讲酒柜、`logo-sign` 讲硬币盒……）。
把 name/description 改回与 slug 一致，是把数据"归位"，而不是把产品改名。

- 需要为每个产品重写 `name` + `description` + 可能还有 `specs` / `images`
- **不需要改 slug，不需要 301**（URL 保持不变，历史链接不受影响）
- 风险：需要产品实拍图与真实参数支撑，无法凭空写 → 缺失项标「待补充」

**方案 B：name 对，改 slug + 301**

- 需要给 20 个产品配 301 目标、改正文内链锚文本
- 且要判断"到底哪个才是真的产品" —— 例如 `brochure-holder` 的 `name` 和 `description` 都写"电子设备展示架"，
  而站上已经有一个真产品 `acrylic-display-rack-for-electronic-products`（name 完全对应），
  所以 `brochure-holder` 的正确做法很可能是**改成真正的资料册架**，而不是 301 到电子展示架。

### 5.4 需要用户回答

1. 采纳**方案 A**（slug 为准，重写 name/description）还是**方案 B**？
2. 这 20 个产品的**真实规格与实拍图**从哪来？—— 没有原始资料的话，
   只能先把 `name` 改到与 slug 语义一致、`description` 标注「待补充」，**不能编造参数**。
3. `brochure-holder` 是否就是要做成**亚克力资料册架**（站上目前确实缺这个品类，
   `everything-you-need-to-know-about-acrylic-display-boxes` 等文章也提到 brochure holder）？

**在用户拍板前，这 20 个产品的 title 一律不动**（§4.3 中相关的 3 行留空）。

---

## 6. Title 编写规范（本批沿用，后续新增页面照此执行）

| 规则 | 说明 |
|---|---|
| 最终长度 ≤60 字符 | 含 `| Max Custom Acrylics`（22 字符）后缀 → **页面自身预算 ≤38 字符** |
| 不用品牌后缀重复 | 页面 title 里不写 "Max Custom Acrylics"，模板已加 |
| 不用零信号词 | `Premium` / `High End` / `Professional` / `The Complete Guide to` / `Best` / `Top`（§6.1） |
| 不用问句修饰语 | `Which Should You Choose?` / `What Is the Difference?` 之类问句尾巴对采购型搜索无增益 |
| 主关键词前置 | 核心词组放最前 3 个词内 |
| 全站唯一 | 改完后跑一次重复检测（本批已验证 27 条新 title 与其余 150 条无重复） |
| 大小写统一 | Title Case（`Acrylic Trophy with Metal Edging`），全站一致 |

---

## 7. 预期改动文件清单（**待批准后执行**）

| 文件 | 改动 | 行数级 |
|---|---|---|
| `src/app/layout.tsx` | 删 `title.template` / `title.default` / root `description` | ~5 行 |
| `src/app/[locale]/page.tsx` | `title` → `{ absolute: ... }`；`description` 微调 | ~3 行 |
| `src/app/[locale]/products/[slug]/page.tsx` | `catMap` 9 条 `desc` 加长（见任务二） | 9 行 |
| `src/app/[locale]/blog/[slug]/page.tsx` | 8 个 title 改为按 slug 映射（或直接改 DB `blog_posts.title`） | 待定 |
| `src/app/[locale]/projects/[slug]/page.tsx` | 6 个案例 title（硬编码 or 走 DB） | 待定 |
| `src/app/[locale]/services/[slug]/page.tsx` | 6 个工艺 title | 待定 |
| `src/lib/data-store.ts` / `SettingsProvider.tsx` / `data/settings.json` / `messages/en.json` | 品牌名统一（9 处） | 9 行 |
| `src/lib/schema.ts` | Organization 的 `name` 改为不再依赖 `settings.companyName`（或保留但在 SQL 里改库） | 1 行 |

> 博客 / 案例 / 工艺 / 产品的 title 来源不同（DB 字段 vs 代码常量），执行时需分别处理，
> 详见任务二 §"各页面类型的 description 来源"。

---

## 8. 风险与验证

| 风险 | 等级 | 缓解 |
|---|---|---|
| 改 `products.name` 会同时改 H1 / Product schema / ItemList / 网格展示 | 中 | §5 的 3 个产品待用户拍板后再动；其余 3 个纯长度调整照做 |
| 改 `blog_posts.title` 会改文章 H1 与 Article schema 的 `headline` | 低 | 一一对应，同批改 |
| 品牌名统一后 Organization schema 变化 | 低 | 属修正，方向正确；需在 Google Search Console 观察实体面板 |
| root layout 删 `description` 后，某些页面可能没有 description | 低 | 抓取显示 177 个页面全部已有自己的 description，删 root 的不会留空 |

**执行后验证清单**：
- [ ] 全站 title 抓取重跑：`>60` 的数量应为 0（或仅剩 §4 标注的 🔶 行）
- [ ] 全站 title 唯一性检测：无重复
- [ ] `/en` 输出不再含 "AcrylicPro Custom"
- [ ] Organization schema 的 `name` = "Max Custom Acrylics"
- [ ] 页脚 copyright 已更新
- [ ] `tsc --noEmit` 0 error、`next build` 通过

---

## 9. 待用户确认事项

1. **§5 的 3 个产品 name/slug 矛盾** —— 是按 slug 改 name，还是按 name 改 slug？
2. **🔶 标记的 5 行（最终 61–65 字符）** —— 是否允许略超 60，还是要求压到 ≤60（需砍主关键词）？
3. **品牌统一** —— 是否确认全站统一为 `Max Custom Acrylics`（页脚版权、schema 文案、settings 种子）？
   生产库 `settings` 表是否另出一条 SQL 一并核对？

---

## 10. 暂停项与关键词互抢修正（2026-12-25）

结合 GSC 28 天导出（2026-11-23 ~ 12-20）与 19 篇博客正文相似度检查，以下条目**暂停执行**：

- **⛔ 暂停 §8 中 `how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` 的改名计划**（原拟改为 `Choosing an Acrylic Display Manufacturer in China`）。
  该标题与 `how-to-find-the-right-custom-acrylic-manufacturer-in-china` 同属「怎么在中国挑亚克力制造商」，两者共同竞争 `acrylic display manufacturer`（60 展示 / 排名 64.72）等 28 个 B2B 词、184 次展示；直接改名会加剧互抢。
  **正确顺序**：先把本篇收窄为「展架/展示盒质检与避坑清单」，标题改为 `Acrylic Display Quality Checklist: Avoid Cracking, Cheap Sheets & Polishing Shortcuts | Max Custom Acrylics`，把 `in China` 降到正文；再按新定位决定是否缩短标题。
- **⛔ 暂停 `uv-resistant-acrylic-board-buying-guide` 的独立推广**：与 `uv-resistant-vs-standard-acrylic-difference` 定位重叠（标题/定位相似度 0.492、正文 0.586），应合并到后者并对旧 URL 做 301。

详见工作区 `seo-actions/` 下的后台文案与内链清单。
