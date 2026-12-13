-- ============================================================
-- 重复产品清理：Cake Acrylic Display Stand
-- 日期：2026-12-13
-- 状态：待用户审阅，未在本次审计中执行
-- ============================================================
--
-- 背景：
--   经全量描述相似度检测（116 产品两两比对，阈值 0.80），仅发现 1 组真正重复：
--     - cake-acrylic-display-stand  (id 289, created 2026-11-30)  ← 最新，保留
--     - acrylic-cake-display-stand  (id 205, created 2026-07-14)  ← 旧，删除
--   两者名称互为倒装，描述逐字相似（相似度 0.88），为同一产品。
--   按用户决定「重复产品以最新上传为准，之前上传的可以删除」。
--
-- ⚠️ 破坏性操作警告 / 执行前必读：
--   1. 本脚本会永久删除 products 表中 1 行。执行前务必先备份（见 STEP 0）。
--   2. 删除前/同时必须完成两个配套代码修改，否则会产生 404 内链和旧 URL 404：
--      a) next.config.mjs 增加 301：
--         { source: "/en/products/acrylic-cake-display-stand",
--           destination: "/en/products/cake-acrylic-display-stand", statusCode: 301 }
--         （同时保留裸路径 /products/... 的 301 变体，与现有规则格式一致）
--      b) src/app/[locale]/services/bonding-assembly/page.tsx 约第 263 行，
--         相关产品 slugs 数组中把 "acrylic-cake-display-stand" 替换为
--         "cake-acrylic-display-stand"。
--   3. 建议顺序：备份 → 改代码(a,b) → 部署验证 → 执行本 SQL → 验证 301 生效。
--   4. 删除后 sitemap 会从 175 变为 174（动态读 products，自动反映）。
--
-- ============================================================

-- STEP 0：备份（强烈建议，在 Supabase SQL Editor 先执行并确认成功）
CREATE TABLE IF NOT EXISTS products_backup_20261213 AS
SELECT * FROM products;

-- 可选：仅备份将被删除的这一行
CREATE TABLE IF NOT EXISTS products_deleted_cake_20261213 AS
SELECT * FROM products WHERE slug = 'acrylic-cake-display-stand';

-- STEP 1：确认将要删除的行（SELECT，不修改）
SELECT id, slug, name, created_at
FROM products
WHERE slug = 'acrylic-cake-display-stand';

-- STEP 2：执行删除（在确认 STEP 1 返回且配套代码修改已部署后，手动取消注释执行）
-- DELETE FROM products WHERE slug = 'acrylic-cake-display-stand';

-- STEP 3：验证删除结果（执行 STEP 2 后运行，应返回 0 行）
-- SELECT id, slug FROM products WHERE slug = 'acrylic-cake-display-stand';

-- ============================================================
-- 回滚方案（如需恢复，从备份表插回）
-- INSERT INTO products (slug, name, category, description, long_description,
--                       specs, applications, images, featured)
-- SELECT slug, name, category, description, long_description,
--        specs, applications, images, featured
-- FROM products_deleted_cake_20261213
-- WHERE slug = 'acrylic-cake-display-stand'
-- ON CONFLICT (slug) DO NOTHING;
-- ============================================================
