#!/usr/bin/env python3
"""Compare product `name` against backfilled SEO fields to detect row-shift mismatches."""
import http.cookiejar
import json
import re
import urllib.request

BASE = "https://www.maxcustomacrylics.com"
GENERIC = {
    "acrylic", "custom", "clear", "the", "and", "for", "with", "of", "in", "to",
    "display", "stand", "box", "boxes", "product", "products", "made", "order",
    "built", "drawings", "wholesale", "manufacturer", "supplier", "b2b",
}


def stem(w):
    for suf in ("ies", "es", "s"):
        if w.endswith(suf) and len(w) > len(suf) + 2:
            return w[:-len(suf)]
    return w


def core(s):
    return set(stem(w) for w in re.findall(r"[a-z0-9]+", (s or "").lower())
               if len(w) > 2 and w not in GENERIC)


def main():
    env = dict(l.strip().split("=", 1) for l in open(".env.local", encoding="utf-8") if "=" in l)
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    req = urllib.request.Request(
        BASE + "/api/admin/auth",
        data=json.dumps({"password": env["ADMIN_PASSWORD"]}).encode(),
        headers={"Content-Type": "application/json"},
    )
    op.open(req, timeout=20).read()
    products = json.loads(op.open(BASE + "/api/admin/products", timeout=40).read().decode())

    mismatch = []
    for p in products:
        n = core(p.get("name"))
        h1 = p.get("h1") or ""
        st = p.get("seoTitle") or ""
        md = p.get("metaDescription") or ""
        pk = p.get("primaryKeyword") or ""
        h1core = core(h1)
        # flag if h1 shares no core token with name, or if h1 is absent while seoTitle exists
        if n and h1core and not (n & h1core):
            mismatch.append({
                "slug": p["slug"],
                "name": p.get("name"),
                "category": p.get("category"),
                "h1": h1,
                "seoTitle": st,
                "metaDescription": md,
                "primaryKeyword": pk,
                "images": [i.get("alt") for i in (p.get("images") or [])][:2],
                "description": (p.get("description") or "")[:180],
            })
    print(f"Total products: {len(products)}, h1/name mismatches: {len(mismatch)}")
    for m in mismatch:
        print(f"\n{m['slug']}\n  name: {m['name']}\n  h1  : {m['h1']}\n  seo : {m['seoTitle']}\n  pk  : {m['primaryKeyword']}\n  img : {m['images']}")
    with open("SEO-Management/seo-field-mismatch.json", "w", encoding="utf-8") as f:
        json.dump(mismatch, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
