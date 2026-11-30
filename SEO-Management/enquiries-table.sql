-- ═══════════════════════════════════════════════════════════════════════════
-- 询盘持久化存储 —— Supabase enquiries 表迁移脚本
-- 生成日期：2026-11-30
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 覆盖内容：
--   阶段 0  备份（必跑）
--   阶段 1  建表 + RLS + 索引
--   阶段 2  验证查询
--   阶段 3  通知地址设置（enquiryNotifyEmails）
--   回滚    见文件末尾
--
-- ⚠️ 为什么必须跑这个脚本：
--    站点原来把询盘「只」存成发往 info@maxcustomacrylics.com 的一封邮件。
--    而 maxcustomacrylics.com **没有 MX 记录**（权威 NS 直接回答
--    NOERROR + 0 answers + SOA = 权威 NODATA，不是 NXDOMAIN），
--    按 RFC 5321 §5.1 会退回 A 记录（Vercel 76.76.21.21），
--    该地址 :25 不通 → **任何邮件都投不进来**。
--    所以每一条询盘都在「表单显示成功、邮件被丢弃」的状态下丢掉了。
--
--    跑完这个脚本后，询盘会先写进数据库（enquiries 表），
--    再去发邮件通知。后台 /en/admin/enquiries 里能看到全部询盘，
--    邮件只是副本，邮件不通也不丢线索。
--
-- ⚠️ 表结构（权威来源：supabase/schema.sql 同步更新）
--      enquiries ( id BIGSERIAL PRIMARY KEY,
--                  source TEXT, name TEXT, email TEXT, company TEXT,
--                  phone TEXT, message TEXT, product_interest TEXT,
--                  product_slug TEXT, specs JSONB, quote JSONB,
--                  drawing_name TEXT, drawing_path TEXT,
--                  email_delivered BOOLEAN, email_error TEXT,
--                  status TEXT, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ )
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    Supabase 的 Run 是一个事务：中途任何一句报错就整体回滚。
--
-- ⚠️ 未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 记录当前询盘数量（这个表此前不存在，本句必然返回 0 行，不报错）
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema = 'public' AND table_name = 'enquiries') THEN
    EXECUTE 'CREATE TABLE IF NOT EXISTS seo_backup_enquiries_20261130 AS SELECT * FROM enquiries';
    RAISE NOTICE 'backup created';
  ELSE
    RAISE NOTICE 'enquiries table does not exist yet - nothing to back up';
  END IF;
END $$;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：建表 + RLS + 索引
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS enquiries (
  id                BIGSERIAL PRIMARY KEY,
  source            TEXT NOT NULL DEFAULT 'contact',   -- 'contact' | 'quote'
  name              TEXT NOT NULL DEFAULT '',
  email             TEXT NOT NULL DEFAULT '',
  company           TEXT NOT NULL DEFAULT '',
  phone             TEXT NOT NULL DEFAULT '',
  message           TEXT NOT NULL DEFAULT '',
  product_interest  TEXT NOT NULL DEFAULT '',
  product_slug      TEXT NOT NULL DEFAULT '',
  specs             JSONB NOT NULL DEFAULT '{}'::jsonb,
  quote             JSONB NOT NULL DEFAULT '{}'::jsonb,
  drawing_name      TEXT NOT NULL DEFAULT '',
  drawing_path      TEXT NOT NULL DEFAULT '',
  email_delivered   BOOLEAN NOT NULL DEFAULT false,
  email_error       TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'new',       -- 'new' | 'read' | 'handled'
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS：询盘含客户姓名/邮箱/电话，不能像其他表那样开 "Allow all"。
-- 这里的读与写都走服务端 service_role 客户端（自动绕过 RLS），
-- 公开的 anon key 读不到询盘表。
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

-- 索引：后台列表按时间倒序取数
CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries (status);


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：验证查询
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 表存在且列齐全（应返回 1 行，column_count = 17）
SELECT
  'enquiries' AS table_name,
  count(*)   AS column_count
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name   = 'enquiries';

-- 2.2 RLS 已开启（rowsecurity 必须是 true）
SELECT relname, relrowsecurity
FROM pg_class
WHERE relname = 'enquiries';

-- 2.3 询盘行数（建完是 0）
SELECT count(*) AS enquiry_rows FROM enquiries;

-- 2.4 最近 10 条（跑完这个脚本、并在网站上提交一次询盘后再看，
--     应该能看到刚提交的那条，且 email_delivered 反映邮件是否送达）
SELECT id, source, name, email, email_delivered, status, created_at
FROM enquiries
ORDER BY created_at DESC
LIMIT 10;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 3：通知地址
-- ═══════════════════════════════════════════════════════════════════════════
--
-- 询盘通知邮件发到哪里。可以写多个地址（逗号分隔），每个地址各发一封，
-- 某个地址投不出去不会影响其它地址。
--
-- ⚠️ 重要：maxcustomacrylics.com 现在没有 MX 记录，
--    发给 info@maxcustomacrylics.com 的邮件**必然被丢弃**。
--    在 Spaceship 补上 MX 记录之前，下面先放两个地址：
--      · maxcustomacrylics@gmail.com —— 真的有 MX 记录，立刻能收到
--      · info@maxcustomacrylics.com —— 品牌地址，MX 补好后自动生效
--    两个地址各发一封（互不影响），任意一个收到就算投递成功。
--    MX 补好之后，把这一行改回只剩 info@maxcustomacrylics.com 即可，
--    代码不需要再动。也可以直接在 /en/admin/settings 的
--    「Enquiry Notification Address」里改，不用跑 SQL。
--
-- key 是主键 → 用 UPSERT，不能用纯 UPDATE。

INSERT INTO settings (key, value, updated_at)
VALUES (
  'enquiryNotifyEmails',
  'info@maxcustomacrylics.com,maxcustomacrylics@gmail.com',
  now()
)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = EXCLUDED.updated_at;

-- 验证
SELECT key, value FROM settings WHERE key = 'enquiryNotifyEmails';


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
-- ═══════════════════════════════════════════════════════════════════════════
--
-- DROP TABLE IF EXISTS enquiries;
-- DROP INDEX IF EXISTS enquiries_created_at_idx;
-- DROP INDEX IF EXISTS enquiries_status_idx;
-- DELETE FROM settings WHERE key = 'enquiryNotifyEmails';
-- DROP TABLE IF EXISTS seo_backup_enquiries_20261130;
