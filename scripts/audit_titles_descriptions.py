#!/usr/bin/env python3
"""Audit every URL in sitemap.xml: fetch live <title> and <meta description>.

Outputs a Markdown review sheet (title with description directly below it) and a
CSV, both under SEO-Management/. Uses only the Python standard library.
"""
import os
import re
import html
import csv
import sys
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

SITEMAP = "https://www.maxcustomacrylics.com/sitemap.xml"
OUT_MD = "SEO-Management/seo-titles-descriptions-audit.md"
OUT_CSV = "SEO-Management/seo-titles-descriptions-audit.csv"

# Honour the sandbox HTTP(S) proxy from the environment.
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")
opener = urllib.request.build_opener()
if proxy:
    opener.addheaders = [("User-Agent", "Mozilla/5.0 (compatible; SEOAudit/1.0)")]
    opener = urllib.request.build_opener(
        urllib.request.ProxyHandler({"http": proxy, "https": proxy})
    )
else:
    opener.addheaders = [("User-Agent", "Mozilla/5.0 (compatible; SEOAudit/1.0)")]


def fetch(url, timeout=40):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; SEOAudit/1.0)"})
    with opener.open(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", "replace")


def get_urls():
    xml = fetch(SITEMAP)
    urls = re.findall(r"<loc>(.*?)</loc>", xml)
    return [u.strip() for u in urls]


def extract(page_html):
    # <title>
    m = re.search(r"<title[^>]*>(.*?)</title>", page_html, re.I | re.S)
    title = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip()) if m else ""
    # <meta name="description" content="..."> (attribute order independent)
    desc = ""
    for tm in re.finditer(r"<meta\s[^>]*>", page_html, re.I):
        tag = tm.group(0)
        if not re.search(r'name\s*=\s*["\']description["\']', tag, re.I):
            continue
        cm = re.search(r'content\s*=\s*(["\'])(.*?)\1', tag, re.I | re.S)
        if cm:
            desc = html.unescape(re.sub(r"\s+", " ", cm.group(2)).strip())
            break
    return title, desc


def audit_one(url):
    try:
        h = fetch(url)
        title, desc = extract(h)
        return url, title, desc, "ok"
    except Exception as e:
        return url, "", "", f"ERR: {e}"


def main():
    urls = get_urls()
    print(f"Found {len(urls)} URLs in sitemap", flush=True)
    results = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(audit_one, u): u for u in urls}
        for i, f in enumerate(as_completed(futs), 1):
            results.append(f.result())
            if i % 20 == 0:
                print(f"  fetched {i}/{len(urls)}", flush=True)
    # Keep sitemap order
    order = {u: i for i, u in enumerate(urls)}
    results.sort(key=lambda r: order.get(r[0], 9999))

    def path_of(u):
        return "/" + u.split("://", 1)[1].split("/", 1)[1] if "://" in u else u

    rows = []
    for url, title, desc, status in results:
        rows.append({
            "url": url,
            "path": path_of(url),
            "title": title,
            "title_len": len(title),
            "description": desc,
            "desc_len": len(desc),
            "status": status,
        })

    # CSV
    os.makedirs("SEO-Management", exist_ok=True)
    with open(OUT_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=["path", "title", "title_len", "description", "desc_len", "url", "status"])
        w.writeheader()
        for r in rows:
            w.writerow(r)

    # Markdown: title, with description written directly below it
    with open(OUT_MD, "w", encoding="utf-8") as f:
        f.write("# 全站页面标题与描述审查清单\n\n")
        f.write(f"数据来源：线上 sitemap（共 {len(rows)} 个 URL），逐页抓取实际渲染的 `<title>` 与 `<meta description>`。\n\n")
        f.write("判断参考：标题 **50–60 字符**、描述 **120–160 字符** 为佳；`⚠️偏短`=标题<30/描述<70字符，`⚠️偏长`=标题>78/描述>165字符（明显异常才标注，产品页标题普遍 70+ 字符属正常偏好写法），供你对照 GSC 逐页核对。\n\n")
        f.write("---\n\n")
        for i, r in enumerate(rows, 1):
            tflag = " ⚠️偏短" if r["title_len"] < 30 else (" ⚠️偏长" if r["title_len"] > 78 else "")
            dflag = " ⚠️偏短" if r["desc_len"] < 70 else (" ⚠️偏长" if r["desc_len"] > 165 else "")
            f.write(f"### {i}. `{r['path']}`\n\n")
            f.write(f"**标题（{r['title_len']}字符{tflag}）**：{r['title'] or '（空）'}\n\n")
            f.write(f"描述（{r['desc_len']}字符{dflag}）：{r['description'] or '（空）'}\n\n")
            if r["status"] != "ok":
                f.write(f"> 抓取状态：{r['status']}\n\n")
            f.write("\n")

    print(f"Done. Wrote {OUT_MD} and {OUT_CSV}", flush=True)
    # quick stats
    empty_t = sum(1 for r in rows if not r["title"])
    empty_d = sum(1 for r in rows if not r["description"])
    short_t = sum(1 for r in rows if 0 < r["title_len"] < 30)
    short_d = sum(1 for r in rows if 0 < r["desc_len"] < 70)
    err = sum(1 for r in rows if r["status"] != "ok")
    print(f"empty title={empty_t}, empty desc={empty_d}, short title={short_t}, short desc={short_d}, errors={err}", flush=True)


if __name__ == "__main__":
    main()
