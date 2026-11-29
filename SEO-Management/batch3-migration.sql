-- ═══════════════════════════════════════════════════════════════════════════
-- 第三批 SEO 修复 · 数据库迁移（案例页 / 博客页 / 站点设置）
-- 生成日期：2026-11-29
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 依据：
--   SEO-Management/batch3-title-optimization.md §4.1（博客 title）、§4.2（案例 title）
--   SEO-Management/batch3-meta-description.md  §3.5（博客 description / excerpt）
--   SEO-Management/batch3-project-content-audit.md §4（client 字段匿名化）
--   SEO-Management/batch3-title-optimization.md §3（品牌实体统一 → settings.companyName）
--
-- ⚠️ 执行顺序（重要）：
--   1) 先执行 SEO-Management/batch2-db-migration.sql（第二批：改 7 个博客 slug、1 个产品 slug、删除 lockable-box）
--   2) 再执行 SEO-Management/batch3-products.sql（第三批 A：104 个产品的 name / description / category）
--   3) 最后执行本文件（第三批 B：案例页 / 博客页 / settings）
--   顺序反了会报错：本文件按第二批改完之后的 slug 定位行。
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    建议**按阶段分段执行**，每段执行后看返回行数是否与注释一致，不一致立即停止。
--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照
CREATE TABLE IF NOT EXISTS case_studies_backup_b3 AS SELECT * FROM case_studies;
CREATE TABLE IF NOT EXISTS blog_posts_backup_b3   AS SELECT * FROM blog_posts;
CREATE TABLE IF NOT EXISTS settings_backup_b3      AS SELECT * FROM settings;

-- 0.2 确认备份行数与源表一致（两个数字必须相等）
SELECT 'case_studies' AS t, (SELECT count(*) FROM case_studies) AS 源表,
       (SELECT count(*) FROM case_studies_backup_b3) AS 备份
UNION ALL
SELECT 'blog_posts', (SELECT count(*) FROM blog_posts), (SELECT count(*) FROM blog_posts_backup_b3)
UNION ALL
SELECT 'settings', (SELECT count(*) FROM settings), (SELECT count(*) FROM settings_backup_b3);


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：案例页（6 个）
--
-- 1.1 title —— 按 SEO-RULES §2.4 统一成「{项目类型} Case Study」结构，
--     并**去掉客户名**（客户名属第三方名称，堆在 title 里对搜索无价值）
--     新 Page Title 长度均 ≤ 43 字符，加模板后缀 22 字符后最终 title ≤ 65。
--     预期影响行数：6
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE case_studies SET title = 'Museum Acrylic Vitrine Case Study',        updated_at = now() WHERE slug = 'museum-exhibition-acrylic-vitrines';
UPDATE case_studies SET title = 'Hotel Acrylic Feature Wall Case Study',    updated_at = now() WHERE slug = 'luxury-hotel-acrylic-feature-wall';
UPDATE case_studies SET title = 'Office Acrylic Partition Case Study',      updated_at = now() WHERE slug = 'corporate-office-acrylic-partitions';
UPDATE case_studies SET title = 'Retail Chain Display System Case Study',   updated_at = now() WHERE slug = 'retail-chain-display-system';
UPDATE case_studies SET title = 'Cosmetics Retail Display Case Study',      updated_at = now() WHERE slug = 'cosmetics-brand-retail-displays';
UPDATE case_studies SET title = 'Trade Show Display Stand Case Study',      updated_at = now() WHERE slug = 'exhibition-stand-acrylic-construction';

-- 1.2 client —— 统一改成**匿名化的客户类型描述**（用户已拍板：这是刻意匿名化，不是字段写坏）
--     · 原值 "Accessories" / "Cosmetics" / "Industries" 是产品分类词或行业词，被误填进了 client
--     · 原值 "Technology Company" 是泛化描述
--     · 原值 "National Heritage Museum" / "Grand Horizon Hotels Group" 是客户实名
--     统一口径后，侧栏与首屏都显示「Client type」，不再出现任何客户名。
--     预期影响行数：6
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE case_studies SET client = 'National museum',                updated_at = now() WHERE slug = 'museum-exhibition-acrylic-vitrines';
UPDATE case_studies SET client = 'Hotel group',                    updated_at = now() WHERE slug = 'luxury-hotel-acrylic-feature-wall';
UPDATE case_studies SET client = 'Corporate technology company',   updated_at = now() WHERE slug = 'corporate-office-acrylic-partitions';
UPDATE case_studies SET client = 'National retail chain',          updated_at = now() WHERE slug = 'retail-chain-display-system';
UPDATE case_studies SET client = 'Cosmetics brand',                updated_at = now() WHERE slug = 'cosmetics-brand-retail-displays';
UPDATE case_studies SET client = 'Industrial manufacturer',       updated_at = now() WHERE slug = 'exhibition-stand-acrylic-construction';

-- 1.3 industry —— exhibition-stand 的行业原本填的是 "Manufacturing"，
--     但它讲的是展会展台，归到 "Exhibition & Trade Show" 才与页面内容一致。
--     预期影响行数：1
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE case_studies SET industry = 'Exhibition & Trade Show', updated_at = now() WHERE slug = 'exhibition-stand-acrylic-construction';

-- 1.4 正文里的客户名 —— challenge / results 两处出现了 "TechStyle" 和 "GlobalTech"，
--     与 1.2 的匿名化口径不一致，改成对应的泛指主语。
--     预期影响行数：1 + 2
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE case_studies
SET challenge = replace(challenge, 'TechStyle needed', 'The chain needed'),
    updated_at = now()
WHERE slug = 'retail-chain-display-system'
  AND challenge LIKE 'TechStyle needed%';

UPDATE case_studies
SET challenge = replace(challenge, 'GlobalTech needed', 'The manufacturer needed'),
    results  = replace(results,  'GlobalTech reported', 'The manufacturer reported'),
    updated_at = now()
WHERE slug = 'exhibition-stand-acrylic-construction'
  AND (challenge LIKE 'GlobalTech needed%' OR results LIKE 'GlobalTech reported%');

-- 1.5 验证：还有没有客户名残留
SELECT slug, client, industry, title FROM case_studies ORDER BY slug;
SELECT count(*) AS 仍含实名客户名的行数
FROM case_studies
WHERE challenge ~* 'TechStyle|GlobalTech|Lumiere|Lumière|NexGen|National Heritage Museum|Grand Horizon'
   OR results  ~* 'TechStyle|GlobalTech|Lumiere|Lumière|NexGen|National Heritage Museum|Grand Horizon'
   OR client   ~* 'TechStyle|GlobalTech|Lumiere|Lumière|NexGen|National Heritage Museum|Grand Horizon';
-- 预期：0


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：博客页
--
-- 2.1 title —— 去掉问句式副标题、"The Complete Guide to" 这类低价值前缀、
--     以及 slug 里带 "meta-description" 的那篇的标题尾巴。
--     新 Page Title ≤ 43 字符 → 最终 title ≤ 65（用户已拍板允许 61-65）。
--     预期影响行数：13
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE blog_posts SET title = 'UV Printing vs. Laser Engraving on Acrylic',        updated_at = now() WHERE slug = 'uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project';
UPDATE blog_posts SET title = 'Cast vs. Extruded Acrylic: Differences',           updated_at = now() WHERE slug = 'cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose';
UPDATE blog_posts SET title = 'Acrylic Map Display: Design to Prototype',        updated_at = now() WHERE slug = 'developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype';
UPDATE blog_posts SET title = 'Choosing an Acrylic Display Manufacturer',         updated_at = now() WHERE slug = 'how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist';
UPDATE blog_posts SET title = 'Acrylic Polishing Process: Methods and Uses',      updated_at = now() WHERE slug = 'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications';
UPDATE blog_posts SET title = 'Acrylic Hot Bending: Temperature Control',         updated_at = now() WHERE slug = 'acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends';
UPDATE blog_posts SET title = 'Acrylic Signs: Types and Customization',           updated_at = now() WHERE slug = 'acrylic-signs-types-benefits-applications-and-customization-guide';
UPDATE blog_posts SET title = 'Anti-Static Acrylic Board for Electronics',        updated_at = now() WHERE slug = 'anti-static-acrylic-board-for-electronics-and-cleanroom-applications';

-- 以下 6 条在原表里同样超长（68-121 字符），一并压到同一预算内
UPDATE blog_posts SET title = 'Acrylic vs PVC Sheet: Key Differences',            updated_at = now() WHERE slug = 'choosing-the-right-acrylic-thickness';
UPDATE blog_posts SET title = 'Acrylic vs Glass for Custom Displays',             updated_at = now() WHERE slug = 'maximizing-roi-custom-acrylic-displays';
UPDATE blog_posts SET title = 'Acrylic vs PETG: How to Choose',                   updated_at = now() WHERE slug = 'why-acrylic-is-the-future-of-retail-displays';
UPDATE blog_posts SET title = 'UV-Resistant vs Standard Acrylic',                 updated_at = now() WHERE slug = 'cast-vs-extruded-acrylic';
UPDATE blog_posts SET title = 'Acrylic vs Polycarbonate for Displays',            updated_at = now() WHERE slug = 'he-complete-guide-to-custom-acrylic-products';
UPDATE blog_posts SET title = 'Acrylic Cutting Methods Compared',                 updated_at = now() WHERE slug = 'a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description';
UPDATE blog_posts SET title = 'Choosing Acrylic Thickness for Your Project',      updated_at = now() WHERE slug = 'how-to-choose-acrylic-thickness-for-your-project';

-- 2.2 excerpt —— 博客页的 meta description 直接取自 excerpt 字段。
--     全部改写到 110-160 字符；其中 polishing 那篇的 excerpt **原本是空字符串**，
--     空 excerpt 会让该页完全没有 meta description。
--     预期影响行数：7
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE blog_posts SET excerpt = 'UV printing or laser engraving on acrylic? Compare appearance, durability, cost and setup time to choose the right process for your project.', updated_at = now() WHERE slug = 'uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project';
UPDATE blog_posts SET excerpt = 'Compare cast and extruded acrylic on clarity, strength, machinability and cost, then pick the right sheet for your custom acrylic project.', updated_at = now() WHERE slug = 'cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose';
UPDATE blog_posts SET excerpt = 'A sourcing checklist for buying acrylic displays from China — compare quotes, spot low-grade acrylic, and verify quality before you commit an order.', updated_at = now() WHERE slug = 'how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist';
UPDATE blog_posts SET excerpt = 'Acrylic hot bending temperature control: recommended heat ranges, common defects like bubbles and cracks, and how to get clean, repeatable bends.', updated_at = now() WHERE slug = 'acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends';
UPDATE blog_posts SET excerpt = 'What anti-static acrylic board is, its key properties, and how to select the right grade for electronics assembly, cleanrooms and static-sensitive parts.', updated_at = now() WHERE slug = 'anti-static-acrylic-board-for-electronics-and-cleanroom-applications';
UPDATE blog_posts SET excerpt = 'How acrylic display boxes are made: material selection, 45-degree miter joints, bonding methods, finishing, and the QC checks that prevent cracks.', updated_at = now() WHERE slug = 'everything-you-need-to-know-about-acrylic-display-boxes';
UPDATE blog_posts SET excerpt = 'Acrylic polishing explained — flame, diamond and machine polishing methods, the finish each one produces, and where each method is worth the cost.', updated_at = now() WHERE slug = 'the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications';

-- 2.3 验证：excerpt 全部落在 110-160 区间，且没有空值
SELECT slug, length(title) AS title_len, length(excerpt) AS excerpt_len, title
FROM blog_posts ORDER BY excerpt_len;
SELECT count(*) AS excerpt不合格行数 FROM blog_posts
WHERE excerpt IS NULL OR length(excerpt) < 110 OR length(excerpt) > 160;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：站点设置 —— 品牌实体统一
--
-- ⚠️ settings 是 key/value 表（列：key / value / created_at / updated_at），
--    不是"一行一字段"的宽表，所以这里按 key 定位。
--
-- settings 里 companyName 的值是 "Max Custom Acrylic"（少了结尾的 s），
-- 而 Organization schema、页脚版权与 testimonials 都已经是 "Max Custom Acrylics"，
-- 两套品牌名会把搜索端的实体信号劈成两半（batch3-title-optimization.md §3）。
-- 预期影响行数：1
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE settings SET value = 'Max Custom Acrylics', updated_at = now()
WHERE key = 'companyName' AND value IS DISTINCT FROM 'Max Custom Acrylics';

SELECT key, value FROM settings WHERE key = 'companyName';

-- 3.2 heroBadge —— 线上渲染出来的值是 "Trusted by 200+ Businesses Worldwid"，
--     单词被截断了（data-store.ts 里的默认值是完整的 "…Worldwide"）。
--     预期影响行数：1
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE settings SET value = 'Trusted by 200+ Businesses Worldwide', updated_at = now()
WHERE key = 'heroBadge' AND value IS DISTINCT FROM 'Trusted by 200+ Businesses Worldwide';

SELECT key, value FROM settings WHERE key = 'heroBadge';

-- 3.3 guides_data —— 4 个指南页的 description 全部过短（97-104 字符）。
--     guides 以 JSON 数组存在 settings.guides_data 这一行里（getGuides() 先读它，
--     只有读不到时才回落到 src/data/guides.ts），所以这里只替换数组里每个
--     guide 对象的 desc 字段，其余字段（title / sections / image）原样保留。
--     预期影响行数：1（数组内 4 个元素的 desc 被替换）
-- ═══════════════════════════════════════════════════════════════════════════

UPDATE settings s
SET value = (
  SELECT jsonb_agg(
    CASE g ->> 'slug'
      WHEN 'buying-guides'      THEN jsonb_set(g, '{desc}', to_jsonb('What to check when sourcing custom acrylic products — material grade, thickness, tooling, tolerances and how to compare supplier quotes.'::text))
      WHEN 'design-ideas'       THEN jsonb_set(g, '{desc}', to_jsonb('Design ideas and practical concepts for custom acrylic products, from retail displays and packaging to signage and exhibition fixtures.'::text))
      WHEN 'manufacturing-tips' THEN jsonb_set(g, '{desc}', to_jsonb('Practical tips for fabrication and finishing acrylic — nesting, tooling, polishing, bonding and quality checks that reduce rejects.'::text))
      WHEN 'material-guides'    THEN jsonb_set(g, '{desc}', to_jsonb('Acrylic material guides — cast vs. extruded sheet, grades, thickness selection and how each behaves under load, heat and UV.'::text))
      ELSE g
    END
  )::text
  FROM jsonb_array_elements(s.value::jsonb) AS g
), updated_at = now()
WHERE s.key = 'guides_data'
  AND jsonb_typeof(s.value::jsonb) = 'array';

-- 3.4 验证：4 个指南页的 desc 长度
SELECT g ->> 'slug' AS slug, length(g ->> 'desc') AS desc_len, g ->> 'desc' AS desc
FROM settings s, jsonb_array_elements(s.value::jsonb) AS g
WHERE s.key = 'guides_data'
ORDER BY slug;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：总验证
-- ═══════════════════════════════════════════════════════════════════════════

-- 4.1 案例页 title 最终长度（模板后缀 22 字符，最终 ≤ 65）
SELECT slug, length(title) AS page_title_len, length(title) + 22 AS final_title_len, title
FROM case_studies ORDER BY final_title_len DESC;

-- 4.2 博客页 title 最终长度
SELECT slug, length(title) AS page_title_len, length(title) + 22 AS final_title_len, title
FROM blog_posts ORDER BY final_title_len DESC;

-- 4.3 有没有重复 title
SELECT title, count(*) FROM case_studies GROUP BY title HAVING count(*) > 1;
SELECT title, count(*) FROM blog_posts   GROUP BY title HAVING count(*) > 1;

-- 4.4 案例页 slug 与新 title 是否都还在
SELECT count(*) AS 案例页行数 FROM case_studies;   -- 预期 6
SELECT count(*) AS 博客页行数 FROM blog_posts;       -- 预期 17


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
--
-- 本脚本只做字段级 UPDATE（title / client / industry / challenge / results /
-- excerpt / company_name），用阶段 0 的备份表还原即可。
-- 注意：还原会一并覆盖备份之后的其他改动，执行前确认备份窗口内没有别人改过数据。
--
-- 案例页全量还原：
--   UPDATE case_studies c SET
--            title       = o.title,
--            client      = o.client,
--            industry    = o.industry,
--            challenge   = o.challenge,
--            solution    = o.solution,
--            results     = o.results,
--            updated_at  = o.updated_at
--     FROM case_studies_backup_b3 o
--    WHERE c.id = o.id;
--
-- 博客页全量还原：
--   UPDATE blog_posts b SET
--            title       = o.title,
--            excerpt     = o.excerpt,
--            updated_at  = o.updated_at
--     FROM blog_posts_backup_b3 o
--    WHERE b.id = o.id;
--
-- 设置还原：
--   UPDATE settings s SET
--            value      = o.value,
--            updated_at = o.updated_at
--     FROM settings_backup_b3 o
--    WHERE s.key = o.key;
--
--   -- 备份表用完再删（确认无误前别删）：
--   -- DROP TABLE case_studies_backup_b3;
--   -- DROP TABLE blog_posts_backup_b3;
--   -- DROP TABLE settings_backup_b3;
-- ═══════════════════════════════════════════════════════════════════════════
