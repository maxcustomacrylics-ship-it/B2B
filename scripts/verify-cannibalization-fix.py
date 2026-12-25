#!/usr/bin/env python3
"""Verify the P0 cannibalization fixes against live rendered pages."""
import http.client
import html
import re
import sys

HOST = "www.maxcustomacrylics.com"
PAGES = [
    "/en/products/acrylic-led-neon-sign", "/en/products/acrylic-face-shield",
    "/en/products/acrylic-certificate-frame", "/en/products/acrylic-partition-wall",
    "/en/products/acrylic-sign", "/en/products/custom-acrylic-sign",
    "/en/products/acrylic-displays-2", "/en/products/acrylic-signs-2",
    "/en/products/acrylic-boxes-2",
    "/en/blog/guides", "/en/blog/guides/buying-guides",
    "/en/blog/guides/material-guides", "/en/blog/guides/design-ideas",
    "/en/blog/guides/manufacturing-tips",
    "/en/blog/category/buying-guide", "/en/blog/category/case-studies",
    "/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide",
    "/en/blog/everything-you-need-to-know-about-acrylic-display-boxes",
    "/en/blog/complete-guide-to-custom-acrylic-products",
    "/en/services/bonding-assembly", "/en/materials",
]


def clean(s):
    return html.unescape(re.sub(r"<[^>]+>", " ", s or "")).strip()


def main():
    conn = http.client.HTTPSConnection(HOST, timeout=20)
    titles = {}
    for p in PAGES:
        try:
            conn.request("GET", p, headers={"Host": HOST, "Connection": "keep-alive"})
            resp = conn.getresponse()
            body = resp.read().decode("utf-8", "replace")
            if resp.status != 200:
                print(f"{resp.status} {p}", flush=True)
                continue
            t = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
            h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S | re.I)
            d = re.search(r'<meta\s+name=["\']description["\'][^>]*content=["\'](.*?)["\']', body, re.S | re.I)
            title = clean(t.group(1)) if t else ""
            titles[p] = title
            print(f"{p}\n  T: {title}\n  H: {clean(h1.group(1)) if h1 else ''}\n  D: {clean(d.group(1))[:140] if d else ''}", flush=True)
        except Exception as e:
            print(f"ERR {p}: {e}", flush=True)
            conn.close()
            conn = http.client.HTTPSConnection(HOST, timeout=20)
    dups = [t for t in set(titles.values()) if list(titles.values()).count(t) > 1]
    print(f"\nChecked {len(titles)} pages, duplicate titles: {dups}", flush=True)
    conn.close()


if __name__ == "__main__":
    main()
