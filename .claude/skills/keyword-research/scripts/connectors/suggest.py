#!/usr/bin/env python3
"""
Autocomplete 关键词采集器（本地适配版，替代上游 ${CLAUDE_PLUGIN_ROOT}/scripts/connectors/suggest.py）。

上游版本的三个失效点，本版逐一处理：
  1. 上游脚本随插件分发，本项目无插件根目录 —— 本文件自包含，无外部依赖。
  2. 上游只打 Google suggestqueries 端点 —— 本环境 Google 被 DNS 拦截，该端点必然失败。
     本版自动探测：Google 可用则用 Google，不可用则降级到 Bing，并把实际使用的
     端点写进 JSON 的 `source` 字段，绝不假装拿到了 Google 数据。
  3. 上游不区分市场 —— 本版支持 market 参数，并实测 Bing 是否真的按市场隔离
     （实测：Bing 不隔离，四市场返回相同结果，脚本会如实标注）。

TLS：使用标准证书校验（不做任何降级）。

用法：
    python3 scripts/connectors/suggest.py "acrylic display" --expand
    python3 scripts/connectors/suggest.py "acrylic display" --expand --market us
    python3 scripts/connectors/suggest.py "a" --expand --alphabet
    python3 scripts/connectors/suggest.py "acrylic display" --expand --json

输出：JSON，字段 { query, market, source, source_endpoint, ok, suggestions[], error }。
搜索量不在输出中 —— 本工具不提供任何搜索量数据。
"""

import argparse
import json
import sys
import time
import urllib.parse
import urllib.request

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

# Bing osjson 端点：必须带 querytype=form 才返回建议，否则 204 空响应。
BING_ENDPOINT = "https://api.bing.com/osjson.aspx"
# Google suggest 端点：部分网络下被 DNS 拦截，届时自动降级。
GOOGLE_ENDPOINT = "https://suggestqueries.google.com/complete/search"

MARKETS = {
    "us": ("us", "en-US"),
    "uk": ("uk", "en-GB"),
    "ca": ("ca", "en-CA"),
    "au": ("au", "en-AU"),
}


_PROBE_CACHE = {}


def _fetch(url, timeout=15):
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept-Language": "en-US,en;q=0.9",
        "Accept": "*/*",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def google_suggest(query, market, timeout=15):
    """返回 (suggestions, endpoint) 或抛异常。"""
    gl = MARKETS[market][0]
    url = ("%s?client=firefox&hl=en&gl=%s&q=%s"
           % (GOOGLE_ENDPOINT, gl, urllib.parse.quote(query)))
    raw = _fetch(url, timeout=timeout)
    data = json.loads(raw)
    if not isinstance(data, list) or len(data) < 2:
        raise ValueError("unexpected google payload shape")
    return [s for s in data[1] if s], url


def bing_suggest(query, market):
    """返回 (suggestions, endpoint) 或抛异常。"""
    mkt = MARKETS[market][1]
    url = ("%s?query=%s&market=%s&querytype=form"
           % (BING_ENDPOINT, urllib.parse.quote(query), mkt))
    raw = _fetch(url)
    data = json.loads(raw)
    if not isinstance(data, list) or len(data) < 2:
        raise ValueError("unexpected bing payload shape")
    return [s for s in data[1] if s], url


def probe_google(market):
    """探测 Google 端点在当前网络是否可用。

    用短超时（6s）—— 被 DNS 拦截时 connect 会挂到系统默认超时，
    每次探测浪费 15s。探测结果按 market 缓存，整个进程只探一次。
    """
    if market in _PROBE_CACHE:
        return _PROBE_CACHE[market]
    try:
        google_suggest("test", market, timeout=6)
        ok = True
    except Exception:
        ok = False
    _PROBE_CACHE[market] = ok
    return ok


def main():
    ap = argparse.ArgumentParser(description="Autocomplete keyword harvester (local)")
    ap.add_argument("seed")
    ap.add_argument("--expand", action="store_true",
                    help="expand the seed with procurement modifiers")
    ap.add_argument("--alphabet", action="store_true",
                    help="expand with a-z prefixes")
    ap.add_argument("--market", default="us", choices=sorted(MARKETS))
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--sleep", type=float, default=1.2,
                    help="seconds between requests (politeness)")
    args = ap.parse_args()

    # 上游的采购意图修饰词表，保留。
    MODIFIERS = ["manufacturer", "supplier", "factory", "wholesale", "OEM",
                 "ODM", "custom", "bulk", "distributor", "private label"]

    queries = [args.seed]
    if args.expand:
        queries += ["%s %s" % (args.seed, m) for m in MODIFIERS]
    if args.alphabet:
        queries += ["%s %s" % (args.seed, c) for c in "abcdefghijklmnopqrstuvwxyz"]

    google_ok = probe_google(args.market)
    used = "google" if google_ok else "bing"
    fn = google_suggest if google_ok else bing_suggest

    results = {}
    errors = []
    for q in queries:
        try:
            sug, endpoint = fn(q, args.market)
            results[q] = sug
        except Exception as e:
            results[q] = []
            errors.append({"query": q, "error": str(e)})
        time.sleep(args.sleep)

    flat = []
    seen = set()
    for q, sugs in results.items():
        for s in sugs:
            k = s.lower()
            if k not in seen:
                seen.add(k)
                flat.append({"keyword": s, "seed": q})

    out = {
        "seed": args.seed,
        "market": args.market,
        "source": used,
        "source_endpoint": (GOOGLE_ENDPOINT if google_ok else BING_ENDPOINT),
        "google_available": google_ok,
        "market_isolation_note": (
            "Bing market 参数实测不隔离结果（us/uk/ca/au 返回相同列表），"
            "跨市场词表需另行取证" if not google_ok else
            "Google gl 参数按市场隔离"),
        "ok": len(flat) > 0,
        "suggestions": flat,
        "errors": errors,
        "search_volume": "Unknown — 本工具不提供搜索量",
        "crawl_date": time.strftime("%Y-%m-%d"),
    }

    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=2))
    else:
        print("# source=%s market=%s google_available=%s"
              % (out["source"], out["market"], google_ok))
        for item in flat:
            print(item["keyword"])
        if errors:
            print("# errors: %d (first: %s)" % (len(errors), errors[0]["error"]),
                  file=sys.stderr)
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
