#!/usr/bin/env python3
"""Batch 3 — apply the §4 title table and the remaining §3 descriptions.

Source of truth:
  SEO-Management/batch3-title-optimization.md  §4.1-§4.5  (titles)
  SEO-Management/batch3-meta-description.md     §3.2-§3.8  (descriptions)

Every replacement is verified: after the run, no "old" string may survive
anywhere under src/ and every "new" string must be present.

Usage:  PYTHONUTF8=1 python scripts/batch3-apply-titles.py
"""

import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── §4.4 service titles + §3.3 service descriptions ──────────────────────
SERVICE_FILES = {
    "src/app/[locale]/services/bonding-assembly/page.tsx": [
        ("Professional Acrylic Assembly & Packaging",
         "Acrylic Bonding and Assembly Services"),
        ("Professional Acrylic Assembly",
         "Acrylic Bonding and Assembly"),
        ("Complete product assembly including hardware integration, bonding, quality inspection and export-ready packaging. Finished goods delivered ready for retail or end use.",
         "Acrylic bonding and assembly — solvent bonding, mechanical fixing, hardware integration, inspection and export-ready packaging for finished parts."),
    ],
    "src/app/[locale]/services/cnc-machining/page.tsx": [
        ("Precision CNC Acrylic Machining Services",
         "CNC Machining for Acrylic Parts"),
        ("Precision CNC Acrylic",
         "CNC Machining for Acrylic"),
    ],
    "src/app/[locale]/services/diamond-polishing/page.tsx": [
        ("Premium Diamond Edge Polishing for Acrylic",
         "Diamond Edge Polishing for Acrylic"),
        ("Premium Diamond Edge",
         "Diamond Edge Polishing"),
        ("Optical-grade diamond polishing for acrylic edges — crystal-clear, glass-like finish. Premium finishing for luxury displays, awards, and high-end retail products.",
         "Diamond edge polishing for acrylic — a glass-like transparent finish on cut edges, for displays, awards and retail products that sit close to the eye."),
    ],
    "src/app/[locale]/services/oem-project-support/page.tsx": [
        ("Acrylic Quality Control & Project Support",
         "Acrylic Quality Control and OEM Support"),
        ("Multi-stage inspection throughout production with documented reports — incoming materials, in-process checks and final QC. Engineering support for custom acrylic projects.",
         "Acrylic quality control and OEM project support — incoming material checks, in-process inspection and documented final QC reports."),
    ],
    "src/app/[locale]/services/uv-printing/page.tsx": [
        ("Full-color UV flatbed printing directly onto acrylic — vibrant, durable, weather-resistant. CMYK + White ink, up to 2.5m × 1.3m, instant curing for fast turnaround.",
         "UV flatbed printing on acrylic — CMYK plus white ink, up to 2.5m x 1.3m, instant curing. Full-colour graphics that withstand handling."),
    ],
    # The listing data carries an `h1` for every service page. It is the
    # source of the H1 on the live pages, so it must not drift from
    # SERVICE_INFO.name — and it still carried the zero-signal words
    # "Premium" / "Professional" (SEO-RULES §6.1).
    "src/data/service-pages.ts": [
        ("Precision CNC Acrylic Machining Services", "CNC Machining for Acrylic Parts"),
        ("Premium Diamond Edge Polishing for Acrylic", "Diamond Edge Polishing for Acrylic"),
        ("Professional Acrylic Bonding & Assembly", "Acrylic Bonding and Assembly Services"),
        ("Professional Acrylic Flame Polishing Services", "Acrylic Flame Polishing Services"),
        ("Acrylic Thermoforming & Heat Bending", "Acrylic Thermoforming and Heat Bending"),
    ],
}

# ── §3.4 category tile copy on the products index ───────────────────────
PRODUCTS_INDEX = {
    "Custom acrylic displays for retail, exhibitions and commercial merchandising.":
        "Custom acrylic displays for retail, exhibitions and merchandising — counters, risers, showcases and branded fixtures in any size, with short lead time.",
    "Custom acrylic boxes for display, storage, packaging and commercial applications.":
        "Custom acrylic boxes for display, storage and packaging — jewelry boxes, gift boxes, display cases and bespoke enclosures cut to your drawings.",
    "Custom acrylic signs for branding, offices, retail and hospitality.":
        "Custom acrylic signs for branding, offices, retail and hospitality — logo panels, wayfinding, room numbers and directional signage.",
    "Functional acrylic trays and shelving solutions for retail, office and commercial environments.":
        "Custom acrylic trays and shelving for retail, office and commercial use — cut-to-size trays, risers and wall shelves in clear, frosted or color.",
    "Protective acrylic panels and safety products for commercial and industrial applications.":
        "Protective acrylic panels and safety products for commercial and industrial use — machine guards, equipment covers, inspection windows and barriers.",
    "Modern acrylic furniture including tables, chairs, shelves and decorative pieces for residential and commercial spaces.":
        "Modern acrylic furniture for residential and commercial spaces — tables, chairs, shelves and decorative pieces made to your dimensions.",
    "Custom acrylic trophies, plaques, and recognition awards for corporate events, competitions, and celebrations.":
        "Custom acrylic trophies, plaques and recognition awards for corporate events, competitions and celebrations — engraved, printed or metal-edged.",
    "Premium acrylic accessories including stands, holders, organizers, and decorative accents for retail and home.":
        "Acrylic stands, holders, organizers and decorative accessories for retail counters, offices and homes — custom sizes, colors and branding.",
    "Fully customized acrylic products designed according to your drawings, ideas and project requirements.":
        "Fully custom acrylic products made from your drawings, ideas and project requirements.",
}

# ── §3.8 quote page ─────────────────────────────────────────────────────
EN_JSON = [
    ("Estimate custom acrylic board costs instantly and request a detailed quote.",
     "Estimate custom acrylic board and product costs, then request a detailed quote. Small-batch MOQ, engineering review, worldwide delivery."),
]

# ── §3.2 hotel industry page (the first pass left it at 163 chars) ───────
INDUSTRY_FIX = [
    ("Custom acrylic products for hotels — room signage, amenity trays, brochure holders and reception displays. Branded options, fire-rated acrylic, worldwide delivery.",
     "Custom acrylic for hotels — room signage, amenity trays, brochure holders and reception displays. Branded options, fire-rated acrylic, worldwide delivery."),
]

JOBS = [
    ("src/app/[locale]/products/page.tsx", list(PRODUCTS_INDEX.items())),
    ("src/messages/en.json", EN_JSON),
    ("src/data/industry-pages.ts", INDUSTRY_FIX),
    # NOTE (2026-11-30): the industries section was retired, so
    # src/data/industry-pages.ts and the custom-solutions/industries page
    # no longer exist. Those two jobs are kept for provenance only —
    # this script cannot be re-run as-is.
] + list(SERVICE_FILES.items())


def main():
    failures = []
    applied = 0
    for rel, pairs in JOBS:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            failures.append(f"{rel}: file not found")
            continue
        text = io.open(path, encoding="utf-8").read()
        for old, new in pairs:
            if old not in text:
                if new in text:
                    continue  # already applied by an earlier run
                failures.append(f"{rel}: old wording not found -> {old[:55]!r}")
                continue
            text = text.replace(old, new)
            applied += 1
        io.open(path, "w", encoding="utf-8", newline="").write(text)

    # Global verification over src/
    corpus = []
    for base, _dirs, files in os.walk(os.path.join(ROOT, "src")):
        for f in files:
            if f.endswith((".ts", ".tsx", ".json")):
                try:
                    corpus.append(io.open(os.path.join(base, f), encoding="utf-8").read())
                except Exception:
                    pass
    blob = "\n".join(corpus)
    for rel, pairs in JOBS:
        for old, new in pairs:
            if old in blob and old != new:
                failures.append(f"old wording still present -> {old[:55]!r}")
            if new not in blob:
                failures.append(f"new wording missing -> {new[:55]!r}")

    print(f"applied replacements: {applied}")
    if failures:
        print("FAILURES:")
        for f in sorted(set(failures)):
            print("  !", f)
        return 1
    print("ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
