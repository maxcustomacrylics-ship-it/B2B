# apex 域名不可达 —— DNS 记录指错 IP

> 实测日期：2026-12-03
> 影响：**任何不带 `www` 的访问都会超时**（浏览器显示"无法访问此网站"）
> 严重度：P0
> 状态：**待用户操作**（DNS 在 Spaceship，得在后台改）

---

## 1. 现象

```
$ nslookup maxcustomacrylics.com
Address: 76.76.21.21          ← apex 的 A 记录

$ curl https://maxcustomacrylics.com/en
curl: (28) Operation timed out after 25001 ms   ← HTTP 000
```

对照 `www.maxcustomacrylics.com` 一切正常（HTTP 200）。

---

## 2. 根因：**A 记录指向的那个 IP 本身是死的**

把 apex 主机名分别绑到 4 个 Vercel 的 edge IP 上测：

| IP | apex 主机名 | www 主机名 | 裸 TCP :443 |
|---|---|---|---|
| **76.76.21.21**（当前 A 记录） | **超时** | **超时** | **连不上（20 秒无响应）** |
| 76.76.21.164 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | HTTP 200 | — |
| 66.33.60.129 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | — | — |
| 66.33.60.34 | HTTP 308 → `https://www.maxcustomacrylics.com/en` | — | — |

两个关键结论：

1. **坏的是 IP，不是主机名。** 同一个 `76.76.21.21` 上，apex 和 www 都连不上；
   换任何一个其它 IP，apex 主机名都正常返回 308 并跳到 www。
2. **Vercel 项目里的 apex 域名是挂好的。** 在能用的 IP 上，aplex 主机名会正确
   返回 308 → www，说明 `maxcustomacrylics.com` 已经分配给这个项目、证书和
   跳转规则都是现成的 —— 唯一的毛病是 DNS 指到了一个不可达的 IP。

（`76.76.21.21` 是 Vercel 早年给 apex 用的 A 记录目标值。现在这块地址段在这个
网络路径上不通。）

---

## 3. 修法

**在 Spaceship 后台改 apex 的 A 记录。**

| 项 | 现在 | 改成 |
|---|---|---|
| `maxcustomacrylics.com` A | `76.76.21.21` | `76.76.21.164`（实测可用） |

改之前先开 **Vercel → 你的项目 → Settings → Domains**，看 `maxcustomacrylics.com`
那一行显示的 Recommended IP 是哪个 —— **以 Vercel 后台给的为准**。
实测 `76.76.21.164` 可用，但 Vercel 给的推荐值如果不同就用它。

如果后台给的是 CNAME 而不是 A 值，那就按 CNAME 填。

### 改完怎么验

DNS 生效有 TTL 延迟（Spaceship 默认可能 5–30 分钟），用下面这行确认已经切过去：

```bash
nslookup maxcustomacrylics.com
# Address: 应该不再是 76.76.21.21

curl -s -o /dev/null -w "%{http_code} → %{redirect_url}\n" https://maxcustomacrylics.com/en
# 期望：308 → https://www.maxcustomacrylics.com/en
```

---

## 4. 为什么这条值得单独修

- **丢的是不带 www 的那一半访问。** 有人手输域名、有人从名片/邮件签名/展会资料
  里抄了裸域名，Google 索引里也常常同时存在两种形式。这部分现在**全部超时**，
  等于在把人往外推。
- **搜索引擎会把它当站点不可用。** 爬虫抓 apex 超时，apex 的收录和排名会掉。
  （`www` 是好的，所以不至于全站掉，但裸域名的权重会流失。）
- **只改 DNS，不用动代码、不用重新部署。**

---

## 5. 顺带确认的两件事（已经没问题）

- **apex SPF 记录已经加上了** —— `TXT @ v=spf1 include:amazonses.com ~all`，
  询盘邮件的送达链路是通的（`MX` → `receive-apne1.forge.rmta.net`，优先级 10）。
- **`www` 的 A 记录是好的** —— `www.maxcustomacrylics.com` 解析到可用 IP，HTTP 200。
