-- ═══════════════════════════════════════════════════════════════════════════
-- 产品 slug 收尾（2 个脏 slug + 1 个重复行）
-- 生成日期：2026-12-02
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 依据：SEO-RULES §5.1（slug 不得含空格、&、大写、SEO 文字）、§5.4（sitemap 过滤非法 slug）
--
-- ───────────────────────────────────────────────────────────────────────────
-- 背景：代码侧早就准备好了，缺的只是数据库这一步
--
--   src/lib/legacy-redirects.mjs  301 规则（已上线）
--   src/lib/slug-renames.ts       slug 映射 + 数据层兜底（已上线）
--   src/app/sitemap.ts            先 canonicalSlug() 再 isUsableSlug()（已上线）
--
--   线上实测（2026-12-02）：
--     /en/products/1                        → 301 → /en/products/acrylic-shoe-box   → 200
--     /en/products/acrylic-%26-wood-trophy → 301 → /en/products/acrylic-and-wood-trophy → 200
--     sitemap.xml 里已经是上面这两个干净 URL
--
--   也就是说：**页面现在就是好的**，不跑这个脚本也不会坏。
--   跑它的理由是数据库这一层：
--     · 库里还拿着旧 slug，任何按 slug 定位的东西（后台编辑器的下拉、
--       未来任何一条直接查库的脚本）都还在用旧写法
--     · `products.slug` 是 UNIQUE 列，旧 slug 占着位置
--     · lockable-box 那行是 acrylic-storage-box 的重复行，它在分类页网格里
--       仍占一个卡片，点进去却是 301
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--
-- 📌 v2（2026-12-02）：v1 第一次跑失败了。
--    失败点：阶段 4 误查 case_studies.related_products —— 那张表没有这一列
--    （案例页的关联产品在 case_documents.content 这个 JSONB 里），
--    报 ERROR 42703 column "related_products" does not exist。
--    PostgreSQL 把整段多语句查询当**一个隐式事务**，所以那一报错把
--    阶段 0–3 的改动全部回滚了 —— 跑完 v1 数据库跟没跑过一样。
--    已核对：跑完 v1 后 products 仍是 116 行，`1` 与 `acrylic-&-wood-trophy`
--    都还在原样，备份表也没留下。
--    v2 修好了阶段 4，并把验证项 6.4 / 6.4b 的预期值改成真实的
--    （6.4 应返回 0 行；6.4b 应返回 2 行 —— 那两个逗号 slug 归
--    batch4-comma-slugs.sql 管）。
--
--    本脚本尚未在任何环境成功执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照（删掉即丢备份）
CREATE TABLE IF NOT EXISTS products_backup_slugs AS
  SELECT * FROM products;

-- 0.2 只备份本次会被改动的三行
CREATE TABLE IF NOT EXISTS products_backup_slugs_touched AS
  SELECT * FROM products
  WHERE slug IN ('1', 'acrylic-&-wood-trophy', 'lockable-box');

SELECT count(*) AS backed_up_rows FROM products_backup_slugs_touched;  -- 预期：3


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：改之前先看一眼这三行长什么样
-- ═══════════════════════════════════════════════════════════════════════════

SELECT id, slug, name, category, description
FROM products
WHERE slug IN ('1', 'acrylic-&-wood-trophy', 'lockable-box')
ORDER BY slug;

-- 改名前先确认目标 slug 不存在（slug 有 UNIQUE 约束，撞了会直接报错）
SELECT count(*) AS 目标slug已存在_必须为0
FROM products
WHERE slug IN ('acrylic-shoe-box', 'acrylic-and-wood-trophy');


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：改 slug（2 条）
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 纯数字 slug '1'（Acrylic Shoe Box）
--     · 纯数字不是合法 slug，sitemap 的 isUsableSlug() 会把它过滤掉
--     · 这条改完，/en/products/1 依旧 301 到 /en/products/acrylic-shoe-box
--       （301 规则不新增、不修改）
--     预期影响行数：1
UPDATE products SET slug = 'acrylic-shoe-box', updated_at = now()
WHERE slug = '1';

-- 2.2 裸 & slug（Acrylic & Wood Trophy）
--     · '&' 在 path segment 里语法合法，但 URL 里几乎没人会写它 ——
--       邮件、RSS、聊天工具、CSV 导出会把它吃掉或截断
--     · 它不是合法 slug 字符（SEO-RULES §5.1）
--     预期影响行数：1
UPDATE products SET slug = 'acrylic-and-wood-trophy', updated_at = now()
WHERE slug = 'acrylic-&-wood-trophy';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：补这两行的 description
--
-- 这两行的 description 之前没被改到：2026-12-02 那次批量修正（解析
-- batch3-products.sql）按 slug 定位，这两行的 slug 在库里还是旧写法，
-- 所以被跳过了。现在 slug 对上了，补上。
--
-- 顺带修一个长度问题：
--   · 'acrylic-shoe-box' 现在的 description 只有 79 字符，
--     SEO-RULES §5.2 要求 meta description 110–160 字符
--   · 'acrylic-and-wood-trophy' 现在是 222 字符，超出上限
-- 下面两条都是 110–160 字符，且不含未经核实的交期数字
-- （交期由页面上的 FAQ 统一说明：Samples 3–5 days · Production 10–18 business days）
-- ═══════════════════════════════════════════════════════════════════════════

-- 3.1 预期影响行数：1
UPDATE products
SET description = 'Acrylic Shoe Box. Cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ from 1 piece. Send us a drawing for a quote.',
    updated_at = now()
WHERE slug = 'acrylic-shoe-box';

-- 3.2 预期影响行数：1
UPDATE products
SET description = 'Acrylic & Wood Trophy. Made from cast acrylic and wood, 3-20 mm thick, clear, frosted or stained finish. Custom size, shape and color.',
    updated_at = now()
WHERE slug = 'acrylic-and-wood-trophy';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：连带引用（案例页文档里的 related_products）
--
-- ⚠️ 案例页的关联产品**不在 case_studies 表里**。那张表只有
--    id / slug / title / client / industry / challenge / solution /
--    results / image / featured / 时间戳，没有 related_products 列。
--    关联产品存在 case_documents.content 这个 JSONB 里，键名 related_products，
--    值是 slug 字符串数组。
--    （本脚本 v1 误写成查 case_studies.related_products，报
--     ERROR 42703 column "related_products" does not exist，
--     PostgreSQL 把整段多语句查询当一个隐式事务回滚了 —— 什么都没改。
--     库仍需重跑本 v2。）
--
-- 已核对线上：7 个案例，5 个带 related_products，共 28 个关联产品，
-- 没有一个指向本次改动的 3 个旧 slug。所以下面这条 UPDATE 预期影响 0 行，
-- 写出来是为了防以后新增的案例引用了旧 slug。
-- ═══════════════════════════════════════════════════════════════════════════

-- 4.1 先看有没有案例文档引用了这两个旧 slug
SELECT slug, content->'related_products' AS related_products
FROM case_documents
WHERE content ? 'related_products'
  AND (
    content->'related_products' ? '1'
    OR content->'related_products' ? 'acrylic-&-wood-trophy'
  );

-- 4.2 有的话一并替换（数组元素整体替换）
UPDATE case_documents
SET content = jsonb_set(
      content,
      '{related_products}',
      (
        SELECT jsonb_agg(
                 CASE elem
                   -- elem 是 jsonb_array_elements_text 的输出，是**不带引号**的纯文本，
                   -- 所以比较时不能带引号；输出的 jsonb 字符串才需要引号。
                   WHEN '1'                     THEN '"acrylic-shoe-box"'
                   WHEN 'acrylic-&-wood-trophy' THEN '"acrylic-and-wood-trophy"'
                   ELSE elem
                 END
               )
        FROM jsonb_array_elements_text(content->'related_products') AS elem
      ),
      updated_at = now()
    )
WHERE content ? 'related_products'
  AND (
    content->'related_products' ? '1'
    OR content->'related_products' ? 'acrylic-&-wood-trophy'
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 5：删除 lockable-box（重复行）
--
-- 事实依据：
--   · name 与 acrylic-storage-box 完全相同（都是 "Acrylic Storage Box"），
--     category 也相同
--   · 它的正文是通用模板文案（ISO 认证 / FOB-CIF / 30 国配送），
--     与「带锁收纳盒」这个 slug 的语义不符
--   · 保留的那条 acrylic-storage-box 写的是产品专属内容
--     （cast PMMA、2–10mm、可选开盖/翻盖/隔层/堆叠），且有 3 张图
--   · 它的链接 /en/products/lockable-box 已经 301 到 /en/products/acrylic-storage-box，
--     删掉这行不影响那条 301
--
-- 不删也不致命（点进去会 301），但它在分类页网格里占一个卡片、
-- 在 sitemap 之外多一个产品页，是 SEO-RULES §6.3 说的那种重复页。
-- 预期影响行数：1
-- ═══════════════════════════════════════════════════════════════════════════

DELETE FROM products WHERE slug = 'lockable-box';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 6：验证
-- ═══════════════════════════════════════════════════════════════════════════

-- 6.1 期望：新 slug 各 1 行、旧 slug 各 0 行
SELECT
  count(*) FILTER (WHERE slug = 'acrylic-shoe-box')           AS 新_鞋盒_应为1,
  count(*) FILTER (WHERE slug = 'acrylic-and-wood-trophy')   AS 新_奖杯_应为1,
  count(*) FILTER (WHERE slug IN ('1', 'acrylic-&-wood-trophy')) AS 旧slug残留_应为0,
  count(*) FILTER (WHERE slug = 'lockable-box')               AS lockable_box残留_应为0
FROM products;

-- 6.2 slug 唯一性（必须返回 0 行）
SELECT slug, count(*) FROM products GROUP BY slug HAVING count(*) > 1;

-- 6.3 整表行数守恒（源表 = 备份 - 1，因为删了 lockable-box）
SELECT 'products' AS t,
       (SELECT count(*) FROM products)                   AS 源表,
       (SELECT count(*) FROM products_backup_slugs)      AS 备份,
       (SELECT count(*) FROM products_backup_slugs) - 1  AS 预期源表;

-- 6.4 全表再扫一遍非法 slug
--     这条是 sitemap 的 isUsableSlug() 的数据库版本。
--     **跑完本脚本后，它应该返回 0 行**（本脚本负责的四种都清了）。
--     逗号那两个不在本脚本范围内 —— 见 6.4b。
SELECT slug FROM products
WHERE slug ~ '^\d+$'
   OR slug LIKE '%&%'
   OR slug LIKE '%meta-description%'
   OR slug LIKE 'he-%';

-- 6.4b 还剩下的非法 slug（**预期返回 2 行**）
--     这两个带逗号的 slug 由 SEO-Management/batch4-comma-slugs.sql 处理。
--     跑完那个脚本后，这一条才应该返回 0 行。
--     注意：这两个 URL 现在是能正常访问的（逗号在 path segment 里合法），
--     只是不合 §5.1 的 slug 字符规范，且在邮件 / RSS / CSV 里容易被截断。
SELECT slug FROM products WHERE slug LIKE '%,%';

-- 6.5 这两行现在的样子
SELECT id, slug, name, category, description,
       length(description) AS desc_字符数
FROM products
WHERE slug IN ('acrylic-shoe-box', 'acrylic-and-wood-trophy');

-- 6.6 改名后没有留下同名的第二条（必须返回 0 行）
SELECT name, count(*) AS 同名数量
FROM products
GROUP BY name
HAVING count(*) > 1;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 7：回滚语句（万一跑错了）
--
-- 改名可逆，删除要靠备份表：
--
--   UPDATE products SET slug = '1', updated_at = now()
--    WHERE slug = 'acrylic-shoe-box';
--   UPDATE products SET slug = 'acrylic-&-wood-trophy', updated_at = now()
--    WHERE slug = 'acrylic-and-wood-trophy';
--   INSERT INTO products
--     SELECT * FROM products_backup_slugs_touched WHERE slug = 'lockable-box';
--
--   -- description 一并还原
--   UPDATE products SET description = (SELECT b.description FROM products_backup_slugs_touched b
--     WHERE b.slug = 'acrylic-&-wood-trophy')
--    WHERE slug = 'acrylic-and-wood-trophy';
--   UPDATE products SET description = (SELECT b.description FROM products_backup_slugs_touched b
--     WHERE b.slug = '1')
--    WHERE slug = 'acrylic-shoe-box';
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 8：跑完之后要做的三件事
--
-- 1. **不用改代码、不用重新部署。** 301 规则、slug 映射、sitemap 逻辑
--    早就上线并验证过了。这个脚本只动数据库。
--
-- 2. 线上抽查（跑完立刻就能看）：
--      curl -I https://www.maxcustomacrylics.com/en/products/1
--         → 301，Location: .../en/products/acrylic-shoe-box
--      curl -I https://www.maxcustomacrylics.com/en/products/acrylic-%26-wood-trophy
--         → 301，Location: .../en/products/acrylic-and-wood-trophy
--      curl -s https://www.maxcustomacrylics.com/en/products/acrylic-shoe-box | grep -o '<title>[^<]*</title>'
--         → <title>Acrylic Shoe Box | Max Custom Acrylics</title>
--      curl -s https://www.maxcustomacrylics.com/sitemap.xml | grep -c 'products/acrylic-shoe-box'
--         → 1
--    （这四条在跑脚本之前就已经是这个结果 —— 页面侧早就好了。）
--
-- 3. Search Console → Sitemaps → 重新提交 sitemap.xml，
--    让 Google 尽快把旧 URL 从索引里退出来。
-- ═══════════════════════════════════════════════════════════════════════════
