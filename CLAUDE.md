@AGENTS.md
@SEO-RULES.md

## Project

Max Custom Acrylics — 海外 B2B 亚克力定制制造独立站。
Next.js 14 App Router + TypeScript + Tailwind + next-intl（`/en` 强制前缀）+ Supabase + Vercel。

## SEO 工作方式

- 改任何页面的 SEO 内容或内链前，先读 `SEO-RULES.md`
- 内链改动必须在 `SEO-Management/internal-link-approved.md` 登记后才执行
- 每次 SEO 改动后更新 `SEO-Management/seo-change-log.md`
- 不得自动部署、不得自动发送邮件、不得自动提交外链

## SEO Skills

已安装 5 个开源 SEO Skill（来源：`github.com/younesbenallal/seo-skills`，MIT）。Claude Code 原生识别，
在输入框打 `/seo-context` 等即可调用。

**安装位置（两处，内容逐字节一致）**：

| 位置 | 作用 |
|---|---|
| `C:\Users\82169\.claude\skills\`（用户级） | **生效的关键副本** —— 任何工作目录下都能加载 |
| `.claude/skills/`（项目级，本仓库内） | 随仓库分发，保证换机器/换人时依赖齐全 |

⚠️ **两处都装的原因**：VSCode 扩展的工作区根目录曾是 `C:\Users\82169`（项目目录的上一级），
而 Claude Code 的**项目级** skill 只从「会话启动时的 cwd」下的 `.claude/skills/` 读取 ——
从父目录启动时 `project=[]`，项目级 skill 全部不加载。装到用户级后与 cwd 无关，任何位置都能用。

> **实测（2026-11-29）**：
> - 从 `acrylic-b2b` 启动 → `Loaded 16 unique skills (user: 8, project: 8)`
> - 从 `C:\Users\82169` 启动 → `Loaded 8 unique skills (user: 8, project: 0)`
>
> **副作用**：从 `acrylic-b2b` 目录启动时，同名 skill 会在斜杠菜单里出现两次
> （菜单里带 `acrylic-b2b:` 前缀的是项目级那一份，不带前缀的是用户级那一份）。
> 内容一致，功能无影响。若要去重，删掉项目级那一份即可（需确认）。
>
> **改 Skill 时记得两边都改**，否则会出现版本漂移。
> `docs/` 目录被各 SKILL.md 用 `../docs/credentials-and-tooling.md` 相对引用，
> 必须与 skill 目录同级 —— 复制时别漏。


共享依赖在 `.claude/skills/docs/credentials-and-tooling.md`。

**未安装（有意排除）**：`backlink-buying`（付费外链市场，违反「不得购买外链」边界）。

### Skill 来源对照

| Skill | 来源 | 许可 | 安装位置 | 功能 | 触发场景 |
|---|---|---|---|---|---|
| `seo-context` | **开源** — `github.com/younesbenallal/seo-skills` | MIT | 两处 | 建立/更新 `.seo-context.md` 项目上下文 | 任何 SEO 任务开始前先跑一次 |
| `technical-audit` | **开源** — `github.com/younesbenallal/seo-skills` | MIT | 两处 | 技术 SEO 体检，产出优先级 HTML 报告 | "做技术 SEO 体检""为什么没收录" |
| `internal-linking` | **开源** — `github.com/younesbenallal/seo-skills` | MIT | 两处 | 内链审计 + 执行已批准改动 | "检查内链""加内链""相关产品" |
| `linking-opportunities` | **开源** — `github.com/younesbenallal/seo-skills` | MIT | 两处 | 在外部站点找外链机会 | "还能加哪些内链""哪里缺链接" |
| `backlink-outreach` | **开源** — `github.com/younesbenallal/seo-skills` | MIT | 两处 | 找并起草外联邮件（**不发送**） | "找外链机会""外联邮件" |
| `keyword-research` | **开源**（本项目**已本地适配**）— `github.com/aaron-he-zhu/aaron-marketing-skills` | Apache-2.0 | 两处 | 种子词深度研究：意图分类、难度分档、主题聚类、内容日历 | "挖词""搜什么词""研究关键词" |
| `keyword-cluster` | **本项目自建** | — | 两处 | 把既有词表按意图/主题聚类、映射到页面、检测簇内重复 | "把词聚成簇""映射到页面" |
| `acrylic-competitor-analysis` | **本项目自建** | — | 两处 | 竞品类型验证 + 站点结构抓取 + 四市场免费挖词 + URL 级意图匹配 + 蚕食检测 + 关键词缺口 + 优先布局清单 | "分析竞品""竞品词""关键词缺口""对标同行" |

> ✅ 2026-11-29 起，**8 个 skill 全部装在用户级** `C:\Users\82169\.claude\skills\`，
> 从任何目录启动都能加载。
> 此前 `keyword-research` / `keyword-cluster` 只在项目级，从父目录
> `C:\Users\82169` 启动时 `project=[]` → 斜杠菜单里看不到这两个（已修复）。
>
> ⚠️ `acrylic-competitor-analysis` 两份内容**目前不一致**：用户级是旧版（缺「标准执行管线」章节），
> 项目级是新版。改这个 skill 时请同步两边。
>
> ✅ 2026-11-30 已就本轮 industries 下线的改动同步过两边
> （`SKILL.md`、`scripts/build_reports.py`、`scripts/crawl_our_site.py`、
> `references/output-templates.md` —— 逐字节一致）。
> 但「标准执行管线」那一节的整体版本差**仍未消除**，下次改这个 skill 时一并处理。

#### `keyword-research` 的本地适配（重要）

上游原版随插件分发，**本项目没有插件根目录**，其全部脚本依赖（`${CLAUDE_PLUGIN_ROOT}/scripts/connectors/*`）
都不存在，直接调用必然失败。因此：

| 路径 | 状态 |
|---|---|
| `.claude/skills/_upstream/keyword-research/` | **上游原件，逐字节保留**（SKILL.md + 5 份 references），供对照溯源，**不直接调用** |
| `.claude/skills/keyword-research/SKILL.md` | 本项目**适配版**（version `20.2.0-local.1`），顶部有完整《适配说明》表 |
| `.claude/skills/keyword-research/scripts/connectors/suggest.py` | **自包含**重写的 autocomplete 连接器（Google 优先 / Bing 降级，自动探测） |
| `.claude/skills/keyword-research/references/skill-contract.md` | 交接契约（Handoff Summary + 保存结果模板） |
| `.claude/skills/keyword-research/references/connectors.md` | 各连接器的**真实可用状态**与硬约束 |

适配要点：上游的 `Volume×Intent/Difficulty` 打分公式依赖搜索量，本项目无搜索量来源，
故统一改用四维评分（采购价值/意图强度/业务相关性/竞争可切入度）。
上游引用但本项目不存在的 skill（cannibalization / content-brief / internal-links / meta-optimizer）
已在 `keyword-cluster/SKILL.md` 附录里映射到实际存在的 skill 或标注为「无」。

**无法实现的功能已显式标注，不假装执行**：
SERP 相关搜索、PAA、搜索量、KD、CPC、真实排名 —— 一律不可用，输出 `Unknown`。

### 三个关键词 Skill 的职责边界（避免功能重复）

| Skill | 层级 | 输入 | 输出 | 不做什么 |
|---|---|---|---|---|
| `keyword-research` | 横向 | 主题 / 种子词 | 意图分类、难度分档、机会分档、内容日历 | 不做竞品相对比对 |
| `keyword-cluster` | 下游 | 既有词表（CSV/JSON/粘贴） | 主题簇、页面映射、簇内重复检测 | 不挖新词、不做竞品比对 |
| `acrylic-competitor-analysis` | 竞品相对 | 竞品域名 | 竞品画像、词池、关键词缺口、优先布局清单 | 不做单主题深度研究、不做主题聚类 |

调用顺序：`seo-context` → `acrylic-competitor-analysis` →（需要时）`keyword-research` / `keyword-cluster` → `internal-linking`。

### `acrylic-competitor-analysis` 产出目录

`SEO-Management/{competitor-analysis,keyword-research,keyword-gap,keyword-opportunities}/`

该 skill **只产出文档与 CSV**：不改网站代码、不发布内容、不接付费 SEO API，搜索量/KD/CPC/排名一律标 `Unknown`。
全部 CSV 字段规范见 `.claude/skills/acrylic-competitor-analysis/references/csv-schema.md`（Schema A/B/C/D，表头统一、可合并分析）。

**配套脚本**（`.claude/skills/acrylic-competitor-analysis/scripts/`）：

| 脚本 | 作用 |
|---|---|
| `crawl_competitor.py` | 竞品站点抓取（robots.txt 感知、≥1s 延迟、sitemap 递归） |
| `analyze_crawl.py` | 抓取结果分类（去 hreflang 语言前缀，识别 EN 页面） |
| `verify_type.py` | 竞品类型真实性验证（Manufacturer/Supplier/Distributor/Retailer/Marketplace） |
| `harvest_keywords.py` | 词池采集（竞品站 slug/title/H1 + Bing autocomplete） |
| `curate_keywords.py` | 词池策展与四维评分（意图分类、家族配额、证据置信度门槛） |
| `crawl_our_site.py` | **我们自己的**页面抓取，实测 title/H1/正文词数 |
| `build_reports.py` | 生成 Schema A/B/C/D 四套 CSV |
| `build_profiles.py` | 生成竞品画像 + 缺口报告 + 机会清单三份 Markdown |
| `validate_csv.py` | CSV 机械校验（表头逐字节、BOM/CRLF、枚举、Unknown 规则），**有 FAIL 不得交付** |

**各 Skill 配套的本项目资料**（人工维护，非 Skill 的一部分）：

| 文件 | 内容 |
|---|---|
| `SEO-Management/website-architecture.md` | 站点架构、技术栈、信息架构、数据来源 |
| `SEO-Management/website-pages-inventory.md` | 全站页面清单与数量 |
| `SEO-Management/internal-link-audit.md` | 内链审计结果 |
| `SEO-Management/internal-link-approved.md` | 内链改动批准表（执行前必须查） |
| `SEO-Management/backlink-opportunities.md` | 外链机会清单 |
| `SEO-Management/backlink-outreach-emails.md` | 外联邮件模板 |
| `SEO-Management/backlink-tracking.md` | 外链追踪表 |
| `SEO-Management/seo-change-log.md` | 变更日志 |
| `.seo-context.md` | seo-context skill 维护的项目上下文 |
| `audits/technical-audit-2026-11-28/report.html` | 最近一次技术审计报告 |

## 待办

- 第一批（`bb130b9`）、第二批、第三批、第四批（博客内链质量）
  **已全部合并到 master 并部署 Vercel**（2026-11-29）。
- ⏳ **待办 1（必须由用户手动执行）**：在 Supabase SQL Editor **按顺序**跑四个脚本 ——
  1. `SEO-Management/batch2-db-migration.sql`（7 个博客 slug、1 个产品 slug、删除 lockable-box、3 条坏链接）
  2. `SEO-Management/batch3-products.sql`（104 个产品的 name / description / category）
  3. `SEO-Management/batch3-migration.sql`（6 个案例页 title/client/industry、14 篇博客 title/excerpt、
     settings 的 companyName / heroBadge / guides_data）
  4. `SEO-Management/batch4-blog-links.sql`（32 条博客正文链接纠错 —— **可选**，
     站点侧已用渲染期纠错表修好，跑它是为了让库里的正文也一致）

  前三个脚本都自带备份表、验证查询与回滚语句。**顺序不能反** —— 后两个脚本按第二批改完之后的 slug 定位行。
  第四个脚本与顺序无关（同时匹配新旧 slug，幂等）。
- ⏳ **待办 2（真实 bug，非本批范围）**：`.env.local` 里的 `SUPABASE_SERVICE_ROLE_KEY` 是
  **占位符**（16 字符中文，不是 JWT）。后果是**本地**所有后台写操作（products /
  blog_posts / case_studies / settings 的保存）都会失败 —— 换成本地真 key 即可。
  **线上不受影响**（线上 key 有效，见下）。

  > ✅ 2026-11-30 已修「静默失败」：写入不再吞错，后台保存失败会返回 500 + 明确原因
  > （`SUPABASE_SERVICE_ROLE_KEY does not look like a valid service-role key`），
  > 而不是假装「Saved」。同时修掉了两个更深的 bug：
  > ① PostgREST 拒绝带未知列的请求 —— `products` 没有 `sort` 列、`case_studies` 没有
  >    `client_type`/`sections`/`spec_table` 等 `case-details.json` 字段，
  >    即使 key 正确也会整条写入失败（现已用列白名单 `TABLE_COLUMNS` 过滤，
  >    并已对照线上 schema 逐表核验）；
  > ② 写入失败时本地 JSON 镜像不会回滚，导致两边数据漂移（现已回滚）。
  >
  > ⚠️ **线上不用换 key**：已用 `/api/admin/diag` 实测，线上 Vercel 的 key 是
  > 有效的 219 字符 JWT，`writeOk = True` —— **service_role 写线上库是通的**。
  > 线上案例保存失败的真实原因是 ①（请求体带未知列 → PGRST204），
  > **不换 key 也修不好，只有列白名单能修**（已修）。占位符只卡本地开发。
  >
  > 另见 `SEO-Management/fix-admin-writes.sql` —— 里面还修了一条我实测确认的安全问题：
  > `supabase/schema.sql` 的 RLS 策略 `Allow all FOR ALL` 对 **anon 角色同样生效**，
  > 而 anon key 是公开的（打进前端 bundle），所以任何人拿到它就能直接改线上数据库，
  > 绕过 `/en/admin` 登录校验。
  >
  > ✅ **2026-11-30 已修，线上已生效**：用户已在 Supabase SQL Editor 执行该脚本
  > 第 2 部分，把 7 张表的策略从 `Allow all FOR ALL` 改成 `Public read FOR SELECT`。
  > 线上 `pg_policies` 复核：只剩 7 条 `Public read | SELECT`，`Allow all` 已消失。
  > `supabase/schema.sql` 已同步改掉，重建库不会再把洞带回来。
  > 后台写入不受影响 —— 后台走 service_role，它绕过 RLS（实测各读取接口仍返回
  > 全部数据：6 案例 / 115 产品 / 17 博客）。
  >
  > ⚠️ **踩过的坑**：RLS 拒绝在 Postgres 里是「静默过滤行」而不是报错，
  > 所以拿 `PATCH ... WHERE 匹配 0 行` 探测权限毫无意义（放行与否都是 204）。
  > 要测权限只能用 INSERT —— 被拒时报 `new row violates row-level security policy`，
  > 且不写任何数据。**改完 RLS 别用 UPDATE/PATCH 探测。**

  （注：这只针对**本地** `.env.local`；生产环境 Vercel 上的 key 是有效的 219 字符 JWT。
  `src/lib/supabase.ts` 的 `getSupabaseAdmin()` 已加 JWT 形状校验，占位符会返回 null
  而不是创建出一个注定失败的客户端。）
- ✅ **待办 3（根因级，2026-12-01 收尾）**：`maxcustomacrylics.com` 原本**没有 MX 记录**
  → 任何发往 `info@maxcustomacrylics.com` 的邮件都会被丢弃，询盘邮件从来收不到。
  证据与修复步骤见 `SEO-Management/enquiry-delivery-dns-fix.md`：
  1. ~~**Spaceship 加 MX 记录**~~ ✅ **已加**：主机 `@` → `receive-apne1.forge.rmta.net`（优先级 10）。
     SMTP 协议层已实测 `RCPT TO <info@maxcustomacrylics.com>` 返回 `250 OK`，
     该信箱现在真的能收信了。
     ⚠️ **仍待做**：apex SPF 还没加（根域目前只有 `google-site-verification`，
     根域只能有一条 SPF TXT）—— 建议 `TXT @ v=spf1 include:amazonses.com ~all`。
  2. ~~**Supabase SQL Editor 跑 `SEO-Management/enquiries-table.sql`**~~ ✅ **2026-11-30 已执行**
     （`enquiries` 表已建好，17 列；`enquiryNotifyEmails` 已设为
     `info@maxcustomacrylics.com,maxcustomacrylics@gmail.com`）
  3. ~~`/en/admin/settings` → Contact → 通知地址~~ ✅ 已随第 2 步的 SQL 写入 settings
  代码侧已修（提交 `5600ceb`）：询盘**先入库再发信**，新增后台 `/en/admin/enquiries`
  收件箱，图纸改存 Supabase Storage（原来写 `public/uploads`，Vercel 只读 → 全部丢失）。
- ⏳ **待办 4（2026-12-01）**：**入站邮件转发上线**（用户选的 Option C：Resend 收信 → gmail）。
  - 代码已写完并提交（`90cb9e6`）：`src/app/api/resend/inbound/route.ts` ——
    验签 → 取正文 → 下载附件重挂 → 转发到 `maxcustomacrylics@gmail.com`，
    `replyTo` = 原发件人，进程内去重防重试重复投递。
  - Resend 侧 webhook 已建（id `16c62288-…`，端点 `/api/resend/inbound`，事件 `email.received`）。
  - ⏳ **待用户做**：把 `RESEND_WEBHOOK_SECRET`（`whsec_` 开头）加进 Vercel
    Production 环境变量 → 然后**重新部署**（新 env var 必须重新部署才生效）。
  - ⏳ **待部署**：`git push origin master`（提交 `73f510a` + `90cb9e6`）。
  - ⚠️ **安全**：Resend API key 曾在对话里明文出现过，配置完请在 Resend 后台
    rotate 一次（API keys → revoke 旧的 → 建新的 → 更新 Vercel 的 `RESEND_API_KEY`）。
- ⏳ **待办 5（2026-12-01）**：**项目页后台编辑器上线**（用户要求：后台能编辑 14 个段落、
  每段可开关、Products Used / Processes Applied / Related Projects 要有内链）。
  - 代码已完成：`src/lib/case-sections.ts`（14 段清单 + 6 个可路由工艺页的单一来源）、
    `src/lib/case-document.ts`（新建与编辑共用的文档构造）、
    `src/components/admin/CaseEditor.tsx`（**新增页与编辑页共用的编辑器**）、
    `src/app/api/admin/cases/[slug]/route.ts`；
    `mergeCaseDetails()` 改为「库里的文档优先于仓库里的 `case-details.json`」。
  - ✅ **SQL 已执行**（用户在 Supabase SQL Editor 跑了 `SEO-Management/case-documents-table.sql`，
    8 项验证值全部正确：`case_documents` 表 5 列 / RLS 开 / 仅 1 条 `Public read` 策略 /
    1 个触发器 / 0 行文档 / 6 行案例 / anon 可读）。
  - ✅ **待办 5 修正（用户反馈后）**：「新增项目」页现在**直接带全部 14 段**；
    并修掉了「点编辑一直转圈」（`useEffect` 成功分支漏写 `setLoading(false)`）。
  - 现有 6 个案例的正文与内链**一个字都没改**（未编辑过的案例仍读 `case-details.json`）。
  - 登记见 `SEO-Management/internal-link-approved.md` A-017（含 A-017 续作），
    变更记录见 `SEO-Management/seo-change-log.md`「2026-12-01」条目。
- 技术审计已完成（2026-11-28），11 项发现，见 `audits/technical-audit-2026-11-28/report.html`。
- 第三批已执行完毕（2026-11-29），方案与交付物在 `SEO-Management/`：
  - `batch3-title-optimization.md` —— 首页双重品牌模板的**根因**（Next.js 的
    `resolve-metadata.js` 里 `i < metadataItems.length - 2` 守卫会让根 layout 的 template 被跳过）、
    品牌实体不一致、28 条 title 改写
  - `batch3-meta-description.md` —— 54 条非产品页 description 逐条改写表
  - `batch3-blog-link-audit.md` —— 70 条链接**全部** `target="_blank"`（站内其实一条真外链都没有）；
    另有 12 条锚文本↔目标错配、5 条死链、6 篇重复指向同一 URL
  - `batch3-project-content-audit.md` —— 6 个案例页扩写方案
  - `batch3-llms-txt-plan.md` —— 建议做 `public/llms.txt`，但定位为「AI 代理能力说明书」，
    **不作 SEO KPI**（2026 实测：97% 零请求，Google 明确不用）
- 第四批已完成（2026-11-29），见 `SEO-Management/seo-change-log.md` 的「第四批」条目：
  - 32 条博客正文链接纠错 —— **渲染期生效**（`src/lib/blog-links.ts` 读
    `src/data/blog-link-corrections.json`），库里的正文由 `batch4-blog-links.sql` 改
  - 每篇文章下方新增「相关文章 3 篇 + 相关产品 2-3 个」模块（SEO-RULES §2.5）
  - `/en/about` 标题去重（双重品牌）、面包屑 Home 项补 `/en`
- ✅ 案例页主图压缩已做完（6 张全部 ≤200 KB，最大 4.3 MB → 194 KB，尺寸写进 `case-details.json`）
- ⏳ **仍未处理**：各案例页还缺 3-5 张**实拍图** —— 需要真实拍摄或客户授权照片，
  AI 生成图不能用于案例页（等同伪造客户项目）。
