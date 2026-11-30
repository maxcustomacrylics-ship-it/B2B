#!/usr/bin/env python3
"""
从已抓取的 sitemap 缓存做结构分类（不重新抓取）。

上游 crawl_competitor.py 的分类规则过粗：多语言站（/de/ /fr/ /ja/ …）会把
数千条 URL 堆进 "other"。本脚本：
  1. 识别语言前缀并单独标记（这些站的 hreflang 结构本身是重要发现）
  2. 只对英文 URL 做分类统计
  3. 从英文 URL 的 slug 提取候选关键词短语

用法：
    python3 scripts/analyze_crawl.py .work/crawl/*.json
"""

import glob
import io
import json
import re
import sys
import urllib.parse
from collections import Counter, OrderedDict

sys.stdout.reconfigure(encoding="utf-8")

# 常见的 hreflang 语言前缀。出现在第一段且能匹配整段路径的才判为语言。
LANG_PREFIXES = {
    "de", "fr", "es", "it", "pt", "nl", "ru", "ja", "ko", "ar", "zh", "zh-cn",
    "tr", "pl", "sv", "da", "no", "fi", "cs", "el", "he", "hi", "id", "th", "vi",
    "et", "ro", "hu", "uk", "fa", "ms", "tl", "ur", "bn", "ta", "te", "mr", "gu",
    "pa", "ml", "kn", "ne", "si", "my", "km", "lo", "ka", "hy", "az", "kk", "uz",
    "bg", "hr", "sr", "sl", "sk", "lt", "lv", "et", "is", "ga", "cy", "sq", "mk",
}

CATEGORY_RULES = OrderedDict([
    ("application", [r"/(applications?|industries|industry|solutions?|usages?|use-cases?)/",
                     r"/(applications?|industries|industry|solutions?|usages?)\."]),
    ("service", [r"/(services?|capabilities|capability|manufactur\w*|process\w*|"
                 r"technolog\w*|craft\w*|customization|customisation|oem|odm)/",
                 r"/(services?|capabilities|capability|manufactur\w*|process\w*|"
                 r"technolog\w*|craft\w*|customization|customisation|oem|odm)\."]),
    ("category", [r"/(product-category|product-category/|categories|category|"
                  r"collections?|product-cat|shop-by|product-list|catalogue|catalog)/",
                  r"/(product-category|categories|category|collections?|product-cat|"
                  r"shop-by|catalogue|catalog)/"]),
    ("product", [r"/(product-detail|products?|pdp|item|items|produts|showroom|"
                 r"product-page|goods)/",
                 r"/(product-detail|products?|pdp|item|items|produts|showroom)\."]),
    ("case", [r"/(case-stud\w+|cases?|projects?|portfolio|works?|customer-stories)/",
              r"/(case-stud\w+|cases?|projects?|portfolio)\."]),
    ("blog", [r"/(blog|news|articles?|resources?|guides?|guide|insights?|"
              r"posts?|updates?|kb|knowledge)/",
              r"/(blog|news|articles?|resources?|guides?|guide|insights?|posts?)\."]),
])

GENERIC_TOP = {"about", "about-us", "contact", "contact-us", "inquiry", "inquiry-1",
               "faq", "order", "search", "sitemap", "index", "index.php", "home",
               "privacy", "terms", "sitemap_addl.xml", "sitemap.xml", "de", "fr",
               "es", "it", "pt", "nl", "ru", "ja", "ko", "ar", "zh", "zh-cn", "tr",
               "pl", "sv", "da", "no", "fi", "cs", "el", "he", "hi", "id", "th",
               "vi", "et", "ro", "hu", "uk", "fa", "ms", "tl", "ur", "bn", "ta",
               "te", "mr", "gu", "pa", "ml", "kn", "ne", "si", "my", "km", "lo",
               "ka", "hy", "az", "kk", "uz", "bg", "hr", "sr", "sl", "sk", "lt",
               "lv", "is", "ga", "cy", "sq", "mk"}


def strip_lang(path):
    """若第一段是语言前缀则剥离，返回 (剩余路径, 语言 or None)。"""
    segs = [s for s in path.split("/") if s]
    if segs and segs[0].lower() in LANG_PREFIXES:
        return "/" + "/".join(segs[1:]), segs[0].lower()
    return path, None


def classify(path):
    pl = path.lower()
    for name, pats in CATEGORY_RULES.items():
        for p in pats:
            if re.search(p, pl):
                return name
    return "other"


def slug_phrases(url):
    """从 URL 尾部 slug 提取词组候选。"""
    p = urllib.parse.urlparse(url).path.rstrip("/")
    seg = p.split("/")[-1] if "/" in p else p
    if not seg:
        return []
    seg = re.sub(r"\.(html?|php|aspx?)$", "", seg, flags=re.I)
    seg = seg.replace("-", " ").replace("_", " ")
    seg = re.sub(r"\d{3,}", " ", seg)
    toks = [t for t in seg.split() if t]
    return toks


def main():
    files = sys.argv[1:]
    if not files:
        files = sorted(glob.glob(".work/crawl/*.json"))
    for f in files:
        d = json.load(io.open(f, encoding="utf-8"))
        dom = d["domain"]
        en_urls, lang_urls = [], Counter()
        for u in d["sitemap_urls"]:
            p = urllib.parse.urlparse(u).path
            rest, lang = strip_lang(p)
            if lang:
                lang_urls[lang] += 1
                continue
            if rest.strip("/").lower() in GENERIC_TOP or rest.strip("/") == "":
                continue
            en_urls.append(u)

        cats = Counter(classify(urllib.parse.urlparse(u).path) for u in en_urls)
        print("=" * 72)
        print("%s  | total sitemap=%d  english=%d  translated=%d"
              % (dom, len(d["sitemap_urls"]), len(en_urls), sum(lang_urls.values())))
        if lang_urls:
            print("  hreflang languages: %s"
                  % ", ".join("%s(%d)" % (k, v) for k, v in lang_urls.most_common(8)))
        print("  EN categories:")
        for k, v in cats.most_common():
            ex = [u for u in en_urls if classify(urllib.parse.urlparse(u).path) == k][:2]
            print("    %-12s %5d   %s" % (k, v, ex[0] if ex else ""))
        # slug 词频（粗略的核心词信号）
        cnt = Counter()
        for u in en_urls:
            toks = slug_phrases(u)
            for n in (2, 3, 4):
                for i in range(len(toks) - n + 1):
                    cnt[" ".join(toks[i:i + n]).lower()] += 1
        print("  top repeated slug phrases:")
        for phrase, c in cnt.most_common(12):
            if c > 1:
                print("    %-42s x%d" % (phrase, c))
        print()


if __name__ == "__main__":
    main()
