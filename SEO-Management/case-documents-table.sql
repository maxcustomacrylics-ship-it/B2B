-- ═══════════════════════════════════════════════════════════════════════════
-- 项目页长文内容 —— Supabase case_documents 表迁移脚本
-- 生成日期：2026-12-01
-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）
--
-- 覆盖内容：
--   阶段 0  备份（必跑）
--   阶段 1  建表 + RLS + 索引 + 触发器
--   阶段 2  验证查询
--   回滚    见文件末尾
--
-- ⚠️ 为什么需要这张表：
--    案例页（/en/projects/{slug}）的正文一直放在仓库文件
--    src/data/case-details.json 里，由 mergeCaseDetails() 覆盖到数据库行上。
--    Vercel 的文件系统是只读的，后台保存根本写不回这个文件 ——
--    也就是说后台「编辑案例」至今只能改到 9 个数据库字段，正文改不了。
--
--    这张表把长文内容搬进数据库：
--      content JSONB —— 正文各段、参数表、内链列表、各段显示开关
--      image   TEXT  —— 后台上传的主图（单独一列，列表页只取这一列，
--                        不必把整份 JSONB 拉到每个页面）
--
-- ⚠️ 表结构（权威来源：supabase/schema.sql 同步更新）
--      case_documents ( slug TEXT PRIMARY KEY,
--                       content JSONB NOT NULL DEFAULT '{}'::jsonb,
--                       image TEXT,
--                       created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ )
--
-- ⚠️ 不建外键：case_documents 里的行按 slug 对应 case_studies.slug，
--    后台建案例时是「先写文档、后写行」，中途失败会留下一个没有对应
--    案例的孤儿文档行 —— 渲染时按 slug 匹配，孤儿行不产生任何输出。
--
-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。
--    Supabase 的 Run 是一个事务：中途任何一句报错就整体回滚。
--
-- ⚠️ 未在任何环境执行过（按约定不直接改生产数据）。
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 0：备份（必跑）
-- ═══════════════════════════════════════════════════════════════════════════

-- 0.1 记录当前表状态（这个表此前不存在，本句必然返回 0 行，不报错）
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema = 'public' AND table_name = 'case_documents') THEN
    EXECUTE 'CREATE TABLE IF NOT EXISTS seo_backup_case_documents_20261201 AS SELECT * FROM case_documents';
    RAISE NOTICE 'backup created';
  ELSE
    RAISE NOTICE 'case_documents table does not exist yet - nothing to back up';
  END IF;
END $$;

-- 0.2 记下现有案例行数量，跑完之后对一下
SELECT count(*) AS case_studies_rows_before FROM case_studies;


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 1：建表 + RLS + 索引
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS case_documents (
  slug       TEXT PRIMARY KEY,
  content    JSONB NOT NULL DEFAULT '{}'::jsonb,
  image      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE case_documents IS
  'Long-form project (case study) page content, edited from /en/admin/cases/[slug]. '
  'content holds the narrative sections, the manufacturing parameter table, the '
  'internal-link lists and the per-section show/hide flags; image holds an '
  'uploaded hero image.';

-- 1.2 RLS 打开，只允许匿名只读。
--    后台写入走 service_role（绕过 RLS），前台渲染走 anon（需要 SELECT）。
--    策略措辞与 products / services / case_studies 等表保持一致。
ALTER TABLE case_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read" ON case_documents;
CREATE POLICY "Public read" ON case_documents FOR SELECT USING (true);

-- 1.4 updated_at 自动刷新
CREATE OR REPLACE FUNCTION touch_case_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS case_documents_touch_updated_at ON case_documents;
CREATE TRIGGER case_documents_touch_updated_at
  BEFORE UPDATE ON case_documents
  FOR EACH ROW
  EXECUTE FUNCTION touch_case_documents_updated_at();


-- ═══════════════════════════════════════════════════════════════════════════
-- 阶段 2：验证查询
-- ═══════════════════════════════════════════════════════════════════════════

-- 2.1 表存在、列齐全
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'case_documents'
 ORDER BY ordinal_position;

-- 2.2 RLS 策略只有一条 Public read（不应有 Allow all）
SELECT policyname, cmd, roles FROM pg_policies
 WHERE schemaname = 'public' AND tablename = 'case_documents';

-- 2.3 行数（跑完应该是 0 行 —— 现有 6 个案例的正文仍在
--     src/data/case-details.json 里，后台第一次保存某个案例时才写入这一行）
SELECT count(*) AS case_documents_rows FROM case_documents;

-- 2.4 案例行数量没有变化
SELECT count(*) AS case_studies_rows_after FROM case_studies;


-- ═══════════════════════════════════════════════════════════════════════════
-- 回滚
-- ═══════════════════════════════════════════════════════════════════════════
--
--   DROP TABLE IF EXISTS case_documents;
--   DROP FUNCTION IF EXISTS touch_case_documents_updated_at();
--
-- 备份表（如果阶段 0 建过）可以单独删：
--   DROP TABLE IF EXISTS seo_backup_case_documents_20261201;
--
-- 删表后后台会退回「只读」模式：正文重新从 src/data/case-details.json 读，
-- 后台保存正文会明确报错（提示本脚本未执行），不会静默丢数据。
-- ═══════════════════════════════════════════════════════════════════════════
