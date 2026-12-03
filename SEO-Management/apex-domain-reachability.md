# apex 域名可达性 —— 实测记录与更正

> 实测日期：2026-12-03
> 结论：**apex 域名在境外正常，不要改 DNS。**
> （2026-12-03 上午曾一度判为 P0，同日下午用境外取样点推翻，见下面第 3 节）

---

## 1. 现象（从中国网络看）

```
$ nslookup maxcustomacrylics.com
Address: 76.76.21.21          ← apex 的 A 记录

$ curl https://maxcustomacrylics.com/en
curl: (28) Operation timed out after 25001 ms   ← HTTP 000
```

对照 `www.maxcustomacrylics.com` 一切正常（HTTP 200）。

把 apex 主机名分别绑到 4 个 Vercel 的 edge IP 上测：

| IP | apex 主机名 | www 主机名 | 裸 TCP :443 |
|---|---|---|---|
| **76.76.21.21**（当前 A 记录） | **超时** | **超时** | **连不上（20 秒无响应）** |
| 76.76.21.164 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | HTTP 200 | — |
| 66.33.60.129 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | — | — |
| 66.33.60.34 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | — | — |

看起来像是"apex 指到了坏 IP"。**但这只是从中国网络看到的。**

---

## 2. `76.76.21.21` 是不是坏 IP？—— 不是

### Vercel 官方文档怎么说的

`https://vercel.com/docs/domains` 原文：

> "It's reachable at whatever IP address the domain's DNS records point to.
> In this example we'll use **76.76.21.21**. **The value you should actually use
> is the one on your project's Domains settings in your dashboard.**"

也就是说 `76.76.21.21` 就是 Vercel 文档里给 apex 域名的示例值。**当前配置没有错。**

### 境外取样点实测

用 W3C Nu HTML Checker（服务器在境外）去抓：

| 抓取目标 | 结果 |
|---|---|
| `https://www.maxcustomacrylics.com/en` | 取到了，2 errors / 80 infos |
| `https://maxcustomacrylics.com/en` | **取到了，2 errors / 80 infos**（与 www 完全一致） |
| `https://maxcustomacrylics.com/en/products/acrylic-shoe-box` | **取到了，2 errors / 49 infos**（不同的页面，info 数不同） |
| `https://no-such-domain-maxcustom-xyz123.com/en`（对照组） | 取不到，0 errors / 0 infos |

对照组证明了方法的有效性：**抓失败只会得到 0 errors / 0 infos**。
apex 拿到的是 2 errors / 80 infos 和 2 errors / 49 infos —— 只有真的解析到了
HTML 才会出现。**apex 域名在境外完全正常。**

> 方法备注：这一节用的是 W3C 的校验器当境外取样点。
> `api.allorigins.win` / `api.codetabs.com` / `api.check-host.net` /
> `r.jina.ai` 在这个网络里都连不通（522 / 403 / 超时），DoH 端点
> （dns.google / cloudflare-dns）也不可达。

---

## 3. 更正记录

2026-12-03 上午，只从中国网络测试，我判断这是 **P0：apex 完全不可达**，
并写了 `apex-domain-dns-fix.md`，建议把 A 记录从 `76.76.21.21` 改掉。

**这个判断是错的。** 下午补做境外取样后发现：

- apex 域名在境外**正常**，308 → www 也正常
- `76.76.21.21` 正是 Vercel 文档给 apex 的值，**配置本来就是对的**
- 超时是**中国网络到这一个 anycast 地址的路由问题**，不是站点的问题

原来的 `apex-domain-dns-fix.md` 已删除，换成本文件。

---

## 4. 那还要不要管？

**不用改 DNS。** 理由：

1. 目标市场是美国 / 英国 / 加拿大 / 澳大利亚 / 欧洲，**那边一切正常**
2. `76.76.21.21` 是 Vercel 文档给的值，改成别的 IP 反而偏离官方配置
3. 唯一的影响面是**从中国访问裸域名**（不带 www）会超时 ——
   影响的是运营者自己测试，以及极少量中国访客

**如果确实想让中国网络也能用裸域名**（可选，非必需）：
把 apex 的 A 记录改成实测从这边有应答的 Vercel edge，例如 `76.76.21.164`
或 `66.33.60.x`。同一个 SNI 证书、同一个站点内容，境外一样正常。
代价是偏离 Vercel 给的推荐值，且 edge 地址将来可能变 —— 需要定期复查。

**给运营者自己用的一条命令**（验证时绑一个可达 IP，绕开中国侧的路由问题）：

```bash
curl -sI --resolve maxcustomacrylics.com:443:76.76.21.164 https://maxcustomacrylics.com/en
# 期望：308 → https://www.maxcustomacrylics.com/en
```

---

## 5. 顺带确认（都没问题）

- **apex SPF 已加** —— `TXT @ v=spf1 include:amazonses.com ~all`，
  `MX` → `receive-apne1.forge.rmta.net`（优先级 10），询盘邮件链路是通的
- **www 的 DNS** —— `CNAME www → cname.vercel-dns.com`，
  解析到 Vercel 的 anycast 地址，正常
- **`www` 的 A 记录** —— 正常，HTTP 200
