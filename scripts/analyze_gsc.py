#!/usr/bin/env python3
"""Analyze GSC exports: find low-hanging-fruit queries/pages and diagnose indexing."""
import os
import csv
import io

BASE = r"E:\独立站\geogle导出\_parsed"
OUT = r"C:\Users\82169\acrylic-b2b\SEO-Management\gsc-analysis.md"


def read(name):
    p = os.path.join(BASE, name)
    with open(p, "r", encoding="utf-8-sig", errors="replace") as f:
        rows = list(csv.reader(f))
    return [r for r in rows if any(c.strip() for c in r)]


def num(s):
    s = (s or "").strip().replace("%", "").replace(",", "")
    try:
        return float(s)
    except ValueError:
        return None


def main():
    # ---- Queries ----
    qrows = read(os.path.join("performance", "查询数.csv"))
    qhead, qdata = qrows[0], qrows[1:]
    queries = []
    for r in qdata:
        r = r + [""] * (5 - len(r))
        clicks, impr, ctr, pos = num(r[1]), num(r[2]), num(r[3]), num(r[4])
        queries.append(dict(q=r[0], clicks=clicks or 0, impr=impr or 0, ctr=ctr or 0, pos=pos))

    # ---- Pages ----
    prows = read(os.path.join("performance", "网页.csv"))
    phead, pdata = prows[0], prows[1:]
    pages = []
    for r in pdata:
        r = r + [""] * (5 - len(r))
        clicks, impr, ctr, pos = num(r[1]), num(r[2]), num(r[3]), num(r[4])
        pages.append(dict(url=r[0], clicks=clicks or 0, impr=impr or 0, ctr=ctr or 0, pos=pos))

    # ---- Coverage chart (latest vs first) ----
    crows = read(os.path.join("coverage", "图表.csv"))
    cdata = crows[1:]
    first, last = cdata[0], cdata[-1]
    first_un, first_in = num(first[1]), num(first[2])
    last_un, last_in = num(last[1]), num(last[2])

    # ---- Coverage issues ----
    irows = read(os.path.join("coverage", "严重问题.csv"))
    issues = irows[1:]

    total_clicks = sum(q["clicks"] for q in queries)
    total_impr = sum(q["impr"] for q in queries)

    # Low-hanging fruit: position 4-20 with meaningful impressions
    lhf_q = [q for q in queries if q["pos"] and 4 <= q["pos"] <= 20 and q["impr"] >= 10]
    lhf_q.sort(key=lambda x: (x["pos"], -x["impr"]))
    # High impression, low CTR (position worse than 20)
    hictr = [q for q in queries if q["pos"] and q["pos"] > 20 and q["impr"] >= 50 and q["ctr"] < 1]
    hictr.sort(key=lambda x: -x["impr"])
    # Top pages by impressions
    top_pages = sorted(pages, key=lambda x: -x["impr"])[:20]
    # Pages with clicks
    clicked_pages = sorted([p for p in pages if p["clicks"] > 0], key=lambda x: -x["clicks"])

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("# GSC 导出分析（过去 3 个月）\n\n")
        f.write(f"数据源：`E:\\独立站\\geogle导出`，导出日期 2026-12-20。\n\n")
        f.write("## 一、总览\n\n")
        f.write(f"- 查询词总数：{len(queries)}，点击合计 {total_clicks:.0f}，展示合计 {total_impr:.0f}\n")
        f.write(f"- 索引（覆盖率，最近一天 {last[0]}）：已编入索引 **{last_in:.0f}**，未编入索引 **{last_un:.0f}**\n")
        f.write(f"- 三个月前（{first[0]}）：已编入索引 {first_in:.0f}，未编入索引 {first_un:.0f}\n\n")

        f.write("## 二、索引问题（严重问题）\n\n")
        f.write("| 原因 | 来源 | 验证 | 网页数 |\n|---|---|---|---|\n")
        for r in issues:
            r = r + [""] * (4 - len(r))
            f.write(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} |\n")
        f.write("\n")

        f.write("## 三、低垂果实：排名 4–20 位且有展示的查询（最容易提升）\n\n")
        f.write("| 查询词 | 展示 | 点击 | 点击率 | 排名 |\n|---|---|---|---|---|\n")
        for q in lhf_q[:40]:
            f.write(f"| {q['q']} | {q['impr']:.0f} | {q['clicks']:.0f} | {q['ctr']:.2f}% | {q['pos']:.1f} |\n")
        f.write("\n")

        f.write("## 四、高展示低点击：排名 20 位以后、展示≥50、CTR<1%（标题/描述吸引力不足）\n\n")
        f.write("| 查询词 | 展示 | 点击 | 点击率 | 排名 |\n|---|---|---|---|---|\n")
        for q in hictr[:40]:
            f.write(f"| {q['q']} | {q['impr']:.0f} | {q['clicks']:.0f} | {q['ctr']:.2f}% | {q['pos']:.1f} |\n")
        f.write("\n")

        f.write("## 五、展示量最高的页面（Top 20）\n\n")
        f.write("| 页面 | 展示 | 点击 | 点击率 | 排名 |\n|---|---|---|---|---|\n")
        for p in top_pages:
            f.write(f"| {p['url']} | {p['impr']:.0f} | {p['clicks']:.0f} | {p['ctr']:.2f}% | {p['pos']:.1f} |\n")
        f.write("\n")

        f.write("## 六、产生过点击的页面\n\n")
        f.write("| 页面 | 展示 | 点击 | 点击率 | 排名 |\n|---|---|---|---|---|\n")
        for p in clicked_pages:
            f.write(f"| {p['url']} | {p['impr']:.0f} | {p['clicks']:.0f} | {p['ctr']:.2f}% | {p['pos']:.1f} |\n")

    print(f"Wrote {OUT}")
    print(f"queries={len(queries)} clicks={total_clicks:.0f} impr={total_impr:.0f}")
    print(f"indexed now={last_in:.0f} unindexed={last_un:.0f}; earlier indexed={first_in:.0f} unindexed={first_un:.0f}")
    print(f"LHF queries (pos 4-20): {len(lhf_q)}")
    for q in lhf_q[:12]:
        print(f"  {q['q'][:50]:50s} impr={q['impr']:.0f} pos={q['pos']:.1f}")


if __name__ == "__main__":
    main()
