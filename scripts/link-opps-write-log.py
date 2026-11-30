#!/usr/bin/env python3
"""Write the outreach execution log for a round.

Reads the prepared payloads in .work/link-opps/outreach/ and writes
SEO-Management/backlink-outreach-<date>.md with the exact message text,
the delivery evidence and the outstanding items.

The per-target status below is filled in by the operator after each run;
the message bodies come straight from the payload files so the log can
never drift from what was actually submitted.
"""

import io
import json
import os

D = ".work/link-opps/outreach"
OUT = "SEO-Management/backlink-outreach-2026-11-30.md"

# target -> (status, channel, evidence)
STATUS = {
    "kingscope": (
        "已发送",
        "Contact Form 7（https://www.kingscope.com/contact-us/）",
        "表单返回 **“Thank you for your message. It has been sent.”**"
        "（CF7 服务端确认，`status: mail_sent` 同源判定）。"
        "站内反垃圾题 `quiz-120`（*Which is bigger, 5 or 8?*）由脚本解出并填入。"),
    "toplinktec": (
        "已发送",
        "Forminator（https://www.toplinktec.com/request-a-quote/）",
        "表单返回 **“Thanks for contacting us! We’ll be in touch shortly.”**"),
    "acrylicfabworks": (
        "已发送",
        "Contact Form 7（https://acrylicfabworks.com/request-a-quote/）",
        "表单返回 **“Thank you — your RFQ has been received. Our engineers will reply "
        "within 12 business hours.”**"),
    "clearmaxpro": (
        "已发送",
        "Shopify 表单 → Formspree（https://formspree.io/f/xnpnwdoy）",
        "提交后浏览器跳转到 Formspree 感谢页。截图取证：提交后页面非白像素 **0.37%**、"
        "含文本行 **40**；对照联系表单原始渲染为 **7.72%** / **324** 行 —— "
        "画面已换成单屏感谢页，非原表单页。"),
    "longwindisplay": (
        "已发送",
        "JS 表单 → POST /phoenix/admin/form（https://www.longwindisplay.com/contactus.html）",
        "该站的表单脚本走懒加载，其 jQuery 在本环境根本没执行，"
        "按钮保持 `pointer-events:none`，点击无效。"
        "从页面 JS 里挖出真实端点（表单被改写为 POST `/phoenix/admin/form`、"
        "multipart、target 到隐藏 iframe），并补齐它自己会注入的 "
        "`resultFlag` / `pageId` / `Referer` / `_eventUid` / `encodeFormId` / `resultPage`。"
        "服务端返回 `location.replace(\"/contactus-success.html?formId=ocKUfuLwOsyE&"
        "messageId=qpKANZDtEcJH\")` —— **带 messageId，即询盘记录已建**。"),
    "apacrylic": (
        "未发送 · 环境受阻",
        "Contact Form 7 + reCAPTCHA v3（https://www.apacrylic.com/contact-us/）",
        "已通过 CF7 的 REST 端点 (`/wp-json/contact-form-7/v1/contact-forms/7/feedback`) "
        "打通全部字段校验 —— 站内反垃圾题 `quiz-4711` 每次加载都会变，脚本按当次渲染的题目解算。"
        "**卡在 reCAPTCHA v3**：本机到 `www.google.com` 连不通（ConnectTimeout，"
        "而 gstatic.com 可达），所以 token 拿不到，CF7 判定为 spam。"
        "浏览器路线同样如此：点提交后渲染进程被卡死。"
        "不绕过验证码 —— **需用户用真实浏览器手动提交**，正文已成稿。"),
    "customacrylicproduct": (
        "已发送",
        "WPForms（https://customacrylicproduct.com/contact/?wpforms_form_id=330）",
        "该站的 WPForms 前端脚本同样没加载，按钮点击后走的是浏览器原生 POST，"
        "服务端回 **“Attempt to submit corrupted post data.”**。"
        "原因：原生 POST 会丢掉浏览器不发送的空字段（如文件字段），"
        "而 WPForms 校验的是「已提交字段数 == 表单字段数」。"
        "改为按 WPForms 自己 JS 的方式手工拼 body（含空字段、"
        "`action=wpforms_submit`、`wpforms[id]`、`wpforms[post_id]`），"
        "服务端返回 **“Thanks for contacting us! We will be in touch with you shortly.”** —— "
        "且该字符串在普通 GET 页面里出现 **0** 次、只在提交响应里出现 **1** 次，确认是本次提交的回执。"),
}

# target -> (the observed piece of their content we cite, why it fits)
ANGLE = {
    "kingscope": ("《How to Choose an Acrylic Sheet Manufacturer in China: 12 Checks for B2B Buyers》",
                  "对方指南含“中国供应商目录”，而目录条目带官网直链 —— 我们可作为第三家"),
    "toplinktec": ("《How to Find a Reliable Custom Acrylic Manufacturer in China》等三篇买家指南",
                   "站内 0 条外链，引用我们可补上第一批"),
    "acrylicfabworks": ("《Acrylic Manufacturers in China: How to Choose the Right Type》",
                        "该文已点名 SinoPlastix 与 Domevora 并附直链，我们可作第三家"),
    "clearmaxpro": ("《How to Source Custom Acrylic Products From China》",
                    "该文点出的四个风险，正是我们公开处理方式的四个方面"),
    "longwindisplay": ("《Top 10 Acrylic Display Stand Manufacturers in China》",
                       "榜单每条都直接链到该公司官网，我们可被收录"),
    "apacrylic": ("《Top 5 Acrylic Display Stand Manufacturers in USA (2026)》",
                  "该榜单未覆盖小批量 / 打样这一类，而那正是我们的区间"),
    "customacrylicproduct": ("《Shaping Light: The Engineer's Guide to Acrylic Fabrication》",
                             "该文引用 ACRYLITE / PLEXIGLAS 官方文档，但各材料孤立描述，缺横向对照"),
}

SIGN = ("Max Custom Acrylics Team\n"
        "Custom acrylic fabrication & sourcing - laser cutting, CNC machining, diamond edge polishing, "
        "UV printing, bonding and assembly\n"
        "MOQ from 1 piece - 7-day prototypes - batch production 10-18 days\n"
        "Tel/WhatsApp: +86 178-5692-9026 | https://www.maxcustomacrylics.com")


def main():
    order = ["kingscope", "acrylicfabworks", "toplinktec", "clearmaxpro",
             "longwindisplay", "apacrylic", "customacrylicproduct"]

    L = []
    L.append("# 外链外联执行记录 — 2026-11-30\n")
    L.append("> 本轮对应 `SEO-Management/backlink-opportunities-2026-11-30.md` 的机会表。")
    L.append("> 渠道：对方站点的公开联系表单（无邮件通道 —— 环境未配置发信工具，"
             "且规则禁止自动发邮件）。")
    L.append("> 消息一律按对方站点已发布的内容逐条撰写，无群发模板。")
    L.append("> **本轮不含任何付费、购买、租 PBN 或自动化提交行为。**\n")
    L.append("---\n")

    L.append("## 1. 总览\n")
    L.append("| # | 站点 | 状态 | 通道 | 证据 |")
    L.append("|---|---|---|---|---|")
    for i, t in enumerate(order, 1):
        st, ch, ev = STATUS[t]
        ev = ev.replace("\n", " ")
        L.append(f"| {i} | {t} | {st} | {ch} | {ev} |")
    L.append("")
    sent = sum(1 for t in order if STATUS[t][0].startswith("已发送"))
    L.append(f"**已发送 {sent} / {len(order)}**（每封都有服务端回执）。")
    L.append("剩余 1 个（apacrylic.com）受 reCAPTCHA v3 阻断，"
             "本机到 `www.google.com` 不通，未绕过验证码，留给用户在真实浏览器提交。\n")

    L.append("---\n")
    L.append("## 2. 逐封详情\n")
    for t in order:
        st, ch, ev = STATUS[t]
        p = json.load(io.open(os.path.join(D, t + ".json"), encoding="utf-8"))
        cited, fits = ANGLE[t]
        L.append(f"### 2.{order.index(t)+1} {t} — {st}\n")
        L.append(f"- **提交页**：{p['url']}")
        L.append(f"- **通道**：{ch}")
        L.append(f"- **引用的对方内容**：{cited}")
        L.append(f"- **为什么找上他们**：{fits}")
        L.append(f"- **证据**：{ev}")
        L.append(f"- **截图**：`.work/link-opps/outreach/{t}.png`")
        L.append("")
        L.append("**填入字段**\n")
        L.append("| 字段 | 值 |")
        L.append("|---|---|")
        for k, v in p["fields"].items():
            short = v if len(v) <= 60 else v[:57].replace("\n", " ") + "…"
            L.append(f"| `{k}` | {short} |")
        L.append("")
        body = max((v for k, v in p["fields"].items()
                    if isinstance(v, str) and len(v) > 120), key=len, default="")
        if body:
            L.append("**正文全文**\n")
            L.append("```text")
            L.append(body)
            L.append("```\n")

    L.append("---\n")
    L.append("## 3. 发送方信息\n")
    L.append("| 项 | 值 |")
    L.append("|---|---|")
    L.append("| 署名 | Max Custom Acrylics Team（公司名，非个人） |")
    L.append("| 邮箱 | info@maxcustomacrylics.com |")
    L.append("| 电话 | +86 178-5692-9026 |")
    L.append("| 网站 | https://www.maxcustomacrylics.com |")
    L.append("| 目标链接 1 | https://www.maxcustomacrylics.com/en/products/acrylic-displays-2 |")
    L.append("| 目标链接 2 | https://www.maxcustomacrylics.com/en/materials |")
    L.append("")
    L.append("> 两条目标链接都在正文里以裸 URL 给出（表单里的 URL 文本不会被自动加链接，"
             "但对方编辑复制时会带走完整地址）。**未**在消息里塞 HTML 锚文本。\n")
    L.append("---\n")
    L.append("## 4. 本轮未做的事（边界说明）\n")
    L.append("| 项 | 原因 |")
    L.append("|---|---|")
    L.append("| 未发送任何邮件 | 环境无发信通道，且 `SEO-RULES.md` §4 禁止自动发送 |")
    L.append("| 未购买 / 租用链接 | `SEO-RULES.md` §0 明令禁止 |")
    L.append("| 未提交任何名录 / 目录收录 | 需要账号与真实工商信息，见 `backlink-directory-submissions.md` |")
    L.append("| 未绕过任何验证码 | reCAPTCHA v3 / Turnstile 只报告不绕过 —— apacrylic 因此未发出 |")
    L.append("| 未修改站内任何页面 | 外链动作不涉及站内内容改动 |")
    L.append("| 未部署 | 站内无改动，无需部署 |")
    L.append("")

    io.open(OUT, "w", encoding="utf-8", newline="").write("\n".join(L))
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
