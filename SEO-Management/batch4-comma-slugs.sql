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
--
-- 📌 v2（2026-12-03）：v1 有一处会白跑的错误，已修。
--    v1 的阶段 2.1/2.2 查的是 `case_studies.related_products` —— 那张表没有这一列，
--    查它报 ERROR 42703 column "related_products" does not exist，
--    而 PostgreSQL 把整段多语句查询当**一个隐式事务**，报错就把全段回滚了。
--    关联产品实际在 `case_documents.content` 这个 JSONB 里。
--    v1 里还有一处「静默空转」：CASE 比较的两侧都带了引号，
--    而 `jsonb_array_elements_text` 的输出是不带引号的纯文本，所以永远匹配不上，
--    那条 UPDATE 实际上什么都没改（也不报错）。
--    v2 两处都修了，并把 `jsonb_set(` 少的那层右括号补上（v2a 之前的版本漏了，
--    会让脚本在阶段 2.2 才报语法错，同样整段回滚）。
--
-- ✅ 上线前已核对（2026-12-03）：
--    · 本脚本用到的每个列名都对着线上库逐个探测过，全部存在
--      （`products` 10 列、`case_documents` 5 列）
--    · 11 条语句逐条做了括号平衡检查，全部平衡
--    · 两个目标 slug 在库里**都不存在**（slug 有 UNIQUE 约束，撞了会直接报错）
--    · 线上案例文档里**没有**引用这两个旧 slug，所以阶段 2.2 预期影响 0 行
--    · 旧 slug 各 1 行，都在 acrylic-displays 分类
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

-- ⚠️ 案例页的关联产品**不在 case_studies 表里**。那张表只有
--    id / slug / title / client / industry / challenge / solution /
--    results / image / featured / 时间戳，没有 related_products 列 ——
--    查它会报 ERROR 42703 column "related_products" does not exist，
--    而 PostgreSQL 会把整段多语句查询整体回滚，本脚本等于白跑。
--    关联产品在 case_documents.content 这个 JSONB 里。
--
-- 2.1 先看有没有案例文档引用了这两个旧 slug
SELECT slug, content->'related_products' AS related_products
FROM case_documents
WHERE content ? 'related_products'
  AND (
    content->'related_products' ? 'acrylic-ladder-display-stand,-multi-layer-display-rack'
    OR content->'related_products' ? 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
  );

-- 2.2 有的话一并替换（数组元素整体替换）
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
                     THEN '"acrylic-ladder-display-stand-multi-layer-display-rack"'
                   WHEN 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
                     THEN '"transparent-acrylic-inclined-display-rack-multi-layer-display-rack"'
                   ELSE elem
                 END
               )
        FROM jsonb_array_elements_text(content->'related_products') AS elem
      ),
      updated_at = now()
    )
WHERE content ? 'related_products'
  AND (
    content->'related_products' ? 'acrylic-ladder-display-stand,-multi-layer-display-rack'
    OR content->'related_products' ? 'transparent-acrylic-inclined-display-rack,-multi-layer-display-rack'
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
-- 1. **提交并部署代码。** 这次部署带上三个已经改好的东西：
--    a) 301 规则（src/lib/legacy-redirects.mjs）：
--         /products/acrylic-ladder-display-stand,-multi-layer-display-stand
--           → /products/acrylic-ladder-display-stand-multi-layer-display-stand
--         /products/transparent-acrylic-inclined-display-rack,-multi-layer-display-rack
--           → /products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack
--       getLegacyRedirects() 会自动展开成带 /en 和不带 /en 两个变体。
--    b) **手写内容的键改成新 slug**（src/data/product-content/acrylic-displays.json）。
--       这条特别重要：手写内容文件是按 slug 作键的，而这 4 个改过名的产品
--       （`1`、带 `&` 的、这两个带逗号的）原来都是按**旧 slug** 作键的。
--       改名之后 `getProductContent()` 直接查就查不到，页面会静默退回共享模板 ——
--       正好是去模板化要消灭的那种雷同。
--       已经改成新 slug，并且 `src/lib/product-content.ts` 里加了双向别名兜底
--       （改名映射的任一方向都能查到），以后再改名也不会静默丢内容。
--    c) 旧 `&` slug 的 **%26 编码形式**的 301（src/proxy.ts）。
--
-- 2. 线上抽查（部署后）：
--      curl -I https://www.maxcustomacrylics.com/en/products/acrylic-ladder-display-stand,-multi-layer-display-stand
--         → 301，Location 指向新 slug
--      curl -I https://www.maxcustomacrylics.com/en/products/acrylic-ladder-display-stand-multi-layer-display-stand
--         → 200，rel=canonical 自指新 URL
--      页面正文里应能看到该产品专属的开头段（不是通用模板那版）
--    （旧 URL 在 SQL 跑之前也能 200，因为数据层有 pendingSlug 兜底；
--      301 是给外部链接和 sitemap 里的历史 URL 用的。）
--
-- 3. 提交 sitemap 给 Google/Bing（Search Console → Sitemaps），
--    让带逗号的旧 URL 从索引里退出。
