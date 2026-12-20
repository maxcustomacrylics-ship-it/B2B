#!/usr/bin/env python3
"""Inspect candidate landing pages for the 8 low-hanging-fruit queries."""
import os
import re
import html
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = "https://www.maxcustomacrylics.com"
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")
opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({"http": proxy, "https": proxy})
) if proxy else urllib.request.build_opener()

# query -> candidate landing paths
TARGETS = {
    "custom acrylic parts (192,15.4)": ["/en/products", "/en/products/custom-acrylic-products"],
    "acrylic signs (101,12.9)": ["/en/products/acrylic-signs-2"],
    "acrylic processing (25,17.6)": ["/en/capabilities", "/en/manufacturing"],
    "custom die cut acrylic signs (10,12.7)": ["/en/products/acrylic-signs-2", "/en/products/custom-acrylic-sign"],
    "custom shaped acrylic awards (14,13.6)": ["/en/products/acrylic-trophies", "/en/products/custom-shaped-acrylic-trophy"],
    "acrylic light panels custom (14,16.1)": ["/en/products/acrylic-light-box", "/en/products/acrylic-led-display-tower"],
    "acrylic+hotels (14,5.6)": ["/en/projects/luxury-hotel-acrylic-feature-wall", "/en/products/acrylic-hotel-supplies-tray"],
    "acrylic signs chicago (11,5.5)": ["/en/products/acrylic-signs-2", "/en/industries/advertising-signage"],
}

def fetch(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 (compatible; Audit/1.0)"})
    with opener.open(req, timeout=40) as r:
        return r.read().decode("utf-8", "replace")

def clean(s):
    return html.unescape(re.sub(r"\s+", " ", s)).strip()

def parse(p):
    t = re.search(r"<title[^>]*>(.*?)</title>", p, re.I | re.S)
    d = ""
    for m in re.finditer(r"<meta\s[^>]*>", p, re.I):
        tag = m.group(0)
        if re.search(r'name\s*=\s*["\']description["\']', tag, re.I):
            c = re.search(r'content\s*=\s*(["\'])(.*?)\1', tag, re.I | re.S)
            if c:
                d = clean(c.group(2)); break
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", p, re.I | re.S)
    body = re.sub(r"<script.*?</script>|<style.*?</style>", " ", p, flags=re.I | re.S)
    body = clean(re.sub(r"<[^>]+>", " ", body))
    return (clean(t.group(1)) if t else "", d, clean(h1.group(1)) if h1 else "", body)

def count(phrase, text):
    return len(re.findall(re.escape(phrase), text, re.I))

def main():
    allpaths = sorted({p for ps in TARGETS.values() for p in ps})
    pages = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(fetch, p): p for p in allpaths}
        for f in as_completed(futs):
            p = futs[f]
            try:
                pages[p] = parse(f.result())
            except Exception as e:
                pages[p] = ("", "", "", f"ERR {e}")
    for query, paths in TARGETS.items():
        print(f"\n===== {query} =====")
        for p in paths:
            t, d, h1, body = pages[p]
            print(f"  PATH {p}")
            print(f"    TITLE: {t}")
            print(f"    DESC : {d}")
            print(f"    H1   : {h1}")
            # count each significant word of the query in body
            words = [w for w in re.findall(r"[a-z]+", query.lower().split('(')[0]) if len(w) > 2 and w not in ('custom','the','for')]
            counts = ", ".join(f"{w}={count(w, body)}" for w in dict.fromkeys(words))
            print(f"    BODY len={len(body)} [{counts}]")

if __name__ == "__main__":
    main()
