#!/usr/bin/env python3
"""Remove shared boilerplate and commercial intent words from product SEO fields.

Uses a single keep-alive HTTPS connection so 96 sequential PUTs do not pay
96 separate TLS handshakes (which time out intermittently on this network).
"""
import http.client
import json
import re
import sys

HOST = "www.maxcustomacrylics.com"
TEMPLATE = "bulk orders, fast sampling and worldwide shipping"

TITLE_SUFFIX_FIXES = {
    "acrylic-watch-display-stand": "| Three-Tier Cradle Set",
    "acrylic-clutch-purse-display-rack": "| Custom Retail Fixture",
    "custom-acrylic-trophy": "| Custom Engraved Award",
    "custom-acrylic-chair": "| Built to Your Dimensions",
    "high-grade-acrylic-table": "| Made to Your Size & Finish",
    "custom-acrylic-cover": "| Thermoformed to Your Shape",
    "custom-acrylic-sign": "| Frosted & Printed to Your Artwork",
    "custom-acrylic-display": "| Built to Your Drawings",
}

DESCRIPTION_EXTRAS = {
    "acrylic-magnetic-gift-box": " Sized and finished to your packaging requirements.",
}


def clean_meta(desc, slug):
    d = " ".join((desc or "").split())
    if len(d) < 100:
        d += DESCRIPTION_EXTRAS.get(slug, " Made to your dimensions and finish.")
    if len(d) > 160:
        cut = d[:160]
        pos = max(cut.rfind(". "), cut.rfind("; "))
        d = cut[:pos + 1] if pos > 100 else cut.rstrip(" ,;") + "."
    return d


def request(conn, method, path, body=None, cookie=None):
    headers = {"Host": HOST, "Connection": "keep-alive"}
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
        headers["Content-Length"] = str(len(data))
    if cookie:
        headers["Cookie"] = cookie
    conn.request(method, path, body=data, headers=headers)
    resp = conn.getresponse()
    text = resp.read().decode("utf-8", "replace")
    return resp.status, text, resp.getheader("Set-Cookie")


def main():
    apply = "--apply" in sys.argv
    env = dict(l.strip().split("=", 1) for l in open(".env.local", encoding="utf-8") if "=" in l)
    conn = http.client.HTTPSConnection(HOST, timeout=20)
    status, text, set_cookie = request(
        conn, "POST", "/api/admin/auth", {"password": env["ADMIN_PASSWORD"]}
    )
    if status != 200:
        raise RuntimeError(f"auth failed: {status} {text[:200]}")
    cookie = (set_cookie or "").split(";")[0]
    print("auth ok", flush=True)

    status, text, _ = request(conn, "GET", "/api/admin/products", cookie=cookie)
    products = json.loads(text)
    changes = []
    for p in products:
        slug = p["slug"]
        fields = {}
        meta = p.get("metaDescription") or ""
        if TEMPLATE in meta.lower():
            fields["metaDescription"] = clean_meta(p.get("description"), slug)
        st = p.get("seoTitle") or ""
        if slug in TITLE_SUFFIX_FIXES and "|" in st:
            head = st.split("|")[0].strip()
            fields["seoTitle"] = f"{head} {TITLE_SUFFIX_FIXES[slug]}"
        if fields:
            changes.append((slug, fields))

    print(f"Products: {len(products)}, to update: {len(changes)}", flush=True)
    if not apply:
        return

    ok = 0
    failed = []
    for i, (slug, fields) in enumerate(changes, 1):
        try:
            status, text, _ = request(conn, "PUT", "/api/admin/products/" + slug, fields, cookie)
            if status != 200:
                raise RuntimeError(f"HTTP {status}: {text[:120]}")
            ok += 1
        except Exception as e:
            print(f"  [FAIL] {slug}: {e}", flush=True)
            failed.append(slug)
            try:
                conn.close()
            except Exception:
                pass
            conn = http.client.HTTPSConnection(HOST, timeout=20)
        if i % 10 == 0 or i == len(changes):
            print(f"  progress {i}/{len(changes)} (ok={ok})", flush=True)
    print(f"Done: updated {ok}/{len(changes)}, failed={failed}", flush=True)
    conn.close()


if __name__ == "__main__":
    main()
