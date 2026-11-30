-- ═══════════════════════════════════════════════════════════════════════════
-- 真实工商联系方式 —— Supabase settings 表迁移脚本
-- 生成日期：2026-11-30
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 覆盖内容：
--   阶段 0  备份（必跑）
--   阶段 1  写入真实地址 / 邮箱 / 电话 / WhatsApp
--   阶段 2  验证查询
--   回滚    见文件末尾
--
-- ⚠️ 为什么必须跑这个脚本（而不是只在代码里改默认值）：
--    `getSettings()` 的合并顺序是「代码默认值 → Supabase settings 表 → 本地
--    settings.json」。Vercel 上 DATA_DIR=/tmp/data，冷启动时该文件不存在，
--    所以**线上真正生效的是数据库里的 settings 行**，代码里的兜底值只是
--    本地开发用。数据库不更新，部署后线上仍显示旧地址。
--
--    另外 `/en/admin` 的保存走 `getSupabaseWriteKey()`，而 `.env.local` 里的
--    SUPABASE_SERVICE_ROLE_KEY 目前是占位符（见 CLAUDE.md「待办 2」），
--    后台保存会静默失败 —— 所以只能靠这个 SQL。
--
-- ⚠️ 表结构（权威来源：supabase/schema.sql）
--      settings ( key TEXT PRIMARY KEY, value TEXT NOT NULL,
--                  created_at TIMESTAMPTZ DEFAULT now(),
--                  updated_at TIMESTAMPTZ DEFAULT now() )
--    → key 是主键，所以用 INSERT ... ON CONFLICT (key) DO UPDATE（UPSERT），
--      不存在的 key 也能写入。**不能用纯 UPDATE**：2026-11-30 实测库里
--      根本没有 'address' 这一行（地址当时走的是代码兜底值），
--      纯 UPDATE 会影响 0 行、静默什么都没发生。
--    → value 是 TEXT，不是 JSONB，不需要 ::jsonb 转换。
--    → created_at 有 DEFAULT now()，插入时不用显式给。
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    Supabase 的 Run 是**一个事务**：中途任何一句报错就整体回滚，
--    不会出现「改了一半」的状态。
--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。
--
-- 数据来源：用户于 2026-11-30 提供
--   注册地址（中文）：安徽省合肥市蜀山区蜀山经济开发区汶水路1201号
--                     电子商务产业园三期2号楼4层403号
--   邮政编码：230061
--   运营地址与注册地址相同
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 整表快照
CREATE TABLE IF NOT EXISTS seo_backup_settings_20261130 AS SELECT * FROM settings;

-- 0.2 确认备份行数与源表一致（两个数字必须相等）
SELECT 'settings' AS t,
       (SELECT count(*) FROM settings)                     AS 源表,
       (SELECT count(*) FROM seo_backup_settings_20261130) AS 备份;

-- 0.3 单独备份本次会被改动的行，便于逐行比对与回滚
CREATE TABLE IF NOT EXISTS seo_backup_settings_touched_20261130 AS
  SELECT * FROM settings
  WHERE key IN ('address', 'email', 'phone', 'whatsapp');

SELECT key, value FROM seo_backup_settings_touched_20261130 ORDER BY key;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：写入真实联系方式
-- ═══════════════════════════════════════════════════════════════════════════
--
-- 全部用 UPSERT：有行就更新，没行就插入。可重复执行。

-- 1.1 注册地址（英文渲染）
--     中文原文：安徽省合肥市蜀山区蜀山经济开发区汶水路1201号
--               电子商务产业园三期2号楼4层403号
--     ⚠️ 末段「Hefei, Anhui 230061, China」的语序不能改：
--        src/lib/schema.ts 靠尾段的 "<Region> <Postcode>" 拆出
--        addressLocality / addressRegion / postalCode。
INSERT INTO settings (key, value, updated_at)
VALUES ('address',
        'Room 403, Floor 4, Building 2, Phase 3 E-Commerce Industry Park, No. 1201 Wenshui Road, Shushan Economic Development Zone, Shushan District, Hefei, Anhui 230061, China',
        now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value, updated_at = now();

-- 1.2 邮箱：库里原本是 maxcustomacrylics@gmail.com，而页面页脚写的是
--     info@maxcustomacrylics.com —— 同一个站点两个邮箱，削弱实体信号。
INSERT INTO settings (key, value, updated_at)
VALUES ('email', 'info@maxcustomacrylics.com', now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value, updated_at = now();

-- 1.3 电话（库里已是这个值，UPSERT 不会报错）
INSERT INTO settings (key, value, updated_at)
VALUES ('phone', '+86 178-5692-9026', now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value, updated_at = now();

-- 1.4 WhatsApp（无 + 号、无空格，tel: 链接要用）
INSERT INTO settings (key, value, updated_at)
VALUES ('whatsapp', '8617856929026', now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value, updated_at = now();


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：验证查询
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 这 5 个 key 的最终值
--     address 必须非空（之前库里根本没这一行）
SELECT key, value, updated_at
  FROM settings
 WHERE key IN ('address', 'email', 'phone', 'whatsapp', 'companyName')
 ORDER BY key;

-- 2.2 不应再有旧品牌域名 / 占位号码 / 占位地址残留（预期返回 0 行）
SELECT key, value
  FROM settings
 WHERE value ILIKE '%acrylicb2b.com%'
    OR value LIKE '%138-0000-0000%'
    OR value LIKE '%8613800000000%'
    OR value LIKE '%john@company.com%'
    OR value ILIKE '%industrial avenue%'
    OR value ILIKE '%maxcustomacrylics@gmail.com%'
    OR value ILIKE '%guangzhou%';


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
-- ═══════════════════════════════════════════════════════════════════════════
--
-- 恢复被改动的已有行（address 是新插入的，回滚需要另外删掉）：
-- -- UPDATE settings s
-- --    SET value = b.value, updated_at = now()
-- --   FROM seo_backup_settings_touched_20261130 b
-- --  WHERE s.key = b.key;
-- -- DELETE FROM settings WHERE key = 'address'
-- --   AND key NOT IN (SELECT key FROM seo_backup_settings_touched_20261130);
--
-- 恢复整表（更彻底，但会一并回滚此后的其他改动）：
-- -- TRUNCATE settings;
-- -- INSERT INTO settings SELECT * FROM seo_backup_settings_20261130;
--
-- ⚠️ 回滚后必须重新部署前端，否则代码默认值与数据库值又会不一致。
-- ═══════════════════════════════════════════════════════════════════════════
