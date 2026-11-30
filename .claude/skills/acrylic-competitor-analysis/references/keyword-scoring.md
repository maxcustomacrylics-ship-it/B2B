# 关键词评分规则

评分用于把竞品词池排出落地顺序。**不含搜索量、KD、CPC**（本 skill 不使用付费数据源，也不得编造）。全部为 0–100 分的人工/规则评分，每次评分必须在表里写清依据。

```
Score = 采购价值 (0–30)
      + 意图强度 (0–25)
      + 业务相关性 (0–25)
      + 竞争可切入度 (0–20)
```

## 准入门槛（不满足则不打分）

打分之前，词必须同时满足以下四条。任一不满足，该词不进入评分表：

| 门槛 | 要求 | 不满足时去向 |
|---|---|---|
| 竞品类型 | 来源竞品 `competitor_type` = Manufacturer / Supplier / Distributor，且 `comparable_to_us` ≠ No | 排除出 gap 比对与机会清单（Retailer / Marketplace 只作 SERP 环境参考） |
| 证据可信度 | `evidence_confidence` ≥ `Medium` | 进"待验证"区（§待验证区），补一次抓取后再评 |
| 意图匹配 | `intent_match_result` ∈ MATCH / PARTIAL / NO_PAGE | `MISMATCH` 进"先修页面类型"区，修完再评 |
| 蚕食 | `cannibalization_flag` ∈ NONE / RESOLVED | `RISK` / `HIGH` / `X-MARKET-RISK` 进"蚕食处理"区，处置后再评 |

四类门槛的详细规则见 SKILL.md §1.1（竞品类型）、§4.1（证据档案）、§5.1（意图匹配）、§5.2（蚕食检测）。

### 待验证区（evidence_confidence = Low）

Low 证据的词**不打分**，单独列表：

| 关键词 | 缺什么证据 | 怎么补 | 补完的预期可信度 |
|---|---|---|---|
| | 缺竞品页面 title/H1 实测 | 抓一次该 URL 的 title + H1 | Medium |

不得用推断结论给 Low 证据词凑分。

---

## 维度 1：采购价值（0–30）

衡量这个词带来的是不是"准备下单的 B2B 买家"。

| 分 | 判定 |
|---|---|
| 30 | 对方分类页/服务页主词，且含 manufacturer / supplier / factory / OEM / ODM |
| 26 | 采购意图词，落在对方产品页或应用页上（含 custom / wholesale / bulk / private label） |
| 22 | 采购意图词，但形态是问答/指南（"how to source acrylic display stands"） |
| 15 | 泛品类词带交易修饰但无供应商词（"acrylic boxes bulk"） |
| 8 | 纯信息词、无任何采购信号 |
| 0 | 明显非本行业/非采购语境 |

采购信号词表（命中任一即 ≥22）：manufacturer, supplier, factory, vendor, provider, wholesaler, wholesale, bulk, OEM, ODM, private label, white label, custom, bespoke, made to order, quote, quotation, MOQ, minimum order, lead time, sample, prototype, tooling, B2B, B2B supplier.

---

## 维度 2：意图强度（0–25）

| 意图 | 分 | 说明 |
|---|---|---|
| Transactional | 25 | buy / order / price / quote / for sale |
| Commercial | 20 | best / top / review / alternative / vs |
| Informational（带采购修饰） | 18 | "how to choose an acrylic box supplier" |
| Informational | 8 | what is / how does / meaning |
| Navigational（竞品品牌词） | 3 | 我们不应主动布局的竞品品牌词 |

竞品品牌词（如 `maxcustomacrylics` 之外的同行品牌）打 Navigational 3 分并在备注里写明"不建议布局品牌词"。

---

## 维度 3：业务相关性（0–25）

对照我们的 8 条业务线：

1. Custom Acrylic Products
2. Custom Acrylic Display
3. Acrylic Boxes
4. Acrylic Awards
5. Acrylic Signs
6. Acrylic Furniture
7. Acrylic Fabrication
8. OEM / ODM Acrylic Manufacturing

| 分 | 判定 |
|---|---|
| 25 | 精确命中某条业务线，且我们的产品目录里已有对应产品 |
| 20 | 命中业务线，但我们目前只有部分 SKU（需要扩品） |
| 15 | 相关主题，落在行业页/应用页范畴（不要求我们做该品类） |
| 8 | 泛亚克力相关但偏材料/科普（更适合做博客引流） |
| 0 | 无关（亚克力义齿、亚克力涂料、亚克力面料等跨行业词） |

跨行业歧义词必须人工判别并写进备注。例："acrylic awards" → 奖杯类命中；"acrylic nails" → 跨行业，0 分。

---

## 维度 4：竞争可切入度（0–20）

无 KD 数据，用**可观测代理**判定。每条必须在表里写出代理依据。

| 分 | 判定 |
|---|---|
| 20 | SERP 未被行业垂直站垄断（前 10 里大量通用站/论坛/Reddit），或对方自己的页面并未出现在前 10 |
| 16 | 前 10 里有对方但不在前 3，页面形态与我们可做的形态一致（分类页/服务页） |
| 12 | 前 10 全部是行业垂直站且对方占据前 3 |
| 8 | 前 10 是大型目录/电商平台（Alibaba、Made-in-China 等），我们难占位 |
| 4 | 前 10 已被权威媒体/百科/大品牌占据，形态难复制 |

**实测排名加成/惩罚**：如果本次会话实测到对方（或我们）在这个词上的 SERP 位次，写进备注并调整本维度 ±4（我们已经在前 10 内 → +4；对方独占前 3 且页面是我们做不出的形态 → −4）。

---

## 分级与动作

| 总分 | 级别 | 动作 |
|---|---|---|
| ≥ 75 | P0 | 立即做：新页或改现有薄页，优先排期 |
| 60–74 | P1 | 本季度内做 |
| 45–59 | P2 | 观察 / 只做博客位或加到现有页正文 |
| < 45 | P3 | 不做，或仅作为内链锚文本候选 |

## 排序的二级规则

1. 同分时，**已有可优化页面**优先于新页（改动成本低）。
2. 同分时，采购价值高的优先。
3. 同分时，长尾（词长 ≥ 4 词且含具体规格/场景）优先于大词。

## 特殊加分（±，需写明依据）

| 情形 | 调整 | 依据要求 |
|---|---|---|
| 跨市场核心词（`markets_count` ≥ 3） | 优先级上调一档（P1→P0 等） | 跨市场对比表佐证，不是分数加成 |
| 我们已在该词 SERP 前 10（实测） | 竞争可切入度 +4 | 实测位次 + 市场 + 日期 |
| 对方独占该词 SERP 前 3 且页面形态我们做不出 | 竞争可切入度 −4 | 列出前 3 结果的页面形态 |
| 我们已有对应页但正文极薄（< 300 词） | 采购价值不变，但在机会清单中提到 Batch 1 前 | 实测词数 |
| 目标词与现有 105 个产品页 FAQ 模板化问题重叠 | 蚕食 flag 记 `RISK`，不进 P0/P1 | 指出具体 URL 对 |

## 权重可调

如果用户更关心流量而非询盘，把采购价值权重提到 35、意图强度降到 20。调整要在报告里写明使用的权重版本。
