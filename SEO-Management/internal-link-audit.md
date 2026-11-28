# Internal Link Audit — Max Custom Acrylics

> 内链现状审计。**这是审计结果，不是已批准清单** —— 任何改动前先看 `internal-link-approved.md`。
> 最后更新：2026-11-28

---

## 1. 审计方法

- 源码扫描：`src/app/[locale]/**/*.tsx` 与 `src/components/**/*.tsx` 中所有 `href`
- 线上实测：curl 抽取各页面渲染后的内部 `<a href>` 并全量测状态码
- 覆盖：首页、产品详情、分类页、服务页、行业页、博客、案例、材料页

---

## 2. 关键发现汇总

| # | 发现 | 严重度 | 状态 |
|---|---|---|---|
| 1 | **站内链接全部缺 `/en` 前缀** — 90 条中 86 条要吃一次 307 跳转 | 高 | ✅ 2026-11-28 已修 |
| 2 | **canonical 指向 `/en/...` 而链接指向 `/...`**，信号不一致 | 高 | ✅ 2026-11-28 已修 |
| 3 | **`/manufacturing/{slug}` 指向不存在的路由**（10 个 slug） | 高 | ✅ 2026-11-28 改指 `/en/services/{slug}` |
| 4 | **行业页 120 条 `featuredProducts` 链接**写死 slug、不校验存在性 | 高 | ⚠️ 待比对线上 105 个 slug 确认死链率 |
| 5 | **`/en/cases/*` 与 `/en/projects/*` 完全重复**，两套 URL 同一内容 | 高 | ✅ 2026-11-28 已加 301 |
| 6 | **`/en/products/1`** 与 `/en/products/acrylic-shoe-box` 重复 | 高 | ✅ 2026-11-28 已加 301 |
| 7 | **`display-shelf` 与 `display-shelf-2`** 重复，两者都在 sitemap | 高 | ✅ 2026-11-28 已加 301 |
| 8 | **`materials` ↔ `services/*` 零互链** — 材料页不链工艺页，工艺页不链材料页 | 中 | ⏳ 未修 |
| 9 | **`capabilities` 只链 `/contact`**，不链任何工艺详情页 | 中 | ⏳ 未修 |
| 10 | **`about` 页 0 条出链**到任何内容页 | 中 | ⏳ 未修 |
| 11 | **`projects` 与 `blog` 两个 hub 互不相连** | 中 | ⏳ 未修 |
| 12 | **`custom-solutions/*` 4 个子页互不相连**，也不链 products/services | 中 | ⏳ 未修 |
| 13 | **`/en/quote` 是出链孤岛** — 0 出链，且导航里没有它 → 全站无页面链入 | 中 | ⏳ 未修（导航已含 /quote，但正文无链入） |
| 14 | **`/en/contact` 是单向 sink** — 被几乎所有页面链入，自己不链出任何内容页 | 中 | ⏳ 未修 |
| 15 | **博客内链稀疏** — 每篇仅 4-8 条，几乎不链同级博客，内容集群断裂 | 中 | ⏳ 未修 |
| 16 | **案例页内链仅 2 条**（1 产品 + 1 服务） | 中 | ⏳ 未修 |
| 17 | **两篇 thickness 主题文章自相竞争**（各自 200 + 自指 canonical） | 中 | ⏳ 未修 |

---

## 3. 各页出链统计（审计时实测）

| 页面 | 内部出链 | 带 `/en` | 备注 |
|---|---|---|---|
| `/en` | 57 | 0 | ✅ 已修 |
| `/en/products/{slug}` | 37 | 0 | ✅ 已修 |
| `/en/blog/{post}` | 38 | 4 | ✅ 已修（原本就不一致） |
| `/en/projects/{case}` | 34 | 0 | ✅ 已修 |

---

## 4. 孤岛页面（入链 = 0 或 出链 = 0）

### 入链为 0（其他页面链不到它）
| 页面 | 应从哪里链入 |
|---|---|
| `/en/quote` | 首页首屏 CTA 区、产品页 CTA 区、博客文末 |
| `/en/industries/*`（20 个） | `/en/custom-solutions/industries`、相关产品页、案例页 |
| `/en/blog/guides/*`（4 个） | 博客列表页顶部、相关博客文末 |
| `/en/capabilities` | 顶部导航、页脚、首页 Capabilities 区 |
| `/en/materials` | 顶部导航（已有）、6 个服务页、工艺相关内容 |

### 出链为 0（它不链向任何地方）
| 页面 | 应链向 |
|---|---|
| `/en/quote` | 材料页、工艺页、相关产品 |
| `/en/about` | 项目案例、团队工艺、博客 |

---

## 5. 内链架构建议（待批准后实施）

### 层级一：产品详情页（105 个）— 内链权重主力
每个产品页应有：
- 同分类 4 个（现有 `ProductRelated`）
- 所属分类页 1 个（分类页是重要落点）
- 相关行业页 1-2 个（按 category → industry 映射）
- 对应工艺页 1-2 个（如盒子类 → bonding-assembly）
- 案例页 1 个（若 category 有匹配案例）

### 层级二：行业页（20 个）— 长尾入口
每个行业页应有：
- 对应分类页 1 个
- 6 个 featuredProducts（需先修死链）
- 相关工艺页 1-2 个
- 相关案例页 1 个

### 层级三：能力页（6 个）
- 相互链接（已有部分）
- → 材料页（每页 1 个）
- → 定制方案页
- → 相关产品分类页

### 层级四：博客（17 + 4）
- 每篇文末「相关阅读」3 篇同级博客
- 每篇文末「相关产品」2 个
- 指南页 → 对应分类博客

---

## 6. 待修正清单（需用户确认后执行）

| # | 改动 | 涉及文件数 | 风险 | 状态 |
|---|---|---|---|---|
| A | materials 页加 6 个工艺页链接 | 1 | 低 | ⏳ 待批准 |
| B | 6 个服务页各加「材料页」链接 | 6 | 低 | ⏳ 待批准 |
| C | capabilities 页改为链接 6 个工艺页 | 1 | 低 | ⏳ 待批准 |
| D | about 页加 4-6 条出链 | 1 | 低 | ⏳ 待批准 |
| E | projects/blog hub 互链 | 2 | 低 | ⏳ 待批准 |
| F | 博客加「相关阅读 + 相关产品」模块 | 1（组件）+ 17（数据） | 中 | ⏳ 待批准 |
| G | 产品详情页加「分类页 + 行业页 + 工艺页」内链 | 1（组件） | 中 | ⏳ 待批准 |
| H | 修行业页 featuredProducts 死链 | 1（数据） | 低 | ⏳ 待比对后批准 |
| I | 合并两篇 thickness 主题文章 | 1（数据）+ 301 | 中 | ⏳ 待批准 |

---

# Skill: linking-opportunities

> 触发语："还能加哪些内链""哪里缺链接""内链机会""提升内链""关键词该链到哪里"
>
> 与 `internal-linking` 的区别：那个**执行**已批准的改动；这个**发现**新的机会。

## 铁律

1. **只输出建议，不直接改代码。** 发现的每条机会先记入 `internal-link-approved.md`「待批准」区，等用户确认。
2. 建议必须写明：来源页、目标页、锚文本、理由、风险。
3. 锚文本必须是关键词，不能是 "read more"。

## 查找机会的六个方向

### 1. 孤岛页（最高优先）
```bash
# 找出渲染后 0 出链的页面
for p in /en/quote /en/about /en/materials /en/capabilities; do
  n=$(curl -s "https://www.maxcustomacrylics.com$p" | grep -oE 'href="/[a-z]' | grep -v 'href="/en/' | wc -l)
  echo "$n  $p"
done
```
当前已知：`/en/quote`、`/en/about` 出链 0；`/en/materials`、`/en/capabilities` 只链 `/contact`。

### 2. 内容相关但未互链的页面对
本项目的天然关联：

| 页面 A | 应链向 |
|---|---|
| `/en/materials` | 6 个工艺页（材料↔工艺） |
| 6 个工艺页 | `/en/materials` |
| `/en/capabilities` | 6 个工艺详情页 |
| `/en/about` | `/en/projects`、`/en/manufacturing`、`/en/blog` |
| `/en/projects` | `/en/blog` |
| `/en/blog` | `/en/projects` |
| 4 个 `/en/custom-solutions/*` | 彼此 + 工艺页 + 分类页 |
| 20 个行业页 | 分类页 + 工艺页 + 案例页 |

### 3. 锚文本缺失
产品页的 `ProductRelated` 只给产品名，没有说明"为什么相关"。可在卡片下加一句含关键词的描述。

### 4. 关键词缺口
页面上有目标词却没有对应链接 → 该词应链向哪个页。

例：产品页正文出现 "museum display" 但没链到 `/en/industries/museum-art-gallery`。

### 5. 锚文本重复
```bash
curl -s "https://www.maxcustomacrylics.com/en/products/acrylic-jewelry-box" \
  | grep -oE '>[^<]{3,40}</a>' | sort | uniq -c | sort -rn | head -15
```
同一目标被不同锚文本指向 = 锚文本多样性机会。

### 6. 缺失的分类页入链
105 个产品里，只有 4 个出现在 `ProductRelated`（同分类前 4）。其余 101 个产品**没有任何页面内链指向它们**（只靠 sitemap）。

→ 这是最大的单一内链缺口：每个产品页应链向所属分类页，让全部产品进入分类页的 PageRank 池。

## 输出格式

```
## 内链机会 — <页面或范围>

### 机会 1：<一句话描述>
| 项 | 内容 |
|---|---|
| 来源页 | /en/materials |
| 目标页 | /en/services/laser-cutting |
| 锚文本 | acrylic laser cutting |
| 位置 | 材料页正文，"Acrylic is ideally cut by..."段落之后 |
| 理由 | 材料页 698 词但只链 /contact，是内容孤岛 |
| 风险 | 低 |
| 影响 | 工艺页获得内链权重 + 语义关联强化 |

### 优先级汇总
| 优先级 | 机会 | 影响面 |
```

## 记录

每条机会同步登记到 `internal-link-approved.md`「待批准」区（编号 P-0xx）。用户批准后移到「已批准」区并可执行。
