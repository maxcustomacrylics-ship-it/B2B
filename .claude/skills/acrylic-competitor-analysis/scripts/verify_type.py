#!/usr/bin/env python3
"""
竞品类型真实性验证（Manufacturer / Supplier / Distributor / Retailer / Marketplace）。

判据（全部基于抓到的公开页面证据，不采信自述）：
  M  Manufacturer  —— 工艺/设备/MOQ/打样/交期 页 + 自有生产描述
  S  Supplier      —— 有品类与供应能力，但无工艺深度（贸易商/整合供应）
  D  Distributor   —— 代理多品牌 / 品牌名与产品名不匹配
  R  Retailer      —— 有 cart/checkout/零售配送/现货库存
  P  Marketplace   —— 站内 SKU 来自多第三方卖家 / 域名本身是平台

每条证据记录 (url, kind, excerpt)，供报告引用。

用法：
    python3 scripts/verify_type.py --domain wetopacrylic.com --seed-url https://wetopacrylic.com/
"""

import argparse
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

# 制造能力信号（正证据）
MFG_SIGNALS = [
    ("process_laser", r"laser cut\w*|laser machin\w*"),
    ("process_cnc", r"\bcnc\b|machin\w*\s+(?:process|service|centre|center)"),
    ("process_polish", r"diamond polish\w*|flame polish\w*|edge polish\w*"),
    ("process_uv", r"\buv\s?print\w*|uv printing"),
    ("process_bend", r"heat bend\w*|bending"),
    ("process_bond", r"bond\w*|assembl\w*"),
    ("moq", r"\bmoq\b|minimum order"),
    ("sample", r"\bsamples?\b|sample fee|sample cost"),
    ("lead_time", r"lead ?time|production time|turnaround"),
    ("tooling", r"\btooling\b|\bmoulds?\b|\bmolds?\b|\btooling cost"),
    ("equipment", r"\bmachine(?:s)?\b|\bproduction line|\bworkshop\b|\bfactory\b|\bplant\b"),
    ("qc", r"\bqc\b|quality inspection|inspection report"),
    ("oem", r"\boem\b|\bodm\b|private label|white label"),
    ("cert", r"iso ?9001|\bsgs\b|bsci|\bce\b|reach|rohs"),
    # B2B 询盘入口：走「请求报价」而非「加入购物车」直接下单，是工厂直销的典型形态
    ("quote_flow", r"request a? ?quote|get a? ?quote|request quote|inquiry"),
    # 经营年限自述（与工艺证据互为佐证，但单独不足以判定制造商）
    ("since_year", r"since (?:19|20)\d\d"),
]
# 零售/平台信号（负证据）
RETAIL_SIGNALS = [
    ("cart", r"add to cart|add-to-cart|shopping cart|\bcart\b"),
    ("checkout", r"checkout|proceed to payment"),
    ("stock", r"in stock|out of stock|available in \d+ (?:colors|sizes)"),
    ("ship_policy", r"free shipping|shipping policy|return policy|30-day return"),
    ("oneoff_retail", r"single piece|singles available|buy (?:now|one)"),
]
PLATFORM_SIGNALS = [
    # 卖家字段：页面上出现"由谁出售"这类第三方卖家标识
    ("seller_field", r"sold by|seller:\s|listing by|marketplace seller"),
    # 授权代理：只有明确的"授权经销商/代理"表述才算多品牌经营，
    # 不能用 "all brands" —— 竞品描述"我们的展架能陈列所有品牌的商品"
    # 是**产品应用场景**，不是它自己在做平台（2026-11-29 实测误报过）。
    ("authorized_dealer", r"authorized (?:distributor|dealer|reseller)"
                          r"|official (?:distributor|agent)"),
    # 平台形态：站内有"入驻/卖家"入口
    ("become_seller", r"become a seller|sell on our|list your product"
                      r"|join our marketplace|open a store"),
]


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.h1 = []
        self.meta = ""
        self.chunks = []
        self._t = False
        self._h = False
        self._script = False

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "title":
            self._t = True
        elif tag == "h1":
            self._h = True
        elif tag == "meta" and (d.get("name") or "").lower() == "description":
            self.meta = (d.get("content") or "").strip()
        elif tag in ("script", "style", "noscript"):
            self._script = True

    def handle_endtag(self, tag):
        if tag == "title":
            self._t = False
        elif tag == "h1":
            self._h = False
        elif tag in ("script", "style", "noscript"):
            self._script = False

    def handle_data(self, data):
        if self._script:
            return
        t = data.strip()
        if not t:
            return
        if self._t:
            self.title += t + " "
        elif self._h:
            self.h1.append(t)
        else:
            self.chunks.append(t)


def fetch(url, timeout=25):
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            if r.headers.get("Content-Encoding") == "gzip":
                import gzip
                raw = gzip.decompress(raw)
            cs = r.headers.get_content_charset() or "utf-8"
            return r.status, raw.decode(cs, "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return 0, str(e)


def probe(url):
    code, body = fetch(url)
    if code != 200:
        return {"url": url, "status": code, "signals": []}
    p = Text()
    try:
        p.feed(body)
    except Exception:
        pass
    blob = " ".join(p.chunks) + " " + p.title + " " + " ".join(p.h1) + " " + p.meta
    blob = re.sub(r"\s+", " ", blob)
    sigs = []
    for name, pat in MFG_SIGNALS:
        m = re.search(pat, blob, re.I)
        if m:
            s = max(0, m.start() - 70)
            sigs.append({"kind": "MFG:" + name,
                         "excerpt": blob[s:m.end() + 90].strip()[:220]})
    for name, pat in RETAIL_SIGNALS:
        m = re.search(pat, blob, re.I)
        if m:
            s = max(0, m.start() - 70)
            sigs.append({"kind": "RETAIL:" + name,
                         "excerpt": blob[s:m.end() + 90].strip()[:220]})
    for name, pat in PLATFORM_SIGNALS:
        m = re.search(pat, blob, re.I)
        if m:
            s = max(0, m.start() - 70)
            sigs.append({"kind": "PLATFORM:" + name,
                         "excerpt": blob[s:m.end() + 90].strip()[:220]})
    return {"url": url, "status": code, "title": p.title.strip()[:160],
            "h1": " | ".join(p.h1).strip()[:160],
            "meta_description": p.meta[:220],
            "signals": sigs}


CANDIDATE_PATHS = [
    "/", "/about", "/about-us", "/about/company", "/factory", "/factory-workshop",
    "/capabilities", "/services", "/process", "/manufacturing", "/oem-odm",
    "/customization", "/custom", "/contact", "/contact-us", "/inquiry",
    "/products", "/product-category", "/applications", "/industries", "/moq",
    "/quality", "/news", "/blog",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--domain", required=True)
    ap.add_argument("--seed-url", default=None)
    ap.add_argument("--max-pages", type=int, default=10)
    ap.add_argument("--delay", type=float, default=1.2)
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    dom = args.domain.replace("https://", "").replace("http://", "").strip("/")
    base = "https://" + dom
    results = []
    urls = []
    if args.seed_url:
        urls.append(args.seed_url)
    for p in CANDIDATE_PATHS:
        if len(urls) >= args.max_pages:
            break
        u = base + p
        if u not in urls:
            urls.append(u)

    for u in urls:
        r = probe(u)
        results.append(r)
        time.sleep(args.delay)

    out = {"domain": dom, "crawl_date": time.strftime("%Y-%m-%d"),
           "probes": results}
    if args.out:
        io.open(args.out, "w", encoding="utf-8", newline="\n").write(
            json.dumps(out, ensure_ascii=False, indent=2))
        print("wrote", args.out)
    else:
        print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
