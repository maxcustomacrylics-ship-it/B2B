-- ═══════════════════════════════════════════════════════════════════════════
-- 第四批 GEO 修复 · 逗号脏 slug（2 个产品）
-- 生成日期：2026-12-02
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 依据：SEO-RULES §5.1（slug 不得含空格、&、大写、SEO 文字）、§5.4（sitemap 过滤非法 slug）
--
-- 问题：products 表里有 2 条记录的 slug 里带一个裸逗号。
--   · 逗号在 path segment 里语法合法，但 URL 里几乎没人会写它 —— 邮件、RSS、聊天工具、
--     CSV 导出都会在不同环节把它吃掉或截断。
--   · 它不是合法 slug 字符（SEO-RULES §5.1）。
--   · 页面本身没坏（canonical 自指、sitemap 收录都正常），所以这是"规范性"问题，
--     不是"故障"。但 GEO 场景下，一个会被引号处理掉的 URL 引用不进 AI 答案引擎。
--
-- 处理原则：
--   · 只改 slug，**不改 name / description / category**。
--     产品名 "Acrylic ladder display stand, multi-layer display stand" 里的逗号是正常的
--     英文写法，留在 name 里，只把 URL 洗干净。
--   · 301 已在代码里就位（src/lib/legacy-redirects.mjs），本脚本不新增任何 301。
--   · 改名映射已在 src/lib/slug-renames.ts 里就位，所以**即使这条 SQL 还没跑**，
--     新旧两个 URL 都能正常出页面（数据层用 pendingSlug 反查兜底）。
--     这条 SQL 只是把"迁移中"变成"迁移完成"。
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照
CREATE TABLE IF NOT EXISTS products_backup_b4 AS
  SELECT * FROM products;

-- 0.2 只备份本次会被改动的两行（便于逐行比对）
CREATE TABLE IF NOT EXISTS products_backup_b4_touched AS
  SELECT * FROM products
  WHERE slug IN (
    'acrylic-ladder-display-stand,-multi-layer-display-stand',
    'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
  );

SELECT count(*) AS touched_rows FROM products_backup_b4_touched;

-- 0.3 改之前先看一眼这两条现在长什么样（确认 name 与 description 不动）
SELECT slug, name, category
FROM products
WHERE slug IN (
  'acrylic-ladder-display-stand,-multi-layer-display-stand',
  'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
);


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：改 slug
-- ═══════════════════════════════════════════════════════════════════════════

-- 1.1 Acrylic ladder display stand, multi-layer display stand
--     预期影响行数：1
UPDATE products
SET slug = 'acrylic-ladder-display-stand-multi-layer-display-stand',
    updated_at = now()
WHERE slug = 'acrylic-ladder-display-stand,-multi-layer-display-stand';

-- 1.2 Transparent acrylic inclined display rack, multi-layer display rack
--     预期影响行数：1
UPDATE products
SET slug = 'transparent-acrylic-inclined-display-rack-multi-layer-display-rack',
    updated_at = now()
WHERE slug = 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：连带引用（案例页的 related_products）
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 先看有没有案例引用了这两个旧 slug
SELECT slug, related_products
FROM case_studies
WHERE 'acrylic-ladder-display-stand,-multi-layer-display-stand' = ANY(related_products)
   OR 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack' = ANY(related_products);

-- 2.2 有的话一并替换（数组元素整体替换）
UPDATE case_studies
SET related_products = array_replace(
      array_replace(
        related_products,
        'acrylic-ladder-display-stand,-multi-layer-display-stand',
        'acrylic-ladder-display-stand-multi-layer-display-stand'
      ),
      'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack',
      'transparent-acrylic-inclined-display-rack-multi-layer-display-rack'
    ),
    updated_at = now()
WHERE 'acrylic-ladder-display-stand,-multi-layer-display-stand' = ANY(related_products)
   OR 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack' = ANY(related_products);

-- 2.3 case_documents.content 是 JSONB，里面的 related_products 同样是 slug 数组
UPDATE case_documents
SET content = jsonb_set(
      content,
      '{related_products}',
      (
        SELECT jsonb_agg(
                 CASE elem
                   -- elem is the output of jsonb_array_elements_text: plain text
                   -- WITHOUT quotes, so the comparison must not carry quotes.
                   -- The replacement is a jsonb string, so it does need them.
                   -- (These literals used to include the quotes on both sides,
                   -- which never matched — the statement silently did nothing.)
                   WHEN 'acrylic-ladder-display-stand,-multi-layer-display-rack'
                     THEN '"acrylic-ladder-display-stand-multi-layer-display-stand"'
                   WHEN 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
                     THEN '"transparent-acrylic-inclined-display-rack-multi-layer-display-rack"'
                   ELSE elem
                 END
               )
        FROM jsonb_array_elements_text(content->'related_products') AS elem
      )
    )
WHERE content ? 'related_products'
  AND (
    content::text LIKE '%acrylic-ladder-display-stand,-multi-layer-display-stand%'
    OR content::text LIKE '%transparent-acrylic-inclined-display-rack,-multi-layer-display-rack%'
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：验证
-- ═══════════════════════════════════════════════════════════════════════════

-- 3.1 新 slug 各 1 条、旧 slug 各 0 条
SELECT
  count(*) FILTER (WHERE slug LIKE '%,%')                    AS 仍含逗号的行数,
  count(*) FILTER (WHERE slug = 'acrylic-ladder-display-stand-multi-layer-display-stand')                    AS 新1,
  count(*) FILTER (WHERE slug = 'transparent-acrylic-inclined-display-rack-multi-layer-display-rack')        AS 新2,
  count(*) FILTER (WHERE slug IN (
    'acrylic-ladder-display-stand,-multi-layer-display-stand',
    'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
  ))                                                        AS 旧slug残留
FROM products;

-- 3.2 全表 slug 唯一性检查（改完不能出现重名）
SELECT slug, count(*)
FROM products
GROUP BY slug
HAVING count(*) > 1;

-- 3.3 整表行数没变（备份行数 == 源表行数）
SELECT 'products' AS t,
       (SELECT count(*) FROM products)            AS 源表,
       (SELECT count(*) FROM products_backup_b4)  AS 备份;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：跑完之后要做的三件事
-- ═══════════════════════════════════════════════════════════════════════════
--
-- 1. 提交并部署本仓库的这批代码（301 规则 + slug 映射 + schema/llms.txt 改动）。
--    301 在 next.config.mjs → src/lib/legacy-redirects.mjs：
--      /products/acrylic-ladder-display-stand,-multi-layer-display-stand
--        → /products/acrylic-ladder-display-stand-multi-layer-display-stand
--      /products/transparent-acrylic-inclined-display-rack,-multi-layer-display-rack
--        → /products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack
--    getLegacyRedirects() 会自动展开成带 /en 和不带 /en 两个变体。
--
-- 2. 线上抽查（部署后）：
--      curl -I https://www.maxcustomacrylics.com/en/products/acrylic-ladder-display-stand,-multi-layer-display-stand
--         → 301，Location 指向新 slug
--      curl -I https://www.maxcustomacrylics.com/en/products/acrylic-ladder-display-stand-multi-layer-display-stand
--         → 200，rel=canonical 自指新 URL
--    （旧 URL 在 SQL 跑之前也能 200，因为数据层有 pendingSlug 兜底；
--      301 是给外部链接和 sitemap 里的历史 URL 用的。）
--
-- 3. 提交 sitemap 给 Google/Bing（Search Console → Sitemaps），
--    让带逗号的旧 URL 从索引里退出。
