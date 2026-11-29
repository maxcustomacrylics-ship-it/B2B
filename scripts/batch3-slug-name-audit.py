"""Batch 3 — detect products whose slug and name describe different things."""

import json
import re
import urllib.request

env = open(".env.local", encoding="utf-8-sig").read()
key = re.search(r"NEXT_PUBLIC_SUPABASE_ANON_KEY=[\"']?([^\"'\r\n]+)", env).group(1).strip()
url = re.search(r"NEXT_PUBLIC_SUPABASE_URL=[\"']?([^\"'\r\n]+)", env).group(1).strip()
req = urllib.request.Request(
    f"{url}/rest/v1/products?select=slug,name,description&order=slug",
    headers={"apikey": key, "Authorization": f"Bearer {key}"},
)
rows = json.load(urllib.request.urlopen(req))

STOP = {
    "custom", "acrylic", "products", "product", "display", "box", "boxes", "case",
    "stand", "rack", "tray", "trays", "sign", "signs", "signage", "holder",
    "cover", "panel", "panels", "shelf", "shelves", "part", "parts", "for", "and",
    "with", "the", "of", "in", "a", "new", "high", "end", "premium", "professional",
}

def toks(s):
    return {t for t in re.split(r"[^a-z0-9]+", s.lower()) if t and t not in STOP and len(t) > 1}

print(f"{'slug':42s} {'name':46s} {'slug词':22s} {'name词':26s} 判定")
print("─" * 150)
bad = []
for r in rows:
    st, nt = toks(r["slug"]), toks(r["name"])
    overlap = st & nt
    # A slug whose content words are all absent from the name (and vice-versa
    # for a meaningful name word) is a mismatch.
    missing = st - nt
    if st and not overlap and len(nt) >= 1:
        verdict = "❌ 完全不符"
        bad.append(r)
    elif len(missing) >= max(1, len(st) - 1) and len(st) > 1:
        verdict = "⚠️  词不符"
    else:
        verdict = "✅"
    print(f"{r['slug']:42s} {r['name'][:44]:46s} {','.join(sorted(st))[:20]:22s} {','.join(sorted(nt))[:24]:26s} {verdict}")

print("\n" + "=" * 100)
print(f"完全不符（slug 的内容词在 name 里一个都找不到）：{len(bad)} 个")
for r in bad:
    d = (r.get("description") or "")[:110]
    print(f"  /en/products/{r['slug']:40s} name = {r['name']}")
    print(f"      description: {d}")
