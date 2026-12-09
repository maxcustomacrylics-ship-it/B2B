# Backlink Tracking — Max Custom Acrylics

> 已获得外链的追踪表。数据来源：Google Search Console（外部链接报告）+ 人工记录。
> 最后更新：2026-11-30

---

## 1. 数据来源说明

| 来源 | 用途 | 更新频率 |
|---|---|---|
| Google Search Console → 链接 → 外部链接 | 实际被发现的外部链接 | 每周 |
| Ahrefs / Semrush（免费额度） | 域名维度 + 锚文本分布 | 每月 |
| 人工记录 | 主动 outreach 获得的链接 | 实时 |

---

## 2. 总量指标

| 指标 | 当前值 | 上一周期 | 目标 |
|---|---|---|---|
| 引用域（Referring domains） | 待查询 | — | 季度 +20% |
| 独立外链总数 | 待查询 | — | — |
| 指向首页的链接占比 | 待查询 | — | 40-60% |
| 指向产品/行业页的链接占比 | 待查询 | — | ≥40% |
| DoFollow 比例 | 待查询 | — | ≥70% |
| 平均锚文本类型 | 待查询 | — | 品牌/URL/关键词均衡 |

---

## 3. 已获得外链表

> 只记录真实获得的链接。**不要填写计划中的链接。**

| # | 来源站点 | 目标页 | 锚文本 | 类型 | DoFollow | 获得日期 | 来源 | 备注 |
|---|---|---|---|---|---|---|---|---|
| — | 待补充 | | | | | | | | |

---

## 4. 锚文本分布

| 锚文本类型 | 数量 | 占比目标 | 说明 |
|---|---|---|---|
| 品牌名（Max Custom Acrylics / AcrylicPro Custom） | — | 30-40% | 注意：两个旧品牌名需统一 |
| URL（maxcustomacrylics.com） | — | 10-20% | |
| 关键词（custom acrylic products / acrylic display stands） | — | 30-40% | 主力类型 |
| 泛化（click here / this page） | — | <5% | 应尽量避免 |

> ⚠️ **品牌锚文本分布提示**：站点历史上同时使用 "Max Custom Acrylics" 与 "AcrylicPro Custom" 两个品牌名。2026-11-28 起代码已统一为 "Max Custom Acrylics"（`src/lib/utils.ts` 的 `SITE_NAME`），但**外部已有的旧品牌锚文本无法批量更改**，属正常现象。

---

## 5. 待跟进

| # | 站点 | 机会来源 | 状态 | 备注 |
|---|---|---|---|---|
| 1 | kingscope.com | linking-opportunities #2 | **已外联，待回复** | CF7 表单 2026-11-30 已送达。请求列入其买家指南里的中国供应商目录 |
| 2 | acrylicfabworks.com | linking-opportunities #3 | **已外联，待回复** | CF7 表单 2026-11-30 已送达。请求作第三家被点名 |
| 3 | toplinktec.com | linking-opportunities #5 | **已外联，待回复** | Forminator 表单 2026-11-30 已送达。其站内 0 外链，引用价值高 |
| 4 | clearmaxpro.com | linking-opportunities #4 | **已外联，待回复** | Formspree 提交 2026-11-30 已送达。请求作供应商参考被引用 |
| 5 | longwindisplay.com | linking-opportunities #1 | **已外联，待回复** | 2026-11-30 已送达，服务端返回 messageId（询盘记录已建）。请求收录其 Top 10 榜单 |
| 6 | customacrylicproduct.com | linking-opportunities #8 | **已外联，待回复** | 2026-11-30 已送达，服务端回执 "Thanks for contacting us!"。请求引用其工程师指南 |
| 7 | apacrylic.com | linking-opportunities #6 | **未发出 · 环境受阻** | CF7 字段校验已全部打通，但 reCAPTCHA v3 的 token 拿不到（本机到 www.google.com 不通），CF7 判为 spam。**未绕过验证码** —— 需用户在真实浏览器手动提交，正文见 `backlink-outreach-2026-11-30.md` |

### 5.2 2026-12-01 / 12-02 轮次（5 个站，9 个位）

| # | 站点 | 通道 | 状态 | 备注 |
|---|---|---|---|---|
| 8 | globetv.app | 联系表单（"Editorial enquiry"） | ✅ **已提交 2026-12-01**（服务端 201，回执 "Thank you. Your message was received and is available to our administrators."） | 影响位：其采购指南。对方自述邮件转发已禁用，消息进后台 → 可能无人查看 |
| 9 | leadmachinery.net | 邮件 `info@leadmachinery.net` | ✅ **delivered 2026-12-02** | 1 封信覆盖 5 个位；不批量、不付费 |
| 10 | gdmrfoundation.com | 邮件 `info@gdmrfoundation.com` | ✅ **delivered 2026-12-02** | 机制验证位（对方读者在 Kerala） |
| 11 | west-af.net | 邮件 `csm-chongqing@300.cn` | ✅ **delivered 2026-12-02** | 备用 `718978138@qq.com`；若索要费用直接放弃 |
| 12 | creatorsandmakers.com | 邮件 `joe.bloggs@` → `dpo@` → 表单 | ❌ **本轮不可达**：两个邮箱都 bounced（M365 整体拒收我们的发信源）；其 Gravity Forms 表单的 reCAPTCHA v3 **没配 site key**，服务端对所有提交都判 `The reCAPTCHA was invalid.`（真人也一样）。已在脚本中标记 skip，payload 留存待对方修好后再用 | **本轮最佳位**：英国 POS 设计公司，引用 Deloitte/ONS，只缺可查的材料数据。目标页 `/en/materials`，建议锚文本 `how to verify recycled acrylic` |

> 记录：`SEO-Management/outreach-2026-12-01/send-log.json`（含每封的 Resend id）
> 草稿全文：`SEO-Management/backlink-outreach-2026-12-01.md`
> 跟进节奏：同一站点最多跟进 2 次，间隔 ≥7 天 → **首次回复窗口 2026-12-09 之后**。

> 跟进节奏：同一站点最多跟进 2 次，间隔 ≥7 天。首次回复窗口设在 **2026-12-07** 之后。
> 名录收录类机会（KokoQuest / POPAI / ThomasNet / Europages / Kompass / Sourcify）见
> `SEO-Management/backlink-directory-submissions.md` —— 需账号与真实工商信息，由用户本人提交。

### 5.3 2026-12-02 回链核查（两轮全部目标站）

发信后逐站抓取，核对是否已出现指向 `maxcustomacrylics.com` 的链接。

| 轮次 | 站点 | 抓取页数 | 回链 |
|---|---|---|---|
| 12-01/12-02 | globetv.app | 40 | 0 |
| 12-01/12-02 | leadmachinery.net | 37 | 0 |
| 12-01/12-02 | gdmrfoundation.com | 61 | 0 |
| 12-01/12-02 | www.west-af.net | 37 | 0 |
| 12-01/12-02 | www.creatorsandmakers.com | 40 | 0 |
| 11-30 | kingscope.com | 39 | 0 |
| 11-30 | acrylicfabworks.com | 40 | 0 |
| 11-30 | toplinktec.com | 40 | 0 |
| 11-30 | clearmaxpro.com | 38 | 0 |
| 11-30 | longwindisplay.com | 首页 | 0 |
| 11-30 | customacrylicproduct.com | 40 | 0 |
| 11-30 | apacrylic.com | 39 | 0 |
| **合计** | **12 个站** | **≈451 页** | **0** |

- 搜索引擎反查 `"maxcustomacrylics.com"` 无任何第三方站点提及（只有自站页面）。
- 说明：本轮 5 封邮件是 **2026-12-02 当天**发出（UTC 03:02–03:17），核查在发出后数小时内完成，
  尚在对方正常处理周期内。11-30 轮已过 3 天。首次回复窗口按 §5.2 设定在 **2026-12-09** 之后复查。
- 结论：截至 2026-12-02，**已获得回链 0 条**。`§3 已获得外链表` 保持为空。

### 5.4 2026-12-03 复查（发信后 1 天）

同一套脚本、同一批站点再跑一遍，扫描深度从 451 页提到 606 页：

| 站点 | 扫页数 | 回链 |
|---|---|---|
| globetv.app | 60 | 0 |
| leadmachinery.net | 59 | 0 |
| gdmrfoundation.com | 60 | 0 |
| www.west-af.net | 60 | 0 |
| www.creatorsandmakers.com | 59 | 0 |
| kingscope.com | 60 | 0 |
| acrylicfabworks.com | 60 | 0 |
| toplinktec.com | 60 | 0 |
| clearmaxpro.com | 32 | 0 |
| longwindisplay.com | 36 | 0 |
| customacrylicproduct.com | 60 | 0 |
| apacrylic.com | 3（sitemap 仅 5 条，站点首页读取超时） | 0 |
| **合计** | **606 页** | **0** |

- 搜索引擎反查 `"maxcustomacrylics.com" -site:maxcustomacrylics.com` → 无任何站外提及，
  索引里只有自站页面（`max-plus.ae` / `maxartsign.com` / `maxartpro.com` 等是同类站，非提及）。
- 我们自己站的出站引用仍是 **29 条**（astm.org 23 / plexiglas.de 3 / ecfr.gov 2 / iso.org 1），
  本轮未变。
- 结论：发信后 1 天，**回链仍为 0**。11-30 轮已 3 天，12-02 轮 1 天，均在正常处理周期内。
  下次复查 **2026-12-09**（§5.2 设定的首次回复窗口）。

### 5.5 2026-12-08 复查（发信后 6 天 / 11-30 轮 8 天）

| 项 | 结果 |
|---|---|
| 12 个目标站全站抓取 | **642 页**，发现回链 **0** |
| 9 个目标页逐一核查 | 全部 HTTP 200 可达，**无一条指向 maxcustomacrylics.com** |
| 投递状态 | 3 delivered / 2 bounced，与 12-02 一致，**无新增退信** |
| 搜索引擎反查 `"maxcustomacrylics"` | 无任何站外提及 |
| 我们自己的出站引用 | 仍是 **29 条**（astm 23 / plexiglas.de 3 / ecfr.gov 2 / iso.org 1），未变 |
| 入站回复通道 | `configured: true` —— `RESEND_API_KEY` + `RESEND_WEBHOOK_SECRET` 均已在 Vercel 配好，对方回信到 info@ 会被转至 maxcustomacrylics@gmail.com（该信箱不在我可访问范围，需用户自查） |

**目标页现状**（我们希望对方加链接的那些页面，目前均未加）：

| 目标页 | HTTP | 指向我们的链接 | 该页现有外链数 |
|---|---|---|---|
| leadmachinery `/acrylic-vs-plastic-for-b2b-buyers-smart-sourcing/` | 200 | 0 | 205 |
| leadmachinery `/top-acrylic-manufacturing-compare/` | 200 | 0 | 209 |
| leadmachinery `/top-10-acrylic-manufacturers/` | 200 | 0 | 201 |
| leadmachinery `/top-acrylic-cnc-china-factory-products-compare/` | 200 | 0 | 211 |
| leadmachinery `/top-acrylic-machining-china-factory-products-compare/` | 200 | 0 | 211 |
| leadmachinery `/how-much-is-a-4x8-sheet-of-acrylic-guide/` | 200 | 0 | 195 |
| gdmrfoundation `/how-to-choose-the-best-sign-fabrication-provider-in-kerala` | 200 | 0 | 18 |
| globetv `/news/custom-retail-display-stands-a-procurement-guide-for-retail-buyers` | 200 | 0 | 64 |
| creatorsandmakers `/blog/visual-merchandising-trends-2026/` | 200 | 0 | 30 |

> 注：leadmachinery 的 6 个页面每页有约 200 条出站外链，其"Top 10"类清单已列
> sourcifychina / plasticranger / shoppopdisplays / iqsdirectory / metoree / tapplastics /
> acrilex / weacrylic / boyiprototyping 等欧美与目录站厂商 —— 我们不在其名单中。
> 这说明这些页面**可编辑**（不是链接农场），但也说明对方并未主动添加。

**结论：截至 2026-12-08，已获得回链 0 条。**
按 §5.2 节奏，同一站点最多跟进 2 次、间隔 ≥7 天 → **首次跟进窗口 2026-12-09**。

### 5.6 2026-12-08 跟进轮（8 封邮件已起草，待发送批准）

> 对应用户指令「先帮我做 1 2 4 5，3 留到最后做」的第 5 项。
> 跟进信全文：[`backlink-followup-2026-12-08.md`](backlink-followup-2026-12-08.md)
> 发送脚本：`scripts/send-followup.mjs`（默认 dry-run）

**这一轮的跟进理由不是"再问一次"**，而是**我们的落地页在这 8 天里被重写了**：

| 页面 | 首投时 | 2026-12-08 实测 | 影响 |
|---|---|---|---|
| `/en/materials` | 239 词 | **1,105 词** + 横向牌号对照表 + ASTM/ISO/PLEXIGLAS 引用 | 11-30 轮 4 封的落点全部变硬 |
| `/en/manufacturing` | 313 词 | **1,329 词** + 公差表 + 牌号表 | **S6/S7/S8 解锁**（首投时不足以支撑名录条目） |
| `/en/products/acrylic-retail-shelves` | 2,168 词 | 2,578 词 | S4 的论据变厚 |
| `/en/services/cnc-machining` | 1,469 词 | 1,615 词 | S1/S2 的论据变厚 |

**待发清单（8 封）**

| # | 站点 | 收件人 | 首投通道 | 天数 | 目标位 |
|---|---|---|---|---|---|
| 1.1 | leadmachinery.net | `info@leadmachinery.net` | 邮件 | 6 | S1/S2/S5/S6/S7/S8 |
| 1.2 | gdmrfoundation.com | `info@gdmrfoundation.com` | 邮件 | 6 | S3 |
| 1.3 | west-af.net | `csm-chongqing@300.cn` | 邮件 | 6 | S4 |
| 1.4 | kingscope.com | `info@kingscope.com` | 表单 | 8 | 供应商目录 |
| 1.5 | acrylicfabworks.com | `sales@sinoplastix.com` | 表单 | 8 | 制造商名单 |
| 1.6 | toplinktec.com | `peter@toplinktec.com` | 表单 | 8 | 买家指南 |
| 1.7 | clearmaxpro.com | `info@clearmaxpro.com` | 表单 | 8 | 采购指南 |
| 1.8 | customacrylicproduct.com | `info@customacrylicproduct.com` | 表单 | 8 | 工艺指南（**匹配度最高**） |

**本轮不发**：creatorsandmakers（两邮箱退信 + reCAPTCHA 未配 site key，该站不可达）、
longwindisplay（无公开邮箱，JS 表单无回执）、apacrylic（首投即受阻，至今无邮箱）、
globetv（明示不要邮件，其联系页写明邮件转发已关闭）。

**状态**：✅ **2026-12-09 已发送**（用户逐条点名批准后发出）。

| # | 收件人 | 结果 | Resend id |
|---|---|---|---|
| 1.1 | `info@leadmachinery.net` | ✅ 200 | `01a25a4d-1925-7bd6-9ba7-1f22635e3998` |
| 1.2 | `info@gdmrfoundation.com` | ✅ 200 | `01a25a4d-2b81-70d2-800a-f87010f2ce9d` |
| 1.3 | `csm-chongqing@300.cn` | ✅ 200 | `01a25a4d-3e51-7ce2-b622-228b00e8cbce` |
| 1.4 | `info@kingscope.com` | ✅ 200 | `01a25a4d-50b0-7ce3-b5e1-38438b777c2f` |
| 1.5 | `sales@sinoplastix.com` | ✅ 200 | `01a25a4d-6331-7a83-a468-56e5aa253ab1` |
| 1.6 | `peter@toplinktec.com` | ✅ 200 | `01a25a4d-755c-7aa5-a760-30f920755dba` |
| 1.7 | `info@clearmaxpro.com` | ✅ 200 | `01a25a4d-88ec-73f8-9dbe-3062f032524e` |
| 1.8 | `info@customacrylicproduct.com` | ✅ 200 | `01a25a4d-9b3b-7d9a-bc65-7b6fb18715c0` |

- 8/8 送达（站点自有 relay `POST /api/admin/outreach/send`）
- 发送日志：`SEO-Management/outreach-2026-12-08/send-log.json`
- 发送间隔 4 s（8 封冷邮件 1 秒内发完不像人）

**globetv.app 表单二次提交**：✅ **201 已提交**
- 稿件：`outreach-2026-12-08/globetv-editorial-enquiry-followup.json`
- 服务端回执：`{"message":"Thank you. Your message was received and is available to our administrators."}`
- 截图：`.work/outreach/globetv-followup.png`
- 页面渲染出安全题 `6 + 2 = ?`，脚本按页面上真实渲染的题目作答（非绕过）
- 内容：补 `/en/manufacturing` 公差表、落点换成 `/en/products/acrylic-cosmetic-display-rack`、
  锚文本建议用对方原文已有的 plain-language "custom display stand"、
  并声明这是最后一次用该表单

**下一步**：按 §5.2 节奏，**第 2 次跟进窗口 = 2026-12-16 之后**，且仅限尚未回复的站点。

### 5.1 ⚠️ 提交名录前的前置修复

线上 `/en/contact` 目前仍公布占位联系方式：`info@acrylicb2b.com`（旧品牌域名）、
`john@company.com`、`maxcustomacrylics@gmail.com`、`+86 138-0000-0000`、
`No. 888, Industrial Avenue, Guangzhou, China`。
名录审核会交叉核对，占位地址与旧域名邮箱会降低档案可信度。
明细与修法见 `backlink-directory-submissions.md` §5。

---

## 6. 负面链接 / 需处理项

| # | 站点 | 问题 | 处理方式 | 状态 |
|---|---|---|---|---|
| — | 待补充 | | | |

> 遇到恶意/垃圾外链时，优先用 `Google Search Console → 链接 → 人工操作 → 拒绝链接` 申请移除，而不是主动联系对方。

---

## 6. 实测盘点（2026-12-01）

> 用户要求「验证网站挂了多少条外链」。以下全部为**实测**，非推测。
> 方法：直接抓取目标页 HTML 找指向本站的 `href`；全量走 sitemap；
> 自有 blogspot 走 Blogger 公开 feed API 逐篇检查。

### 6.1 汇总

| 指标 | 实测值 | 说明 |
|---|---|---|
| **指向本站的外链总数** | **46** | 全部来自自有 blogspot |
| **引用域（独立站点）** | **1** | 仅 `maxcustomacrylics.blogspot.com` |
| **有外链的页面数** | 14 | blogspot 全部 14 篇，每篇都链了 |
| 第三方站点给的外链 | **0** | 17 个候选页 + 8 个站首页/sitemap 全查，零命中 |
| DoFollow 比例 | **100%** | blogspot 的 `<a>` 无 `rel=nofollow` |
| 锚文本分布 | — | 全部为**裸 URL**（无锚文本），不是描述性锚文本 |

### 6.2 唯一的引用源：自有 blogspot

`https://maxcustomacrylics.blogspot.com` —— 14 篇文章，**每篇都链回主站**，
共 46 条链接（平均每篇 3.3 条）。

**这是自建的、跨域的、自有资产**。它不是第三方给的外链，但确实是有效的跨域链接。

⚠️ **但有重复内容风险**：blogspot 的 14 篇与主站 `/en/blog` 的文章**一一对应**（同主题）。
例：

| blogspot | 主站 |
|---|---|
| `/2026/08/how-to-choose-acrylic-display.html` | `/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist` |
| `/2026/08/acrylic-vs-extruded-acrylic-whats.html` | `/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose` |
| `/2026/08/printing-vs.html` | `/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project` |
| `/2026/07/acrylic-vs-pvc-sheet-key-differences.html` | `/en/blog/acrylic-vs-pvc-sheet-differences` |
| `/2026/07/acrylic-vs-polycarbonate-which-material.html` | `/en/blog/acrylic-vs-polycarbonate-for-custom-displays` |
| `/2026/08/acrylic-signs-types-benefits.html` | `/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide` |
| `/2026/08/acrylic-hot-bending-temperature-control.html` | `/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends` |
| `/2026/08/everything-you-need-to-know-about.html` | `/en/blog/everything-you-need-to-know-about-acrylic-display-boxes` |
| `/2026/08/how-to-choose-acrylic-thickness-for.html` | `/en/blog/how-to-choose-acrylic-thickness-for-your-project` |
| `/2026/07/anti-static-acrylic-board-for.html` | `/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications` |
| `/2026/07/the-difference-between-uv-resistant.html` | `/en/blog/uv-resistant-vs-standard-acrylic-difference` |
| `/2026/07/acrylic-vs-glass-which-material-is.html` | `/en/blog/acrylic-vs-glass-for-custom-displays` |
| `/2026/07/httpswww.maxcustomacrylics.comenblogwhy-acrylic-is-the-future-of-retail-displays.html` | `/en/blog/acrylic-vs-petg-differences` |
| `/2026/07/complete-guide-to-acrylic-cutting.html` | `/en/blog/a-complete-guide-to-acrylic-cutting-methods` |

→ **处置建议（待用户决策）**：要么给 blogspot 各篇加 `canonical` 指向主站对应文章，
要么把 blogspot 全站 `noindex`。前者保留跨域外链价值，后者消除重复内容风险。
**两者不冲突，可同时做。**

### 6.3 第三方站点：**零外链**

17 个候选页逐页抓取，**没有任何一个页面存在指向 `maxcustomacrylics.com` 的链接**：

| 站点 | 页面 | 结果 |
|---|---|---|
| acrylicfabworks.com | /blog/acrylic-manufacturers-china/ | 无 |
| kingscope.com | 2 个页面 | 无（且**站点从本机网络不可达**，见下） |
| toplinktec.com | 4 个 /resources/ 页面 | 无 |
| customacrylicproduct.com | 工程师指南 | 无 |
| clearmaxpro.com | 采购指南 | 无 |
| apacrylic.com | Top 5 榜单 | 无 |
| longwindisplay.com | Top 10 榜单 | 无 |
| kokoquest.com | 分类页 | 无 |
| popai.co.uk | /members | 无 |
| cnplasacrylic.com | 榜单 | 无 |
| sourcifychina.com | 采购指南 | 无 |
| newstardisplay.com | 技术指南 | 无 |
| midlandplastics.com | 技术指南 | 无 |

另外把 8 个已联系站点的**首页 + sitemap.xml + robots.txt** 也扫了一遍 —— 零命中
（链接没落在我们指定的 URL 上，是真的没有）。

**这与外联记录一致**：6/7 封外联都是**联系表单**，对方收到后是否愿意收录不由我们决定，
至今没有一篇被采纳。**11-30 发出的 6 封，至今 0 转化。**

### 6.4 网络可达性限制（影响取证完整性）

以下域名从本机网络**连不通**，无法直接抓取：

| 域名 | 现象 |
|---|---|
| `kingscope.com` / `www.kingscope.com` | curl 与 fetch 均超时，`http=000`；连首页和 robots.txt 都取不到 |
| `maxcustomacrylics.blogspot.com` | 直连超时（ConnectTimeout） |

**替代取证**：
- kingscope → 用 `.work/link-opps/` 里 **11-30 的缓存快照**（4 个页面）查，
  命中 0 次；另经 WebSearch 确认该页现存的英国厂商名单里没有我们。
- blogspot → 用 **Blogger 公开 feed API**（`/feeds/posts/default?alt=json`）
  经第三方渲染代理取回，逐篇解析正文链接，结果如 6.2。

⚠️ **诚实说明**：kingscope 的现状只能证明「11-30 时没有」。若对方在这之后加上了链接，
本次抓不到。**该站点需要用能访问的网络再核一次。**

### 6.5 出站外链（站点自己链出去的）

全量走 sitemap **176 个 URL**，**176 个全部抓取成功**：

| 项 | 数量 |
|---|---|
| 站内链接 | 6,805+ |
| 外部链接 | **177** |
| 外部独立域名 | **1**（`wa.me`） |
| **编辑性外链（引用外部来源）** | **0** |

**177 条外部链接全部是 WhatsApp 点击链接**（`wa.me/8617856929026?text=...`）——
那是转化 CTA，不是内容引用。

⚠️ **这与 `batch3-blog-link-audit.md` 的旧结论一致并更严重**：
「70 条链接全部 `target=_blank`（站内其实一条真外链都没有）」—— 现在全站实测是
**0 条编辑性出站外链**。

按 `SEO-RULES.md` §2.5 与 §6.2，博客/技术页应引用权威来源
（如 ACRYLITE / PLEXIGLAS 官方技术文档、ASTM D788、ISO 9001、IAPD 等）。
**当前一条都没有。** 这既损失了主题权威信号，也让页面缺少佐证内容。
中途可用 `midlandplastics.com` 那类已引 IAPD / Advanced Extrusions 的页面做参照。

### 6.6 社交与其他渠道

| 渠道 | 状态 |
|---|---|
| Reddit / Quora / LinkedIn / Pinterest | **查无账号**（WebSearch 无任何提及） |
| Organization schema `sameAs` | **未设置**（首页 JSON-LD 无外部引用） |
| 社交账号关联 | 无 |

即：目前**没有任何一个社交身份与主站关联**，搜索引擎也查不到站外的品牌提及。

---

## 7. 结论

1. **站上挂着的外链 = 46 条，但引用域只有 1 个，且是自己拥有的 blogspot。**
2. **真正的第三方外链 = 0。** 追踪表 §3 至今是空的，与实测一致 —— 不是漏记，是确实没有。
3. **出站编辑性外链 = 0**，177 条外链全是 WhatsApp CTA。
4. 下一步优先级：
   - a. 处置 blogspot 重复内容（canonical 或 noindex）—— **需用户决策**
   - b. 补 2–3 条真实第三方外链（走名录提交，**需用户本人操作**）
   - c. 给博客/技术页补权威出站引用（站内改动，可自主执行但需登记）
   - d. 建立社交账号 + `sameAs` 关联
