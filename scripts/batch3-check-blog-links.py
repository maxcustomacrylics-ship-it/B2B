#!/usr/bin/env python3
"""Check the internal-link rules on every published blog article.

Verifies, against a running site (local production build or the live site):

  * every internal href in the article body resolves (200, not 404/30x)
  * no article points at the same target more than twice  (SEO-RULES §3.2)
  * every article links to at least 3 sibling articles and 2 product pages
    (SEO-RULES §2.5)
  * every internal href carries the /en prefix            (SEO-RULES §3.1)

Usage:
    python3 scripts/batch3-check-blog-links.py http://localhost:3120
"""

import io
import json
import re
import sys
import urllib.error
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html import unescape

ANCHOR = re.compile(r"<a\b([^>]*)>(.*?)</a>", re.S | re.I)
HREF = re.compile(r'href="([^"]*)"', re.I)
TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")

FAIL = []

# The nine category pages are not product pages: SEO-RULES §2.5 asks for links
# to product detail pages.
CATEGORY_SLUGS = {
    "acrylic-accessories", "acrylic-boxes-2", "acrylic-displays-2",
    "acrylic-furniture", "acrylic-signs-2", "acrylic-trays-shelves",
    "acrylic-trophies", "custom-acrylic-products", "protective-products-2",
}


def clean(text):
    return WS.sub(" ", unescape(TAG.sub("", text))).strip()


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (audit)"})
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            return resp.status, resp.geturl(), resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        return exc.code, url, ""
    except Exception:  # noqa: BLE001
        return 0, url, ""


def main():
    base = sys.argv[1].rstrip("/")
    index = json.load(io.open("audits/batch3-local/blog-links.json", encoding="utf-8"))

    slugs = list(index.keys())
    articles = {}
    for slug in slugs:
        status, _, html = fetch(f"{base}/en/blog/{slug}")
        if status != 200:
            FAIL.append(f"article {slug} itself returns {status}")
            continue
        # The article body, its FAQ block and the related-content module are
        # the page's own links; the navigation and the sidebar are not.
        regions = []
        start = html.find("<article")
        end = html.find("</article>", start)
        if start != -1:
            regions.append(html[start:end])
        for anchor_id in ("faq-heading", "related-heading"):
            pos = html.find(f'id="{anchor_id}"')
            if pos == -1:
                continue
            block_start = html.rfind("<section", 0, pos)
            block_end = html.find("</section>", pos)
            if block_start != -1 and block_end != -1:
                regions.append(html[block_start:block_end])
        body = chr(10).join(regions)
        links = []
        for attrs, inner in ANCHOR.findall(body):
            m = HREF.search(attrs)
            if not m:
                continue
            links.append({"anchor": clean(inner), "href": m.group(1)})
        articles[slug] = links

    # ── every internal href resolves ───────────────────────────────────────
    targets = set()
    for links in articles.values():
        for l in links:
            href = l["href"]
            if href.startswith("http"):
                continue
            targets.add(href if href.startswith("/") else "/" + href)

    def check(url):
        return url, fetch(base + url)[0]

    with ThreadPoolExecutor(max_workers=8) as pool:
        statuses = dict(pool.map(check, sorted(targets)))

    for url, status in sorted(statuses.items()):
        if status != 200:
            FAIL.append(f"target {url} returns {status}")

    # ── rules per article ──────────────────────────────────────────────────
    report = []
    for slug, links in articles.items():
        internal = [l for l in links if not l["href"].startswith("http")]
        counts = Counter(l["href"] for l in internal)

        for href, n in counts.items():
            if n > 2:
                FAIL.append(f"{slug}: {href} linked {n}x (max 2)")

        for l in internal:
            if not l["href"].startswith("/en"):
                FAIL.append(f"{slug}: href missing /en prefix -> {l['href']}")

        blog_links = [l for l in internal if "/en/blog/" in l["href"]]
        product_links = [
            l for l in internal
            if "/en/products/" in l["href"]
            and l["href"].count("/") == 3
            and l["href"].rsplit("/", 1)[-1] not in CATEGORY_SLUGS
        ]
        if len(blog_links) < 3:
            FAIL.append(f"{slug}: only {len(blog_links)} blog links (need 3)")
        if len(product_links) < 2:
            FAIL.append(f"{slug}: only {len(product_links)} product links (need 2)")

        report.append(
            {
                "slug": slug,
                "internal": len(internal),
                "blog": len(blog_links),
                "product": len(product_links),
                "max_repeat": max(counts.values()) if counts else 0,
            }
        )

    report.sort(key=lambda r: (r["blog"], r["product"]))
    print(f"{'article':62} {'int':>4} {'blog':>5} {'prod':>5} {'max':>4}")
    for r in report:
        print(f"{r['slug'][:62]:62} {r['internal']:4d} {r['blog']:5d} {r['product']:5d} {r['max_repeat']:4d}")

    print()
    if FAIL:
        print(f"FAIL — {len(FAIL)} problem(s):")
        for f in FAIL:
            print("  ✗ " + f)
        sys.exit(1)
    print("PASS — every article: >=3 blog links, >=2 product links, <=2 repeats, all targets 200, all /en")


if __name__ == "__main__":
    main()
