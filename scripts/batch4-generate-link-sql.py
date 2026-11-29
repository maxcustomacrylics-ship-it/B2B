#!/usr/bin/env python3
"""Generate the SQL that rewrites the blog article links.

The corrections live in `src/data/blog-link-corrections.json` and are applied
at render time by `src/lib/blog-links.ts`. This script turns the same table
into a migration, so the stored article bodies end up correct as well and the
render-time table becomes a no-op safety net.

Each statement matches the markdown link by its anchor text *and* its current
href, tolerating the invisible characters and the `**` emphasis that the
stored bodies carry, so a link is only rewritten when it is the intended one.

Output: SEO-Management/batch4-blog-links.sql
"""

import io
import json
import re
import datetime

HERE = "src/data/blog-link-corrections.json"
OUT = "SEO-Management/batch4-blog-links.sql"

# The old slug of every article the Batch 2 migration renames, so the
# migration can run before or after that one.
BLOG_RENAMES = {
    "he-complete-guide-to-custom-acrylic-products": "acrylic-vs-polycarbonate-for-custom-displays",
    "a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description": "a-complete-guide-to-acrylic-cutting-methods",
    "acrylic-sustainability-recycling": "uv-resistant-acrylic-board-buying-guide",
    "cast-vs-extruded-acrylic": "uv-resistant-vs-standard-acrylic-difference",
    "choosing-the-right-acrylic-thickness": "acrylic-vs-pvc-sheet-differences",
    "maximizing-roi-custom-acrylic-displays": "acrylic-vs-glass-for-custom-displays",
    "why-acrylic-is-the-future-of-retail-displays": "acrylic-vs-petg-differences",
}

REGEX_SPECIAL = set(r".*+?^${}()|[]\\")


def esc(text):
    """Escape a literal for a PostgreSQL regular expression."""
    out = []
    for ch in text:
        if ch == "-":
            # The stored bodies spell some words with a soft hyphen, which
            # renders as a plain hyphen. Accept either one.
            out.append("[' || chr(173) || ']")
        elif ch in REGEX_SPECIAL:
            out.append("\\" + ch)
        else:
            out.append(ch)
    return "".join(out)


def sql_str(text):
    return "'" + text.replace("'", "''") + "'"


def main():
    rows = json.load(io.open(HERE, encoding="utf-8"))
    today = datetime.date.today().isoformat()

    lines = []
    lines.append("-- Batch 4 · 博客正文链接纠错")
    lines.append(f"-- 生成日期：{today}（由 scripts/batch4-generate-link-sql.py 生成，请勿手改）")
    lines.append("--")
    lines.append("-- 来源：src/data/blog-link-corrections.json")
    lines.append("-- 站点侧已用同一张表做渲染期纠错（src/lib/blog-links.ts），线上已经是对的；")
    lines.append("-- 这个脚本把库里的正文也改对，让数据层和页面一致。")
    lines.append("--")
    lines.append("-- 执行顺序：可以任意顺序执行 —— 每条语句都同时匹配新旧 slug，")
    lines.append("--           文章行不存在时影响 0 行，不会报错。")
    lines.append("--")
    lines.append("-- 幂等：每条语句按「锚文本 + 当前 href」匹配，改完就匹配不到了，重复跑不会二次改。")
    lines.append("--")
    lines.append("-- 全部语句放在一个 DO 块里，任意一条失败则整体回滚。")
    lines.append("")
    lines.append("DO $do$")
    lines.append("DECLARE")
    lines.append("  -- 一个「不可见字符 + 强调符号 + 空白」的字符类，用来容忍")
    lines.append("  -- 正文里零宽空格、软连字符和 ** 加粗标记。")
    lines.append("  loose text := '[' || chr(8203) || chr(8204) || chr(8205) || chr(8206)")
    lines.append("                 || chr(65279) || chr(173) || '*[:space:]]';")
    lines.append("BEGIN")

    for r in rows:
        new_slug = r["post"]
        old_slug = next((k for k, v in BLOG_RENAMES.items() if v == new_slug), None)
        slugs = [new_slug] + ([old_slug] if old_slug else [])

        froms = r.get("from") or []
        if isinstance(froms, str):
            froms = [froms]
        if not froms:
            continue

        new_anchor = r.get("anchorText") or r["anchor"]

        # The trailing/leading emphasis and invisible characters of the
        # stored anchor, captured so they can be put back.
        loose = "[' || chr(8203) || chr(8204) || chr(8205) || chr(8206) || chr(65279) || chr(173) || '*[:space:]]"

        from_alts = " || ')|' || ".join(sql_str(f) for f in froms)

        lines.append("  -- ── " + r["reason"])
        lines.append("  --    " + r["post"])
        lines.append("  --    「" + r["anchor"] + "」 → " + r["href"])
        lines.append("  UPDATE blog_posts SET content = regexp_replace(")
        lines.append("    content,")
        lines.append(
            "    '\\[' || (loose*) || '" + esc(r["anchor"]) + "' || (loose*) || '\\]\\(' || " + from_alts + " || '\\)'"
        )
        lines.append("    ,")
        lines.append(
            "    '[' || '\\1' || " + sql_str(new_anchor) + " || '\\2](' || " + sql_str(r["href"]) + " || ')'"
        )
        lines.append("    , 'g'")
        lines.append("  )")
        lines.append(
            "  WHERE slug IN (" + ", ".join(sql_str(s) for s in slugs) + ");"
        )
        lines.append("")

    lines.append("END $do$;")
    lines.append("")
    lines.append("-- ── 验证 ───────────────────────────────────────────────")
    lines.append("-- 下面的查询应该都返回 0 行。")
    lines.append("")
    lines.append("SELECT slug, '死链' AS kind")
    lines.append("  FROM blog_posts")
    lines.append(" WHERE content ~ '/en/products/precision-instruments'")
    lines.append("    OR content ~ '/en/products/suggestion-box'")
    lines.append("    OR content ~ 'maxcustomacrylics\\.comc'")
    lines.append("    OR content ~ '\\(en/products/custom-acrylic-products'")
    lines.append("   OR content ~ '/blog/maximizing-roi-custom-acrylic-displays'")
    lines.append("   OR content ~ '/blog/why-acrylic-is-the-future-of-retail-displays'")
    lines.append("   OR content ~ '/blog/choosing-the-right-acrylic-thickness'")
    lines.append("   OR content ~ '/blog/he-complete-guide-to-custom-acrylic-products';")
    lines.append("")
    lines.append("SELECT slug, '锚文本未改' AS kind")
    lines.append("  FROM blog_posts")
    lines.append(" WHERE content ~ '\\[\\*?jewelry stands\\*?\\]\\(/en/products/acrylic-jewelry-box'")
    lines.append("    OR content ~ 'illuminated signage\\]\\(/en/products/acrylic-light-box'")
    lines.append("    OR content ~ 'custom acrylic display case\\]\\(/en/products/acrylic-jewelry-box';")
    lines.append("")

    io.open(OUT, "w", encoding="utf-8", newline="").write("\n".join(lines) + "\n")
    print(f"wrote {OUT} — {len(rows)} corrections")


if __name__ == "__main__":
    main()
