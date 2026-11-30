#!/usr/bin/env python3
"""
抓取**我们自己的**站点页面，实测 title / H1 / 正文词数。

用途：Schema B 的 our_title / our_h1 / our_content_depth 必须是实测值，
不能用清单里的推测值。只抓我们自己站上的公开页面，遵守 robots.txt。

用法：
    python3 scripts/crawl_our_site.py --out .work/our-pages.json \
        --delay 1.2 --max-pages 80
"""

import argparse
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

sys.stdout.reconfigure(encoding="utf-8")

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

SKIP_TAGS = {"script", "style", "noscript", "header", "footer", "nav",
              "aside", "svg", "form"}


class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.h1 = []
        self.meta_desc = ""
        self.chunks = []
        self._t = False
        self._h = False
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag in SKIP_TAGS:
            self._skip += 1
        if tag == "title":
            self._t = True
        elif tag == "h1":
            self._h = True
        elif tag == "meta" and (d.get("name") or "").lower() == "description":
            self.meta_desc = (d.get("content") or "").strip()

    def handle_endtag(self, tag):
        if tag == "title":
            self._t = False
        elif tag == "h1":
            self._h = False
        elif tag in SKIP_TAGS and self._skip > 0:
            self._skip -= 1

    def handle_data(self, data):
        t = data.strip()
        if not t:
            return
        if self._t:
            self.title += t + " "
            return
        if self._h:
            self.h1.append(t)
            return
        if self._skip:
            return
        self.chunks.append(t)


def robots_allows(url, ua=UA):
    p = urllib.parse.urlparse(url)
    robots = "%s://%s/robots.txt" % (p.scheme, p.netloc)
    try:
        req = urllib.request.Request(robots, headers={"User-Agent": ua})
        with urllib.request.urlopen(req, timeout=15) as r:
            txt = r.read().decode("utf-8", "replace")
    except Exception:
        return True, "robots.txt 不可达，按允许处理"
    ua_line = ua.split("/")[0]
    disallow = []
    in_ua = False
    for line in txt.splitlines():
        line = line.split("#")[0].strip()
        if not line:
            continue
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        k = k.strip().lower()
        v = v.strip()
        if k == "user-agent":
            in_ua = (v == "*" or ua_line.lower() in v.lower())
        elif k == "disallow" and in_ua and v:
            disallow.append(v)
    path = p.path
    for rule in disallow:
        if rule == "/":
            return False, "robots.txt 全站 Disallow"
        if path.startswith(rule):
            return False, "robots.txt Disallow: %s" % rule
    return True, "robots.txt 允许"


def fetch(url, timeout=25):
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            if r.headers.get("Content-Encoding") == "gzip":
                import gzip
                raw = gzip.decompress(raw)
            cs = r.headers.get_content_charset() or "utf-8"
            return r.status, raw.decode(cs, "replace"), r.geturl()
    except urllib.error.HTTPError as e:
        return e.code, "", url
    except Exception as e:
        return 0, str(e), url


def crawl(paths, delay, max_pages):
    results = []
    for path in paths[:max_pages]:
        url = "https://www.maxcustomacrylics.com" + path
        ok, why = robots_allows(url)
        if not ok:
            results.append({"url": url, "status": 0, "robots": why,
                            "skipped": True})
            print("SKIP %s (%s)" % (url, why))
            time.sleep(delay)
            continue
        code, body, final = fetch(url)
        if code != 200 or not body:
            results.append({"url": url, "status": code, "robots": why,
                            "final_url": final, "skipped": False})
            print("%s %s" % (code, url))
            time.sleep(delay)
            continue
        p = Parser()
        try:
            p.feed(body)
        except Exception:
            pass
        text = " ".join(p.chunks)
        words = len([w for w in re.split(r"\s+", text) if w.strip()])
        results.append({
            "url": url, "status": code, "robots": why, "final_url": final,
            "title": p.title.strip(), "h1": " | ".join(p.h1).strip(),
            "meta_description": p.meta_desc, "content_words": words,
            "skipped": False,
        })
        print("%s %-70s words=%-5d h1=%s"
              % (code, path, words, (" | ".join(p.h1).strip() or "")[:40]))
        time.sleep(delay)
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=".work/our-pages.json")
    ap.add_argument("--delay", type=float, default=1.2)
    ap.add_argument("--max-pages", type=int, default=80)
    ap.add_argument("--from-inventory",
                    default="SEO-Management/website-pages-inventory.md")
    ap.add_argument("--products-csv",
                    default="SEO-Management/batch3-product-descriptions.csv")
    args = ap.parse_args()

    paths = []
    # 分类页
    for slug, _t, _k in [
        ("acrylic-displays-2", "", ""), ("acrylic-boxes-2", "", ""),
        ("acrylic-signs-2", "", ""), ("acrylic-trays-shelves", "", ""),
        ("protective-products-2", "", ""), ("acrylic-furniture", "", ""),
        ("acrylic-trophies", "", ""), ("acrylic-accessories", "", ""),
        ("custom-acrylic-products", "", ""),
    ]:
        paths.append("/en/products/" + slug)
    # 工艺页 + 汇总
    for s in ["laser-cutting", "cnc-machining", "diamond-polishing",
              "uv-printing", "bonding-assembly", "oem-project-support"]:
        paths.append("/en/services/" + s)
    paths += ["/en/services", "/en/customization", "/en/materials",
              "/en/capabilities", "/en/manufacturing", "/en/quote",
              "/en/contact", "/en/blog", "/en/projects"]
    # NOTE: the 20 /en/industries/* pages were retired on 2026-11-30 and now
    # 301 to the closest category page, so they are no longer crawled as
    # separate pages of ours.
    # 产品页
    if os.path.exists(args.products_csv):
        import csv as _csv
        raw = io.open(args.products_csv, encoding="utf-8-sig").read()
        for r in _csv.DictReader(io.StringIO(raw)):
            slug = (r.get("slug") or "").strip()
            if slug and slug != "1" and "&" not in slug:
                paths.append("/en/products/" + slug)

    print("paths: %d" % len(paths))
    res = crawl(paths, args.delay, args.max_pages)
    io.open(args.out, "w", encoding="utf-8", newline="\n").write(
        json.dumps({"crawl_date": time.strftime("%Y-%m-%d"),
                    "pages": res}, ensure_ascii=False, indent=2))
    ok = sum(1 for r in res if r.get("status") == 200)
    print("\nwrote %s  (%d/%d 成功)" % (args.out, ok, len(res)))


if __name__ == "__main__":
    main()
