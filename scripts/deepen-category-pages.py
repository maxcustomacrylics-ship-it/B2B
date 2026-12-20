#!/usr/bin/env python3
"""Deepen the 3 high-impression category pages.

Adds the commercial-intent / synonym phrases that real GSC queries use but the
current copy lacks, while keeping the existing process-detail paragraphs.
Usage: python scripts/deepen-category-pages.py [check|apply]
"""
import sys

PATH = "src/app/[locale]/products/[slug]/page.tsx"

PAGES = {
    "acrylic-displays-2": {
        "title_old": '    title: "Acrylic Displays",',
        "title_new": '    title: "Custom Acrylic Displays",',
        "desc_old": '    desc: "Custom acrylic displays for retail, exhibitions and merchandising — counters, risers, showcases and branded fixtures in any size, with short lead time.",',
        "desc_new": '    desc: "Custom acrylic displays for retail stores, exhibitions and merchandising — risers, trays and display cases made to order by an acrylic display manufacturer.",',
        "anchor": '"For multi-store programs we work from a master drawing',
        "add": [
            "As an acrylic display manufacturer we make each order to drawing rather than from a catalogue — whether that is one retail acrylic display for a prototype or a run of custom acrylic display stands for a full store fit-out. Send a sketch, a dimensioned drawing or a sample to match and we will quote against it. Buyers comparing acrylic display companies usually care about three things: whether tolerances hold across a run, how the edges are finished, and whether a replacement part made months later still fits the original.",
            "The same range serves quite different settings. Shops use clear risers and tiered stands to lift product into sight lines, trade shows use illuminated light boxes and large display cases, and hospitality venues use tinted or frosted panels where the display has to read as part of the architecture. We supply wholesale acrylic displays for multi-location programs and can build a luxury acrylic display with a diamond-polished edge and a matched finish across every unit. A custom acrylic product display stand that is in no catalogue is the normal case for us, not an exception.",
        ],
    },
    "acrylic-signs-2": {
        "title_old": '    title: "Acrylic Signs",',
        "title_new": '    title: "Custom Acrylic Signs",',
        "desc_old": '    desc: "Custom acrylic signs for branding, offices, retail and hospitality — logo panels, wayfinding, room numbers and directional signage.",',
        "desc_new": '    desc: "Custom acrylic signs for business, offices, retail and hospitality — logo panels, wayfinding and room numbers, printed or cut to shape by a specialist sign company.",',
        "anchor": '"Fixing is a separate decision from fabrication.',
        "add": [
            "We make custom acrylic signs to order rather than from stock sizes. A business fitting out a new office might need a reception logo panel, a set of room numbers and a directional sign at the stairwell — all drawn from one specification so the typeface and colour match across the site. As a sign company we handle printing, engraving and fabrication under one roof, so an acrylic sign printing job and a cut dimensional letter are checked against the same artwork before either goes to the machine.",
            "Buyers use several names for the same material: plexiglass signs, lucite signs and acrylic signs are all PMMA, and we quote them the same way. What changes the price is not the name but the grade, the thickness and the fixing. For outdoor work we specify UV-stabilised sheet; for a lobby sign we use cell-cast acrylic and diamond-polish the edge. If you are comparing custom acrylic signage suppliers, send the artwork and the substrate and we will recommend the fixing and finish rather than ask you to choose first.",
        ],
    },
    "acrylic-boxes-2": {
        "title_old": '    title: "Acrylic Boxes",',
        "title_new": '    title: "Custom Acrylic Boxes",',
        "desc_old": '    desc: "Custom acrylic boxes for display, storage and packaging — jewelry boxes, gift boxes, display cases and bespoke enclosures cut to your drawings.",',
        "desc_new": '    desc: "Custom acrylic boxes for display, storage and packaging — jewelry and gift boxes, display cases and enclosures, made to order by an acrylic box manufacturer.",',
        "anchor": '"For boxes that ship in retail packaging',
        "add": [
            "Every box we make is a custom acrylic box built to a drawing, not a stock size off a shelf. As an acrylic box supplier we work from a sketch, a CAD file or a sample: you give us the internal dimensions and what the box has to hold, and we specify the wall thickness, the joint and the closure around it. That applies equally to a single custom acrylic display case for a prototype and to a repeat order of custom made acrylic boxes for a product launch.",
            "Buyers use several names for the material — acrylic, lucite and plexi all describe the same cast or extruded sheet — so a custom lucite box and a custom plexi box are quoted the same way. What matters is the application. Jewellery and gift boxes are usually small, with a hinged lid and a foam insert; retail display cases need a clear face and a lockable access panel; packaging runs are often ordered wholesale and need a consistent fit across thousands of units. We hold one specification across the whole run so a box made in the second batch matches the first.",
        ],
    },
}


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "check"
    source = open(PATH, encoding="utf-8").read()
    out = source
    problems = []

    for slug, cfg in PAGES.items():
        for key in ("title_old", "desc_old", "anchor"):
            needle = cfg[key]
            count = out.count(needle)
            if count != 1:
                problems.append(f"{slug}: {key} found {count} times (expected 1)")
        if cfg["title_new"] in out or cfg["add"][0] in out:
            problems.append(f"{slug}: looks already applied")

    if problems:
        print("CHECK FAILED:")
        for p in problems:
            print("  -", p)
        sys.exit(1)

    print("CHECK OK: all anchors unique, none already applied")
    if mode != "apply":
        print("Run with 'apply' to write changes.")
        return

    for slug, cfg in PAGES.items():
        out = out.replace(cfg["title_old"], cfg["title_new"], 1)
        out = out.replace(cfg["desc_old"], cfg["desc_new"], 1)
        i = out.find(cfg["anchor"])
        e = out.find("\n", i)
        block = "".join('      "' + p + '",\n' for p in cfg["add"])
        out = out[: e + 1] + block + out[e + 1 :]
        print(f"  applied: {slug} (+{len(cfg['add'])} paragraphs)")

    open(PATH, "w", encoding="utf-8").write(out)
    print("WROTE", PATH)


if __name__ == "__main__":
    main()
