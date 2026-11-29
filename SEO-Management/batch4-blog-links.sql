-- Batch 4 · 博客正文链接纠错
-- 生成日期：2026-11-29（由 scripts/batch4-generate-link-sql.py 生成，请勿手改）
--
-- 来源：src/data/blog-link-corrections.json
-- 站点侧已用同一张表做渲染期纠错（src/lib/blog-links.ts），线上已经是对的；
-- 这个脚本把库里的正文也改对，让数据层和页面一致。
--
-- 执行顺序：可以任意顺序执行 —— 每条语句都同时匹配新旧 slug，
--           文章行不存在时影响 0 行，不会报错。
--
-- 幂等：每条语句按「锚文本 + 当前 href」匹配，改完就匹配不到了，重复跑不会二次改。
--
-- 全部语句放在一个 DO 块里，任意一条失败则整体回滚。

DO $do$
DECLARE
  -- 一个「不可见字符 + 强调符号 + 空白」的字符类，用来容忍
  -- 正文里零宽空格、软连字符和 ** 加粗标记。
  loose text := '[' || chr(8203) || chr(8204) || chr(8205) || chr(8206)
                 || chr(65279) || chr(173) || '*[:space:]]';
BEGIN
  -- ── 目标 /en/products/precision-instruments 在库里不存在（死链）
  --    the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
  --    「precision parts」 → /en/products/machine-guard
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'precision parts' || (loose*) || '\]\(' || '/en/products/precision-instruments' || '\)'
    ,
    '[' || '\1' || 'precision acrylic machine guards' || '\2](' || '/en/products/machine-guard' || ')'
    , 'g'
  )
  WHERE slug IN ('the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications');

  -- ── 目标 /en/products/suggestion-box 在库里不存在（死链）
  --    the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
  --    「jewelry displays」 → /en/products/acrylic-jewelry-tray
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'jewelry displays' || (loose*) || '\]\(' || '/en/products/suggestion-box' || '\)'
    ,
    '[' || '\1' || 'jewelry displays' || '\2](' || '/en/products/acrylic-jewelry-tray' || ')'
    , 'g'
  )
  WHERE slug IN ('the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications');

  -- ── 目标 /en/products/precision-instruments 在库里不存在（死链）
  --    acrylic-vs-pvc-sheet-differences
  --    「precision transparent instruments」 → /en/products/machine-guard
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'precision transparent instruments' || (loose*) || '\]\(' || '/en/products/precision-instruments' || '\)'
    ,
    '[' || '\1' || 'precision transparent parts' || '\2](' || '/en/products/machine-guard' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-pvc-sheet-differences', 'choosing-the-right-acrylic-thickness');

  -- ── 缺前导斜杠 → 渲染成相对路径 → 404
  --    uv-resistant-acrylic-board-buying-guide
  --    「retail displays」 → /en/products/acrylic-displays-2
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'retail displays' || (loose*) || '\]\(' || 'en/products/custom-acrylic-products' || '\)'
    ,
    '[' || '\1' || 'retail displays' || '\2](' || '/en/products/acrylic-displays-2' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-resistant-acrylic-board-buying-guide', 'acrylic-sustainability-recycling');

  -- ── 域名多一个字母 c → DNS 失败
  --    uv-resistant-acrylic-board-buying-guide
  --    「3.Can UV resistant acrylic board be custom fabricated?」 → /en/custom-solutions/oem-odm
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '3\.Can UV resistant acrylic board be custom fabricated\?' || (loose*) || '\]\(' || 'https://www.maxcustomacrylics.comc/' || '\)'
    ,
    '[' || '\1' || '3.Can UV resistant acrylic board be custom fabricated?' || '\2](' || '/en/custom-solutions/oem-odm' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-resistant-acrylic-board-buying-guide', 'acrylic-sustainability-recycling');

  -- ── 锚文本说化妆品展示，目标却是宣传册夹 —— 三者互不相干
  --    acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends
  --    「cosmetic display」 → /en/products/acrylic-cosmetic-display-rack
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'cosmetic display' || (loose*) || '\]\(' || '/en/products/brochure-holder' || '\)'
    ,
    '[' || '\1' || 'cosmetic display rack' || '\2](' || '/en/products/acrylic-cosmetic-display-rack' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends');

  -- ── 锚文本说支架，落地页是首饰盒
  --    the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
  --    「jewelry stands」 → /en/products/acrylic-jewelry-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'jewelry stands' || (loose*) || '\]\(' || '/en/products/acrylic-jewelry-box' || '\)'
    ,
    '[' || '\1' || 'acrylic jewelry box' || '\2](' || '/en/products/acrylic-jewelry-box' || ')'
    , 'g'
  )
  WHERE slug IN ('the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications');

  -- ── 锚文本说发光标识牌，落地页是灯箱
  --    the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
  --    「illuminated signage」 → /en/products/acrylic-light-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'illuminated signage' || (loose*) || '\]\(' || '/en/products/acrylic-light-box' || '\)'
    ,
    '[' || '\1' || 'acrylic light box' || '\2](' || '/en/products/acrylic-light-box' || ')'
    , 'g'
  )
  WHERE slug IN ('the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications');

  -- ── 锚文本说奢华展示位，目标却是宣传册夹
  --    the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications
  --    「luxury display」 → /en/products/custom-acrylic-display
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'luxury display' || (loose*) || '\]\(' || '/en/products/brochure-holder' || '\)'
    ,
    '[' || '\1' || 'custom acrylic display' || '\2](' || '/en/products/custom-acrylic-display' || ')'
    , 'g'
  )
  WHERE slug IN ('the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications');

  -- ── 锚文本说 clear，落地页是有色亚克力盒
  --    everything-you-need-to-know-about-acrylic-display-boxes
  --    「clear acrylic display box」 → /en/products/custom-acrylic-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'clear acrylic display box' || (loose*) || '\]\(' || '/en/products/colored-acrylic-box' || '\)'
    ,
    '[' || '\1' || 'clear acrylic display box' || '\2](' || '/en/products/custom-acrylic-box' || ')'
    , 'g'
  )
  WHERE slug IN ('everything-you-need-to-know-about-acrylic-display-boxes');

  -- ── 锚文本说展示柜，落地页是首饰盒
  --    everything-you-need-to-know-about-acrylic-display-boxes
  --    「custom acrylic display case」 → /en/products/display-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'custom acrylic display case' || (loose*) || '\]\(' || '/en/products/acrylic-jewelry-box' || '\)'
    ,
    '[' || '\1' || 'custom acrylic display case' || '\2](' || '/en/products/display-box' || ')'
    , 'g'
  )
  WHERE slug IN ('everything-you-need-to-know-about-acrylic-display-boxes');

  -- ── 锚文本讲 cast vs extruded，目标却是厚度选购指南
  --    everything-you-need-to-know-about-acrylic-display-boxes
  --    「cast vs extruded acrylic for display boxes」 → /en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'cast vs extruded acrylic for display boxes' || (loose*) || '\]\(' || '/en/blog/how-to-choose-acrylic-thickness-for-your-project' || '\)'
    ,
    '[' || '\1' || 'cast vs extruded acrylic for display boxes' || '\2](' || '/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose' || ')'
    , 'g'
  )
  WHERE slug IN ('everything-you-need-to-know-about-acrylic-display-boxes');

  -- ── 指向的是分类页而不是具体产品页
  --    uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project
  --    「light boxes」 → /en/products/acrylic-light-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'light boxes' || (loose*) || '\]\(' || '/en/products/custom-acrylic-products' || '\)'
    ,
    '[' || '\1' || 'light boxes' || '\2](' || '/en/products/acrylic-light-box' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project');

  -- ── 锚文本说化妆品展示柜，落地页是通用展示架
  --    uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project
  --    「cosmetic display cases」 → /en/products/acrylic-cosmetic-display-rack
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'cosmetic display cases' || (loose*) || '\]\(' || '/en/products/display-stand' || '\)'
    ,
    '[' || '\1' || 'cosmetic display cases' || '\2](' || '/en/products/acrylic-cosmetic-display-rack' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project');

  -- ── 锚文本是产品词，目标却是分类页
  --    uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project
  --    「retail display shelves」 → /en/products/acrylic-retail-shelves
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'retail display shelves' || (loose*) || '\]\(' || '/en/products/acrylic-displays-2' || '\)'
    ,
    '[' || '\1' || 'retail display shelves' || '\2](' || '/en/products/acrylic-retail-shelves' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project');

  -- ── 锚文本是产品词，目标却是分类页
  --    cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose
  --    「Display Racks」 → /en/products/acrylic-display-rack-for-electronic-products
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'Display Racks' || (loose*) || '\]\(' || '/en/products/acrylic-displays-2' || '\)'
    ,
    '[' || '\1' || 'Display Racks' || '\2](' || '/en/products/acrylic-display-rack-for-electronic-products' || ')'
    , 'g'
  )
  WHERE slug IN ('cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose');

  -- ── 锚文本是产品词，目标却是分类页
  --    how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist
  --    「acrylic display stand」 → /en/products/display-stand
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'acrylic display stand' || (loose*) || '\]\(' || '/en/products/acrylic-displays-2' || '\)'
    ,
    '[' || '\1' || 'acrylic display stand' || '\2](' || '/en/products/display-stand' || ')'
    , 'g'
  )
  WHERE slug IN ('how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist');

  -- ── 锚文本说切割，落地页是钻石抛光
  --    a-complete-guide-to-acrylic-cutting-methods
  --    「Diamond cutting」 → /en/services/diamond-polishing
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'Diamond cutting' || (loose*) || '\]\(' || '/en/services/diamond-polishing' || '\)'
    ,
    '[' || '\1' || 'Diamond polishing' || '\2](' || '/en/services/diamond-polishing' || ')'
    , 'g'
  )
  WHERE slug IN ('a-complete-guide-to-acrylic-cutting-methods', 'a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description');

  -- ── 锚文本说展示架，目标却是定制亚克力盒
  --    acrylic-vs-glass-for-custom-displays
  --    「display stands」 → /en/products/display-stand
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'display stands' || (loose*) || '\]\(' || '/en/products/custom-acrylic-box' || ')|' || '/en/products/display-stand' || '\)'
    ,
    '[' || '\1' || 'display stands' || '\2](' || '/en/products/display-stand' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-glass-for-custom-displays', 'maximizing-roi-custom-acrylic-displays');

  -- ── 锚文本说展示架，目标却是分类页
  --    acrylic-vs-glass-for-custom-displays
  --    「display stands」 → /en/products/acrylic-display-rack-for-electronic-products
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'display stands' || (loose*) || '\]\(' || '/en/products/custom-acrylic-products' || ')|' || '/en/products/acrylic-display-rack-for-electronic-products' || '\)'
    ,
    '[' || '\1' || 'display stands' || '\2](' || '/en/products/acrylic-display-rack-for-electronic-products' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-glass-for-custom-displays', 'maximizing-roi-custom-acrylic-displays');

  -- ── 锚文本说展示架，目标却是分类页
  --    acrylic-vs-polycarbonate-for-custom-displays
  --    「display stands」 → /en/products/display-stand
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'display stands' || (loose*) || '\]\(' || '/en/products/custom-acrylic-products' || '\)'
    ,
    '[' || '\1' || 'display stands' || '\2](' || '/en/products/display-stand' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-polycarbonate-for-custom-displays', 'he-complete-guide-to-custom-acrylic-products');

  -- ── 锚文本说展示架，目标却是分类页
  --    acrylic-vs-petg-differences
  --    「display stands」 → /en/products/display-stand
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'display stands' || (loose*) || '\]\(' || '/en/products/custom-acrylic-products' || '\)'
    ,
    '[' || '\1' || 'display stands' || '\2](' || '/en/products/display-stand' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-petg-differences', 'why-acrylic-is-the-future-of-retail-displays');

  -- ── 锚文本说展示架，目标却是分类页
  --    acrylic-vs-pvc-sheet-differences
  --    「display stands」 → /en/products/display-stand
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'display stands' || (loose*) || '\]\(' || '/en/products/acrylic-displays-2' || '\)'
    ,
    '[' || '\1' || 'display stands' || '\2](' || '/en/products/display-stand' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-pvc-sheet-differences', 'choosing-the-right-acrylic-thickness');

  -- ── 问的是定制展示柜，目标是防护用品分类页
  --    anti-static-acrylic-board-for-electronics-and-cleanroom-applications
  --    「1.Can anti-static acrylic be used for custom display cases?」 → /en/products/display-box
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '1\.Can anti[' || chr(173) || ']static acrylic be used for custom display cases\?' || (loose*) || '\]\(' || '/en/products/protective-products-2' || '\)'
    ,
    '[' || '\1' || '1.Can anti-static acrylic be used for custom display cases?' || '\2](' || '/en/products/display-box' || ')'
    , 'g'
  )
  WHERE slug IN ('anti-static-acrylic-board-for-electronics-and-cleanroom-applications');

  -- ── 问的是抗静电防护罩，目标是防护用品分类页
  --    anti-static-acrylic-board-for-electronics-and-cleanroom-applications
  --    「4.Can anti-static acrylic be fabricated into protective covers or machine guards?」 → /en/products/protective-shield
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '4\.Can anti[' || chr(173) || ']static acrylic be fabricated into protective covers or machine guards\?' || (loose*) || '\]\(' || '/en/products/protective-products-2' || '\)'
    ,
    '[' || '\1' || '4.Can anti-static acrylic be fabricated into protective covers or machine guards?' || '\2](' || '/en/products/protective-shield' || ')'
    , 'g'
  )
  WHERE slug IN ('anti-static-acrylic-board-for-electronics-and-cleanroom-applications');

  -- ── 问的是零售展示用途，目标是激光切割工艺页
  --    uv-resistant-acrylic-board-buying-guide
  --    「4.Is UV resistant acrylic board suitable for retail displays?」 → /en/products/acrylic-displays-2
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '4\.Is UV resistant acrylic board suitable for retail displays\?' || (loose*) || '\]\(' || '/en/services/laser-cutting' || '\)'
    ,
    '[' || '\1' || '4.Is UV resistant acrylic board suitable for retail displays?' || '\2](' || '/en/products/acrylic-displays-2' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-resistant-acrylic-board-buying-guide', 'acrylic-sustainability-recycling');

  -- ── 同页已有 2 条链到 /en/materials，超出「同一目标最多 2 次」；这条问的正是 PVC
  --    uv-resistant-vs-standard-acrylic-difference
  --    「4.Never use PVC for premium showcases?」 → /en/blog/acrylic-vs-pvc-sheet-differences
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '4\.Never use PVC for premium showcases\?' || (loose*) || '\]\(' || '/en/materials' || '\)'
    ,
    '[' || '\1' || '4.Never use PVC for premium showcases?' || '\2](' || '/en/blog/acrylic-vs-pvc-sheet-differences' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-resistant-vs-standard-acrylic-difference', 'cast-vs-extruded-acrylic');

  -- ── 指向旧 slug，会先吃一次 301
  --    acrylic-vs-polycarbonate-for-custom-displays
  --    「1.Acrylic vs Glass」 → /en/blog/acrylic-vs-glass-for-custom-displays
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '1\.Acrylic vs Glass' || (loose*) || '\]\(' || '/en/blog/maximizing-roi-custom-acrylic-displays' || '\)'
    ,
    '[' || '\1' || '1.Acrylic vs Glass' || '\2](' || '/en/blog/acrylic-vs-glass-for-custom-displays' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-polycarbonate-for-custom-displays', 'he-complete-guide-to-custom-acrylic-products');

  -- ── 指向旧 slug，会先吃一次 301
  --    acrylic-vs-polycarbonate-for-custom-displays
  --    「2.Acrylic vs PETG」 → /en/blog/acrylic-vs-petg-differences
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '2\.Acrylic vs PETG' || (loose*) || '\]\(' || '/en/blog/why-acrylic-is-the-future-of-retail-displays' || '\)'
    ,
    '[' || '\1' || '2.Acrylic vs PETG' || '\2](' || '/en/blog/acrylic-vs-petg-differences' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-polycarbonate-for-custom-displays', 'he-complete-guide-to-custom-acrylic-products');

  -- ── 指向旧 slug，会先吃一次 301
  --    acrylic-vs-polycarbonate-for-custom-displays
  --    「3.Acrylic vs PVC」 → /en/blog/acrylic-vs-pvc-sheet-differences
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '3\.Acrylic vs PVC' || (loose*) || '\]\(' || '/en/blog/choosing-the-right-acrylic-thickness' || '\)'
    ,
    '[' || '\1' || '3.Acrylic vs PVC' || '\2](' || '/en/blog/acrylic-vs-pvc-sheet-differences' || ')'
    , 'g'
  )
  WHERE slug IN ('acrylic-vs-polycarbonate-for-custom-displays', 'he-complete-guide-to-custom-acrylic-products');

  -- ── 指向旧 slug，会先吃一次 301
  --    uv-resistant-vs-standard-acrylic-difference
  --    「2.When to use industrial PC instead of display acrylic?」 → /en/blog/acrylic-vs-polycarbonate-for-custom-displays
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || '2\.When to use industrial PC instead of display acrylic\?' || (loose*) || '\]\(' || '/en/blog/he-complete-guide-to-custom-acrylic-products' || '\)'
    ,
    '[' || '\1' || '2.When to use industrial PC instead of display acrylic?' || '\2](' || '/en/blog/acrylic-vs-polycarbonate-for-custom-displays' || ')'
    , 'g'
  )
  WHERE slug IN ('uv-resistant-vs-standard-acrylic-difference', 'cast-vs-extruded-acrylic');

  -- ── 站内绝对 URL 改成站内相对路径
  --    developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype
  --    「Max Custom Acrylics」 → /en
  UPDATE blog_posts SET content = regexp_replace(
    content,
    '\[' || (loose*) || 'Max Custom Acrylics' || (loose*) || '\]\(' || 'https://www.maxcustomacrylics.com/en' || '\)'
    ,
    '[' || '\1' || 'Max Custom Acrylics' || '\2](' || '/en' || ')'
    , 'g'
  )
  WHERE slug IN ('developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype');

END $do$;

-- ── 验证 ───────────────────────────────────────────────
-- 下面的查询应该都返回 0 行。

SELECT slug, '死链' AS kind
  FROM blog_posts
 WHERE content ~ '/en/products/precision-instruments'
    OR content ~ '/en/products/suggestion-box'
    OR content ~ 'maxcustomacrylics\.comc'
    OR content ~ '\(en/products/custom-acrylic-products'
   OR content ~ '/blog/maximizing-roi-custom-acrylic-displays'
   OR content ~ '/blog/why-acrylic-is-the-future-of-retail-displays'
   OR content ~ '/blog/choosing-the-right-acrylic-thickness'
   OR content ~ '/blog/he-complete-guide-to-custom-acrylic-products';

SELECT slug, '锚文本未改' AS kind
  FROM blog_posts
 WHERE content ~ '\[\*?jewelry stands\*?\]\(/en/products/acrylic-jewelry-box'
    OR content ~ 'illuminated signage\]\(/en/products/acrylic-light-box'
    OR content ~ 'custom acrylic display case\]\(/en/products/acrylic-jewelry-box';

