# Max Custom Acrylics 产品 SEO 体系升级 —— 调查结论与实施方案（待确认）

- **日期**：2026-12-13
- **项目**：`C:\Users\82169\acrylic-b2b`
- **阶段状态**：**仅完成调查 + 方案设计；尚未实施任何代码、数据库或关键词文件写入**
- **审计性质**：本轮全程只读（源码读取 + Supabase 只读 GET + 线上只读查询）。未修改任何代码、配置、数据库，未执行任何 migration，未写入 CSV/MD 交付物。
- **下一步**：等待你确认本方案后，再进入实施阶段。

---

## 0. 确认清单（实施前需要你拍板的关键决策）

在动任何代码/数据库前，请先确认以下 6 项。这些决策会实质影响实现方式：

| #  | 决策点             | 调查发现                                                                                                 | 建议                                                          | 需你确认 |
| -- | --------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---- |
| D1 | **本轮交付范围**      | 你要求"先调查和方案，确认后再实施"                                                                                   | 本轮只交方案；确认后再生成 116 产品 CSV/MD、改代码、改库                          | ☐    |
| D2 | **AI 辅助生成模块**   | 项目**完全没有**接入任何 AI/LLM（源码/env/依赖均无）                                                                   | 按你的要求不擅自引入收费 API；本方案给出"接口预留 + 手动填写"实现，AI 生成仅设计接口方案与成本，不采购服务 | ☐    |
| D3 | **数据库扩展方式**     | products 表 12 列，写白名单在 `data-store.ts`，新增列需改白名单                                                       | 用 `ALTER TABLE ADD COLUMN`（非破坏、可回滚），新列允许 NULL/空             | ☐    |
| D4 | **重复产品处理**      | 发现 `cake-acrylic-display-stand` 与 `acrylic-cake-display-stand` 描述近乎完全一致；另有 Cosmetic/Jewelry 多产品关键词重叠 | 方案提供"区分定位 / 合并 301 / 保持现状"三选项，需你决定（**本轮不动任何产品**）            | ☐    |
| D5 | **关键词搜索量数据**    | 无可靠免费来源；已有 2026-11-29 研究也将 volume/kd/cpc 标 Unknown                                                   | 全部标记 Unknown，仅做人工判断 + 免费来源（Autocomplete/竞品）证据；不编造数据         | ☐    |
| D6 | **H1 字段是否入 DB** | 当前 H1 直接 = 产品名，无独立字段                                                                                 | 建议新增 `h1` 字段（可空），空时回退产品名，保证 116 老产品不受影响                     | ☐    |

---

## 1. 当前后台产品上传页面的实际结构（基于源码）

### 1.1 路由与文件

| 功能                | 路由                           | 源码文件                                                           |
| ----------------- | ---------------------------- | -------------------------------------------------------------- |
| 产品列表              | `/en/admin/products`         | `src/app/[locale]/admin/products/page.tsx`（客户端组件）              |
| 新建产品              | `/en/admin/products/new`     | `src/app/[locale]/admin/products/new/page.tsx`（客户端组件，241 行）    |
| 编辑产品              | `/en/admin/products/[slug]`  | `src/app/[locale]/admin/products/[slug]/page.tsx`（客户端组件，295 行） |
| 列表/新建 GET·POST    | `/api/admin/products`        | `src/app/api/admin/products/route.ts`                          |
| 单条 GET·PUT·DELETE | `/api/admin/products/[slug]` | `src/app/api/admin/products/[slug]/route.ts`                   |
| 图片上传              | `/api/admin/upload`          | `src/app/api/admin/upload/route.ts`                            |
| 规格选项              | `/api/admin/product-options` | `src/app/api/admin/product-options/route.ts`                   |

### 1.2 现有表单字段（new 与 edit 完全一致）

| 字段                | 类型                     | UI 控件                    | 备注                                         |
| ----------------- | ---------------------- | ------------------------ | ------------------------------------------ |
| `name`            | string                 | 文本框（必填）                  | 唯一前端必填校验                                   |
| `category`        | enum                   | 下拉（9 类，硬编码 `CATEGORIES`） | 值为 DB category key                         |
| `description`     | string                 | textarea（2 行）            | 短描述，前台用作 meta description                  |
| `longDescription` | string                 | textarea（4 行）            | 长描述                                        |
| `images[]`        | `{src,alt,title,type}` | 图片 URL + ALT + title 输入  | type 固定 `gallery`；ALT 有输入框但无校验             |
| `specs[]`         | `{label,value}`        | 键值对动态增删                  | 默认 Material/Thickness/Finish/MOQ/Lead Time |
| `featured`        | boolean                | 复选框                      | —                                          |

**没有的字段**：`slug`（自动生成）、任何 SEO 字段、独立 material/color/size（在 specs 里）、`applications`（DB 有列但表单未暴露）、`primary_keyword` 等。

### 1.3 保存逻辑与验证（关键）

- **新建**：`POST /api/admin/products` → `slug = body.name.toLowerCase().replace(/\s+/g,"-")`。**无唯一性校验、无特殊字符清理**（逗号/& 会产生问题 slug，项目另有 `slug-renames` 与 comma-slug 迁移补丁处理历史遗留）。`sort = maxSort+1`。
- **编辑**：`PUT /api/admin/products/[slug]` → `products[index] = {...products[index], ...body, slug}`。**合并式写入**：body 里出现的字段覆盖，未出现的字段保留。→ 新增 SEO 字段只要加进 form state 即可被保存；不加则老值不动，天然向后兼容。
- **删除**：`DELETE` 用 `SUPABASE_SERVICE_ROLE_KEY` 直删 Supabase 行 + 改写本地 JSON 镜像。
- **写库封装**：`saveProducts` 包 `withAdminWrite`；`saveProduct`（编辑用）**未包**（建议统一）。
- **表单验证**：仅 `if (!form.name.trim())` 一处手写校验；**未使用已安装的 zod**。
- **读缓存**：保存后 `revalidateTag(TAGS.products)`。

---

## 2. 当前 products 表实际字段（线上实测 + schema 双重确认）

**线上 Supabase `products`（`select=*&limit=1` 实测）与 `supabase/schema.sql` 完全一致，12 列：**

| 列                  | 类型           | 说明                        |
| ------------------ | ------------ | ------------------------- |
| `id`               | BIGSERIAL PK | 服务托管                      |
| `slug`             | TEXT UNIQUE  | 路由键                       |
| `name`             | TEXT         | 产品名 = 当前 H1/Title 基名      |
| `category`         | TEXT         | 9 类之一                     |
| `description`      | TEXT         | 短描述 = 当前 Meta Description |
| `long_description` | TEXT         | 长描述                       |
| `specs`            | JSONB        | `[{label,value}]`         |
| `applications`     | JSONB        | `string[]`（API 支持，表单未暴露）  |
| `images`           | JSONB        | 结构化图片数组                   |
| `featured`         | BOOLEAN      | 精选                        |
| `created_at`       | TIMESTAMPTZ  | 服务托管                      |
| `updated_at`       | TIMESTAMPTZ  | 写入时自动更新                   |

**写入白名单**（`src/lib/data-store.ts` 的 `TABLE_COLUMNS.products`）：`slug, name, category, description, long_description, specs, applications, images, featured`。写入前 `toTableRow` 会**丢弃白名单外的所有字段**。

**字段转换**：写入 `camelToSnake`（`longDescription`→`long_description`），读取 `snakeToCamel` 反向。→ **新增字段只要命名符合驼峰/下划线规则，读会自动出现在 Product 对象里**，但必须做两件事：①加进 `TABLE_COLUMNS.products` 白名单；②同步 `src/lib/types.ts` 的 `Product` 类型。

**权限**：写库必须用 `SUPABASE_SERVICE_ROLE_KEY`（JWT）；anon key 只读、且硬编码在客户端 bundle，绝不能用于写。

**已有迁移先例**：`SEO-Management/case-documents-table.sql` 展示了"新建表 + 报错提示 + 幂等"的成熟模式；`batch2/3/4-*.sql`、`fix-*.sql`、`rollback-product-slugs.sql` 说明团队已有 migration + rollback 习惯，可沿用。

---

## 3. 现有 SEO metadata 生成与读取流程

### 3.1 产品详情页（`/en/products/[slug]`）

| 元素                   | 当前来源                                                               | 源码位置                                             |
| -------------------- | ------------------------------------------------------------------ | ------------------------------------------------ |
| **SEO Title**        | `p.name`，由 layout 模板追加 ` \| Max Custom Acrylics`                   | `products/[slug]/page.tsx:212` + `layout.tsx:47` |
| **Meta Description** | `p.description`                                                    | `products/[slug]/page.tsx:213`                   |
| **H1**               | `product.name`（直接等于产品名）                                            | `products/[slug]/page.tsx:468`                   |
| **OG/Twitter**       | 复用 title/description + 第一张图                                        | `page.tsx:214-224` + `lib/opengraph.ts`          |
| **canonical**        | 自引用 `/en/products/{slug}`                                          | `layout.tsx` `generateMetadata`                  |
| **JSON-LD Product**  | `name=p.name`、`description=p.description`、`category=categoryLabel` | `lib/schema.ts:131-164`                          |
| **图片 ALT**           | 取 `images[].alt`（存在 DB images JSONB 中）                             | `page.tsx` gallery 区                             |
| **分类页**              | H1/Title/Desc 全部硬编码在 `catMap`                                      | `products/[slug]/page.tsx:62-189`                |

### 3.2 关键结论

- **当前不存在任何"人工 SEO 字段覆盖"机制**——Title/Desc/H1 都从产品名和描述直接派生。新增 `seo_title`/`meta_description`/`h1` 需要**首次建立"人工优先、空则回退自动生成"的读取模式**。
- 分类页 H1/Title/Desc 在 `catMap` 硬编码，**不在 DB**，本次方案不改动分类页（如需改分类页文案应单独评估，避免波及 9 个分类页）。
- JSON-LD 的 `category` 已通过 `categoryLabel` 传显示名（线上实测 `Protective Products`），**不直接输出 DB 原始 key**，故分类键名问题不影响前台。

---

## 4. 建议新增字段与组件

### 4.1 数据库新字段（`ALTER TABLE products ADD COLUMN`，全部可空）

| 字段                   | 类型    | 用途           | 为空时行为                |
| -------------------- | ----- | ------------ | -------------------- |
| `primary_keyword`    | TEXT  | 核心关键词（单个）    | SEO 检查提示"未填"         |
| `secondary_keywords` | JSONB | 次要关键词数组      | 空数组                  |
| `long_tail_keywords` | JSONB | 长尾关键词数组      | 空数组                  |
| `search_intent`      | TEXT  | 搜索意图         | 空                    |
| `target_customer`    | TEXT  | 目标客户         | 空                    |
| `main_application`   | TEXT  | 主要应用         | 空                    |
| `keyword_notes`      | TEXT  | 关键词备注        | 空                    |
| `seo_title`          | TEXT  | 手动 SEO 标题    | **回退** `name`        |
| `meta_description`   | TEXT  | 手动 Meta 描述   | **回退** `description` |
| `h1`                 | TEXT  | 手动 H1        | **回退** `name`        |
| `image_alt_override` | JSONB | 可选：逐图 ALT 覆盖 | 回退 `images[].alt`    |

**不重复建 slug 字段**：现有 slug 已承担 SEO URL 功能（符合你"若现有 slug 已承担则不要重复建"的要求）。  
**不新增 material/color/size 独立列**：现有 `specs` JSONB 已足够灵活，且强制加列会破坏 116 老产品结构。

### 4.2 前端组件（后台）

| 组件                    | 位置                                                       | 职责                                                       |
| --------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| `KeywordManager`      | `src/components/admin/product-seo/KeywordManager.tsx`    | Primary/Secondary/Long-tail 词条增删编辑；词条数组本地 state          |
| `SeoMetadataEditor`   | `src/components/admin/product-seo/SeoMetadataEditor.tsx` | SEO Title / Meta Desc / H1 手动输入，显示"留空=自动"提示与字符计数（辅助，非硬性） |
| `SeoChecker`          | `src/components/admin/product-seo/SeoChecker.tsx`        | 实时检查面板，Pass/Warning/Needs Review 三态                      |
| `AiDraftPanel`（仅接口预留） | `src/components/admin/product-seo/AiDraftPanel.tsx`      | 见 §5，本阶段不接真实 AI                                          |

在 `new/page.tsx` 与 `[slug]/page.tsx` 两个表单中增加两个可折叠区块（复用现有 `toggleCollapse` 模式）：**"SEO Keywords"** 与 **"SEO Metadata"**。

### 4.3 需要修改的现有文件（预计）

| 文件                                                | 改动                                                                  |   |                         |   |                       |   |        |
| ------------------------------------------------- | ------------------------------------------------------------------- | - | ----------------------- | - | --------------------- | - | ------ |
| `src/lib/types.ts`                                | `Product` 类型新增 8-10 个可选字段                                           |   |                         |   |                       |   |        |
| `src/lib/data-store.ts`                           | `TABLE_COLUMNS.products` 白名单加入新列；`saveProduct` 统一包 `withAdminWrite` |   |                         |   |                       |   |        |
| `src/app/[locale]/admin/products/new/page.tsx`    | form state 增加新字段；渲染两个新区块；提交携带                                       |   |                         |   |                       |   |        |
| `src/app/[locale]/admin/products/[slug]/page.tsx` | 同上 + fetch 回填新字段                                                    |   |                         |   |                       |   |        |
| `/api/admin/products/route.ts`、`/[slug]/route.ts` | 基本无需改（合并式写入天然支持新字段）；可选加 slug 唯一性校验                                  |   |                         |   |                       |   |        |
| `src/app/[locale]/products/[slug]/page.tsx`       | `generateMetadata` 改为 \`seo_title                                   |   | name`、`meta_description |   | description`；H1 改 `h1 |   | name\` |
| `src/lib/schema.ts`                               | `generateProductSchema` 支持人工覆盖（可选，保持与前台一致）                          |   |                         |   |                       |   |        |
| `SEO-Management/<new>-migration.sql`              | 新增 ALTER TABLE 迁移 + rollback 文件                                     |   |                         |   |                       |   |        |

**不改动**：sitemap.ts（动态读 products，新字段不影响）、分类页 catMap、robots、其它 116 产品数据。

---

## 5. AI 辅助生成模块（D 项）—— 因项目无 AI 服务，本阶段只做接口设计

调查结论：**项目未接入任何 AI/LLM**（源码、env、package.json 三重确认）。按你的要求不擅自引入收费 API 或暴露 Key。**不建议现在购买服务或添加未授权 API。**

建议的**可长期使用的解耦方案**（供确认，暂不实施）：

- 定义服务端接口 `POST /api/admin/seo/ai-suggest`，入参为产品基础属性 + 已填关键词，出参为各字段**草稿建议**。
- 预留 provider adapter 层（`lib/ai/provider.ts`），默认为 `null` 实现（返回 501"未配置 AI 服务"）。将来你决定接入时，只需实现 adapter 并配置服务端环境变量，不改 UI。
- **安全约束**（写进实现）：Key 只在服务端、从环境变量读；生成结果仅填入草稿态，**不自动覆盖**已审核内容；支持**单字段重新生成**；生成前读取产品真实属性。
- **成本**：本阶段 0（不接服务）。未来成本取决于所选 provider，需在获得你授权后单独评估。
- 在 AI 未接入前，关键词与 SEO 字段由人工填写或使用本方案的关键词映射 CSV 导入。

---

## 6. SEO 实时检查模块（E 项）检查项设计

| 检查项                  | Pass 条件         | Warning          | Needs Review                       |
| -------------------- | --------------- | ---------------- | ---------------------------------- |
| Primary Keyword 填写   | 非空              | —                | 空                                  |
| 出现在 SEO Title        | 命中（归一化后）        | 未命中              | —                                  |
| 出现在 H1               | 命中              | 未命中              | —                                  |
| 出现在 Meta Description | 命中              | 未命中              | —                                  |
| 出现在产品正文              | 命中              | 未命中              | —                                  |
| 图片 ALT               | 全部非空            | 有缺失              | 疑似重复 ALT                           |
| SEO Title 长度         | 30–60 字符        | 20–30 或 60–70    | <20 或 >70（**仅辅助建议，非 Google 硬性规则**） |
| Meta Description 长度  | 120–160         | 80–120 或 160–170 | <80 或 >170（同上，仅辅助）                 |
| 关键词冲突                | 无同核心词产品         | 与 1 个产品重叠        | 与 ≥2 个产品重叠（引用本方案 §7 竞争组）           |
| Slug 合理性             | 小写/连字符/无特殊字符/唯一 | 含数字或过长           | 含逗号/&/空格/重复                        |

检查结果只做**编辑辅助**，明确标注"长度仅为建议，不是排名硬性规则"。

---

## 7. 116 个产品的关键词优化计划（第一阶段预览）

### 7.1 数据来源与合规

- **可复用资产**：`SEO-Management/keyword-research/`（2026-11-29，150 个词，来源 Bing Autocomplete + 竞品页/站点地图；`stats.json` 显示 raw pool 33,423 词，筛选后 150；volume/kd/cpc/serp 全部 Unknown）。**这符合你"不编造数据、免费资源研究"的要求**，实施时作为证据基础。
- **新增研究**：对每个产品按 Primary / Secondary(3-5) / Long-tail(3-8) / Intent / Target Customer / Application 生成独立映射；字段含 Keyword Source、Confidence Level、Cannibalization Risk。
- **数据纪律**：search_volume、KD、CPC、排名一律标 **Unknown**；区分"真实测量 / 工具估算 / 人工判断"三类来源；重点市场 US/UK/CA/AU。
- **避免机械模板**：不用"Custom Acrylic + 产品名"套所有产品；区分产品名词、定制词、应用场景词、采购词、工艺词。


### 7.2 已识别的关键词竞争风险（需你决策 D4）

| 风险组   | 涉及产品（slug）                                                                                                                                             | 现象                                                                                                                     | 建议方向                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **高** | `cake-acrylic-display-stand`、`acrylic-cake-display-stand`                                                                                              | 名称互为倒装，描述几乎逐字相同（均为 "…in cast acrylic, crystal clear or polished. Base margin and riser sized for the cake you plate."） | 二选一：区分定位（如"bakery display"vs"wedding cake riser"）或合并为 301 到单一规范页 |
| **中** | `acrylic-cosmetic-box`、`storage-box`（=Acrylic Cosmetic Display Box）、`acrylic-cosmetic-tray`、`acrylic-cosmetic-shelves`、`acrylic-cosmetic-display-rack` | 5 个 cosmetic 产品，核心词都含 cosmetic + box/tray/shelf/rack                                                                   | 明确每个页面核心词（按形态区分：box/tray/shelf/rack/display box），避免交叉            |
| **中** | `acrylic-jewelry-display-stand`、`acrylic-jewelry-tray`、`acrylic-jewelry-box`                                                                           | 3 个 jewelry 产品共享 "jewelry"                                                                                             | 按形态/用途分定位（stand=陈列、tray=收纳分隔、box=带盖包装）                           |
| **低** | `acrylic-storage-box`、`acrylic-storage-tray`                                                                                                           | storage 2 产品                                                                                                           | 形态区分即可                                                           |

> 注意：以上产品**本轮一律不改**。需你在 D4 决策后，实施阶段才处理。

### 7.3 单独说明：描述模板化隐患（非重复，但需优化）

抽样发现约一批产品描述采用同一句式：`"{Name} in cast acrylic, clear, frosted or glossy. {Feature set for the item you ...}"`。这类描述 H1/Title/Desc 虽 100% 唯一（第一阶段审计已确认），但**句式高度模板化**。第一阶段优化会逐个改写，让描述更贴近具体应用与采购意图，同时保持真实、不编造参数。

---

## 8. 数据库迁移方案（含回滚）

**迁移文件（实施时新建，命名建议）**：

- `SEO-Management/product-seo-fields-migration.sql` — `ALTER TABLE products ADD COLUMN IF NOT EXISTS ...`（11 个字段，全部可空，带默认值 `''::text` / `'[]'::jsonb`）。
- `SEO-Management/rollback-product-seo-fields.sql` — `ALTER TABLE products DROP COLUMN IF EXISTS ...`（仅在确认需要回退时执行）。

**安全措施**：

1. 全部 `ADD COLUMN IF NOT EXISTS`，幂等；不删、不重命名现有列。  
   |  |  |  |  
   | --- | --- | --- |
2. 新列允许空，116 老产品保持原值，读取端全部 `||` 回退到旧字段。
3. 迁移前**备份**：指导你在 Supabase SQL Editor 先执行 `CREATE TABLE products_seo_backup AS SELECT * FROM products;`；提供该语句写进迁移文件头部注释。
4. **本轮不执行任何迁移**；迁移 SQL 只生成文件，由你在 Supabase 控制台审阅后手动执行（或明确授权后由我执行）。
5. 写库白名单与类型同步更新后，前台才能读到新列；顺序：先迁移 → 再改代码 → 再验证。

---

## 9. 前台兼容性风险与对策

| 风险                           | 对策                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------ |
| 新列未迁移时代码已读 → PostgREST 报错    | 读取端用可选字段 + 回退；迁移先于代码部署；`select=*` 不受影响                                         |
| 新字段为空导致 metadata 为 undefined | 全部 `seo_title \|\| name`、`meta_description \|\| description`、`h1 \|\| name` 回退 |
| 写白名单漏加新列 → 保存成功但 DB 未存       | 新列必须加入 `TABLE_COLUMNS.products`；保存后线上抽查验证                                      |
| JSONB 数组字段格式错乱               | 后台用数组 state 编辑，提交前归一化为 `string[]`；读取端容错非数组                                     |
| 116 老产品展示变化                  | 回退逻辑保证"未填新字段 = 与现状完全一致"；实施后逐项回归测试                                              |
| slug 冲突/新增产品重复               | POST 增加 slug 唯一性校验 + 重复产品/关键词冲突预检（E 模块）                                        |
| AI 草稿覆盖已审核内容                 | AI 只填草稿态，需人工确认才写入；本阶段 AI 未接入                                                   |

---

## 10. 实施阶段测试计划（确认后才执行）

- 原有 116 产品页面：Title/Desc/H1/ALT/JSON-LD 与现状一致（回归基线快照对比）。
- 新建产品：可保存关键词与 SEO 字段；编辑产品：可更新 SEO 字段。
- SEO Title / Meta Description 正确输出到 HTML（线上抓取验证）。
- H1 正确显示；图片 ALT 正确显示；空关键词字段不报错。
- SEO 检查三态正确；长度提示标注"仅辅助建议"。
- AI 草稿（若未来接入）：仅人工确认后保存；本阶段为 501 未配置态。
- 后台原有上传/编辑/删除/发布功能正常；`withAdminWrite` 错误提示正常。
- Sitemap 正确反映新增产品（动态读 products，预期自动包含）。
- 新增字段不影响 Supabase 查询与前台展示。

---

## 11. 预计交付物（实施阶段产出，本轮均未生成）

1. `SEO-Management/product-keyword-mapping.csv`（116 行，Excel 可直接打开）
2. `SEO-Management/product-keyword-research.md`
3. 现有产品 SEO 优化建议报告
4. 后台功能升级说明
5. `SEO-Management/product-seo-fields-migration.sql` + rollback
6. 修改文件清单（本方案 §4.3 已列）
7. 测试报告
8. 尚未解决的问题清单（含 D1–D6 决策结果与 Semrush/AI 等外部项）

---

## 12. 尚未解决的问题（Unknown / 待确认）

- **D1–D6 六项决策**：待你确认（见 §0）。
- **AI 服务**：项目无接入；是否/何时引入由你决定，本阶段 0 成本、不采购。
- **关键词搜索量/KD/CPC/排名**：无可靠免费来源，全部 Unknown；仅做人工判断与免费证据研究。
- **重复产品（Cake 组）**：是否合并/区分，需业务判断（D4）。
- **生产数据库写权限**：迁移与数据更新需你确认执行方式；本轮未执行任何写操作。
- **Google 实际收录/排名**：Unknown，需 Search Console；本方案不假设任何页面已收录。

---

*本文件为调查结论与实施方案，等待确认。确认前不会修改任何代码、配置、数据库或现有产品数据。*
