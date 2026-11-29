#!/usr/bin/env python3
"""Check that the generated SQL patterns match the article bodies.

The SQL is produced by scripts/batch4-generate-link-sql.py and runs in
Postgres, whose regular expressions are POSIX-flavoured. This script mirrors
the pattern in Python and runs it against a realistic sample of the stored
markdown, so a broken pattern is caught here rather than in the Supabase
editor.
"""

import io
import json
import re

# Python mirror of the SQL `loose` character class ([:space:] -> \s).
LOOSE = "[-‍⁠﻿­*\\s]"


def esc(text):
    out = []
    for ch in text:
        if ch == "-":
            out.append("[-­]")
        elif ch in set(r".*+?^${}()|[]\\"):
            out.append("\\" + ch)
        else:
            out.append(ch)
    return "".join(out)


def link(anchor, href, bold=False, soft_hyphen=False):
    """Build a markdown link the way the stored bodies hold it."""
    if soft_hyphen:
        anchor = anchor.replace("-", "­", 1)
    if bold:
        anchor = f"**{anchor}**"
    return f"[{anchor}]({href})"


SAMPLES = {
    ("precision parts", "/en/products/precision-instruments"):
        link("precision parts", "/en/products/precision-instruments"),
    ("jewelry displays", "/en/products/suggestion-box"):
        link("jewelry displays", "/en/products/suggestion-box"),
    ("jewelry stands", "/en/products/acrylic-jewelry-box"):
        link("jewelry stands", "/en/products/acrylic-jewelry-box"),
    ("illuminated signage", "/en/products/acrylic-light-box"):
        link("illuminated signage", "/en/products/acrylic-light-box"),
    ("luxury display", "/en/products/brochure-holder"):
        link("luxury display", "/en/products/brochure-holder"),
    ("custom acrylic display case", "/en/products/acrylic-jewelry-box"):
        link("custom acrylic display case", "/en/products/acrylic-jewelry-box", bold=True),
    ("clear acrylic display box", "/en/products/colored-acrylic-box"):
        link("clear acrylic display box", "/en/products/colored-acrylic-box", bold=True),
    ("1.Can anti-static acrylic be used for custom display cases?", "/en/products/protective-products-2"):
        link("1.Can anti-static acrylic be used for custom display cases?",
             "/en/products/protective-products-2", soft_hyphen=True),
    ("4.Can anti-static acrylic be fabricated into protective covers or machine guards?", "/en/products/protective-products-2"):
        link("4.Can anti-static acrylic be fabricated into protective covers or machine guards?",
             "/en/products/protective-products-2", soft_hyphen=True),
    ("cast vs extruded acrylic for display boxes", "/en/blog/how-to-choose-acrylic-thickness-for-your-project"):
        link("cast vs extruded acrylic for display boxes",
             "/en/blog/how-to-choose-acrylic-thickness-for-your-project"),
    ("3.Can UV resistant acrylic board be custom fabricated?", "https://www.maxcustomacrylics.comc/"):
        link("3.Can UV resistant acrylic board be custom fabricated?",
             "https://www.maxcustomacrylics.comc/"),
    ("display stands", "/en/products/custom-acrylic-box"):
        link("display stands", "/en/products/custom-acrylic-box"),
    ("display stands", "/en/products/custom-acrylic-products"):
        link("display stands", "/en/products/custom-acrylic-products"),
    ("display stands", "/en/products/acrylic-displays-2"):
        link("display stands", "/en/products/acrylic-displays-2"),
    ("Diamond cutting", "/en/services/diamond-polishing"):
        link("Diamond cutting", "/en/services/diamond-polishing"),
    ("retail displays", "en/products/custom-acrylic-products"):
        link("retail displays", "en/products/custom-acrylic-products"),
    ("4.Is UV resistant acrylic board suitable for retail displays?", "/en/services/laser-cutting"):
        link("4.Is UV resistant acrylic board suitable for retail displays?",
             "/en/services/laser-cutting"),
    ("1.Acrylic vs Glass", "/en/blog/maximizing-roi-custom-acrylic-displays"):
        link("1.Acrylic vs Glass", "/en/blog/maximizing-roi-custom-acrylic-displays"),
    ("Max Custom Acrylics", "https://www.maxcustomacrylics.com/en"):
        link("Max Custom Acrylics", "https://www.maxcustomacrylics.com/en"),
    ("acrylic display stand", "/en/products/acrylic-displays-2"):
        link("acrylic display stand", "/en/products/acrylic-displays-2"),
    ("retail display shelves", "/en/products/acrylic-displays-2"):
        link("retail display shelves", "/en/products/acrylic-displays-2"),
    ("cosmetic display cases", "/en/products/display-stand"):
        link("cosmetic display cases", "/en/products/display-stand"),
    ("light boxes", "/en/products/custom-acrylic-products"):
        link("light boxes", "/en/products/custom-acrylic-products"),
    ("Display Racks", "/en/products/acrylic-displays-2"):
        link("Display Racks", "/en/products/acrylic-displays-2"),
    ("precision transparent instruments", "/en/products/precision-instruments"):
        link("precision transparent instruments", "/en/products/precision-instruments"),
    ("4.Never use PVC for premium showcases?", "/en/materials"):
        link("4.Never use PVC for premium showcases?", "/en/materials"),
    ("2.When to use industrial PC instead of display acrylic?", "/en/blog/he-complete-guide-to-custom-acrylic-products"):
        link("2.When to use industrial PC instead of display acrylic?",
             "/en/blog/he-complete-guide-to-custom-acrylic-products"),
    ("3.Acrylic vs PVC", "/en/blog/choosing-the-right-acrylic-thickness"):
        link("3.Acrylic vs PVC", "/en/blog/choosing-the-right-acrylic-thickness"),
    ("2.Acrylic vs PETG", "/en/blog/why-acrylic-is-the-future-of-retail-displays"):
        link("2.Acrylic vs PETG", "/en/blog/why-acrylic-is-the-future-of-retail-displays"),
    ("cosmetic display", "/en/products/brochure-holder"):
        link("cosmetic display", "/en/products/brochure-holder"),
}


def main():
    rows = json.load(io.open("src/data/blog-link-corrections.json", encoding="utf-8"))
    failures = 0

    for r in rows:
        anchor = r["anchor"]
        froms = r.get("from") or []
        if isinstance(froms, str):
            froms = [froms]

        sample = next(
            (SAMPLES[(anchor, f)] for f in froms if (anchor, f) in SAMPLES), None
        )
        if sample is None:
            print(f"  (no sample) {anchor[:50]}")
            continue

        pattern = (
            r"\[" + "(" + LOOSE + "*)" + esc(anchor) + "(" + LOOSE + r"*)\]\("
            + "|".join(re.escape(f) for f in froms) + r"\)"
        )
        new_anchor = r.get("anchorText") or anchor

        m = re.search(pattern, sample)
        if not m:
            print(f"NO MATCH  {anchor[:46]:48} {sample[:60]}")
            failures += 1
            continue

        g1, g2 = m.group(1) or "", m.group(2) or ""
        out = "[" + g1 + new_anchor + g2 + "](" + r["href"] + ")"

        bold = "**" if "**" in sample.split("]")[0] else ""
        expected = f"[{bold}{new_anchor}{bold}]({r['href']})"
        if out != expected:
            print(f"DIFF      {anchor[:46]:48} got      {out[:70]}")
            print(f"                              expected {expected[:70]}")
            failures += 1
        else:
            print(f"ok        {anchor[:46]:48} -> {new_anchor[:34]}")

    print()
    print(f"{len(rows)} corrections checked, {failures} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
