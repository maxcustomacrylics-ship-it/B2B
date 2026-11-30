# 询盘邮件投递 —— 根因与 DNS 修复指南

> 生成日期：2026-11-30
> 状态：**代码侧已修复并本地验证通过**；DNS 侧需要你在 Spaceship 手动加记录。
> 适用站点：maxcustomacrylics.com（DNS 托管商：Spaceship，NS = launch1/launch2.spaceship.net）

---

## 1. 结论（先看这个）

**`maxcustomacrylics.com` 没有任何 MX 记录，所以任何邮件都投不进 `info@maxcustomacrylics.com`。**

这不是 Resend 的问题，也不是代码的问题。发送侧（Resend）一切正常；接收侧根本没有落点。

验证方式（全部独立复现过）：

| # | 检查方式 | 结果 |
|---|---|---|
| 1 | 1.1.1.1 / 8.8.8.8 / 223.5.5.5 查 apex MX | 0 条 answer，rcode=0（**NODATA**，不是 NXDOMAIN） |
| 2 | `dns.alidns.com` / `doh.pub` DoH 查 apex MX | 同上，0 条 answer |
| 3 | **直连权威 NS** `162.159.26.38`（launch1）、`162.159.27.32`（launch2） | rcode=NOERROR，0 answers，authority 段返回 zone SOA → **权威 NODATA** |
| 4 | 随机子域 `zzq7x3k9probe.` 查 MX | NXDOMAIN → **排除通配符 MX** |
| 5 | `mail.` / `mx1.` 子域查 MX | NXDOMAIN |
| 6 | 与 gmail / zoho 的 MX 对比：连 25 端口 | gmail / zoho 的 MX banner 正常返回 → **本机出网 25 端口没问题** |

第 3 条是决定性的：域名存在（SOA 在 authority 段），但 MX RRset 不存在。
按 RFC 5321 §5.1，apex 没有 MX 时会退回 A 记录当隐式 MX，而 A 记录指向
Vercel（`76.76.21.21`），该地址不监听 25 端口 → 投递超时、邮件被丢弃。

**"表单显示提交成功" + "邮件从未到达"** 就是这么来的：Resend 接收了发送请求
（返回 `ok:true`、拿到邮件 id），邮件进入了发信队列，但下游没有可投递的服务器。

### 发送侧是好的（不要动它）

| 记录 | 值 | 状态 |
|---|---|---|
| `resend._domainkey.maxcustomacrylics.com` | TXT（DKIM 公钥） | ✅ 已发布 |
| `send.maxcustomacrylics.com` | MX → `feedback-smtp.ap-northeast-1.amazonses.com` | ✅ 已发布 |
| `send.maxcustomacrylics.com` | TXT → `v=spf1 include:amazonses.com ~all` | ✅ 已发布 |
| `_dmarc.maxcustomacrylics.com` | TXT → `v=DMARC1; p=none;` | ✅ 已发布 |

这正是 Resend「Add Domain」的标准三件套。**发信域名已验证，无需改动。**

> ⚠️ 顺带纠正一个此前的误判：诊断接口里 `domains: []` / `recentSends: []`
> 不是 Resend 报错，是诊断代码自己的解析 bug —— Resend SDK 的
> `Response<T>` 包装层把数组放在 `res.data.data`，我原来读的是 `res.data`，
> 所以永远得到空数组。这个 bug 已修。

---

## 2. 你要做的：加 MX 记录

### 2.1 先确认邮箱到底托管在哪

`info@maxcustomacrylics.com` 这个信箱本身在哪个服务商？三种情况：

| 情况 | 该怎么办 |
|---|---|
| **A. 在腾讯企业邮 / 阿里企业邮 / 网易企业邮等** | 向该服务商要它的 MX 值（见 2.2 常见值对照表），加到 Spaceship |
| **B. 就是一个 gmail 别名 / 转发** | 走 2.3（Resend 转发） |
| **C. 还没开通这个信箱** | 走 2.3，或直接先用 2.2 里能立刻生效的方案 |

> 之前你说「info@maxcustomacrylics.com 状态：已开通有人在收」。
> 从 DNS 证据看，这个信箱**不可能收到外部邮件** —— 除非它的 MX 记录
> 根本没加到 Spaceship 上（最常见），或者服务商用的是 CNAME 型转发
> （那也需要 DNS 里有对应记录）。请到该服务商的「DNS 配置 / 域名解析」
> 页面看它要求你加哪些记录。

### 2.2 常见企业邮箱的 MX 值（加到 Spaceship）

以下是这些服务商当前公开的 MX 记录（已实际解析验证）：

| 服务商 | MX 记录 |
|---|---|
| 腾讯企业邮（exmail） | `mxbiz1.qq.com` / `mxbiz2.qq.com`（优先级 5 / 10）；企业邮常用 `mxdomain.qq.com` |
| 阿里企业邮 / 钉钉邮箱 | `mxn.mxhichina.com`（优先级 10） |
| 网易企业邮（163） | `163mx01.mxmail.netease.com` / `163mx02…` / `163mx03…`（优先级 10） |
| Gmail / Google Workspace | `aspmx.l.google.com`（优先级 1）＋ `aspmx2…aspmx5` |
| Zoho Mail | `mx.zoho.com`（优先级 10）＋ `mx2` / `mx3` |

**加法（以腾讯企业邮为例）：**

```
类型: MX        主机: @        优先级: 5     指向: mxbiz1.qq.com
类型: MX        主机: @        优先级: 10    指向: mxbiz2.qq.com
```

⚠️ 主机名填 `@`（apex）—— 就是让它覆盖 `info@maxcustomacrylics.com`。
DNS 服务商界面上的主机字段有时会预填域名本身，那要**清空**，只留 `@`。

⚠️ MX 优先级数字越小越优先。如果你同时有多个 MX，务必确认最小的那条
指向你的真实信箱服务器。

⚠️ 还要在根域加一条 SPF，把邮件服务商的 include 写进去（如果原来没有）：

```
类型: TXT   主机: @   值: v=spf1 include:<你的服务商 SPF 值> ~all
```

注意：`send.maxcustomacrylics.com` 上那条 SPF 是 **Resend 的**（用于你发出邮件时
的 SPF 校验），apex 上的 SPF 是**你收邮件时**给别人看的，两者互不冲突，可以并存。

### 2.3 备选：Resend 转发（不需要换邮箱服务商）

如果 `info@` 只是一个门面、真正要收信的是那个 gmail，可以让 Resend 收信再转发：

1. Resend Dashboard → Domains → `maxcustomacrylics.com` → 打开 **Receiving**
2. Dashboard 会给你**这个域名专属**的 MX 值，形如 `receive.<region>.forge.rmta.net`
   （每个域名不一样，**必须从 Dashboard 复制**，网上抄的值都是错的）
3. 把 MX 加到 Spaceship（主机 `@`，优先级 **10**）
4. 在 Resend 里配转发目标 = 你的 gmail

⚠️ Resend 收到的每封邮件都**计入发信额度**（免费版 100 封/天，含收信）。
⚠️ Resend 的收信 MX 必须是该主机上**优先级最小**的那条。
⚠️ 如果你以后又加了别家服务商（Google Workspace / M365）的 MX，
两边同时存在会互相抢信 —— 建议 Resend 收信用**子域**
（如 `inbound.maxcustomacrylics.com`），把 apex 留给真正的信箱。

### 2.4 验证 MX 已生效

加完之后，用下面任一方式确认（生效通常 5 分钟，最慢几小时）：

```bash
nslookup -type=mx maxcustomacrylics.com
# 或
dig +short MX maxcustomacrylics.com
```

看到类似 `5 mxbiz1.qq.com.` 就对了。
**注意**：本机 `dig` 有时会被本地 DNS 缓存干扰，看不到刚加的记录，
换台机器或加 `+trace` 直接问权威 NS 最准：

```bash
dig +trace MX maxcustomacrylics.com @162.159.26.38
```

---

## 3. 代码侧已经做了什么（不用你操心，已提交）

即使 DNS 还没修好，**询盘也不会再丢**。改动如下：

### 3.1 询盘先入库，再发邮件

`/api/contact` 与 `/api/quote` 现在是 **write-through**：

```
访客提交 → ① 写入数据库 enquiries 表（先做这一步）
          → ② 尝试发通知邮件
          → ③ 把投递结果回写到那一行
```

即使邮件彻底发不出去，询盘也已经落在数据库里，后台能看到。
邮件从「唯一的副本」降级成「副本」。

### 3.2 新增后台「Enquiries」收件箱

- 地址：`/en/admin/enquiries`（左侧导航「Enquiries」）
- 列出：来源（询盘/报价）、姓名、公司、邮箱、电话、留言、规格参数、
  附件图纸（可下载）、**投递状态**（Emailed / Not emailed）、处理状态
- 顶部有筛选：全部 / 未读 / **未发出邮件**
- 顶部横幅：有多少条没发出去邮件
- 后台首页也加了一张 Enquiries 卡片（未读数量红标），点进去就是收件箱

### 3.3 图纸附件不再丢失

原来图纸写进 `public/uploads/drawings` —— **Vercel 生产环境文件系统只读**，
写入失败被 `catch` 吞掉，图纸直接消失。现在图纸存进 Supabase Storage
（私有 bucket `enquiries`），后台通过 7 天有效的签名 URL 下载，
邮件里也是这个签名链接。

### 3.4 通知地址可配置

后台「Homepage → Contact → Enquiry Notification Address」可填一个或多个
地址（逗号分隔），每个地址各发一封，一个失败不影响另一个。
也可以直接改数据库 `settings` 表的 `enquiryNotifyEmails` 行。

**在你补 MX 之前**，请把这里设成
`info@maxcustomacrylics.com,maxcustomacrylics@gmail.com` ——
gmail 那条是真的有 MX 记录、立刻能收到的，MX 补好后 info@ 自动也开始工作。

### 3.5 诊断接口补全

`/api/admin/diag/mail` 现在会额外返回：

- `enquiryStore`：库里存了多少条、多少条没发出邮件、最近一条的详情
- `notifyEmails`：当前实际生效的通知地址
- `domains` / `recentSends`：**修好了解析 bug**（原来永远是空数组）
- `fromDomain` / `testSendDetail`：域名的验证状态、测试邮件的
  `last_event`（`delivered` / `bounced` / `delivery_delayed`）

`last_event` 是判断"到底有没有投递成功"的唯一可靠依据 ——
`ok:true` 只代表 Resend 收下了这封信。

---

## 4. 需要你在 Supabase 跑一条 SQL

询盘表还不存在（我无法直连执行 DDL —— 没有 `pg` / `psql`，
Supabase 也没有可用的 `exec_sql` RPC）。

**文件：`SEO-Management/enquiries-table.sql`**
（整段复制 → Supabase Dashboard → SQL Editor → Run）

它会：
1. 建 `enquiries` 表（含索引、RLS 开启、**不开公开读写策略**）
2. 写入 `enquiryNotifyEmails` 设置项
3. 附验证查询与回滚语句

跑完验证查询应返回 `column_count = 17`、`relrowsecurity = true`。

> **没跑这条 SQL 会怎样？** 询盘仍然会存下来，但只落在服务器的本地文件
> （Vercel 上是 `/tmp/data/enquiries.jsonl`）—— **冷启动就没了**，
> 而且多实例之间不共享。后台页面会明确标注
> 「stored locally — database table not created yet」，提醒你这件事。
> 所以这条 SQL 还是要跑。

---

## 5. 一次性检查清单

- [ ] 找到 `info@maxcustomacrylics.com` 实际托管的服务商
- [ ] 在 Spaceship 加 MX（主机 `@`，指向该服务商的 MX）
- [ ] 在 Spaceship 加 apex SPF（`v=spf1 include:<服务商> ~all`）
- [ ] `dig +trace MX maxcustomacrylics.com @162.159.26.38` 看到 MX
- [ ] 在 Supabase SQL Editor 跑 `SEO-Management/enquiries-table.sql`
- [ ] 后台 `/en/admin/settings` → Contact → 确认通知地址含 gmail
- [ ] 网站上提交一次测试询盘 → 后台 `/en/admin/enquiries` 立刻能看到
- [ ] 确认收到邮件；`/api/admin/diag/mail` 的 `last_event` = `delivered`
- [ ] MX 生效后，把通知地址改回只用 `info@maxcustomacrylics.com`
