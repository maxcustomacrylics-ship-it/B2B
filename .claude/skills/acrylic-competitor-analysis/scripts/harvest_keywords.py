#!/usr/bin/env python3
"""
关键词采集器（acrylic-competitor-analysis 本地辅助脚本）。

采集通道（全部免费、无付费 API）：
  A. Autocomplete —— 通过 keyword-research 的本地 suggest.py 包装（Google 优先 / Bing 降级）
  B. 竞品站内信号 —— sitemap slug 词组、页面 title、页面 H1、meta description
  C. 竞品分类名 —— 分类页与 URL 路径里的品类词

每条词都记录：来源类型、来源细节、证据 URL、抓取日期、国家、可信程度。

用法：
    python3 scripts/harvest_keywords.py --crawl-dir .work/crawl \
        --seeds seeds.txt --market us --out-prefix .work/kw
"""

import argparse
import glob
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")

STOP = set("""a an the and or of for to in on with from at by is are was were be been
this that these those it its as we you your our their they them how what why when
where which who can could should would will may might must do does did have has had
not no nor so than then there here about into over under all any both each few more
most other some such only own same too very s t don now new best top vs
product products item items page pages website site online shop store home index
company limited co inc llc group factory industry solution solutions service
services center centre enterprise international global world wide contact us
about blog news guide guides article articles post posts page category categories
collection collections list view more read learn info information contact inquiry
quote quotes inquiry enquiries now days day year years time today free online
""".split())

# 只保留与亚克力业务相关的词根；出现这些才可能入选。
RELEVANT_ROOTS = {
    "acrylic", "acrylics", "pmma", "perspex", "plexiglass", "display", "displays",
    "stand", "stands", "risers", "riser", "holder", "holders", "box", "boxes",
    "case", "cases", "tray", "trays", "shelf", "shelves", "sign", "signs",
    "signage", "trophy", "trophies", "award", "awards", "furniture", "frame",
    "frames", "signage", "custom", "manufacturer", "supplier", "factory",
    "wholesale", "oem", "odm", "fabrication", "fabricator", "laser", "cutting",
    "cnc", "machining", "polishing", "polished", "printing", "bending", "bonding",
    "assemblies", "point", "sale", "pos", "retail", "shop", "counter", "countertop",
    "cosmetic", "cosmetics", "makeup", "lipstick", "jewelry", "jewellery",
    "electronics", "shoes", "shoe", "watch", "watches", "phone", "smartphone",
    "museum", "exhibit", "exhibition", "trade", "show", "logo", "branded",
    "printed", "engraving", "engraved", "bottle", "bottles", "storage", "organizer",
    "organiser", "holder", "rack", "racks", "display-stand", "pop", "kiosk",
    "gift", "gifts", "toy", "toys", "game", "games", "puzzle", "puzzles",
    "mahjong", "chess", "calendar", "ornament", "decor", "model", "prototype",
    "sample", "samples", "moq", "bulk", "order", "quote", "quotation", "price",
    "cost", "lead", "leadtime", "tooling", "mould", "mold", "quality",
    "certification", "iso", "sgs", "bsci", "ce", "rohs", "food", "medical",
    "pharmaceutical", "pharma", "signage", "wayfinding", "light", "led",
    "illuminated", "backlit", "clear", "colored", "color", "coloured", "frosted",
    "mirror", "opal", "opal-lens", "multilayer", "multi-layer", "layer",
    "thick", "thickness", "mm", "uv", "cnc", "precision", "tolerance",
}

PROC_WORDS = {"manufacturer", "supplier", "factory", "wholesale", "oem", "odm",
              "custom", "bulk", "distributor", "private", "label", "for", "sale",
              "price", "cost", "quote", "quotation", "moq", "minimum", "order",
              "lead", "time", "sample", "prototype"}


def norm(s):
    s = re.sub(r"[^a-z0-9\s\-']", " ", s.lower())
    s = re.sub(r"\s+", " ", s).strip()
    return s


def tokens(s):
    return [t for t in norm(s).split() if t and t not in STOP and len(t) > 1]


def phrases_from_text(text, nmin=1, nmax=4):
    """抽取 n-gram 短语（去停用词后）。仅用于 title/h1 这类自然语言。"""
    toks = tokens(text)
    out = []
    for n in range(nmin, nmax + 1):
        for i in range(len(toks) - n + 1):
            p = " ".join(toks[i:i + n])
            if len(p) > 3:
                out.append(p)
    return out


def whole_phrase(text):
    """把一段标题/短语当作**一个整体**词组，而不是拆成 n-gram。

    竞品 slug / title 是一个完整的词组（如 custom-acrylic-display-stand），
    拆成 n-gram 会产生 "box nab" 这类无意义组合。因此 slug 只取整体词组。
    """
    toks = [t for t in norm(text).split() if t]
    toks = [t for t in toks if t not in STOP or t in ("for", "and", "of", "in", "to")]
    if not toks:
        return ""
    return " ".join(toks)


def harvest_from_crawl(crawl_dir):
    """返回 {phrase: [evidence]}。"""
    found = {}
    for f in sorted(glob.glob(os.path.join(crawl_dir, "*.json"))):
        if "/type-" in f.replace("\\", "/"):
            continue
        d = json.load(io.open(f, encoding="utf-8"))
        dom = d.get("domain", "")
        # 1. 页面 title / h1 / meta
        for p in d.get("pages", []):
            for field in ("title", "h1", "meta_description"):
                txt = p.get(field) or ""
                if not txt:
                    continue
                whole = whole_phrase(txt)
                if whole:
                    found.setdefault(whole, []).append(
                        {"source_type": "competitor-page", "domain": dom,
                         "url": p["url"], "placement": field,
                         "date": d.get("crawl_date", "")})
                for ph in phrases_from_text(txt, 2, 4):
                    found.setdefault(ph, []).append(
                        {"source_type": "competitor-page", "domain": dom,
                         "url": p["url"], "placement": field + "-ngram",
                         "date": d.get("crawl_date", "")})
        # 2. sitemap slug
        for u in d.get("sitemap_urls", []):
            path = urllib.parse.urlparse(u).path.rstrip("/")
            seg = path.split("/")[-1] if "/" in path else path
            if not seg or "." in seg[:4]:
                continue
            seg = re.sub(r"-\d{4,}$", "", seg)          # 去掉尾部 ID
            seg = re.sub(r"\.(html?|php)$", "", seg, flags=re.I)
            # slug 视为一个完整词组；只有当它含多个词时才进一步切出
            # 「品类+修饰」的 2 词核心（如 acrylic display stand -> acrylic display）
            ph = whole_phrase(seg.replace("-", " "))
            if not ph:
                continue
            found.setdefault(ph, []).append(
                {"source_type": "competitor-sitemap", "domain": dom,
                 "url": u, "placement": "slug",
                 "date": d.get("crawl_date", "")})
            toks = ph.split()
            for n in (2, 3):
                for i in range(len(toks) - n + 1):
                    sub = " ".join(toks[i:i + n])
                    if sub in found:
                        continue
                    found.setdefault(sub, []).append(
                        {"source_type": "competitor-sitemap", "domain": dom,
                         "url": u, "placement": "slug-subphrase",
                         "date": d.get("crawl_date", "")})
    return found


def load_suggest(path):
    """以模块方式载入 suggest.py（避免每个 seed 重复探测 Google）。"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("local_suggest", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def harvest_autocomplete(seeds, market, sleep, suggest_py):
    found = {}
    stats = {"requests": 0, "ok": 0, "failed": 0, "source": None, "errors": [],
             "probe_seconds": None}
    sg = load_suggest(suggest_py)
    t0 = time.time()
    google_ok = sg.probe_google(market)
    stats["probe_seconds"] = round(time.time() - t0, 1)
    stats["google_available"] = google_ok
    stats["source"] = "google" if google_ok else "bing"
    stats["source_endpoint"] = (sg.GOOGLE_ENDPOINT if google_ok else sg.BING_ENDPOINT)
    fn = sg.google_suggest if google_ok else sg.bing_suggest
    today = time.strftime("%Y-%m-%d")

    for seed in seeds:
        stats["requests"] += 1
        try:
            sugs, _endpoint = fn(seed, market)
            for raw in sugs:
                kw = norm(raw)
                if not kw:
                    continue
                found.setdefault(kw, []).append(
                    {"source_type": "autocomplete", "domain": "",
                     "url": "", "placement": "suggest", "seed": seed,
                     "date": today, "endpoint": stats["source_endpoint"]})
                stats["ok"] += 1
        except Exception as e:
            stats["failed"] += 1
            stats["errors"].append({"seed": seed, "error": str(e)[:200]})
        time.sleep(sleep)
    return found, stats


def merge(*dicts):
    out = {}
    for dd in dicts:
        for k, v in dd.items():
            out.setdefault(k, []).extend(v)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crawl-dir", default=".work/crawl")
    ap.add_argument("--seeds", required=True, help="file with one seed per line")
    ap.add_argument("--market", default="us")
    ap.add_argument("--sleep", type=float, default=1.5)
    ap.add_argument("--out-prefix", default=".work/kw")
    ap.add_argument("--suggest-py",
                    default=".claude/skills/keyword-research/scripts/connectors/suggest.py")
    args = ap.parse_args()

    seeds = [l.strip() for l in io.open(args.seeds, encoding="utf-8")
             if l.strip() and not l.startswith("#")]
    print("seeds: %d | market: %s" % (len(seeds), args.market))

    crawl_found = harvest_from_crawl(args.crawl_dir)
    print("competitor-site phrases: %d" % len(crawl_found))

    ac_found, stats = harvest_autocomplete(seeds, args.market, args.sleep,
                                           args.suggest_py)
    print("autocomplete phrases: %d (requests=%d ok=%d failed=%d source=%s)"
          % (len(ac_found), stats["requests"], stats["ok"], stats["failed"],
             stats["source"]))

    merged = merge(crawl_found, ac_found)

    # 噪声 token：竞品 slug 里的编号/内部代号
    JUNK = {"nab", "nbd", "sku", "id", "no", "new", "hot", "sale", "top",
            "best", "high", "quality", "perfect", "premium", "customized",
            "customized", "wholesale", "factory", "directly", "online"}
    MAX_WORDS = 6

    def relevant(ph):
        toks = ph.split()
        if not (1 <= len(toks) <= MAX_WORDS):
            return False
        if any(t in JUNK for t in toks):
            return False
        # 至少一个业务相关词根
        if not any(t in RELEVANT_ROOTS for t in toks):
            return False
        # 单个词必须是强相关词
        if len(toks) == 1 and toks[0] not in RELEVANT_ROOTS:
            return False
        return True

    out = []
    for ph, ev in merged.items():
        n = len(ph.split())
        uniq_sources = len({(e.get("source_type"), e.get("domain"), e.get("url"))
                            for e in ev})
        if not relevant(ph):
            continue
        # 单词型必须出现 >=2 次；多词短语 >=1 次即保留（长尾）
        if n == 1 and uniq_sources < 2:
            continue
        # 过滤纯公司名/无意义组合
        if all(t in STOP for t in ph.split()):
            continue
        out.append({"phrase": ph, "n": n, "evidence_count": len(ev),
                    "unique_evidence": uniq_sources, "evidence": ev[:6]})

    out.sort(key=lambda r: (-r["n"], -r["unique_evidence"], r["phrase"]))
    io.open(args.out_prefix + ".json", "w", encoding="utf-8", newline="\n").write(
        json.dumps({"market": args.market,
                    "crawl_date": time.strftime("%Y-%m-%d"),
                    "autocomplete_stats": stats,
                    "phrases": out}, ensure_ascii=False, indent=2))
    print("wrote %s.json (%d phrases)" % (args.out_prefix, len(out)))


if __name__ == "__main__":
    main()
