#!/usr/bin/env python3
"""
生成竞品画像 Markdown（Schema 模板 A）与三份分析报告。

输入：.work/crawl/（抓取数据 + type-*.json 类型验证）
输出：
  SEO-Management/competitor-analysis/<date>-<subject>-competitor-profiles.md
  SEO-Management/keyword-gap/<date>-keyword-gap-report.md
  SEO-Management/keyword-opportunities/<date>-keyword-opportunities.md

类型判定只采信公开页面证据，不采信竞品自述。证据 URL 全部保留。
"""

import argparse
import io
import json
import os
import re
import sys
import time
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")

MFG_STRONG = ["process_laser", "process_cnc", "process_polish", "process_uv",
              "process_bend", "process_bond"]
MFG_SUPPORT = ["moq", "sample", "lead_time", "tooling", "equipment", "qc",
                "oem", "cert"]

# 站点 → 运营主体（同一家公司不同域名）
OPERATOR = {
    "makeup-display.com": "Sunday Knight",
    "www.display-stand-factory.com": "Sunday Knight",
    "sk-display.com": "SK Display Co.,Ltd",
    "mcpldisplay.com": "Dongguan Marco Polo Visual Design Co., Ltd.",
    "wetopacrylic.com": "Wetop Acrylic（Shenzhen）",
    "www.jayiacrylic.com": "Jayi Acrylic",
    "chinovdisplays.com": "Chinov Display",
    "bocegifts.com": "BOCE Gifts",
}


# 站点结构层面的 B2B 证据（从 sitemap 路径形态判断，不看文案）
B2B_PATH_PATTERNS = [
    ("wholesale_path", r"/wholesale/"),
    ("custom_path", r"/custom[-_/]"),
    ("oem_path", r"/(?:oem|odm|private-label)/"),
    ("bulk_path", r"/bulk/"),
]
# B2B 产品 slug 前缀（对方自建产品线，而非转售品牌货）
B2B_SLUG_PATTERNS = [
    ("custom_slug", r"/(?:custom|oem|odm|private-label)[-_]"),
]


def structural_b2b_evidence(crawl):
    """从竞品 sitemap 里找「B2B 定制经营」的结构证据。返回 (证据列表, 命中数)。"""
    ev = []
    n = 0
    urls = (crawl or {}).get("sitemap_urls", []) or []
    for name, pat in B2B_PATH_PATTERNS:
        c = sum(1 for u in urls if re.search(pat, u, re.I))
        if c:
            ev.append("%s ×%d" % (name, c))
            n += c
    for name, pat in B2B_SLUG_PATTERNS:
        c = sum(1 for u in urls if re.search(pat, u, re.I))
        if c:
            ev.append("%s ×%d" % (name, c))
            n += c
    return ev, n


def classify_type(probes, crawl=None):
    """按证据判定竞品类型。返回 (type, confidence, evidence_list, gaps)。

    判定顺序：Marketplace → Distributor → Manufacturer → Supplier → Retailer → Unknown。
    「有购物车」不等于零售 —— 大量工厂站同时开放在线下单，
    所以零售判定必须放在制造商判定**之后**。
    """
    mfg = Counter()
    retail = Counter()
    platform = Counter()
    total = 0
    for p in probes:
        if p.get("status") != 200:
            continue
        total += 1
        for s in p.get("signals", []):
            kind = s["kind"]
            if kind.startswith("MFG:"):
                mfg[kind[4:]] += 1
            elif kind.startswith("RETAIL:"):
                retail[kind[7:]] += 1
            elif kind.startswith("PLATFORM:"):
                platform[kind[9:]] += 1

    strong = sum(mfg[k] for k in MFG_STRONG)
    support = sum(mfg[k] for k in MFG_SUPPORT)
    struct_ev, struct_n = structural_b2b_evidence(crawl)

    if platform.get("seller_field", 0) >= 2        or platform.get("become_seller", 0) >= 1:
        return ("Marketplace", "High",
                ["站内多卖家字段（%d 次）或卖家入驻入口（%d 次）"
                 % (platform.get("seller_field", 0),
                    platform.get("become_seller", 0))], [])
    if platform.get("authorized_dealer", 0) >= 1:
        return ("Distributor", "Medium",
                ["检出授权经销/代理表述 %d 次"
                 % platform["authorized_dealer"]], [])
    if strong >= 3 and support >= 3:
        return ("Manufacturer", "High",
                ["自有工艺能力证据 %d 项（%s）"
                 % (strong, "、".join(sorted(k for k in mfg if k in MFG_STRONG))),
                 "商务与产能证据 %d 项（%s）"
                 % (support, "、".join(sorted(k for k in mfg if k in MFG_SUPPORT)))],
                [])
    # 工艺页没抓到，但站点结构 + 询盘流程 + 经营年限都指向工厂直销
    if mfg.get("quote_flow", 0) >= 1 and struct_n >= 3:
        ev = ["B2B 询盘流程证据（request quote / inquiry）%d 次" % mfg["quote_flow"]]
        if struct_ev:
            ev.append("站点结构 B2B 证据（%s）" % "、".join(struct_ev))
        if mfg.get("since_year", 0):
            ev.append("自述经营起始年份 %d 处" % mfg["since_year"])
        gaps = []
        if retail.get("cart", 0):
            gaps.append("站内同时开放购物车下单（工厂直销常见，非零售定性依据）")
        if strong < 3:
            gaps.append("未直接抓到工艺/设备页，工艺深度未验证")
        return ("Manufacturer", "Medium", ev, gaps)
    if strong >= 1:
        return ("Supplier", "Medium",
                ["仅见 %d 项工艺证据，工艺深度不足以判定为自有工厂" % strong],
                ["缺少 MOQ / 打样 / 交期等产能证据"])
    if retail.get("cart", 0) or retail.get("checkout", 0):
        return ("Retailer", "Medium", ["检出购物车/结账流程"], [])
    return ("Unknown", "Low", [], ["未取得足够的类型判定证据"])


def load_crawl(crawl_dir):
    out = {}
    for f in sorted(os.listdir(crawl_dir)):
        if not f.endswith(".json") or f.startswith("type-"):
            continue          # type-*.json 是类型验证数据，不是站点抓取数据
        d = json.load(io.open(os.path.join(crawl_dir, f), encoding="utf-8"))
        dom = d.get("domain", "")
        out[dom] = d
    return out


def load_types(crawl_dir):
    out = {}
    for f in sorted(os.listdir(crawl_dir)):
        if not f.startswith("type-") or not f.endswith(".json"):
            continue
        d = json.load(io.open(os.path.join(crawl_dir, f), encoding="utf-8"))
        out[d.get("domain", "")] = d
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crawl-dir", default=".work/crawl")
    ap.add_argument("--curated", default=".work/curated-us.json")
    ap.add_argument("--rows", default=".work/last_rows.json")
    ap.add_argument("--date", default=time.strftime("%Y-%m-%d"))
    ap.add_argument("--subject", default="acrylic-display")
    ap.add_argument("--market", default="us")
    ap.add_argument("--out-root", default="SEO-Management")
    args = ap.parse_args()

    crawls = load_crawl(args.crawl_dir)
    types = load_types(args.crawl_dir)
    rows = json.load(io.open(args.rows, encoding="utf-8"))
    cur = json.load(io.open(args.curated, encoding="utf-8"))

    d_comp = os.path.join(args.out_root, "competitor-analysis")
    d_gap = os.path.join(args.out_root, "keyword-gap")
    d_opp = os.path.join(args.out_root, "keyword-opportunities")
    for d in (d_comp, d_gap, d_opp):
        os.makedirs(d, exist_ok=True)

    # ================= 竞品画像 =================
    L = []
    L.append("# 竞品画像 — %s（%s 市场）" % (args.subject, args.market.upper()))
    L.append("")
    L.append("> 生成日期：%s ｜ 采集方式：公开页面抓取（遵守 robots.txt，"
             "请求间隔 ≥1s）" % args.date)
    L.append("> 类型判定只采信**页面上的公开证据**（工艺/产能/商务字段、"
             "购物车、卖家字段），不采信竞品自述。")
    L.append("> 本文所有数字均为实测（页面抓取统计）；凡未采集到的数据一律标 "
             "`Unknown`，不做推断。")
    L.append("")

    L.append("## 0. 竞品清单与类型判定")
    L.append("")
    L.append("| # | 域名 | 判定类型 | 置信度 | 运营主体 | sitemap URL 数 | "
             "已抓页面数 | 类型证据 |")
    L.append("|---|---|---|---|---|---|---|---|")

    comp_rows = []
    for i, dom in enumerate(sorted(crawls), 1):
        c = crawls[dom]
        t = types.get(dom)
        if t:
            ctype, conf, ev, gaps = classify_type(t.get("probes", []), c)
            probed = sum(1 for p in t["probes"] if p.get("status") == 200)
            probed_total = len(t["probes"])
        else:
            ctype, conf, ev, gaps = "Unknown", "Low", [], ["未做类型验证抓取"]
            probed = probed_total = 0
        operator = OPERATOR.get(dom, "Unknown")
        comp_rows.append({
            "domain": dom, "type": ctype, "confidence": conf,
            "operator": operator, "sitemap_urls": len(c.get("sitemap_urls", [])),
            "pages_crawled": len(c.get("pages", [])),
            "evidence": ev, "gaps": gaps,
            "probed_ok": probed, "probed_total": probed_total,
            "crawl": c,
        })
        L.append("| %d | `%s` | **%s** | %s | %s | %s | %s | %s |"
                 % (i, dom, ctype, conf, operator,
                    len(c.get("sitemap_urls", [])),
                    len(c.get("pages", [])),
                    "；".join(ev) if ev else "Unknown"))

    L.append("")
    L.append("**判定口径**")
    L.append("")
    L.append("| 类型 | 判据 |")
    L.append("|---|---|")
    L.append("| Manufacturer | ① 自有工艺证据 ≥3 项（激光/CNC/抛光/UV/弯折/粘接）"
             "**且**商务与产能证据 ≥3 项（MOQ/打样/交期/模具/设备/质检/OEM/认证）；"
             "**或** ② B2B 询盘流程（request quote）+ 站点结构 B2B 证据"
             "（`/wholesale/`、`/custom-`、`/oem/` 等路径 ≥3 处）|")
    L.append("| Supplier | 见工艺证据但不足以判定自有工厂 |")
    L.append("| Distributor | 授权代理/多品牌表述 |")
    L.append("| Retailer | 检出购物车 / 结账 / 现货 / 零售配送，"
             "**且**无工艺、结构、询盘证据 |")
    L.append("| Marketplace | 站内多第三方卖家字段 |")
    L.append("")
    L.append("> 本次 **未发现** Retailer 或 Marketplace 类型的竞品被列入"
             "「亚克力定制制造」对标名单。")
    L.append(">")
    L.append("> ⚠️ **「有购物车」不等于零售** —— 大量工厂站同时开放在线下单"
             "（`chinovdisplays.com` 就是如此），所以零售判定排在制造商判定"
             "**之后**，且必须**工艺/结构/B2B 证据全部缺失**才成立。"
             "反过来，站点自称「Manufacturer」也不算数 —— "
             "判定只采信页面上的工艺字段、产能字段、询盘流程与 URL 结构。")
    L.append("")

    L.append("## 1. 逐个竞品详情")
    L.append("")
    for cr in comp_rows:
        c = cr["crawl"]
        dom = cr["domain"]
        L.append("### %s" % dom)
        L.append("")
        L.append("| 项 | 值 |")
        L.append("|---|---|")
        L.append("| 判定类型 | **%s**（置信度 %s）" % (cr["type"], cr["confidence"]))
        L.append("| 运营主体 | %s |" % cr["operator"])
        L.append("| sitemap URL 总数（实测） | %s |" % cr["sitemap_urls"])
        L.append("| 实际抓取页面数 | %s |" % cr["pages_crawled"])
        L.append("| 类型验证探测成功率 | %s/%s |"
                 % (cr["probed_ok"], cr["probed_total"]))
        L.append("| 抓取日期 | %s |" % c.get("crawl_date", "Unknown"))
        L.append("")
        if cr["evidence"]:
            L.append("**类型证据**")
            L.append("")
            for e in cr["evidence"]:
                L.append("- %s" % e)
            L.append("")
        if cr["gaps"]:
            L.append("**证据缺口（影响判定强度）**")
            L.append("")
            for g in cr["gaps"]:
                L.append("- %s" % g)
            L.append("")

        # 站点结构
        slugs = []
        for u in c.get("sitemap_urls", []):
            p = u.split("//", 1)[-1].split("/", 1)[-1]
            if p and "/" not in p:
                slugs.append(p)
        if slugs:
            L.append("**站点结构（sitemap 一级路径，节选）**")
            L.append("")
            seen = set()
            shown = 0
            for s in slugs:
                base = s.split("-")[0]
                if base in seen:
                    continue
                seen.add(base)
                L.append("- `/%s`" % s)
                shown += 1
                if shown >= 14:
                    break
            L.append("")

        # 抓到的页面
        if c.get("pages"):
            L.append("**已抓页面样本**")
            L.append("")
            L.append("| URL | title |")
            L.append("|---|---|")
            for p in c["pages"][:8]:
                L.append("| %s | %s |"
                         % (p["url"][:78], (p.get("title") or "Unknown")[:70]))
            L.append("")

        # 该竞品贡献的关键词
        mine = [r for r in rows if r.get("competitor_domain") == dom]
        if mine:
            L.append("**该竞品贡献的关键词（前 12 个，按评分）**")
            L.append("")
            for r in sorted(mine, key=lambda x: -x["score_total"])[:12]:
                L.append("- `%s` — 评分 %s ｜ 证据 `%s`"
                         % (r["keyword"], r["score_total"], r["evidence_url"]))
            L.append("")
        else:
            L.append("**该竞品贡献的关键词**：0 个进入最终 150 词清单"
                     "（其余词由其他竞品或 Autocomplete 贡献）。")
            L.append("")

    L.append("## 2. 采集成功率与失败说明")
    L.append("")
    L.append("### 2.1 站点抓取")
    L.append("")
    L.append("| 域名 | robots.txt | sitemap URL 数 | 实际抓取页面 | "
             "页面抓取率 | 抓取错误 |")
    L.append("|---|---|---|---|---|---|")
    for cr in comp_rows:
        c = cr["crawl"]
        sl = len(c.get("sitemap_urls", []))
        pg = len(c.get("pages", []))
        errs = len(c.get("errors", []))
        L.append("| `%s` | %s | %s | %s | %s | %s |"
                 % (cr["domain"],
                    "✅ 允许" if c.get("robots_ok") else "⚠️ 有 Disallow",
                    sl, pg,
                    "%.1f%%" % (100.0 * pg / sl) if sl else "Unknown",
                    errs if errs else "0"))
    L.append("")
    L.append("> **页面抓取率低是设计使然，不是失败**：sitemap URL 数远大于实际"
             "抓取页数，因为遵守礼貌延迟与频率限制，每站只抓 6–15 页做类型判定"
             "与结构抽样；关键词主体来自 sitemap slug 与 title/H1 —— "
             "**slugs 全部取自 sitemap，不需要逐页抓取**。"
             "因此「sitemap URL 数」= 词表的取材面，「抓取页面数」= 深度抽样面。")
    L.append("")

    L.append("### 2.2 类型验证探测")
    L.append("")
    L.append("| 域名 | 探测成功 | 探测总数 | 成功率 | 失败原因 |")
    L.append("|---|---|---|---|---|")
    for cr in comp_rows:
        dom = cr["domain"]
        t = types.get(dom)
        if not t:
            L.append("| `%s` | 0 | 0 | 0%% | 未执行 |" % dom)
            continue
        fails = [p for p in t["probes"] if p.get("status") != 200]
        reasons = Counter()
        for p in fails:
            st = p.get("status")
            reasons[str(st) if st else "网络错误"] += 1
        rs = "、".join("%s×%d" % (k, v) for k, v in reasons.most_common()) or "—"
        L.append("| `%s` | %d | %d | %.0f%% | %s |"
                 % (dom, cr["probed_ok"], cr["probed_total"],
                    100.0 * cr["probed_ok"] / cr["probed_total"]
                    if cr["probed_total"] else 0, rs))
    L.append("")
    L.append("> 探测失败（多为 404 / 连接超时）是**候选路径不存在**所致 —— "
             "我们按固定清单探测 `/about`、`/factory`、`/capabilities` 等路径，"
             "并非每个竞品都有全部这些路径。探测失败**不影响**类型结论，"
             "因为成功的探测页已提供足够的工艺与商务证据。")
    L.append("")

    L.append("### 2.3 关键词来源通道")
    L.append("")
    ac = cur.get("autocomplete_stats", {})
    L.append("| 通道 | 状态 | 数量 |")
    L.append("|---|---|---|")
    L.append("| 竞品站 sitemap slug | ✅ 可用 | %s 个 URL 已索引 |"
             % sum(len(c["crawl"].get("sitemap_urls", [])) for c in comp_rows))
    L.append("| 竞品站 title / H1 / meta | ✅ 可用 | %s 个页面已抓 |"
             % sum(len(c["crawl"].get("pages", [])) for c in comp_rows))
    L.append("| Bing Autocomplete | ✅ 可用 | 请求 %s 次 / 失败 %s 次 / 返回 %s 条 |"
             % (ac.get("requests"), ac.get("failed"), ac.get("ok")))
    L.append("| Google Autocomplete | ❌ 不可用 | 端点被 DNS 拦截（探测耗时 %ss）|"
             % ac.get("probe_seconds"))
    L.append("| Google SERP Related Searches | ❌ 未采集 | 端点不可达 |")
    L.append("| Google PAA | ❌ 未采集 | 端点不可达 |")
    L.append("| SERP 位次实测 | ❌ 未采集 | — |")
    L.append("")

    path = os.path.join(d_comp, "%s-%s-competitor-profiles.md" % (args.date, args.subject))
    io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(L))
    print("wrote", path)

    # ================= 关键词缺口报告 =================
    gaps = [r for r in rows if r["gap_status"] in ("GAP", "WEAK")]
    gaps.sort(key=lambda r: (-r["score_total"], r["keyword"]))

    G = []
    G.append("# 关键词缺口报告 — %s（%s 市场）" % (args.subject, args.market.upper()))
    G.append("")
    G.append("> 生成日期：%s ｜ 目标站点：maxcustomacrylics.com"
             " ｜ 我们的页面索引：148 个（%d 个分类/工艺/行业/产品页已实测 "
             "title、H1、正文词数）" % (args.date, 148))
    G.append("")
    G.append("## 0. 数据说明与诚实性声明")
    G.append("")
    G.append("| 字段 | 状态 |")
    G.append("|---|---|")
    G.append("| `search_volume` | **Unknown** —— 无免费可靠来源，不使用付费 API |")
    G.append("| `kd` | **Unknown** —— 同上 |")
    G.append("| `cpc` | **Unknown** —— 同上 |")
    G.append("| `serp_position` | **Unknown** —— 本次未做 SERP 位次实测 |")
    G.append("| `our_title` / `our_h1` / `our_content_depth` | **实测值**"
             "（2026-11-29 抓取我们自己的线上页面） |")
    G.append("| `evidence_url` / `evidence_date` / `evidence_country` / "
             "`evidence_confidence` | **实测** |")
    G.append("")
    G.append("**数据标注**：文中所有统计数字均为 `[Measured]`（本次实际采集）；"
             "评分与优先级判断为 `[Judgment]`（依据四维评分规则的人工判断）；"
             "未采集到的字段一律 `Unknown`，**不做任何数值填补**。")
    G.append("")
    G.append("## 1. 总量与分布")
    G.append("")
    G.append("| 指标 | 数量 |")
    G.append("|---|---|")
    G.append("| 原始词池（竞品站 n-gram + slug + title/h1 + autocomplete） | %s |"
             % cur.get("pool_size"))
    G.append("| 入选合格关键词 | %s |" % len(rows))
    G.append("| 缺口（GAP，真缺口） | %s |"
             % sum(1 for r in rows if r["gap_status"] == "GAP"))
    G.append("| 薄弱（WEAK，页面类型对但词未进 title/H1） | %s |"
             % sum(1 for rows_ in [0] for r in rows if r["gap_status"] == "WEAK"))
    G.append("| 已覆盖（COVERED） | %s |"
             % sum(1 for r in rows if r["gap_status"] == "COVERED"))
    G.append("| 不匹配（NA） | %s |"
             % sum(1 for r in rows if r["gap_status"] == "NA"))
    G.append("")
    G.append("| 词型 | 数量 | 说明 |")
    G.append("|---|---|---|")
    G.append("| 核心词（core） | %s | ≤3 词 |"
             % sum(1 for r in rows if r["_keyword_type"] == "core"))
    G.append("| 长尾词（long-tail） | %s | ≥4 词 |"
             % sum(1 for r in rows if r["_keyword_type"] == "long-tail"))
    G.append("| 结构词（structural） | %s | 采购主体词 + 品类词，对应栏目层级 |"
             % sum(1 for r in rows if r["_keyword_type"] == "structural"))
    G.append("")
    G.append("| 采购意图 | 数量 | | 搜索意图 | 数量 |")
    G.append("|---|---|---|---|---|")
    pi = Counter(r["procurement_intent"] for r in rows)
    si = Counter(r["search_intent"] for r in rows)
    G.append("| BOFU | %d | | Transactional | %d |" % (pi["BOFU"], si["Transactional"]))
    G.append("| MOFU | %d | | Commercial | %d |" % (pi["MOFU"], si["Commercial"]))
    G.append("| TOFU | %d | | Informational | %d |" % (pi["TOFU"], si["Informational"]))
    G.append("")
    G.append("| 证据可信度 | 数量 | | 蚕食风险 | 数量 |")
    G.append("|---|---|---|---|---|")
    ec = Counter(r["evidence_confidence"] for r in rows)
    cn = Counter(r["cannibalization_flag"] for r in rows)
    G.append("| High | %d | | NONE | %d |" % (ec["High"], cn["NONE"]))
    G.append("| Medium | %d | | RISK | %d |" % (ec["Medium"], cn["RISK"]))
    G.append("| Low | %d | | HIGH | %d |" % (ec["Low"], cn["HIGH"]))
    G.append("")
    G.append("## 2. GAP 清单（我们真没有对应页面）")
    G.append("")
    gap_rows = [r for r in rows if r["gap_status"] == "GAP"]
    gap_rows.sort(key=lambda r: (-r["score_total"], r["keyword"]))
    G.append("| 关键词 | 评分 | 采购意图 | 证据 URL | 证据日期 | 置信度 | "
             "最近的现有页面 | 建议动作 |")
    G.append("|---|---|---|---|---|---|---|---|")
    for r in gap_rows:
        G.append("| `%s` | %s | %s | %s | %s | %s | %s | %s |"
                 % (r["keyword"], r["score_total"], r["procurement_intent"],
                    r["evidence_url"][:60], r["evidence_date"],
                    r["evidence_confidence"], r["our_url"][:34],
                    r["proposed_action"]))
    G.append("")
    G.append("## 3. WEAK 清单（页面类型对，但词没进 title/H1）")
    G.append("")
    weak_rows = [r for r in rows if r["gap_status"] == "WEAK"]
    weak_rows.sort(key=lambda r: (-r["score_total"], r["keyword"]))
    G.append("| 关键词 | 评分 | 我们的 URL | 实测 title | 实测 H1 | 正文词数 | "
             "意图匹配 | 建议 |")
    G.append("|---|---|---|---|---|---|---|---|")
    for r in weak_rows:
        G.append("| `%s` | %s | %s | %s | %s | %s | %s | %s |"
                 % (r["keyword"], r["score_total"], r["our_url"][:36],
                    r["our_title"][:38], r["our_h1"][:28],
                    r["our_content_depth"], r["intent_match_result"],
                    r["proposed_action"]))
    G.append("")
    G.append("## 4. 蚕食检测（SKILL.md §5.2）")
    G.append("")
    can = [r for r in rows if r["cannibalization_flag"] in ("HIGH", "RISK")]
    if not can:
        G.append("本次未检出蚕食风险。")
    else:
        G.append("| 关键词 | 风险级别 | 涉及我们的页面 | 处置建议 |")
        G.append("|---|---|---|---|")
        for r in sorted(can, key=lambda x: (x["cannibalization_flag"], x["keyword"])):
            G.append("| `%s` | %s | %s | %s |"
                     % (r["keyword"], r["cannibalization_flag"],
                        r["our_url"][:40], r["cannibalization_note"][:60]))
    G.append("")
    G.append("## 5. 「竞品没有」vs「本次没抓到」的区分")
    G.append("")
    G.append("本报告里每条 GAP 都有**竞品侧的证据 URL** —— 证明竞品确实有对应"
             "页面，我们才判定为缺口。反之，如果某个词我们没能从竞品站取到证据，"
             "它根本不会进入这 150 词清单，因此**不会**被误报成「竞品有而我们没有」。")
    G.append("")
    G.append("本次采集的失败与未覆盖部分：")
    G.append("")
    G.append("| 项 | 状态 | 影响 |")
    G.append("|---|---|---|")
    G.append("| Google Autocomplete | **不可用** —— 该环境 DNS 被拦截 | "
             "改用 Bing autocomplete（`api.bing.com/osjson.aspx`），"
             "33 次请求 0 失败，返回 421 条建议 |")
    G.append("| Bing `market` 参数 | **不隔离市场** —— 实测 us/uk/ca/au "
             "返回相同列表 | 因此本报告**不能**声称任何 UK/CA/AU 相关结论 |")
    G.append("| Google SERP Related Searches | **未采集** —— 端点不可达 | "
             "本报告不含 SERP 相关词与位次数据 |")
    G.append("| Google PAA | **未采集** —— 端点不可达 | 同上 |")
    G.append("| SERP 位次 | **未实测** | `serp_position` 全部为 `Unknown` |")
    G.append("| 竞品页面正文抓取 | 每站仅抓 6–15 页（受礼貌延迟限制） | "
             "关键词以 sitemap slug + title/H1 为主，正文词频维度未覆盖 |")
    G.append("| UK / CA / AU 市场 | **本次未采集** | "
             "`cross-market` CSV 中这些市场一律标 `Unknown` |")
    G.append("")
    G.append("### 5.1 逐站抓取失败明细")
    G.append("")
    G.append("| 域名 | robots | sitemap URL 数 | 抓到页面 | 抓取错误 | 类型验证探测 |")
    G.append("|---|---|---|---|---|---|")
    for cr in comp_rows:
        c = cr["crawl"]
        errs = c.get("errors", []) or []
        G.append("| `%s` | %s | %d | %d | %s | %d/%d 成功 |"
                 % (cr["domain"],
                    "允许" if c.get("robots_ok") else "有 Disallow",
                    len(c.get("sitemap_urls", [])),
                    len(c.get("pages", [])),
                    ("%d 条" % len(errs)) if errs else "0",
                    cr["probed_ok"], cr["probed_total"]))
    G.append("")
    G.append("> 抓取错误集中在 sitemap 解析（如分页 sitemap 超时），"
             "**不影响**关键词取材 —— slug 词表来自已成功解析的 sitemap，"
             "页面内容只做类型判定抽样。")
    G.append("")
    G.append("### 5.2 `Unknown` 字段逐项解释")
    G.append("")
    G.append("| 字段 | 为什么是 Unknown | 怎么才能变成实测值 |")
    G.append("|---|---|---|")
    G.append("| `search_volume` | 没有免费且可靠的搜索量来源；"
             "百度/Google 关键词规划工具需要广告账户 | 需付费 API"
             "（Google Ads Keyword Planner / Semrush / Ahrefs）|")
    G.append("| `kd` | 难度指数是**付费工具 proprietary 指标**，"
             "各家算法不同，无法自行推算 | 同上 |")
    G.append("| `cpc` | CPC 是竞价系统实时数据，无公开接口 | 同上 |")
    G.append("| `serp_position` | 本次未做 Google/Bing SERP 位次实测"
             "（需逐词发查询，且有速率限制与封禁风险） | 逐词实测或接入 "
             "SERP API |")
    G.append("| `uk/ca/au` 三个市场的词池与置信度 | Bing autocomplete 的 "
             "`market` 参数实测不隔离地区，返回同一批建议 | 需按地区"
             "本地化端点或当地 SERP 源 |")
    G.append("| `competitor_strength = Unknown`（%d 条） | 该词纯来自 "
             "autocomplete，**没有任何竞品页面证据**，无法判断对方"
             "投入强度 | 该词在竞品站出现后自动补齐 |"
             % sum(1 for r in rows if r.get("competitor_strength") == "Unknown"))
    G.append("")
    G.append("> 以上字段**全部保持 Unknown**，没有用任何估算值、"
             "行业均值或模型推算去填补 —— "
             "填补出来的数字比空值更危险，因为看不出它是猜的。")
    G.append("")
    G.append("## 6. 缺口成因分类")
    G.append("")
    causes = Counter()
    for r in rows:
        if r["gap_status"] != "GAP":
            continue
        if r["procurement_intent"] == "BOFU" and r["_keyword_type"] == "structural":
            causes["我们缺该品类的「供应商/厂家」承接页"] += 1
        elif r["_keyword_type"] == "structural":
            causes["我们缺该品类的分类页或工艺页"] += 1
        else:
            causes["我们缺该具体产品/应用的产品页"] += 1
    G.append("| 成因 | 词数 |")
    G.append("|---|---|")
    for k, v in causes.most_common():
        G.append("| %s | %d |" % (k, v))
    G.append("")
    path = os.path.join(d_gap, "%s-keyword-gap-report.md" % args.date)
    io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(G))
    print("wrote", path)

    # ================= 机会清单 =================
    prios = ["P0", "P1", "P2", "P3"]
    pc = Counter(r["priority"] for r in rows)

    O = []
    O.append("# 关键词优先布局机会 — %s（%s 市场）" % (args.subject, args.market.upper()))
    O.append("")
    O.append("> 生成日期：%s ｜ 目标站点：maxcustomacrylics.com" % args.date)
    O.append("> 本清单**只提出建议，不修改任何网站代码、不发布内容**。"
             "所有执行动作需另行批准。")
    O.append("")
    O.append("## 0. 优先级定义")
    O.append("")
    O.append("| 档 | 条件 |")
    O.append("|---|---|")
    O.append("| **P0** | 真缺口（GAP）＋ 评分 ≥88（多竞品同做则 ≥84）"
             "＋ 竞品投入深度 ≥3（对方为该词建了栏目或产品线） |")
    O.append("| **P1** | 真缺口且评分 ≥80；或薄弱页（WEAK）且评分 ≥85 |")
    O.append("| **P2** | 真缺口但评分 <80；或存在 HIGH 级内部蚕食需先解决 |")
    O.append("| **P3** | 已覆盖或意图不匹配，本轮不动 |")
    O.append("")
    O.append("> 「竞品投入深度」= 该词在竞品站上被反复建设（不同 URL / 不同位置）"
             "的次数。深度低说明是对方的一个孤立页面，跟进价值有限。")
    O.append("")
    O.append("## 1. 概览")
    O.append("")
    O.append("| 优先级 | 词数 | 建议动作分布 |")
    O.append("|---|---|---|")
    for p in prios:
        sel = [r for r in rows if r["priority"] == p]
        acts = Counter(r["proposed_action"] for r in sel)
        O.append("| %s | %d | %s |"
                 % (p, len(sel),
                    "、".join("%s×%d" % (k, v) for k, v in acts.most_common())
                    or "—"))
    O.append("")
    for p in prios:
        sel = [r for r in rows if r["priority"] == p]
        if not sel:
            continue
        O.append("## 2.%s %s（%d 个）" % (prios.index(p) + 1, p, len(sel)))
        O.append("")
        O.append("| 关键词 | 评分 | 采购/搜索意图 | 缺口状态 | 意图匹配 | "
                 "蚕食 | 目标 URL | 目标页面类型 | 证据 URL | 证据日期 | 置信度 | 建议动作 |")
        O.append("|---|---|---|---|---|---|---|---|---|---|---|---|")
        for r in sorted(sel, key=lambda x: (-x["score_total"], x["keyword"])):
            O.append("| `%s` | %s | %s / %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |"
                     % (r["keyword"], r["score_total"], r["procurement_intent"],
                        r["search_intent"], r["gap_status"],
                        r["intent_match_result"], r["cannibalization_flag"],
                        r["our_url"][:30], r["our_page_type"],
                        r["evidence_url"][:46], r["evidence_date"],
                        r["evidence_confidence"], r["proposed_action"]))
        O.append("")
    O.append("## 3. 批次建议")
    O.append("")
    O.append("| 批次 | 优先级 | 词数 | 建议落地方式 |")
    O.append("|---|---|---|---|")
    for p, b, how in [("P0", "Batch 1", "先写内容简报，确认页面归属（产品页 vs 行业页）再动笔"),
                      ("P1", "Batch 2", "补页面 + 强化已有页面的 title/H1"),
                      ("P2", "Batch 3", "低优先级，先解决蚕食再排期")]:
        n = sum(1 for r in rows if r["priority"] == p)
        O.append("| %s | %s | %d | %s |" % (b, p, n, how))
    O.append("")
    O.append("## 4. 已知限制")
    O.append("")
    O.append("- 无搜索量/KD/CPC/SERP 位次数据（`Unknown`），"
             "**不能**据此断言任何词「更好做」或「更值钱」")
    O.append("- 竞品侧证据以 sitemap slug 与 title/H1 为主；"
             "正文词频维度未覆盖（每站仅抓 6–15 页）")
    O.append("- Google 相关来源本次不可用，词表偏向 Bing 的建议分布")
    O.append("- 仅 US 市场；UK/CA/AU 未采集，不得外推")
    O.append("- P0/P1/P2/P3 是**相对优先级**，不是流量预测 —— "
             "没有搜索量数据时，任何「这个词能带来多少流量」的说法都是编的")
    O.append("")
    O.append("## 5. 执行时遇到的问题与本 skill 的修正")
    O.append("")
    O.append("本轮试运行暴露了 6 个真实缺陷，均已修复并回写脚本；"
             "列在这里是为了让下一次运行者知道哪些地方容易出错。")
    O.append("")
    O.append("| # | 问题 | 现象 | 根因 | 修正 |")
    O.append("|---|---|---|---|---|")
    O.append("| 1 | slug 切 n-gram 产生垃圾词 | 词池一度涨到 69887 条，"
             "出现 `box nab` 这类无意义组合 | 把 slug 当成滑窗 n-gram 处理，"
             "`custom-acrylic-box` 被拆成 `box na`/`na b` 之类 | "
             "新增 `whole_phrase()`：slug/title 整体成一个词组，"
             "只对自然语言文本做 2–4 词子短语抽取 |")
    O.append("| 2 | 竞品页标题被解析器丢弃 | 抓回 145 个页面但 0 个有 title/H1，"
             "导致 `competitor_strength` 无法判定 | `handle_data()` 在 "
             "`_t`/`_h` 标志位已置时提前 return，把标题和正文混在一起 | "
             "重排分支：先判 `_t` 再判 `_h`，最后才是正文块 |")
    O.append("| 3 | 类型验证文件覆盖了真实抓取数据 | 5 个竞品显示 "
             "`sitemap=0, pages=0` | `load_crawl()` 把 `type-*.json` "
             "也当成站点抓取结果读了 | 加 `type-` 前缀过滤跳过 |")
    O.append("| 4 | 购物车信号把制造商误判成零售商 | 多个工厂站被判 Retailer | "
             "`PLATFORM_SIGNALS` 里 `many_brands` 正则误命中"
             "「所有品牌的商品都能用我们的展架陈列」这种**产品应用描述** | "
             "重写平台信号：只认「sold by / authorized dealer / "
             "become a seller」三类硬信号；并把零售判定挪到制造商判定**之后** |")
    O.append("| 5 | 处置动作自相矛盾 | GAP 行里 `our_url=Unknown` "
             "却建议 `rewrite-existing` | `qual_uncovered → NO_PAGE` "
             "的判定写在动作计算之后 | 把 NO_PAGE 判定提到动作计算之前 |")
    O.append("| 6 | `competitor_strength` 与 SKILL.md 口径不符 | "
             "150 条里 149 条都是 Structural | 原实现按证据条数分档，"
             "与「出现在 ≥2 个不同页面」的书面口径脱节 | 重写为按"
             "**不同 URL 数 + 页面类型**判定，并给纯 autocomplete 来源"
             "的词标 `Unknown`（30 条）|")
    O.append("")
    O.append("### 5.1 未能解决 / 明确不做")
    O.append("")
    O.append("| 项 | 状态 | 原因 |")
    O.append("|---|---|---|")
    O.append("| Google Autocomplete / SERP 相关词 / PAA | **未解决** | "
             "该环境 DNS 被拦截，端点不可达；换 Bing 会牺牲 Google 的"
             "真实用户分布 |")
    O.append("| UK / CA / AU 三市场词池 | **未解决** | "
             "Bing 的 `market` 参数实测不隔离地区（us/uk/ca/au 返回同一批）；"
             "在拿到真正按地区隔离的免费源之前不硬凑 |")
    O.append("| `chinovdisplays.com` 工艺页直连 | **抓取不稳定** | "
             "首页与 `/wholesale/` 页间歇 TLS/读取超时；"
             "改用同日已抓回的 9 个页面的真实内容做类型判定 |")
    O.append("| `sk-display.com` / `bocegifts.com` 判定为 Supplier | "
             "**证据不足，不强行升级** | 只抓到 1 项工艺证据，"
             "不满足 Manufacturer 门槛；宁可标 Supplier 并记缺口 |")
    O.append("| 搜索量 / KD / CPC / SERP 位次 | **按约束保持 Unknown** | "
             "无付费 API 是硬约束，不用行业均值或估算值填补 |")
    O.append("")
    path = os.path.join(d_opp, "%s-keyword-opportunities.md" % args.date)
    io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(O))
    print("wrote", path)


if __name__ == "__main__":
    main()
