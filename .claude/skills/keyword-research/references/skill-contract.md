# Skill Contract（本地适配版）

> 上游 `keyword-research` 引用了 `../../../references/skill-contract.md`（插件根目录外），
> 该文件在本项目中不存在。本文件是**本项目自建的最小实现**，只为让上游 SKILL.md 的
> "Handoff Summary" 与 "Save Results" 约定可用。不复制上游未公开的内容。

## Handoff Summary Format

任何 keyword-research 任务结束时，输出一段固定结构：

```markdown
## Handoff Summary
- **Scope**: <主题 / 市场 / 语言 / 业务目标>
- **Deliverable**: <产出文件路径>
- **Data sources**: <逐个列出：来源类型、工具、市场、采集日期、是否付费>
- **Metric labels used**: <Measured / Estimated / Judgment / Proxy / Unknown 各多少条>
- **Unknown decision-critical inputs**: <列出；若无则写 "无">
- **Top opportunities**: <至少 3 条，每条含 1 个具体数字或可复现证据>
- **Open decisions**: <需要用户拍板的事项>
- **Next skill**: <keyword-cluster / internal-linking / acrylic-competitor-analysis / 无>
```

规则：
- 每个指标必须带来源标签。不可获取 → `Unknown` 并写明缺失原因。
- 拿不到决策关键输入时，机会分记为 `NOT_SCORED`，不许用猜测补齐。
- 不得引用本项目不存在的工具或数据源。

## Save Results Template

产出落盘位置（本项目约定，替代上游的 `memory/research/`）：

```
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keywords-us.csv   # 按市场分文件
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keywords-uk.csv
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keywords-ca.csv
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keywords-au.csv
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-keyword-pool.csv   # 合并
SEO-Management/keyword-research/YYYY-MM-DD-<topic>-report.md
```

CSV 字段必须符合
`.claude/skills/acrylic-competitor-analysis/references/csv-schema.md` 的 **Schema A**，
表头逐字节一致，四市场文件可直接纵向拼接。

交付前跑：

```bash
python3 .claude/skills/acrylic-competitor-analysis/scripts/validate_csv.py \
  SEO-Management/keyword-research/
```

退出码非 0 表示有 FAIL，修完才交付。

> 上游 skill 提到的 `memory/hot-cache.md` / `memory/open-loops.md` 在本项目**不存在**，
> 且上游 skill 无权修改 `.seo-context.md`。本项目的长期事实由 `seo-context` skill
> 维护在 `.seo-context.md`；keyword-research 只读它、不写它。
