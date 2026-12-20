#!/usr/bin/env python3
"""
Publish the 19 newly-listed products as Pins to Pinterest.

Flow:
  1. Read product data (JSON) exported from Supabase.
  2. Create (or reuse) a board named "Custom Acrylic Products".
  3. Create one Pin per product using its first image, name, SEO description
     and a link back to the product page on maxcustomacrylics.com.

Usage:
  python scripts/pinterest_publish.py <products.json> <access_token>

The access token needs scopes: boards:read, boards:write, pins:read, pins:write.
"""
import json
import sys
import time
import urllib.request
import urllib.parse
import urllib.error

API = "https://api.pinterest.com/v5"
SITE = "https://www.maxcustomacrylics.com"
BOARD_NAME = "Custom Acrylic Products"

# Optional HTTP proxy for reaching api.pinterest.com (e.g. Clash on 127.0.0.1:7890).
# Pass --proxy http://127.0.0.1:7890 to use it.
PROXY = None
for a in sys.argv:
    if a.startswith("--proxy="):
        PROXY = a.split("=", 1)[1]
        sys.argv.remove(a)

KEYWORDS = {
    "acrylic-watch-display-stand": "acrylic watch display stand, watch display, retail display stand",
    "acrylic-award-brushed-metal-base": "acrylic award trophy, corporate trophy, crystal award",
    "acrylic-led-display-tower": "acrylic LED display tower, illuminated showcase, rotating display",
    "acrylic-3d-letter-sign": "acrylic 3D letter sign, dimensional letters, logo sign",
    "acrylic-knife-display-stand": "acrylic knife display stand, knife holder, display stand",
    "acrylic-shock-absorber-display-stand": "acrylic shock absorber display stand, parts display, A-frame stand",
    "acrylic-hexagon-decor": "acrylic hexagon decor, home decor, geometric decor",
    "amber-acrylic-document-rack": "acrylic document rack, office organizer, desk shelf",
    "acrylic-reading-stand": "acrylic reading stand, book holder, desktop stand",
    "magnetic-acrylic-box": "magnetic acrylic box, display box, storage box",
    "acrylic-rocking-sand-keychain": "acrylic keychain, rocking sand keychain, novelty pendant",
    "acrylic-clutch-purse-display-rack": "acrylic purse display rack, handbag display, retail rack",
    "acrylic-chewing-tobacco-display-stand": "acrylic display stand, retail floor display, product display",
    "acrylic-vape-display-cabinet": "acrylic vape display cabinet, vape display, retail cabinet",
    "acrylic-countertop-wine-display-stand": "acrylic wine display stand, bottle display, countertop display",
    "acrylic-bakery-display-case": "acrylic bakery display case, pastry display, countertop showcase",
    "amber-acrylic-bookshelf": "acrylic bookshelf, acrylic shelf, minimalist storage",
    "acrylic-flowing-sand-bear-keychain": "acrylic keychain, flowing sand keychain, bear pendant",
    "acrylic-christmas-ornaments": "acrylic christmas ornaments, holiday decor, christmas decoration",
}

BOARD_DESC = (
    "Custom acrylic products manufactured by Max Custom Acrylic — display stands, "
    "boxes, signs, trophies, home & office accessories and more. Every piece is cut, "
    "polished and printed to your drawing. Browse the collection at maxcustomacrylics.com."
)


def _opener():
    if PROXY:
        return urllib.request.build_opener(
            urllib.request.ProxyHandler({"http": PROXY, "https": PROXY})
        )
    return urllib.request.build_opener()


def api(token, path, method="GET", body=None):
    data = None
    headers = {"Authorization": f"Bearer {token}"}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data=data, headers=headers, method=method)
    try:
        r = _opener().open(req, timeout=30)
        return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")


def get_boards(token):
    status, data = api(token, "/boards?page_size=100")
    if status != 200:
        print("list boards failed", status, data)
        return []
    return data.get("items", [])


def find_or_create_board(token):
    boards = get_boards(token)
    for b in boards:
        if b.get("name", "").strip().lower() == BOARD_NAME.lower():
            print(f"reuse board: {b['name']} ({b['id']})")
            return b["id"]
    status, data = api(
        token, "/boards", "POST",
        {"name": BOARD_NAME, "description": BOARD_DESC, "privacy": "PUBLIC"},
    )
    if status not in (200, 201):
        raise RuntimeError(f"create board failed: {status} {data}")
    print(f"created board: {data['name']} ({data['id']})")
    return data["id"]


def create_pin(token, board_id, product):
    img = (product.get("images") or [{}])[0]
    img_src = img.get("src")
    if not img_src:
        return product["slug"], "NO_IMAGE", "no image"
    name = product["name"]
    desc = (product.get("description") or "").strip()
    kw = KEYWORDS.get(product["slug"], "")
    alt = img.get("alt") or name
    pin_desc = f"{name}. {desc}".strip()
    if kw:
        pin_desc += f" {kw}."
    pin_desc = pin_desc.strip()[:500]
    link = f"{SITE}/en/products/{product['slug']}"

    body = {
        "board_id": board_id,
        "title": name[:100],
        "description": pin_desc,
        "link": link,
        "media_source": {
            "source_type": "image_url",
            "url": img_src,
        },
        "alt_text": alt[:500] if alt else None,
    }
    status, data = api(token, "/pins", "POST", body)
    if status in (200, 201):
        return product["slug"], "OK", data.get("id", "")
    return product["slug"], f"ERR_{status}", str(data)[:200]


def main():
    if len(sys.argv) < 3:
        print("usage: pinterest_publish.py <products.json> <access_token>")
        sys.exit(1)
    products_path, token = sys.argv[1], sys.argv[2]
    with open(products_path, "r", encoding="utf-8") as f:
        products = json.load(f)

    print(f"{len(products)} products to publish")
    board_id = find_or_create_board(token)

    results = []
    for i, p in enumerate(products, 1):
        slug, status, detail = create_pin(token, board_id, p)
        results.append((slug, status, detail))
        print(f"[{i}/{len(products)}] {status}  {slug}  {detail}")
        time.sleep(0.6)  # be gentle with rate limits

    ok = [r for r in results if r[1] == "OK"]
    fail = [r for r in results if r[1] != "OK"]
    print("\n===== RESULT =====")
    print(f"OK: {len(ok)}  FAIL: {len(fail)}")
    for slug, status, detail in fail:
        print(f"  FAIL {status} {slug}: {detail}")


if __name__ == "__main__":
    main()
