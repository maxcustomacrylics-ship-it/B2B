-- ═══════════════════════════════════════════════════════════════════════════
-- slug 改名回滚（从本地快照重建，不依赖库里的备份表）
-- 生成日期：2026-12-03
--
-- 为什么不用 products_backup_slugs / products_backup_b4 这两张表：
-- 那两张表用 anon key 查出来是 0 行（表存在，PostgREST 返回 200 + 空数组），
-- 原因待确认（可能是 RLS 静默过滤，也可能是本来就没填上）。
-- 这份回滚是从跑 SQL **之前**抓的完整 116 行产品快照生成的，
-- 内容与备份表本该存的东西一致，但不依赖那两张表。
--
-- 快照来源：.tmp/products-postsql.json（2026-12-02 抓取，跑 SQL 前的线上状态）
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：把两个 slug 改回去
-- ═══════════════════════════════════════════════════════════════════════════

-- 1.1 预期影响行数：1
UPDATE products
SET slug = '1', updated_at = now()
WHERE slug = 'acrylic-shoe-box';

-- 1.2 预期影响行数：1
UPDATE products
SET slug = 'acrylic-&-wood-trophy', updated_at = now()
WHERE slug = 'acrylic-and-wood-trophy';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：还原两条 description
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 原 79 字符
UPDATE products
SET description = 'Transparent acrylic shoe box for sneaker storage, display, and dust protection.', updated_at = now()
WHERE slug = '1';

-- 2.2 原 222 字符
UPDATE products
SET description = 'Acrylic and wood trophies combine transparent acrylic elements with a natural wooden backboard, creating a modern and elegant award for corporate recognition, employee achievements, academic ceremonies, and special events.', updated_at = now()
WHERE slug = 'acrylic-&-wood-trophy';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：把删掉的 lockable-box 那一行插回来
--
-- id 是原值（172）。products.id 是 BIGSERIAL，显式给 id 不会动序列；
-- 序列当前已经在 298 以上，所以后续自增插入不会撞号。
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO products
  (id, slug, name, category, description, long_description,
   specs, applications, images, featured, created_at, updated_at)
VALUES (
  172, 'lockable-box', 'Acrylic Storage Box', 'acrylic-boxes',
  'acrylic storage boxes for homes, offices, retail stores, and commercial displays. Durable, crystal-clear, and fully customizable for organized storage and stylish product presentation.', 'At Max Custom Acrylics, we design and manufacture high-quality custom acrylic storage box for B2B buyers, retailers, and brands worldwide. With 15+ years of acrylic fabrication expertise, our ISO-certified factory delivers precision engineering, consistent quality, and competitive factory-direct pricing across every order — from single prototypes to mass production runs of thousands of units.

Every custom acrylic storage box is fabricated from premium Cast & Extruded Acrylic, carefully selected for its outstanding optical clarity, impact resistance, UV stability, and long-term durability. We source exclusively from certified material suppliers to ensure batch-to-batch consistency. Our manufacturing process integrates CNC machining with tolerances of ±0.1mm, CO2 laser cutting for clean flame-polished edges, multi-stage edge polishing for optical-grade transparency, and rigorous quality inspection at every production stage.

Our custom acrylic storage box serves a diverse range of industries and applications. In retail environments, they function as premium product displays, countertop merchandisers, and window showcases that enhance brand perception. In hospitality, they serve as elegant tabletop accessories, room service trays, lobby signage, and amenity presentations. Corporate offices rely on them for reception branding, desktop organization, wayfinding, and award displays. Museums and galleries use them for artifact vitrines and protective cases. Laboratories and medical facilities trust them for equipment housings, protective barriers, and precision instrument panels where optical clarity and chemical resistance are essential.

We offer full OEM and ODM support for custom projects. Simply send us your design drawings, CAD files, or reference samples — our engineering team will review your design for manufacturability, recommend material and process optimizations, produce a pre-production sample for your approval, and then scale to full production while maintaining strict quality control. From initial inquiry to final delivery, you will have a dedicated project contact providing transparent updates throughout the entire process.

Customization options include size, shape, thickness, color, edge finish, surface texture, and logo printing via UV digital printing, laser engraving, or silk-screen. Packaging uses individual polybag wrapping with foam cushioning inside export-grade reinforced cartons. We ship worldwide via FOB or CIF terms with air freight, sea freight, and full cargo insurance to over 30 countries.

Contact us today with your project requirements. Our team will provide a detailed quotation within 24 hours — no minimum order required, and sample costs are credited toward your production order.',
  '[{"label":"Material","value":"Cast & Extruded Acrylic"},{"label":"Thickness","value":"1mm – 25mm"},{"label":"Customization","value":"Size, Color, Printing, Logo"},{"label":"MOQ","value":"Flexible"},{"label":"Lead Time","value":"10–18 business days"}]'::jsonb, '[]'::jsonb, '[{"alt":"Acrylic Storage Box — custom box","src":"https://xwchzipgujhughzngolj.supabase.co/storage/v1/object/public/images/uploads/1783910938358-1.jpg","type":"gallery","title":""}]'::jsonb,
  false, '2026-07-08T03:22:01.64504+00:00', '2026-12-02T07:04:12.722+00:00'
);


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：验证
-- ═══════════════════════════════════════════════════════════════════════════

SELECT
  count(*) FILTER (WHERE slug = '1')                    AS 旧_鞋盒_应为1,
  count(*) FILTER (WHERE slug = 'acrylic-&-wood-trophy') AS 旧_奖杯_应为1,
  count(*) FILTER (WHERE slug = 'lockable-box')          AS lockable_box_应为1,
  count(*) FILTER (WHERE slug = 'acrylic-shoe-box')      AS 新_鞋盒_应为0,
  count(*) FILTER (WHERE slug = 'acrylic-and-wood-trophy') AS 新_奖杯_应为0,
  (SELECT count(*) FROM products)                       AS 总行数_应为116
FROM products;

-- 逗号那两个不受影响（本脚本不改它们）
SELECT slug FROM products WHERE slug LIKE '%,%';
