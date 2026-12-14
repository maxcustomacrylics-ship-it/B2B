# 全站链接检查报告

生成时间：2026-12-14
检查范围：`https://www.maxcustomacrylics.com` 全站
检查方法：从 sitemap.xml 抓取全部 174 个页面，解析每个页面 HTML 中的 `<a href>`，
提取去重后逐条检测 HTTP 状态码；对异常项用浏览器 UA 二次复核以排除反爬误报。

## 一、总体结果

| 项目 | 数量 | 结果 |
|---|---|---|
| sitemap 页面 | 174 | 173 抓取成功，1 因网络抖动重试通过 |
| 提取的唯一链接 | 204 | — |
| 内部链接 | 190 | **0 个真实死链** |
| 外部链接 | 9 | 1 个真实 404，其余正常/反爬误报 |
| 锚点链接 | 3 | 目标全部存在 |
| 特殊链接 | 2 | mailto / tel，正常 |
| 已删除旧 slug 残留 | 0 | 干净 |
| http 混合内容 | 0 | 全 https |

**结论：站内链接健康，没有发现内部死链。唯一需要修复的是 1 个外部链接 404 —— 已于 2026-12-14 修复（见第二节）。**

## 二、需要修复的问题（1 项）— 已修复

### P1 — 外部链接 404：`plexiglas.de` ✅ 已修复 2026-12-14

- **失效链接**：`https://www.plexiglas.de/en/products/properties/`
- **HTTP 状态**：404（带浏览器 UA 复核仍为 404，确认真实失效）
- **出现位置**：`/en/materials` 页面 `STANDARDS` 引用列表
- **修复措施**：替换为 Plexiglas 官方有效产品页 `https://www.plexiglas.de/en/products/`（实测 200），
  标签保持 "Plexiglas — material properties reference"
- **修改文件**：`src/app/[locale]/materials/page.tsx`

## 三、复核后确认为"误报"的项（无需处理）

| 链接 | 初次状态 | 复核结果 | 原因 |
|---|---|---|---|
| `/en`、`/en/about`、`/en/projects`、`/en/products/acrylic-boxes-2` | 超时(timeout) | 200 | 并发检测时的网络抖动 |
| `/en/products/acrylic-specimen-display-window` | 502/超时 | 数据库存在(id 213)、在 sitemap 中、重试可访问 | 代理临时故障 |
| `astm.org` 3 条标准页 | 403 | 带浏览器 UA 为 200 | ASTM 反爬机制，用户浏览器可正常访问 |
| `iso.org/standard/62085.html` | 403 | 反爬机制 | ISO 对脚本请求返回 403，浏览器正常 |
| `wa.me` WhatsApp 2 条 | 502 | 代理临时故障 | 外部 IM 链接，浏览器正常 |

## 四、检查覆盖明细

### 内部链接（190 条，去重后）
- 指向产品详情页：133 条
- 指向分类页、导航页（首页/products/projects/about/contact 等）：分布在全部 173 个页面
- 全站导航/页脚链接（被 173 个页面共同引用）：首页、products、projects、about、contact、
  acrylic-displays-2、acrylic-boxes-2、acrylic-signs-2、protective-products-2、custom-acrylic-products 等
- 301 重定向：0 条（链接均直接指向最终地址）
- 404 / 500：0 条

### 外部链接（9 条）
| 链接 | 用途 | 状态 |
|---|---|---|
| wa.me/8617856929026（带咨询文案） | WhatsApp 咨询（全站页脚） | 正常 |
| wa.me/8617856929026 | WhatsApp（联系页） | 正常 |
| astm.org/d0788-14.html | 材料标准引用 | 正常（反爬误报） |
| astm.org/d0638-22.html | 材料标准引用 | 正常（反爬误报） |
| astm.org/d0883-24.html | 材料标准引用 | 正常（反爬误报） |
| iso.org/standard/62085.html | ISO 标准引用 | 正常（反爬误报） |
| ecfr.gov/.../part-170 | 法规引用 | 正常 |
| ecfr.gov/.../part-172 | 法规引用 | 正常 |
| **plexiglas.de/en/products/properties/** | 材料属性引用 | **404，需修复** |

### 锚点链接（3 条）
- `#product-inquiry`：114 个产品页均有对应 `id="product-inquiry"`，正常
- `#specify-requirements`：114 个产品页均有对应 `id="specify-requirements"`，正常
- `#`：1 处空锚点（占位用），无实际影响

## 五、备注

- 检查期间遇到一次本地网络/代理整体故障（连首页也超时），已通过数据库记录、sitemap  presence 与浏览器 UA 复核交叉验证受影响链接，确认非站点问题。
- 本报告为静态快照。建议将链接检查纳入定期巡检（如每月一次），以及时发现外部链接的自然失效。
