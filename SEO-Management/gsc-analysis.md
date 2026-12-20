# GSC 导出分析（过去 3 个月）

数据源：`E:\独立站\geogle导出`，导出日期 2026-12-20。

## 一、总览

- 查询词总数：528，展示合计 4255
- 点击：按「图表」维度过去 3 个月合计 **32 次**，分布在 24 个不同日期（每天 1–3 次）。
  - 注意：「查询」维度 CSV 的点击列全为 0，这是 GSC 对低量查询的**匿名化阈值**所致，不是真的没点击；以「图表」维度的 32 次为准。
- 索引（覆盖率，最近一天 2026-12-14）：已编入索引 **147**，未编入索引 **299**
- 三个月前（2026-09-21）：已编入索引 106，未编入索引 169
  - 解读：被索引的页面在增加（106→147），说明收录在缓慢恢复，但**未索引数量也在涨**（169→299），因为 Google 发现了更多页面却还没编入。

### 关键趋势（来自「图表」维度的排名列）
- 12 月中旬起排名明显改善：12-14 排名 17.1（当天 344 次展示，为三个月最高）、12-10 排名 31、12-11 排名 38.7。
- 更早的 9–11 月普遍在 40–58 位。**说明最近两周排名在往好的方向走**，与内链/元数据/IndexNow 的修补时间吻合。

## 二、索引问题（严重问题）

| 原因 | 来源 | 验证 | 网页数 |
|---|---|---|---|
| 未找到 (404) | 网站 | 未启动 | 98 |
| 网页会自动重定向 | 网站 | 未启动 | 13 |
| 备用网页（有适当的规范标记） | 网站 | 未启动 | 6 |
| 被“noindex”标记排除了 | 网站 | 未启动 | 1 |
| 已被 robots.txt 屏蔽 | 网站 | 未启动 | 1 |
| 已抓取 - 尚未编入索引 | Google 系统 | 未启动 | 43 |
| 重复网页，Google 选择的规范网页与用户指定的不同 | Google 系统 | 未启动 | 5 |
| 已发现 - 尚未编入索引 | Google 系统 | 已开始 | 132 |

## 三、低垂果实：排名 4–20 位且有展示的查询（最容易提升）

| 查询词 | 展示 | 点击 | 点击率 | 排名 |
|---|---|---|---|---|
| acrylic signs chicago | 11 | 0 | 0.00% | 5.5 |
| acrylic+hotels | 14 | 0 | 0.00% | 5.6 |
| custom die cut acrylic signs | 10 | 0 | 0.00% | 12.7 |
| acrylic signs | 101 | 0 | 0.00% | 12.9 |
| custom shaped acrylic awards | 14 | 0 | 0.00% | 13.6 |
| custom acrylic parts | 192 | 0 | 0.00% | 15.4 |
| acrylic light panels custom | 14 | 0 | 0.00% | 16.1 |
| acrylic processing | 25 | 0 | 0.00% | 17.6 |

## 四、高展示低点击：排名 20 位以后、展示≥50、CTR<1%（标题/描述吸引力不足）

| 查询词 | 展示 | 点击 | 点击率 | 排名 |
|---|---|---|---|---|
| custom acrylic signs | 160 | 0 | 0.00% | 38.6 |
| custom plastic displays | 141 | 0 | 0.00% | 79.2 |
| custom made acrylic products | 137 | 0 | 0.00% | 83.3 |
| custom acrylic displays | 129 | 0 | 0.00% | 73.9 |
| custom made acrylic displays | 124 | 0 | 0.00% | 87.7 |
| custom acrylic products | 99 | 0 | 0.00% | 74.0 |
| acrylic displays | 91 | 0 | 0.00% | 40.6 |
| acrylic display manufacturer | 75 | 0 | 0.00% | 79.0 |
| cnc acrylic service | 65 | 0 | 0.00% | 92.3 |
| acrylic diamond edge polisher | 62 | 0 | 0.00% | 60.5 |
| custom plastic guard design manufacturers | 61 | 0 | 0.00% | 64.0 |
| custom acrylic box | 57 | 0 | 0.00% | 25.3 |
| acrylic display manufacturers | 51 | 0 | 0.00% | 90.5 |
| acrylic cnc service | 50 | 0 | 0.00% | 94.1 |

## 五、展示量最高的页面（Top 20）

| 页面 | 展示 | 点击 | 点击率 | 排名 |
|---|---|---|---|---|
| https://www.maxcustomacrylics.com/products/acrylic-displays-2 | 1332 | 1 | 0.08% | 55.3 |
| https://www.maxcustomacrylics.com/products/acrylic-signs-2 | 482 | 0 | 0.00% | 29.6 |
| https://www.maxcustomacrylics.com/products/acrylic-boxes-2 | 324 | 3 | 0.93% | 51.4 |
| https://www.maxcustomacrylics.com/services/cnc-machining | 273 | 1 | 0.37% | 85.1 |
| https://www.maxcustomacrylics.com/en/products/acrylic-furniture | 267 | 0 | 0.00% | 66.0 |
| https://www.maxcustomacrylics.com/products/custom-acrylic-products | 264 | 0 | 0.00% | 69.0 |
| https://www.maxcustomacrylics.com/en/products/custom-acrylic-products | 237 | 2 | 0.84% | 34.1 |
| https://www.maxcustomacrylics.com/blog/a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description | 217 | 0 | 0.00% | 10.1 |
| https://www.maxcustomacrylics.com/products/acrylic-trophies | 188 | 0 | 0.00% | 62.6 |
| https://www.maxcustomacrylics.com/en/blog/a-complete-guide-to-acrylic-cutting-methods | 186 | 0 | 0.00% | 36.0 |
| https://www.maxcustomacrylics.com/services/diamond-polishing | 176 | 0 | 0.00% | 54.2 |
| https://www.maxcustomacrylics.com/products/acrylic-accessories | 169 | 1 | 0.59% | 16.0 |
| https://www.maxcustomacrylics.com/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project | 147 | 1 | 0.68% | 16.8 |
| https://www.maxcustomacrylics.com/products/display-box | 146 | 0 | 0.00% | 41.4 |
| https://www.maxcustomacrylics.com/services/laser-cutting | 141 | 0 | 0.00% | 67.9 |
| https://www.maxcustomacrylics.com/products/protective-shield | 108 | 1 | 0.93% | 36.4 |
| https://www.maxcustomacrylics.com/products/acrylic-trays-shelves | 101 | 0 | 0.00% | 48.8 |
| https://www.maxcustomacrylics.com/blog/acrylic-signs-types-benefits-applications-and-customization-guide | 97 | 0 | 0.00% | 7.4 |
| https://www.maxcustomacrylics.com/products | 89 | 3 | 3.37% | 54.4 |
| https://www.maxcustomacrylics.com/en/products/acrylic-light-box | 89 | 0 | 0.00% | 33.0 |

## 六、产生过点击的页面

| 页面 | 展示 | 点击 | 点击率 | 排名 |
|---|---|---|---|---|
| https://www.maxcustomacrylics.com/products/acrylic-boxes-2 | 324 | 3 | 0.93% | 51.4 |
| https://www.maxcustomacrylics.com/products | 89 | 3 | 3.37% | 54.4 |
| https://www.maxcustomacrylics.com/en/products/custom-acrylic-products | 237 | 2 | 0.84% | 34.1 |
| https://www.maxcustomacrylics.com/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications | 62 | 2 | 3.23% | 6.8 |
| https://www.maxcustomacrylics.com/contact | 44 | 2 | 4.55% | 35.2 |
| https://www.maxcustomacrylics.com/products/acrylic-figurine-display-stand | 39 | 2 | 5.13% | 37.1 |
| https://www.maxcustomacrylics.com/projects/museum-exhibition-acrylic-vitrines | 22 | 2 | 9.09% | 10.1 |
| https://www.maxcustomacrylics.com/ | 21 | 2 | 9.52% | 7.4 |
| https://www.maxcustomacrylics.com/products/acrylic-raffle-box | 20 | 2 | 10.00% | 15.1 |
| https://www.maxcustomacrylics.com/products/acrylic-displays-2 | 1332 | 1 | 0.08% | 55.3 |
| https://www.maxcustomacrylics.com/services/cnc-machining | 273 | 1 | 0.37% | 85.1 |
| https://www.maxcustomacrylics.com/products/acrylic-accessories | 169 | 1 | 0.59% | 16.0 |
| https://www.maxcustomacrylics.com/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project | 147 | 1 | 0.68% | 16.8 |
| https://www.maxcustomacrylics.com/products/protective-shield | 108 | 1 | 0.93% | 36.4 |
| https://www.maxcustomacrylics.com/blog/everything-you-need-to-know-about-acrylic-display-boxes | 76 | 1 | 1.32% | 7.2 |
| https://www.maxcustomacrylics.com/services/bonding-assembly | 65 | 1 | 1.54% | 24.7 |
| https://www.maxcustomacrylics.com/products/acrylic-storage-box | 16 | 1 | 6.25% | 15.1 |
| https://www.maxcustomacrylics.com/en | 16 | 1 | 6.25% | 16.8 |
| https://www.maxcustomacrylics.com/products/acrylic-barrier | 14 | 1 | 7.14% | 9.2 |
| https://www.maxcustomacrylics.com/products/acrylic-nail-display | 14 | 1 | 7.14% | 16.2 |
| https://www.maxcustomacrylics.com/industries/advertising-signage | 11 | 1 | 9.09% | 26.6 |
| https://www.maxcustomacrylics.com/products/acrylic-ornaments | 7 | 1 | 14.29% | 6.7 |
| https://www.maxcustomacrylics.com/products/brochure-holder | 6 | 1 | 16.67% | 14.2 |
| https://www.maxcustomacrylics.com/products/square-acrylic-trophy-with-metal-edging | 6 | 1 | 16.67% | 36.2 |
| https://www.maxcustomacrylics.com/products/custom-acrylic-sign | 5 | 1 | 20.00% | 12.6 |
| https://www.maxcustomacrylics.com/en/products/acrylic-ladder-display-stand,-multi-layer-display-stand | 2 | 1 | 50.00% | 63.0 |
