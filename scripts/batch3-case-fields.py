import re
import urllib.request

SLUGS = [
    "luxury-hotel-acrylic-feature-wall",
    "retail-chain-display-system",
    "museum-exhibition-acrylic-vitrines",
    "corporate-office-acrylic-partitions",
    "cosmetics-brand-retail-displays",
    "exhibition-stand-acrylic-construction",
]

SEED = {
    "luxury-hotel-acrylic-feature-wall": ("Grand Horizon Hotels Group", "Hospitality"),
    "retail-chain-display-system": ("TechStyle Electronics", "Retail"),
    "museum-exhibition-acrylic-vitrines": ("National Heritage Museum", "Museum & Culture"),
    "corporate-office-acrylic-partitions": ("NexGen Software Inc.", "Technology"),
    "cosmetics-brand-retail-displays": ("Lumiere Cosmetics", "Beauty & Cosmetics"),
    "exhibition-stand-acrylic-construction": ("GlobalTech Industries", "Manufacturing"),
}


def window(html, label, span=160):
    idx = html.find(label)
    return html[idx:idx + span] if idx >= 0 else ""


for slug in SLUGS:
    with urllib.request.urlopen(
        f"http://localhost:3120/en/projects/{slug}", timeout=30
    ) as r:
        html = r.read().decode("utf-8", "replace")
    print("═" * 70)
    print(slug)
    for label, seed in (("Client:", SEED[slug][0]), ("Industry:", SEED[slug][1])):
        w = window(html, label)
        # RSC payload: value is the 3rd backslash-quoted chunk after the label.
        parts = w.split('\\"')
        val = parts[3] if len(parts) > 3 else "?"
        mark = "" if val == seed else "   <-- 与 seed 不一致"
        print(f"   {label:10s} DB = {val!r} | seed = {seed!r}{mark}")
    # 图片：统计 <img src> 中属于该案例的
    srcs = set(re.findall(r'src="([^"]+)"', html))
    case_imgs = [s for s in srcs if "case" in s.lower()]
    print(f"   <img> 总数 {len(srcs)}；其中含 'case' 的 {len(case_imgs)}")
    for s in sorted(case_imgs)[:8]:
        print(f"      {s[:110]}")
