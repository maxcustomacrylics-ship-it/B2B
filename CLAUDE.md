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
从父目录启动时 `project=[]`，5 个 skill 全部不加载。装到用户级后与 cwd 无关，任何位置都能用。

> **副作用**：从 `acrylic-b2b` 目录启动时，同名 skill 会在斜杠菜单里出现两次
> （debug 日志：`Loaded 10 unique skills … user: 5, project: 5` → `10 skill dir commands`）。
> 内容完全一致，功能无影响。若要去重，删掉项目级那一份即可（需确认）。
>
> **改 Skill 时记得两边都改**，否则会出现版本漂移。
> `docs/` 目录被各 SKILL.md 用 `../docs/credentials-and-tooling.md` 相对引用，
> 必须与 skill 目录同级 —— 复制时别漏。

| Skill | 安装位置 | 功能 | 触发场景 |
|---|---|---|---|
| `seo-context` | `.claude/skills/seo-context/` | 建立/更新 `.seo-context.md` 项目上下文 | 任何 SEO 任务开始前先跑一次 |
| `technical-audit` | `.claude/skills/technical-audit/` | 技术 SEO 体检，产出优先级 HTML 报告 | "做技术 SEO 体检""审计网站""为什么没收录" |
| `internal-linking` | `.claude/skills/internal-linking/` | 内链审计 + 执行已批准改动 | "检查内链""加内链""相关产品" |
| `linking-opportunities` | `.claude/skills/linking-opportunities/` | 在外部站点找外链机会 | "还能加哪些内链""哪里缺链接" |
| `backlink-outreach` | `.claude/skills/backlink-outreach/` | 找并起草外联邮件（**不发送**） | "找外链机会""外联邮件" |

共享依赖在 `.claude/skills/docs/credentials-and-tooling.md`。

**未安装（有意排除）**：`backlink-buying`（付费外链市场，违反「不得购买外链」边界）。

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
  **占位符**（16 字符中文，不是 JWT）。后果是**所有后台写操作（products / blog_posts /
  case_studies / settings 的保存）都会静默失败** —— 请换成真实的 service role key。
  目前所有数据库变更只能靠手动跑 SQL 绕过。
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
