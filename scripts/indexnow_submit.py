#!/usr/bin/env python3
"""
Submit all site URLs to Bing via the IndexNow protocol.

IndexNow lets you proactively ping Bing (and Yandex/Seznam/Naver) when pages
change, instead of waiting for the crawler to rediscover them.

Usage:
    python scripts/indexnow_submit.py            # submit all sitemap URLs
    python scripts/indexnow_submit.py --dry-run  # list URLs without submitting

The key file already ships in public/<key>.txt (deployed at the site root),
which proves domain ownership to the IndexNow endpoints.
"""
import json
import sys
import urllib.request
import urllib.error
import re

KEY = "9mf8ma6ijxmeo86fw4wyyq1lp3rrozxq"
SITEMAP = "https://www.maxcustomacrylics.com/sitemap.xml"
# IndexNow endpoints. Bing is the primary; the others honor the same protocol.
ENDPOINTS = [
    "https://www.bing.com/indexnow",
    "https://api.indexnow.org/indexnow",
]

PROXY = "http://127.0.0.1:7890"


def fetch(url):
    proxy = urllib.request.ProxyHandler({"http": PROXY, "https": PROXY})
    opener = urllib.request.build_opener(proxy)
    return opener.open(url, timeout=40)


def get_sitemap_urls():
    r = fetch(SITEMAP)
    xml = r.read().decode("utf-8", "ignore")
    return re.findall(r"<loc>(.*?)</loc>", xml)


def submit(urls):
    payload = json.dumps(
        {
            "host": "www.maxcustomacrylics.com",
            "key": KEY,
            "keyLocation": f"https://www.maxcustomacrylics.com/{KEY}.txt",
            "urlList": urls,
        }
    ).encode("utf-8")
    proxy = urllib.request.ProxyHandler({"http": PROXY, "https": PROXY})
    opener = urllib.request.build_opener(proxy)

    results = []
    for ep in ENDPOINTS:
        req = urllib.request.Request(
            ep,
            data=payload,
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        try:
            r = opener.open(req, timeout=40)
            results.append((ep, r.status, r.read().decode("utf-8", "ignore")[:120]))
        except urllib.error.HTTPError as e:
            results.append((ep, e.code, e.read().decode("utf-8", "ignore")[:120]))
        except Exception as e:
            results.append((ep, "ERR", repr(e)[:120]))
    return results


def main():
    dry = "--dry-run" in sys.argv
    urls = get_sitemap_urls()
    print(f"sitemap URLs found: {len(urls)}")

    if dry:
        for u in urls:
            print("  ", u)
        return

    # IndexNow caps a single request at 10,000 URLs; we have ~190, one batch.
    results = submit(urls)
    for ep, status, body in results:
        print(f"{ep} -> {status}")
        if status != 200:
            print(f"   body: {body}")

    print(f"\nsubmitted {len(urls)} URLs to IndexNow")


if __name__ == "__main__":
    main()
