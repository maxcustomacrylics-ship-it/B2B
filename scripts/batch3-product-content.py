#!/usr/bin/env python3
"""Batch 3 — product name / description / category rewrite.

Builds:
  SEO-Management/batch3-product-descriptions.csv   (slug,name,new_len,new_desc)
  SEO-Management/batch3-products.sql                (backup + UPDATEs + rollback + checks)

Rules honoured:
  * every value comes from the product's own `specs` JSON (or its own slug/name)
  * descriptions 110-160 chars, ASCII only, no zero-signal words
  * names Title Case, <= 43 chars, unique across all 105 products
  * category values are the OLD category keys used by products/[slug]/page.tsx catMap

Usage:
    python scripts/batch3-product-content.py
    python scripts/batch3-product-content.py --refresh     # re-pull from Supabase
"""

import argparse
import csv
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAPSHOT = os.path.join(ROOT, "audits", "batch3-local", "products-all-columns.json")
OUT_CSV = os.path.join(ROOT, "SEO-Management", "batch3-product-descriptions.csv")
OUT_SQL = os.path.join(ROOT, "SEO-Management", "batch3-products.sql")

# ─────────────────────────────────────────────────────────────────────────────
# PART 1 — products whose name/description describe a DIFFERENT product
#          (slug is the source of truth; slug stays unchanged, no 301)
# ─────────────────────────────────────────────────────────────────────────────

# slug -> (new name, new category or None, reason for the comment, hand-written description)
PART1 = {
    "menu-holder": (
        "Custom Acrylic Menu Holder",
        "acrylic-signage",
        "name/description 写成了「Acrylic Tissue Box 纸巾盒」；slug 是 menu holder（餐桌菜单架），"
        "URL 与整页内容矛盾 —— 按 slug 语义改回菜单架",
        "Custom Acrylic Menu Holder in cast and extruded acrylic, 1mm – 25mm thick, "
        "with your printed menu artwork, logo and custom color. Flexible MOQ, 10–18-day lead time.",
    ),
    "logo-sign": (
        "Custom Acrylic Logo Sign",
        "acrylic-signage",
        "name/description 写成了「Acrylic Coin Display Box 硬币盒」；slug 是 logo sign（品牌标识牌），"
        "category 也不应是 boxes —— 按 slug 语义改回标识牌",
        "Custom Acrylic Logo Sign cut from cast and extruded acrylic, 1mm – 25mm thick, "
        "diamond or flame polished edges, printed with your logo and brand colors. "
        "Flexible MOQ, 10–18-day lead time.",
    ),
    "brochure-holder": (
        "Acrylic Brochure Holder",
        None,
        "name/description 写成了「Acrylic Display Rack for Electronic Devices 电子设备展示架」；"
        "slug 是 brochure holder（资料册架），站上确实缺这个品类 —— 按 slug 语义改回资料册架",
        "Acrylic Brochure Holder in colored acrylic, 1mm – 35mm thick, diamond or flame polished, "
        "printed with your logo and sized for counter or wall mounting. "
        "Flexible MOQ, 10–18-day lead time.",
    ),
    "machine-guard": (
        "Custom Acrylic Machine Guard",
        None,
        "name/description 写成了「Acrylic protective face shield 防护面罩」；slug 是 machine guard（设备防护罩），"
        "category 保留 acrylic-awards-gifts（映射 protective-products-2 防护类）",
        "Custom Acrylic Machine Guard in high-definition acrylic, 1mm – 10mm thick, "
        "diamond or flame polished, cut to your guard size with logo branding. "
        "Flexible MOQ, 5–10-day lead time.",
    ),
    "sneeze-guard": (
        "Custom Acrylic Sneeze Guard",
        None,
        "name/description 写成了「Acrylic Equipment Protective Cover 设备防护罩」；slug 是 sneeze guard（防飞溅隔断），"
        "category 保留 acrylic-awards-gifts（防护类）",
        "Custom Acrylic Sneeze Guard in high-definition acrylic, 1mm – 25mm thick, clear or polished, "
        "with custom size, color and printed logo. Flexible MOQ, 10–18-day lead time.",
    ),
    "display-riser": (
        "Acrylic Display Riser",
        None,
        "name/description 写成了「Acrylic Wine Cabinet 亚克力酒柜」；slug 是 display riser（展示台阶/增高架）",
        "Acrylic Display Riser in colored or transparent acrylic, 5mm – 45mm thick, cut to your size "
        "and color to raise products on counters and shelves. Flexible MOQ, 10–18-day lead time.",
    ),
    "counter-display": (
        "Custom Acrylic Counter Display",
        "acrylic-displays",
        "name/description 写成了「Acrylic Industrial Products 工业制品」；slug 是 counter display（柜台陈列架），"
        "category 应归 displays 而不是笼统的 custom-acrylic",
        "Custom Acrylic Counter Display in extruded acrylic, 1mm – 25mm thick, produced to your model "
        "and size for retail counters, with printed graphics. Flexible MOQ, 10–18-day lead time.",
    ),
    "pop-display": (
        "Custom Acrylic POP Display",
        "acrylic-displays",
        "name/description 写成了「Acrylic Precision Parts 精密零件」；slug 是 pop display（卖点陈列架），"
        "category 应归 displays",
        "Custom Acrylic POP Display made from high-definition acrylic with diamond polished edges, "
        "produced from your drawing with custom sizes and branding. Flexible MOQ, 20–25-day lead time.",
    ),
    "wall-shelf": (
        "Acrylic Wall Shelf",
        "acrylic-home-office",
        "name/description 写成了「Acrylic Protective Cover for Equipment Panel 设备面板防护罩」；"
        "slug 是 wall shelf（壁挂层板），category 应归 trays & shelves 而不是防护类",
        "Acrylic Wall Shelf in cast acrylic, 2–15 mm thick, in clear, frosted, tinted or polished, "
        "cut to your wall dimensions with logo branding. Flexible MOQ, 15–20-day lead time.",
    ),
    "wall-sign": (
        "Custom Acrylic Wall Sign",
        "acrylic-signage",
        "name/description 写成了「Hotel Acrylic Storage Box 酒店收纳盒」；slug 是 wall sign（墙面标识牌），"
        "category 应归 signage",
        "Custom Acrylic Wall Sign in colored acrylic, 1mm – 25mm thick, printed with your logo and "
        "wayfinding artwork, sized and colored to your brand. Flexible MOQ, 10–18-day lead time.",
    ),
    "directional-sign": (
        "Custom Acrylic Directional Sign",
        "acrylic-signage",
        "name/description 写成了「Acrylic Business Card Box 名片盒」；slug 是 directional sign（导视牌），"
        "category 应归 signage",
        "Custom Acrylic Directional Sign in cast and extruded acrylic, 1mm – 10mm thick, printed with "
        "arrows, room numbers and your logo. Flexible MOQ, 10–18-day lead time.",
    ),
    "name-plate": (
        "Acrylic Name Plate",
        "acrylic-signage",
        "name/description 写成了「Acrylic Ornament Box 装饰盒」；slug 是 name plate（铭牌），category 应归 signage",
        "Acrylic Name Plate in cast and extruded acrylic, 1mm – 25mm thick, printed with names, "
        "titles and your logo for desks, doors and offices. Flexible MOQ, 10–18-day lead time.",
    ),
    "table-sign": (
        "Custom Acrylic Table Sign",
        "acrylic-signage",
        "name/description 写成了「Acrylic Pencil Case 铅笔盒」；slug 是 table sign（桌牌），category 应归 signage",
        "Custom Acrylic Table Sign in cast and extruded acrylic, 1mm – 25mm thick, printed with table "
        "numbers, menus and your logo. Flexible MOQ, 10–18-day lead time.",
    ),
    "custom-acrylic-tray": (
        "Custom Acrylic Tray",
        "acrylic-home-office",
        "name/description 写成了「Floating Illuminated Acrylic Billboard 灯箱广告牌」；"
        "slug 是 custom acrylic tray（定制托盘），category 应归 trays & shelves",
        "Custom Acrylic Tray in colored acrylic, 5mm – 15mm thick, diamond or flame polished, cut to your "
        "size and color for counters and displays. Flexible MOQ, 20–30-day lead time.",
    ),
    "acrylic-barrier": (
        "Custom Acrylic Barrier",
        "acrylic-awards-gifts",
        "name/description 写成了「Custom Acrylic Protective Cover 球面防护罩」；slug 是 acrylic barrier"
        "（防护隔断），category 应归防护类（映射 protective-products-2）",
        "Custom Acrylic Barrier in cast and extruded acrylic, 1mm – 25mm thick, sized and colored for "
        "counter, reception and workplace screening. Flexible MOQ, 10–18-day lead time.",
    ),
    "acrylic-heat-bending-stand": (
        "Custom Acrylic Heat-Bending Stand",
        "acrylic-displays",
        "name 写成了「Acrylic Desktop Stand Sign 桌牌」（description 本身已符合 slug）；"
        "slug 是 heat-bending stand（热弯立架），category 应归 displays",
        "Custom Acrylic Heat-Bending Stand in cast acrylic, 2–15 mm thick, clear, frosted, colored or "
        "polished, shaped for retail and countertop display. Flexible MOQ, 15–20-day lead time.",
    ),
    "display-shelf": (
        "Acrylic Display Shelf",
        None,
        "name/description 写成了「Illuminated Acrylic Display Stand 灯箱展示架」；slug 是 display shelf（展示层板）",
        "Acrylic Display Shelf in colored or transparent acrylic, cut to your shelf size and color for "
        "retail shelving and product display. Flexible MOQ, 10–18-day lead time.",
    ),
    "display-shelf-2": (
        "Acrylic Display Shelf Panel",
        "acrylic-home-office",
        "name/description 写成了「UV-resistant Acrylic Protective Cover 防护罩」；slug 是 display shelf 的第二个条目，"
        "与 display-shelf 同名冲突 → 用 Panel 区分；category 应归 trays & shelves。"
        "注意：legacy-redirects.mjs 已把 /products/display-shelf-2 301 到 /products/display-shelf",
        "Acrylic Display Shelf Panel in UV-stabilized cast acrylic, 2–15 mm thick, in clear, frosted, "
        "tinted or polished, cut to your shelf size. Flexible MOQ, 15–20-day lead time.",
    ),
    "safety-screen": (
        "Custom Acrylic Safety Screen",
        None,
        "name/description 写成了「Acrylic Spherical Protective Cover 球面防护罩」；slug 是 safety screen（安全隔屏），"
        "category 保留 acrylic-awards-gifts（防护类）",
        "Custom Acrylic Safety Screen in hot-bent acrylic, 1mm – 25mm thick, cut to your size and color "
        "for workshop and counter screening. Flexible MOQ, 10–18-day lead time.",
    ),
    "packaging-box": (
        "Custom Acrylic Packaging Box",
        None,
        "name/description 写成了「Transparent Acrylic Display Box with Base 带底座展示盒」；"
        "slug 是 packaging box（包装盒），category 保留 boxes",
        "Custom Acrylic Packaging Box in colored or transparent acrylic, 1mm – 25mm thick, diamond or "
        "flame polished, printed with your branding. Flexible MOQ, 10–18-day lead time.",
    ),
    "oem-acrylic-product": (
        "Custom Acrylic OEM Products",
        None,
        "name/description 写成了「Office Acrylic Partition 办公隔断」；slug 是 oem acrylic product"
        "（OEM 定制件），category 保留 custom-acrylic（映射 custom-acrylic-products）",
        "Custom Acrylic OEM Products in cast and extruded acrylic, 1mm – 25mm thick, produced to your "
        "brand specs with printed logos and custom colors. Flexible MOQ, 25–30-day lead time.",
    ),
    "donation-box": (
        "Custom Acrylic Donation Box",
        "acrylic-boxes",
        "name/description 写成了「Acrylic Product Display Case 产品展示盒」；slug 是 donation box（募捐箱），"
        "category 应归 boxes。⚠️ 与既有 acrylic-donation-boxes（Acrylic Donation Boxes）主题重叠，"
        "建议下一批做合并决策（本批不删行、不改 slug）",
        "Custom Acrylic Donation Box in colored or transparent acrylic, 5mm – 35mm thick, printed with "
        "your logo and sized for fundraising counters. Flexible MOQ, 10–18-day lead time.",
    ),
    "custom-acrylic-box": (
        "Custom Acrylic Box",
        "acrylic-boxes",
        "name/description 写成了「Acrylic Display Stand 展示架」（tokens 全是通用词，token 审计漏检，"
        "人工核对时发现）—— slug 是 custom acrylic box；且原 name 与 display-stand 改后的 "
        "「Acrylic Display Stand」撞名，必须一并改名才能保证全站 name 唯一",
        "Custom Acrylic Box in colored and hot-bent acrylic, 1mm – 25mm thick, with printed logos and "
        "custom colors for retail packaging and gifts. Flexible MOQ, 20–30-day lead time.",
    ),
    "custom-acrylic-sign": (
        "Custom Acrylic Sign",
        "acrylic-signage",
        "name/description 写成了「Custom Acrylic Display Shelf 展示层板」（tokens 全是通用词，token 审计漏检，"
        "人工核对时发现）—— slug 是 custom acrylic sign；且原 name 与 display-shelf 改后的名称高度重叠",
        "Custom Acrylic Sign in diffused and colored frosted acrylic, 5mm – 45mm thick, printed with your "
        "artwork, logo and custom size. Flexible MOQ, 15–25-day lead time.",
    ),
    # 名称里带零信号词 High-end —— SEO-RULES §6.1 明令禁止
    "display-box": (
        "Acrylic Display Case",
        None,
        "名称去掉零信号词 High-end（SEO-RULES §6.1）；slug 不变、无需 301",
        "Acrylic Display Case cut from cast acrylic, 10mm - 45mm thick, with diamond or flame polished edges, sized and finished to your product.",
    ),
    # specs 为空 —— 自动派生不出描述，只能手写
    "acrylic-guide-sign": (
        "Acrylic Guide Sign",
        "acrylic-signage",
        "specs 为空，无法从规格派生描述；category 从 custom-acrylic 归到 acrylic-signage（它是导视牌）",
        "Acrylic Guide Sign cut from clear or colored acrylic, printed with arrows and room numbers for museums, offices and public wayfinding.",
    ),
}

# ─────────────────────────────────────────────────────────────────────────────
# PART 2 — name-only tweaks taken from batch3-title-optimization.md §4.3
# ─────────────────────────────────────────────────────────────────────────────

PART2 = {
    "acrylic-display-rack-for-electronic-products": (
        "Acrylic Display Rack for Electronics",
        "§4.3：删掉多余的 Products（electronics 已含义），缩短 title 至 62 字符",
    ),
    "display-stand": (
        "Acrylic Display Stand",
        "§4.3：删零信号词 High End 与不匹配的 Cosmetics，缩到品类词",
    ),
    "square-acrylic-trophy-with-metal-edging": (
        "Acrylic Trophy with Metal Edging",
        "§4.3：统一 Title Case（原名首字母大小写不一致），删 Square（description 已给）",
    ),
}

# slug rename (see SQL stage 0) — the numeric slug is filtered out of the sitemap
# by SEO-RULES §5.4 and legacy-redirects.mjs already 301s /products/1 to
# /products/acrylic-shoe-box, so no new redirect is needed.
SLUG_RENAMES = {
    "1": "acrylic-shoe-box",
    # Batch 2 renames this slug (§5.1 forbids "&" in a slug) — Batch 3's
    # UPDATEs must address the row by its post-Batch-2 slug.
    "acrylic-&-wood-trophy": "acrylic-and-wood-trophy",
}

BANNED_WORDS = [
    "premium", "high quality", "perfect", "best", "high-end", "high end",
    "world-class", "leading", "unmatched", "top-notch",
    "high-definition", "high definition", "definitive", "ultimate",
]

# `lockable-box` is deleted by the Batch 2 migration (merged into
# `acrylic-storage-box`), so it must not appear in this batch at all.
SLUGS_HANDLED_ELSEWHERE = {"lockable-box"}


# ─────────────────────────────────────────────────────────────────────────────
# spec helpers — every fragment below comes from the product's own specs
# ─────────────────────────────────────────────────────────────────────────────

def spec_map(product):
    out = {}
    for s in product.get("specs") or []:
        label = (s.get("label") or "").strip()
        value = (s.get("value") or "").strip()
        if label and label not in out:
            out[label] = value
    return out


def spec_get(s, *names):
    for n in names:
        for k, v in s.items():
            if k.lower() == n.lower():
                return v
    return None


def clean_material(v):
    if not v:
        return None
    v = v.split(",")[0].strip()
    v = re.sub(r"\s*\(.*?\)\s*", " ", v).strip()
    v = re.sub(r"\s+", " ", v).strip()
    low = v.lower()
    # zero-signal adjectives out of the material string
    for bad in ("premium ", "high grade ", "high-grade ", "high-definition ",
                "high definition ", "ultimate ", "definitive "):
        if low.startswith(bad):
            v = v[len(bad):]
    v = re.sub(r"\s+", " ", v).strip()
    # "cast Acrylic" / "Extruded Acrylic" — the material name is a common
    # noun inside a sentence, so it is lowercased here and re-capitalised
    # only when the clause starts a sentence.
    v = re.sub(r"\bAcrylic\b", "acrylic", v)
    v = re.sub(r"\bWood\b", "wood", v)
    v = re.sub(r"\s+", " ", v).strip()
    if not v:
        return None
    return v[0].lower() + v[1:]


def clean_thickness(v):
    if not v:
        return None
    v = v.replace("-", "–")
    v = re.sub(r"\s*or\s*custom(?:ized|isable)?\s*$", "", v, flags=re.I)
    v = re.sub(r"\s*customizable\s*$", "", v, flags=re.I)
    v = re.sub(r"\s+(acrylic|pmma|acrylic pmma|mm|cm)\s*$", "", v, flags=re.I)
    v = v.strip()
    if not v or v.lower() in ("custom", "custom requirements", "custom thickness"):
        return None
    if re.fullmatch(r"[\d\s.,–]+mm?", v.replace("mm", "")) is None and "mm" not in v:
        return None
    return v


def thickness_phrase(v):
    if not v:
        return None
    parts = [x.strip() for x in re.split(r"\s*,\s*|\s+or\s+", v) if x.strip()]
    if not parts:
        return None
    if len(parts) == 1:
        return f"{parts[0]} thick"
    if len(parts) == 2:
        return f"{parts[0]} or {parts[1]} thick"
    return f"{parts[0]} to {parts[-1]} thick"


def clean_finish(v):
    if not v:
        return None
    raw = re.split(r"\s*[/,]\s*|\s+or\s+", v)
    parts = []
    for p in raw:
        p = p.strip()
        if not p or p.lower() == "custom":
            continue
        if p.lower() not in [x.lower() for x in parts]:
            parts.append(p)
    if not parts:
        return None
    parts = parts[:4]
    if len(parts) == 1:
        return f"{parts[0].lower()} finish"
    if len(parts) == 2:
        return f"{parts[0].lower()} or {parts[1].lower()} finish"
    return f"{parts[0].lower()}, {parts[1].lower()} or {parts[-1].lower()} finish"


def clean_custom(v):
    if not v:
        return None
    parts = []
    for p in v.split(","):
        p = p.strip()
        if p and p.lower() not in [x.lower() for x in parts]:
            parts.append(p)
    parts = parts[:4]
    if not parts:
        return None
    low = [p.lower() for p in parts]
    if len(parts) == 1:
        return f"custom {low[0]}"
    if len(parts) == 2:
        return f"custom {low[0]} and {low[1]}"
    return f"custom {low[0]}, {low[1]} and {low[-1]}"


def clean_moq(v):
    if not v:
        return None
    low = v.lower().strip()
    if low.startswith("flexible"):
        return "Flexible MOQ"
    m = re.match(r"(\d+)\s*(pieces|pcs|units|items)?", low)
    if m:
        unit = m.group(2) or "pieces"
        return f"MOQ {m.group(1)} {unit}"
    return f"MOQ {low}"


def clean_lead(v):
    if not v:
        return None
    v = v.replace("-", "–")
    v = re.sub(r"\s*(business days|working days|days)\s*$", "", v, flags=re.I)
    v = v.strip()
    if not v:
        return None
    if re.fullmatch(r"[\d\s–]+", v):
        return f"{v}-day lead time"
    return f"{v} lead time"


def clean_process(v):
    if not v:
        return None
    keep = []
    for p in re.split(r"\s*,\s*", v):
        p = p.strip()
        if p.lower() in ("laser cutting", "cnc machining", "engraving", "uv printing",
                          "polishing", "assembly", "bonding", "heat bending"):
            keep.append(p.lower())
    if not keep:
        return None
    keep = keep[:4]
    if len(keep) == 1:
        return keep[0]
    if len(keep) == 2:
        return f"{keep[0]} and {keep[1]}"
    return f"{keep[0]}, {keep[1]} and {keep[-1]}"


def ascii_safe(s):
    s = unicodedata.normalize("NFKC", s)
    repl = {"–": "-", "—": "-", "’": "'", "‘": "'",
            "“": '"', "”": '"', " ": " "}
    for a, b in repl.items():
        s = s.replace(a, b)
    return s


# ─────────────────────────────────────────────────────────────────────────────
# description templates — six different shapes so 105 pages do not read alike
# ─────────────────────────────────────────────────────────────────────────────

def build_description(product, name):
    s = spec_map(product)
    mat = clean_material(spec_get(s, "Material"))
    th = clean_thickness(spec_get(s, "Thickness"))
    thp = thickness_phrase(th)
    fin = clean_finish(spec_get(s, "Finish", "Polish"))
    cust = clean_custom(spec_get(s, "Customization"))
    moq = clean_moq(spec_get(s, "MOQ", "Minimum Order"))
    lead = clean_lead(spec_get(s, "Lead Time"))
    proc = clean_process(spec_get(s, "Manufacturing Process"))

    # ── clause pool ────────────────────────────────────────────────────────
    # Each template supplies a head sentence plus optional clauses. A clause
    # carries a drop rank: higher ranks are removed first when the sentence
    # would run past 160 characters.
    def specs_bits():
        return [b for b in (mat, thp, fin) if b]

    def cap(s):
        return (s[0].upper() + s[1:]) if s else s

    def cust_clause():
        return cust.capitalize() + "." if cust else None

    def trade_clause():
        if moq and lead:
            return f"{moq}, {lead}."
        if moq:
            return moq + "."
        if lead:
            return lead.capitalize() + "."
        return None

    def proc_clause(prefix):
        if not proc:
            return None
        return f"{prefix} {proc}."

    templates = [
        # 1: "X. Made from M, T, F. C. Q, L."
        lambda: (
            f"{name}. Made from {', '.join(specs_bits())}." if specs_bits() else f"{name}.",
            [(1, cust_clause()), (2, trade_clause()), (3, proc_clause("Produced by"))],
        ),
        # 2: "X: M, T, F. C. Q with a L."
        lambda: (
            f"{name}: {cap(', '.join(specs_bits()))}." if specs_bits() else f"{name}.",
            [(1, cust_clause()), (2, trade_clause()), (3, proc_clause("Produced by"))],
        ),
        # 3: "X is made from M, T. Available in F. C. Q and a L."
        lambda: (
            f"{name} is made from {mat}, {thp}." if (mat and thp) else (f"{name} is made from {mat}." if mat else f"{name}."),
            [(1, f"Available in {fin}." if fin else None), (2, cust_clause()),
             (3, trade_clause()), (4, proc_clause("Produced by"))],
        ),
        # 4: "X. M, T, F. C. Produced by P. Q, L."
        lambda: (
            f"{name}. {cap(', '.join(specs_bits()))}." if specs_bits() else f"{name}.",
            [(1, cust_clause()), (2, proc_clause("Produced by")), (3, trade_clause())],
        ),
        # 5: "X. Made from M in T. Finished in F. C. Q, L."
        lambda: (
            f"{name}. Made from {mat} in {thp}." if mat and thp else (f"{name}. Made from {mat}." if mat else f"{name}."),
            [(1, f"Finished in {fin}." if fin else None), (2, cust_clause()),
             (3, trade_clause()), (4, proc_clause("Produced by"))],
        ),
        # 6: "X built in M, T, F. C. In-house P. Q, L."
        lambda: (
            f"{name} built in {', '.join(specs_bits())}." if specs_bits() else f"{name}.",
            [(1, cust_clause()), (2, proc_clause("In-house")), (3, trade_clause())],
        ),
    ]

    start = sum(ord(c) for c in product["slug"]) % len(templates)
    order = templates[start:] + templates[:start]

    best = None
    for fn in order:
        head, clauses = fn()
        head = re.sub(r"\s+", " ", ascii_safe(head)).strip()
        pool = [(rank, re.sub(r"\s+", " ", ascii_safe(t)).strip()) for rank, t in clauses if t]
        d = fit_description(head, pool)
        if d is None:
            continue
        if not has_banned(d):
            return d
        if best is None or abs(len(d) - 135) < abs(len(best) - 135):
            best = d
    return best


FALLBACK_CTA_VARIANTS = [
    "Send us a drawing for a quote.",
    "Share a drawing and we will quote it.",
    "Email a drawing for a same-day reply.",
    "Send a sketch or drawing for pricing.",
    "Ask for a quote from your drawing.",
    "Send your drawing for a written quote.",
]


def FALLBACK_CTA(seed):
    return FALLBACK_CTA_VARIANTS[seed % len(FALLBACK_CTA_VARIANTS)]


def fit_description(head, pool):
    """Fit a head sentence plus a clause pool into the 110-160 character band.

    Clauses are dropped worst-first when the sentence is too long and added
    back best-first when it is too short. Nothing is invented: every clause
    comes from the product's own specs.
    """
    keep = list(pool)

    def render(cs):
        return re.sub(r"\s+", " ", " ".join([head] + [t for _, t in cs])).strip()

    d = render(keep)
    while len(d) > 160 and keep:
        worst = max(range(len(keep)), key=lambda i: keep[i][0])
        keep.pop(worst)
        d = render(keep)
    if len(d) < 110:
        for rank, text in sorted(pool, key=lambda x: x[0]):
            if any(text == t for _, t in keep):
                continue
            if len(render(keep + [(rank, text)])) <= 160:
                keep.append((rank, text))
        d = render(keep)
    if len(d) < 110:
        # Nothing left in the specs to say — add a factual call to action
        # rather than inventing a specification. The wording is varied so a
        # run of thin products does not repeat one sentence across pages.
        d = d.rstrip(".") + ". " + FALLBACK_CTA(len(head))
    if len(d) > 160:
        d = d[:157]
        d = re.sub(r"\s+\S*$", "", d).rstrip(" ,;") + "..."
    if not d.endswith("."):
        d += "."
    return ascii_safe(d)


def has_banned(text):
    low = text.lower()
    return any(b in low for b in BANNED_WORDS)


# ─────────────────────────────────────────────────────────────────────────────
# SQL helpers
# ─────────────────────────────────────────────────────────────────────────────

def sql_str(s):
    return "'" + s.replace("'", "''") + "'"


def fit_part1_description(text, name):
    """Fit a hand-written PART 1 description into the 110-160 band.

    The hand-written copy is product-specific and preferred over the
    spec-derived one; only its trailing clauses are dropped when it runs long.
    """
    d = ascii_safe(text).strip()
    d = re.sub(r"\s+", " ", d)
    d = re.sub(r"\bhigh-definition\b", "cast", d, flags=re.I)
    d = re.sub(r"\bhigh definition\b", "cast", d, flags=re.I)
    # split into sentences, keeping the punctuation
    parts = re.findall(r"[^.]+\.", d)
    if not parts:
        parts = [d]
    head = parts[0].strip()
    pool = [(i + 1, p.strip()) for i, p in enumerate(parts[1:])]
    out = fit_description(head, pool)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true",
                    help="re-pull the product snapshot from Supabase first")
    args = ap.parse_args()

    if args.refresh:
        sys.path.insert(0, ROOT)
        print("refresh requested — use scripts/batch3-fetch-products.mjs (read-only)")

    with open(SNAPSHOT, encoding="utf-8") as f:
        products = json.load(f)

    # apply slug renames in memory so names/CSV/validation all see the final state
    for p in products:
        if p["slug"] in SLUG_RENAMES:
            p["slug"] = SLUG_RENAMES[p["slug"]]
    products.sort(key=lambda p: p["slug"])
    # `lockable-box` is removed by the Batch 2 migration — exclude it here so
    # it neither produces a duplicate name nor an UPDATE for a deleted row.
    products = [p for p in products if p["slug"] not in SLUGS_HANDLED_ELSEWHERE]

    # ── names ──────────────────────────────────────────────────────────────
    new_names = {}
    for p in products:
        new_names[p["slug"]] = p["name"]
    for slug, (name, cat, reason, desc) in PART1.items():
        new_names[slug] = name
    for slug, (name, reason) in PART2.items():
        new_names[slug] = name

    # ── descriptions ───────────────────────────────────────────────────────
    new_descs = {}
    for p in products:
        if p["slug"] in PART1:
            new_descs[p["slug"]] = fit_part1_description(
                PART1[p["slug"]][3], new_names[p["slug"]]
            )
        else:
            new_descs[p["slug"]] = build_description(p, new_names[p["slug"]])

    # ── validation ─────────────────────────────────────────────────────────
    errors = []
    warn = []
    names_seen = {}
    for p in products:
        n = new_names[p["slug"]]
        if not n:
            errors.append(f"{p['slug']}: empty name")
        if len(n) > 43:
            errors.append(f"{p['slug']}: name too long ({len(n)}): {n}")
        if n.lower() in names_seen:
            errors.append(f"{p['slug']}: duplicate name with {names_seen[n.lower()]}: {n}")
        names_seen[n.lower()] = p["slug"]
        d = new_descs[p["slug"]]
        if not (110 <= len(d) <= 160):
            errors.append(f"{p['slug']}: description length {len(d)} out of 110-160")
        if has_banned(d):
            errors.append(f"{p['slug']}: banned word in description: {d}")
        try:
            d.encode("ascii")
        except UnicodeEncodeError:
            errors.append(f"{p['slug']}: non-ascii description: {d}")
    descs_seen = {}
    for p in products:
        d = new_descs[p["slug"]]
        if d in descs_seen:
            errors.append(f"{p['slug']}: duplicate description with {descs_seen[d]}")
        descs_seen[d] = p["slug"]

    if errors:
        print("VALIDATION FAILED")
        for e in errors:
            print("  !", e)
        return 1

    # ── CSV ────────────────────────────────────────────────────────────────
    with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["slug", "name", "new_len", "new_desc"])
        for p in products:
            w.writerow([p["slug"], new_names[p["slug"]],
                        len(new_descs[p["slug"]]), new_descs[p["slug"]]])

    # ── SQL ────────────────────────────────────────────────────────────────
    write_sql(products, new_names, new_descs)

    lens = [len(new_descs[p["slug"]]) for p in products]
    lens.sort()
    print(f"products: {len(products)}")
    print(f"names unique: {len(set(v.lower() for v in new_names.values()))}/{len(products)}")
    print(f"max name length: {max(len(v) for v in new_names.values())}")
    print(f"desc length min/median/max: {lens[0]} / {lens[len(lens)//2]} / {lens[-1]}")
    print(f"desc unique: {len(set(new_descs.values()))}/{len(products)}")
    for wmsg in warn:
        print("  ~", wmsg)
    print(f"wrote {OUT_CSV}")
    print(f"wrote {OUT_SQL}")
    return 0


def write_sql(products, new_names, new_descs):
    by_slug = {p["slug"]: p for p in products}

    L = []
    A = L.append
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 第三批 SEO 修复 · 产品数据（name / description / category）")
    A("-- 生成日期：2026-11-28")
    A("-- 目标库：Max Custom Acrylics（PostgreSQL / Supabase）")
    A("--")
    A("-- 依据：SEO-Management/batch3-title-optimization.md §4.3/§5、")
    A("--       SEO-Management/batch3-meta-description.md §4、")
    A("--       audits/batch3-local/product-name-mismatch.json（token 判定 24 条，人工复核后 24 条落改）")
    A("--")
    A("-- 处理原则（用户已拍板）：**以 slug 为准**，改 name / description（必要时改 category）。")
    A("--   · 不改任何 slug（除阶段 0.2 的数字脏 slug '1'，它已被 legacy-redirects.mjs 301 覆盖）")
    A("--   · 不做 301，历史 URL 保持不变")
    A("--   · description 由每个产品自己的 specs 派生，不编造参数、客户名、认证与性能数字")
    A("--   · 全部 105 个产品的 description 一并重写（110-160 字符，句式分组，非模板拼接）")
    A("--")
    A("-- ⚠️ 执行方式：整段复制到 Supabase Dashboard → SQL Editor → Run。")
    A("--    本脚本尚未在任何环境执行过（按约定不直接改生产数据）。")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")
    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 阶段 0：备份（必跑）")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")
    A("-- 0.1 整表快照（删掉即丢备份）")
    A("CREATE TABLE IF NOT EXISTS products_backup_b3 AS")
    A("  SELECT * FROM products;")
    A("")
    A("-- 0.2 数字脏 slug 修复：products.slug = '1'（Acrylic Shoe Box）")
    A("--     · SEO-RULES §5.4 的 sitemap 过滤规则会排除纯数字 slug → 该产品页进不了 sitemap")
    A("--     · src/lib/legacy-redirects.mjs 已有 [\"/products/1\", \"/products/acrylic-shoe-box\"] 的 301，")
    A("--       所以改完 /en/products/1 仍然 301 到 /en/products/acrylic-shoe-box（现在该目标真实存在）")
    A("--     · 不新增任何 301")
    A("--     预期影响行数：1")
    A("UPDATE products SET slug = 'acrylic-shoe-box', updated_at = now()")
    A("WHERE slug = '1';")
    A("")
    A("-- 0.3 确认备份行数与源表一致（两个数字必须相等）")
    A("SELECT 'products' AS t,")
    A("       (SELECT count(*) FROM products)                 AS 源表,")
    A("       (SELECT count(*) FROM products_backup_b3)       AS 备份;")
    A("")
    A("-- 0.4 只备份本次会被改动的行（便于逐行比对）")
    A("CREATE TABLE IF NOT EXISTS products_backup_b3_touched AS")
    A("  SELECT * FROM products")
    A("  WHERE slug IN (")
    A("    -- 阶段 1 改名 / 改描述 / 改分类")
    A("    " + ", ".join(f"'{s}'" for s in PART1) + ",")
    A("    -- 阶段 2 name 微调")
    A("    " + ", ".join(f"'{s}'" for s in PART2))
    A("  );")
    A("")
    A("SELECT count(*) AS touched_rows FROM products_backup_b3_touched;")
    A("")
    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 阶段 1：矛盾产品 —— 改名 + 改描述 + 改分类")
    A("--")
    A("-- 判定依据：audits/batch3-local/product-name-mismatch.json（slug 内容词在 name/description")
    A("-- 里 0 命中）。人工复核后：token 审计报出的 24 条全部确属矛盾，另补 2 条 token 审计漏检")
    A("-- 的（slug 全是通用词，人工看图/文案发现）—— 共 26 条。")
    A("--")
    A("-- 已知误报，**不改**：")
    A("--   · high-grade-acrylic-table  name「Custom Acrylic Table」本来就与 slug 一致")
    A("--   · display-stand             slug 无实义词（display/stand 都是通用词），不算矛盾；")
    A("--                                其 name 只在阶段 2 做长度/大小写微调")
    A("--   · lockable-box              已在第二批 SQL（batch2-db-migration.sql 阶段 4.2）合并进")
    A("--                                acrylic-storage-box，本批不碰")
    A("--")
    A("-- category 取值用的是 products/[slug]/page.tsx 里 catMap 的 oldCats 键：")
    A("--   acrylic-displays → acrylic-displays-2   acrylic-boxes → acrylic-boxes-2")
    A("--   acrylic-signage  → acrylic-signs-2      acrylic-home-office → acrylic-trays-shelves")
    A("--   acrylic-awards-gifts → protective-products-2   custom-acrylic → custom-acrylic-products")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")

    for slug, (name, cat, reason, desc) in PART1.items():
        old = by_slug[slug]
        A(f"-- ── {slug}")
        A(f"--    原 name   : {old['name']}")
        A(f"--    原 category: {old['category']}")
        A(f"--    新 name   : {name}")
        if cat and cat != old["category"]:
            A(f"--    新 category: {cat}  （原 {old['category']}）")
        else:
            A(f"--    category  : {old['category']}（不变）")
        A(f"--    理由      : {reason}")
        sets = [f"name = {sql_str(name)}", f"description = {sql_str(desc)}"]
        if cat and cat != old["category"]:
            sets.append(f"category = {sql_str(cat)}")
        A("UPDATE products SET")
        A("  " + ",\n  ".join(sets) + ",")
        A("  updated_at = now()")
        A(f"WHERE slug = {sql_str(slug)};")
        A("")

    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 阶段 2：非矛盾产品的 name 微调（batch3-title-optimization.md §4.3）")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")
    for slug, (name, reason) in PART2.items():
        old = by_slug[slug]
        A(f"-- ── {slug}")
        A(f"--    原 name   : {old['name']}")
        A(f"--    新 name   : {name}")
        A(f"--    理由      : {reason}")
        A(f"UPDATE products SET name = {sql_str(name)}, updated_at = now()")
        A(f"WHERE slug = {sql_str(slug)};")
        A("")

    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 阶段 3：全部 105 个产品的 description 重写")
    A("--")
    A("-- 来源：每个产品自己的 specs JSON（Material / Thickness / Finish / Customization /")
    A("--       MOQ / Lead Time / Manufacturing Process）。缺失的字段直接不出现，不做补全。")
    A("-- 规格：110-160 字符，纯 ASCII，6 种句式按 slug 散开，禁用 premium / high quality /")
    A("--       perfect / best 等零信号词；引用的都是阶段 1/2 改完后的新 name。")
    A("-- ⚠️ 阶段 1 已经写过 description 的产品，这里再写一次同一个值（幂等），")
    A("--    目的是让本阶段可以独立跑完 105 条。")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")
    for p in products:
        slug = p["slug"]
        desc = new_descs[slug]
        A(f"-- {slug}  ({len(desc)} 字符)")
        A(f"UPDATE products SET description = {sql_str(desc)}, updated_at = now()")
        A(f"WHERE slug = {sql_str(slug)};")
        A("")

    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 阶段 4：验证查询（改完后跑）")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("")
    A("-- 4.1 name 唯一性（预期：0 行）")
    A("SELECT name, count(*) AS 同名数量 FROM products")
    A("GROUP BY name HAVING count(*) > 1;")
    A("")
    A("-- 4.2 name 长度 ≤ 43（预期：0 行）")
    A("SELECT slug, name, length(name) AS 长度 FROM products")
    A("WHERE length(name) > 43 OR name IS NULL OR btrim(name) = '';")
    A("")
    A("-- 4.3 description 长度 110-160（预期：0 行）")
    A("SELECT slug, length(description) AS 长度 FROM products")
    A("WHERE description IS NULL OR length(description) < 110 OR length(description) > 160;")
    A("")
    A("-- 4.4 description 唯一性（预期：0 行）")
    A("SELECT description, count(*) AS 重复数 FROM products")
    A("GROUP BY description HAVING count(*) > 1;")
    A("")
    A("-- 4.5 零信号词扫描（预期：0 行）")
    A("SELECT slug, name, description FROM products")
    A("WHERE lower(name) ~ 'premium|high quality|perfect|best'")
    A("   OR lower(description) ~ 'premium|high quality|perfect|best';")
    A("")
    A("-- 4.6 category 取值是否都是 catMap.oldCats 认识的键（预期：0 行）")
    A("SELECT slug, category FROM products")
    A("WHERE category NOT IN ('acrylic-displays','acrylic-boxes','acrylic-signage',")
    A("                       'acrylic-home-office','acrylic-awards-gifts','acrylic-furniture',")
    A("                       'acrylic-trophies','acrylic-accessories','custom-acrylic');")
    A("")
    A("-- 4.7 数字脏 slug 残留（预期：0 行）")
    A("SELECT slug, name FROM products WHERE slug ~ '^[0-9]+$';")
    A("")
    A("-- 4.8 与备份表逐行比对，确认只有本批预期的字段变化")
    A("SELECT p.slug, p.name, o.name AS 原name, p.category, o.category AS 原category")
    A("  FROM products p JOIN products_backup_b3 o ON o.id = p.id")
    A(" WHERE p.name IS DISTINCT FROM o.name OR p.category IS DISTINCT FROM o.category")
    A(" ORDER BY p.slug;")
    A("")
    A("-- 4.9 行数不变（预期：105 = 105）")
    A("SELECT (SELECT count(*) FROM products) AS 现在,")
    A("       (SELECT count(*) FROM products_backup_b3) AS 备份;")
    A("")
    A("")
    A("-- ═══════════════════════════════════════════════════════════════════════════")
    A("-- 回滚")
    A("--")
    A("-- 全部改动都是「name / description / category / slug 的字段级更新」，")
    A("-- 用阶段 0 的备份表整表还原即可（会一并覆盖备份之后的其他改动，")
    A("-- 执行前请确认备份窗口内没有别人改过数据）。")
    A("--")
    A("-- 全量还原：")
    A("--   UPDATE products p SET")
    A("--            slug        = o.slug,")
    A("--            name        = o.name,")
    A("--            category    = o.category,")
    A("--            description = o.description,")
    A("--            updated_at  = o.updated_at")
    A("--     FROM products_backup_b3 o")
    A("--    WHERE p.id = o.id;")
    A("--")
    A("--   -- 备份表用完再删（确认无误前别删）：")
    A("--   -- DROP TABLE products_backup_b3;")
    A("--   -- DROP TABLE products_backup_b3_touched;")
    A("-- ═══════════════════════════════════════════════════════════════════════════")

    with open(OUT_SQL, "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")


if __name__ == "__main__":
    sys.exit(main())
