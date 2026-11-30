#!/usr/bin/env python3
"""
关键词策展与评分：把 harvest_keywords.py 的原始词池收敛成 100-200 个合格关键词，
并按 acrylic-competitor-analysis 的四维评分体系打分。

流程：
  1. 候选打分（证据强度 + 采购意图 + 业务相关性 + 长度偏好）
  2. 去重与近重复合并（保留证据最强的形态）
  3. 意图分类（搜索意图 + 采购意图 BOFU/MOFU/TOFU）
  4. 四维评分：采购价值30 / 意图强度25 / 业务相关性25 / 竞争可切入度20
  5. 与我们自己的 URL 清单比对，判 Gap 状态 + 意图匹配 + 蚕食

**所有搜索量 / KD / CPC / SERP 位次一律 Unknown。**

用法：
    python3 scripts/curate_keywords.py --pool .work/kw-us.json \
        --inventory SEO-Management/website-pages-inventory.md \
        --out-prefix .work/curated-us --target 150
"""

import argparse
import io
import json
import os
import re
import sys
import time
from collections import Counter, defaultdict

sys.stdout.reconfigure(encoding="utf-8")

# ---- 采购意图信号 --------------------------------------------------
PROC_SUBJ = {"manufacturer", "supplier", "factory", "vendor", "provider",
             "distributor", "wholesaler", "wholesale", "bulk"}
PROC_TRADE = {"custom", "bespoke", "made", "oem", "odm", "private", "label",
              "white", "b2b", "business", "contract", "sourcing"}
PROC_COMMERCIAL = {"moq", "minimum", "order", "lead", "time", "quote",
                   "quotation", "pricing", "price", "cost", "sample", "samples",
                   "prototype", "tooling", "production"}
PROC_SPEC = {"tolerance", "thickness", "mm", "sheet", "laser", "cutting",
             "cnc", "machining", "polishing", "polished", "printing", "bending",
             "bonding", "edge", "uv", "precision"}

BUY_VERBS = {"buy", "order", "purchase", "price", "cost", "quote", "hire"}
COMMERCIAL_MOD = {"best", "top", "review", "alternative", "versus", "vs",
                   "comparison", "compare", "leading", "professional"}
INFO_MOD = {"what", "how", "why", "guide", "learn", "meaning", "difference",
            "between", "tips", "ideas", "examples", "advantages", "benefits",
            "choose", "choosing", "select", "selection", "factors", "need",
            "should", "vs", "versus", "important", "know", "understand",
            "role", "types", "types of"}

# 中心名词（head noun）：短语必须含至少一个，否则不是"品类词"。
HEAD_NOUNS = {
    "display", "displays", "stand", "stands", "riser", "risers", "holder",
    "holders", "box", "boxes", "case", "cases", "tray", "trays", "shelf",
    "shelves", "sign", "signs", "signage", "trophy", "trophies", "award",
    "awards", "furniture", "table", "tables", "chair", "chairs", "stool",
    "frame", "frames", "organizer", "organiser", "rack", "racks", "showcase",
    "plinth", "plinths", "block", "blocks", "keychain", "keychains", "sheet",
    "sheets", "products", "panels", "lettering", "logo", "light", "lights",
    "led", "casework", "cabinet", "cabinets", "units", "kiosk", "pop",
    "counter", "countertop", "displaycase", "fabrication", "machining",
    "cutting", "printing", "polishing", "bending", "bonding", "manufacturer",
    "manufacturers", "supplier", "suppliers", "factory", "wholesale",
    "wholesaler", "oem", "odm", "customization", "project", "prototypes",
}

# 动词/信息型开头 —— 这类短语是文章标题而不是搜索品类词。
LEAD_VERBS = {
    "to", "how", "why", "what", "choose", "choosing", "select", "advantages",
    "benefits", "cost", "factors", "need", "should", "detailed", "much",
    "know", "understand", "learn", "guide", "tips", "ideas", "explore",
    "discover", "find", "compare", "review", "discuss", "understanding",
    "rollout", "checklist", "application", "applications", "size", "chart",
    "clean", "make", "build", "built", "design", "create", "getting",
    "everything", "introduction", "overview", "basic", "introduction",
}

# 我们的 8 条业务线
BUSINESS_LINES = {
    "Custom Acrylic Products": ["custom acrylic products", "custom acrylic",
                                 "acrylic products", "acrylic product"],
    "Custom Acrylic Display": ["display stand", "displays", "display",
                                "point of sale", "pop display", "retail display",
                                "product display", "showcase", "riser"],
    "Acrylic Boxes": ["box", "boxes", "packaging", "case", "cases"],
    "Acrylic Awards": ["award", "awards", "trophy", "trophies", "plaque",
                       "medal", "trophy display"],
    "Acrylic Signs": ["sign", "signs", "signage", "wayfinding", "sign holder"],
    "Acrylic Furniture": ["furniture", "table", "chair", "stool", "shelf",
                           "shelves", "tray", "trays", "organizer"],
    "Acrylic Fabrication": ["laser cutting", "cnc machining", "polishing",
                            "uv printing", "bending", "bonding", "fabrication",
                            "fabricator", "cutting", "machining", "manufacturing"],
    "OEM / ODM Acrylic Manufacturing": ["oem", "odm", "private label", "white label",
                                        "factory", "manufacturer", "supplier",
                                        "wholesale", "bulk", "moq"],
}

# 我们目录里真实存在的品类线（用于业务相关性判定）
CORE_LINES = {
    "Custom Acrylic Display", "Acrylic Boxes", "Acrylic Awards", "Acrylic Signs",
    "Acrylic Furniture", "Custom Acrylic Products",
    "Custom Acrylic Manufacturing", "Acrylic Fabrication",
}

# 竞品品牌词（不得进入我们的关键词清单 —— 不能去抢别人的品牌词）
BRAND_TOKENS = {"jayi", "jayiacrylic", "wetop", "mcpl", "marco", "polo",
                 "sk", "skdisplay", "makeup", "display", "sung", "night",
                 "knight", "sunday", "boce", "shineclouds", "chinov",
                 "acrylicedge", "mmtdisplay", "marcopolo"}

# 地域词（多为竞品站的多语言/多城市长尾，优先级低，单独标注）
GEO_TOKENS = {"seattle", "colchester", "manila", "singapore", "australia",
              "canada", "london", "birmingham", "manchester", "leeds",
              "new", "york", "california", "texas", "florida", "ohio",
              "chicago", "los", "angeles", "san", "francisco", "boston",
              "atlanta", "denver", "toronto", "vancouver", "sydney",
              "melbourne", "brisbane", "perth", "adelaide", "dubai", "india",
              "pakistan", "bangladesh", "vietnam", "indonesia", "thailand",
              "mexico", "brazil", "netherlands", "germany", "france", "spain",
              "italy", "poland", "turkey", "russia", "ukraine", "nigeria",
              "kenya", "south", "africa", "middle", "east", "asia", "europe",
              "america", "kingdom", "states", "united", "china", "guangdong",
              "shenzhen", "dongguan", "zhongshan", "huizhou", "guangzhou"}

# 竞品站出现的业务相关词根（归一化时用于判定单复数）
RELEVANT_ROOTS = {
    "acrylic", "pmma", "perspex", "plexiglass", "display", "stand", "riser",
    "holder", "box", "case", "tray", "shelf", "sign", "signage", "trophy",
    "award", "furniture", "frame", "custom", "manufacturer", "supplier",
    "factory", "wholesale", "oem", "odm", "fabrication", "laser", "cutting",
    "cnc", "machining", "polishing", "printing", "bending", "bonding",
    "point", "sale", "retail", "shop", "counter", "countertop", "cosmetic",
    "makeup", "lipstick", "jewelry", "electronics", "shoe", "watch", "phone",
    "museum", "exhibit", "exhibition", "trade", "show", "logo", "bottle",
    "storage", "organizer", "rack", "pop", "kiosk", "gift", "toy", "game",
    "puzzle", "mahjong", "calendar", "decor", "sample", "moq", "bulk",
    "order", "quote", "price", "cost", "lead", "tooling", "mould", "mold",
    "quality", "light", "led", "illuminated", "backlit", "clear", "colored",
    "color", "coloured", "frosted", "mirror", "multilayer", "layer", "thick",
    "thickness", "uv", "precision", "tolerance", "block", "keychain", "organiser",
}

# 泛修饰词（不承载主题，不参与目录承接判定）
GENERIC_TOKENS = {"custom", "acrylic", "pmma", "perspex", "plexiglass", "clear",
                  "transparent", "colored", "coloured", "white", "black", "made",
                  "size", "sizes", "direct", "near", "me", "price", "cost",
                  "logo", "design", "new", "best", "top", "high", "quality",
                  "products", "product", "online", "build", "built"}

# 泛科普/跨行业词（业务相关性低）
LOW_RELEVANCE = {"paint", "paints", "painting", "nails", "nail", "acid", "resin",
                 "fabric", "painter", "markers", "marker", "media", "stylus",
                 "clay", "cable", "modelling", "modeling", "roof", "coating"}

# 我们的品类主题词（来自 website-pages-inventory.md 的 9 个分类页 + 20 个行业页）
OUR_CATEGORY_TERMS = {
    "display": "Acrylic Displays", "stand": "Acrylic Displays",
    "riser": "Acrylic Displays", "showcase": "Acrylic Displays",
    "counter": "Acrylic Displays", "countertop": "Acrylic Displays",
    "vitrine": "Acrylic Displays", "pop": "Acrylic Displays",
    "box": "Acrylic Boxes", "case": "Acrylic Boxes",
    "packaging": "Acrylic Boxes", "insert": "Acrylic Boxes",
    "sign": "Acrylic Signs", "signage": "Acrylic Signs",
    "wayfinding": "Acrylic Signs", "lettering": "Acrylic Signs",
    "plaque": "Acrylic Signs", "tray": "Acrylic Trays & Shelves",
    "shelf": "Acrylic Trays & Shelves", "organizer": "Acrylic Trays & Shelves",
    "barrier": "Protective Products", "protective": "Protective Products",
    "screen": "Protective Products", "shield": "Protective Products",
    "furniture": "Acrylic Furniture", "table": "Acrylic Furniture",
    "chair": "Acrylic Furniture", "stool": "Acrylic Furniture",
    "trophy": "Acrylic Trophies", "trophies": "Acrylic Trophies",
    "award": "Acrylic Trophies", "medal": "Acrylic Trophies",
    "keychain": "Acrylic Accessories", "magnet": "Acrylic Accessories",
    "retail": "Retail Display", "store": "Retail Display",
    "cosmetic": "Cosmetics Display", "makeup": "Cosmetics Display",
    "lipstick": "Cosmetics Display", "perfume": "Cosmetics Display",
    "jewelry": "Jewelry Display", "jewellery": "Jewelry Display",
    "necklace": "Jewelry Display", "bracelet": "Jewelry Display",
    "watch": "Jewelry Display", "food": "Food Display",
    "cake": "Food Display", "bread": "Food Display",
    "restaurant": "Restaurant & Hospitality", "menu": "Restaurant & Hospitality",
    "napkin": "Restaurant & Hospitality", "serving": "Restaurant & Hospitality",
    "hotel": "Hotel Hospitality", "guest": "Hotel Hospitality",
    "amenities": "Hotel Hospitality", "toiletries": "Hotel Hospitality",
    "medical": "Medical & Healthcare", "healthcare": "Medical & Healthcare",
    "pharmaceutical": "Pharmaceutical", "pharma": "Pharmaceutical",
    "electronics": "Electronics Industry", "phone": "Electronics Industry",
    "laptop": "Electronics Industry", "monitor": "Electronics Industry",
    "industrial": "Industrial Equipment", "equipment": "Industrial Equipment",
    "advertising": "Advertising & Signage",
    "exhibition": "Exhibition & Trade Show", "trade": "Exhibition & Trade Show",
    "booth": "Exhibition & Trade Show", "museum": "Museum & Art Gallery",
    "gallery": "Museum & Art Gallery", "exhibit": "Museum & Art Gallery",
    "plinth": "Museum & Art Gallery", "education": "Education & Schools",
    "school": "Education & Schools", "estate": "Real Estate",
    "automotive": "Automotive", "packaging": "Packaging & Branding",
    "branding": "Packaging & Branding", "gift": "Packaging & Branding",
    "gifts": "Packaging & Branding", "office": "Office & Corporate",
    "corporate": "Office & Corporate", "desktop": "Office & Corporate",
    "desk": "Office & Corporate", "souvenir": "Custom Gifts",
    "laser": "Acrylic Fabrication", "cutting": "Acrylic Fabrication",
    "cnc": "Acrylic Fabrication", "machining": "Acrylic Fabrication",
    "polishing": "Acrylic Fabrication", "printing": "Acrylic Fabrication",
    "bending": "Acrylic Fabrication", "bonding": "Acrylic Fabrication",
    "material": "Acrylic Materials", "sheet": "Acrylic Materials",
    "manufacturing": "Acrylic Manufacturing", "factory": "Acrylic Manufacturing",
    "manufacturer": "Acrylic Manufacturing", "supplier": "Acrylic Manufacturing",
    "wholesale": "Acrylic Manufacturing", "oem": "Acrylic Manufacturing",
    "odm": "Acrylic Manufacturing", "bulk": "Acrylic Manufacturing",
}

# 我们的产品名（来自 batch3-product-descriptions.csv），用于判定"我们做不做这个"
OUR_PRODUCT_TOKENS = set()

# 我们的现有页面关键词（从 inventory 提取），用于 Gap 判定
OUR_TERMS = [
    "acrylic display", "display stand", "acrylic box", "box", "acrylic sign",
    "sign", "acrylic tray", "tray", "acrylic shelf", "shelf", "acrylic furniture",
    "furniture", "acrylic trophy", "trophy", "acrylic award", "award",
    "acrylic accessories", "accessories", "custom acrylic products",
    "laser cutting", "cnc machining", "diamond polishing", "uv printing",
    "bonding", "assembly", "oem", "materials", "capabilities", "projects",
    "blog", "guide", "protective", "clear acrylic", "colored acrylic",
]


def tokens(s):
    return s.split()


def has_any(toks, vocab):
    return any(t in vocab for t in toks)


def procurement_intent(toks):
    """采购意图（BOFU/MOFU/TOFU）。

    BOFU —— 明确找供应商/下单：供应商主体词、定制/贴牌交易词、报价交期商业词。
    MOFU —— 比较与选型阶段：best/top/review/how to choose，以及纯工艺规格词。
    TOFU —— 泛品类浏览，无明确采购动作。
    """
    if has_any(toks, PROC_SUBJ) or has_any(toks, PROC_TRADE) \
       or has_any(toks, PROC_COMMERCIAL):
        return "BOFU"
    if has_any(toks, INFO_MOD) or has_any(toks, COMMERCIAL_MOD):
        return "MOFU"
    if has_any(toks, PROC_SPEC):
        return "MOFU"
    return "TOFU"


def search_intent(toks):
    """搜索意图（标准 SEO 四分类）。

    - Transactional：已带下单动作（buy/order/price/quote）或定制动作（custom/oem/odm）
    - Commercial：供应商比较型（manufacturer/supplier/factory/wholesale/bulk）+ 对比修饰
    - Informational：知识型修饰（how/what/guide/benefits...）
    采购意图（BOFU/MOFU/TOFU）由 procurement_intent() 单独判定，二者正交。
    """
    if has_any(toks, BUY_VERBS) or has_any(toks, PROC_TRADE):
        return "Transactional"
    if has_any(toks, INFO_MOD):
        return "Informational"
    if has_any(toks, PROC_SUBJ) or has_any(toks, COMMERCIAL_MOD):
        return "Commercial"
    if has_any(toks, PROC_COMMERCIAL):
        return "Commercial"
    return "Commercial"


def business_lines_hit(toks):
    hits = []
    for line, kws in BUSINESS_LINES.items():
        for kw in kws:
            if " " in kw:
                if kw in " ".join(toks):
                    hits.append(line)
                    break
            elif kw in toks:
                hits.append(line)
                break
    return hits


def evidence_confidence(rec):
    """证据可信程度（SKILL.md §4.1）。

    High   —— 出现在 >=2 个不同竞品域名，或 >=2 个不同页面（竞品自身 title/h1/meta/slug）
    Medium —— 单一竞品域名的多个页面
    Low    —— 单一页面的低信息量 slug 片段
    """
    ev = rec["evidence"]
    domains = {e.get("domain") for e in ev if e.get("domain")}
    urls = {e.get("url") for e in ev if e.get("url")}
    placements = {e.get("placement", "") for e in ev}
    strong = any(pl in ("title", "h1", "meta_description", "slug", "suggest")
                 for pl in placements)
    if not strong:
        return "Low"
    if len(domains) >= 2 or len(urls) >= 2:
        return "High"
    return "Medium"


def has_numeric_artifact(toks):
    """数字伪影，如 ISO 9001 切出的 "9001 custom acrylic"、型号编号。"""
    for t in toks:
        if re.search(r"\d", t):
            return True
    return False


def catalog_fit(toks):
    """判定这个词我们目录能否承接，以及承接强度。

    strong  —— 命中我们的品类线，且我们的产品名里也有该主题词
               （说明这个品类我们已经在做，页面应该存在或该补）
    partial —— 命中我们的品类线，但我们没有该具体产品（需要新建产品页）
    None    —— 完全不命中我们的品类线（对我们没有承接价值）
    """
    lines = []
    for t in toks:
        ln = OUR_CATEGORY_TERMS.get(t)
        if ln and ln not in lines:
            lines.append(ln)
    if not lines:
        return None, []
    topic_toks = [t for t in toks
                  if t not in PROC_SUBJ and t not in PROC_TRADE
                  and t not in PROC_COMMERCIAL and t not in PROC_SPEC
                  and t not in GENERIC_TOKENS and t not in INFO_MOD
                  and t not in COMMERCIAL_MOD]
    has_product = any(t in OUR_PRODUCT_TOKENS for t in topic_toks)
    return ("strong" if has_product else "partial"), lines


def score(p, toks, our_term_hits, serp_note=None):
    """返回 (分项 dict, 总分)。"""
    n = len(toks)
    proc = procurement_intent(toks)
    si = search_intent(toks)

    # 1) 采购价值 0-30
    #    越接近"找供应商下单"越有采购价值；纯定制词次之；纯品类词最低。
    if has_any(toks, PROC_SUBJ):
        pv = 30
    elif has_any(toks, PROC_COMMERCIAL):
        pv = 25
    elif has_any(toks, PROC_TRADE):
        pv = 22
    elif proc == "BOFU":
        pv = 16
    elif has_any(toks, INFO_MOD):
        pv = 8
    else:
        pv = 12

    # 2)  意图强度 0-25
    if si == "Transactional":
        iv = 25
    elif si == "Commercial":
        iv = 22
    elif has_any(toks, INFO_MOD):
        iv = 10
    else:
        iv = 15

    # 3) 业务相关性 0-25
    #    判定基准是**我们自己的目录**（分类页 / 行业页 / 产品名），
    #    而不是泛泛的品类词 —— 一个词即使含 "acrylic box"，
    #    如果我们目录里根本没有对应品类，它对我们就没有承接价值。
    if has_any(toks, LOW_RELEVANCE):
        rel = 0
    elif not has_any(toks, HEAD_NOUNS):
        rel = 0
    else:
        hits = business_lines_hit(toks)
        core = [h for h in hits if h in CORE_LINES]
        fit, lines = catalog_fit(toks)
        if fit == "strong":
            rel = 25
        elif fit == "partial":
            rel = 18
        elif len(core) >= 2:
            rel = 14
        elif len(core) == 1:
            rel = 10
        elif hits:
            rel = 6
        else:
            rel = 4

    # 4) 竞争可切入度 0-20
    # 无 KD 数据 → 用可观测代理：
    #   (a) 有多少个不同竞品域名在打这个词（覆盖越广 = 越集中 = 越难）
    #   (b) 该词在单一竞品站内出现多少次（出现多 = 该站为它建了产品线 = 权重高）
    domains = {e.get("domain") for e in p["evidence"] if e.get("domain")}
    n_dom = len(domains)
    if n_dom >= 4:
        comp = 9
    elif n_dom == 3:
        comp = 12
    elif n_dom == 2:
        comp = 15
    elif n_dom == 1:
        # 只有一个竞品在做这个词 → 可能是对方的私域品类词，我们跟进价值低
        comp = 13
    else:
        comp = 17
    # 该词在竞品站内被反复建设（对方已围绕它布局）→ 更难切入
    uniq = p["unique_evidence"]
    if uniq >= 10:
        comp = max(6, comp - 4)
    elif uniq >= 6:
        comp = max(8, comp - 3)
    elif uniq >= 3:
        comp = max(10, comp - 1)
    # 来自真实用户行为（autocomplete）→ 需求独立，+1
    if any(e.get("source_type") == "autocomplete" for e in p["evidence"]):
        comp = min(20, comp + 1)

    total = pv + iv + rel + comp
    return {"purchase": pv, "intent": iv, "relevance": rel,
            "competition": comp, "total": total,
            "search_intent": si, "procurement_intent": proc,
            "business_lines": business_lines_hit(toks)}


def head_noun(phrase):
    """取短语里的中心名词（品类词），用于家族归并。"""
    toks = phrase.split()
    hits = [t for t in toks if t in HEAD_NOUNS]
    if not hits:
        return "other"
    # 取最靠后的中心名词（英语里中心名词通常在末尾）
    return hits[-1]


def family_key(phrase):
    """家族键 = 中心名词 + 采购修饰类型。

    同家族 = 同一品类 + 同一种采购修饰（例如所有 "... box supplier"），
    用于限制一个家族在最终清单里的席位。
    """
    toks = phrase.split()
    hn = head_noun(phrase)
    if has_any(toks, PROC_SUBJ):
        mod = "proc"
    elif has_any(toks, PROC_COMMERCIAL):
        mod = "comm"
    elif has_any(toks, PROC_TRADE):
        mod = "trade"
    else:
        mod = "plain"
    return "%s|%s" % (hn, mod)


def is_structural(phrase):
    """结构词 = 采购主体词 + 品类词（代表站点分类/栏目层级），如
    "acrylic display stand manufacturer"。这类词对应可长期占位的页面。"""
    toks = phrase.split()
    if not has_any(toks, PROC_SUBJ):
        return False
    return has_any(toks, HEAD_NOUNS)


def normalize_ph(p):
    """把近重复形态归一：单复数 + 词序无关去重键。"""
    toks = p.split()
    simple = []
    for t in toks:
        if t.endswith("ies") and len(t) > 4:
            simple.append(t[:-3] + "y")
        elif t.endswith("es") and len(t) > 3 and t[:-2] in RELEVANT_ROOTS:
            simple.append(t[:-2])
        elif t.endswith("s") and len(t) > 3 and t[:-1] in RELEVANT_ROOTS:
            simple.append(t[:-1])
        else:
            simple.append(t)
    return " ".join(simple)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pool", required=True)
    ap.add_argument("--inventory", default="SEO-Management/website-pages-inventory.md")
    ap.add_argument("--out-prefix", default=".work/curated")
    ap.add_argument("--target", type=int, default=150)
    ap.add_argument("--market", default="us")
    ap.add_argument("--domain", default="maxcustomacrylics.com")
    ap.add_argument("--products-csv",
                    default="SEO-Management/batch3-product-descriptions.csv")
    args = ap.parse_args()

    # 载入我们的产品名（判定"我们做不做这个品类"）
    if args.products_csv and os.path.exists(args.products_csv):
        import csv as _csv
        raw = io.open(args.products_csv, encoding="utf-8-sig").read()
        for r in _csv.DictReader(io.StringIO(raw)):
            nm = (r.get("name") or "") + " " + (r.get("slug") or "")
            for t in nm.lower().replace("-", " ").split():
                if len(t) > 2:
                    OUR_PRODUCT_TOKENS.add(t)
        print("our product tokens loaded: %d" % len(OUR_PRODUCT_TOKENS))

    pool = json.load(io.open(args.pool, encoding="utf-8"))
    ph = pool["phrases"]
    print("pool: %d phrases | market=%s" % (len(ph), args.market))

    # ---- 评分 ----
    scored = []
    skipped = Counter()
    for p in ph:
        toks = p["phrase"].split()
        if len(toks) < 2:
            skipped["too_short"] += 1
            continue
        if has_numeric_artifact(toks):
            skipped["numeric_artifact"] += 1
            continue
        if any(t in BRAND_TOKENS for t in toks):
            skipped["brand_token"] += 1
            continue
        if any(t in GEO_TOKENS for t in toks):
            skipped["geo_token"] += 1
            continue
        if toks[0] in LEAD_VERBS:
            skipped["verb_initial"] += 1
            continue
        if not has_any(toks, HEAD_NOUNS):
            skipped["no_head_noun"] += 1
            continue
        sc = score(p, toks, None)
        if sc["relevance"] == 0:
            skipped["low_relevance"] += 1
            continue
        rec = dict(p)
        rec.update(sc)
        rec["evidence_confidence"] = evidence_confidence(rec)
        rec["is_geo"] = any(t in GEO_TOKENS for t in toks)
        rec["is_brand"] = any(t in BRAND_TOKENS for t in toks)
        scored.append(rec)
    print("after relevance filter: %d  (skipped: %s)"
          % (len(scored), dict(skipped)))

    # ---- 去重（近重复合并，保留证据最强 + 形态最短最自然）----
    best = {}
    for r in scored:
        key = normalize_ph(r["phrase"])
        prev = best.get(key)
        if prev is None:
            best[key] = r
        else:
            # 取总分高者；同分取更短（更自然）的形态
            if (r["total"], -r["n"]) > (prev["total"], -prev["n"]):
                best[key] = r
    dedup = list(best.values())
    print("after dedup: %d" % len(dedup))

    # ---- 取目标数量 ----
    # 准入门槛（SKILL.md §Phase 6）：evidence_confidence 至少 Medium。
    # Low 的词不进机会清单，单列"待验证区"。
    dedup.sort(key=lambda r: (-r["total"], -r["unique_evidence"], r["phrase"]))
    eligible = [r for r in dedup if r["evidence_confidence"] != "Low"]
    pending = [r for r in dedup if r["evidence_confidence"] == "Low"]
    print("confidence gate: eligible=%d, pending(Low)=%d"
          % (len(eligible), len(pending)))

    # ---- 家族去偏：按"品类家族"限制每个家族入选数量 ----
    # 不限家族的话，选出的 150 个词会被单个竞品的同一条产品线占满
    # （例如某站 20+ 个 "hotel organizer tray" 变体）。
    for r in eligible:
        r["family"] = family_key(r["phrase"])
        r["head_noun"] = head_noun(r["phrase"])
        r["is_structural"] = is_structural(r["phrase"])
        r["n_competitor_domains"] = len({e.get("domain") for e in r["evidence"]
                                         if e.get("domain")})

    # 排序键：先结构词，再总分，再证据强度
    def rank_key(r):
        return (-int(r["is_structural"]), -r["total"], -r["unique_evidence"],
                r["phrase"])

    eligible.sort(key=rank_key)

    # 采购意图配额：BOFU 为主体，MOFU 保留一批（选型/对比/工艺类词对应
    # 服务页与博客），TOFU 只保留极少数（泛品类词）。
    # 不设配额的话，BOFU 会吃掉全部名额，词表看不出意图层次。
    quota_by_intent = {
        "BOFU": int(args.target * 0.70),
        "MOFU": int(args.target * 0.25),
        "TOFU": args.target - int(args.target * 0.70) - int(args.target * 0.25),
    }
    picked = []
    per_family = Counter()
    per_intent = Counter()
    per_head = Counter()
    fam_quota = max(3, args.target // 12)      # 每个家族最多 fam_quota 个
    head_quota = max(3, args.target // 10)     # 每个中心名词最多 head_quota 个
    for r in eligible:
        if len(picked) >= args.target:
            break
        pi = r["procurement_intent"]
        if per_intent[pi] >= quota_by_intent.get(pi, 0):
            continue
        f = r["family"]
        if per_family[f] >= fam_quota:
            continue
        hn = r["head_noun"]
        if per_head[hn] >= head_quota:
            continue
        picked.append(r)
        per_family[f] += 1
        per_intent[pi] += 1
        per_head[hn] += 1
    # 若名额没填满，放宽家族配额再补
    if len(picked) < args.target:
        for r in eligible:
            if len(picked) >= args.target:
                break
            if r in picked:
                continue
            picked.append(r)
            per_intent[r["procurement_intent"]] += 1

    selected = picked
    selected.sort(key=lambda r: (-r["total"], -r["unique_evidence"], r["phrase"]))
    pending = pending[:20]
    print("selected: %d  (families=%d, structural=%d)"
          % (len(selected), len(per_family),
             sum(1 for r in selected if r["is_structural"])))

    # ---- Gap 判定（基于我们的页面清单关键词）----
    our_terms = [t.lower() for t in OUR_TERMS]
    for r in selected:
        pstr = r["phrase"]
        ptoks = pstr.split()
        hits = [t for t in our_terms if (" " + t + " ") in (" " + pstr + " ")
                or t in ptoks]
        r["our_term_hits"] = hits
        if not hits:
            r["gap_status"] = "GAP"
        elif r["total"] >= 60:
            r["gap_status"] = "WEAK"
        else:
            r["gap_status"] = "COVERED"

    out = {
        "market": args.market,
        "domain": args.domain,
        "crawl_date": pool.get("crawl_date", time.strftime("%Y-%m-%d")),
        "pool_size": len(ph),
        "autocomplete_stats": pool.get("autocomplete_stats", {}),
        "selected_count": len(selected),
        "keywords": selected,
        "pending_verification": pending,
        "skipped": dict(skipped),
    }
    io.open(args.out_prefix + ".json", "w", encoding="utf-8", newline="\n").write(
        json.dumps(out, ensure_ascii=False, indent=2))
    print("wrote %s.json" % args.out_prefix)

    # 统计
    print("\nby procurement_intent:", dict(Counter(r["procurement_intent"] for r in selected)))
    print("by search_intent:", dict(Counter(r["search_intent"] for r in selected)))
    print("by gap_status:", dict(Counter(r["gap_status"] for r in selected)))
    print("score range: %d - %d" % (min(r["total"] for r in selected),
                                    max(r["total"] for r in selected)))


if __name__ == "__main__":
    main()
