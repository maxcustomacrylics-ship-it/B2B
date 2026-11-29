"""
Extract every link that each published blog post renders, from the live site.

The blog bodies live in Supabase and reading them needs the service-role key.
The rendered pages are public, so the same inventory comes out of the HTML —
which is what actually matters, because that is what a crawler sees.

The surrounding sentence is captured too: a link can only be judged against
the claim it is attached to.

Output: audits/batch3-local/blog-links.json
"""

import io
import json
import re
import urllib.request

BASE = "https://www.maxcustomacrylics.com"
SLUGS = [
    "acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends",
    "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications",
    "everything-you-need-to-know-about-acrylic-display-boxes",
    "acrylic-vs-glass-for-custom-displays",
    "acrylic-vs-polycarbonate-for-custom-displays",
    "acrylic-vs-petg-differences",
    "uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project",
    "acrylic-vs-pvc-sheet-differences",
    "uv-resistant-acrylic-board-buying-guide",
    "uv-resistant-vs-standard-acrylic-difference",
    "anti-static-acrylic-board-for-electronics-and-cleanroom-applications",
    "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose",
    "how-to-choose-acrylic-thickness-for-your-project",
    "acrylic-signs-types-benefits-applications-and-customization-guide",
    "developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype",
    "a-complete-guide-to-acrylic-cutting-methods",
    "how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist",
]

ANCHOR = re.compile(r"<a\b([^>]*)>(.*?)</a>", re.S | re.I)
HREF = re.compile(r'href="([^"]*)"', re.I)
TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")


def clean(text: str) -> str:
    return WS.sub(" ", TAG.sub("", text)).strip()


out = {}
for slug in SLUGS:
    req = urllib.request.Request(
        f"{BASE}/en/blog/{slug}", headers={"User-Agent": "Mozilla/5.0 (audit)"}
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            html = resp.read().decode("utf-8", "replace")
    except Exception as exc:  # noqa: BLE001
        print(f"{slug}: FAILED {exc}")
        continue

    start = html.find("<article")
    end = html.find("</article>", start)
    body = html[start:end] if start != -1 else html
    flat = WS.sub(" ", body)

    links = []
    for attrs, inner in ANCHOR.findall(body):
        m = HREF.search(attrs)
        if not m:
            continue
        href = m.group(1)
        anchor = clean(inner)
        pos = flat.find(anchor) if anchor else -1
        context = flat[max(0, pos - 110): pos + len(anchor) + 110] if pos >= 0 else ""
        links.append({"anchor": anchor, "href": href, "context": context})

    out[slug] = links
    internal = [l for l in links if "/en/" in l["href"] or l["href"].startswith("/en")]
    print(f"{len(links):3d} links ({len(internal):2d} internal)  {slug[:64]}")

with io.open("audits/batch3-local/blog-links.json", "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
print("\nwrote audits/batch3-local/blog-links.json")
