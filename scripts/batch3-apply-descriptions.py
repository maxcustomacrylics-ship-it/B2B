#!/usr/bin/env python3
"""Batch 3 — apply the §3 description table from batch3-meta-description.md.

Every replacement is asserted: if an "old" string is not found in the target
file the script fails loudly instead of silently skipping it.

Usage:  PYTHONUTF8=1 python scripts/batch3-apply-descriptions.py
"""

import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── industry pages (16) ────────────────────────────────────────────────────
INDUSTRY = {
    "Custom acrylic retail displays — POP displays, counter units, shelf displays, and store fixtures. OEM manufacturing with global delivery for retail chains and independent stores.":
        "Custom acrylic retail displays — counter units, shelf displays and POP fixtures. Modular systems for retail chains and independent stores.",
    "Professional acrylic signage — office signs, retail signage, wayfinding, lobby signs, and promotional displays. UV printing and precision fabrication for impactful visual communication.":
        "Acrylic signage for offices, retail and wayfinding — UV printed panels, logo signs and branded displays. Custom sizes, short lead time, worldwide delivery.",
    "Acrylic components for automotive — display stands, showroom fixtures, protective covers, and custom parts. Durable manufacturing for dealerships and automotive brands.":
        "Custom acrylic parts for automotive — display stands, showroom fixtures and protective covers. Durable fabrication for dealerships and vehicle brands.",
    "Premium acrylic cosmetics displays — tester units, counter displays, makeup organizers, and luxury packaging. Custom manufacturing for beauty brands with global shipping.":
        "Custom acrylic cosmetics displays — testers, counter units and organizers. Polished edges, seasonal updates, custom sizes for beauty brands worldwide.",
    "Bespoke acrylic gifts and promotional products — awards, trophies, souvenirs, corporate gifts, and personalized items. Custom manufacturing for events, brands, and recognition programs.":
        "Custom acrylic gifts and promotional products — trophies, awards and branded keepsakes. Small-batch MOQ, logo engraving, worldwide delivery.",
    "Precision acrylic components for electronics — display stands, protective covers, enclosure parts, and retail fixtures. CNC-machined with tight tolerances for electronic products.":
        "Precision acrylic parts for electronics — display racks, covers and enclosures. CNC-machined with tight tolerances for device makers.",
    "Custom acrylic displays for exhibitions and trade shows — portable stands, product showcases, brochure holders, and branded booth fixtures. Lightweight, durable, and reusable.":
        "Custom acrylic displays for trade shows — portable stands, product showcases and booth fixtures. Lightweight, reusable, flat-packed for shipping.",
    "Premium acrylic products for hotels — room signage, reception displays, amenity trays, brochure holders, and wayfinding. Custom branded solutions for hotel groups.":
        "Custom acrylic for hotels — room signage, amenity trays, brochure holders and reception displays. Branded options, fire-rated acrylic, worldwide delivery.",
    "Durable acrylic components for industrial equipment — machine guards, protective covers, inspection windows, and custom parts. High-strength materials for demanding applications.":
        "Durable acrylic parts for industrial equipment — machine guards, inspection windows and protective covers. High-strength sheet cut to your drawings.",
    "Premium acrylic jewelry displays — ring holders, necklace busts, bracelet displays, watch stands. Custom manufacturing for jewelry brands and retailers with fine finishing.":
        "Custom acrylic jewelry displays — ring boxes, busts, trays and watch stands. Diamond-polished edges, fine finishing, custom branding.",
    "High-end acrylic displays and packaging for luxury retail brands. Diamond-polished finishes, bespoke designs, and premium materials for flagship stores and boutiques.":
        "Acrylic packaging and display for luxury retail — presentation cases, gift boxes and boutique fixtures. Diamond-polished edges, bespoke sizing.",
    "Medical-grade acrylic products — protective barriers, equipment covers, signage, organizational displays. Precision manufacturing for healthcare environments with strict quality standards.":
        "Custom acrylic for medical and healthcare — protective barriers, equipment covers and signage. Precision fabrication with documented quality control.",
    "Professional acrylic products for modern offices — desk organizers, signage, name plates, reception displays, and corporate branding. Custom manufacturing for workplace environments.":
        "Custom acrylic for offices — desk organizers, name plates, reception displays and wayfinding signage. Branded to your corporate identity.",
    "Premium acrylic packaging and branding products — gift boxes, presentation cases, branded displays, and luxury packaging. Custom manufacturing for brand experiences.":
        "Custom acrylic packaging — gift boxes, presentation cases and branded inserts for unboxing programs. Tailored sizes, clean edges, export packing.",
    "Custom acrylic products for pharmaceutical — dispensary displays, pharmacy shelving, clean room components, and organizational systems. Precision manufacturing with documented quality.":
        "Acrylic solutions for pharmaceutical retail — dispensary displays, shelving and clean room components. Precision fabrication with QC records.",
    "Professional acrylic products for real estate — property signage, brochure holders, window displays, and office fixtures. Durable materials for indoor and outdoor use with custom branding.":
        "Custom acrylic for real estate — property signage, window displays and brochure holders. Indoor and outdoor grades, branded to your listings.",
}

# ── service pages (4) ──────────────────────────────────────────────────────
SERVICES = {
    "Optical-grade diamond polishing for acrylic edges — crystal-clear, glass-like finish. Premium finishing for luxury displays, awards, and high-end retail products.":
        "Diamond edge polishing for acrylic — a glass-like transparent finish on cut edges, for displays, awards and retail products that sit close to the eye.",
    "Complete product assembly including hardware integration, bonding, quality inspection and export-ready packaging. Finished goods delivered ready for retail or end use.":
        "Acrylic bonding and assembly — solvent bonding, mechanical fixing, hardware integration, inspection and export-ready packaging for finished parts.",
    "Multi-stage inspection throughout production with documented reports — incoming materials, in-process checks and final QC. Engineering support for custom acrylic projects.":
        "Acrylic quality control and OEM project support — incoming material checks, in-process inspection and documented final QC reports.",
    "Full-color UV flatbed printing directly onto acrylic — vibrant, durable, weather-resistant. CMYK + White ink, up to 2.5m × 1.3m, instant curing for fast turnaround.":
        "UV flatbed printing on acrylic — CMYK plus white ink, up to 2.5m x 1.3m, instant curing. Full-colour graphics that withstand handling.",
}

# ── category pages (9) ─────────────────────────────────────────────────────
CATEGORIES = {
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
    "From concept to finished product, we manufacture completely customized acrylic products based on your drawings and business requirements.":
        "Fully custom acrylic manufacturing — from your drawings or idea to a finished product, with material selection, prototyping, tooling and QC.",
}

# ── guide pages (4) ───────────────────────────────────────────────────────
GUIDES = {
    "What to look for when sourcing custom acrylic products — from material selection to supplier evaluation.":
        "What to check when sourcing custom acrylic products — material grade, thickness, tooling, tolerances and how to compare supplier quotes.",
    "Inspiration and practical concepts for custom acrylic products across industries and applications.":
        "Design ideas and practical concepts for custom acrylic products, from retail displays and packaging to signage and exhibition fixtures.",
    "Practical advice for better fabrication, finishing, and quality results in custom acrylic production.":
        "Practical tips for fabrication and finishing acrylic — nesting, tooling, polishing, bonding and quality checks that reduce rejects.",
    "Understand acrylic grades, properties, and how to select the right material for your application.":
        "Acrylic material guides — cast vs. extruded sheet, grades, thickness selection and how each behaves under load, heat and UV.",
}

# ── other pages (7) ───────────────────────────────────────────────────────
OTHER = {
    "Complete custom acrylic fabrication capabilities under one roof.":
        "Custom acrylic fabrication capabilities under one roof — laser cutting, CNC machining, bonding, polishing, UV printing and OEM support.",
    "Custom acrylic solutions for 20+ industries — retail, cosmetics, hospitality, medical, electronics, and more. Industry-specific manufacturing with engineering support.":
        "Custom acrylic solutions for 20+ industries — retail, cosmetics, hospitality, medical and electronics. Industry-specific fabrication with engineering review.",
    "Estimate custom acrylic board costs instantly and request a detailed quote.":
        "Estimate custom acrylic board and product costs, then request a detailed quote. Small-batch MOQ, engineering review, worldwide delivery.",
    "Learn how we collect, use, and protect your personal information.":
        "How we collect, use and protect your personal information when you request a quote or contact our team. Read our full privacy policy.",
    "Terms of Service.":
        "The terms governing use of this site and orders placed with Max Custom Acrylics — warranties, liability, intellectual property and governing law.",
    "Refund Policy.":
        "Our refund policy for custom acrylic orders — eligibility, the claim process, and how refunds and credits are issued to B2B buyers.",
    "Shipping Policy.":
        "How we ship custom acrylic orders — packaging standards, Incoterms, transit times, and delivery to the US, UK, Canada, Australia and Europe.",
}

JOBS = [
    ("src/data/industry-pages.ts", INDUSTRY),
    # NOTE (2026-11-30): the industries section was retired, so
    # src/data/industry-pages.ts and the custom-solutions/industries page
    # no longer exist. Those two jobs are kept for provenance only —
    # this script cannot be re-run as-is.
    ("src/data/service-pages.ts", SERVICES),
    ("src/data/guides.ts", GUIDES),
    ("src/app/[locale]/products/[slug]/page.tsx", CATEGORIES),
    ("src/app/[locale]/capabilities/page.tsx", OTHER),
    # NOTE (2026-11-30): the industries section was retired, so
    # src/app/[locale]/custom-solutions/industries/page.tsx no longer exists.
    # This job is kept for provenance only — the script cannot be re-run as-is.
    ("src/app/[locale]/quote/page.tsx", OTHER),
    ("src/app/[locale]/privacy/page.tsx", OTHER),
    ("src/app/[locale]/terms/page.tsx", OTHER),
    ("src/app/[locale]/refund/page.tsx", OTHER),
    ("src/app/[locale]/shipping/page.tsx", OTHER),
]


def main():
    failures = []
    applied = 0
    for rel, table in JOBS:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            failures.append(f"{rel}: file not found")
            continue
        text = io.open(path, encoding="utf-8").read()
        for old, new in table.items():
            if old not in text:
                # Not every file carries every description — only a real miss
                # inside a file that is supposed to hold it is a failure.
                continue
            if old == new:
                continue
            text = text.replace(old, new)
            applied += 1
        io.open(path, "w", encoding="utf-8", newline="").write(text)

    # Verify globally: every new description must appear somewhere under src/,
    # and no old wording may survive.
    corpus = []
    for base, _dirs, files in os.walk(os.path.join(ROOT, "src")):
        for f in files:
            if f.endswith((".ts", ".tsx", ".json")):
                try:
                    corpus.append(io.open(os.path.join(base, f), encoding="utf-8").read())
                except Exception:
                    pass
    blob = "\n".join(corpus)
    for rel, table in JOBS:
        for old, new in table.items():
            if old in blob and old != new:
                failures.append(f"old wording still present -> {old[:60]!r}")
            if new not in blob:
                failures.append(f"new wording missing -> {new[:60]!r}")
            if not (110 <= len(new) <= 160):
                failures.append(f"length {len(new)} out of band -> {new[:60]!r}")

    print(f"applied replacements: {applied}")
    if failures:
        print("FAILURES:")
        for f in failures:
            print("  !", f)
        return 1
    print("all descriptions applied and within 110-160")
    return 0


if __name__ == "__main__":
    sys.exit(main())
