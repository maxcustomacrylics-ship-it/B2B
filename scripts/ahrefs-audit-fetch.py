#!/usr/bin/env python3
"""Pull Ahrefs Site Audit data for a project via API v3 and save it locally.

Auth (in priority order):
    1. AHREFS_API_KEY environment variable
    2. .work/ahrefs/api-key.txt  (gitignored, easiest on Windows)
Usage:
    python3 scripts/ahrefs-audit-fetch.py 10249695
    python3 scripts/ahrefs-audit-fetch.py 10249695 --date 2026-12-01T00:00:00
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://api.ahrefs.com/v3/site-audit"
OUT_DIR = ".work/ahrefs"


def api_get(path, params, token):
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(
        {k: v for k, v in params.items() if v not in (None, "")}
    )
    req = urllib.request.Request(
        url, headers={"Authorization": f"Bearer {token}", "Accept": "application/json"}
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:800]
            if e.code == 429:
                wait = 10 * (attempt + 1)
                print(f"  429 rate limited, waiting {wait}s", file=sys.stderr)
                time.sleep(wait)
                continue
            raise SystemExit(f"HTTP {e.code} on {path}\n{body}")
        except urllib.error.URLError as e:
            if attempt == 3:
                raise SystemExit(f"network error on {path}: {e}")
            time.sleep(5)
    raise SystemExit(f"gave up on {path}")


def read_token():
    token = os.environ.get("AHREFS_API_KEY", "").strip()
    if token:
        return token
    keyfile = os.path.join(OUT_DIR, "api-key.txt")
    if os.path.isfile(keyfile):
        with open(keyfile, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    return line
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project_id")
    ap.add_argument("--date", default=None, help="crawl datetime YYYY-MM-DDThh:mm:ss")
    ap.add_argument("--out", default=OUT_DIR)
    args = ap.parse_args()

    token = read_token()
    if not token:
        raise SystemExit(
            "No Ahrefs API key found.\n"
            "Either export AHREFS_API_KEY, or save the token to:\n"
            f"  {os.path.join(OUT_DIR, 'api-key.txt')}\n"
            "(that folder is gitignored - the key will not be committed)"
        )

    os.makedirs(args.out, exist_ok=True)
    pid = args.project_id

    projects = api_get("projects", {"project_id": pid}, token)
    with open(os.path.join(args.out, "projects.json"), "w", encoding="utf-8") as f:
        json.dump(projects, f, indent=2, ensure_ascii=False)
    print(f"projects.json written")

    issues = api_get("issues", {"project_id": pid, "date": args.date}, token)
    with open(os.path.join(args.out, "issues.json"), "w", encoding="utf-8") as f:
        json.dump(issues, f, indent=2, ensure_ascii=False)
    print(f"issues.json written")

    pages = api_get(
        "page-explorer",
        {
            "project_id": pid,
            "date": args.date,
            "output": "json",
            "page": 1,
            "per_page": 100,
        },
        token,
    )
    with open(os.path.join(args.out, "page-explorer-1.json"), "w", encoding="utf-8") as f:
        json.dump(pages, f, indent=2, ensure_ascii=False)
    print(f"page-explorer-1.json written")


if __name__ == "__main__":
    main()
