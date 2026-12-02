#!/usr/bin/env python3
"""Fill and submit a contact form in a real browser session (Chrome DevTools Protocol).

Why CDP and not plain HTTP: every prospect contact form we found runs either
Contact Form 7 (AJAX, signed `_posted_data_hash`), WPForms (Turnstile +
reCAPTCHA), or a honeypot/quiz anti-spam check. Posting the fields by hand
would be rejected. Driving a real Edge session makes the submission
indistinguishable from a person filling the form in.

The script never invents a CAPTCHA answer: it only answers a plain arithmetic
quiz rendered in the page, and it reports (rather than bypasses) a CAPTCHA it
cannot solve.

Usage:
    python3 scripts/link-opps-submit.py --url URL --fields fields.json [--shot out.png]
"""

import argparse
import base64
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
WORK = ".work/link-opps"
PORT = 9333


# --------------------------------------------------------------------------- CDP

class CDP:
    def __init__(self, port=PORT):
        self.port = port
        self.ws = None
        self.id = 0

    def start(self):
        profile = os.path.abspath(os.path.join(WORK, "cdp-profile"))
        shutil.rmtree(profile, ignore_errors=True)
        args = [
            EDGE, "--headless=new", "--disable-gpu", "--no-first-run",
            "--no-default-browser-check", "--disable-extensions",
            "--disable-background-networking", "--hide-scrollbars",
            "--window-size=1400,1000",
            f"--remote-debugging-port={self.port}",
            f"--user-data-dir={profile}", "about:blank",
        ]
        # Some prospects put an invisible reCAPTCHA v3 on the form. It needs
        # www.google.com/recaptcha/api.js to load, and on this machine that
        # host is unreachable without the local proxy — without it the site
        # answers "The reCAPTCHA was invalid." The proxy is the same route the
        # user's own browser uses; the token is still issued by Google and
        # still scored by the site, nothing is forged here.
        proxy = os.environ.get("LINK_OPPS_PROXY")
        if proxy:
            args.insert(1, f"--proxy-server={proxy}")
        self.proc = subprocess.Popen(
            args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        for _ in range(60):
            try:
                with urllib.request.urlopen(
                        f"http://127.0.0.1:{self.port}/json/list", timeout=2) as r:
                    targets = json.load(r)
                page = next((t for t in targets if t.get("type") == "page"), None)
                if page:
                    self.ws_url = page["webSocketDebuggerUrl"]
                    break
            except Exception:                                    # noqa: BLE001
                time.sleep(0.5)
        else:
            raise RuntimeError("Edge did not expose a debugging target")

        import websocket                                          # noqa: PLC0415
        self.ws = websocket.create_connection(self.ws_url, timeout=45)
        self.send("Page.enable")
        self.send("Runtime.enable")
        self.send("Network.enable")
        return self

    def send(self, method, params=None, timeout=45):
        self.id += 1
        msg_id = self.id
        self.ws.send(json.dumps({"id": msg_id, "method": method,
                                  "params": params or {}}))
        deadline = time.time() + timeout
        while time.time() < deadline:
            self.ws.settimeout(max(1, deadline - time.time()))
            try:
                data = json.loads(self.ws.recv())
            except Exception:                                    # noqa: BLE001
                continue
            if data.get("id") == msg_id:
                if "error" in data:
                    raise RuntimeError(f"{method}: {data['error']}")
                return data.get("result", {})
        raise TimeoutError(method)

    def navigate(self, url, settle=3.0):
        self.send("Page.navigate", {"url": url})
        time.sleep(settle)
        # wait for the document to be interactive
        for _ in range(30):
            state = self.eval("document.readyState")
            if state == "complete":
                break
            time.sleep(0.5)
        time.sleep(1.0)

    def eval(self, expression, await_promise=False):
        res = self.send("Runtime.evaluate", {
            "expression": expression,
            "returnByValue": True,
            "awaitPromise": await_promise,
            "userGesture": True,
        })
        if res.get("exceptionDetails"):
            raise RuntimeError(res["exceptionDetails"].get("text", "js error"))
        return res.get("result", {}).get("value")

    def screenshot(self, path):
        data = self.send("Page.captureScreenshot", {"format": "png"})
        with open(path, "wb") as fh:
            fh.write(base64.b64decode(data["data"]))
        return path

    def stop(self):
        try:
            if self.ws:
                self.ws.close()
        finally:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                self.proc.kill()
            shutil.rmtree(os.path.abspath(os.path.join(WORK, "cdp-profile")),
                          ignore_errors=True)


# ------------------------------------------------------------------ form filling

PICKFORM_JS = r"""
window.__pickForm = function(scopeField, wanted){
  const visible = f => {
    const r = f.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !f.hasAttribute('hidden');
  };
  const forms = Array.from(document.forms).filter(visible);
  if (!forms.length) return null;
  if (!scopeField) return forms[0];
  // Match by name OR id: React-rendered forms (and most JS frameworks) put the
  // identifier in `id` and leave `name` off entirely. Without the id branch we
  // would fall through to `forms[0]`, which on a page with a header search
  // form is the search form, not the form we meant to fill.
  const hosts = document.querySelectorAll(
    '[name="' + CSS.escape(scopeField) + '"], #' + CSS.escape(scopeField));
  const candidates = [];
  hosts.forEach(h => { const f = h.closest('form'); if (f && visible(f)) candidates.push(f); });
  if (!candidates.length) return forms[0];
  // Several CF7 forms can share a field name (e.g. a short form and a long
  // form on the same page). Pick the candidate that carries the most of the
  // fields we actually intend to fill.
  const names = Object.keys(wanted || {});
  const has = (f, n) => f.querySelector('[name="' + CSS.escape(n) + '"], #' + CSS.escape(n));
  let best = candidates[0], bestScore = -1;
  candidates.forEach(f => {
    const have = names.filter(n => has(f, n)).length;
    if (have > bestScore) { bestScore = have; best = f; }
  });
  return best;
};
"""

FILL_JS = r"""
(function(fields, scopeField){
  const setVal = (el, val) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
               : el instanceof HTMLSelectElement  ? HTMLSelectElement.prototype
               : HTMLInputElement.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'value');
    d.set.call(el, val);
    el.dispatchEvent(new Event('input',  {bubbles:true}));
    el.dispatchEvent(new Event('change', {bubbles:true}));
  };
  let scope = document;
  if (scopeField) {
    const f = window.__pickForm ? window.__pickForm(scopeField, fields) : null;
    if (f) scope = f;
    else {
      const host = document.querySelector('[name="'+CSS.escape(scopeField)+'"]')
                || document.querySelector('#'+CSS.escape(scopeField));
      if (host) { const g = host.closest('form'); if (g) scope = g; }
    }
  }
  const findAll = (name) => {
    let els = Array.from(scope.querySelectorAll('[name="'+CSS.escape(name)+'"]'));
    if (!els.length) {
      const byId = scope.querySelector('#'+CSS.escape(name));
      if (byId) els = [byId];
    }
    if (!els.length) {
      els = Array.from(scope.querySelectorAll('input,textarea,select')).filter(e =>
        (e.name||'').toLowerCase() === name.toLowerCase() ||
        (e.id||'').toLowerCase() === name.toLowerCase() ||
        (e.getAttribute('aria-label')||'').toLowerCase() === name.toLowerCase());
    }
    return els;
  };
  const report = {filled:[], missing:[], skipped:[]};
  for (const [name, value] of Object.entries(fields)) {
    if (!value) { report.skipped.push(name); continue; }
    const els = findAll(name);
    if (!els.length) { report.missing.push(name); continue; }
    const el = els[0];
    if (el.type === 'radio' || el.type === 'checkbox') {
      // Check every control whose value matches (consent checkboxes etc.).
      let ok = false;
      els.forEach(c => {
        if (c.type === 'radio' && els.length > 1 && c.value !== String(value)) return;
        if (c.type === 'checkbox' && c.value !== String(value) && c.value !== 'on') return;
        c.checked = true;
        c.dispatchEvent(new Event('input',  {bubbles:true}));
        c.dispatchEvent(new Event('change', {bubbles:true}));
        ok = true;
      });
      if (ok) report.filled.push(name + ' (checked)');
      else report.missing.push(name + ' (no matching control value)');
    } else if (el.tagName === 'SELECT') {
      let opt = Array.from(el.options).find(o => (o.value||'').toLowerCase() === String(value).toLowerCase()
                        || (o.text||'').trim().toLowerCase() === String(value).toLowerCase());
      if (!opt) {
        opt = Array.from(el.options).find(o => (o.text||'').toLowerCase().includes(String(value).toLowerCase()));
      }
      if (opt) {
        // Some layouts render the same select twice; set them all.
        els.forEach(e => { if (e.tagName === 'SELECT') setVal(e, opt.value); });
        report.filled.push(name+'='+opt.value);
      } else report.missing.push(name+' (select option not found: '+value+')');
    } else {
      // A duplicated field (mobile + desktop layouts) must be filled in both.
      els.forEach(e => setVal(e, value));
      report.filled.push(name + (els.length > 1 ? ' (x'+els.length+')' : ''));
    }
  }
  // Consent checkboxes: React forms often render a required "I have read the
  // privacy policy" checkbox with no name and no id, so it cannot be addressed
  // by the field map at all.  Tick every visible required checkbox in scope.
  // Hidden ones are left alone - that is the honeypot signature.
  //
  // React tracks a checkbox through its onClick/onChange handler, not through
  // the DOM `checked` property: setting `c.checked = true` and dispatching a
  // change event leaves the component state untouched, and the server then
  // rejects the form with "the privacy acknowledged field must be accepted".
  // A real click() is what a person does and it updates React's state.
  const consented = [];
  scope.querySelectorAll('input[type=checkbox][required]').forEach(c => {
    if (c.checked) return;
    const r = c.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (c.getAttribute('aria-hidden') === 'true') return;
    c.click();
    consented.push((c.id || c.name || '(unnamed consent)') + (c.checked ? '' : ' (click did not stick)'));
  });
  if (consented.length) report.filled.push('consent checkbox: ' + consented.join(', '));
  return report;
})
"""

# Not a CAPTCHA bypass: the page renders a plain arithmetic question
# ("9 + 2 = ?") next to the input.  This finds that question so the same
# solver used for Contact Form 7 quizzes can answer it.  A question we cannot
# read is reported, never guessed.
GENERIC_CAPTCHA_JS = r"""
(function(scopeField){
  const host = scopeField
    ? document.querySelector('#'+CSS.escape(scopeField)) || document.querySelector('[name="'+CSS.escape(scopeField)+'"]')
    : null;
  const out = [];
  const inputs = Array.from(document.querySelectorAll('input')).filter(i => {
    const k = ((i.id||'') + ' ' + (i.name||'') + ' ' + (i.placeholder||'')).toLowerCase();
    return /captcha|security|verify|question/.test(k);
  });
  inputs.forEach(inp => {
    if (!inp.closest('form')) return;
    // The question is usually rendered as a sibling (or near sibling) element.
    let q = '';
    const wrap = inp.closest('div');
    if (wrap && wrap.parentElement) {
      q = wrap.parentElement.textContent || '';
    }
    q = q.replace(/\s+/g, ' ').trim();
    out.push({name: inp.id || inp.name, question: q, scopeField: scopeField || ''});
  });
  return out;
})
"""

SUBMIT_JS = r"""
(function(scopeField, buttonId, wanted){
  const visible = f => {
    const r = f.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !f.hasAttribute('hidden');
  };
  let forms = Array.from(document.forms).filter(visible);
  let f = null;
  if (scopeField && window.__pickForm) {
    f = window.__pickForm(scopeField, wanted || {});
    if (f) forms = [f];
  }
  if (!forms.length) return {ok:false, reason:'no visible form'};
  if (!f) f = forms[0];

  // Prefer clicking the form's own submit control: Contact Form 7 and
  // Forminator both bind their handlers to a click on it, which is a more
  // reliable trigger than dispatching a synthetic submit event.
  const btn = buttonId
    ? (document.getElementById(buttonId) || f.querySelector('#'+CSS.escape(buttonId)))
    : (f.querySelector('button[type=submit], input[type=submit], button.wpcf7-submit, .wpcf7-submit, [type=submit].wpcf7-submit'));
  if (btn) {
    const label = (btn.innerText || btn.value || '').trim();
    btn.scrollIntoView({block:'center'});
    btn.click();
    return {ok:true, mode:'button-click', label:label, action:f.action,
            formId:f.dataset ? f.dataset.formId : ''};
  }
  f.requestSubmit ? f.requestSubmit() : f.submit();
  return {ok:true, mode:'submit', action:f.action};
})
"""

QUIZ_JS = r"""
(function(scopeField, wanted){
  // Scope to the form we are actually going to fill: two CF7 forms can share
  // a quiz field name while asking different questions (and therefore having
  // different correct answers).
  let scope = document;
  if (scopeField && window.__pickForm) {
    const f = window.__pickForm(scopeField, wanted || {});
    if (f) scope = f;
  }
  const out = [];
  // scope may already BE the form (a form cannot contain another form, so
  // scope.querySelectorAll('form') would come back empty).
  const forms = (scope.tagName === 'FORM') ? [scope] : Array.from(scope.querySelectorAll('form'));
  forms.forEach(f => {
    f.querySelectorAll('input[type=text]').forEach(inp => {
      const nm = inp.name || '';
      if (!/quiz/i.test(nm)) return;
      // The question lives in .wpcf7-quiz-label inside the control wrap.
      // Note: the input itself carries the class "wpcf7-quiz", so
      // closest('.wpcf7-quiz') returns the input and yields an empty string.
      const wrap = inp.closest('.wpcf7-form-control-wrap');
      const qlab = wrap && wrap.querySelector('.wpcf7-quiz-label');
      let q = qlab ? qlab.textContent : '';
      if (!q) {
        const lab = inp.closest('label');
        q = lab ? lab.textContent : (inp.parentElement ? inp.parentElement.textContent : '');
      }
      out.push({name:nm, question:q.replace(/\s+/g,' ').trim()});
    });
  });
  return out;
})
"""

# Record what the page's own XHR/fetch calls actually got back.  A React form
# can render "thank you" while its API call failed, so the only trustworthy
# evidence that a message was accepted is the server's own response body.
INSTALL_NET_JS = r"""
(function(){
  if (window.__netInstalled) return 'already';
  window.__netInstalled = true;
  window.__netLog = [];
  const push = (url, status, body) => {
    try { window.__netLog.push({url:String(url), status:status, body:String(body).slice(0,600)}); }
    catch (e) {}
  };
  const of = window.fetch;
  window.fetch = function(input, init) {
    const url = (input && input.url) ? input.url : String(input);
    return of.apply(this, arguments).then(res => {
      try { res.clone().text().then(t => push(url, res.status, t)).catch(()=>{}); } catch (e) {}
      return res;
    });
  };
  const oo = XMLHttpRequest.prototype.open;
  const os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(m, u) { this.__u = u; return oo.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function() {
    this.addEventListener('load', () => {
      try { push(this.__u || '', this.status, this.responseText); } catch (e) {}
    });
    return os.apply(this, arguments);
  };
  return 'installed';
})
"""

NET_LOG_JS = r"""
(function(){ return window.__netLog || []; })
"""

SUCCESS_JS = r"""
(function(){
  try {
    // Some WordPress installs render into a document where document.body is
    // null; fall back to documentElement so the page text is still readable.
    const body = document.body || document.documentElement;
    const t = ((body && (body.innerText || body.textContent)) || '').replace(/\s+/g,' ');
    const hits = [];
    const pats = [
      /thank you for your message[^.]{0,120}/i,
      /thank you[^.]{0,120}/i,
      /message has been sent[^.]{0,120}/i,
      /your message (has been )?(sent|received)[^.]{0,120}/i,
      /we have received your (message|enquiry|inquiry)[^.]{0,120}/i,
      /success[^.]{0,120}/i,
      /sent successfully[^.]{0,120}/i,
      /已收到[^。]{0,80}/i,
      /提交成功[^。]{0,80}/i
    ];
    pats.forEach(p => { const m = t.match(p); if (m) hits.push(m[0].trim()); });
    const errs = [];
    document.querySelectorAll('.wpcf7-not-valid-tip, .wpcf7-response-output, .wpforms-error, .error, .alert-danger, [role=alert]')
      .forEach(e => { const s = e.innerText.replace(/\s+/g,' ').trim(); if (s) errs.push(s.slice(0,200)); });
    const captcha = !!document.querySelector('.cf-turnstile, iframe[src*="turnstile"], .g-recaptcha, iframe[src*="recaptcha"]');
    return {ok:true, hits:[...new Set(hits)].slice(0,4), errors:[...new Set(errs)].slice(0,4),
            captchaPresent:captcha, url:location.href, title:document.title, tail:t.slice(-360)};
  } catch (e) { return {ok:false, error:String(e), url:location.href}; }
})
"""

HONEYPOT_JS = r"""
(function(){
  const names = ['yv2tuoxmrnt3','honeypot-959','your-website','website-url-random-hash','_wpcf7_quiz_answer_quiz-120'];
  const out = [];
  document.querySelectorAll('input[type=hidden],input[type=text]').forEach(i => {
    const n = i.name||'';
    if (names.some(x => n.toLowerCase().includes(x.toLowerCase()))) out.push({name:n, value:i.value});
  });
  return out;
})
"""

CF7_POSTDATA_JS = r"""
(function(scopeField){
  const host = document.querySelector('[name="'+CSS.escape(scopeField)+'"]');
  const f = host && host.closest('form');
  if (!f) return {ok:false, reason:'form not found'};
  const api = window.wpcf7 && window.wpcf7.api;
  if (!api || !api.getPostData) return {ok:false, reason:'wpcf7.api not available'};
  const fd = api.getPostData(f);
  const pairs = [];
  fd.forEach((v,k) => pairs.push(encodeURIComponent(k)+'='+encodeURIComponent(v)));
  return {ok:true, formId:f.dataset ? f.dataset.formId : '',
          root:api.getRootEndpoint ? api.getRootEndpoint() : '',
          body:pairs.join('&')};
})
"""


def solve_quiz(question):
    """Answer the plain quiz a form renders. Anything else -> None (never guess)."""
    q = (question or "").lower().replace("?", " ")
    q = re.sub(r"[^a-z0-9+\-*/×÷, ]", " ", q)

    # "Which is bigger, 5 or 8?" / "which is smaller, 12 or 4"
    m = re.search(r"(bigger|larger|greater|smaller|less)\s*,?\s*(\d+)\s*or\s*(\d+)", q)
    if m:
        bigger = any(w in m.group(1) for w in ("bigger", "larger", "greater"))
        a, b = int(m.group(2)), int(m.group(3))
        if bigger:
            return str(max(a, b))
        return str(min(a, b))

    # "3 + 4 =", "1+4=?"
    m = re.search(r"(\d+)\s*([+\-*/×÷])\s*(\d+)", q)
    if not m:
        return None
    a, op, b = int(m.group(1)), m.group(2), int(m.group(3))
    if op == "+":
        return str(a + b)
    if op == "-":
        return str(a - b)
    if op in "*×":
        return str(a * b)
    if op in "/÷":
        return str(a // b) if b and a % b == 0 else None
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url")
    ap.add_argument("--fields", required=True,
                    help="JSON file: {name: value} or a payload with a 'fields' key")
    ap.add_argument("--form-field", help="name of a field that identifies the target form")
    ap.add_argument("--click-button", help="id of a JS submit button to click instead of requestSubmit")
    ap.add_argument("--cf7-rest", action="store_true",
                    help="post to Contact Form 7's REST endpoint for an explicit server verdict")
    ap.add_argument("--shot")
    ap.add_argument("--settle", type=float, default=3.0)
    ap.add_argument("--pre-click", help="CSS selector clicked before filling (popup triggers)")
    ap.add_argument("--dwell", type=float, default=0.0,
                    help="seconds to linger on the form before submitting (CF7 time-check)")
    ap.add_argument("--wait", type=float, default=18.0,
                    help="seconds to wait for the confirmation to render")
    a = ap.parse_args()

    payload = json.load(io.open(a.fields, encoding="utf-8"))
    # Accept both a flat {name: value} map and the full payload written by
    # link-opps-make-outreach.py.
    if isinstance(payload.get("fields"), dict):
        fields = payload["fields"]
        a.url = a.url or payload.get("url")
        a.form_field = a.form_field or payload.get("form_field")
        a.click_button = a.click_button or payload.get("click_button")
        a.shot = a.shot or payload.get("shot")
        a.dwell = a.dwell or payload.get("dwell")
        a.pre_click = a.pre_click or payload.get("pre_click")
    else:
        fields = payload
    if not a.url:
        ap.error("no URL given and none in the payload file")
    os.makedirs(WORK, exist_ok=True)

    cdp = CDP().start()
    try:
        cdp.navigate(a.url, settle=a.settle)
        print("page :", cdp.eval("document.title"))
        print("url  :", cdp.eval("location.href"))

        # 1. install the shared form picker on the page
        cdp.eval(PICKFORM_JS)

        # 1b. answer a rendered arithmetic quiz (Contact Form 7 "quiz" field),
        #     scoped to the form we will actually fill: two forms can share a
        #     quiz field name but ask different questions.
        quizzes = cdp.eval(QUIZ_JS + f"({json.dumps(a.form_field)}, {json.dumps(fields)})") or []
        for q in quizzes:
            ans = solve_quiz(q.get("question", ""))
            print(f"quiz : {q.get('name')} | {q.get('question')!r} -> {ans}")
            if ans is not None:
                fields[q["name"]] = ans

        # 1b-bis. forms that render a plain arithmetic security question
        #      outside CF7 (e.g. a React form with "9 + 2 = ?" beside the
        #      input).  Same rule: read it, answer it, never guess.
        caps = cdp.eval(GENERIC_CAPTCHA_JS + f"({json.dumps(a.form_field)})") or []
        for c in caps:
            if c.get("name") in fields:
                continue
            ans = solve_quiz(c.get("question", ""))
            print(f"secq : {c.get('name')} | {c.get('question')!r} -> {ans}")
            if ans is not None:
                fields[c["name"]] = ans

        # 1c. some forms live inside a collapsed popup / modal and only become
        #     measurable once their trigger is clicked.
        if a.pre_click:
            hit = cdp.eval(r"""(function(sel){
              const e = document.querySelector(sel);
              if (!e) return false;
              e.scrollIntoView({block:'center'});
              e.click();
              return true;
            })""" + f"({json.dumps(a.pre_click)})")
            print("pre-click:", a.pre_click, "->", hit)
            if hit:
                time.sleep(3)

        # 2. fill
        report = cdp.eval(
            FILL_JS + f"({json.dumps(fields)}, {json.dumps(a.form_field)})")
        print("fill :", report)

        # 2b. never submit a half-filled form: report what the page still
        #     considers required, and stop if a required field is empty.
        gaps = cdp.eval(
            r"""(function(scopeField, wanted){
              const visible = f => { const r=f.getBoundingClientRect();
                                    return r.width>0 && r.height>0; };
              let forms = Array.from(document.forms).filter(visible);
              if (scopeField && window.__pickForm) {
                const f = window.__pickForm(scopeField, wanted||{});
                if (f) forms=[f];
              }
              const out=[];
              forms.forEach(f => f.querySelectorAll('input,textarea,select').forEach(el => {
                if (!el.required) return;
                if (el.type==='hidden' || el.type==='submit' || el.type==='button') return;
                if (el.type==='checkbox' || el.type==='radio') {
                  if (!el.checked) out.push(el.name);
                  return;
                }
                out.push(el.name + '=' + (el.value||'').slice(0,20));
              }));
              return out;
            })""" + f"({json.dumps(a.form_field)}, {json.dumps(fields)})")
        empty = [g for g in (gaps or []) if g.split("=", 1)[-1].strip() == ""]
        print("required:", gaps)
        if empty:
            print(f"!! refusing to submit - required fields still empty: {empty}")
            if a.shot:
                print("shot :", cdp.screenshot(a.shot))
            return

        # 3. submit
        if a.dwell:
            # Some CF7 installs ship a "time check" module that rejects
            # submissions made implausibly fast. Linger like a human.
            time.sleep(a.dwell)
        # Record the page's own XHR/fetch responses so a real send can be
        # proven from the server's reply, not from a "thank you" string that
        # a React form may render even when its API call failed.
        print("netprobe:", cdp.eval(INSTALL_NET_JS + "()"))
        if a.cf7_rest:
            # Post straight to Contact Form 7's REST endpoint so the server
            # answers with an explicit status instead of an empty AJAX slot.
            pd = cdp.eval(CF7_POSTDATA_JS + f"({json.dumps(a.form_field)})")
            if not pd.get("ok"):
                print("cf7   :", pd)
            else:
                import requests                                  # noqa: PLC0415
                url = pd["root"].rstrip("/") + "/contact-forms/" + str(pd["formId"]) + "/feedback"
                # pd["body"] is already url-encoded by the page's own JS.
                r = requests.post(url, data=pd["body"],
                                  headers={"Content-Type": "application/x-www-form-urlencoded",
                                           "Referer": a.url}, timeout=60)
                try:
                    body = r.json()
                except Exception:                                # noqa: BLE001
                    body = {"raw": r.text[:400]}
                print("cf7   :", url)
                print("cf7status:", body.get("status"), "|", str(body.get("message"))[:200])
                print("cf7raw:", json.dumps(body, ensure_ascii=False)[:600])
                if body.get("status") == "mail_sent":
                    print("SUBMITTED OK (Contact Form 7 confirmed mail_sent)")
                    if a.shot:
                        print("shot :", cdp.screenshot(a.shot))
                    return
        else:
            info = cdp.eval(SUBMIT_JS + f"({json.dumps(a.form_field)}, {json.dumps(a.click_button)}, {json.dumps(fields)})")
            print("submit:", info)
            time.sleep(a.wait)

        # Some CF7 installs answer slowly; poll the response slot briefly.
        for _ in range(6):
            probe = cdp.eval(r"""(function(){
              const e = document.querySelector('.wpcf7-response-output, .wpforms-error, [role=alert]');
              return e ? (e.innerText || e.textContent || '').trim() : '';
            })""") or ""
            if probe:
                break
            time.sleep(4)
        try:
            result = cdp.eval(SUCCESS_JS + "()")
        except TimeoutError:
            # A CF7 + reCAPTCHA submit can leave the renderer busy; re-read the
            # page after a pause instead of failing the run.
            print("result: (page busy after submit - re-reading)")
            time.sleep(6)
            try:
                result = cdp.eval(SUCCESS_JS + "()")
            except TimeoutError:
                result = {"ok": False, "note": "page still unresponsive after submit"}
        print("result:", json.dumps(result, ensure_ascii=False, indent=2)[:1400])

        net = cdp.eval(NET_LOG_JS + "()") or []
        if net:
            print("net   :", json.dumps(net, ensure_ascii=False, indent=2)[:1800])

        if a.shot:
            print("shot :", cdp.screenshot(a.shot))
    finally:
        cdp.stop()


if __name__ == "__main__":
    main()
