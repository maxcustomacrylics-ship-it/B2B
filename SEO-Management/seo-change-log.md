# SEO Change Log — Max Custom Acrylics

> 所有 SEO 相关改动的记录。**每次改动后必须追加一条。**
> 最后更新：2026-11-28

---

## 记录格式

```
### YYYY-MM-DD — 简短标题
**类型**：技术 SEO / 内容 / 内链 / 结构化数据 / 性能 / 索引管理
**影响页面**：URL 或页面类型
**改动内容**：
**动机**：（关联的审计发现编号）
**执行状态**：✅ 已上线 / ⏳ 待上线 / ❌ 已回滚
**验证**：怎么确认生效
```

---

## 2026-11-28 — 第一批 SEO 修复（11 项）

**类型**：技术 SEO + 内链 + 结构化数据
**影响页面**：全站（约 190 个可索引页面）
**执行状态**：⏳ 代码已完成，待构建验证后上线

### 1. og:image 从 SVG 改为动态 PNG
- **文件**：`src/app/[locale]/opengraph-image.tsx`（新增）、`src/app/[locale]/layout.tsx`
- **动机**：审计发现全站 og:image 指向 `image/svg+xml`，Facebook/Twitter/LinkedIn/Slack/WhatsApp **均不支持 SVG** → 所有分享链接无预览图
- **方案**：用 Next.js 内置 `next/og` 在请求时生成 PNG（1200×630），无额外依赖、无静态文件需维护
- **同时修复**：各页面的 `openGraph` 覆盖导致 `og:site_name`/`og:url`/`og:locale` 丢失 → 新建 `src/lib/opengraph.ts` 的 `buildOpenGraph()` helper
- **验证**：分享链接应出现预览图；页面源码含 `og:locale`

### 2. 全站内链补 `/en` 前缀
- **文件**：`src/data/navigation.ts`（Header/Footer 全部链接）、约 20 个页面文件的散落链接
- **动机**：`localePrefix: "always"` 使 90 条内部链接中 86 条每次点击多一次 307；canonical 指向 `/en/...` 而链接指向 `/...`，信号不一致
- **验证**：点击内部链接应直达目标页，网络面板无 307

### 3. 面包屑补分类层 + BreadcrumbList 补 `/en`
- **文件**：`src/lib/schema.ts`（`generateBreadcrumbSchema` 统一补前缀）、`src/app/[locale]/products/[slug]/page.tsx`
- **动机**：分类页是重要内链落点；BreadcrumbList 的 URL 全站漏 `/en`，给搜索引擎的是错地址
- **验证**：产品页源码中 breadcrumb 含分类项，且 URL 带 `/en`

### 4. sitemap 补全 41 条可索引页
- **文件**：`src/app/sitemap.ts`
- **动机**：20 个行业页（长尾获客入口）完全不在 sitemap；custom-solutions×4、quote、capabilities、manufacturing、services 总纲、4 个指南页也缺失
- **新增**：20 行业页 + 4 指南页 + 8 其他
- **验证**：sitemap URL 总数应从 151 增至约 190，且全部返回 200

### 5. 修 sitemap 里唯一一条 404
- **文件**：`src/lib/legacy-redirects.mjs`、`src/lib/data-store.ts`（`getProductBySlug` 加 decode 归一化）
- **动机**：`acrylic-&-wood-trophy` 的 slug 含裸 `&`，路由参数拿到未解码值，精确匹配失败 → 产品页 404 且在 sitemap 里
- **修复**：加 301 重定向 + slug 解码归一化 + sitemap 过滤含 `&` 的 slug
- **验证**：`/en/products/acrylic-%26-wood-trophy` 应 308 → 有效产品页

### 6. 三组重复内容 301
- **文件**：`src/lib/legacy-redirects.mjs`
- **动机**：重复内容各自自指 canonical，权重分散
- **规则**：
  - `/cases` → `/projects`，`/cases/:slug` → `/projects/:slug`
  - `/products/1` → `/products/acrylic-shoe-box`
  - `/products/display-shelf-2` → `/products/display-shelf`
- **验证**：旧 URL 308 到新 URL；sitemap 只留新 URL

### 7. 四个页面补 H1
- **文件**：`src/components/ui/SectionHeading.tsx`（加 `as` prop）、`cases`/`custom-solutions`/`fabrication`/`oem-odm`/`manufacturing` 五个页面
- **动机**：`SectionHeading` 永远只渲染 `<h2>`，导致这些页面无 H1
- **验证**：每页 `<h1` 计数 = 1

### 8. 全站 title 去重复后缀 + 品牌名统一
- **文件**：约 25 个页面
- **动机**：layout 的 `title.template` 会追加 `| Max Custom Acrylics`，页面自己也写了一遍 → 品牌出现两次；另有 5 处用旧品牌 "AcrylicPro Custom"，导致搜索引擎实体分裂
- **方案**：页面 title 只写主体部分；品牌统一为 "Max Custom Acrylics"（`src/lib/utils.ts` 的 `SITE_NAME`）
- **验证**：页面 title 不含重复品牌

### 9. Organization schema 改读真实数据
- **文件**：`src/lib/schema.ts`
- **动机**：schema 里硬编码假电话 `+86-138-0000-0000` 和假地址 "No. 888, Industrial Avenue"，与联系页真实信息不符
- **修复**：`generateOrganizationSchema(settings)` 从 Supabase settings 读真实公司名/电话/邮箱/地址，并拆分街道/城市/国家
- **验证**：页面源码中的 Organization schema 与联系页信息一致

### 10. 后台页面 noindex + robots.txt 补规则
- **文件**：`src/app/[locale]/admin/layout.tsx`（拆分为 server + `AdminShell` client）、`public/robots.txt`
- **动机**：`/en/admin/*` 全部返回 200 且 `robots: index, follow`；robots.txt 的 `Disallow: /admin/` 覆盖不到 `/en/admin/`
- **验证**：后台页源码含 `noindex, nofollow`

### 11. 博客正文排版与 HTML 有效性
- **文件**：`tailwind.config.js`（启用 typography 插件）、`src/app/[locale]/blog/[slug]/page.tsx`
- **动机**：① `prose`/`prose-gray` 类因插件未装而**完全无样式**；② markdown 的 `- ` 直接输出 `<li>` 无 `<ul>` 父元素 → HTML 无效；③ markdown 的 `# ` 渲染成 `<h1>` 与文章标题 H1 重复
- **修复**：装 `@tailwindcss/typography`；连续列表项聚合成 `<ul>`；`# ` 降级为 `<h2>`
- **验证**：博客正文有排版；HTML 校验通过；每页仅 1 个 H1

### 附：顺手修的两个死链
- `/en/manufacturing/{slug}` 和 `/en/custom-solutions/fabrication` 原本指向不存在的 `/manufacturing/{slug}` → 改指 `/en/services/{slug}`

### 附：`/en/quote` 加 honeypot + 图纸上传
- **文件**：`src/components/products/QuoteCalculator.tsx`、`src/app/api/quote/route.ts`
- **动机**：报价页无 honeypot（垃圾询盘风险）、无文件上传（B2B 定制询盘的核心动作）
- **修复**：表单改 multipart，API 同时支持 JSON 和 multipart；加隐藏 honeypot 字段

---

## 待上线（未完成）

| 项 | 阻塞原因 |
|---|---|
| 上述全部 11 项的构建验证 | 工具服务降级，Bash 分类器不可用 |
| `@tailwindcss/typography` 安装 | 同上 |

---

## 2026-11-25 — 第一轮全站审计

**类型**：审计
**执行状态**：✅ 完成

- 修复后台认证绕过（静态 cookie → HMAC 签名会话）
- 修复 `/api/admin/diag`、`/api/admin/upload` 无认证
- 修复 Supabase 写库降级用公开 anon key
- 修复 3 处存储型 XSS（JSON-LD 转义、法律页 DOMPurify）
- 逐页 canonical、sitemap XML 转义、56 个旧 URL 301
- Product schema（无 offers/无 price）、FAQPage、BreadcrumbList
- 263 张图片 alt 全部回填（99% 空 → 0% 空）
- 修复 `isomorphic-dompurify`（jsdom）在 Vercel 加载失败导致的 4 页 + 2 API 全 500

---

## 2026-11-25 — 产品详情页改造（第一批 + 第二批）

**类型**：转化 + 结构化数据
**执行状态**：✅ 已上线

- 产品页内嵌询盘表单 + 交互式参数选择器（8 下拉 + 4 数字）
- MOQ/交期/打样费口径统一到 `src/lib/supply-policy.ts`
- 规格表合并为五块；缺失值显示 "Confirmed in quotation"（不再编造通用默认值）
- 新增 Applications & Limitations / How to Order / Quality & Compliance 区块
- 每产品参数选项后台可配（`product_spec_options` settings key）
- 移动端 sticky CTA 跳页内表单
