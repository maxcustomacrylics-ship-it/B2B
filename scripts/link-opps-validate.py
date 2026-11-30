#!/usr/bin/env python3
"""Render candidate pages with headless Edge and extract link evidence.

The linking-opportunities skill needs observed evidence (title, the passage a
link could sit in, the anchors a publisher already uses) - a search snippet is
not evidence. Headless Edge renders the page so the DOM is what a crawler
would see.

Usage:
    python3 scripts/link-opps-validate.py <url> [--out NAME] [--shot]
    python3 scripts/link-opps-validate.py --batch urls.txt [--shot]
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

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
WORK = ".work/link-opps"

ANCHOR = re.compile(r"<a\b([^>]*)>(.*?)</a>", re.S | re.I)
HREF = re.compile(r'href=["\']([^"\']+)["\']', re.I)
TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
HEADING = re.compile(r"<h([1-4])\b[^>]*>(.*?)</h\1>", re.S | re.I)
TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")

# Hosts that are never a prospective link source.
SKIP_HOSTS = {
    "facebook.com", "twitter.com", "x.com", "linkedin.com", "instagram.com",
    "youtube.com", "pinterest.com", "reddit.com", "tiktok.com", "wa.me",
    "whatsapp.com", "google.com", "youtube-nocookie.com", "gravatar.com",
    "wordpress.org", "wp.com", "schema.org", "w3.org", "gstatic.com",
    "googleapis.com", "fonts.googleapis.com", "fonts.gstatic.com",
    "cloudflareinsights.com", "cdn.shopify.com", "shopify.com", "paypal.com",
    "stripe.com", "doubleclick.net", "googletagmanager.com", "gmpg.org",
}

# Words that mark a slot where a supplier/resource link would be editorially
# plausible.
SLOT_WORDS = re.compile(
    r"(manufactur|supplier|vendor|resource|checklist|directory|roundup|"
    r"where to (?:buy|source|find)|sourcing|recommend|top \d+|best \d+|"
    r"list of|fabricator|who makes)", re.I)


def clean(text):
    return WS.sub(" ", unescape(TAG.sub(" ", text))).strip()


def host_of(url):
    m = re.match(r"^(?:https?:)?//([^/?#]+)", url)
    return m.group(1).lower().removeprefix("www.") if m else ""


def _profile_for(name):
    """A throwaway profile dir; Edge locks a profile while it is running."""
    p = os.path.abspath(os.path.join(WORK, f"profile-{name}"))
    shutil.rmtree(p, ignore_errors=True)
    return p


def _edge_cmd(profile, url, extra):
    return [
        EDGE, "--headless=new", "--disable-gpu",
        "--no-first-run", "--no-default-browser-check",
        "--disable-background-networking", "--disable-extensions",
        "--disable-sync", "--hide-scrollbars",
        "--virtual-time-budget=10000", "--timeout=25000",
        f"--user-data-dir={profile}", *extra, url,
    ]


def _run(cmd, out_path, timeout=120):
    err_path = out_path + ".edge.log"
    with open(out_path, "wb") as fh:
        proc = subprocess.Popen(cmd, stdout=fh, stderr=open(err_path, "wb"))
        try:
            proc.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=20)
    return proc.returncode


def render(url, name):
    os.makedirs(WORK, exist_ok=True)
    out = os.path.join(WORK, f"{name}.html")
    profile = _profile_for(name)
    try:
        rc = _run(_edge_cmd(profile, url, ["--dump-dom"]), out)
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    return out, rc


def screenshot(url, name):
    os.makedirs(WORK, exist_ok=True)
    out = os.path.join(WORK, f"{name}.png")
    tmp = out + ".tmp"
    profile = _profile_for(name + "-shot")
    try:
        _run(_edge_cmd(profile, url, ["--window-size=1280,2200",
                                      f"--screenshot={tmp}"]), tmp + ".bin")
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    if os.path.exists(tmp):
        os.replace(tmp, out)
    return out if os.path.exists(out) else None


def analyse(path, url):
    html = io.open(path, encoding="utf-8", errors="replace").read()
    tm = TITLE.search(html)
    title = clean(tm.group(1)) if tm else ""

    flat = WS.sub(" ", unescape(TAG.sub(" ", re.sub(
        r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I))))

    headings = [{"level": int(lvl), "text": clean(txt)}
                for lvl, txt in HEADING.findall(html)]

    self_host = host_of(url)
    outbound = []
    for attrs, inner in ANCHOR.findall(html):
        m = HREF.search(attrs)
        if not m:
            continue
        href = m.group(1).strip()
        if href.startswith(("#", "javascript:", "mailto:", "tel:")):
            continue
        anchor = clean(inner)
        h = host_of(href)
        if not h or h == self_host or h in SKIP_HOSTS:
            continue
        pos = flat.find(anchor[:60]) if anchor else -1
        ctx = flat[max(0, pos - 260): pos + len(anchor) + 260] if pos != -1 else ""
        outbound.append({"anchor": anchor, "href": href, "host": h,
                         "context": ctx})

    # Passages that name a slot where a supplier link could sit.
    slots = []
    for m in SLOT_WORDS.finditer(flat):
        seg = flat[max(0, m.start() - 240): m.end() + 320]
        slots.append(seg)

    return {
        "url": url,
        "title": title,
        "bytes": len(html),
        "mentions_us": "maxcustomacrylics" in html.lower(),
        "headings": headings,
        "outbound": outbound,
        "slots": slots[:12],
    }


def slug_for(url):
    host = host_of(url) or "page"
    tail = re.sub(r"[^a-z0-9]+", "-", url.rstrip("/").split("/")[-1].lower())
    return f"{host}-{tail}".strip("-")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url", nargs="?")
    ap.add_argument("--batch", help="file with one URL per line")
    ap.add_argument("--out")
    ap.add_argument("--shot", action="store_true")
    ap.add_argument("--json", help="write the evidence JSON here")
    a = ap.parse_args()

    urls = ([u.strip() for u in io.open(a.batch, encoding="utf-8")
             if u.strip() and not u.startswith("#")] if a.batch
            else ([a.url] if a.url else []))
    if not urls:
        ap.error("give a URL or --batch")

    results = []
    for url in urls:
        name = a.out if (a.out and len(urls) == 1) else slug_for(url)
        try:
            path, rc = render(url, name)
            if rc != 0 or os.path.getsize(path) < 2000:
                print(f"!! render failed for {url} (rc={rc})", file=sys.stderr)
                results.append({"url": url, "error": "render failed"})
                continue
            info = analyse(path, url)
        except Exception as exc:                       # noqa: BLE001
            print(f"!! {url}: {exc}", file=sys.stderr)
            results.append({"url": url, "error": str(exc)})
            continue

        if a.shot:
            info["screenshot"] = screenshot(url, name)

        results.append(info)
        print(f"### {info['title']}")
        print(f"URL      : {info['url']}")
        print(f"bytes    : {info['bytes']}  mentions-us: {info['mentions_us']}"
              f"  outbound-company-links: {len(info['outbound'])}")
        heads = [h for h in info["headings"] if h["level"] <= 3][:12]
        if heads:
            print("headings: " + " | ".join(h["text"][:44] for h in heads))
        for l in info["outbound"][:20]:
            print(f"  [{l['host']}] {l['anchor']!r} -> {l['href']}")
            if l["context"]:
                print(f"      ...{l['context'][:340]}...")
        for s in info["slots"][:4]:
            print(f"  SLOT ...{s[:340]}...")
        print()

    if a.json:
        with open(a.json, "w", encoding="utf-8", newline="") as fh:
            json.dump(results, fh, ensure_ascii=False, indent=2)
        print("wrote", a.json)


if __name__ == "__main__":
    main()
