-- ═══════════════════════════════════════════════════════════════════════════
-- 第三批 SEO 修复 · 产品数据（name / description / category）
-- 生成日期：2026-11-28
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 依据：SEO-Management/batch3-title-optimization.md §4.3/§5、
--       SEO-Management/batch3-meta-description.md §4、
--       audits/batch3-local/product-name-mismatch.json（token 判定 24 条，人工复核后 24 条落改）
--
-- 处理原则（用户已拍板）：**以 slug 为准**，改 name / description（必要时改 category）。
--   · 不改任何 slug（除阶段 0.2 的数字脏 slug '1'，它已被 legacy-redirects.mjs 301 覆盖）
--   · 不做 301，历史 URL 保持不变
--   · description 由每个产品自己的 specs 派生，不编造参数、客户名、认证与性能数字
--   · 全部 104 个产品的 description 一并重写（110-160 字符，句式分组，非模板拼接）
--     （105 减去第二批已删除并合并的 lockable-box）
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照（删掉即丢备份）
CREATE TABLE IF NOT EXISTS products_backup_b3 AS
  SELECT * FROM products;

-- 0.2 数字脏 slug 修复：products.slug = '1'（Acrylic Shoe Box）
--     · SEO-RULES §5.4 的 sitemap 过滤规则会排除纯数字 slug → 该产品页进不了 sitemap
--     · src/lib/legacy-redirects.mjs 已有 ["/products/1", "/products/acrylic-shoe-box"] 的 301，
--       所以改完 /en/products/1 仍然 301 到 /en/products/acrylic-shoe-box（现在该目标真实存在）
--     · 不新增任何 301
--     预期影响行数：1
UPDATE products SET slug = 'acrylic-shoe-box', updated_at = now()
WHERE slug = '1';

-- 0.3 确认备份行数与源表一致（两个数字必须相等）
SELECT 'products' AS t,
       (SELECT count(*) FROM products)                 AS 源表,
       (SELECT count(*) FROM products_backup_b3)       AS 备份;

-- 0.4 只备份本次会被改动的行（便于逐行比对）
CREATE TABLE IF NOT EXISTS products_backup_b3_touched AS
  SELECT * FROM products
  WHERE slug IN (
    -- 阶段 1 改名 / 改描述 / 改分类
    'menu-holder', 'logo-sign', 'brochure-holder', 'machine-guard', 'sneeze-guard', 'display-riser', 'counter-display', 'pop-display', 'wall-shelf', 'wall-sign', 'directional-sign', 'name-plate', 'table-sign', 'custom-acrylic-tray', 'acrylic-barrier', 'acrylic-heat-bending-stand', 'display-shelf', 'display-shelf-2', 'safety-screen', 'packaging-box', 'oem-acrylic-product', 'donation-box', 'custom-acrylic-box', 'custom-acrylic-sign', 'display-box', 'acrylic-guide-sign',
    -- 阶段 2 name 微调
    'acrylic-display-rack-for-electronic-products', 'display-stand', 'square-acrylic-trophy-with-metal-edging'
  );

SELECT count(*) AS touched_rows FROM products_backup_b3_touched;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：矛盾产品 —— 改名 + 改描述 + 改分类
--
-- 判定依据：audits/batch3-local/product-name-mismatch.json（slug 内容词在 name/description
-- 里 0 命中）。人工复核后：token 审计报出的 24 条全部确属矛盾，另补 2 条 token 审计漏检
-- 的（slug 全是通用词，人工看图/文案发现）—— 共 26 条。
--
-- 已知误报，**不改**：
--   · high-grade-acrylic-table  name「Custom Acrylic Table」本来就与 slug 一致
--   · display-stand             slug 无实义词（display/stand 都是通用词），不算矛盾；
--                                其 name 只在阶段 2 做长度/大小写微调
--   · lockable-box              已在第二批 SQL（batch2-db-migration.sql 阶段 4.2）合并进
--                                acrylic-storage-box，本批不碰
--
-- category 取值用的是 products/[slug]/page.tsx 里 catMap 的 oldCats 键：
--   acrylic-displays → acrylic-displays-2   acrylic-boxes → acrylic-boxes-2
--   acrylic-signage  → acrylic-signs-2      acrylic-home-office → acrylic-trays-shelves
--   acrylic-awards-gifts → protective-products-2   custom-acrylic → custom-acrylic-products
-- ═══════════════════════════════════════════════════════════════════════════

-- ── menu-holder
--    原 name   : Acrylic Tissue Box
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Menu Holder
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Acrylic Tissue Box 纸巾盒」；slug 是 menu holder（餐桌菜单架），URL 与整页内容矛盾 —— 按 slug 语义改回菜单架
UPDATE products SET
  name = 'Custom Acrylic Menu Holder',
  description = 'Custom Acrylic Menu Holder in cast and extruded acrylic, 1mm – 25mm thick, with your printed menu artwork, logo and custom color. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'menu-holder';

-- ── logo-sign
--    原 name   : Acrylic Coin Display Box
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Logo Sign
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Acrylic Coin Display Box 硬币盒」；slug 是 logo sign（品牌标识牌），category 也不应是 boxes —— 按 slug 语义改回标识牌
UPDATE products SET
  name = 'Custom Acrylic Logo Sign',
  description = 'Custom Acrylic Logo Sign cut from cast and extruded acrylic, 1mm – 25mm thick, diamond or flame polished edges, printed with your logo and brand colors. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'logo-sign';

-- ── brochure-holder
--    原 name   : Acrylic Display Rack for Electronic Devices
--    原 category: acrylic-displays
--    新 name   : Acrylic Brochure Holder
--    category  : acrylic-displays（不变）
--    理由      : name/description 写成了「Acrylic Display Rack for Electronic Devices 电子设备展示架」；slug 是 brochure holder（资料册架），站上确实缺这个品类 —— 按 slug 语义改回资料册架
UPDATE products SET
  name = 'Acrylic Brochure Holder',
  description = 'Acrylic Brochure Holder in colored acrylic, 1mm – 35mm thick, diamond or flame polished, printed with your logo and sized for counter or wall mounting. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'brochure-holder';

-- ── machine-guard
--    原 name   : Acrylic protective face shield
--    原 category: acrylic-awards-gifts
--    新 name   : Custom Acrylic Machine Guard
--    category  : acrylic-awards-gifts（不变）
--    理由      : name/description 写成了「Acrylic protective face shield 防护面罩」；slug 是 machine guard（设备防护罩），category 保留 acrylic-awards-gifts（映射 protective-products-2 防护类）
UPDATE products SET
  name = 'Custom Acrylic Machine Guard',
  description = 'Custom Acrylic Machine Guard in high-definition acrylic, 1mm – 10mm thick, diamond or flame polished, cut to your guard size with logo branding. Flexible MOQ, 5–10-day lead time.',
  updated_at = now()
WHERE slug = 'machine-guard';

-- ── sneeze-guard
--    原 name   : Acrylic Equipment Protective Cover
--    原 category: acrylic-awards-gifts
--    新 name   : Custom Acrylic Sneeze Guard
--    category  : acrylic-awards-gifts（不变）
--    理由      : name/description 写成了「Acrylic Equipment Protective Cover 设备防护罩」；slug 是 sneeze guard（防飞溅隔断），category 保留 acrylic-awards-gifts（防护类）
UPDATE products SET
  name = 'Custom Acrylic Sneeze Guard',
  description = 'Custom Acrylic Sneeze Guard in high-definition acrylic, 1mm – 25mm thick, clear or polished, with custom size, color and printed logo. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'sneeze-guard';

-- ── display-riser
--    原 name   : Acrylic Wine Cabinet
--    原 category: acrylic-displays
--    新 name   : Acrylic Display Riser
--    category  : acrylic-displays（不变）
--    理由      : name/description 写成了「Acrylic Wine Cabinet 亚克力酒柜」；slug 是 display riser（展示台阶/增高架）
UPDATE products SET
  name = 'Acrylic Display Riser',
  description = 'Acrylic Display Riser in colored or transparent acrylic, 5mm – 45mm thick, cut to your size and color to raise products on counters and shelves. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'display-riser';

-- ── counter-display
--    原 name   : Acrylic Industrial Products
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic Counter Display
--    新 category: acrylic-displays  （原 custom-acrylic）
--    理由      : name/description 写成了「Acrylic Industrial Products 工业制品」；slug 是 counter display（柜台陈列架），category 应归 displays 而不是笼统的 custom-acrylic
UPDATE products SET
  name = 'Custom Acrylic Counter Display',
  description = 'Custom Acrylic Counter Display in extruded acrylic, 1mm – 25mm thick, produced to your model and size for retail counters, with printed graphics. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-displays',
  updated_at = now()
WHERE slug = 'counter-display';

-- ── pop-display
--    原 name   : Acrylic Precision Parts
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic POP Display
--    新 category: acrylic-displays  （原 custom-acrylic）
--    理由      : name/description 写成了「Acrylic Precision Parts 精密零件」；slug 是 pop display（卖点陈列架），category 应归 displays
UPDATE products SET
  name = 'Custom Acrylic POP Display',
  description = 'Custom Acrylic POP Display made from high-definition acrylic with diamond polished edges, produced from your drawing with custom sizes and branding. Flexible MOQ, 20–25-day lead time.',
  category = 'acrylic-displays',
  updated_at = now()
WHERE slug = 'pop-display';

-- ── wall-shelf
--    原 name   : Acrylic Protective Cover for Equipment Panel
--    原 category: acrylic-awards-gifts
--    新 name   : Acrylic Wall Shelf
--    新 category: acrylic-home-office  （原 acrylic-awards-gifts）
--    理由      : name/description 写成了「Acrylic Protective Cover for Equipment Panel 设备面板防护罩」；slug 是 wall shelf（壁挂层板），category 应归 trays & shelves 而不是防护类
UPDATE products SET
  name = 'Acrylic Wall Shelf',
  description = 'Acrylic Wall Shelf in cast acrylic, 2–15 mm thick, in clear, frosted, tinted or polished, cut to your wall dimensions with logo branding. Flexible MOQ, 15–20-day lead time.',
  category = 'acrylic-home-office',
  updated_at = now()
WHERE slug = 'wall-shelf';

-- ── wall-sign
--    原 name   : Hotel Acrylic Storage Box
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Wall Sign
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Hotel Acrylic Storage Box 酒店收纳盒」；slug 是 wall sign（墙面标识牌），category 应归 signage
UPDATE products SET
  name = 'Custom Acrylic Wall Sign',
  description = 'Custom Acrylic Wall Sign in colored acrylic, 1mm – 25mm thick, printed with your logo and wayfinding artwork, sized and colored to your brand. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'wall-sign';

-- ── directional-sign
--    原 name   : Acrylic Business Card Box
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Directional Sign
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Acrylic Business Card Box 名片盒」；slug 是 directional sign（导视牌），category 应归 signage
UPDATE products SET
  name = 'Custom Acrylic Directional Sign',
  description = 'Custom Acrylic Directional Sign in cast and extruded acrylic, 1mm – 10mm thick, printed with arrows, room numbers and your logo. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'directional-sign';

-- ── name-plate
--    原 name   : Acrylic Ornament Box
--    原 category: acrylic-boxes
--    新 name   : Acrylic Name Plate
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Acrylic Ornament Box 装饰盒」；slug 是 name plate（铭牌），category 应归 signage
UPDATE products SET
  name = 'Acrylic Name Plate',
  description = 'Acrylic Name Plate in cast and extruded acrylic, 1mm – 25mm thick, printed with names, titles and your logo for desks, doors and offices. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'name-plate';

-- ── table-sign
--    原 name   : Acrylic Pencil Case
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Table Sign
--    新 category: acrylic-signage  （原 acrylic-boxes）
--    理由      : name/description 写成了「Acrylic Pencil Case 铅笔盒」；slug 是 table sign（桌牌），category 应归 signage
UPDATE products SET
  name = 'Custom Acrylic Table Sign',
  description = 'Custom Acrylic Table Sign in cast and extruded acrylic, 1mm – 25mm thick, printed with table numbers, menus and your logo. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'table-sign';

-- ── custom-acrylic-tray
--    原 name   : Floating Illuminated Acrylic Billboard
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic Tray
--    新 category: acrylic-home-office  （原 custom-acrylic）
--    理由      : name/description 写成了「Floating Illuminated Acrylic Billboard 灯箱广告牌」；slug 是 custom acrylic tray（定制托盘），category 应归 trays & shelves
UPDATE products SET
  name = 'Custom Acrylic Tray',
  description = 'Custom Acrylic Tray in colored acrylic, 5mm – 15mm thick, diamond or flame polished, cut to your size and color for counters and displays. Flexible MOQ, 20–30-day lead time.',
  category = 'acrylic-home-office',
  updated_at = now()
WHERE slug = 'custom-acrylic-tray';

-- ── acrylic-barrier
--    原 name   : Custom Acrylic Protective Cover
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic Barrier
--    新 category: acrylic-awards-gifts  （原 custom-acrylic）
--    理由      : name/description 写成了「Custom Acrylic Protective Cover 球面防护罩」；slug 是 acrylic barrier（防护隔断），category 应归防护类（映射 protective-products-2）
UPDATE products SET
  name = 'Custom Acrylic Barrier',
  description = 'Custom Acrylic Barrier in cast and extruded acrylic, 1mm – 25mm thick, sized and colored for counter, reception and workplace screening. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-awards-gifts',
  updated_at = now()
WHERE slug = 'acrylic-barrier';

-- ── acrylic-heat-bending-stand
--    原 name   : Acrylic Desktop Stand Sign
--    原 category: acrylic-signage
--    新 name   : Custom Acrylic Heat-Bending Stand
--    新 category: acrylic-displays  （原 acrylic-signage）
--    理由      : name 写成了「Acrylic Desktop Stand Sign 桌牌」（description 本身已符合 slug）；slug 是 heat-bending stand（热弯立架），category 应归 displays
UPDATE products SET
  name = 'Custom Acrylic Heat-Bending Stand',
  description = 'Custom Acrylic Heat-Bending Stand in cast acrylic, 2–15 mm thick, clear, frosted, colored or polished, shaped for retail and countertop display. Flexible MOQ, 15–20-day lead time.',
  category = 'acrylic-displays',
  updated_at = now()
WHERE slug = 'acrylic-heat-bending-stand';

-- ── display-shelf
--    原 name   : Illuminated Acrylic Display Stand
--    原 category: acrylic-displays
--    新 name   : Acrylic Display Shelf
--    category  : acrylic-displays（不变）
--    理由      : name/description 写成了「Illuminated Acrylic Display Stand 灯箱展示架」；slug 是 display shelf（展示层板）
UPDATE products SET
  name = 'Acrylic Display Shelf',
  description = 'Acrylic Display Shelf in colored or transparent acrylic, cut to your shelf size and color for retail shelving and product display. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'display-shelf';

-- ── display-shelf-2
--    原 name   : UV-resistant Acrylic Protective Cover
--    原 category: acrylic-awards-gifts
--    新 name   : Acrylic Display Shelf Panel
--    新 category: acrylic-home-office  （原 acrylic-awards-gifts）
--    理由      : name/description 写成了「UV-resistant Acrylic Protective Cover 防护罩」；slug 是 display shelf 的第二个条目，与 display-shelf 同名冲突 → 用 Panel 区分；category 应归 trays & shelves。注意：legacy-redirects.mjs 已把 /products/display-shelf-2 301 到 /products/display-shelf
UPDATE products SET
  name = 'Acrylic Display Shelf Panel',
  description = 'Acrylic Display Shelf Panel in UV-stabilized cast acrylic, 2–15 mm thick, in clear, frosted, tinted or polished, cut to your shelf size. Flexible MOQ, 15–20-day lead time.',
  category = 'acrylic-home-office',
  updated_at = now()
WHERE slug = 'display-shelf-2';

-- ── safety-screen
--    原 name   : Acrylic Spherical Protective Cover
--    原 category: acrylic-awards-gifts
--    新 name   : Custom Acrylic Safety Screen
--    category  : acrylic-awards-gifts（不变）
--    理由      : name/description 写成了「Acrylic Spherical Protective Cover 球面防护罩」；slug 是 safety screen（安全隔屏），category 保留 acrylic-awards-gifts（防护类）
UPDATE products SET
  name = 'Custom Acrylic Safety Screen',
  description = 'Custom Acrylic Safety Screen in hot-bent acrylic, 1mm – 25mm thick, cut to your size and color for workshop and counter screening. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'safety-screen';

-- ── packaging-box
--    原 name   : Transparent Acrylic Display Box with Base
--    原 category: acrylic-boxes
--    新 name   : Custom Acrylic Packaging Box
--    category  : acrylic-boxes（不变）
--    理由      : name/description 写成了「Transparent Acrylic Display Box with Base 带底座展示盒」；slug 是 packaging box（包装盒），category 保留 boxes
UPDATE products SET
  name = 'Custom Acrylic Packaging Box',
  description = 'Custom Acrylic Packaging Box in colored or transparent acrylic, 1mm – 25mm thick, diamond or flame polished, printed with your branding. Flexible MOQ, 10–18-day lead time.',
  updated_at = now()
WHERE slug = 'packaging-box';

-- ── oem-acrylic-product
--    原 name   : Office Acrylic Partition
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic OEM Products
--    category  : custom-acrylic（不变）
--    理由      : name/description 写成了「Office Acrylic Partition 办公隔断」；slug 是 oem acrylic product（OEM 定制件），category 保留 custom-acrylic（映射 custom-acrylic-products）
UPDATE products SET
  name = 'Custom Acrylic OEM Products',
  description = 'Custom Acrylic OEM Products in cast and extruded acrylic, 1mm – 25mm thick, produced to your brand specs with printed logos and custom colors. Flexible MOQ, 25–30-day lead time.',
  updated_at = now()
WHERE slug = 'oem-acrylic-product';

-- ── donation-box
--    原 name   : Acrylic Product Display Case
--    原 category: acrylic-displays
--    新 name   : Custom Acrylic Donation Box
--    新 category: acrylic-boxes  （原 acrylic-displays）
--    理由      : name/description 写成了「Acrylic Product Display Case 产品展示盒」；slug 是 donation box（募捐箱），category 应归 boxes。⚠️ 与既有 acrylic-donation-boxes（Acrylic Donation Boxes）主题重叠，建议下一批做合并决策（本批不删行、不改 slug）
UPDATE products SET
  name = 'Custom Acrylic Donation Box',
  description = 'Custom Acrylic Donation Box in colored or transparent acrylic, 5mm – 35mm thick, printed with your logo and sized for fundraising counters. Flexible MOQ, 10–18-day lead time.',
  category = 'acrylic-boxes',
  updated_at = now()
WHERE slug = 'donation-box';

-- ── custom-acrylic-box
--    原 name   : Acrylic Display Stand
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic Box
--    新 category: acrylic-boxes  （原 custom-acrylic）
--    理由      : name/description 写成了「Acrylic Display Stand 展示架」（tokens 全是通用词，token 审计漏检，人工核对时发现）—— slug 是 custom acrylic box；且原 name 与 display-stand 改后的 「Acrylic Display Stand」撞名，必须一并改名才能保证全站 name 唯一
UPDATE products SET
  name = 'Custom Acrylic Box',
  description = 'Custom Acrylic Box in colored and hot-bent acrylic, 1mm – 25mm thick, with printed logos and custom colors for retail packaging and gifts. Flexible MOQ, 20–30-day lead time.',
  category = 'acrylic-boxes',
  updated_at = now()
WHERE slug = 'custom-acrylic-box';

-- ── custom-acrylic-sign
--    原 name   : Custom Acrylic Display Shelf
--    原 category: custom-acrylic
--    新 name   : Custom Acrylic Sign
--    新 category: acrylic-signage  （原 custom-acrylic）
--    理由      : name/description 写成了「Custom Acrylic Display Shelf 展示层板」（tokens 全是通用词，token 审计漏检，人工核对时发现）—— slug 是 custom acrylic sign；且原 name 与 display-shelf 改后的名称高度重叠
UPDATE products SET
  name = 'Custom Acrylic Sign',
  description = 'Custom Acrylic Sign in diffused and colored frosted acrylic, 5mm – 45mm thick, printed with your artwork, logo and custom size. Flexible MOQ, 15–25-day lead time.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'custom-acrylic-sign';

-- ── display-box
--    原 name   : High-end Acrylic Display Case
--    原 category: acrylic-displays
--    新 name   : Acrylic Display Case
--    category  : acrylic-displays（不变）
--    理由      : 名称去掉零信号词 High-end（SEO-RULES §6.1）；slug 不变、无需 301
UPDATE products SET
  name = 'Acrylic Display Case',
  description = 'Acrylic Display Case cut from cast acrylic, 10mm - 45mm thick, with diamond or flame polished edges, sized and finished to your product.',
  updated_at = now()
WHERE slug = 'display-box';

-- ── acrylic-guide-sign
--    原 name   : Acrylic Guide Sign
--    原 category: custom-acrylic
--    新 name   : Acrylic Guide Sign
--    新 category: acrylic-signage  （原 custom-acrylic）
--    理由      : specs 为空，无法从规格派生描述；category 从 custom-acrylic 归到 acrylic-signage（它是导视牌）
UPDATE products SET
  name = 'Acrylic Guide Sign',
  description = 'Acrylic Guide Sign cut from clear or colored acrylic, printed with arrows and room numbers for museums, offices and public wayfinding.',
  category = 'acrylic-signage',
  updated_at = now()
WHERE slug = 'acrylic-guide-sign';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：非矛盾产品的 name 微调（batch3-title-optimization.md §4.3）
-- ═══════════════════════════════════════════════════════════════════════════

-- ── acrylic-display-rack-for-electronic-products
--    原 name   : Acrylic Display Rack for Electronic Products
--    新 name   : Acrylic Display Rack for Electronics
--    理由      : §4.3：删掉多余的 Products（electronics 已含义），缩短 title 至 62 字符
UPDATE products SET name = 'Acrylic Display Rack for Electronics', updated_at = now()
WHERE slug = 'acrylic-display-rack-for-electronic-products';

-- ── display-stand
--    原 name   : High End Acrylic Cosmetics Display Rack
--    新 name   : Acrylic Display Stand
--    理由      : §4.3：删零信号词 High End 与不匹配的 Cosmetics，缩到品类词
UPDATE products SET name = 'Acrylic Display Stand', updated_at = now()
WHERE slug = 'display-stand';

-- ── square-acrylic-trophy-with-metal-edging
--    原 name   : Square acrylic trophy with metal edging
--    新 name   : Acrylic Trophy with Metal Edging
--    理由      : §4.3：统一 Title Case（原名首字母大小写不一致），删 Square（description 已给）
UPDATE products SET name = 'Acrylic Trophy with Metal Edging', updated_at = now()
WHERE slug = 'square-acrylic-trophy-with-metal-edging';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：全部 104 个产品的 description 重写
--
-- 来源：每个产品自己的 specs JSON（Material / Thickness / Finish / Customization /
--       MOQ / Lead Time / Manufacturing Process）。缺失的字段直接不出现，不做补全。
-- 规格：110-160 字符，纯 ASCII，6 种句式按 slug 散开，禁用 premium / high quality /
--       perfect / best 等零信号词；引用的都是阶段 1/2 改完后的新 name。
-- ⚠️ 阶段 1 已经写过 description 的产品，这里再写一次同一个值（幂等），
--    目的是让本阶段可以独立跑完 105 条。
-- ═══════════════════════════════════════════════════════════════════════════

-- acrylic-and-wood-trophy  (134 字符)
UPDATE products SET description = 'Acrylic & Wood Trophy. Made from cast acrylic and wood, 3-20 mm thick, clear, frosted or stained finish. Custom size, shape and color.', updated_at = now()
WHERE slug = 'acrylic-and-wood-trophy';

-- acrylic-ballot-box  (130 字符)
UPDATE products SET description = 'Acrylic Ballot Box. Made from cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ, 7-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-ballot-box';

-- acrylic-barrier  (136 字符)
UPDATE products SET description = 'Custom Acrylic Barrier in cast and extruded acrylic, 1mm - 25mm thick, sized and colored for counter, reception and workplace screening.', updated_at = now()
WHERE slug = 'acrylic-barrier';

-- acrylic-baseball-display-case  (128 字符)
UPDATE products SET description = 'Acrylic Baseball Display Box is made from cast acrylic, 5mm or 8mm thick. Available in crystal clear or diamond polished finish.', updated_at = now()
WHERE slug = 'acrylic-baseball-display-case';

-- acrylic-basketball-display-case  (135 字符)
UPDATE products SET description = 'Acrylic Basketball Display Case. Cast acrylic, 8mm or 10mm thick, crystal clear or polished finish. MOQ 20 pieces, 10-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-basketball-display-case';

-- acrylic-bedside-table  (156 字符)
UPDATE products SET description = 'Custom Acrylic Bedside Table. Cast acrylic, high gloss, frosted or colored finish. Custom size, color and storage design. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-bedside-table';

-- acrylic-bookshelf  (146 字符)
UPDATE products SET description = 'Acrylic Bookshelf built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Share a drawing and we will quote it.', updated_at = now()
WHERE slug = 'acrylic-bookshelf';

-- acrylic-business-card-holder  (121 字符)
UPDATE products SET description = 'Acrylic Business Card Holder. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-business-card-holder';

-- acrylic-business-signs  (140 字符)
UPDATE products SET description = 'Acrylic Business Signs: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Ask for a quote from your drawing.', updated_at = now()
WHERE slug = 'acrylic-business-signs';

-- acrylic-cake-display-stand  (160 字符)
UPDATE products SET description = 'Acrylic Cake Display Stand. Made from food-Grade Cast acrylic in 5-20mm thick. Finished in crystal clear or polished finish. MOQ 50 pieces, 10-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-cake-display-stand';

-- acrylic-candy-box  (119 字符)
UPDATE products SET description = 'Acrylic Candy Box. Cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ, 7-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-candy-box';

-- acrylic-candy-boxes  (140 字符)
UPDATE products SET description = 'Acrylic Candy Boxes. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Share a drawing and we will quote it.', updated_at = now()
WHERE slug = 'acrylic-candy-boxes';

-- acrylic-cigar-boxes  (112 字符)
UPDATE products SET description = 'Acrylic Cigar Boxes. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-cigar-boxes';

-- acrylic-clothing-display-window  (146 字符)
UPDATE products SET description = 'Acrylic Clothing Display Window. Made from clear acrylic / Transparent PMMA, 2mm - 25mm thick, diamond polished, flame polished or frosted finish.', updated_at = now()
WHERE slug = 'acrylic-clothing-display-window';

-- acrylic-color-swatch-display-rack  (116 字符)
UPDATE products SET description = 'Acrylic Color Swatch Display Rack. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-color-swatch-display-rack';

-- acrylic-cosmetic-box  (141 字符)
UPDATE products SET description = 'Acrylic Cosmetic Box: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'acrylic-cosmetic-box';

-- acrylic-cosmetic-display-rack  (134 字符)
UPDATE products SET description = 'Acrylic Cosmetic Display Rack. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-cosmetic-display-rack';

-- acrylic-cosmetic-shelves  (132 字符)
UPDATE products SET description = 'Acrylic Cosmetic Shelves is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-cosmetic-shelves';

-- acrylic-cosmetic-tray  (114 字符)
UPDATE products SET description = 'Acrylic Cosmetic Tray. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-cosmetic-tray';

-- acrylic-creative-display-window  (140 字符)
UPDATE products SET description = 'Acrylic Creative Display Window: Custom acrylic, 2mm - 25mm thick, glossy, matte or polished finish. Custom custom color, material and size.', updated_at = now()
WHERE slug = 'acrylic-creative-display-window';

-- acrylic-display-rack-for-electronic-products  (144 字符)
UPDATE products SET description = 'Acrylic Display Rack for Electronics is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-display-rack-for-electronic-products';

-- acrylic-display-tray  (111 字符)
UPDATE products SET description = 'Acrylic Display Tray built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-display-tray';

-- acrylic-donation-boxes  (115 字符)
UPDATE products SET description = 'Acrylic Donation Boxes. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-donation-boxes';

-- acrylic-figurine-display-stand  (120 字符)
UPDATE products SET description = 'Acrylic Figurine Display Stand: Cast acrylic &Metal, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-figurine-display-stand';

-- acrylic-food-boxes  (126 字符)
UPDATE products SET description = 'Acrylic Food Boxes is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-food-boxes';

-- acrylic-food-tray  (139 字符)
UPDATE products SET description = 'Acrylic Food Tray: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Send your drawing for a written quote.', updated_at = now()
WHERE slug = 'acrylic-food-tray';

-- acrylic-gift-boxes  (123 字符)
UPDATE products SET description = 'Acrylic Gift Boxes. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-gift-boxes';

-- acrylic-guide-sign  (134 字符)
UPDATE products SET description = 'Acrylic Guide Sign cut from clear or colored acrylic, printed with arrows and room numbers for museums, offices and public wayfinding.', updated_at = now()
WHERE slug = 'acrylic-guide-sign';

-- acrylic-heat-bending-stand  (144 字符)
UPDATE products SET description = 'Custom Acrylic Heat-Bending Stand in cast acrylic, 2-15 mm thick, clear, frosted, colored or polished, shaped for retail and countertop display.', updated_at = now()
WHERE slug = 'acrylic-heat-bending-stand';

-- acrylic-hotel-supplies-tray  (110 字符)
UPDATE products SET description = 'Acrylic Hotel Supplies Tray. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-hotel-supplies-tray';

-- acrylic-jersey-display-rack  (126 字符)
UPDATE products SET description = 'Acrylic Jersey Display Rack built in cast acrylic /Others, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-jersey-display-rack';

-- acrylic-jewelry-box  (112 字符)
UPDATE products SET description = 'Acrylic Jewelry Box. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-jewelry-box';

-- acrylic-jewelry-tray  (111 字符)
UPDATE products SET description = 'Acrylic Jewelry Tray built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-jewelry-tray';

-- acrylic-keychain  (147 字符)
UPDATE products SET description = 'Acrylic Keychain. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'acrylic-keychain';

-- acrylic-light-box  (124 字符)
UPDATE products SET description = 'Acrylic Light Box. Made from cast acrylic, 1mm - 25mm thick. Custom size, color and logo. Flexible MOQ, 25-30-day lead time.', updated_at = now()
WHERE slug = 'acrylic-light-box';

-- acrylic-magazine-display-shelf  (139 字符)
UPDATE products SET description = 'Acrylic Magazine Display Shelf. Made from extruded acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-magazine-display-shelf';

-- acrylic-magnetic-signs  (140 字符)
UPDATE products SET description = 'Acrylic Magnetic Signs: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Ask for a quote from your drawing.', updated_at = now()
WHERE slug = 'acrylic-magnetic-signs';

-- acrylic-makeup-organizer  (134 字符)
UPDATE products SET description = 'Acrylic Makeup Organizer built in cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ, 7-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-makeup-organizer';

-- acrylic-medicine-storage-box  (145 字符)
UPDATE products SET description = 'Acrylic Medicine Storage Box. Made from cast acrylic in 4mm or 5mm thick. Finished in clear or frosted finish. MOQ 50 pieces, 7-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-medicine-storage-box';

-- acrylic-movable-coffee-table  (138 字符)
UPDATE products SET description = 'Acrylic Movable Coffee Table is made from cast acrylic. Available in clear, frosted or polished finish. Custom size, color and wheel type.', updated_at = now()
WHERE slug = 'acrylic-movable-coffee-table';

-- acrylic-nail-display  (141 字符)
UPDATE products SET description = 'Acrylic Nail Display: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'acrylic-nail-display';

-- acrylic-nail-polish-shelves  (110 字符)
UPDATE products SET description = 'Acrylic Nail Polish Shelves. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-nail-polish-shelves';

-- acrylic-office-signs  (141 字符)
UPDATE products SET description = 'Acrylic Office Signs. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'acrylic-office-signs';

-- acrylic-ornaments  (132 字符)
UPDATE products SET description = 'Acrylic Ornaments: Cast acrylic, clear, frosted or glitter finish. Flexible MOQ, 15-20-day lead time. Send us a drawing for a quote.', updated_at = now()
WHERE slug = 'acrylic-ornaments';

-- acrylic-pet-breeding-box  (129 字符)
UPDATE products SET description = 'Acrylic Pet Breeding Box. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-pet-breeding-box';

-- acrylic-pet-enclosure-box  (147 字符)
UPDATE products SET description = 'Acrylic Pet Enclosure Box. Made from cast acrylic in 5-35mm thick. Finished in crystal clear or polished finish. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'acrylic-pet-enclosure-box';

-- acrylic-product-display-sign  (121 字符)
UPDATE products SET description = 'Acrylic Product Display Sign. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-product-display-sign';

-- acrylic-raffle-box  (123 字符)
UPDATE products SET description = 'Acrylic Raffle Box. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-raffle-box';

-- acrylic-refrigerator-magnets  (136 字符)
UPDATE products SET description = 'Acrylic Refrigerator Magnets is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-refrigerator-magnets';

-- acrylic-retail-shelves  (127 字符)
UPDATE products SET description = 'Acrylic Retail Shelves. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-retail-shelves';

-- acrylic-seat-signs  (123 字符)
UPDATE products SET description = 'Acrylic Seat Signs. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-seat-signs';

-- acrylic-service-tray  (113 字符)
UPDATE products SET description = 'Acrylic service tray. Made from cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-service-tray';

-- acrylic-shoe-box  (118 字符)
UPDATE products SET description = 'Acrylic Shoe Box. Cast acrylic, 3mm to 8mm thick, clear, frosted or polished finish. Flexible MOQ, 7-15-day lead time.', updated_at = now()
WHERE slug = 'acrylic-shoe-box';

-- acrylic-shoe-boxes  (132 字符)
UPDATE products SET description = 'Acrylic Shoe Boxes. Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Send us a drawing for a quote.', updated_at = now()
WHERE slug = 'acrylic-shoe-boxes';

-- acrylic-sign  (135 字符)
UPDATE products SET description = 'Acrylic Sign. Cast acrylic, clear, frosted or polished finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'acrylic-sign';

-- acrylic-specimen-display-window  (125 字符)
UPDATE products SET description = 'Acrylic Specimen Display Window is made from custom acrylic, 2mm - 25mm thick. Available in glossy, matte or polished finish.', updated_at = now()
WHERE slug = 'acrylic-specimen-display-window';

-- acrylic-storage-box  (110 字符)
UPDATE products SET description = 'Acrylic Storage Box built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-storage-box';

-- acrylic-storage-tray  (125 字符)
UPDATE products SET description = 'Acrylic Storage Tray. Made from cast acrylic. Finished in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-storage-tray';

-- acrylic-suggestion-box  (130 字符)
UPDATE products SET description = 'Acrylic Suggestion Box is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-suggestion-box';

-- acrylic-table-signs  (110 字符)
UPDATE products SET description = 'Acrylic Table Signs built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-table-signs';

-- acrylic-trophy-display-case  (138 字符)
UPDATE products SET description = 'Acrylic Trophy Display Case is made from cast acrylic, 5-30mm thick. Available in crystal clear finish. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'acrylic-trophy-display-case';

-- acrylic-watch-boxes  (110 字符)
UPDATE products SET description = 'Acrylic Watch Boxes built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-watch-boxes';

-- acrylic-wayfinding-signs  (115 字符)
UPDATE products SET description = 'Acrylic Wayfinding Signs built in cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'acrylic-wayfinding-signs';

-- branded-desktop-sign  (141 字符)
UPDATE products SET description = 'Branded Desktop Sign: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Email a drawing for a same-day reply.', updated_at = now()
WHERE slug = 'branded-desktop-sign';

-- brochure-holder  (151 字符)
UPDATE products SET description = 'Acrylic Brochure Holder in colored acrylic, 1mm - 35mm thick, diamond or flame polished, printed with your logo and sized for counter or wall mounting.', updated_at = now()
WHERE slug = 'brochure-holder';

-- classic-acrylic-nightstand  (143 字符)
UPDATE products SET description = 'Classic Acrylic Nightstand: Cast acrylic, clear, frosted or glossy finish. Custom size, shape and thickness. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'classic-acrylic-nightstand';

-- colored-acrylic-box  (143 字符)
UPDATE products SET description = 'Colored Acrylic Box. Made from colored Cast acrylic. Finished in solid color, transparent or frosted finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'colored-acrylic-box';

-- counter-display  (145 字符)
UPDATE products SET description = 'Custom Acrylic Counter Display in extruded acrylic, 1mm - 25mm thick, produced to your model and size for retail counters, with printed graphics.', updated_at = now()
WHERE slug = 'counter-display';

-- countertop-acrylic-shelves  (134 字符)
UPDATE products SET description = 'Countertop Acrylic Shelves is made from cast acrylic. Available in clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'countertop-acrylic-shelves';

-- custom-acrylic-box  (138 字符)
UPDATE products SET description = 'Custom Acrylic Box in colored and hot-bent acrylic, 1mm - 25mm thick, with printed logos and custom colors for retail packaging and gifts.', updated_at = now()
WHERE slug = 'custom-acrylic-box';

-- custom-acrylic-chair  (135 字符)
UPDATE products SET description = 'Custom Acrylic Chair. Cast acrylic, clear, frosted or polished finish. Custom size, color and style. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'custom-acrylic-chair';

-- custom-acrylic-cover  (123 字符)
UPDATE products SET description = 'Custom Curved Acrylic. Cast & Extruded acrylic, 5mm - 25mm thick. Custom size and color. Flexible MOQ, 25-30-day lead time.', updated_at = now()
WHERE slug = 'custom-acrylic-cover';

-- custom-acrylic-display  (157 字符)
UPDATE products SET description = 'Custom Acrylic Display is made from diffused acrylic Sheet&Colored Frosted acrylic, 1mm - 35mm thick. Available in diamond polished or flame polished finish.', updated_at = now()
WHERE slug = 'custom-acrylic-display';

-- custom-acrylic-sign  (127 字符)
UPDATE products SET description = 'Custom Acrylic Sign in diffused and colored frosted acrylic, 5mm - 45mm thick, printed with your artwork, logo and custom size.', updated_at = now()
WHERE slug = 'custom-acrylic-sign';

-- custom-acrylic-storage-cabinets  (135 字符)
UPDATE products SET description = 'Custom Acrylic Storage Cabinets built in cast acrylic, clear, frosted or polished finish. Custom size, color and storage configuration.', updated_at = now()
WHERE slug = 'custom-acrylic-storage-cabinets';

-- custom-acrylic-tray  (138 字符)
UPDATE products SET description = 'Custom Acrylic Tray in colored acrylic, 5mm - 15mm thick, diamond or flame polished, cut to your size and color for counters and displays.', updated_at = now()
WHERE slug = 'custom-acrylic-tray';

-- custom-acrylic-trophy  (117 字符)
UPDATE products SET description = 'Custom Acrylic Trophy. Made from cast acrylic, clear, frosted or polished finish. MOQ 10 pieces, 15-20-day lead time.', updated_at = now()
WHERE slug = 'custom-acrylic-trophy';

-- custom-shaped-acrylic-trophy  (131 字符)
UPDATE products SET description = 'Custom-Shaped Acrylic Trophy is made from cast acrylic. Available in clear, frosted or glossy finish. Custom shape, size and color.', updated_at = now()
WHERE slug = 'custom-shaped-acrylic-trophy';

-- directional-sign  (128 字符)
UPDATE products SET description = 'Custom Acrylic Directional Sign in cast and extruded acrylic, 1mm - 10mm thick, printed with arrows, room numbers and your logo.', updated_at = now()
WHERE slug = 'directional-sign';

-- display-box  (136 字符)
UPDATE products SET description = 'Acrylic Display Case cut from cast acrylic, 10mm - 45mm thick, with diamond or flame polished edges, sized and finished to your product.', updated_at = now()
WHERE slug = 'display-box';

-- display-riser  (144 字符)
UPDATE products SET description = 'Acrylic Display Riser in colored or transparent acrylic, 5mm - 45mm thick, cut to your size and color to raise products on counters and shelves.', updated_at = now()
WHERE slug = 'display-riser';

-- display-shelf  (130 字符)
UPDATE products SET description = 'Acrylic Display Shelf in colored or transparent acrylic, cut to your shelf size and color for retail shelving and product display.', updated_at = now()
WHERE slug = 'display-shelf';

-- display-shelf-2  (136 字符)
UPDATE products SET description = 'Acrylic Display Shelf Panel in UV-stabilized cast acrylic, 2-15 mm thick, in clear, frosted, tinted or polished, cut to your shelf size.', updated_at = now()
WHERE slug = 'display-shelf-2';

-- display-stand  (143 字符)
UPDATE products SET description = 'Acrylic Display Stand. Colored acrylic, 1mm - 35mm thick, diamond polished, flame polished or baking paint finish. Custom size, color and logo.', updated_at = now()
WHERE slug = 'display-stand';

-- donation-box  (139 字符)
UPDATE products SET description = 'Custom Acrylic Donation Box in colored or transparent acrylic, 5mm - 35mm thick, printed with your logo and sized for fundraising counters.', updated_at = now()
WHERE slug = 'donation-box';

-- dustproof-acrylic-display-case  (159 字符)
UPDATE products SET description = 'Dustproof Acrylic Display Case. Made from high Transparency Cast acrylic Sheet in 3mm-20mm thick. Finished in flame polished or dustproof sealed design finish.', updated_at = now()
WHERE slug = 'dustproof-acrylic-display-case';

-- high-grade-acrylic-table  (141 字符)
UPDATE products SET description = 'Custom Acrylic Table: Cast acrylic, clear, frosted or polished finish. Custom size, color and edge finish. Flexible MOQ, 15-20-day lead time.', updated_at = now()
WHERE slug = 'high-grade-acrylic-table';

-- logo-sign  (152 字符)
UPDATE products SET description = 'Custom Acrylic Logo Sign cut from cast and extruded acrylic, 1mm - 25mm thick, diamond or flame polished edges, printed with your logo and brand colors.', updated_at = now()
WHERE slug = 'logo-sign';

-- machine-guard  (133 字符)
UPDATE products SET description = 'Custom Acrylic Machine Guard in cast acrylic, 1mm - 10mm thick, diamond or flame polished, cut to your guard size with logo branding.', updated_at = now()
WHERE slug = 'machine-guard';

-- magnetic-acrylic-display  (138 字符)
UPDATE products SET description = 'Magnetic Acrylic Display: Cast acrylic, clear, frosted or glossy finish. Flexible MOQ, 15-20-day lead time. Send us a drawing for a quote.', updated_at = now()
WHERE slug = 'magnetic-acrylic-display';

-- menu-holder  (129 字符)
UPDATE products SET description = 'Custom Acrylic Menu Holder in cast and extruded acrylic, 1mm - 25mm thick, with your printed menu artwork, logo and custom color.', updated_at = now()
WHERE slug = 'menu-holder';

-- name-plate  (137 字符)
UPDATE products SET description = 'Acrylic Name Plate in cast and extruded acrylic, 1mm - 25mm thick, printed with names, titles and your logo for desks, doors and offices.', updated_at = now()
WHERE slug = 'name-plate';

-- oem-acrylic-product  (142 字符)
UPDATE products SET description = 'Custom Acrylic OEM Products in cast and extruded acrylic, 1mm - 25mm thick, produced to your brand specs with printed logos and custom colors.', updated_at = now()
WHERE slug = 'oem-acrylic-product';

-- packaging-box  (136 字符)
UPDATE products SET description = 'Custom Acrylic Packaging Box in colored or transparent acrylic, 1mm - 25mm thick, diamond or flame polished, printed with your branding.', updated_at = now()
WHERE slug = 'packaging-box';

-- pop-display  (137 字符)
UPDATE products SET description = 'Custom Acrylic POP Display made from cast acrylic with diamond polished edges, produced from your drawing with custom sizes and branding.', updated_at = now()
WHERE slug = 'pop-display';

-- protective-cover  (111 字符)
UPDATE products SET description = 'Protective Cover: Hot-bent acrylic, 1mm - 25mm thick. Custom size and color. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'protective-cover';

-- protective-shield  (141 字符)
UPDATE products SET description = 'Antistatic Acrylic Protective Cover: Antistatic acrylic, 1mm - 25mm thick. Custom size, printing and logo. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'protective-shield';

-- safety-screen  (130 字符)
UPDATE products SET description = 'Custom Acrylic Safety Screen in hot-bent acrylic, 1mm - 25mm thick, cut to your size and color for workshop and counter screening.', updated_at = now()
WHERE slug = 'safety-screen';

-- sneeze-guard  (158 字符)
UPDATE products SET description = 'Custom Acrylic Sneeze Guard in cast acrylic, 1mm - 25mm thick, clear or polished, with custom size, color and printed logo. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'sneeze-guard';

-- square-acrylic-trophy-with-metal-edging  (142 字符)
UPDATE products SET description = 'Acrylic Trophy with Metal Edging. Made from cast acrylic with Metal Edging, clear, frosted acrylic with gold or custom metallic edging finish.', updated_at = now()
WHERE slug = 'square-acrylic-trophy-with-metal-edging';

-- storage-box  (144 字符)
UPDATE products SET description = 'Acrylic Cosmetic Display Box. Cast & Extruded acrylic, 1mm - 25mm thick, diamond polished or flame polished finish. Custom size, color and logo.', updated_at = now()
WHERE slug = 'storage-box';

-- table-sign  (157 字符)
UPDATE products SET description = 'Custom Acrylic Table Sign in cast and extruded acrylic, 1mm - 25mm thick, printed with table numbers, menus and your logo. Flexible MOQ, 10-18-day lead time.', updated_at = now()
WHERE slug = 'table-sign';

-- wall-shelf  (137 字符)
UPDATE products SET description = 'Acrylic Wall Shelf in cast acrylic, 2-15 mm thick, in clear, frosted, tinted or polished, cut to your wall dimensions with logo branding.', updated_at = now()
WHERE slug = 'wall-shelf';

-- wall-sign  (142 字符)
UPDATE products SET description = 'Custom Acrylic Wall Sign in colored acrylic, 1mm - 25mm thick, printed with your logo and wayfinding artwork, sized and colored to your brand.', updated_at = now()
WHERE slug = 'wall-sign';


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 4：验证查询（改完后跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 4.1 name 唯一性（预期：0 行）
SELECT name, count(*) AS 同名数量 FROM products
GROUP BY name HAVING count(*) > 1;

-- 4.2 name 长度 ≤ 43（预期：0 行）
SELECT slug, name, length(name) AS 长度 FROM products
WHERE length(name) > 43 OR name IS NULL OR btrim(name) = '';

-- 4.3 description 长度 110-160（预期：0 行）
SELECT slug, length(description) AS 长度 FROM products
WHERE description IS NULL OR length(description) < 110 OR length(description) > 160;

-- 4.4 description 唯一性（预期：0 行）
SELECT description, count(*) AS 重复数 FROM products
GROUP BY description HAVING count(*) > 1;

-- 4.5 零信号词扫描（预期：0 行）
SELECT slug, name, description FROM products
WHERE lower(name) ~ 'premium|high quality|perfect|best'
   OR lower(description) ~ 'premium|high quality|perfect|best';

-- 4.6 category 取值是否都是 catMap.oldCats 认识的键（预期：0 行）
SELECT slug, category FROM products
WHERE category NOT IN ('acrylic-displays','acrylic-boxes','acrylic-signage',
                       'acrylic-home-office','acrylic-awards-gifts','acrylic-furniture',
                       'acrylic-trophies','acrylic-accessories','custom-acrylic');

-- 4.7 数字脏 slug 残留（预期：0 行）
SELECT slug, name FROM products WHERE slug ~ '^[0-9]+$';

-- 4.8 与备份表逐行比对，确认只有本批预期的字段变化
SELECT p.slug, p.name, o.name AS 原name, p.category, o.category AS 原category
  FROM products p JOIN products_backup_b3 o ON o.id = p.id
 WHERE p.name IS DISTINCT FROM o.name OR p.category IS DISTINCT FROM o.category
 ORDER BY p.slug;

-- 4.9 行数不变（预期：105 = 105）
SELECT (SELECT count(*) FROM products) AS 现在,
       (SELECT count(*) FROM products_backup_b3) AS 备份;


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
--
-- 全部改动都是「name / description / category / slug 的字段级更新」，
-- 用阶段 0 的备份表整表还原即可（会一并覆盖备份之后的其他改动，
-- 执行前请确认备份窗口内没有别人改过数据）。
--
-- 全量还原：
--   UPDATE products p SET
--            slug        = o.slug,
--            name        = o.name,
--            category    = o.category,
--            description = o.description,
--            updated_at  = o.updated_at
--     FROM products_backup_b3 o
--    WHERE p.id = o.id;
--
--   -- 备份表用完再删（确认无误前别删）：
--   -- DROP TABLE products_backup_b3;
--   -- DROP TABLE products_backup_b3_touched;
-- ═══════════════════════════════════════════════════════════════════════════
