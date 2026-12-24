#!/usr/bin/env python3
"""Fetch live title / H1 / description / canonical for all sitemap URLs."""
import concurrent.futures
import csv
import html
import re
import sys
import urllib.request

BASE = "https://www.maxcustomacrylics.com"
AUDIT = "SEO-Management/seo-titles-descriptions-audit.csv"
OUT = "SEO-Management/live-page-meta.csv"

UA = "Mozilla/5.0 (compatible; SEOAudit/1.0)"


def fetch(path):
    url = BASE + path
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = resp.read().decode("utf-8", errors="replace")
                final_url = resp.geturl()
            title = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
            h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S | re.I)
            desc = re.search(
                r'<meta\s+name=["\']description["\'][^>]*content=["\'](.*?)["\']',
                body, re.S | re.I,
            )
            canon = re.search(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\'](.*?)["\']', body, re.I)
            clean = lambda s: html.unescape(re.sub(r"<[^>]+>", " ", s or "")).strip()
            return {
                "path": path,
                "final_url": final_url,
                "title": clean(title.group(1)) if title else "",
                "h1": clean(h1.group(1)) if h1 else "",
                "description": clean(desc.group(1)) if desc else "",
                "canonical": canon.group(1) if canon else "",
                "status": "ok",
            }
        except Exception as e:
            if attempt == 1:
                return {"path": path, "final_url": url, "title": "", "h1": "",
                        "description": "", "canonical": "", "status": f"err:{e}"}
    return {}


def main():
    with open(AUDIT, encoding="utf-8-sig", newline="") as f:
        paths = [r["path"] for r in csv.DictReader(f)]
    # also pull current sitemap to catch new URLs
    try:
        req = urllib.request.Request(BASE + "/sitemap.xml", headers={"User-Agent": UA})
        xml = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", errors="replace")
        locs = re.findall(r"<loc>(.*?)</loc>", xml)
        for loc in locs:
            if loc.startswith(BASE):
                p = loc[len(BASE):]
                if p not in paths:
                    paths.append(p)
    except Exception as e:
        print("sitemap fetch failed:", e, file=sys.stderr)

    print(f"Fetching {len(paths)} pages...", file=sys.stderr)
    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for i, r in enumerate(ex.map(fetch, paths), 1):
            results.append(r)
            if i % 40 == 0:
                print(f"  {i}/{len(paths)}", file=sys.stderr)

    with open(OUT, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["path", "final_url", "title", "h1", "description", "canonical", "status"])
        w.writeheader()
        w.writerows(results)
    ok = sum(1 for r in results if r["status"] == "ok")
    print(f"Done: {ok}/{len(results)} ok -> {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
