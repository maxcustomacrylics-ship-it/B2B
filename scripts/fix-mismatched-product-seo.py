#!/usr/bin/env python3
"""Repair the 12 products whose backfilled SEO fields belong to other products.

Their `name`, `description`, `category`, `specs` and `images` are correct;
only h1 / seoTitle / metaDescription / keyword fields were row-shifted.
"""
import http.cookiejar
import json
import sys
import urllib.request

BASE = "https://www.maxcustomacrylics.com"

FIXES = {
    "acrylic-certificate-frame": {
        "h1": "Acrylic Certificate Frame",
        "seoTitle": "Acrylic Certificate Frame with Wooden Base | Custom Tabletop Stand",
        "metaDescription": "Acrylic certificate frame with a wooden base stand, holding certificates or documents at an angle for desk and award display. Custom sizes and polished edges.",
        "primaryKeyword": "acrylic certificate frame",
        "secondaryKeywords": ["acrylic certificate holder", "wooden base acrylic frame", "acrylic document display stand", "tabletop certificate stand"],
        "longTailKeywords": ["custom acrylic certificate frame with wooden base", "clear acrylic award certificate display stand", "acrylic desk document holder made to size"],
    },
    "acrylic-sphere-display": {
        "h1": "Acrylic Sphere Display",
        "seoTitle": "Acrylic Sphere Display Case | Two-Part Hemispherical Cover",
        "metaDescription": "Custom acrylic sphere display assembled from two joined hemispheres on a support base, for showcasing products, models or decorative displays. Made to your diameter.",
        "primaryKeyword": "acrylic sphere display",
        "secondaryKeywords": ["acrylic spherical display case", "two-part acrylic hemisphere cover", "clear acrylic globe display stand", "acrylic sphere showcase"],
        "longTailKeywords": ["custom acrylic sphere display case with base", "two hemisphere acrylic display sphere made to size", "transparent acrylic globe display for retail models"],
    },
    "acrylic-face-shield": {
        "h1": "Acrylic Face Shield",
        "seoTitle": "Acrylic Face Shield | Clear Full-Face Protective Visor",
        "metaDescription": "Full-face acrylic protective face shield with an adjustable headband, offering clear splash and droplet protection for workplace and clinical use. Custom thickness and fit.",
        "primaryKeyword": "acrylic face shield",
        "secondaryKeywords": ["clear acrylic protective visor", "full-face acrylic splash shield", "adjustable headband face shield", "acrylic droplet protection shield"],
        "longTailKeywords": ["custom clear acrylic face shield with adjustable headband", "full face acrylic splash guard made to size", "acrylic protective visor for clinical and workplace use"],
    },
    "thermostat-protective-cover": {
        "h1": "Thermostat Protective Cover",
        "seoTitle": "Acrylic Thermostat Protective Cover | Locking Wall-Mount Guard",
        "metaDescription": "Transparent acrylic protective cover with a locking clip, fitted over wall-mounted thermostats to prevent tampering and dust. Custom cutouts and dimensions.",
        "primaryKeyword": "acrylic thermostat protective cover",
        "secondaryKeywords": ["thermostat lock box acrylic", "acrylic thermostat guard cover", "wall-mounted thermostat anti-tamper cover", "clear thermostat dust cover"],
        "longTailKeywords": ["custom acrylic thermostat cover with locking clip", "transparent anti-tamper guard for wall thermostats", "acrylic thermostat protective cover made to dimensions"],
    },
    "acrylic-card-holder": {
        "h1": "Acrylic Card Holder",
        "seoTitle": "Acrylic Business Card Holder | Custom Slotted Card Box",
        "metaDescription": "Set of acrylic card holders with a front slot for business cards, available in clear and a range of colors for counters and reception desks. Made to your size.",
        "primaryKeyword": "acrylic business card holder",
        "secondaryKeywords": ["acrylic card display box", "slotted acrylic business card stand", "clear acrylic name card holder", "colored acrylic card holder set"],
        "longTailKeywords": ["custom acrylic business card holder with front slot", "clear acrylic card holder set for reception counters", "acrylic business card display box made to size"],
    },
    "acrylic-pen-holder": {
        "h1": "Acrylic Pen Holder",
        "seoTitle": "Acrylic Pen Holder | Bonded Clear Desktop Pencil Case",
        "metaDescription": "Custom acrylic pen holder made from bonded clear panels, sized to your desk and finished with polished edges. Also configured as a matching acrylic pencil case.",
        "primaryKeyword": "acrylic pen holder",
        "secondaryKeywords": ["acrylic pencil case", "clear acrylic desk organizer", "bonded acrylic pen cup", "custom acrylic stationery holder"],
        "longTailKeywords": ["custom bonded acrylic pen holder with polished edges", "clear acrylic pencil case made to desk dimensions", "acrylic desktop pen organizer built to drawings"],
    },
    "acrylic-tissue-box": {
        "h1": "Acrylic Tissue Box",
        "seoTitle": "Acrylic Tissue Box | Custom Clear Tissue Dispenser",
        "metaDescription": "Custom acrylic tissue box with a top dispensing slot, made from bonded clear, frosted or colored panels for home, office and hospitality use. Built to your dimensions.",
        "primaryKeyword": "acrylic tissue box",
        "secondaryKeywords": ["acrylic tissue dispenser", "clear acrylic napkin box", "bonded acrylic tissue cover", "frosted acrylic tissue box"],
        "longTailKeywords": ["custom acrylic tissue box with top dispensing slot", "clear bonded acrylic tissue dispenser for hospitality", "acrylic tissue box cover made to your size"],
    },
    "acrylic-drawer-organizer": {
        "h1": "Acrylic Drawer Organizer",
        "seoTitle": "Acrylic Drawer Organizer | Custom Pull-Out Tray",
        "metaDescription": "Custom acrylic drawer organizer with carved or printed detail and a pull-out tray, built to your dimensions for tidy desk or countertop storage.",
        "primaryKeyword": "acrylic drawer organizer",
        "secondaryKeywords": ["acrylic pull-out storage tray", "custom acrylic desk organizer", "acrylic hotel storage box", "divided acrylic drawer insert"],
        "longTailKeywords": ["custom acrylic drawer organizer with pull-out tray", "acrylic desk and countertop storage box made to size", "carved acrylic organizer tray built to drawings"],
    },
    "acrylic-grid-display-rack": {
        "h1": "Acrylic Grid Display Rack",
        "seoTitle": "Acrylic Grid Display Rack | Custom Compartment Display Case",
        "metaDescription": "Custom acrylic grid display rack with open compartments, laser-cut and bonded for retail product display and merchandising. Built to your compartment sizes.",
        "primaryKeyword": "acrylic grid display rack",
        "secondaryKeywords": ["acrylic compartment display case", "laser-cut acrylic grid organizer", "clear acrylic product display rack", "multi-cell acrylic display stand"],
        "longTailKeywords": ["custom acrylic grid display rack with open compartments", "laser-cut and bonded acrylic product display case", "acrylic retail merchandising grid built to dimensions"],
    },
    "acrylic-retail-display-stand": {
        "h1": "Acrylic Retail Display Stand",
        "seoTitle": "Acrylic Retail Display Stand | Lit Back Panel & Product Trays",
        "metaDescription": "Acrylic retail display stand with a lit back panel and product trays, designed for countertop product presentation in stores. Custom size, lighting and tray layout.",
        "primaryKeyword": "acrylic retail display stand",
        "secondaryKeywords": ["illuminated acrylic counter display", "acrylic electronic device display rack", "clear acrylic retail product stand", "lit acrylic display tray"],
        "longTailKeywords": ["custom acrylic retail display stand with lit back panel", "countertop acrylic display rack with product trays", "acrylic illuminated display stand made to drawings"],
    },
    "acrylic-partition-wall": {
        "h1": "Acrylic Partition Wall",
        "seoTitle": "Acrylic Office Partition Wall | Custom Clear Room Divider",
        "metaDescription": "Custom acrylic partition wall combining clear panels with tinted translucent inserts, for modern office and interior space division. Made to your layout and fixings.",
        "primaryKeyword": "acrylic office partition wall",
        "secondaryKeywords": ["acrylic room divider", "clear acrylic office screen", "tinted acrylic interior partition", "custom acrylic space divider"],
        "longTailKeywords": ["custom acrylic office partition wall with tinted inserts", "clear and frosted acrylic room divider made to size", "acrylic interior partition panel built to drawings"],
    },
    "acrylic-led-neon-sign": {
        "h1": "Acrylic LED Neon Sign",
        "seoTitle": "Acrylic LED Neon Sign | Custom Illuminated Billboard",
        "metaDescription": "Custom acrylic LED neon sign with a transparent backing panel, cut to the shape of your lettering or logo and edge-lit for a warm glow. Ideal for storefront, wall and event decoration.",
        "primaryKeyword": "acrylic led neon sign",
        "secondaryKeywords": ["edge-lit acrylic logo sign", "illuminated acrylic billboard", "custom acrylic neon wall sign", "clear acrylic LED signage"],
        "longTailKeywords": ["custom acrylic LED neon sign cut to your logo", "edge-lit illuminated acrylic billboard for storefronts", "transparent acrylic neon sign made to your lettering"],
    },
}


def main():
    apply = "--apply" in sys.argv
    env = dict(l.strip().split("=", 1) for l in open(".env.local", encoding="utf-8") if "=" in l)
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    op.open(urllib.request.Request(
        BASE + "/api/admin/auth",
        data=json.dumps({"password": env["ADMIN_PASSWORD"]}).encode(),
        headers={"Content-Type": "application/json"},
    ), timeout=20).read()

    for slug, fields in FIXES.items():
        if not apply:
            print(f"[dry] {slug}: h1={fields['h1']} | seoTitle={fields['seoTitle']}")
            continue
        req = urllib.request.Request(
            BASE + "/api/admin/products/" + slug,
            data=json.dumps(fields).encode(),
            headers={"Content-Type": "application/json"},
            method="PUT",
        )
        try:
            res = json.loads(op.open(req, timeout=30).read().decode())
            print(f"[ok] {slug} -> h1={res.get('h1')} | title={res.get('seoTitle')}")
        except Exception as e:
            print(f"[FAIL] {slug}: {e}")


if __name__ == "__main__":
    main()
