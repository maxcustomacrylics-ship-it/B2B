#!/usr/bin/env python3
"""Submit a Contact Form 7 form through CF7's own REST feedback endpoint.

Some CF7 installs hang in a headless browser because the reCAPTCHA v3 token
never arrives, which leaves the renderer unusable. CF7 also exposes the same
handler at /wp-json/contact-form-7/v1/contact-forms/<id>/feedback, so the form
can be posted directly.

The quiz question is regenerated on every page load, so the page is fetched
first and the answer solved from the rendered label.

Usage:
    python scripts/link-opps-cf7-rest.py --payload .work/link-opps/outreach/apacrylic.json \
        --form-id 7 --unit-tag wpcf7-f7-p523-o2 --post-id 523
"""

import argparse
import importlib.util
import io
import json
import os
import re
import time

import requests

_spec = importlib.util.spec_from_file_location(
    "los", os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "link-opps-submit.py"))
S = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(S)

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36")


def parse_form(html, unit_tag):
    """Return (context fields dict, rendered quiz label) for one CF7 form."""
    m = re.search(r"<form[^>]*" + re.escape(unit_tag) + r".*?</form>", html, re.S)
    if not m:
        raise SystemExit("form " + unit_tag + " not found on the page")
    blk = m.group(0)
    fields = {}
    for im in re.finditer(r"<input\b([^>]*)>", blk):
        a = {k.lower(): (v or "") for k, v in
             re.findall(r'([\w-]+)\s*=\s*"([^"]*)"', im.group(1))}
        nm = a.get("name")
        if nm and a.get("type", "text") not in ("submit", "button", "image"):
            fields[nm] = a.get("value", "")
    for tm in re.finditer(r"<textarea\b([^>]*)>(.*?)</textarea>", blk, re.S):
        a = {k.lower(): (v or "") for k, v in
             re.findall(r'([\w-]+)\s*=\s*"([^"]*)"', tm.group(1))}
        if a.get("name"):
            fields[a["name"]] = ""
    qm = re.search(r'class="wpcf7-quiz-label"[^>]*>(.*?)</span>', blk, re.S)
    q = re.sub(r"<[^>]+>", "", qm.group(1)).strip() if qm else ""
    return fields, q


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--payload", required=True)
    ap.add_argument("--form-id", required=True)
    ap.add_argument("--unit-tag", required=True)
    ap.add_argument("--post-id", default="")
    ap.add_argument("--dwell", type=float, default=8.0)
    a = ap.parse_args()

    P = json.load(io.open(a.payload, encoding="utf-8"))
    url = P["url"]
    s = requests.Session()
    s.headers.update({"User-Agent": UA, "Referer": url})

    t0 = time.time()
    html = ""
    for attempt in range(4):
        try:
            html = s.get(url, timeout=120).text
            break
        except Exception as exc:                          # noqa: BLE001
            print("fetch retry", attempt + 1, "->", type(exc).__name__)
            time.sleep(4)
    if not html:
        raise SystemExit("could not fetch the page")
    print("page bytes:", len(html))

    fields, q = parse_form(html, a.unit_tag)
    print("context:", {k: str(v)[:24] for k, v in fields.items()})

    body = dict(fields)
    body["_wpcf7"] = a.form_id
    body["_wpcf7_unit_tag"] = a.unit_tag
    if a.post_id:
        body["_wpcf7_container_post"] = a.post_id

    # The quiz is regenerated per page load - answer the one we just fetched.
    if q:
        ans = S.solve_quiz(q)
        print("quiz:", repr(q), "->", ans)
        if ans is None:
            raise SystemExit("could not solve the rendered quiz: " + q)
        # Keep the rendered _wpcf7_quiz_answer_* hash exactly as the page
        # produced it - it tells the server which answer this page load
        # expects. Only the visible answer input is set.
        qname = None
        for k in body:
            if k.startswith("quiz-") and not k.startswith("_wpcf7_"):
                qname = k
        if qname is None:
            m2 = re.search(r'name="(quiz-[^"]+)"', blk)
            qname = m2.group(1) if m2 else "quiz-4711"
        body[qname] = ans

    for k, v in P["fields"].items():
        body[k] = v

    # CF7's anti-spam "time check" module: the form must have been open for a
    # plausible number of seconds.
    if any(k.endswith("-time-start") for k in body):
        time.sleep(a.dwell)
        elapsed = int(time.time() - t0)
        for k in list(body):
            if k.endswith("-time-start"):
                body[k] = str(int(t0))
            elif k.endswith("-time-check"):
                body[k] = str(elapsed)

    endpoint = (f"https://{url.split('/')[2]}/wp-json/contact-form-7/v1/"
                f"contact-forms/{a.form_id}/feedback")
    r = s.post(endpoint, data=body, timeout=90)
    print("endpoint:", endpoint, "->", r.status_code)
    try:
        j = r.json()
    except Exception:                                       # noqa: BLE001
        print(r.text[:500])
        return
    print("status  :", j.get("status"))
    print("message :", str(j.get("message"))[:300])
    if j.get("invalid_fields"):
        print("invalid :", json.dumps(j.get("invalid_fields"))[:400])
    if j.get("status") == "mail_sent":
        print("SUBMITTED OK (Contact Form 7 confirmed mail_sent)")


if __name__ == "__main__":
    main()
