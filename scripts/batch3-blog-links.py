"""Batch 3 — blog link audit: classify every markdown link in the published posts."""

import collections
import json
import re
import urllib.request

LINK = re.compile(r"\[([^\]]*)\]\(([^)\s]+)")

env = open(".env.local", encoding="utf-8-sig").read()
key = re.search(r"NEXT_PUBLIC_SUPABASE_ANON_KEY=[\"']?([^\"'\r\n]+)", env).group(1).strip()
url = re.search(r"NEXT_PUBLIC_SUPABASE_URL=[\"']?([^\"'\r\n]+)", env).group(1).strip()

req = urllib.request.Request(
    f"{url}/rest/v1/blog_posts?select=slug,title,content&order=slug",
    headers={"apikey": key, "Authorization": f"Bearer {key}"},
)
posts = json.load(urllib.request.urlopen(req))

SITE = "https://www.maxcustomacrylics.com"
kinds = collections.Counter()
per_post = []
external = []
malformed = []
self_domain = []

for p in posts:
    counts = collections.Counter()
    for text, href in LINK.findall(p.get("content") or ""):
        if not href.startswith("http"):
            kind = "internal" if href.startswith("/") else "relative"
        else:
            host = href.split("/")[2] if "//" in href else ""
            if host in ("www.maxcustomacrylics.com", "maxcustomacrylics.com"):
                kind = "self-domain-abs"
                self_domain.append((p["slug"], text, href))
            else:
                kind = "external"
                external.append((p["slug"], text, href))
        if href.startswith("/") and not href.startswith("/en"):
            kind = "internal-missing-en"
        if kind not in ("internal", "external", "self-domain-abs", "relative"):
            malformed.append((p["slug"], text, href, kind))
        counts[kind] += 1
        kinds[kind] += 1
    per_post.append((p["slug"], counts, sum(counts.values())))

print(f"博客文章数：{len(posts)}")
print(f"markdown 链接总数：{sum(kinds.values())}")
for k, v in kinds.most_common():
    print(f"   {k:22s} {v}")

print("\n── 内链数 <3 的文章 ──")
for slug, counts, total in sorted(per_post, key=lambda x: x[1]["internal"]):
    if counts["internal"] < 3:
        print(f"   {slug:78s} 内链 {counts['internal']}  总链接 {total}")

print("\n── 站内绝对 URL（应改成相对路径）──")
for slug, text, href in self_domain:
    print(f"   {slug:60s} {text[:40]:42s} {href}")

print("\n── 真外链 ──")
for slug, text, href in external:
    print(f"   {slug:60s} {text[:40]:42s} {href}")

print("\n── 畸形链接 ──")
for row in malformed:
    print(f"   {row}")

print("\n── 锚文本清单（全部链接）──")
all_links = []
for p in posts:
    for text, href in LINK.findall(p.get("content") or ""):
        all_links.append((p["slug"], text, href))
for slug, text, href in sorted(all_links):
    print(f"   {slug[:44]:46s} | {text[:52]:54s} | {href}")
