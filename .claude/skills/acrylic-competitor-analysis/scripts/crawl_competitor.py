#!/usr/bin/env python3
"""
竞品站点抓取器（acrylic-competitor-analysis 本地辅助脚本）。

功能：
  1. 读 robots.txt，判断路径是否允许抓取（Disallow 检查）
  2. 拉 sitemap（支持 sitemap index 递归）
  3. 按路径把 URL 归类：分类页 / 产品页 / 应用行业页 / 服务页 / 博客 / 其他
  4. 抓取代表页面的 title / H1 / meta description
  5. 抓取页面上可见的正文词数（用于内容厚度判断）

严格约束：
  - 只抓公开页面，不登录、不过付费墙
  - 遵守 robots.txt
  - 单站请求间隔 >= 1 秒（--delay 可调，但不低于 1）
  - 单站页面数上限 --max-pages（默认 40）
  - TLS 使用标准校验

输出 JSON：{ domain, robots_ok, sitemap_urls[], categories{}, pages[], errors[] }
"""

import argparse
import gzip
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from urllib.robotparser import RobotFileParser

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

CATEGORY_PATTERNS = [
    ("category", [r"/(product-category|category|categories|collections?|shop-by|product-cat)/"]),
    ("application", [r"/(application|applications|industry|industries|solution|solutions|usages?|use-case)/"]),
    ("service", [r"/(service|services|capabilit|manufactur|process|technology|craft)/"]),
    ("blog", [r"/(blog|news|article|articles|resource|resources|guide|guides|insight)/"]),
    ("case", [r"/(case|cases|project|projects|portfolio|work)/"]),
    ("product", [r"/(product|products|pdp|item|items|shop)/"]),
]

STOPWORDS = set("""a an the and or of for to in on with from at by is are was were be been
this that these those it its as we you your our their they them he she his her
how what why when where which who whom whose can could should would will shall may
might must do does did done have has had not no nor so than then there here
about into over under again further once all any both each few more most other
some such only own same too very s t don now
""".split())


def fetch(url, timeout=25, retries=2):
    """返回 (status, body_text)。失败返回 (0, error)。"""
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": UA,
                "Accept-Language": "en-US,en;q=0.9",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Encoding": "gzip",
            })
            with urllib.request.urlopen(req, timeout=timeout) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                charset = r.headers.get_content_charset() or "utf-8"
                return r.status, raw.decode(charset, "replace")
        except urllib.error.HTTPError as e:
            return e.code, ""
        except Exception as e:
            if attempt == retries:
                return 0, str(e)
            time.sleep(2 * (attempt + 1))
    return 0, "exhausted"


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.h1 = []
        self.meta_desc = ""
        self.text = []
        self._in_title = False
        self._in_h1 = False
        self._skip_depth = 0
        self._script = False
        self._style = False

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "h1":
            self._in_h1 = True
        elif tag == "meta":
            n = (d.get("name") or "").lower()
            if n == "description" and d.get("content"):
                self.meta_desc = d["content"].strip()
        elif tag in ("script", "style", "noscript"):
            self._script = True
        elif tag in ("header", "footer", "nav", "aside"):
            self._skip_depth += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "h1":
            self._in_h1 = False
        elif tag in ("script", "style", "noscript"):
            self._script = False
        elif tag in ("header", "footer", "nav", "aside") and self._skip_depth:
            self._skip_depth -= 1

    def handle_data(self, data):
        if self._script:
            return
        t = data.strip()
        if not t:
            return
        if self._in_title:
            self.title += t
        elif self._in_h1:
            self.h1.append(t)
        elif not self._skip_depth:
            self.text.append(t)

    def body_words(self):
        words = []
        for chunk in self.text:
            for w in re.findall(r"[A-Za-z0-9''\-]+", chunk):
                if w.lower() not in STOPWORDS and len(w) > 2:
                    words.append(w.lower())
        return words


def robots_allows(rp, url):
    try:
        return rp.can_fetch(UA, url)
    except Exception:
        return True


def get_sitemap_urls(domain, delay):
    """返回 (urls, errors)。"""
    errors = []
    urls = []
    seen = set()
    queue = [f"https://{domain}/sitemap.xml",
             f"https://{domain}/sitemap_index.xml",
             f"https://{domain}/sitemap-index.xml"]
    tried = set()
    while queue:
        sm = queue.pop(0)
        if sm in tried:
            continue
        tried.add(sm)
        code, body = fetch(sm)
        time.sleep(delay)
        if code != 200 or not body:
            errors.append({"url": sm, "status": code})
            continue
        locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body, re.I)
        if not locs:
            continue
        # 有些站（如 WordPress + AIOSEO）用 <urlset> 而非 <sitemapindex>，
        # 但 <loc> 指向的是别的 sitemap 文件。两种情况都要递归。
        is_index = ("sitemapindex" in body.lower()
                    or all(re.search(r"\.xml(\?|$)", l, re.I) for l in locs[:3])
                    and len(locs) <= 50)
        if is_index:
            for l in locs:
                if l not in tried and l not in seen:
                    seen.add(l)
                    queue.append(l)
        else:
            for l in locs:
                if l not in seen:
                    seen.add(l)
                    urls.append(l)
    return urls, errors


def classify(url):
    path = urllib.parse.urlparse(url).path
    pl = path.lower()
    for name, pats in CATEGORY_PATTERNS:
        for p in pats:
            if re.search(p, pl):
                return name
    return "other"


def pick_representatives(urls, per_type=3):
    buckets = {}
    for u in urls:
        c = classify(u)
        buckets.setdefault(c, []).append(u)
    picked = []
    for c, lst in buckets.items():
        lst.sort()
        picked.extend((c, u) for u in lst[:per_type])
    return picked


def main():
    ap = argparse.ArgumentParser(description="Competitor site crawler")
    ap.add_argument("domain")
    ap.add_argument("--max-pages", type=int, default=40)
    ap.add_argument("--delay", type=float, default=1.2)
    ap.add_argument("--per-type", type=int, default=3)
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    if args.delay < 1.0:
        print("--delay 不得小于 1 秒（抓取礼仪）", file=sys.stderr)
        return 2

    domain = args.domain.replace("https://", "").replace("http://", "").strip("/")
    base = f"https://{domain}"
    out = {"domain": domain, "crawl_date": time.strftime("%Y-%m-%d"),
           "robots_ok": None, "robots_disallow": [], "sitemap_urls": [],
           "sitemap_errors": [], "categories": {}, "pages": [], "errors": [],
           "sampled": False, "notes": []}

    rp = RobotFileParser()
    rp.set_url(base + "/robots.txt")
    code, body = fetch(base + "/robots.txt")
    time.sleep(args.delay)
    if code == 200:
        rp.parse(body.splitlines())
        out["robots_ok"] = True
    else:
        out["robots_ok"] = True
        out["notes"].append("robots.txt 不可达（status %s），按允许抓取处理" % code)

    sm_urls, sm_err = get_sitemap_urls(domain, args.delay)
    out["sitemap_urls"] = sm_urls
    out["sitemap_errors"] = sm_err
    if not sm_urls:
        out["notes"].append("未取到 sitemap，后续结构分析受限")

    cats = {}
    for u in sm_urls:
        c = classify(u)
        cats.setdefault(c, []).append(u)
    out["categories"] = {k: {"count": len(v), "examples": v[:5]}
                         for k, v in sorted(cats.items(),
                                            key=lambda kv: -len(kv[1]))}

    picks = pick_representatives(sm_urls, args.per_type)
    if len(picks) > args.max_pages:
        picks = picks[:args.max_pages]
        out["notes"].append("页面采样数被 --max-pages 截断（sitemap 可能有更多页面）")

    for ctype, url in picks:
        if not robots_allows(rp, url):
            out["robots_disallow"].append(url)
            continue
        code, body = fetch(url)
        time.sleep(args.delay)
        if code != 200:
            out["errors"].append({"url": url, "status": code})
            continue
        p = PageParser()
        try:
            p.feed(body)
        except Exception as e:
            out["errors"].append({"url": url, "error": "parse: %s" % e})
            continue
        words = p.body_words()
        out["pages"].append({
            "url": url,
            "type": ctype,
            "status": code,
            "title": p.title.strip()[:200],
            "h1": " | ".join(p.h1).strip()[:200],
            "meta_description": p.meta_desc[:300],
            "body_word_count": len(words),
            "body_sample_words": words[:120],
        })

    out["sampled"] = bool(out["pages"])
    txt = json.dumps(out, ensure_ascii=False, indent=2)
    if args.out:
        with io.open(args.out, "w", encoding="utf-8", newline="\n") as f:
            f.write(txt)
        print("wrote %s (%d pages, %d sitemap urls)" %
              (args.out, len(out["pages"]), len(out["sitemap_urls"])))
    else:
        print(txt)
    return 0


if __name__ == "__main__":
    sys.exit(main())
