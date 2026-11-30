#!/usr/bin/env python3
"""Inventory the contact/submission channels on prospect sites.

For each URL: render it with headless Edge, then report every outbound
mailto: link, every <form> (action, method, field names/types), and any
"contact" / "submit" / "membership" link found in the nav or body.

Usage:
    python3 scripts/link-opps-contact.py --batch urls.txt [--json out.json]
"""

import argparse
import io
import json
import os
import re
import shutil
import subprocess
import sys
from html import unescape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util                                   # noqa: E402

_spec = importlib.util.spec_from_file_location(
    "lov", os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "link-opps-validate.py"))
V = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(V)

FORM = re.compile(r"<form\b([^>]*)>(.*?)</form>", re.S | re.I)
INPUT = re.compile(r"<(input|textarea|select)\b([^>]*)>", re.I)
ATTR = re.compile(r'(\w[\w-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))')
MAILTO = re.compile(r'href=["\']mailto:([^"\'?]+)', re.I)
CONTACTLINK = re.compile(
    r'href=["\']([^"\']*(?:contact|kontakt|contacto|reach|submit|listing|'
    r'sign-?up|register|membership|join|add-?company|add-?listing|'
    r'become-?a-?member|apply|supplier)[^"\']*)["\']', re.I)


def attrs(s):
    return {k.lower(): (a or b or c or "") for k, a, b, c in ATTR.findall(s)}


def inspect(path, url):
    html = io.open(path, encoding="utf-8", errors="replace").read()
    tm = V.TITLE.search(html)
    title = V.clean(tm.group(1)) if tm else ""

    mails = sorted({unescape(m).strip() for m in MAILTO.findall(html)})

    forms = []
    for fattrs, body in FORM.findall(html):
        a = attrs(fattrs)
        fields = []
        for tag, iattrs in INPUT.findall(body):
            fa = attrs(iattrs)
            nm = fa.get("name") or fa.get("id") or ""
            if not nm or fa.get("type", "").lower() in ("submit", "button", "image", "reset"):
                continue
            fields.append({"name": nm, "type": fa.get("type", tag).lower(),
                           "required": "required" in fa})
        forms.append({
            "action": a.get("action", ""),
            "method": a.get("method", "get").lower(),
            "id": a.get("id", ""),
            "class": a.get("class", "")[:60],
            "fields": fields,
        })

    # nav/body links that look like a contact or submission entry point
    seen, links = set(), []
    for m in CONTACTLINK.finditer(html):
        href = unescape(m.group(1))
        if href in seen or href.startswith(("#", "javascript:")):
            continue
        seen.add(href)
        links.append(href)

    return {"url": url, "title": title, "emails": mails, "forms": forms,
            "contact_links": sorted(links)[:40]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", required=True)
    ap.add_argument("--json")
    a = ap.parse_args()

    urls = [u.strip() for u in io.open(a.batch, encoding="utf-8")
            if u.strip() and not u.startswith("#")]
    out = []
    for url in urls:
        name = V.slug_for(url)
        try:
            path, rc = V.render(url, name)
            if rc != 0 or os.path.getsize(path) < 2000:
                print(f"!! render failed {url} rc={rc}")
                out.append({"url": url, "error": "render failed"})
                continue
            info = inspect(path, url)
        except Exception as exc:                       # noqa: BLE001
            print(f"!! {url}: {exc}")
            out.append({"url": url, "error": str(exc)})
            continue
        out.append(info)
        print("=" * 76)
        print(info["title"][:88])
        print(" ", info["url"])
        print("  emails :", info["emails"] or "-")
        print("  forms  :", len(info["forms"]))
        for f in info["forms"]:
            print(f"     action={f['action'][:90]} method={f['method']} id={f['id']!r}")
            print("       fields:", ", ".join(
                f"{x['name']}({x['type']}{'*' if x['required'] else ''})"
                for x in f["fields"]) or "-")
        print("  links  :")
        for l in info["contact_links"][:14]:
            print("     ", l[:110])
        print()

    if a.json:
        with open(a.json, "w", encoding="utf-8", newline="") as fh:
            json.dump(out, fh, ensure_ascii=False, indent=2)
        print("wrote", a.json)


if __name__ == "__main__":
    main()
