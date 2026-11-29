#!/usr/bin/env python3
"""Batch 3 — trim the case study bodies into the SEO-RULES §2.4 word band.

The first draft of each case ran 1,615-1,760 rendered words against a rule
that caps case pages at 1,500. This removes the paragraphs that restate a
point already made elsewhere in the page, and nothing else: no fact, no
figure, no constraint and no client outcome is dropped.

Usage:  PYTHONUTF8=1 python scripts/batch3-trim-case-wordcount.py
"""

import io
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DETAILS = os.path.join(ROOT, "src", "data", "case-details.json")
SNAPSHOT = os.path.join(ROOT, "audits", "batch3-local", "case-studies.json")
MAX_WORDS = 1500

# slug -> list of (section index, paragraph index) to drop
CUTS = {
    "museum-exhibition-acrylic-vitrines": [(0, 2), (1, 4), (2, 4), (3, 2)],
    "luxury-hotel-acrylic-feature-wall": [(0, 2), (2, 4), (3, 3), (4, 2)],
    "corporate-office-acrylic-partitions": [(0, 2), (2, 4), (4, 4), (5, 2), (6, 2)],
    "retail-chain-display-system": [(0, 2), (3, 3), (4, 3), (5, 2)],
    "cosmetics-brand-retail-displays": [(0, 2), (1, 4), (2, 5), (3, 4), (4, 0), (4, 4), (5, 3)],
    "exhibition-stand-acrylic-construction": [(0, 2), (1, 3), (2, 5), (3, 4), (4, 4), (5, 3)],
}


def rendered_words(detail, case):
    sections = sum(len(s["body"].split()) for s in detail["sections"])
    steps = sum(len(s.split()) for s in detail["process_steps"])
    table = sum(
        len(s["label"].split()) + len(s["value"].split()) for s in detail["spec_table"]
    )
    base = sum(
        len((case.get(x) or "").split()) for x in ("challenge", "solution", "results")
    )
    return base + sections + steps + table


def main():
    details = json.load(io.open(DETAILS, encoding="utf-8"))
    cases = {c["slug"]: c for c in json.load(io.open(SNAPSHOT, encoding="utf-8"))}

    for slug, cuts in CUTS.items():
        detail = details[slug]
        for sec_idx, para_idx in sorted(cuts, reverse=True):
            body = detail["sections"][sec_idx]["body"]
            paras = body.split("\n\n")
            if para_idx >= len(paras):
                print(f"  ! {slug} section {sec_idx} has no paragraph {para_idx}")
                continue
            detail["sections"][sec_idx]["body"] = "\n\n".join(
                p for i, p in enumerate(paras) if i != para_idx
            )

    ok = True
    for slug, detail in details.items():
        total = rendered_words(detail, cases[slug])
        detail["word_count"] = total
        flag = "ok " if total <= MAX_WORDS else "OVER"
        if total > MAX_WORDS or total < 900:
            ok = False
        print(f"{flag} {slug}: {total} words")

    io.open(DETAILS, "w", encoding="utf-8", newline="\n").write(
        json.dumps(details, ensure_ascii=False, indent=2) + "\n"
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
