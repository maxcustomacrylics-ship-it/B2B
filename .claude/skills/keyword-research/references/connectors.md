# Connectors（本地适配版）

> 上游 `keyword-research` 引用了 `../../../CONNECTORS.md`（插件根目录外），
> 本项目不存在该文件。本文件是**本项目的实际连接器清单**，
> 只记录本仓库里真实存在、真实可调的工具。**未列出的工具一律按"未接入"处理。**

## 状态总表

| 工具 / 连接器 | 能做什么 | 状态 | 证据来源 |
|---|---|---|---|
| `Bash` + `curl` | 抓公开页面、sitemap、robots.txt | ✅ 可用 | 已实测 |
| `Python 3.12`（标准库 urllib） | 跑本 skill 的采集脚本 | ✅ 可用 | `python --version` |
| `scripts/connectors/suggest.py` | Autocomplete 免费挖词（Google 优先，Bing 降级） | ✅ 可用 | 本地适配版，已实测 |
| `WebSearch` | 免费网页搜索，定位竞品与竞品页面 | ✅ 可用 | 已实测 |
| `WebFetch` | 读取网页正文 | ⚠️ 见下方说明 | 需在会话中确认可用性 |
| Bing Autocomplete (`api.bing.com/osjson.aspx`) | 词根扩展 | ✅ 可用 | 需带 `querytype=form`，否则 204 空响应 |
| Google Autocomplete (`suggestqueries.google.com`) | 词根扩展（按市场隔离） | ❌ **本环境不可用** | DNS 被拦截，连接返回 000 |
| Google SERP / Related Searches / PAA | 意图与竞品位次 | ❌ **本环境不可用** | `www.google.com` DNS 解析到非 Google IP |
| Bing SERP 网页版 | 搜索结果 | ⚠️ **地理错配** | 重定向到 `cn.bing.com`，返回中文结果，英文商业查询被稀释 |
| Wikipedia Pageviews API | 关注度代理指标 | ❌ **本环境不可用** | DNS 拦截，连接返回 000 |
| Google Trends | 趋势 | ❌ **本环境不可用** | DNS 拦截，连接返回 000 |
| Ahrefs / Semrush / DataForSEO / SerpApi | 搜索量 / KD / CPC | ❌ **未接入，且不得使用付费 API** | — |
| Google Search Console | 真实查询与排名数据 | ❌ 未接入（用户有账号，agent 会话无授权） | — |
| Supabase REST | 产品 / 博客 / 案例数据 | ✅ 应用层可用 | 与 SEO 工具无关 |

## 由此产生的硬性约束

1. **搜索量 / KD / CPC 一律 `Unknown`。** 没有任何已接入的工具能提供它们，
   也不允许用付费 API 补。所有相关字段写 `Unknown`。
2. **SERP 位次一律 `Unknown`**，除非本次会话通过 `WebSearch` 实际看到并能复现。
   本环境 Google SERP 不可用，Bing SERP 地理错配，两者都不足以支撑"第几名"的断言。
3. **Bing Autocomplete 不按市场隔离** —— 实测 `market=en-us/en-gb/en-ca/en-au`
   对同一 query 返回完全相同的建议列表。因此**不能**用 Bing 的 `market` 参数
   声称"这是英国市场特有的词"。分市场数据集只能靠：
   - 该市场专有的词根/场景（美式 vs 英式用词、场景差异），来自竞品站点本身；或
   - 显式标注为"多市场通用，来源未按市场隔离"。
4. `WebSearch` 是本环境唯一可用的"搜索引擎"通道，但它返回的是检索式摘要，
   **不是**结构化 SERP。因此从它得到的排名、量级、位次一律不写进报告的数字字段。
5. 关注度代理（Wikipedia Pageviews）不可用 → 没有趋势/季节性依据，
   相关结论一律写 `Unknown`，不得用"推测热度"代替。

## 采集礼仪（沿用本项目规则）

- 遵守 robots.txt；`Disallow` 的路径不抓。
- 单站请求间隔 ≥1 秒；单次会话对同一站点不超过 200 个页面。
- 只抓公开页面，不尝试登录、不过付费墙、不做高频压测。
- 每条证据记录抓取日期；SERP 观察当天有效，过期即失效。
