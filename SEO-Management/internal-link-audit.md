# 全站内链蜘蛛网审计与补充清单

生成时间：2026-12-14  
检查范围：sitemap 中 174 个可索引页面，解析每页正文 `<main>` 区域内的内部链接；导航与页脚的全站通用链接单独剔除后统计“主题链接”。

## 一、结论：需要补多少内链

| 项目 | 数量 | 说明 |
|---|---|---|
| 当前全部内部链接 | 4,489 | 含导航、页脚、正文 |
| 当前正文内链 | 1,574 | 页面正文`<main>`中的链接 |
| 当前主题内链 | **1,108** | 剔除首页/联系页/产品中心 3 个全站 CTA 后的真实主题链接 |
| 建议补充：**必要** | **27 条** | 补完后 174 页在主题图上**全部连通** |
| 建议补充：可选深化 | 128 条 | 进一步加密博客/案例/产品之间的主题簇，不强制 |

**结论：只要按清单加 27 条正文内链，整个站点的主题链接图就会从 3 个连通块变成 1 个完整连通块。** 现有产品页内链其实已经不错（115 个产品页每个至少 3 条相关入链，中位数 6），真正缺的是中心页和少数冷门文章的正文入口。

## 二、当前内链问题

### 1. 7 个中心页没有正文相关入链

这些页面只靠导航/页脚被发现，正文里没有任何其它页面链接过来：

| 页面 | 当前相关入链 | 说明 |
|---|---|---|
| `/en` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/products` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/about` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/blog/guides` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/capabilities` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/contact` | 0 | 仅有导航/页脚链接，正文无入口 |
| `/en/quote` | 0 | 仅有导航/页脚链接，正文无入口 |

其中 `/en/about` 和 `/en/quote` 在剔除全站 CTA 后是**完全孤立点** —— 既没有相关入链，也没有相关出链。

### 2. 5 个页面只有 1 条相关入链

| 页面 | 相关入链 |
|---|---|
| `/en/custom-solutions/fabrication` | 1 |
| `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | 1 |
| `/en/blog/uv-resistant-vs-standard-acrylic-difference` | 1 |
| `/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china` | 1 |
| `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | 1 |

### 3. 产品页内链健康

115 个产品详情页：相关入链最少 3 条，中位数 6 条，最多 14 条；每个产品都能被所属分类页和 2 个以上兄弟产品链接到。不需要批量补产品内链。

## 三、必要补充清单（27 条，优先做）

完整 155 条建议（含可选）在 `SEO-Management/internal-link-recommendations.csv`，可直接按“实施方式”分派。

### 高优先级：补齐零入链与孤立页（16 条）

| 源页面 | → 目标页面 | 建议锚文本 | 实施方式 |
|---|---|---|---|
| `/en/capabilities` | `/en/products` | Custom Acrylic Products | 代码页正文 |
| `/en/materials` | `/en/products` | Custom Acrylic Products | 代码页正文 |
| `/en/projects` | `/en/about` | About Us | 代码页正文 |
| `/en/custom-solutions` | `/en/about` | About Us | 代码页正文 |
| `/en/blog` | `/en/blog/guides` | Acrylic Sourcing & Fabrication Guides | 代码页正文 |
| `/en/materials` | `/en/blog/guides` | Acrylic Sourcing & Fabrication Guides | 代码页正文 |
| `/en/services` | `/en/capabilities` | Acrylic Processing Capabilities & Equipment | 代码页正文 |
| `/en/manufacturing` | `/en/capabilities` | Acrylic Processing Capabilities & Equipment | 代码页正文 |
| `/en/quote` | `/en/contact` | Contact Us — Custom Acrylic Solutions | 代码页正文 |
| `/en/products` | `/en/quote` | Smart Quote Calculator | 代码页正文 |
| `/en/services` | `/en/quote` | Smart Quote Calculator | 代码页正文 |
| `/en/capabilities` | `/en/custom-solutions/fabrication` | Custom Acrylic Fabrication Services | 代码页正文 |
| `/en/services/cnc-machining` | `/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol` | Robot-Shaped Acrylic Connector Sample Boards for Amphenol | 后台正文 |
| `/en/materials` | `/en/blog/uv-resistant-vs-standard-acrylic-difference` | The Difference Between UV-Resistant Acrylic and Standard Acrylic: Which | 后台正文 |
| `/en/custom-solutions` | `/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china` | How to Find the Right Custom Acrylic Manufacturer in China | 后台正文 |
| `/en/products/custom-acrylic-products` | `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | Developing a Custom Acrylic Map Display: From Design Drawings | 后台正文 |

### 中优先级：主题簇交叉链接（9 条）

| 源页面 | → 目标页面 | 建议锚文本 | 实施方式 |
|---|---|---|---|
| `/en/services/diamond-polishing` | `/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications` | The Complete Guide to Acrylic Polishing Process: Methods, Benefits, | 分类页代码/服务页后台 |
| `/en/products/protective-products-2` | `/en/blog/acrylic-vs-glass-for-custom-displays` | Acrylic vs Glass: Which Material Is Better for Custom | 分类页代码/服务页后台 |
| `/en/services/oem-project-support` | `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends` | Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free | 分类页代码/服务页后台 |
| `/en/products/protective-products-2` | `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` | Acrylic vs Polycarbonate: Which Material Is Better for Custom | 分类页代码/服务页后台 |
| `/en/services/laser-cutting` | `/en/blog/a-complete-guide-to-acrylic-cutting-methods` | A Complete Guide to Acrylic Cutting Methods: Choosing the | 分类页代码/服务页后台 |
| `/en/products/acrylic-signs-2` | `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide` | Acrylic Signs: Types, Benefits, Applications, and Customization Guide | 分类页代码/服务页后台 |
| `/en/blog/guides` | `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` | How to Choose an Acrylic Display Manufacturer in China: | 分类页代码/服务页后台 |
| `/en/products/acrylic-boxes-2` | `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` | Everything You Need to Know About Acrylic Display Boxes | 分类页代码/服务页后台 |
| `/en/services/uv-printing` | `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` | UV Printing vs. Laser Engraving on Acrylic: Which Is | 分类页代码/服务页后台 |

### 低优先级：指南互链（2 条）

| 源页面 | → 目标页面 | 建议锚文本 | 实施方式 |
|---|---|---|---|
| `/en/blog/uv-resistant-acrylic-board-buying-guide` | `/en/blog/guides/buying-guides` | Custom Acrylic Buying Guides | 后台指南正文 |
| `/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype` | `/en/blog/guides/design-ideas` | Custom Acrylic Design Ideas | 后台指南正文 |

## 四、可选深化清单（128 条）

| 类型 | 数量 | 做法 |
|---|---|---|
| 后台产品正文 | 103 | 按 CSV 中的源页面/目标页面/锚文本添加 |
| 后台博客正文 | 16 | 按 CSV 中的源页面/目标页面/锚文本添加 |
| 后台案例正文 | 9 | 按 CSV 中的源页面/目标页面/锚文本添加 |

可选部分主要做三件事：
1. **博客 → 产品**：每篇文章链到 2 个最相关产品页，把知识流量引向转化页。
2. **案例 → 产品**：每个项目案例链到 2 个相关产品页，形成“方案 → 产品”闭环。
3. **产品 → 博客/指南**：产品页链到 1 篇相关指南，降低跳出率；服务页链到相关案例做信任背书。

## 五、补完后的效果

| 指标 | 当前 | 补 27 条必要链接后 | 再补 128 条可选链接后 |
|---|---|---|---|
| 主题内链总数 | 1,108 | 1,135 | 1,263 |
| 主题图连通块 | 3（172 + 1 + 1） | **1（174 页全连通）** | 1 |
| 零相关入链页面 | 7 | 0 | 0 |
| 平均相关出链/页 | 6.4 | 6.5 | 7.3 |

## 六、执行注意

- 锚文本用目标页的自然关键词短语（CSV 已给出），不要用“点击这里”。
- 同一源页面不要为了凑数堆链接：本次清单已限制每页最多新增 3 条。
- 不要把链接放进页脚或全局导航 —— 那不算主题内链，也不会改善连通性。
- 代码页由我直接改代码；后台内容页（产品/案例/博客/指南/服务）可在后台对应编辑页添加。

## 七、实施状态（2026-12-15）

**已落地：27 条必要 + 25 条转化路径 = 52 条**，本地生产构建实测 34 个源页面、52 条链接全部渲染成功（52/52，缺失 0）。

| 项目 | 说明 |
|---|---|
| 实施方式 | 集中映射表 + 通用服务端组件，在 locale layout 的 `<main>` 内渲染“Explore more”区块 |
| 映射表 | `src/lib/internal-link-boost.ts`（按源页面路径分组，锚文本用线上完整标题） |
| 渲染组件 | `src/components/shared/InternalLinkBoost.tsx`（读 `x-pathname` header 查表，无匹配则不渲染） |
| 接入点 | `src/app/[locale]/layout.tsx` |
| 回滚方式 | 从 layout 移除 `<InternalLinkBoost />` 即可整批下线，页面正文与数据库均未改动 |

已落地 52 条 = 全部 27 条必要链接 + 25 条转化路径链接（16 条博客→产品、9 条案例→产品）。

**未落地：103 条“产品页 → 博客/指南”可选链接**（不建议做，详见对话结论）：其中 100 条集中指向 3 篇博客（78 条指向同一篇地图显示屏开发案例），配对为脚本按关键词机械生成，主题相关性弱、锚文本高度重复，批量添加存在模板化链接风险，且产品页本身入链已健康（最少 3 条、中位数 6 条）。
- 添加后建议重新跑一次链接图检查，确认连通块保持为 1。