#!/usr/bin/env python3
"""Generate a copy-paste SEO table from the keyword mapping CSV.

For each product produce ready-to-paste values for the admin
"SEO keywords" and "SEO metadata" sections. Length targets match the
SeoMetadataEditor / SeoChecker hints (title 30-60, description 120-160).
"""
import csv
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(BASE, "SEO-Management", "product-keyword-mapping.csv")
OUT = os.path.join(BASE, "SEO-Management", "product-seo-copytable.csv")


def title_case(s):
    return " ".join(w[:1].upper() + w[1:] for w in s.split())


def lower_first(s):
    return s[:1].lower() + s[1:] if s else s


TITLE_SUFFIXES = [
    "Manufacturer & Supplier",
    "Custom Sizes & Finishes",
    "Wholesale & Made to Order",
    "for Retail & Industrial Use",
    "Built to Your Drawings",
]
DESC_CORE = "Custom {}, made to your size, thickness and finish."
DESC_TAIL = "Bulk orders, fast sampling and worldwide shipping."
FILLERS = [
    "Designed to your drawings.",
    "One specification held across every run.",
    "Available in clear, frosted and tinted PMMA.",
]


def join(parts):
    return " ".join(p for p in parts if p)


def seo_title(pk):
    tc = title_case(pk)
    base = tc if tc.lower().startswith("custom ") else "Custom " + tc
    candidates = [base] + [base + " | " + s for s in TITLE_SUFFIXES]
    in_range = [c for c in candidates if 30 <= len(c) <= 60]
    if in_range:
        return min(in_range, key=lambda c: abs(len(c) - 48))
    shortest = min(candidates, key=len)
    if len(shortest) > 60:
        cut = shortest[:60]
        return cut[:cut.rfind(" ")]
    return candidates[-1][:60]


def seo_desc(pk, ma, tc):
    pk_norm = lower_first(pk)
    lead = "" if pk_norm.startswith("custom ") else "Custom "
    core = lead + pk_norm + ", made to your size, thickness and finish."
    tail = DESC_TAIL
    ideal = ("Ideal for " + lower_first(ma) + ".") if ma else ""
    trusted = ("Trusted by " + lower_first(tc) + ".") if tc else ""

    candidates = [
        join([core, ideal, trusted, tail]),
        join([core, ideal, tail]),
        join([core, trusted, tail]),
        join([core, tail]),
    ]
    for c in candidates:
        if 120 <= len(c) <= 160:
            return c

    # Too short: pad the base with fillers until it reaches 120.
    base = join([core, tail])
    for filler in FILLERS:
        if len(base) >= 120:
            break
        base = join([base, filler])
    if 120 <= len(base) <= 160:
        return base

    # Still too long: return the shortest candidate under 160.
    under = [c for c in candidates if len(c) <= 160]
    if under:
        return max(under, key=len)
    return core[:160]


def make_h1(pk):
    tc = title_case(pk)
    return tc if tc.lower().startswith("custom ") else "Custom " + tc


def main():
    with open(SRC, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    fields = [
        "Product Name", "Product URL",
        "Primary Keyword", "Secondary Keywords", "Long-tail Keywords",
        "Search Intent", "Target Customer", "Main Application",
        "SEO Title", "Title chars", "Meta Description", "Desc chars", "H1",
    ]
    out_rows = []
    for r in rows:
        pk = r["Primary Keyword"].strip()
        ma = r["Main Application"].strip()
        tc = r["Target Customer"].strip()
        title = seo_title(pk)
        desc = seo_desc(pk, ma, tc)
        out_rows.append({
            "Product Name": r["Product Name"],
            "Product URL": r["Product URL"],
            "Primary Keyword": pk,
            "Secondary Keywords": r["Secondary Keywords"].replace(";", "; "),
            "Long-tail Keywords": r["Long-tail Keywords"].replace(";", "; "),
            "Search Intent": r["Search Intent"],
            "Target Customer": tc,
            "Main Application": ma,
            "SEO Title": title,
            "Title chars": len(title),
            "Meta Description": desc,
            "Desc chars": len(desc),
            "H1": make_h1(pk),
        })

    with open(OUT, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(out_rows)

    t_ok = sum(1 for r in out_rows if 30 <= r["Title chars"] <= 60)
    d_ok = sum(1 for r in out_rows if 120 <= r["Desc chars"] <= 160)
    print("rows:", len(out_rows))
    print(f"title green: {t_ok}/{len(out_rows)}  (range {min(r['Title chars'] for r in out_rows)}-{max(r['Title chars'] for r in out_rows)})")
    print(f"desc  green: {d_ok}/{len(out_rows)}  (range {min(r['Desc chars'] for r in out_rows)}-{max(r['Desc chars'] for r in out_rows)})")
    print("wrote:", OUT)
    print("\n--- sample rows ---")
    for r in out_rows[:3]:
        print("  PRODUCT:", r["Product Name"])
        print("  TITLE  :", r["SEO Title"], f"[{r['Title chars']}]")
        print("  DESC   :", r["Meta Description"], f"[{r['Desc chars']}]")
        print("  H1     :", r["H1"])


if __name__ == "__main__":
    main()
