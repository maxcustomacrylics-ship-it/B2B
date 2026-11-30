#!/usr/bin/env python3
"""
从策展后的关键词集生成全部交付物（严格遵循 references/csv-schema.md）。

  1. Schema A  关键词池 CSV        → SEO-Management/keyword-research/
  2. Schema A  合并词池 CSV        → SEO-Management/keyword-research/
  3. Schema C  跨市场对照 CSV      → SEO-Management/keyword-research/
  4. Schema B  关键词缺口 CSV      → SEO-Management/keyword-gap/
  5. Schema D  优先机会 CSV        → SEO-Management/keyword-opportunities/

URL 级意图匹配（SKILL.md §5.1）：
  MATCH    我们有 URL 覆盖该词的全部主题词，且页面类型与该词意图相符
  PARTIAL  我们有 URL 覆盖该词的一部分主题词，或页面类型与意图不完全相符
  MISMATCH 我们只有主题相关的 URL，但它们的意图与该词不同
  NO_PAGE  我们没有任何主题相关 URL（真缺口）

蚕食检测（SKILL.md §5.2）：多个我们的 URL 强匹配同一关键词。

搜索量 / KD / CPC / SERP 位次一律 Unknown。证据一律带 URL + 日期 + 国家 + 可信度。

用法：
    python3 scripts/build_reports.py --curated .work/curated-us.json \
        --products-csv SEO-Management/batch3-product-descriptions.csv \
        --date 2026-11-29 --market us
"""

import argparse
import csv
import io
import json
import os
import re
import sys
import time
import urllib.parse
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")

SITE = "https://www.maxcustomacrylics.com"

# 我们已索引的页面总数（运行时填充，用于报告说明）
OUR_PAGE_COUNT = [0]
# match_pages 最近一次调用解析出的限定词集合
MATCHES_QUAL = [set()]

# ---------- 我们的站点 URL 体系（来自 website-pages-inventory.md）----------
CATEGORY_PAGES = [
    # 行业页已于 2026-11-30 整段下线（20 个 /en/industries/* + 2 个 hub），
    # 它们的 URL 全部 301 到下面的分类页。原行业页的意图词因此并入对应分类页，
    # 这样 "custom acrylic for retail" 之类的词仍能匹配到一个**真实存在**的页面，
    # 而不是匹配到一个 404 的 URL。
    ("/en/products/acrylic-displays-2", "Acrylic Displays",
     ["display", "stand", "riser", "holder", "showcase", "pop", "retail",
      "point", "sale", "counter", "countertop", "displaycase", "vitrine",
      # ← 原 retail-display / cosmetics-display / luxury-retail /
      #   jewelry-display / electronics-industry / exhibition-trade-show /
      #   museum-art-gallery / automotive 行业页的意图词
      "cosmetics", "cosmetic", "makeup", "lipstick", "perfume", "skincare",
      "luxury", "jewelry", "jewellery", "necklace", "bracelet", "watch",
      "electronics", "device", "phone", "laptop", "monitor", "smartwatch",
      "exhibition", "trade", "booth", "museum", "gallery", "art", "exhibit",
      "plinth", "automotive", "showroom"]),
    ("/en/products/acrylic-boxes-2", "Acrylic Boxes",
     ["box", "boxes", "case", "cases", "packaging", "insert",
      # ← 原 packaging-branding 行业页的意图词
      "branding", "unboxing"]),
    ("/en/products/acrylic-signs-2", "Acrylic Signs",
     ["sign", "signs", "signage", "wayfinding", "lettering", "plaque", "logo",
      # ← 原 restaurant-hospitality / hotel-hospitality / advertising-signage /
      #   education-schools / real-estate 行业页的意图词
      "restaurant", "menu", "napkin", "serving", "hotel", "guest", "amenities",
      "advertising", "classroom", "school", "education", "estate", "property"]),
    ("/en/products/acrylic-trays-shelves", "Acrylic Trays & Shelves",
     ["tray", "trays", "shelf", "shelves", "organizer", "organiser",
      # ← 原 food-display 行业页的意图词
      "food", "cake", "cupcake", "bread"]),
    ("/en/products/protective-products-2", "Protective Products",
     ["barrier", "protective", "screen", "shield", "mask",
      # ← 原 medical-healthcare / pharmaceutical / industrial-equipment
      #   行业页的意图词
      "medical", "healthcare", "health", "pharmacy", "pharmaceutical",
      "pharma", "cleanroom", "industrial", "equipment", "machine",
      "observation"]),
    ("/en/products/acrylic-furniture", "Acrylic Furniture",
     ["furniture", "table", "chair", "stool", "side", "coffee"]),
    ("/en/products/acrylic-trophies", "Acrylic Trophies",
     ["trophy", "trophies", "award", "awards", "medal", "plaque",
      # ← 原 custom-gifts 行业页的意图词
      "gift", "gifts", "souvenir"]),
    ("/en/products/acrylic-accessories", "Acrylic Accessories",
     ["keychain", "keychains", "accessories", "magnet", "magnetic",
      # ← 原 office-corporate 行业页的意图词
      "office", "corporate", "desktop", "desk"]),
    ("/en/products/custom-acrylic-products", "Custom Acrylic Products",
     ["products", "product"]),
]

SERVICE_PAGES = [
    ("/en/services/laser-cutting", "Laser Cutting", ["laser", "cutting", "cut"]),
    ("/en/services/cnc-machining", "CNC Machining", ["cnc", "machining", "machine"]),
    ("/en/services/diamond-polishing", "Diamond Polishing", ["polishing", "polished", "polish"]),
    ("/en/services/uv-printing", "UV Printing", ["printing", "printed", "print", "uv"]),
    ("/en/services/bonding-assembly", "Assembly & Packaging",
     ["bonding", "bond", "assembly", "assembled", "packaging"]),
    ("/en/services/oem-project-support", "Quality Control & Project Support",
     ["quality", "inspection", "oem", "odm", "project", "support", "control"]),
    ("/en/services", "Custom Acrylic Services", ["services", "service"]),
]

INDUSTRY_PAGES = [
    # The 20 /en/industries/* pages were retired on 2026-11-30 and now 301 to
    # the closest category page, so they are no longer pages of ours. Their
    # intent keywords were folded into CATEGORY_PAGES above.
]


HUB_PAGES = [
    ("/en/customization", "Custom Acrylic Solutions", "Article",
     ["customization", "solution", "solutions"]),
    ("/en/materials", "Acrylic Materials & Sheets", "Article",
     ["material", "materials", "sheet", "sheets"]),
    ("/en/capabilities", "Manufacturing Capabilities", "Article",
     ["capabilities", "manufacturing"]),
    ("/en/manufacturing", "Manufacturing Process", "Article",
     ["manufacturing", "process", "production"]),
    ("/en/quote", "Custom Acrylic Quote Calculator", "Contact",
     ["quote", "quotation", "calculator", "rfq"]),
    ("/en/contact", "Contact", "Contact", ["contact", "inquiry", "enquiry"]),
    ("/en/blog", "Acrylic Insights Blog", "Article", ["blog", "guide", "insights"]),
    ("/en/projects", "Case Studies", "Listing", ["projects", "case", "cases"]),
]

PROCUREMENT_TOKENS = {"manufacturer", "manufacturers", "supplier", "suppliers",
                       "factory", "wholesale", "wholesaler", "oem", "odm",
                       "bulk", "vendor", "distributor"}

GENERIC_TOKENS = {"custom", "acrylic", "pmma", "perspex", "plexiglass", "clear",
                  "transparent", "colored", "coloured", "white", "black", "made",
                  "size", "sizes", "direct", "near", "me", "price", "cost",
                  "logo", "design", "new", "best", "top", "high", "quality",
                  "products", "product", "online", "made", "build"}

STOPWORDS = {"a", "an", "the", "of", "for", "and", "or", "to", "in", "on",
             "with", "at", "by", "is", "are", "be", "as", "from", "your", "our",
             "its", "it", "this", "that", "these", "those", "how", "what",
             "why", "when", "which", "who", "can", "will"}

# 页面类型（Schema B 的 our_page_type 枚举）
PAGE_TYPE_MAP = {"category": "Product-category", "service": "Service",
                 "product": "Product", "hub": "Article"}

PLACEMENT_MAP = {
    "slug": "slug", "slug-subphrase": "slug",
    "title": "title", "title-ngram": "title",
    "h1": "h1", "h1-ngram": "h1",
    "meta_description": "body", "meta_description-ngram": "body",
    "body": "body", "nav": "nav",
    "suggest": "Unknown", "internal-search": "internal-search",
}


def toks(s):
    return [t for t in re.split(r"[^a-z0-9]+", s.lower()) if t]


def content_toks(s):
    return [t for t in toks(s) if t not in STOPWORDS and t not in GENERIC_TOKENS]


def build_our_pages(products_csv, crawled=None):
    """crawled = crawl_our_site.py 的输出，用于实测 title/h1/正文词数。"""
    pages = []
    measured = {}
    if crawled and os.path.exists(crawled):
        d = json.load(io.open(crawled, encoding="utf-8"))
        for p in d.get("pages", []):
            if p.get("status") == 200:
                measured[p["url"].replace("https://www.maxcustomacrylics.com", "")] = p

    def add(url, title, kind, kws):
        m = measured.get(url, {})
        pages.append({"url": url, "title": title, "kind": kind,
                      "keywords": set(toks(title)) | set(kws),
                      "page_type": PAGE_TYPE_MAP[kind],
                      "measured_title": m.get("title", ""),
                      "measured_h1": m.get("h1", ""),
                      "content_words": m.get("content_words"),
                      "measured": bool(m)})

    for url, title, kws in CATEGORY_PAGES:
        add(url, title, "category", kws)
    for url, title, kws in SERVICE_PAGES:
        add(url, title, "service", kws)
    # The 20 /en/industries/* pages were retired on 2026-11-30 and now 301 to
    # the closest category page, so they are no longer pages of ours. Their
    # intent keywords were folded into CATEGORY_PAGES above.
    for url, title, ptype, kws in HUB_PAGES:
        add(url, title, "hub", kws)
        pages[-1]["page_type"] = ptype

    if products_csv and os.path.exists(products_csv):
        raw = io.open(products_csv, encoding="utf-8-sig").read()
        for r in csv.DictReader(io.StringIO(raw)):
            slug = (r.get("slug") or "").strip()
            name = (r.get("name") or "").strip()
            if not slug:
                continue
            add("/en/products/" + slug, name, "product",
                toks(slug) + toks(name))
    return pages


HEAD_NOUNS = {
    "display", "displays", "stand", "stands", "riser", "risers", "holder",
    "holders", "box", "boxes", "case", "cases", "tray", "trays", "shelf",
    "shelves", "sign", "signs", "signage", "trophy", "trophies", "award",
    "awards", "furniture", "table", "tables", "chair", "chairs", "stool",
    "frame", "frames", "organizer", "organiser", "rack", "racks", "showcase",
    "plinth", "plinths", "block", "blocks", "keychain", "keychains", "sheet",
    "sheets", "products", "panels", "lettering", "logo", "kiosk", "pop",
    "counter", "countertop", "fabrication", "machining", "cutting",
    "printing", "polishing", "bending", "bonding", "manufacturer",
    "manufacturers", "supplier", "suppliers", "factory", "wholesale",
    "wholesaler", "oem", "odm", "vitrine", "cabinet", "light", "led",
    "cover", "shield", "screen", "mask", "barrier", "plaque", "medal",
}


def split_head_qualifiers(keyword):
    """把关键词拆成 (中心名词, 限定词集合)。

    "acrylic box manufacturer"   -> head="box",     qual={}
    "acrylic cigarette led showcase" -> head="showcase", qual={"cigarette","led"}

    限定词为空 = 泛品类词（如"亚克力盒子厂家"）→ 应当由**分类页**承接，
    而不是某个具体产品页。否则 "acrylic box manufacturer" 会被匹配到
    /en/products/acrylic-ballot-box 这类具体页上，结论完全错误。
    """
    all_t = content_toks(keyword)
    topic = [t for t in all_t if t not in PROCUREMENT_TOKENS]
    if not topic:
        topic = all_t
    heads = [t for t in topic if t in HEAD_NOUNS]
    if not heads:
        return None, set(topic), set(all_t)
    head = heads[-1]
    qual = {t for t in topic if t != head}
    return head, qual, set(all_t)


def topic_set(keyword):
    """关键词的全部主题词（去掉采购/交易修饰与泛修饰词）。"""
    all_t = content_toks(keyword)
    topic = [t for t in all_t if t not in PROCUREMENT_TOKENS]
    if not topic:
        topic = all_t
    return set(topic)


def match_pages(keyword, our_pages):
    """返回 [(page, coverage, overlap, topic_toks)]，按覆盖度降序。

    泛品类词（限定词为空）优先匹配分类页；具体词优先匹配产品页。
    """
    head, qual, all_t = split_head_qualifiers(keyword)
    has_proc = bool(all_t & PROCUREMENT_TOKENS)
    # 覆盖度分母 = 全部主题词。
    # 注意：不能用限定词当分母 —— "acrylic sheet box manufacturer" 的主题词是
    # {sheet, box}，只拿 {sheet} 当分母会让 /en/materials 拿到 100% 覆盖，
    # 而这个词的意图明明是"盒子"不是"板材"。
    denom_set = topic_set(keyword)

    out = []
    for p in our_pages:
        pset = p["keywords"] - STOPWORDS - GENERIC_TOKENS
        overlap = denom_set & pset
        if not overlap:
            continue
        cover = len(overlap) / float(len(denom_set))
        # 综合分：覆盖到的限定词**个数**优先（数量比比例更重要 ——
        # 覆盖 2/3 个限定词应强于覆盖 1/2 个），覆盖率次之，页面类型再微调。
        score_ = len(overlap) * 1.0 + cover * 0.8
        # 未被该页覆盖的限定词要扣分 —— 一个只匹配到 "box" 的具体产品页
        # 并不能承接 "sheet box" 这个限定。
        if qual:
            score_ -= 0.35 * len(qual - overlap)
        # 泛品类词：分类页/行业页优先于具体产品页
        if not qual:
            if p["kind"] == "category":
                score_ += 0.60
            elif p["kind"] == "service":
                score_ += 0.20
            else:
                score_ -= 0.40
        else:
            if p["kind"] == "product":
                # 限定词存在时，具体产品页只是"某个实例"，弱于分类页
                score_ += 0.05
            elif p["kind"] == "category":
                score_ += 0.30
            elif p["kind"] == "service":
                # 工艺词（laser cutting / cnc / polishing）应由工艺页承接
                score_ += 0.20
        out.append((p, score_, cover, overlap, denom_set, has_proc))
    out.sort(key=lambda x: (-x[1], x[0]["kind"] != "category"))
    MATCHES_QUAL[0] = qual
    return out


EXPECTED_PAGE_TYPES = {
    # (search_intent, procurement_intent) -> 期望的 our_page_type 集合
    ("Transactional", "BOFU"): {"Product-category", "Product"},
    ("Transactional", "MOFU"): {"Service", "Product-category"},
    ("Transactional", "TOFU"): {"Product-category"},
    ("Commercial", "BOFU"): {"Service", "Product-category"},
    ("Commercial", "MOFU"): {"Service", "Article", "Product-category"},
    ("Commercial", "TOFU"): {"Product-category", "Article"},
    ("Informational", "BOFU"): {"Product-category", "Article"},
    ("Informational", "MOFU"): {"Product-category", "Article", "Guide"},
    ("Informational", "TOFU"): {"Article", "Guide"},
}


def classify(keyword, matches, search_intent, proc_intent):
    """返回 (intent_match_result, our_url, our_title, our_page_kind,
    cannibalization_flag, intent_note, proposed_action, proposed_url,
    cannibalization_note)。"""
    if not matches:
        return ("NO_PAGE", "", "", "", "NONE",
                "我们没有任何主题相关 URL —— 这是真实缺口",
                "new-page", "", "无", "None")

    best = matches[0]
    p, _score, cover, overlap, tset, has_proc = best
    expected = EXPECTED_PAGE_TYPES.get((search_intent, proc_intent),
                                       {"Product-category", "Service"})
    actual_type = p["page_type"]
    type_ok = actual_type in expected

    # title/H1 是否含该词的主题词
    ktoks = [t for t in overlap if t not in GENERIC_TOKENS]
    surf = ((p.get("measured_title") or "") + " " + (p.get("measured_h1") or "")).lower()
    surf_tokens = set(toks(surf))
    # 单复数归一，避免 "box" vs "Acrylic Boxes" 判为不含
    def stem(t):
        if t.endswith("ies") and len(t) > 4:
            return t[:-3] + "y"
        if t.endswith("es") and len(t) > 3:
            return t[:-2]
        if t.endswith("s") and len(t) > 3:
            return t[:-1]
        return t
    surf_stems = {stem(t) for t in surf_tokens}
    has_in_surface = bool(ktoks) and all(
        (t in surf_tokens) or (stem(t) in surf_stems) for t in ktoks)

    # MATCH 需要三个条件同时成立：
    #   (1) 主题覆盖度足够（>=80% 的主题词被这页覆盖）
    #   (2) 页面类型符合该词的意图期望
    #   (3) 实测 title/H1 里确实出现了该词的主题词
    # 缺任何一个都只能算 PARTIAL —— 否则 "custom monitor stand riser
    # manufacturer" 会因为某个产品页 title 里有个 "stand" 就被判为 MATCH。
    #
    # 限定词未被任何页面覆盖 = 产品级/应用级缺口（"rose flower box" 我们没有
    # 那个产品），这是我们真正要补的东西，不能被宽泛的分类页吸收掉。
    if cover >= 0.8 and type_ok and has_in_surface:
        result = "MATCH"
    elif cover >= 0.5 and type_ok:
        result = "PARTIAL"
    elif cover >= 0.5 and has_in_surface:
        result = "PARTIAL"
    elif cover >= 0.5:
        result = "PARTIAL"
    else:
        result = "MISMATCH"

    # 限定词缺口：关键词里的具体品类/应用限定词，我们一个页面都没有
    qual = MATCHES_QUAL[0]
    qual_uncovered = bool(qual) and not any(
        (qual & (m[0]["keywords"] - STOPWORDS - GENERIC_TOKENS))
        for m in matches)

    # 蚕食：同类页面中多页强匹配
    strong = [m for m in matches if m[2] >= 0.8]
    near = [m for m in matches if m[2] >= 0.6]
    same_kind_strong = Counter(m[0]["kind"] for m in strong)
    if len(strong) >= 2 and max(same_kind_strong.values()) >= 2:
        flag = "HIGH"
        cn = ("%d 个同类 URL 同时强匹配该词 —— 需先确定主 URL 再推该词"
              % max(same_kind_strong.values()))
    elif len(strong) >= 2:
        flag = "RISK"
        cn = "多个 URL 覆盖该词的不同侧面 —— 需明确分工，避免互相稀释"
    elif len(near) >= 2:
        flag = "RISK"
        cn = "多个 URL 接近匹配该词 —— 需检查是否会互相竞争"
    else:
        flag = "NONE"
        cn = "无"

    # 限定词未被任何页面覆盖 = 产品级/应用级缺口（"rose flower box" 我们没有
    # 那个产品），这是我们真正要补的东西，不能被宽泛的分类页吸收掉。
    if qual_uncovered and result != "MATCH":
        result = "NO_PAGE"
        nearest = "%s（%s，仅承接品类层级）" % (p["url"], p["title"])
        note = ("限定词 %s 在我们全站 %d 个页面里都没有对应页面 —— "
                "产品级/应用级缺口；最接近的现有页面：%s"
                % ("|".join(sorted(qual)), OUR_PAGE_COUNT[0], nearest))

    # 处置动作（必须在 NO_PAGE 判定之后，否则会出现
    # 「our_url=Unknown 却建议 rewrite-existing」的自相矛盾）
    action = "skip"
    purl = ""
    if result == "NO_PAGE":
        action = "new-page"
    elif result == "MATCH":
        action = "add-content"
    elif result == "PARTIAL":
        action = "rewrite-existing"
    elif result == "MISMATCH":
        action = "skip"

    if result == "NO_PAGE":
        pass
    elif result == "MATCH":
        note = ("页面类型 %s 符合 %s/%s 的期望，title/H1 含该词主题词"
                % (actual_type, search_intent, proc_intent))
    elif result == "PARTIAL" and type_ok:
        note = ("页面类型 %s 符合期望，但实测 title/H1 未含该词主题词"
                % actual_type)
    elif result == "PARTIAL":
        note = ("页面类型 %s 不在 %s/%s 的期望集合 %s 内，主题词覆盖 %.0f%%"
                % (actual_type, search_intent, proc_intent,
                   sorted(expected), cover * 100))
    else:
        note = ("现有 URL 类型 %s 与期望 %s 不符，且 title/H1 未含该词"
                % (actual_type, sorted(expected)))

    return (result, p["url"], p["title"], p["kind"], flag, note,
            action, purl, cn, actual_type)


def priority(score, result, flag, gap_status, n_dom, depth):
    """P0-P3 分档。

    P0 的判据是**竞品投入深度**而不是"几个竞品同时做"：
    `depth` = 该词在竞品站上被反复建设的次数（不同 URL / 不同位置）。
    depth >= 3 意味着对方为这个词建了栏目或产品线 —— 这是真实的机会信号。

    反之，单个竞品独占的冷门词（如某站独有的"acrylic flower box"）
    拿不到 depth 分，只进 P1/P2，不占 P0。

    n_dom >= 2（多个竞品都做）作为加成：满足时 P0 门槛从 88 降到 84。
    """
    if result == "MISMATCH":
        return "P3"
    if flag == "HIGH":
        return "P2"
    thr = 84 if n_dom >= 2 else 88
    if gap_status == "GAP" and score >= thr and depth >= 3:
        return "P0"
    if gap_status == "GAP" and score >= 80:
        return "P1"
    if gap_status == "WEAK" and score >= 85:
        return "P1"
    if gap_status == "GAP":
        return "P2"
    return "P3"


def write_csv(path, header, recs):
    """header 传入逗号分隔的表头原文（references/csv-schema.md 里的字符串）。"""
    fields = header.split(",")
    with io.open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, lineterminator="\r\n",
                           extrasaction="ignore")
        w.writeheader()
        for r in recs:
            w.writerow(r)
    print("wrote %s (%d rows)" % (path, len(recs)))


# 竞品 URL -> 页面类型（product / application / category / blog / other）
URL_TYPE = {}


def load_url_types(crawl_dir):
    """从竞品抓取结果里建立 URL→页面类型 映射。"""
    global URL_TYPE
    URL_TYPE = {}
    if not os.path.isdir(crawl_dir):
        return
    for fn in sorted(os.listdir(crawl_dir)):
        if not fn.endswith(".json") or fn.startswith("type-"):
            continue
        d = json.load(io.open(os.path.join(crawl_dir, fn), encoding="utf-8"))
        for p in d.get("pages", []):
            if p.get("url"):
                URL_TYPE[p["url"]] = p.get("type", "other")
        # sitemap 里无法逐页抓取的，用 URL 形态粗判：路径末段即品类词
        for u in d.get("sitemap_urls", []):
            if u in URL_TYPE:
                continue
            path = urllib.parse.urlparse(u).path.rstrip("/")
            seg = path.split("/")[-1] if path else ""
            if not seg:
                continue
            low = seg.lower()
            if any(k in low for k in ("blog", "news", "article", "post")):
                URL_TYPE[u] = "blog"
            elif any(k in low for k in ("service", "process", "capabilit",
                                       "laser", "cnc", "polish", "bending",
                                       "oem", "odm", "custom-service")):
                URL_TYPE[u] = "service"
            else:
                URL_TYPE[u] = "product"


def classify_strength(k):
    """competitor_strength —— 严格按 SKILL.md Phase 4 的口径：

    Core       出现在 >=2 个不同页面的 title/H1 中，或作为分类页的主词
    Page-level 只在一个产品页/应用页出现
    Structural 出现在 sitemap 路径或导航层级里（对方把它当主题簇经营）
    """
    th = set()          # title/H1 出现过的 URL
    other = set()       # slug / meta / ngram 出现过的 URL
    _has_comp = False
    for e in k["evidence"]:
        pl = e.get("placement", "")
        u = e.get("url", "")
        if not u:
            continue
        _has_comp = True
        if pl in ("title", "h1"):
            th.add(u)
        else:
            other.add(u)

    if not _has_comp:
        # 纯 autocomplete 来源，没有任何竞品页面证据 —— 无法判断对方投入强度
        return "Unknown"

    # Core：出现在对方 >=2 个不同 URL 上 —— 对方把这个词做成了主题簇，
    # 不管它出现在 slug 还是 title/H1。
    if len(th | other) >= 2:
        return "Core"
    if th:
        u = next(iter(th))
        # 只在一个分类/工艺页上出现 = 对方把它当主题簇经营
        return "Core" if URL_TYPE.get(u) in ("category", "service")             else "Page-level"

    # 只在一个 URL 上出现：看落在哪类页面上
    types = {URL_TYPE.get(u, "other") for u in (th | other)}
    if "product" in types or "application" in types:
        return "Page-level"
    return "Structural"



def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--curated", required=True)
    ap.add_argument("--products-csv",
                    default="SEO-Management/batch3-product-descriptions.csv")
    ap.add_argument("--date", default=time.strftime("%Y-%m-%d"))
    ap.add_argument("--market", default="us")
    ap.add_argument("--country", default="United States")
    ap.add_argument("--subject", default="acrylic-display")
    ap.add_argument("--out-root", default="SEO-Management")
    ap.add_argument("--our-pages", default=".work/our-pages.json")
    ap.add_argument("--crawl-dir", default=".work/crawl")
    args = ap.parse_args()

    cur = json.load(io.open(args.curated, encoding="utf-8"))
    load_url_types(args.crawl_dir)
    our_pages = build_our_pages(args.products_csv, args.our_pages)
    OUR_PAGE_COUNT[0] = len(our_pages)
    print("our pages indexed: %d" % len(our_pages))

    A_HDR = ("keyword,market,country,language,source_type,source_detail,"
             "evidence_url,evidence_date,evidence_confidence,corroborated,"
             "search_intent,procurement_intent,funnel,word_count,"
             "competitor_domain,competitor_page,competitor_placement,"
             "competitor_strength,our_url,gap_status,intent_match_result,"
             "cannibalization_flag,search_volume,kd,cpc,serp_position,note")
    B_HDR = ("keyword,market,country,language,source_type,source_detail,"
             "corroborated,procurement_intent,funnel,search_intent,"
             "word_count,competitor_domain,competitor_page,"
             "competitor_placement,competitor_strength,our_url,"
             "our_page_type,our_title,our_h1,our_content_depth,"
             "intent_match_result,intent_match_note,gap_status,"
             "score_purchase,score_intent,score_relevance,score_competition,"
             "score_total,priority,proposed_action,proposed_url,"
             "cannibalization_flag,cannibalization_note,evidence_source,"
             "evidence_url,evidence_date,evidence_country,"
             "evidence_confidence,search_volume,kd,cpc,serp_position,note")
    C_HDR = ("keyword,us_present,us_confidence,uk_present,uk_confidence,"
             "ca_present,ca_confidence,au_present,au_confidence,"
             "markets_count,us_serp_position,uk_serp_position,"
             "ca_serp_position,au_serp_position,note")
    D_HDR = ("priority,batch,keyword,market,country,language,"
             "procurement_intent,search_intent,score_total,target_url,"
             "target_page_type,target_url_existing,proposed_title,"
             "proposed_h1,recommended_internal_links,rationale,"
             "evidence_source,evidence_url,evidence_date,"
             "evidence_country,evidence_confidence,intent_match_result,"
             "cannibalization_flag,next_action,owner,search_volume,kd,"
             "cpc,serp_position,note")

    rows = []
    for k in cur["keywords"]:
        ev = k["evidence"]
        doms = sorted({e.get("domain") for e in ev if e.get("domain")})
        comp_dom = doms[0] if doms else ""
        comp_page = ""
        for e in ev:
            if e.get("url"):
                comp_page = e["url"]
                break
        placement_raw = ev[0].get("placement", "")
        placement = PLACEMENT_MAP.get(placement_raw, "Unknown")
        is_auto = ev[0].get("source_type") == "autocomplete"

        if is_auto:
            source_type = "bing-autocomplete"
            source_detail = "seed=%s&market=%s" % (ev[0].get("seed", ""), args.market)
            evidence_url = "Unknown"
            comp_page_out = "Unknown"
            evidence_source = "Bing autocomplete（api.bing.com/osjson.aspx）"
        else:
            source_type = ("competitor-sitemap"
                           if ev[0].get("source_type") == "competitor-sitemap"
                           else "competitor-page")
            source_detail = "%s|%s" % (comp_dom, placement_raw)
            evidence_url = comp_page or "Unknown"
            comp_page_out = comp_page or "Unknown"
            evidence_source = "竞品站公开页面（robots.txt 允许）"

        matches = match_pages(k["phrase"], our_pages)
        measured_title = measured_h1 = ""
        content_words = None
        if matches:
            _bp = matches[0][0]
            measured_title = _bp.get("measured_title") or ""
            measured_h1 = _bp.get("measured_h1") or ""
            content_words = _bp.get("content_words")
        (result, our_url, our_title, our_kind, flag, inote,
         action, purl, cnote, our_ptype) = classify(
            k["phrase"], matches, k["search_intent"], k["procurement_intent"])

        if result == "NO_PAGE":
            gap_status = "GAP"
        elif result == "MATCH":
            gap_status = "COVERED"
        elif result == "PARTIAL":
            gap_status = "WEAK"
        else:
            gap_status = "NA"

        n_dom = len(doms)
        depth = k["unique_evidence"]
        prio = priority(k["total"], result, flag, gap_status, n_dom, depth)

        strength = classify_strength(k)

        n = k["n"]
        ktype = ("structural" if k.get("is_structural")
                 else "core" if n <= 3 else "long-tail")

        rows.append({
            "keyword": k["phrase"], "market": args.market,
            "country": args.country, "language": "en",
            "source_type": source_type, "source_detail": source_detail,
            "evidence_url": evidence_url, "evidence_date": args.date,
            "evidence_confidence": k["evidence_confidence"],
            "corroborated": "true" if len(doms) >= 2 else "false",
            "search_intent": k["search_intent"],
            "procurement_intent": k["procurement_intent"],
            "funnel": k["procurement_intent"], "word_count": n,
            "competitor_domain": comp_dom if comp_dom else "Unknown",
            "competitor_page": comp_page_out,
            "competitor_placement": placement, "competitor_strength": strength,
            "our_url": (our_url if (our_url and result != "NO_PAGE")
                        else "Unknown"),
            "gap_status": gap_status, "intent_match_result": result,
            "cannibalization_flag": flag,
            "search_volume": "Unknown", "kd": "Unknown", "cpc": "Unknown",
            "serp_position": "Unknown",
            "note": ("证据来自 %s；search_volume/kd/cpc/serp_position 无免费可靠来源，"
                     "一律 Unknown" % (source_detail if not is_auto
                                       else "Bing autocomplete seed=%s"
                                       % ev[0].get("seed", ""))),
            # Schema B 扩展
            "our_page_type": our_ptype,
            "our_title": (measured_title or our_title or "Unknown"),
            "our_h1": measured_h1 or "Unknown",
            "our_content_depth": (str(content_words)
                                  if content_words is not None else "Unknown"),
            "intent_match_note": inote,
            "score_purchase": k["purchase"], "score_intent": k["intent"],
            "score_relevance": k["relevance"], "score_competition": k["competition"],
            "score_total": k["total"], "priority": prio,
            "proposed_action": action,
            "proposed_url": purl if purl else "Unknown",
            "cannibalization_note": cnote,
            "evidence_source": evidence_source,
            "evidence_crawl_date": args.date,
            "evidence_country": args.country,
            # 内部用
            "_keyword_type": ktype,
            "_domains": "|".join(doms),
            "_depth": depth,
            "_competitor_type": "Manufacturer",
        })

    # ---------- 目录 ----------
    d_res = os.path.join(args.out_root, "keyword-research")
    d_gap = os.path.join(args.out_root, "keyword-gap")
    d_opp = os.path.join(args.out_root, "keyword-opportunities")
    for d in (d_res, d_gap, d_opp):
        os.makedirs(d, exist_ok=True)

    d = args.date
    s = args.subject

    # Schema A 分市场 + 合并
    path_a = os.path.join(d_res, "%s-%s-keywords-%s.csv" % (d, s, args.market))
    write_csv(path_a, A_HDR, rows)
    path_pool = os.path.join(d_res, "%s-%s-keyword-pool.csv" % (d, s))
    write_csv(path_pool, A_HDR, rows)

    # Schema B —— 缺口表：GAP / WEAK
    gaps = [r for r in rows if r["gap_status"] in ("GAP", "WEAK")]
    gaps.sort(key=lambda r: (-r["score_total"], r["keyword"]))
    path_b = os.path.join(d_gap, "%s-keyword-gap.csv" % d)
    write_csv(path_b, B_HDR, gaps)

    # Schema C —— 跨市场（本次仅 US）
    crows = []
    for r in sorted(rows, key=lambda x: x["keyword"]):
        crows.append({
            "keyword": r["keyword"], "us_present": "true",
            "us_confidence": r["evidence_confidence"],
            "uk_present": "false", "uk_confidence": "Unknown",
            "ca_present": "false", "ca_confidence": "Unknown",
            "au_present": "false", "au_confidence": "Unknown",
            "markets_count": 1,
            "us_serp_position": "Unknown", "uk_serp_position": "Unknown",
            "ca_serp_position": "Unknown", "au_serp_position": "Unknown",
            "note": "仅采集 US；UK/CA/AU 本次未采集，不得据此推断",
        })
    path_c = os.path.join(d_res, "%s-cross-market-keyword-comparison.csv" % d)
    write_csv(path_c, C_HDR, crows)

    # Schema D —— 机会清单
    opps = [r for r in rows if r["priority"] in ("P0", "P1", "P2")]
    drows = []
    for r in opps:
        ptype = r["our_page_type"]
        existing = "true" if r["our_url"] != "Unknown" else "false"
        if r["cannibalization_flag"] == "HIGH":
            action = "request-approval"
            rationale = ("%.0f 分；多个我们的 URL 同时匹配该词，"
                         "需先定主 URL" % r["score_total"])
            nxt = "request-approval"
        elif r["gap_status"] == "GAP":
            action = "new-page"
            rationale = ("%.0f 分；竞品在做而我们没有任何对应页面，"
                         "主题=%s" % (r["score_total"], r["keyword"]))
            nxt = "draft-brief"
        elif r["gap_status"] == "WEAK":
            action = "rewrite-existing"
            rationale = ("%.0f 分；现有 URL 只覆盖部分意图，需强化"
                         % r["score_total"])
            nxt = "schedule-rewrite"
        else:
            action = "add-content"
            rationale = "%.0f 分；现有页面已覆盖，检查意图一致性" % r["score_total"]
            nxt = "verify-evidence"

        if r["priority"] == "P0":
            batch = "Batch 1"
        elif r["priority"] == "P1":
            batch = "Batch 2"
        elif r["priority"] == "P2":
            batch = "Batch 3"
        else:
            batch = "Hold"

        drows.append({
            "priority": r["priority"], "batch": batch, "keyword": r["keyword"],
            "market": r["market"], "country": r["country"], "language": "en",
            "procurement_intent": r["procurement_intent"],
            "search_intent": r["search_intent"],
            "score_total": r["score_total"],
            "target_url": r["our_url"], "target_page_type": ptype,
            "target_url_existing": existing,
            "proposed_title": "Unknown", "proposed_h1": "Unknown",
            "recommended_internal_links": "Unknown",
            "rationale": rationale,
            "evidence_source": r["evidence_source"],
            "evidence_url": r["evidence_url"], "evidence_date": r["evidence_date"],
            "evidence_country": r["evidence_country"],
            "evidence_confidence": r["evidence_confidence"],
            "intent_match_result": r["intent_match_result"],
            "cannibalization_flag": r["cannibalization_flag"],
            "next_action": nxt, "owner": "Unknown",
            "search_volume": "Unknown", "kd": "Unknown", "cpc": "Unknown",
            "serp_position": "Unknown",
            "note": r["intent_match_note"],
            "_x": "",
        })
    drows.sort(key=lambda r: ({"P0": 0, "P1": 1, "P2": 2}.get(r["priority"], 9),
                               -int(r["score_total"])))
    path_d = os.path.join(d_opp, "%s-keyword-opportunities.csv" % d)
    write_csv(path_d, D_HDR, drows)

    # ---------- 统计 ----------
    stats = {
        "date": args.date, "market": args.market, "country": args.country,
        "total_keywords": len(rows),
        "raw_pool_size": cur.get("pool_size"),
        "skipped_in_curation": cur.get("skipped", {}),
        "by_gap_status": dict(Counter(r["gap_status"] for r in rows)),
        "by_intent_match": dict(Counter(r["intent_match_result"] for r in rows)),
        "by_cannibalization": dict(Counter(r["cannibalization_flag"] for r in rows)),
        "by_keyword_type": dict(Counter(r["_keyword_type"] for r in rows)),
        "by_competitor_strength": dict(Counter(r["competitor_strength"] for r in rows)),
        "by_priority": dict(Counter(r["priority"] for r in rows)),
        "by_evidence_confidence": dict(Counter(r["evidence_confidence"] for r in rows)),
        "by_source_type": dict(Counter(r["source_type"] for r in rows)),
        "by_procurement_intent": dict(Counter(r["procurement_intent"] for r in rows)),
        "by_search_intent": dict(Counter(r["search_intent"] for r in rows)),
        "competitor_domains": sorted({r["competitor_domain"]
                                       for r in rows if r["competitor_domain"]}),
        "autocomplete_stats": cur.get("autocomplete_stats", {}),
        "our_pages_indexed": len(our_pages),
    }
    io.open(os.path.join(d_res, "%s-%s-stats.json" % (d, s)), "w",
            encoding="utf-8", newline="\n").write(
        json.dumps(stats, ensure_ascii=False, indent=2))
    print(json.dumps(stats, ensure_ascii=False, indent=2))

    io.open(".work/last_rows.json", "w", encoding="utf-8",
            newline="\n").write(json.dumps(rows, ensure_ascii=False))
    print("done")


if __name__ == "__main__":
    main()
