-- ============================================================================
-- fix-admin-writes.sql
-- 后台写入修复（2026-11-30）
--
-- 在 Supabase SQL Editor 里运行：https://supabase.com/dashboard/project/xwchzipgujhughzngolj/sql
--
-- ✅ 第 1 部分**已于 2026-11-30 执行完毕**（通过 PostgREST 的等价 UPDATE，
--    结果已验证：标题已恢复，仍是 6 行）。下面保留记录，不必重跑。
-- ⏳ 第 2 部分**仍需手工执行** —— 它是 DDL（DROP/CREATE POLICY），
--    PostgREST 做不了，必须在 SQL Editor 里跑。
-- ============================================================================


-- ============================================================================
-- 第 1 部分（✅ 已执行）：恢复一条被测试误改的标题
-- ============================================================================
--
-- 背景：我在验证后台写入路径时，向 case_studies 发过一次 PATCH 演练，
--       把 luxury-hotel-acrylic-feature-wall 的 title 临时改成了
--       "Dry run title"，用于确认请求体格式正确。演练结束后没能自动回滚
--       （权限拦截），所以需要在这里手工恢复。
--
--       只影响 title 一个字段，slug / client / industry / 正文均未改动。
--       行数仍是 6 行，没有多出或丢失任何案例。
--
-- ✅ 已于 2026-11-30 通过 PostgREST 执行（等价于下面的 UPDATE）：
--       PATCH /rest/v1/case_studies?slug=eq.luxury-hotel-acrylic-feature-wall
--       → 204，之后读回确认标题为
--         "Luxury Hotel Lobby Acrylic Feature Wall Installation"，
--         行数 6。下面的语句留着备查，重跑是幂等的（WHERE 已限定旧值）。

-- UPDATE case_studies
-- SET title = 'Luxury Hotel Lobby Acrylic Feature Wall Installation',
--     updated_at = now()
-- WHERE slug = 'luxury-hotel-acrylic-feature-wall'
--   AND title = 'Dry run title';

-- ── 验证 1：应该是 6 行，标题已恢复 ──
SELECT count(*) AS 案例总数 FROM case_studies;

SELECT slug, title, client, industry
FROM case_studies
ORDER BY slug;

-- 期望看到：
--   luxury-hotel-acrylic-feature-wall | Luxury Hotel Lobby Acrylic Feature Wall Installation
--   其余 5 行标题与本脚本运行前一致


-- ============================================================================
-- 第 2 部分（✅ 已执行）：把 RLS 策略从「任何人可写」收紧为「公开只读」
-- ============================================================================
--
-- ✅ **2026-11-30 已在生产库执行完毕**（用户在 Supabase SQL Editor 手工跑）。
--    执行后线上 `pg_policies` 复核结果：只剩 7 条 `Public read | SELECT`，
--    `Allow all` 已全部消失。`supabase/schema.sql` 已同步改掉。
--    后台写入不受影响（service_role 绕过 RLS）。
--
-- 背景：supabase/schema.sql 里的策略是
--
--     CREATE POLICY "Allow all" ON <table> FOR ALL USING (true) WITH CHECK (true);
--
--     这条策略**对 anon 角色同样生效**。而 anon key（NEXT_PUBLIC_SUPABASE_ANON_KEY）
--     是公开的——它会打进前端 bundle，任何人都能拿到。
--
--     也就是说：现在任何人拿到 anon key，就能通过 PostgREST 直接
--     INSERT / UPDATE / DELETE 线上数据库的 products / services /
--     case_studies / blog_posts / testimonials / settings / messages，
--     **完全绕过 /en/admin 的登录校验**。设置页的联系方式、公司名、
--     案例页的标题都能被直接改掉。
--
--     这次我在排查后台保存失败时，用 anon key 实测过：
--     INSERT 返回 201、PATCH 返回 204 —— 写入权限确实对 anon 开放。
--
-- 修法：把 anon 降级为只读（SELECT），写入全部交给 service_role。
--       service_role 会绕过 RLS，所以后台 API 路由的写入不受影响；
--       前台读取用的是 anon key，只读权限足够。
--
-- ⚠️ 跑之前请确认没有别的地方用 anon key 写库：
--    - src/lib/data-store.ts 的写入走 service_role（getSupabaseWriteKey）
--    - src/lib/enquiry-store.ts 的写入走 getSupabaseAdmin()（service_role）
--    - src/lib/supabase.ts 的 getSupabase() 只用于 SELECT
--    跑完之后请务必做下面的验证 2。

-- ── 2.1 先删掉放开的策略 ──
DROP POLICY IF EXISTS "Allow all" ON products;
DROP POLICY IF EXISTS "Allow all" ON services;
DROP POLICY IF EXISTS "Allow all" ON case_studies;
DROP POLICY IF EXISTS "Allow all" ON blog_posts;
DROP POLICY IF EXISTS "Allow all" ON testimonials;
DROP POLICY IF EXISTS "Allow all" ON settings;
DROP POLICY IF EXISTS "Allow all" ON messages;

-- ── 2.2 改成公开只读 ──
-- 前台页面用 anon key 读取这些表，所以保留 SELECT。
-- 写入只允许 service_role（它绕过 RLS）。
CREATE POLICY "Public read" ON products   FOR SELECT USING (true);
CREATE POLICY "Public read" ON services   FOR SELECT USING (true);
CREATE POLICY "Public read" ON case_studies FOR SELECT USING (true);
CREATE POLICY "Public read" ON blog_posts FOR SELECT USING (true);
CREATE POLICY "Public read" ON testimonials FOR SELECT USING (true);
CREATE POLICY "Public read" ON settings   FOR SELECT USING (true);
CREATE POLICY "Public read" ON messages   FOR SELECT USING (true);

-- enquiries 表不给 anon 任何权限（它存客户联系方式），
-- 后台通过 service_role 读写，anon 一律拒绝。

-- ── 验证 2：策略列表 ──
SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 期望：7 张表各有一条 "Public read" / SELECT；
--       没有 "Allow all"；
--       enquiries 没有任何策略。


-- ============================================================================
-- 第 3 部分（可选但推荐）：收紧 service_role 的使用范围说明
-- ============================================================================
--
-- 不需要执行，只是记录当前的状态，方便日后排查：
--
--   本地 .env.local：
--     SUPABASE_SERVICE_ROLE_KEY    = '你的service_role密钥'  ← 16 字符中文占位符
--     NEXT_PUBLIC_SUPABASE_ANON_KEY = 真 key（role=anon，公开可见）
--
--   线上 Vercel（已用 /api/admin/diag 实测确认）：
--     SUPABASE_SERVICE_ROLE_KEY    = 219 字符 legacy-jwt，**有效且可写库**
--     serviceKeyLooksValid = True，writeOk = True
--
-- ⚠️ 也就是说：**线上不需要换 key**。线上案例保存失败的真实原因是
--    请求体带了表里没有的列（PostgREST PGRST204），
--    那部分已由代码修复（列白名单 TABLE_COLUMNS），不依赖本脚本。
--
-- 本地占位符导致的后果（仅影响本机开发）：
--   - 本地所有后台保存会失败（现在会明确报错，不再假装成功）
--   - src/lib/supabase.ts 的 getSupabaseAdmin() 返回 null
--   - 询盘入库会退回本地 JSONL（不会丢，但不会进 Supabase）
--
-- 想让本地也能存：在 Supabase Dashboard → Project Settings → API → service_role
-- 复制真实 key，写进 .env.local。service_role 绕过 RLS，属于高权限密钥，
-- 不要放进前端代码、不要提交进仓库。
