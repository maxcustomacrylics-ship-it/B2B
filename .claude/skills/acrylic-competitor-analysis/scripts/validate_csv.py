#!/usr/bin/env python3
"""
校验 acrylic-competitor-analysis 产出的 CSV 是否符合 references/csv-schema.md。

用法：
    python3 scripts/validate_csv.py <file.csv> [<file2.csv> ...]
    python3 scripts/validate_csv.py --dir SEO-Management/keyword-gap

检查项：
  1. 表头与 schema 逐字节一致（按文件名判定所属 Schema）
  2. 编码 UTF-8（含 BOM 时告警）、换行 CRLF
  3. 每行字段数 == 表头字段数
  4. 空值必须写 Unknown（不允许空字符串）
  5. search_volume / kd / cpc 不得出现数字
  6. 多值字段不得含逗号
  7. Schema B 必须有完整的 evidence_* 五项
  8. Schema D 必须有 intent_match_result 与 cannibalization_flag
  9. 枚举字段取值合法

退出码：0 = 全部通过，1 = 有 FAIL。
"""

import csv
import io
import os
import sys

SCHEMAS = {
    "A": {
        "id": "A",
        "match": ["-keywords-us.csv", "-keywords-uk.csv", "-keywords-ca.csv",
                  "-keywords-au.csv", "-keyword-pool.csv"],
        "header": ("keyword,market,country,language,source_type,source_detail,"
                   "evidence_url,evidence_date,evidence_confidence,corroborated,"
                   "search_intent,procurement_intent,funnel,word_count,"
                   "competitor_domain,competitor_page,competitor_placement,"
                   "competitor_strength,our_url,gap_status,intent_match_result,"
                   "cannibalization_flag,search_volume,kd,cpc,serp_position,note"),
    },
    "B": {
        "id": "B",
        "match": ["-keyword-gap.csv"],
        "header": ("keyword,market,country,language,source_type,source_detail,"
                   "corroborated,procurement_intent,funnel,search_intent,"
                   "word_count,competitor_domain,competitor_page,"
                   "competitor_placement,competitor_strength,our_url,"
                   "our_page_type,our_title,our_h1,our_content_depth,"
                   "intent_match_result,intent_match_note,gap_status,"
                   "score_purchase,score_intent,score_relevance,score_competition,"
                   "score_total,priority,proposed_action,proposed_url,"
                   "cannibalization_flag,cannibalization_note,evidence_source,"
                   "evidence_url,evidence_date,evidence_country,"
                   "evidence_confidence,search_volume,kd,cpc,serp_position,note"),
    },
    "C": {
        "id": "C",
        "match": ["-cross-market-keyword-comparison.csv"],
        "header": ("keyword,us_present,us_confidence,uk_present,uk_confidence,"
                   "ca_present,ca_confidence,au_present,au_confidence,"
                   "markets_count,us_serp_position,uk_serp_position,"
                   "ca_serp_position,au_serp_position,note"),
    },
    "D": {
        "id": "D",
        "match": ["-keyword-opportunities.csv"],
        "header": ("priority,batch,keyword,market,country,language,"
                   "procurement_intent,search_intent,score_total,target_url,"
                   "target_page_type,target_url_existing,proposed_title,"
                   "proposed_h1,recommended_internal_links,rationale,"
                   "evidence_source,evidence_url,evidence_date,"
                   "evidence_country,evidence_confidence,intent_match_result,"
                   "cannibalization_flag,next_action,owner,search_volume,kd,"
                   "cpc,serp_position,note"),
    },
}

ENUMS = {
    "market": {"us", "uk", "ca", "au"},
    "search_intent": {"Informational", "Commercial", "Transactional", "Navigational"},
    "procurement_intent": {"BOFU", "MOFU", "TOFU"},
    "funnel": {"BOFU", "MOFU", "TOFU"},
    "evidence_confidence": {"High", "Medium", "Low", "Unknown"},
    "corroborated": {"true", "false"},
    "gap_status": {"GAP", "WEAK", "COVERED", "NA", "Unknown"},
    "intent_match_result": {"MATCH", "PARTIAL", "MISMATCH", "NO_PAGE", "Unknown"},
    "cannibalization_flag": {"NONE", "RISK", "HIGH", "RESOLVED", "X-MARKET-RISK", "Unknown"},
    "competitor_strength": {"Core", "Page-level", "Structural", "Unknown"},
    "competitor_placement": {"title", "h1", "body", "slug", "nav", "internal-search"},
    "priority": {"P0", "P1", "P2", "P3", "Hold"},
    "batch": {"Batch 1", "Batch 2", "Batch 3", "Hold"},
    "our_page_type": {"Product", "Product-category", "Service", "Industry",
                      "Article", "Guide", "Listing", "Contact", "None"},
    "target_page_type": {"Product", "Product-category", "Service", "Industry",
                         "Article", "Guide", "Listing", "Contact", "None"},
    "next_action": {"draft-brief", "schedule-rewrite", "request-approval", "verify-evidence"},
}

MULTI_VALUE = {"competitor_placement", "recommended_internal_links"}

# "Unknown" 是全表通用的缺失标记，允许出现在任何枚举列
for _col, _allowed in ENUMS.items():
    _allowed.add("Unknown")

EVIDENCE_FIVE = ["evidence_source", "evidence_url", "evidence_date",
                 "evidence_country", "evidence_confidence"]

NUMERIC_FREEZE = ["search_volume", "kd", "cpc"]


def pick_schema(path):
    name = os.path.basename(path)
    for s in SCHEMAS.values():
        for token in s["match"]:
            if name.endswith(token):
                return s
    return None


def validate(path):
    fails, warns = [], []
    raw = open(path, "rb").read()

    if raw.startswith(b"\xef\xbb\xbf"):
        pass  # schema 要求 BOM，符合
    else:
        warns.append("缺少 UTF-8 BOM（schema 要求 BOM，Excel 直接双击需 BOM 才不乱码）")

    if b"\r\n" in raw:
        pass
    elif b"\n" in raw:
        fails.append("换行为 LF，schema 要求 CRLF")
    else:
        warns.append("未检出换行符（文件可能为空）")

    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as e:
        return [f"不是有效 UTF-8：{e}"], warns

    rows = list(csv.reader(io.StringIO(text)))
    if not rows:
        return ["文件为空"], warns

    header = ",".join(rows[0])
    schema = pick_schema(path)
    if schema is None:
        warns.append("文件名未匹配任何 Schema，跳过表头比对")
        expected = None
    else:
        expected = schema["header"]
        if header != expected:
            fails.append("表头与 Schema %s 不一致" % schema["id"])
            got, exp = header.split(","), expected.split(",")
            if got != exp:
                if len(got) != len(exp):
                    fails.append("字段数 %d != 期望 %d" % (len(got), len(exp)))
                for i, (g, e) in enumerate(zip(got, exp)):
                    if g != e:
                        fails.append("第 %d 列: 实际 '%s' != 期望 '%s'" % (i + 1, g, e))

    idx = {name: i for i, name in enumerate(rows[0])}
    ncol = len(rows[0])

    for rno, row in enumerate(rows[1:], start=2):
        if len(row) != ncol:
            fails.append("第 %d 行字段数 %d != %d" % (rno, len(row), ncol))
            continue

        for col, val in zip(rows[0], row):
            v = val.strip()
            allowed = ENUMS.get(col)
            if v == "":
                fails.append("第 %d 行 %s 为空（schema 要求写 Unknown）" % (rno, col))
            elif allowed is None and v.lower() in ("null", "n/a", "-", "na"):
                # 枚举列里的 "NA"（gap_status）是合法值，不当作空值
                fails.append("第 %d 行 %s = '%s'（应用 Unknown）" % (rno, col, v))

        for col in NUMERIC_FREEZE:
            if col in idx:
                v = row[idx[col]].strip()
                if v != "Unknown":
                    try:
                        float(v)
                        fails.append("第 %d 行 %s = '%s' —— 本 skill 不得产出该数字" % (rno, col, v))
                    except ValueError:
                        pass

        for col in MULTI_VALUE:
            if col in idx:
                v = row[idx[col]]
                if "," in v:
                    fails.append("第 %d 行 %s 含逗号（多值必须用 | 分隔）" % (rno, col))

        for col, allowed in ENUMS.items():
            if col in idx:
                v = row[idx[col]].strip()
                if not v:
                    continue
                parts = v.split("|") if col in MULTI_VALUE else [v]
                for part in parts:
                    if part.strip() not in allowed:
                        fails.append("第 %d 行 %s 取值 '%s' 不在允许集合内" % (rno, col, part.strip()))

        if schema and schema["id"] == "B":
            for col in EVIDENCE_FIVE:
                if col in idx and not row[idx[col]].strip():
                    fails.append("第 %d 行缺证据字段 %s" % (rno, col))

        if schema and schema["id"] == "D":
            for col in ("intent_match_result", "cannibalization_flag"):
                if col in idx and not row[idx[col]].strip():
                    fails.append("第 %d 行缺 %s" % (rno, col))

    return fails, warns


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 1

    files = []
    for a in args:
        if os.path.isdir(a):
            for root, _, names in os.walk(a):
                for n in sorted(names):
                    if n.endswith(".csv"):
                        files.append(os.path.join(root, n))
        elif a.endswith(".csv"):
            files.append(a)
        else:
            print("跳过（非 CSV 或不存在）：%s" % a)

    if not files:
        print("没有可校验的 CSV。")
        return 1

    total_fail = 0
    for f in files:
        fails, warns = validate(f)
        status = "FAIL" if fails else "PASS"
        print("\n[%s] %s" % (status, f))
        for w in warns:
            print("   WARN  %s" % w)
        for x in fails[:40]:
            print("   FAIL  %s" % x)
        if len(fails) > 40:
            print("   ... 另有 %d 条" % (len(fails) - 40))
        total_fail += len(fails)

    print("\n%s：%d 个文件，%d 条 FAIL" % ("总计", len(files), total_fail))
    return 1 if total_fail else 0


if __name__ == "__main__":
    sys.exit(main())
