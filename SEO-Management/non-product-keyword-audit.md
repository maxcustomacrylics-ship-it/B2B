# 非产品页面关键词分布与补充建议

生成时间：2026-12-14  
检查对象：`https://www.maxcustomacrylics.com` sitemap 中的 174 个 URL，以及 sitemap 之外的公开/后台页面。  
方法：逐页抓取线上 HTML，提取 `<title>`、meta description、`<h1>`、canonical、robots、正文字数；按页面类型统计关键词覆盖、重复与主题重叠。

## 一、结论摘要

| 检查项 | 结果 |
|---|---|
| sitemap 总 URL | 174 |
| 产品相关 URL | 124（9 个分类页 + 115 个产品详情页，已做过产品关键词回填） |
| 非产品页面 | **50**，全部有独立 title / description / H1，canonical 正确 |
| sitemap 外页面 | 4 个法律页（noindex）+ 18 个后台页（noindex,nofollow）+ 8 个旧 `/cases` 路径（301 到 `/projects`） |
| 需要补关键词的页面 | **10 个**（均为已有页面的关键词聚焦，不是新增页面） |
| 不需要动的页面 | 40 个非产品页 + 全部 sitemap 外页面 |

**结论：不需要像产品页那样给非产品页批量补充关键词字段。** 18 篇博客、7 个项目案例、6 个服务详情页的标题本身已经是明确的英文关键词，正文也足够长（700–3100 词）。真正的问题是 10 个“中心页 / 指南页”标题过泛或主题重叠，需要做关键词聚焦与 H1 调整，详见第三节。

## 二、174 个页面之外的情况

| 路径 | 状态 | 是否有关键词 | 是否需要补充 |
|---|---|---|---|
| `/en/privacy`、`/en/terms`、`/en/refund`、`/en/shipping` | 200，`noindex, follow`，不在 sitemap | 有合规类 description | **否**。noindex 页面不参与关键词排名，补词无收益 |
| `/en/admin/**`（18 页） | 登录保护，`noindex, nofollow, nocache` | 无 | **否**。后台页面不应被索引 |
| `/en/cases`、`/en/cases/[slug]`（8 个路径） | 301 → `/en/projects` 对应页 | 与 `/projects` 完全相同的 title/description | **否**。重复仅存在于 301 旧地址，不会被索引，无需处理 |

> 说明：`/en/cases` 系列是历史重复路由，线上已由 `src/lib/legacy-redirects.mjs` 统一 301 到 `/en/projects`。抓取时看到的相同 title/description 是重定向目标页的内容，不是两套可索引页面。

## 三、需要补充/聚焦关键词的 10 个页面

这些页面不是“没有关键词”，而是“关键词太泛或互相重叠”。建议按下表把每个页面锁定到一个唯一主关键词，并把辅助词/长尾词自然写进现有正文或小标题。

| 页面 | 优先级 | 现状问题 | 建议主关键词 | 建议辅助关键词 | 建议长尾关键词 | 建议标题/H1 |
|---|---|---|---|---|---|---|
| `/en/capabilities` | 高 | Title/H1 为泛词 Our Capabilities（294 词），与 /manufacturing、/custom-solutions/fabrication 争夺 acrylic fabrication 类词。 | `acrylic processing capabilities` | in-house laser cutting, CNC machining, diamond polishing, UV printing, bonding and assembly, quality control | `what acrylic fabrication capabilities should a supplier have` | Acrylic Processing Capabilities & Equipment \| Max Custom Acrylics / H1: Acrylic Processing Capabilities & Equipment |
| `/en/manufacturing` | 高 | Title/H1 为 Manufacturing Capabilities，内容足够（1329 词）但关键词过泛；与 /capabilities 高度重叠。 | `custom acrylic production and quality control` | ISO 9001 acrylic production, drawing tolerance control, incoming material check, final inspection, low MOQ | `how is custom acrylic produced to drawing tolerances` | Custom Acrylic Production & Quality Control \| Max Custom Acrylics / H1: Custom Acrylic Production & Quality Control |
| `/en/custom-solutions` | 高 | 全站最短可索引页（223 词），H1 仅为 Custom Solutions，无法明确承载解决方案提供者定位。 | `custom acrylic solutions provider` | OEM ODM acrylic, private label acrylic products, prototype to production, design support, low MOQ | `custom acrylic solution provider for B2B display projects` | Custom Acrylic Solutions for B2B Projects \| Max Custom Acrylics / H1: Custom Acrylic Solutions for B2B Projects |
| `/en/custom-solutions/fabrication` | 中 | 关键词本身明确，但与 /capabilities 和 /manufacturing 共用 fabrication 语义，需要收窄到“按图加工流程”。 | `custom acrylic fabrication services` | cut to size acrylic, hot bending, solvent bonding, diamond edge polishing, assembly and packaging | `custom acrylic fabrication from drawing to finished part` | Custom Acrylic Fabrication Services \| Max Custom Acrylics / H1: Custom Acrylic Fabrication Services |
| `/en/projects` | 中 | Title 为 Featured Projects、H1 为 Projects，7 个案例内容优质但中心页没有主题关键词。 | `custom acrylic project case studies` | retail display project, museum vitrine, hotel feature wall, office partition, exhibition stand | `custom acrylic project case studies for retail and exhibitions` | Custom Acrylic Project Case Studies \| Max Custom Acrylics / H1: Custom Acrylic Project Case Studies |
| `/en/blog/guides` | 中 | 中心页仅 243 词，标题已含关键词但正文未把 4 个子指南串成主题簇。 | `acrylic sourcing and fabrication guides` | acrylic buying guides, acrylic material guides, acrylic design ideas, acrylic fabrication tips | `where to start with custom acrylic sourcing guides` | Acrylic Sourcing & Fabrication Guides \| Max Custom Acrylics / H1: Acrylic Sourcing & Fabrication Guides |
| `/en/blog/guides/buying-guides` | 中 | Title/H1 为泛词 Buying Guides（398 词），与 /blog 主导航和 /materials 存在主题交叉。 | `custom acrylic buying guides` | acrylic sheet grade, supplier evaluation, samples and prototypes, packaging and logistics | `how to source custom acrylic products step by step` | Custom Acrylic Buying Guides \| Max Custom Acrylics / H1: Custom Acrylic Buying Guides |
| `/en/blog/guides/material-guides` | 中 | Title/H1 为泛词 Material Guides（425 词），与 /materials 页面主题重叠。 | `acrylic material guides and grade comparison` | cast acrylic, extruded acrylic, PETG, polycarbonate, acrylic thickness | `acrylic material guide cast vs extruded vs PETG` | Acrylic Material Guides & Grade Comparison \| Max Custom Acrylics / H1: Acrylic Material Guides & Grade Comparison |
| `/en/blog/guides/design-ideas` | 低 | Title/H1 为泛词 Design Ideas（410 词），缺少 acrylic 限定词。 | `custom acrylic design ideas` | retail display ideas, office acrylic design, hospitality signage, trade show concepts | `custom acrylic design ideas for retail and office` | Custom Acrylic Design Ideas \| Max Custom Acrylics / H1: Custom Acrylic Design Ideas |
| `/en/blog/guides/manufacturing-tips` | 低 | Title/H1 为泛词 Manufacturing Tips（431 词），缺少 acrylic 限定词，与工艺服务页交叉。 | `acrylic fabrication tips` | design files for production, laser cutting tips, CNC machining, edge finishing, quality inspection | `acrylic fabrication tips for better production results` | Acrylic Fabrication & Manufacturing Tips \| Max Custom Acrylics / H1: Acrylic Fabrication & Manufacturing Tips |

建议的字段化版本已同步到 `SEO-Management/non-product-keyword-map.csv`，可直接复制填写。

### 关键词重叠重点说明

- **custom acrylic fabrication / manufacturing 主题簇**：`/en`、`/en/products`、`/en/capabilities`、`/en/manufacturing`、`/en/custom-solutions`、`/en/custom-solutions/fabrication`、`/en/services` 共 7 个页面在 title/description 中出现 fabrication/manufacturing/custom acrylic。建议分工：首页=品牌+宽泛需求词；products=产品目录；capabilities=设备与工序能力；manufacturing=生产与质控；custom-solutions=解决方案提供者；fabrication=按图加工流程；services=服务导航。
- **材料主题簇**：`/en/materials`（1105 词）、`/en/blog/guides/material-guides`（425 词）及 5 篇 cast vs extruded / vs PETG / vs PC / vs PVC 对比文章。现有文章标题已足够精确；只需把 material-guides 中心页主题改为“grade comparison”，并让 `/materials` 专注“材料属性与选型表”。
- **工艺主题簇**：6 个服务详情页关键词明确；`/en/blog/guides/manufacturing-tips` 应退到“fabrication tips”，不要把同一工艺词再写一遍。

## 四、不需要补充关键词的页面

| 页面类型 | 数量 | 原因 |
|---|---|---|
| 产品相关 URL（分类页+详情页） | 124 | 已完成产品关键词回填；每页有独立主词/辅词/长尾词 |
| 博客文章 | 18 | 标题即关键词（acrylic vs glass、cast vs extruded、hot bending 等），正文 700–3100 词 |
| 项目案例详情 | 7 | 标题为具体项目场景，正文 1700–2200 词，无需再堆词 |
| 服务详情 | 6 | 标题/H1 已对应 laser cutting、CNC、diamond polishing 等独立工艺词 |
| `/en/about`、`/en/contact`、`/en/quote` | 3 | 品牌/转化页，搜索意图弱；保持现状即可 |
| 法律页、后台页、旧 cases 路径 | 30 | noindex 或 301，不参与排名 |

## 五、实施建议与顺序

1. 先改 3 个高优先级页：`/capabilities`、`/manufacturing`、`/custom-solutions` 的 title、H1 和首段，成本最低、重叠收益最大。
2. 再改 4 个指南中心页 + `/blog/guides`、`/projects` 的标题/H1；这些页面正文无需大改，只需在首段自然出现建议主关键词。
3. 不建议新增 meta keywords 标签：Google 不使用该标签，写了也没有排名收益。
4. 不建议给法律页/后台页补关键词；它们的目标是合规与转化，不是自然搜索。
5. 修改后重新抓取这 10 个页面，确认 title/H1 与建议一致、canonical 不变、无新增重复。

## 附录：50 个非产品页面关键词现状

| 页面 | 类型 | 当前标题（去掉站点名） | 正文字数 | 判定 |
|---|---|---|---|---|
| `/en` | 首页 | Custom Acrylic Products Manufacturer | 1037 | 无需调整 |
| `/en/products` | 产品中心 | Custom Acrylic Products | 384 | 无需调整 |
| `/en/projects` | 项目中心 | Featured Projects | 313 | 建议聚焦（见第三节） |
| `/en/blog` | 博客/指南中心 | Knowledge Center | 448 | 无需调整 |
| `/en/blog/guides` | 博客/指南中心 | Acrylic Sourcing and Fabrication Guides | 243 | 建议聚焦（见第三节） |
| `/en/materials` | 其他静态页 | Material Compatibility | 1105 | 无需调整 |
| `/en/about` | 其他静态页 | About Us | 655 | 无需调整 |
| `/en/contact` | 其他静态页 | Contact Us — Custom Acrylic Solutions | 301 | 无需调整 |
| `/en/quote` | 其他静态页 | Smart Quote Calculator | 296 | 无需调整 |
| `/en/capabilities` | 其他静态页 | Our Capabilities | 294 | 建议聚焦（见第三节） |
| `/en/manufacturing` | 其他静态页 | Manufacturing Capabilities | 1329 | 建议聚焦（见第三节） |
| `/en/services` | 服务中心 | Custom Acrylic Services | 341 | 无需调整 |
| `/en/custom-solutions` | 定制方案 | Custom Acrylic Solutions | 223 | 建议聚焦（见第三节） |
| `/en/custom-solutions/fabrication` | 定制方案 | Custom Acrylic Fabrication | 397 | 建议聚焦（见第三节） |
| `/en/custom-solutions/oem-odm` | 定制方案 | OEM & ODM Acrylic Manufacturing | 330 | 无需调整 |
| `/en/services/laser-cutting` | 服务详情 | Custom Acrylic Laser Cutting Services | 1386 | 无需调整 |
| `/en/services/cnc-machining` | 服务详情 | CNC Machining for Acrylic Parts | 1616 | 无需调整 |
| `/en/services/diamond-polishing` | 服务详情 | Diamond Edge Polishing for Acrylic | 1241 | 无需调整 |
| `/en/services/uv-printing` | 服务详情 | UV Digital Printing on Acrylic | 1227 | 无需调整 |
| `/en/services/bonding-assembly` | 服务详情 | Acrylic Bonding and Assembly Services | 1171 | 无需调整 |
| `/en/services/oem-project-support` | 服务详情 | Acrylic Quality Control and OEM Support | 1179 | 无需调整 |
| `/en/projects/museum-exhibition-acrylic-vitrines` | 项目详情 | Museum-Grade Exhibition Vitrines for National Museum | 1764 | 无需调整 |
| `/en/projects/corporate-office-acrylic-partitions` | 项目详情 | Corporate HQ Acrylic Partition & Branding System | 1790 | 无需调整 |
| `/en/projects/luxury-hotel-acrylic-feature-wall` | 项目详情 | Luxury Hotel Lobby Acrylic Feature Wall Installation | 1764 | 无需调整 |
| `/en/projects/retail-chain-display-system` | 项目详情 | Nationwide Retail Chain Display System Rollout | 1777 | 无需调整 |
| `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | 项目详情 | Robot-Shaped Acrylic Connector Sample Boards for Amphenol | 2219 | 无需调整 |
| `/en/projects/cosmetics-brand-retail-displays` | 项目详情 | Premium Cosmetics Brand Retail Display Program | 1764 | 无需调整 |
| `/en/projects/exhibition-stand-acrylic-construction` | 项目详情 | International Trade Show Exhibition Stand Construction | 1776 | 无需调整 |
| `/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications` | 博客/指南中心 | The Complete Guide to Acrylic Polishing Process: Methods, Benefits, and Applications | 3153 | 无需调整 |
| `/en/blog/acrylic-vs-pvc-sheet-differences` | 博客/指南中心 | Acrylic vs PVC Sheet: Key Differences, Advantages, and Best Applications | 732 | 无需调整 |
| `/en/blog/acrylic-vs-glass-for-custom-displays` | 博客/指南中心 | Acrylic vs Glass: Which Material Is Better for Custom Display Products? | 938 | 无需调整 |
| `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends` | 博客/指南中心 | Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free Bends | 1953 | 无需调整 |
| `/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications` | 博客/指南中心 | Anti-Static Acrylic Board for Electronics and Cleanroom Applications | 853 | 无需调整 |
| `/en/blog/acrylic-vs-petg-differences` | 博客/指南中心 | Acrylic vs PETG: Differences, Applications, and How to Choose | 914 | 无需调整 |
| `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` | 博客/指南中心 | Acrylic vs Polycarbonate: Which Material Is Better for Custom Displays and Commercial Products? | 909 | 无需调整 |
| `/en/blog/uv-resistant-vs-standard-acrylic-difference` | 博客/指南中心 | The Difference Between UV-Resistant Acrylic and Standard Acrylic: Which One Should You Choose? | 734 | 无需调整 |
| `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` | 博客/指南中心 | Cast Acrylic vs Extruded Acrylic: What's the Difference and Which Should You Choose? | 1446 | 无需调整 |
| `/en/blog/a-complete-guide-to-acrylic-cutting-methods` | 博客/指南中心 | A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project | 3042 | 无需调整 |
| `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide` | 博客/指南中心 | Acrylic Signs: Types, Benefits, Applications, and Customization Guide | 1835 | 无需调整 |
| `/en/blog/how-to-choose-acrylic-thickness-for-your-project` | 博客/指南中心 | How to Choose Acrylic Thickness for Your Project | 1230 | 无需调整 |
| `/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china` | 博客/指南中心 | How to Find the Right Custom Acrylic Manufacturer in China | 1392 | 无需调整 |
| `/en/blog/uv-resistant-acrylic-board-buying-guide` | 博客/指南中心 | UV Resistant Acrylic Board: Features, Benefits, Applications, and Buying Guide | 907 | 无需调整 |
| `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` | 博客/指南中心 | How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent’s Checklist | 1192 | 无需调整 |
| `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | 博客/指南中心 | Developing a Custom Acrylic Map Display: From Design Drawings to the First Prototype | 1641 | 无需调整 |
| `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` | 博客/指南中心 | Everything You Need to Know About Acrylic Display Boxes | 2188 | 无需调整 |
| `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` | 博客/指南中心 | UV Printing vs. Laser Engraving on Acrylic: Which Is the Better Choice for Your Project? | 1714 | 无需调整 |
| `/en/blog/guides/buying-guides` | 指南详情 | Buying Guides | 398 | 建议聚焦（见第三节） |
| `/en/blog/guides/material-guides` | 指南详情 | Material Guides | 425 | 建议聚焦（见第三节） |
| `/en/blog/guides/design-ideas` | 指南详情 | Design Ideas | 410 | 建议聚焦（见第三节） |
| `/en/blog/guides/manufacturing-tips` | 指南详情 | Manufacturing Tips | 431 | 建议聚焦（见第三节） |

数据来源：`SEO-Management/non-product-keyword-audit.md` 配套抓取结果保存在 `.tmp-verify/keyword-audit-pages.json`。