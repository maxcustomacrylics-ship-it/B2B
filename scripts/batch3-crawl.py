#!/usr/bin/env python3
"""Batch 3 metadata snapshot — self-contained, stdlib only.

Fetches every indexable page from the local production build and records the
SEO-relevant head fields plus a body word count, so title/description work is
based on what the site actually serves rather than on the source code.

Usage:
    python3 scripts/batch3-crawl.py http://localhost:3120/en --out audits/batch3-local
"""

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from html import unescape

TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
META = re.compile(
    r"<meta[^>]+name=[\"']description[\"'][^>]+content=[\"'](.*?)[\"']", re.S | re.I
)
META2 = re.compile(
    r"<meta[^>]+content=[\"'](.*?)[\"'][^>]+name=[\"']description[\"']", re.S | re.I
)
H1 = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S | re.I)
CANON = re.compile(
    r"<link[^>]+rel=[\"']canonical[\"'][^>]+href=[\"'](.*?)[\"']", re.S | re.I
)
LD = re.compile(r"<script type=\"application/ld\+json\">(.*?)</script>", re.S)
TAG = re.compile(r"<[^>]+>")
SCRIPT = re.compile(r"<(script|style)[^>]*>.*?</\1>", re.S | re.I)
WHITESPACE = re.compile(r"\s+")


def clean(html_fragment):
    return WHITESPACE.sub(" ", unescape(TAG.sub(" ", html_fragment))).strip()


def fetch(url):
    req = urllib.request.Request(
        url, headers={"User-Agent": "Mozilla/5.0 (compatible; Batch3Audit/1.0)"}
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            raw = r.read().decode("utf-8", "replace")
            return r.status, raw
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return f"ERR:{e}", ""


def parse(url, status, html):
    rec = {"url": url, "status": status}
    if not html:
        return rec
    m = TITLE.search(html)
    rec["title"] = clean(m.group(1)) if m else None
    m = META.search(html) or META2.search(html)
    rec["meta_description"] = clean(m.group(1)) if m else None
    rec["h1"] = [clean(x) for x in H1.findall(html)]
    m = CANON.search(html)
    rec["canonical"] = unescape(m.group(1)) if m else None
    body = SCRIPT.sub(" ", html)
    body = re.sub(r"<nav.*?</nav>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<footer.*?</footer>", " ", body, flags=re.S | re.I)
    body = re.sub(r"<header.*?</header>", " ", body, flags=re.S | re.I)
    rec["word_count"] = len([w for w in TAG.sub(" ", body).split() if w.strip()])
    types = []
    for block in LD.findall(html):
        try:
            types.append(json.loads(block).get("@type"))
        except Exception:
            types.append("INVALID_JSON")
    rec["schema_types"] = types
    rec["html_bytes"] = len(html)
    return rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("start")
    ap.add_argument("--out", required=True)
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--max-pages", type=int, default=400)
    args = ap.parse_args()

    base = args.start.rstrip("/")
    origin = re.match(r"(https?://[^/]+)", base).group(1)

    # Sitemap is the canonical URL inventory.
    sm = fetch(f"{origin}/sitemap.xml")
    urls = re.findall(r"<loc>(.*?)</loc>", sm[1] or "", re.S)
    urls = [u.replace(origin, "").replace("https://www.maxcustomacrylics.com", "") for u in urls]
    urls = [u for u in urls if u.startswith("/")]

    # The sitemap filters some slugs out (isUsableSlug); add the raw inventory
    # from the database so pages missing from it are still audited.
    extra = []
    try:
        import os

        env = open(".env.local", encoding="utf-8-sig").read()
        key = re.search(r"NEXT_PUBLIC_SUPABASE_ANON_KEY=[\"']?([^\"'\r\n]+)", env).group(1).strip()
        su = re.search(r"NEXT_PUBLIC_SUPABASE_URL=[\"']?([^\"'\r\n]+)", env).group(1).strip()
        hdr = {"apikey": key, "Authorization": f"Bearer {key}"}
        for table, prefix in (
            ("products", "/en/products/"),
            ("blog_posts", "/en/blog/"),
            ("case_studies", "/en/projects/"),
        ):
            try:
                rq = urllib.request.Request(
                    f"{su}/rest/v1/{table}?select=slug", headers=hdr
                )
                with urllib.request.urlopen(rq, timeout=30) as r:
                    for row in json.load(r):
                        extra.append(prefix + row["slug"])
            except Exception as e:
                print(f"  [warn] {table}: {e}", file=sys.stderr)
    except Exception as e:
        print(f"  [warn] DB inventory skipped: {e}", file=sys.stderr)

    all_urls = sorted(set(urls) | set(extra))
    all_urls = [u for u in all_urls if not u.startswith("/en/admin")][: args.max_pages]
    print(f"crawling {len(all_urls)} URLs from {origin}")

    def work(path):
        status, html = fetch(origin + path)
        return parse(origin + path, status, html)

    results = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for rec in pool.map(work, all_urls):
            results.append(rec)

    import os

    os.makedirs(args.out, exist_ok=True)
    with open(f"{args.out}/pages.jsonl", "w", encoding="utf-8") as f:
        for rec in results:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    ok = [r for r in results if r["status"] == 200]
    print(f"done: {len(ok)}/{len(results)} returned 200 -> {args.out}/pages.jsonl")


if __name__ == "__main__":
    main()
