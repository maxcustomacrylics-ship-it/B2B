# Semrush「Invalid structured data items」核实报告

核实时间：2026-12-14
来源 PDF：Semrush-Site_Audit_Detailed_Issue_Invalid_structured_data-maxcustomacrylics.com-14th_Dec_2026.pdf
核实人结论：**属于低优先级警告，可保持现状；不建议按 Semrush 字面去"补字段"。**

## 一、Semrush 报告说了什么

- 问题类型：Invalid structured data items（结构化数据项无效）
- 结构化数据类型：PRODUCT
- 受影响字段：`aggregateRating`、`offers`、`review`
- 受影响页面：约 54 个产品页（PDF 中列出的全部是 `/en/products/*`），状态标记为 `new`（新发现）
- 报告建议：用 Rich Results Test 校验

## 二、核实过程与证据

### 证据 1：线上实际抓取（3 个抽样产品页）
抓取 `wall-sign`、`acrylic-magnetic-gift-box`、`custom-acrylic-box` 三个页面，解析其 JSON-LD：
- 每页 3 段结构化数据：BreadcrumbList / Product / FAQPage
- Product 段的字段：`@context, @type, brand, category, description, image, manufacturer, mpn, name, sku, url`
- `offers`、`aggregateRating`、`review` **三个字段确实都不存在**——不是"存在但格式错误"

### 证据 2：这是代码有意设计
`src/lib/schema.ts` 的 `generateProductSchema()` 注释明确说明：
- 故意省略 `offers`：Google 要求 price > 0 才能进商家列表，写 0 会被当作免费产品；本站是询价制（quote-only），没有公布价格
- 故意省略 `aggregateRating`：伪造评分违反 Google 结构化数据政策
- 结论：这三个字段是**主动不输出**，不是遗漏 bug

### 证据 3：页面没有可支撑这些字段的真实数据
- 页面无公开价格（全文无 `$数字` 货币价格）
- 页面无用户评价；代码里出现的 `rating: 5` 是材料等级（Cast Acrylic 的 "Excellent" 质量分级），不是用户评分，不能拿来做 aggregateRating
- 因此没有合法数据来源可填

### 证据 4：Google 官方规则定性
Google 商品摘要文档（developers.google.com/search/docs/appearance/structured-data/product-snippet）明确：
- 必要属性：`name`，以及 `review` / `aggregateRating` / `offers` **三者之一**（"您必须添加以下属性之一"）
- 三者全缺的后果：**该页面无资格获得商品富媒体摘要（rich result）**
- 这属于"资格缺失/警告"级别，不是会导致收录下降或人工处罚的"错误"；页面仍会被正常索引和排名

## 三、结论与建议

| 判断 | 说明 |
|---|---|
| 是否真实错误 | 否。字段确为有意省略，且无真实数据支撑 |
| 是否有处罚风险 | 无。缺这三个字段不会导致人工处罚或降权 |
| 实际影响 | 产品页不会显示 Google 商品富摘要（价格/星级）；但本站本就是询价制、无公开价格、无评价，本来也显示不出真实富摘要 |
| 是否要按 Semrush 去补 | **不建议**。伪造价格或评分违反 Google 政策，风险远大于收益 |

### 可选后续（仅在具备真实数据时）
1. 若将来产品有公开定价：在 `generateProductSchema()` 加入合法 `offers`（真实 price + priceCurrency），即可获得商品富摘要资格
2. 若将来收集到真实客户评价：加入真实 `aggregateRating` / `review`（评价者须为真实 Person/Team 名称）
3. 若两者都没有：保持现状即可；Semrush 这条警告可在其规则设置中忽略/接受，不影响 SEO 健康度

## 四、备注
- PDF 为字体子集编码，常规 PDF 工具未就绪，采用 ToUnicode CMap 手工解码提取文本；数字字符映射个别有误（不影响 URL 与字段名识别）。
- 本核实为只读诊断，未修改任何代码或数据。
