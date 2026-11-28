-- ═══════════════════════════════════════════════════════════════════════════
-- 第二批 SEO 修复 —— Supabase 数据迁移脚本
-- 生成日期：2026-11-28
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 覆盖内容：
--   阶段 0  备份（必须先跑）
--   阶段 1  3 个坏链接修复（任务一）
--   阶段 2  6 条站内链接更新（链接目标不得为 301）
--   阶段 3  7 个博客 slug 改名（任务四）
--   阶段 4  产品 slug 修复 + lockable-box 合并（任务四）
--   阶段 5  验证查询
--   回滚    见文件末尾
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    建议**按阶段分段执行**，每段执行后看返回行数是否与注释一致，不一致立即停止。
--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑，且必须在阶段 1 之前）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照（保留原样，删掉即丢备份）
CREATE TABLE IF NOT EXISTS seo_backup_blog_posts_20261128 AS
  SELECT * FROM blog_posts;

CREATE TABLE IF NOT EXISTS seo_backup_products_20261128 AS
  SELECT * FROM products;

-- 0.2 确认备份行数与源表一致（两个数字必须相等）
SELECT 'blog_posts' AS t, (SELECT count(*) FROM blog_posts)                AS 源表,
       (SELECT count(*) FROM seo_backup_blog_posts_20261128)              AS 备份
UNION ALL
SELECT 'products',  (SELECT count(*) FROM products),
       (SELECT count(*) FROM seo_backup_products_20261128);

-- 0.3 只备份本次会被改动的行（便于逐行比对）
CREATE TABLE IF NOT EXISTS seo_backup_blog_posts_touched_20261128 AS
  SELECT * FROM blog_posts
  WHERE slug IN (
    'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications',
    'acrylic-sustainability-recycling',
    'he-complete-guide-to-custom-acrylic-products',
    'cast-vs-extruded-acrylic',
    'choosing-the-right-acrylic-thickness'
  );

CREATE TABLE IF NOT EXISTS seo_backup_products_touched_20261128 AS
  SELECT * FROM products
  WHERE slug IN ('acrylic-&-wood-trophy', 'lockable-box');

-- 0.4 确认被改动的行数（预期：blog 5 行 / products 2 行）
SELECT count(*) AS blog_touched FROM seo_backup_blog_posts_touched_20261128;
SELECT count(*) AS products_touched FROM seo_backup_products_touched_20261128;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：修复 3 个坏链接（任务一）
--
-- 实测依据（本地生产构建 + 线上核对）：
--   #1  404  /en/products/suggestion-box        —— 库中真实 slug 是 acrylic-suggestion-box
--   #2  相对链接，缺前导斜杠 → 渲染成 /en/blog/en/products/... → 404
--   #3  域名多一个字母（comc）→ DNS 解析失败
--
-- 目标依据：
--   #1  库里 acrylic-suggestion-box = "Acrylic Suggestion Box"（真实产品，200）
--   #2  同句并列的 "signage"→acrylic-signs-2、"protective barriers"→protective-products-2
--       都是「锚文本↔分类页」一一对应；全站 9 个分类中最匹配 retail displays 的是
--       Acrylic Displays（acrylic-displays-2）
--   #3  同一 FAQ 的第 1、4 条都指向 /en/services/laser-cutting，保持一致
-- ═══════════════════════════════════════════════════════════════════════════

-- 1.1 修复 #1 —— 抛光工艺指南
--     预期影响行数：1
UPDATE blog_posts
SET content = replace(content,
      '[jewelry displays](/en/products/suggestion-box)',
      '[jewelry displays](/en/products/acrylic-suggestion-box)'),
    updated_at = now()
WHERE slug = 'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications'
  AND content LIKE '%](/en/products/suggestion-box)%';

-- 1.2 修复 #2 —— UV 板材选购指南
--     预期影响行数：1
UPDATE blog_posts
SET content = replace(content,
      '[retail displays](en/products/custom-acrylic-products)',
      '[retail displays](/en/products/acrylic-displays-2)'),
    updated_at = now()
WHERE slug = 'acrylic-sustainability-recycling'
  AND content LIKE '%(en/products/custom-acrylic-products)%';

-- 1.3 修复 #3 —— UV 板材选购指南（同一 FAQ 的第 3 条）
--     预期影响行数：1
--     绝对 URL 版（如需保留原作者写法）：
--       '[3.Can UV resistant acrylic board be custom fabricated?](https://www.maxcustomacrylics.com/en/services/laser-cutting)'
UPDATE blog_posts
SET content = replace(content,
      '[3.Can UV resistant acrylic board be custom fabricated?](https://www.maxcustomacrylics.comc/)',
      '[3.Can UV resistant acrylic board be custom fabricated?](/en/services/laser-cutting)'),
    updated_at = now()
WHERE slug = 'acrylic-sustainability-recycling'
  AND content LIKE '%maxcustomacrylics.comc/%';

-- 1.4 确认 3 处都已替换（预期：0 / 0 / 0）
SELECT
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/products/suggestion-box)%')          AS 残留1,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%(en/products/custom-acrylic-products)%')   AS 残留2,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%maxcustomacrylics.comc/%')                AS 残留3;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：更新 6 条站内链接
--
-- 为什么必须一起改：这些链接当前指向的 URL 在阶段 3 改名后会变成 301 目标，
-- 而 SEO-RULES §3.1 第 5 条要求「链接目标不得已 301」。
-- 301 会白白消耗一跳权重传递。
--
-- ⚠️ 本阶段的 WHERE 用的是**旧 slug**，所以必须在阶段 3 之前跑。
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 4 条指向将被改名的博客（全部位于 he-complete-guide-… 与 cast-vs-extruded-acrylic 两篇）
--     预期影响行数：1（he-complete-guide 一次改 3 条）/ 1（cast-vs-extruded-acrylic）
UPDATE blog_posts
SET content = replace(content,
      '[1.Acrylic vs Glass](/en/blog/maximizing-roi-custom-acrylic-displays)',
      '[1.Acrylic vs Glass](/en/blog/acrylic-vs-glass-for-custom-displays)'),
    updated_at = now()
WHERE slug = 'he-complete-guide-to-custom-acrylic-products'
  AND content LIKE '%](/en/blog/maximizing-roi-custom-acrylic-displays)%';

UPDATE blog_posts
SET content = replace(content,
      '[2.Acrylic vs PETG](/en/blog/why-acrylic-is-the-future-of-retail-displays)',
      '[2.Acrylic vs PETG](/en/blog/acrylic-vs-petg-differences)'),
    updated_at = now()
WHERE slug = 'he-complete-guide-to-custom-acrylic-products'
  AND content LIKE '%](/en/blog/why-acrylic-is-the-future-of-retail-displays)%';

UPDATE blog_posts
SET content = replace(content,
      '[3.Acrylic vs PVC](/en/blog/choosing-the-right-acrylic-thickness)',
      '[3.Acrylic vs PVC](/en/blog/acrylic-vs-pvc-sheet-differences)'),
    updated_at = now()
WHERE slug = 'he-complete-guide-to-custom-acrylic-products'
  AND content LIKE '%](/en/blog/choosing-the-right-acrylic-thickness)%';

UPDATE blog_posts
SET content = replace(content,
      '[2.When to use industrial PC instead of display acrylic?](/en/blog/he-complete-guide-to-custom-acrylic-products)',
      '[2.When to use industrial PC instead of display acrylic?](/en/blog/acrylic-vs-polycarbonate-for-custom-displays)'),
    updated_at = now()
WHERE slug = 'cast-vs-extruded-acrylic'
  AND content LIKE '%](/en/blog/he-complete-guide-to-custom-acrylic-products)%';

-- 2.2 2 条指向 /en/products/precision-instruments
--     该 slug 已不存在，next.config 有 301 → /en/products
--     预期影响行数：各 1
UPDATE blog_posts
SET content = replace(content,
      '/en/products/precision-instruments',
      '/en/products'),
    updated_at = now()
WHERE slug = 'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications'
  AND content LIKE '%/en/products/precision-instruments%';

UPDATE blog_posts
SET content = replace(content,
      '/en/products/precision-instruments',
      '/en/products'),
    updated_at = now()
WHERE slug = 'choosing-the-right-acrylic-thickness'
  AND content LIKE '%/en/products/precision-instruments%';

-- 2.3 确认阶段 1 + 2 全部生效（预期：全部为 0）
SELECT
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%maxcustomacrylics.comc/%')                      AS r1,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%(en/products/custom-acrylic-products)%')         AS r2,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/products/suggestion-box)%')                AS r3,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%/en/products/precision-instruments%')            AS r4,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/blog/maximizing-roi-custom-acrylic-displays)%')     AS r5,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/blog/why-acrylic-is-the-future-of-retail-displays)%') AS r6,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/blog/choosing-the-right-acrylic-thickness)%')       AS r7,
  (SELECT count(*) FROM blog_posts WHERE content LIKE '%](/en/blog/he-complete-guide-to-custom-acrylic-products)%') AS r8;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：7 个博客 slug 改名（任务四）
--
-- 依据：这 7 篇的**正文开头与标题一致**，slug 是旧草稿遗留（逐篇核对过正文首段）。
-- 每条旧 URL 都已在 src/lib/legacy-redirects.mjs 配好 301，代码已合入待部署。
--
-- 注意：改完之后，旧 slug 会成为 301 目标 —— 这正是阶段 2 先做的原因。
-- ═══════════════════════════════════════════════════════════════════════════

-- 3.1 档 1：当前被 isUsableSlug() 排除、根本进不了 sitemap 的 2 篇
--     预期影响行数：各 1
UPDATE blog_posts SET slug = 'acrylic-vs-polycarbonate-for-custom-displays', updated_at = now()
WHERE slug = 'he-complete-guide-to-custom-acrylic-products';

UPDATE blog_posts SET slug = 'a-complete-guide-to-acrylic-cutting-methods', updated_at = now()
WHERE slug = 'a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description';

-- 3.2 档 2：slug 与标题不符、但可收录的 5 篇
--     预期影响行数：各 1
UPDATE blog_posts SET slug = 'uv-resistant-acrylic-board-buying-guide', updated_at = now()
WHERE slug = 'acrylic-sustainability-recycling';

UPDATE blog_posts SET slug = 'uv-resistant-vs-standard-acrylic-difference', updated_at = now()
WHERE slug = 'cast-vs-extruded-acrylic';

UPDATE blog_posts SET slug = 'acrylic-vs-pvc-sheet-differences', updated_at = now()
WHERE slug = 'choosing-the-right-acrylic-thickness';

UPDATE blog_posts SET slug = 'acrylic-vs-glass-for-custom-displays', updated_at = now()
WHERE slug = 'maximizing-roi-custom-acrylic-displays';

UPDATE blog_posts SET slug = 'acrylic-vs-petg-differences', updated_at = now()
WHERE slug = 'why-acrylic-is-the-future-of-retail-displays';

-- 3.3 确认改名到位（预期：7 行全部显示新 slug，且旧 slug 查无此人）
SELECT slug, title FROM blog_posts
WHERE slug IN (
  'acrylic-vs-polycarbonate-for-custom-displays','a-complete-guide-to-acrylic-cutting-methods',
  'uv-resistant-acrylic-board-buying-guide','uv-resistant-vs-standard-acrylic-difference',
  'acrylic-vs-pvc-sheet-differences','acrylic-vs-glass-for-custom-displays','acrylic-vs-petg-differences'
) ORDER BY slug;

SELECT count(*) AS 旧slug残留 FROM blog_posts
WHERE slug IN (
  'he-complete-guide-to-custom-acrylic-products',
  'a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description',
  'acrylic-sustainability-recycling','cast-vs-extruded-acrylic','choosing-the-right-acrylic-thickness',
  'maximizing-roi-custom-acrylic-displays','why-acrylic-is-the-future-of-retail-displays'
);


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：产品
--
-- 4.1  acrylic-&-wood-trophy → acrylic-and-wood-trophy
--      slug 里的裸 & 会把 URL 拆成 path + query —— 浏览器点进去是 404 死链。
--      分类页网格里能直接看到这个坏链接（已实测确认）。
--      预期影响行数：1
UPDATE products SET slug = 'acrylic-and-wood-trophy', updated_at = now()
WHERE slug = 'acrylic-&-wood-trophy';

-- 4.2  删除 lockable-box（id=172）—— 合并进 acrylic-storage-box（id=271）
--      事实依据：
--        · 两条记录 name 都是 "Acrylic Storage Box"，category 都是 acrylic-boxes
--        · lockable-box 的正文 **完全没有提到锁**，与 slug 语义不符
--        · lockable-box 的 long_description 是通用模板文案（ISO 认证 / FOB-CIF / 30 国配送），
--          与「存储盒」产品本身无关；而保留行 acrylic-storage-box 写的是产品专属内容
--          （cast PMMA、2–10mm、可选开盖/翻盖/隔层/堆叠），且有 3 张图
--        · 历史 301 /products/lock-box 已改为直接指向 /products/acrylic-storage-box
--          （避免 lock-box → lockable-box → acrylic-storage-box 两跳）
--      预期影响行数：1
DELETE FROM products WHERE slug = 'lockable-box';

-- 4.3 确认（预期：1 行，无 lockable-box）
SELECT slug, name, category FROM products
WHERE slug IN ('acrylic-and-wood-trophy', 'acrylic-storage-box', 'lockable-box');

SELECT count(*) AS lockable_box残留 FROM products WHERE slug = 'lockable-box';

-- 4.4 确认没有第二个同名产品（预期：0）
SELECT name, count(*) AS 同名数量 FROM products
GROUP BY name HAVING count(*) > 1;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 5：总验证
-- ═══════════════════════════════════════════════════════════════════════════

-- 5.1 全库扫描：还有没有指向不存在页面的内部链接（应只剩 0 条已知已修）
SELECT p.slug AS 文章, m[1] AS 链接
FROM blog_posts p, regexp_matches(p.content, '\]\((/en/products/[^)]*)\)', 'g') AS m
WHERE NOT EXISTS (SELECT 1 FROM products pr WHERE pr.slug = split_part(m[1], '/', 4));

-- 5.2 相对链接（缺前导斜杠）残留检查（应为 0）
SELECT slug, count(*) FROM blog_posts, regexp_matches(content, '\]\((?!/)([^)]*)\)', 'g')
GROUP BY slug;

-- 5.3 博客 slug 与标题是否还有明显不符（人工过一眼）
SELECT slug, left(title, 60) AS title FROM blog_posts ORDER BY slug;

-- 5.4 数据完整性对比（源表 vs 备份，行数应相等；内容差异应全部是本次改动）
SELECT
  (SELECT count(*) FROM blog_posts) AS blog_现在,
  (SELECT count(*) FROM seo_backup_blog_posts_20261128) AS blog_备份,
  (SELECT count(*) FROM products)  AS products_现在,
  (SELECT count(*) FROM seo_backup_products_20261128) AS products_备份;


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
--
-- 全部改动都是「内容字符串替换 + slug 改名 + 删 1 行」，
-- 用备份表整表还原即可（会一并覆盖备份之后的其他改动，执行前请确认备份窗口内没有别人改过数据）。
--
-- 全量还原：
--   UPDATE blog_posts b SET content = o.content, slug = o.slug, title = o.title,
--                          updated_at = o.updated_at
--     FROM seo_backup_blog_posts_20261128 o WHERE b.id = o.id;
--
--   UPDATE products p SET slug = o.slug, name = o.name, category = o.category,
--                        description = o.description, long_description = o.long_description,
--                        specs = o.specs, applications = o.applications, images = o.images,
--                        featured = o.featured, updated_at = o.updated_at
--     FROM seo_backup_products_20261128 o WHERE p.id = o.id;
--
--   -- 恢复被删掉的 lockable-box 行：
--   INSERT INTO products (id, slug, name, category, description, long_description,
--                          specs, applications, images, featured, created_at, updated_at)
--   SELECT id, slug, name, category, description, long_description, specs, applications,
--          images, featured, created_at, updated_at
--     FROM seo_backup_products_20261128 WHERE slug = 'lockable-box';
--
--   -- 备份表用完再删（确认无误前别删）：
--   -- DROP TABLE seo_backup_blog_posts_20261128;
--   -- DROP TABLE seo_backup_products_20261128;
--   -- DROP TABLE seo_backup_blog_posts_touched_20261128;
--   -- DROP TABLE seo_backup_products_touched_20261128;
-- ═══════════════════════════════════════════════════════════════════════════
