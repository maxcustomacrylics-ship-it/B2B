#!/usr/bin/env python3
"""Apply the real company details to every place the site publishes them.

The contact data lives in four files (plus the Supabase `settings` row, which
overrides the code defaults in production - see
SEO-Management/contact-details-settings.sql). This script rewrites the code
side; the database side is a separate SQL script.

Usage:
    python scripts/apply-contact-details.py \\
        --address "Room 403, Floor 4, Building 2, ..." \\
        [--email "info@maxcustomacrylics.com"] [--phone "+86 178-5692-9026"] \\
        [--whatsapp "8617856929026"] [--company "Max Custom Acrylics"] \\
        [--inquiry-email "info@maxcustomacrylics.com"] [--dry-run]

Anything left out is not touched. The script is idempotent: it sets the given
values rather than matching a specific old value.
"""

import argparse
import io
import json
import os
import re

JSON_FILES = ["src/data/settings.json", "src/messages/en.json"]
TS_FILES = ["src/lib/data-store.ts", "src/components/providers/SettingsProvider.tsx"]
API_FILES = ["src/app/api/contact/route.ts", "src/app/api/quote/route.ts"]

# src/data/settings.json is a flat settings dump; the messages file nests the
# same values under a section.
FLAT_JSON = {"src/data/settings.json"}

# i18n keys that hold a settings value in the messages file.
I18N_KEYS = {
    "footer.address": "address",
    "footer.phone": "phone",
    "footer.email": "email",
    "contact.emailPlaceholder": "email",
}


def set_json_value(path, pointer, value, dry_run=False):
    """Set a value at a dotted path in a JSON file, preserving formatting."""
    raw = io.open(path, encoding="utf-8").read()
    data = json.loads(raw)
    node = data
    keys = pointer.split(".")
    for k in keys[:-1]:
        if k not in node:
            return False
        node = node[k]
    if keys[-1] not in node:
        return False
    if node[keys[-1]] == value:
        return False
    node[keys[-1]] = value
    out = json.dumps(data, ensure_ascii=False, indent=2)
    if raw.endswith("\n"):
        out += "\n"
    if not dry_run:
        io.open(path, "w", encoding="utf-8", newline="").write(out)
    return True


def set_ts_value(path, key, value, dry_run=False):
    """Set `key: "..."` in a TypeScript source file."""
    raw = io.open(path, encoding="utf-8").read()
    pattern = re.compile(r'(' + re.escape(key) + r':\s*)(["\'])(.*?)\2')
    m = pattern.search(raw)
    if not m or m.group(3) == value:
        return False
    out = raw[:m.start()] + m.group(1) + '"' + value + '"' + raw[m.end():]
    if not dry_run:
        io.open(path, "w", encoding="utf-8", newline="").write(out)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--address")
    ap.add_argument("--email")
    ap.add_argument("--phone")
    ap.add_argument("--whatsapp")
    ap.add_argument("--company")
    ap.add_argument("--inquiry-email",
                    help="where contact/quote inquiries are delivered (src/app/api/*)")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    values = {
        "address": a.address,
        "email": a.email,
        "phone": a.phone,
        "whatsapp": a.whatsapp,
        "companyName": a.company,
    }
    values = {k: v for k, v in values.items() if v}

    changed = []

    for path in JSON_FILES:
        for pointer, key in I18N_KEYS.items():
            if key not in values or not os.path.exists(path):
                continue
            target = key if path in FLAT_JSON else pointer
            if set_json_value(path, target, values[key], a.dry_run):
                changed.append(f"{path}#{target}")

    for path in TS_FILES:
        for key, value in values.items():
            if set_ts_value(path, key, value, a.dry_run):
                changed.append(f"{path}#{key}")

    if a.inquiry_email:
        for path in API_FILES:
            raw = io.open(path, encoding="utf-8").read()
            out = re.sub(r'maxcustomacrylics@gmail\.com', a.inquiry_email, raw)
            if out != raw:
                if not a.dry_run:
                    io.open(path, "w", encoding="utf-8", newline="").write(out)
                changed.append(path + "#inquiry-email")

    print("updated:", changed or "nothing")
    if a.dry_run:
        print("(dry run - nothing written)")
    else:
        print("\nNext: update the database too, or production keeps showing the old values:")
        print("  run SEO-Management/contact-details-settings.sql in the Supabase SQL Editor")


if __name__ == "__main__":
    main()
