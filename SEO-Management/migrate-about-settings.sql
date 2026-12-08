-- =====================================================================
-- About 页面后台设置键名迁移
--
-- 背景（2026-12-08 实测确认）：
--   后台 /en/admin/about 读取时用 `about` 前缀键（aboutHeroH1 …），
--   保存时却 PUT 裸键（heroH1 / why1Title / step1Title …），
--   而前台 /en/about 当时整页硬编码、根本没读 settings。
--   结果：用户在后台改 About 文案，前台一个字都不变。
--
--   更糟的是裸键 why1Title…why4Desc 与首页「Why Choose Us」4 张卡
--   共用同一组键（src/app/[locale]/page.tsx:142），12-07 那次 About
--   保存把首页文案一起覆盖了。
--
-- 本脚本做三件事：
--   1) 备份 28 个受影响的裸键 + 已有的 about* 键
--   2) 把裸键的值搬到对应的 about* 键（用户已写好的文案不丢）
--   3) 清理 20 个只属于 About 的裸键（首页不读的那些）
--
-- ⚠️ why1Title…why4Desc **不删** —— 首页还在用。
--   它们被恢复成 12-07 之前的首页原文案（见第 4 段）。
--
-- 运行方式：Supabase SQL Editor，整段粘贴执行。
-- 幂等：可重复执行；第 2 段用 ON CONFLICT DO UPDATE。
-- =====================================================================


-- ── 1. 备份 ────────────────────────────────────────────────────────
-- 备份表只建一次，重复跑不会覆盖已有备份。
-- CREATE TABLE AS 不带主键，所以这里显式建表 + 加主键，
-- 否则下面的 ON CONFLICT (key) 会报 "there is no unique or exclusion
-- constraint matching the ON CONFLICT specification"。
CREATE TABLE IF NOT EXISTS settings_backup_about_20261208 (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  created_at  TIMESTAMPTZ,
  updated_at  TIMESTAMPTZ
);

INSERT INTO settings_backup_about_20261208 (key, value, created_at, updated_at)
SELECT key, value, created_at, updated_at
FROM settings
WHERE key IN (
  -- About 专用裸键（20 个）
  'heroH1','heroSub','whoH2','whoP1','whoP2',
  'qualityH2','qualitySub',
  'qs1','qs2','qs3','qs4','qs5',
  'step1Title','step1Desc','step2Title','step2Desc',
  'step3Title','step3Desc','step4Title','step4Desc',
  -- 与首页共用的 why* 键（8 个）
  'why1Title','why1Desc','why2Title','why2Desc',
  'why3Title','why3Desc','why4Title','why4Desc'
)
ON CONFLICT (key) DO NOTHING;


-- ── 2. 裸键 → about* 键（保留用户已写好的文案）────────────────────
-- 映射表用 VALUES 列出，UPSERT 进 settings。
INSERT INTO settings (key, value, created_at, updated_at)
SELECT
  'about' || CASE t.k
    WHEN 'heroH1'      THEN 'HeroH1'
    WHEN 'heroSub'     THEN 'HeroSub'
    WHEN 'whoH2'       THEN 'WhoH2'
    WHEN 'whoP1'       THEN 'WhoP1'
    WHEN 'whoP2'       THEN 'WhoP2'
    WHEN 'qualityH2'   THEN 'QualityH2'
    WHEN 'qualitySub'  THEN 'QualitySub'
    WHEN 'qs1'         THEN 'Qs1'
    WHEN 'qs2'         THEN 'Qs2'
    WHEN 'qs3'         THEN 'Qs3'
    WHEN 'qs4'         THEN 'Qs4'
    WHEN 'qs5'         THEN 'Qs5'
    WHEN 'step1Title'  THEN 'Step1Title'
    WHEN 'step1Desc'   THEN 'Step1Desc'
    WHEN 'step2Title'  THEN 'Step2Title'
    WHEN 'step2Desc'   THEN 'Step2Desc'
    WHEN 'step3Title'  THEN 'Step3Title'
    WHEN 'step3Desc'   THEN 'Step3Desc'
    WHEN 'step4Title'  THEN 'Step4Title'
    WHEN 'step4Desc'   THEN 'Step4Desc'
    WHEN 'why1Title'   THEN 'Why1Title'
    WHEN 'why1Desc'    THEN 'Why1Desc'
    WHEN 'why2Title'   THEN 'Why2Title'
    WHEN 'why2Desc'    THEN 'Why2Desc'
    WHEN 'why3Title'   THEN 'Why3Title'
    WHEN 'why3Desc'    THEN 'Why3Desc'
    WHEN 'why4Title'   THEN 'Why4Title'
    WHEN 'why4Desc'    THEN 'Why4Desc'
  END,
  s.value,
  now(),
  now()
FROM settings s
JOIN (VALUES
  ('heroH1'),('heroSub'),('whoH2'),('whoP1'),('whoP2'),
  ('qualityH2'),('qualitySub'),
  ('qs1'),('qs2'),('qs3'),('qs4'),('qs5'),
  ('step1Title'),('step1Desc'),('step2Title'),('step2Desc'),
  ('step3Title'),('step3Desc'),('step4Title'),('step4Desc'),
  ('why1Title'),('why1Desc'),('why2Title'),('why2Desc'),
  ('why3Title'),('why3Desc'),('why4Title'),('why4Desc')
) AS t(k) ON t.k = s.key
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = now();


-- ── 3. 删除只属于 About 的 20 个裸键 ──────────────────────────────
-- 这些键前台没有任何地方读了（已全仓 grep 确认），
-- 留着只会让下一次误写再次污染 setting 表。
-- why1Title…why4Desc **不在此列表** —— 首页要用。
DELETE FROM settings
WHERE key IN (
  'heroH1','heroSub','whoH2','whoP1','whoP2',
  'qualityH2','qualitySub',
  'qs1','qs2','qs3','qs4','qs5',
  'step1Title','step1Desc','step2Title','step2Desc',
  'step3Title','step3Desc','step4Title','step4Desc'
);


-- ── 4. 把首页被串写的 8 个 why* 键恢复成 12-07 之前的原文案 ──────
-- 首页「Why Choose Us」4 张卡在 12-07 之前显示的是代码里的 fallback
-- 文案（src/app/[locale]/page.tsx:142）。恢复后首页与迁移前一致。
-- 若你更想让首页沿用 12-07 那版新文案，删掉本段即可（不跑第 4 段）。
UPDATE settings SET value = 'Fully Customized',   updated_at = now() WHERE key = 'why1Title';
UPDATE settings SET value = 'Every product manufactured to your exact specifications.', updated_at = now() WHERE key = 'why1Desc';
UPDATE settings SET value = 'Premium Materials',   updated_at = now() WHERE key = 'why2Title';
UPDATE settings SET value = 'High-clarity cast and extruded acrylic options.', updated_at = now() WHERE key = 'why2Desc';
UPDATE settings SET value = 'OEM & ODM Support',  updated_at = now() WHERE key = 'why3Title';
UPDATE settings SET value = 'Custom manufacturing for your brand requirements.', updated_at = now() WHERE key = 'why3Desc';
UPDATE settings SET value = 'Worldwide Delivery', updated_at = now() WHERE key = 'why4Title';
UPDATE settings SET value = 'Export-ready packaging to over 30 countries.', updated_at = now() WHERE key = 'why4Desc';


-- ── 5. 验证 ────────────────────────────────────────────────────────
-- 5.1 应该有 30 个 about* 键（28 个文本 + aboutHeroImg + aboutWhoImg）
SELECT count(*) AS about_key_count
FROM settings WHERE key LIKE 'about%';

-- 5.2 每个 about* 键都应有内容（空值 = 迁移失败）
SELECT key, left(value, 60) AS value
FROM settings
WHERE key LIKE 'about%'
ORDER BY key;

-- 5.3 20 个 About 专用裸键应已删除 → 返回 0 行
SELECT key FROM settings
WHERE key IN (
  'heroH1','heroSub','whoH2','whoP1','whoP2',
  'qualityH2','qualitySub',
  'qs1','qs2','qs3','qs4','qs5',
  'step1Title','step1Desc','step2Title','step2Desc',
  'step3Title','step3Desc','step4Title','step4Desc'
);

-- 5.4 首页 8 个 why* 键应已恢复成 fallback 文案
SELECT key, value FROM settings
WHERE key IN (
  'why1Title','why1Desc','why2Title','why2Desc',
  'why3Title','why3Desc','why4Title','why4Desc'
) ORDER BY key;


-- ── 6. 回滚 ────────────────────────────────────────────────────────
-- 把裸键原值写回，并删掉本脚本新建的 about* 文本键。
-- -- 6.1 恢复被删的 20 个裸键
-- INSERT INTO settings (key, value, created_at, updated_at)
-- SELECT key, value, created_at, updated_at FROM settings_backup_about_20261208
-- WHERE key IN (
--   'heroH1','heroSub','whoH2','whoP1','whoP2',
--   'qualityH2','qualitySub',
--   'qs1','qs2','qs3','qs4','qs5',
--   'step1Title','step1Desc','step2Title','step2Desc',
--   'step3Title','step3Desc','step4Title','step4Desc'
-- )
-- ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
--
-- -- 6.2 恢复首页 8 个 why* 键（12-07 之后的值）
-- INSERT INTO settings (key, value, created_at, updated_at)
-- SELECT key, value, created_at, updated_at FROM settings_backup_about_20261208
-- WHERE key IN (
--   'why1Title','why1Desc','why2Title','why2Desc',
--   'why3Title','why3Desc','why4Title','why4Desc'
-- )
-- ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
--
-- -- 6.3 删除本脚本新建的 about* 文本键（图片键保留）
-- DELETE FROM settings WHERE key IN (
--   'aboutHeroH1','aboutHeroSub','aboutWhoH2','aboutWhoP1','aboutWhoP2',
--   'aboutQualityH2','aboutQualitySub',
--   'aboutQs1','aboutQs2','aboutQs3','aboutQs4','aboutQs5',
--   'aboutStep1Title','aboutStep1Desc','aboutStep2Title','aboutStep2Desc',
--   'aboutStep3Title','aboutStep3Desc','aboutStep4Title','aboutStep4Desc',
--   'aboutWhy1Title','aboutWhy1Desc','aboutWhy2Title','aboutWhy2Desc',
--   'aboutWhy3Title','aboutWhy3Desc','aboutWhy4Title','aboutWhy4Desc'
-- );
