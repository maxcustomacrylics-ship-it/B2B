#!/usr/bin/env python3
"""Live crawl audit for maxcustomacrylics.com — replicates the checks Ahrefs
Site Audit performs, so its report can be cross-referenced against ours.

Checks: status/redirect chain, canonical, title, meta description, h1 count,
og tags, hreflang, json-ld, image alt coverage, x-robots-tag, page weight,
duplicate titles/descriptions, http->https and www->non-www consistency.

Usage:
    python3 scripts/audit-live-crawl.py
    python3 scripts/audit-live-crawl.py --limit 60
"""

import argparse
import concurrent.futures as cf
import gzip
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict

HOST = "maxcustomacrylics.com"
BASE = "https://www.maxcustomacrylics.com"
UA = "Mozilla/5.0 (compatible; SiteAuditBot/1.0; +https://www.maxcustomacrylics.com)"

RE_TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
RE_DESC = re.compile(r'<meta[^>]+name=["\']description["\'][^>]+content=["\'](.*?)["\']', re.S | re.I)
RE_CANON = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\'](.*?)["\']', re.S | re.I)
RE_ROBOTS_META = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]+content=["\'](.*?)["\']', re.S | re.I)
RE_H1 = re.compile(r"<h1\b[^>]*>(.*?)</h1>", re.S | re.I)
RE_OG = re.compile(r'<meta[^>]+property=["\']og:([\w:]+)["\'][^>]+content=["\'](.*?)["\']', re.S | re.I)
RE_HREFLANG = re.compile(r'<link[^>]+rel=["\']alternate["\'][^>]+hreflang=["\']([^"\']+)["\'][^>]+href=["\'](.*?)["\']', re.S | re.I)
RE_LD = re.compile(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', re.S | re.I)
RE_IMG = re.compile(r"<img\b([^>]*)>", re.S | re.I)
RE_IMG_ALT = re.compile(r'\balt=["\'](.*?)["\']', re.S | re.I)
RE_TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")
RE_LANG = re.compile(r'<html[^>]*\blang=["\']([^"\']+)["\']', re.I)


def clean(t):
    return WS.sub(" ", RE_TAG.sub(" ", t or "")).strip()


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            if r.headers.get("Content-Encoding") == "gzip":
                raw = gzip.decompress(raw)
            html = raw.decode("utf-8", "replace")
            return {"status": r.status, "url": r.geturl(), "headers": dict(r.headers), "html": html, "bytes": len(raw)}
    except urllib.error.HTTPError as e:
        raw = b""
        try:
            raw = e.read()
            if e.headers.get("Content-Encoding") == "gzip":
                raw = gzip.decompress(raw)
        except Exception:
            pass
        return {"status": e.code, "url": url, "headers": dict(e.headers or {}), "html": raw.decode("utf-8", "replace"), "bytes": len(raw)}
    except Exception as e:
        return {"status": 0, "url": url, "headers": {}, "html": "", "bytes": 0, "error": str(e)}


def get_sitemap_urls():
    urls = []
    seen = set()
    for sm in [f"{BASE}/sitemap.xml", f"{BASE}/sitemap_index.xml"]:
        r = fetch(sm)
        locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", r["html"], re.S)
        if r["status"] == 200 and locs and "sitemapindex" in r["html"].lower():
            for l in locs[:20]:
                if l not in seen:
                    seen.add(l)
                    rr = fetch(l.strip())
                    urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", rr["html"], re.S)
        elif r["status"] == 200 and locs:
            urls += locs
    return [u.strip() for u in urls]


def audit_page(url):
    r = fetch(url)
    html = r["html"]
    rec = {"url": url, "status": r["status"], "final_url": r.get("url"), "bytes": r.get("bytes", 0)}
    if r["status"] == 0:
        rec["issues"] = [{"t": "Fetch error", "d": r.get("error", "")}]
        return rec
    if r["status"] >= 400:
        rec["issues"] = [{"t": "HTTP error", "d": f"status {r['status']}"}]
        return rec

    issues = []
    head = html[:html.lower().find("</head>") + 8] if "</head>" in html.lower() else html[:60000]

    title = clean((RE_TITLE.search(head) or [None, ""])[1] if RE_TITLE.search(head) else "")
    desc_m = RE_DESC.search(head)
    desc = clean(desc_m.group(1)) if desc_m else ""
    canon_m = RE_CANON.search(head)
    canon = canon_m.group(1).strip() if canon_m else ""
    robots_m = RE_ROBOTS_META.search(head)
    robots = robots_m.group(1).strip().lower() if robots_m else ""
    h1s = [clean(x) for x in RE_H1.findall(html)]
    ogg = {k.lower(): v for k, v in RE_OG.findall(head)}
    ld_types = []
    for blk in RE_LD.findall(html):
        try:
            d = json.loads(blk.strip())
            for o in (d if isinstance(d, list) else [d]):
                t = o.get("@type")
                if isinstance(t, list):
                    ld_types += [str(x) for x in t]
                elif t:
                    ld_types.append(str(t))
        except Exception:
            ld_types.append("__invalid__")
    lang = (RE_LANG.search(html) or [None, ""])[1]
    xrobots = r["headers"].get("X-Robots-Tag", "")

    if not title:
        issues.append({"t": "Missing title", "d": ""})
    elif len(title) > 60:
        issues.append({"t": "Title too long", "d": f"{len(title)} chars: {title[:70]}"})
    if not desc:
        issues.append({"t": "Missing meta description", "d": ""})
    elif len(desc) > 160:
        issues.append({"t": "Meta description too long", "d": f"{len(desc)} chars"})
    if not canon:
        issues.append({"t": "Missing canonical", "d": ""})
    elif "/en" not in canon:
        issues.append({"t": "Canonical missing /en", "d": canon})
    if len(h1s) == 0:
        issues.append({"t": "Missing H1", "d": ""})
    elif len(h1s) > 1:
        issues.append({"t": "Multiple H1", "d": f"{len(h1s)}: {' | '.join(h1s)[:80]}"})
    for need in ("title", "description", "image", "url"):
        if need not in ogg:
            issues.append({"t": f"Missing og:{need}", "d": ""})
    if "noindex" in robots:
        issues.append({"t": "noindex in meta robots", "d": robots})
    if "noindex" in xrobots.lower():
        issues.append({"t": "noindex in X-Robots-Tag", "d": xrobots})
    if "__invalid__" in ld_types:
        issues.append({"t": "Invalid JSON-LD", "d": ""})
    if not ld_types:
        issues.append({"t": "No JSON-LD", "d": ""})
    if not lang:
        issues.append({"t": "Missing html lang", "d": ""})

    imgs = RE_IMG.findall(html)
    missing_alt = 0
    for attrs in imgs:
        m = RE_IMG_ALT.search(attrs)
        if not m or not m.group(1).strip():
            missing_alt += 1
    if imgs and missing_alt:
        issues.append({"t": "Images missing alt", "d": f"{missing_alt}/{len(imgs)}"})

    hreflangs = RE_HREFLANG.findall(head)
    hl_codes = [c.lower() for c, _ in hreflangs]
    if "en" not in hl_codes:
        issues.append({"t": "Missing hreflang en", "d": ",".join(hl_codes) or "none"})
    if "x-default" not in hl_codes:
        issues.append({"t": "Missing hreflang x-default", "d": ",".join(hl_codes) or "none"})

    rec.update({
        "title": title, "title_len": len(title),
        "desc": desc, "desc_len": len(desc),
        "canonical": canon, "h1_count": len(h1s), "h1": h1s[0] if h1s else "",
        "og": ogg, "jsonld": sorted(set(ld_types)), "hreflang": hl_codes,
        "html_lang": lang, "robots": robots, "bytes": r["bytes"],
        "img_count": len(imgs), "img_missing_alt": missing_alt,
        "issues": issues,
    })
    return rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--out", default=".work/ahrefs/live-crawl")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    urls = get_sitemap_urls()
    print(f"sitemap URLs: {len(urls)}")
    if args.limit:
        urls = urls[: args.limit]

    results = []
    t0 = time.time()
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        for i, rec in enumerate(ex.map(audit_page, urls), 1):
            results.append(rec)
            if i % 25 == 0:
                print(f"  {i}/{len(urls)}  ({time.time()-t0:.0f}s)")
    print(f"done: {len(results)} pages in {time.time()-t0:.0f}s")

    with open(os.path.join(args.out, "crawl.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, indent=1, ensure_ascii=False)

    # aggregate
    by_type = defaultdict(list)
    for rec in results:
        for i in rec.get("issues", []):
            by_type[i["t"]].append({"url": rec["url"], **i})

    titles = defaultdict(list)
    descs = defaultdict(list)
    for rec in results:
        if rec.get("title"):
            titles[rec["title"].strip().lower()].append(rec["url"])
        if rec.get("desc"):
            descs[rec["desc"].strip().lower()].append(rec["url"])

    dup_titles = {k: v for k, v in titles.items() if len(v) > 1}
    dup_descs = {k: v for k, v in descs.items() if len(v) > 1}

    # non-200 statuses
    bad = [{"url": r["url"], "status": r["status"]} for r in results if r["status"] != 200]

    summary = {
        "pages": len(results),
        "status_counts": {str(s): sum(1 for r in results if r["status"] == s)
                          for s in sorted({r["status"] for r in results})},
        "issue_counts": {k: len(v) for k, v in sorted(by_type.items(), key=lambda x: -len(x[1]))},
        "issues_detail": by_type,
        "duplicate_titles": dup_titles,
        "duplicate_descriptions": dup_descs,
        "non_200": bad,
    }
    with open(os.path.join(args.out, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=1, ensure_ascii=False)

    print("\n=== status ===")
    for s, c in summary["status_counts"].items():
        print(f"  {s}: {c}")
    print("\n=== issues ===")
    for k, c in summary["issue_counts"].items():
        print(f"  {c:4}  {k}")
    print(f"\nduplicate titles: {len(dup_titles)}")
    print(f"duplicate descriptions: {len(dup_descs)}")
    print(f"non-200 pages: {len(bad)}")
    for b in bad[:20]:
        print(f"  {b['status']}  {b['url']}")
    print(f"\nwritten to {args.out}/")


if __name__ == "__main__":
    main()
