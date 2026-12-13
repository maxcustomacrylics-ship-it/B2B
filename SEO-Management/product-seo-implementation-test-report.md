# 产品 SEO 体系升级 —— 实施与测试报告

- **日期**：2026-12-13
- **阶段**：第二 → 第五阶段实施（关键词映射已完成，后台升级 + 数据库迁移文件 + 前台兼容 + 重复产品处理）
- **性质**：本报告覆盖已实施的代码改动与本地验证。**生产数据库写操作一律未执行**——migration 与删除 SQL 仅生成文件供审阅。

---

## 1. 已完成的改动

### 1.1 数据库迁移文件（生成，未执行）

| 文件 | 用途 |
| --- | --- |
| `SEO-Management/product-seo-fields-migration.sql` | `ALTER TABLE products ADD COLUMN IF NOT EXISTS` 增加 11 个可空字段（primary_keyword / secondary_keywords / long_tail_keywords / search_intent / target_customer / main_application / keyword_notes / seo_title / meta_description / h1 / image_alt_override）。含 STEP 0 备份语句、幂等设计、验证查询。 |
| `SEO-Management/rollback-product-seo-fields.sql` | 回滚脚本（DROP COLUMN，注释状态）+ 从备份恢复语句。 |
| `SEO-Management/remove-duplicate-cake-product.sql` | 删除重复旧产品（id 205），含备份、确认 SELECT、DELETE（注释状态）、回滚。 |

> **执行顺序**：备份 → 在 Supabase SQL Editor 执行 migration → 部署代码 → 删除重复产品（可选）。全部由你手动执行。

### 1.2 代码改动

| 文件 | 改动 |
| --- | --- |
| `src/lib/types.ts` | 新增 `ProductSeoFields` 类型（11 个可选字段），`Product = ProductSeoFields & {...}` |
| `src/lib/data-store.ts` | ① `TABLE_COLUMNS.products` 白名单加入 11 个新列；② `toTableRow` 对空 SEO 值跳过写入——**迁移未执行时编辑老产品也不会报错**，填了值但没迁移则会明确失败（提示需先跑迁移） |
| `src/lib/schema.ts` | `generateProductSchema` 增加可选 `overrides {name, description}` 参数，向后兼容 |
| `src/app/[locale]/products/[slug]/page.tsx` | ① `generateMetadata` 用 `seoTitle\|\|name` / `metaDescription\|\|description`；② H1 用 `h1\|\|name`；③ JSON-LD name/description 用人工覆盖；④ 图片 ALT 支持 `imageAltOverride[src]` 优先 |
| `src/components/admin/product-seo/types.ts` | 新增：SEO 表单状态类型 + `seoFromProduct()` 容错 hydration |
| `src/components/admin/product-seo/KeywordManager.tsx` | 新增：主关键词（单个）+ 次/长尾词（增删）+ 意图/客户/应用/备注，受控组件 |
| `src/components/admin/product-seo/SeoMetadataEditor.tsx` | 新增：SEO Title / Meta Description / H1 手填，带字符计数提示（标注"仅编辑建议，非 Google 规则"） |
| `src/components/admin/product-seo/SeoChecker.tsx` | 新增：10 项实时检查，Pass / Warning / Needs Review 三态 |
| `src/app/[locale]/admin/products/new/page.tsx` | form state 加 SEO 字段；新增两个可折叠区块；提交自动携带新字段 |
| `src/app/[locale]/admin/products/[slug]/page.tsx` | form state + 回填 + 其它产品主关键词加载（冲突检查）；新增 SEO Keywords / Metadata / Live check 区块 |
| `next.config.mjs` | 增加两条 301：`/en/products/acrylic-cake-display-stand` → `/en/products/cake-acrylic-display-stand`（含裸路径变体） |
| `src/app/[locale]/services/bonding-assembly/page.tsx` | 相关产品 slugs 中旧 cake slug 换成新 slug |
| `.gitignore` | 加入 `/.next-audit-verify/`（本地验证构建产物） |

**API 路由无需改动**：`POST /api/admin/products` 用 `{...body, slug}`、`PUT /[slug]` 用 `{...existing, ...body, slug}`——新字段随 body 自动保存；读取走 `select=*` + `snakeToCamel` 自动映射。

---

## 2. 验证结果

| 验证项 | 方法 | 结果 |
| --- | --- | --- |
| TypeScript 类型检查 | `npx tsc --noEmit`（执行 3 次，含每次改动后） | **通过**（EXIT=0） |
| Next.js 生产构建 | `NEXT_DIST_DIR=.next-audit-verify npm run build` | **通过**（BUILD_EXIT=0，全部路由编译成功，含 `/[locale]/products/[slug]`、两个 admin 产品页、API 路由） |
| 关键词 CSV 完整性 | Python 校验 | 116 行 × 14 列，URL 唯一，无空 Primary Keyword，UTF-8 BOM（Excel 可开） |
| 关键词字段约束 | Python 校验 | Secondary 全部 3–5 个，Long-tail 全部 3–8 个，Volume/KD 全 Unknown |
| 数据库迁移语法 | 人工审阅（幂等 IF NOT EXISTS、默认值、有备份与回滚） | 通过（未执行） |

**构建环境说明**：首次 `npm run build` 因工具沙箱的批量删除保护（清理旧 `.next` 触发阈值）失败，与代码无关；改用独立 distDir 后成功。`tsconfig.json` 被 build 自动加入的临时路径已还原。

---

## 3. 尚未执行的验证（需部署后 / 数据库迁移后）

以下项需在**你执行 migration 并部署代码后**才能验证，本轮无法Local确认：

- 新增产品是否能保存关键词与 SEO 字段（写库）
- 编辑产品是否能更新 SEO 字段
- SEO Title / Meta Description 是否正确输出到 HTML（线上抓取）
- H1 是否正确显示；图片 ALT override 是否生效
- 空关键词字段是否导致页面报错（代码已做回退，逻辑上安全，需线上确认）
- AI 草稿仅人工确认后保存（AI 未接入，本项为预留接口，暂无可测功能）
- Sitemap 是否反映新增产品（动态读 products，预期自动包含）
- 301 是否生效 + 服务页内链是否不再 404（需先执行删除 SQL）
- 数据库写权限（`SUPABASE_SERVICE_ROLE_KEY` 已配置为 JWT 才能写）

---

## 4. 关键兼容性与风险说明

1. **迁移前部署也安全**：`toTableRow` 会跳过空 SEO 值，因此 migration 未跑时编辑老产品（SEO 字段全空）不会向不存在的列写入，保存正常。若用户填了 SEO 值但迁移未跑，写入会明确失败并返回错误——这是正确的"请先执行 migration"信号。
2. **116 老产品零影响**：前台全部用 `||` 回退到 `name` / `description` / `images[].alt`；空字段等价于旧行为。
3. **JSON-LD 一致性**：人工 H1 优先用于 Product schema 的 name，避免"页面 H1 是 A、结构化数据是 B"的不一致。
4. **重复产品时序**：先部署 301 + 内链修正 → 再执行删除 SQL。SQL 文件头部已写明此顺序。删除后 sitemap 从 175 → 174。
5. **AI 模块**：项目原本无 AI 服务，本轮未接入、未引入收费 API、未暴露 Key。用户确认服务后可插 adapter。

---

## 5. 建议你执行的顺序

1. 审阅 `product-seo-fields-migration.sql`，在 Supabase SQL Editor 执行（含备份）。
2. 部署本次代码改动到 Vercel。
3. 抽查 2–3 个产品后台页：SEO Keywords / Metadata / Live check 是否正常显示；编辑保存是否正常。
4. 给 1 个产品手动填 SEO Title / Description / H1，保存后抓线上 HTML 验证覆盖生效。
5. （可选）审阅并执行 `remove-duplicate-cake-product.sql`，验证 301 与 sitemap 数量。
6. 用 Search Console URL 检查工具确认页面可索引状态（本报告不假设任何页面已被 Google 收录）。

---

*本报告覆盖的改动均通过本地类型检查与生产构建验证。数据库与线上写入操作未执行，留待你审阅后手动完成。*
