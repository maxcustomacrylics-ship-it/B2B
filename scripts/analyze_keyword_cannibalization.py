#!/usr/bin/env python3
"""Quantify keyword cannibalization risk across all live pages."""
import csv
import itertools
import re
from collections import Counter, defaultdict

LIVE = "SEO-Management/live-page-meta.csv"
PMAP = "SEO-Management/product-keyword-mapping.csv"
GSC_Q = "E:/独立站/geogle导出/_parsed/performance/查询数.csv"

STOP = {
    "the", "a", "an", "and", "or", "for", "of", "with", "to", "in", "on", "by", "from",
    "your", "our", "is", "vs", "best", "guide", "complete", "everything", "you", "need",
    "know", "about", "how", "choose", "max", "custom", "acrylics", "com", "www", "inc",
}
# 'custom' and 'acrylic' are intentionally excluded from title-similarity tokens
# because they appear on nearly every page and would mask real overlaps.
STOP |= {"custom", "acrylic", "acrylics", "products", "product", "solutions", "solution"}

COMMERCIAL = ["manufacturer", "supplier", "wholesale", "factory", "bulk", "oem", "made", "china"]


def tokens(s):
    s = re.sub(r"\|?\s*Max Custom Acrylics\s*$", "", s or "", flags=re.I)
    return set(w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP and len(w) > 2)


def page_type(p):
    if p == "/en": return "home"
    if p == "/en/products": return "catalog"
    if p.startswith("/en/products/"): return "product"
    if p.startswith("/en/services/") or p == "/en/services": return "service"
    if p.startswith("/en/blog"): return "blog"
    if p.startswith("/en/projects"): return "project"
    if p.startswith("/en/custom-solutions") or p in ("/en/capabilities", "/en/manufacturing"): return "corporate"
    return "utility"


def main():
    live = [r for r in csv.DictReader(open(LIVE, encoding="utf-8-sig")) if r["status"] == "ok"]
    pmap = {r["Product URL"].replace("https://www.maxcustomacrylics.com", ""): r for r in
            csv.DictReader(open(PMAP, encoding="utf-8-sig"))}
    for r in live:
        r["type"] = page_type(r["path"])
        r["tok"] = tokens(r["title"]) | tokens(r["h1"])
        r["ttok"] = tokens(r["title"])

    print("=== 1. PAGE COUNTS ===")
    print(Counter(r["type"] for r in live))

    print("\n=== 2. COMMERCIAL INTENT WORD DENSITY (title+h1+desc) ===")
    for w in COMMERCIAL:
        hits = [r for r in live if w in (r["title"] + " " + r["h1"] + " " + r["description"]).lower()]
        print(f"  {w:14s}: {len(hits):3d} pages ({len(hits)/len(live)*100:.0f}%)")

    print("\n=== 3. TOP TITLE/H1 SIMILAR PAIRS (Jaccard >= 0.45) ===")
    pairs = []
    for a, b in itertools.combinations(live, 2):
        if not a["tok"] or not b["tok"]: continue
        inter = a["tok"] & b["tok"]
        j = len(inter) / len(a["tok"] | b["tok"])
        if j >= 0.45:
            pairs.append((j, a, b, inter))
    pairs.sort(key=lambda x: -x[0])
    print(f"total pairs >=0.45: {len(pairs)}")
    for j, a, b, inter in pairs[:60]:
        print(f"  {j:.2f} [{a['type']}/{b['type']}] {a['path']}  <->  {b['path']}")
        print(f"        shared: {', '.join(sorted(inter))[:110]}")
        print(f"        A: {a['title'][:78]}")
        print(f"        B: {b['title'][:78]}")

    print("\n=== 4. PRODUCT PRIMARY KEYWORD DUPLICATES / NEAR-DUP ===")
    pk = defaultdict(list)
    for url, r in pmap.items():
        pk[r["Primary Keyword"].strip().lower()].append((url, r["Product Name"]))
    for k, v in pk.items():
        if len(v) > 1:
            print("  EXACT DUP:", k, v)
    # token-level primary keyword clusters
    ktok = defaultdict(list)
    for url, r in pmap.items():
        t = tuple(sorted(tokens(r["Primary Keyword"])))
        if len(t) >= 2: ktok[t].append((url, r["Primary Keyword"]))
    for t, v in ktok.items():
        if len(v) > 1: print("  TOKEN DUP:", t, v)

    print("\n=== 5. CATEGORY PAGE vs PRODUCT PAGE TOPIC OVERLAP ===")
    cats = [r for r in live if r["path"].startswith("/en/products/") and r["path"] in
            {"/en/products/acrylic-displays-2", "/en/products/acrylic-boxes-2",
             "/en/products/acrylic-signs-2", "/en/products/acrylic-trays-shelves",
             "/en/products/protective-products-2", "/en/products/acrylic-furniture",
             "/en/products/acrylic-trophies", "/en/products/acrylic-accessories",
             "/en/products/custom-acrylic-products"}]
    products = [r for r in live if r["type"] == "product"]
    for c in cats:
        strong = []
        for p in products:
            inter = c["tok"] & p["tok"]
            if len(inter) >= 2:
                strong.append((len(inter), p["path"], p["title"]))
        strong.sort(reverse=True)
        print(f"  {c['path']}  tokens={sorted(c['tok'])}")
        print(f"    >=2 shared tokens: {len(strong)} product pages; top: {[x[1].split('/')[-1] for x in strong[:8]]}")

    print("\n=== 6. BLOG vs NON-BLOG HIGH OVERLAP ===")
    blogs = [r for r in live if r["type"] == "blog"]
    others = [r for r in live if r["type"] != "blog"]
    bo = []
    for b in blogs:
        for o in others:
            inter = b["tok"] & o["tok"]
            if len(inter) >= 3:
                j = len(inter) / len(b["tok"] | o["tok"])
                bo.append((len(inter), j, b, o, inter))
    bo.sort(key=lambda x: (-x[0], -x[1]))
    for n, j, b, o, inter in bo[:40]:
        print(f"  shared={n} j={j:.2f} blog={b['path']}  <->  {o['path']}  ({', '.join(sorted(inter))[:70]})")

    print("\n=== 7. GSC TOP QUERIES MATCHING MULTIPLE PAGE TITLES ===")
    try:
        with open(GSC_Q, encoding="utf-8-sig") as f:
            qs = list(csv.DictReader(f))
        print("  GSC query cols:", list(qs[0].keys()) if qs else "empty")
        for q in qs[:3]: print("  sample:", q)
    except Exception as e:
        print("  GSC read failed:", e)


if __name__ == "__main__":
    main()
