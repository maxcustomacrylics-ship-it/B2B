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

已安装 5 个开源 SEO Skill 到 `.claude/skills/`（来源：`github.com/younesbenallal/seo-skills`，MIT）。
Claude Code 原生识别，重启后可在输入框直接调用。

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

- 第一批 SEO 修复已提交（`bb130b9`），**构建通过但未上线** —— 推送 master 会触发 Vercel 生产部署，需用户确认。
- 第二批已执行完毕（代码 + SQL），**同样未推送、未部署、未改生产数据**。
  - ⏳ **待办 1**：在 Supabase SQL Editor 执行 `SEO-Management/batch2-db-migration.sql`
    （修 3 个坏链接 + 7 个博客 slug + 2 处产品操作；脚本自带备份与回滚）
  - ⏳ **待办 2**：授权推送 Git + 部署 Vercel
- 技术审计已完成（2026-11-28），11 项发现，见 `audits/technical-audit-2026-11-28/report.html`。
- 第三批（未开始）：超长 title 39 个、博客内链一律 `target="_blank"`、案例页扩写至 900-1500 词、
  缺 llms.txt。
