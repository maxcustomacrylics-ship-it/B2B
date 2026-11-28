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

本项目自建 5 个 SEO Skill（因官方 seo-skills 仓库不可达时采用的自研版本）：

| Skill | 位置 | 触发场景 |
|---|---|---|
| `internal-linking` | `SEO-Management/internal-link-approved.md` 末节 | "检查内链""加内链""相关产品" |
| `linking-opportunities` | `SEO-Management/internal-link-audit.md` 末节 | "还能加哪些内链""哪里缺链接" |
| `technical-audit` | `SEO-Management/website-architecture.md` 末节 | "做技术 SEO 体检""检查 schema" |
| `seo-context` | `SEO-Management/website-pages-inventory.md` 末节 | 任何 SEO 提问前先加载 |
| `backlink-outreach` | `SEO-Management/backlink-opportunities.md` 末节 | "找外链机会""外联邮件"（**不发送**） |

> Skill 文档在各管理文件的末尾章节 —— Claude Code 通过 `CLAUDE.md` 路由到对应章节执行。
> 若之后能访问外部 Skill 仓库，可改为标准 `.claude/skills/<name>/SKILL.md` 目录结构。

## 待办

- 第一批 SEO 修复的代码已完成（见 `SEO-Management/seo-change-log.md` 2026-11-28 条目），
  **尚未构建验证、尚未上线**。构建通过后提交并部署。
- `npm install @tailwindcss/typography` 尚未执行（博客正文 `prose` 样式依赖它）。
