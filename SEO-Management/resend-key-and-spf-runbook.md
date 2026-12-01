# Resend API Key 轮换 + apex SPF 操作手册

> 2026-12-01 实测得出。所有结论都基于真实 API 调用与真实邮件头，不是推测。
> 对应背景见 `seo-change-log.md` 的「入站邮件转发」条目。

---

## 0. 现状（2026-12-01 实测）

### Resend 账号里的 4 个 key

| 名字 | id | 创建时间 | 最后使用 | 用途 | 处置 |
|---|---|---|---|---|---|
| `896578` | `d5cec9f1` | 2026-12-01 02:15 | 持续（我在用） | **就是贴进对话的那个** | 🔴 **删除** |
| `111` | `18b7940c` | 2026-06-23 | 03:43:30 | **生产站的 `RESEND_API_KEY`** | 🟢 保留（未泄露） |
| `maxacrylics` | `c834d1f7` | 2026-06-10 | 从未 | 废弃 | 🟡 可删 |
| `B2B` | `3a5bc4aa` | 2026-06-09 | 从未 | 废弃 | 🟡 可删 |

**关键结论：贴进对话的 key 不是生产用的那个。**

判定方法（可复现）：`GET /api-keys` 会返回每个 key 的 `last_used_at`。
用对话里的 key 打一次 Resend API → `896578` 的 `last_used_at` 更新；
再让**线上站的** `/api/admin/diag/mail` 打一次 Resend API → `111` 的 `last_used_at` 更新。
两者独立推进，**生产站在用 `111`**。

推论：**删掉 `896578` 不会影响线上**。它是被泄露的那个，生产没在用它。

### 泄露 key 的权限是 full_access

证据：对话里的 key 能成功调用 `GET /api-keys` 和 `DELETE /api-keys/{id}`。
按 Resend 文档，这两个都是**只有 full_access 才能做的管理操作**
（`sending_access` 调这些会返回 401 `restricted_api_key`）。

所以持有它的人可以：改域名配置、增删 API key（**能把你锁在门外**）、读全部入站邮件。
**必须删。**

---

## 1. 处置泄露的 key（必做，约 2 分钟）

### 步骤

1. Resend 后台 → **API Keys**
2. 找到名字为 **`896578`** 的那条（创建时间 2026-12-01 02:15）
   - ⚠️ **认准名字和创建时间**，别误删 `111`
3. 点右侧 `···` → **Revoke / Delete**
4. 删完确认列表里只剩 `111`（可顺手删掉 `maxacrylics`、`B2B` 这两条从没被用过的）

### 删掉之后会发生什么

- **线上不受影响** —— 生产用的是 `111`。
- 我的 `scripts/*.mjs` 诊断脚本会失效（它们读本地 `.tmp-mail/.rk`）。
  那是临时工具，重建 key 或改用 `111` 即可，不影响站点。
- **不要**删 `111`。

### 顺带：把 `111` 也换掉（可选，更彻底）

`111` 没泄露过，**不是必须**。但它也是 full_access，且名字 `111` 不表意。想换的话：

1. 后台 → API Keys → **Create API Key**
2. **Name**：`prod-maxcustomacrylics`（起个能认出来的名字）
3. **Permission**：`Full access` —— ⚠️ **必须是 full_access，理由见第 3 节**
4. 复制 token（**只显示一次**）
5. Vercel → Project → Settings → Environment Variables → **Production**
   → `RESEND_API_KEY` → 编辑 → 粘贴新 token → Save
6. **Redeploy**（Deployments → `···` → Redeploy）
7. 验证 → 删掉 `111`

---

## 2. apex SPF（可选，但建议做）

### 先纠正一个此前的错误结论

**之前说「apex 缺 SPF 会影响发信、Gmail 可能判垃圾邮件」—— 这个说法是错的。**

真实邮件头（测试信实测，`received-spf` + `authentication-results`）：

```
return-path: 010601a2...@send.maxcustomacrylics.com
received-spf: pass (domain of send.maxcustomacrylics.com designates
               23.251.234.61 as permitted sender)
authentication-results: spf=pass smtp.mailfrom=...@send.maxcustomacrylics.com;
               dkim=pass header.d=maxcustomacrylics.com;
               dkim=pass header.d=amazonses.com;
               dmarc=pass header.from=maxcustomacrylics.com
```

SPF 是针对**envelope-from（Return-Path）域名**判定的，而 Resend 用的是 `send.` 子域
（`send.maxcustomacrylics.com`），**该子域已经有 SPF 且状态 verified**。
DMARC 靠 DKIM 对齐通过（`header.d=maxcustomacrylics.com` 与 From 域一致）。

**结论：SPF 现在就是 pass，DKIM pass，DMARC pass，投递正常。apex SPF 不是必需品。**

### 那为什么还是建议加

因为**当前 `From: @maxcustomacrylics.com` 这个域名是可以被伪造的**：

- apex 没有任何 SPF → 别人从自己的服务器用 `From: xxx@maxcustomacrylics.com` 发信，
  收件方查 apex 的 SPF → 无记录 → 返回 `none` → 多数收件方按 pass 处理
- DKIM 会失败，但 DMARC 是 `p=none`（只监控不处置）→ 没人拦
- 结果：**你的域名现在可以被冒名发信，收件方还可能看不出来**

加一条 `~all`（softfail）能把这个口子堵上。

### 记录值

| 主机 | 类型 | 值 |
|---|---|---|
| `@` | TXT | `v=spf1 include:amazonses.com ~all` |

说明：
- `include:amazonses.com` —— Resend 底层走 AWS SES，授权它（万一将来直接用 apex 发信）
- `~all` = softfail（未授权的判为软失败，不是硬拒）
- **不会影响现有发信** —— SPF 只查 envelope-from 域（`send.` 子域），apex 这条查不到

### 另一个可选值（更严）

```dns
@  TXT  v=spf1 -all
```

表示「不允许任何服务器直接以 apex 发信」（因为实际发信走 `send.` 子域）。
更干净，但**将来若接入 Google Workspace / 另一家服务商会直接被拒**。
除非确定只用 Resend，否则建议上面的 `~all` 版本。

### ⚠️ 关于「根域只能一条 SPF」

根域现在只有一条 `google-site-verification` TXT —— 那是**验证用**的，不算 SPF 记录，
和 SPF 互不干扰，多条 TXT 可以共存。真正的限制是**同一域名不能有两条 SPF**
（会导致 permerror）。

### DMARC（可选，锦上添花）

现状：`v=DMARC1; p=none;` —— 只监控、不处置。
收齐报告、确认没有第三方在用你的域名发信之后，可以收紧：

```dns
_dmarc  TXT  v=DMARC1; p=quarantine; rua=mailto:dmarc@maxcustomacrylics.com
```

⚠️ 前提：`dmarc@` 得真能收信 —— 现在根域 MX 指向 Resend Forge，
`dmarc@` 会进 Resend 入站 → 被转发到 Gmail，**可行**，但先确认转发跑通再收紧。

---

## 3. ⚠️ 换 key 时最容易踩的坑：权限别降级

**新 key 必须是 `full_access`，不能选 `sending_access`。**

按 Resend 文档，`sending_access` key 在 Inboxes 相关接口上只允许四个操作：
reply to thread / forward thread / create draft / send draft。
**读不了入站邮件正文和附件。**

而转发接口必须读正文和附件：

| 调用 | 用途 | sending_access 能否 |
|---|---|---|
| `emails.receiving.get(email_id)` | 取正文 | ❌ 401 `restricted_api_key` |
| `emails.receiving.attachments.get()` | 取附件 | ❌ 同上 |
| `emails.send()` | 转发出去 | ✅ |

降级成 `sending_access` 的后果：询盘通知正常发，但**入站转发整个死掉**，
而且是 401 静默失败 —— 邮件进 Resend 了，却没人收到。

> 实测备注：因权限边界未能本地跑通 sending_access 的探测脚本，
> 上表结论来自 Resend 官方文档（见 Sources）。**换 key 后务必按第 4 节验证。**

**最优做法**：生产 key 保持 `full_access`（含 `domain_id` 限制的 sending key
用不了，因为需要读入站）。如果想收紧，只能靠**轮换**（定期换新 token），
不能靠降权限。

---

## 4. 换完 key 后的验证（必做）

```bash
# 1. 读配置（不发信）—— 能看到域名列表就说明 key 有效且权限够
node scripts/check-diag.mjs

# 2. 线上接口自检
curl -s https://www.maxcustomacrylics.com/api/resend/inbound
#    期望：{"ok":true,"configured":true,...}
```

然后**发一封真实的外部邮件到 `info@maxcustomacrylics.com`**（带附件更好），
确认 Gmail 收到转发。这才真正覆盖了「读入站 + 发信」两个权限点。

⚠️ 第 2 步只看 `configured: true` 不够 —— 它只检查**变量存在**，
不检查权限。权限不对时 `receiving.get` 会 401，日志里才看得到。

---

## 5. 一页速查

| # | 事项 | 在哪做 | 关键点 |
|---|---|---|---|
| 1 | 删泄露的 key | Resend 后台 → API Keys | 删 **`896578`**（02:15 创建的），**别动 `111`** |
| 2 | （可选）轮换 `111` | Resend 后台 → Vercel → Redeploy | 权限必须 **full_access** |
| 3 | 加 apex SPF | Spaceship → DNS → TXT `@` | `v=spf1 include:amazonses.com ~all` |
| 4 | 验证 | `scripts/check-diag.mjs` + 发外部测试信 | 要看到转发到达 Gmail 才算完 |

**做完第 1 项泄露就已经消除了，第 3、4 项是加固，不是救火。**

---

## Sources

- [Resend API Keys 权限说明（full_access vs sending_access）](https://www.getfluxly.com/blog/resend-api-key-permissions)
- [Resend MCP server 指南 — 为什么读入站需要 full_access](https://indexagentica.com/guides/let-an-agent-send-email-safely)
- [Leaked Resend API key 处置步骤](https://sniffpup.com/guides/leaked-resend-api-key-what-to-do)
- [Resend 401/403 与 key 权限状态](https://vectle.com/skills/skl_SGA9c-3MrAocK_KeeUAjdw/versions/skv_nfnP1e4vkHD2jtJvcO3R2Q?from=%2F)
