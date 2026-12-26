# ScrubSheet — Organic Launch Kit (Zero Ad Spend)

Live URL: **https://scrubsheet.bond**
All posts below follow community norms: transparent, value-first, zero fake reviews, zero spam.

---

## 1. Hacker News — `Show HN`
**Title:** `Show HN: ScrubSheet – Client-side PII & secret scrubber with reversible AI tokens`

**Body:**
> I built ScrubSheet because I kept needing to paste billing CSVs and debug logs into LLMs, without sending real customer emails, cards, or API keys to another cloud service.
>
> Instead of naive `[REDACTED]` replacements (which break grouping and repeat-buyer analysis), it replaces matches with deterministic tokens (`<<EMAIL_001>>`, `<<CARD_001>>`, `<<API_KEY_001>>`) and builds a local Vault Map so you can restore the AI's output back to real values in your browser.
>
> Technical highlights:
> - 100% static client-side React + TypeScript (zero backend; check DevTools Network tab)
> - Luhn validation for credit cards and ISO 7064 MOD 11-2 checksum for China 18-digit IDs to avoid false positives on order IDs
> - RFC-4180 CSV/TSV parser + JSON array support + API key detection (OpenAI, GitHub, AWS, Stripe, Slack, JWT, Bearer)
>
> Free for up to 50 rows with partial mask/redact exports; one-time $29 Pro license (first 10 buyers: $9 with code `FIRST10`) unlocks unlimited rows, full token restore, Vault Map `.json` export, and custom regex rules.
>
> Live: https://scrubsheet.bond
> Happy to hear feedback on false positives or rule types you'd want added.

---

## 2. Reddit (`r/ChatGPT`, `r/privacy`, `r/dataengineering`)
**Title:** `I made a browser-only CSV & log anonymizer so you can analyze real data with ChatGPT without leaking PII`

**Body:**
> Before pasting a CSV or error log into an AI chat, I got tired of manually finding/replacing emails, phone numbers, and API keys.
>
> ScrubSheet runs 100% inside your browser tab (no uploads, no backend):
> 1. Drop a CSV, JSON, or `.log` file
> 2. Pick **Reversible Tokens** (`<<EMAIL_001>>`), **Partial Mask** (`a***@acme.com`), or **Full Redact**
> 3. Copy the clean output to ChatGPT/Claude
> 4. Paste the AI response into Tab 2 to restore the original values locally
>
> There's a free tier (500 rows) with no signup required, plus 3 built-in synthetic sample datasets so you can test it immediately: https://scrubsheet.bond

---

## 3. V2EX (`/go/create` / `/go/programmer`)
**标题：** `做了一个纯前端本地 CSV/日志脱敏工具 ScrubSheet，给 AI 分析前一键替换隐私和 API Key（支持可逆还原）`

**正文：**
> 日常把客户表格或线上报错日志贴给 ChatGPT / Claude / DeepSeek 之前，最担心的就是泄露邮箱、手机号、身份证、银行卡和各种 `sk-` / `ghp_` 密钥。
>
> 写了个纯静态本地运行的工具 **ScrubSheet**：
> - **零上传**：打开 F12 → Network 可以自证，不发任何后端请求
> - **可逆令牌**：同一邮箱/卡号统一替换成 `<<EMAIL_001>>`，保留重复关联关系，AI 分析完还能在本地一键还原
> - **减少误报**：银行卡内置 Luhn 校验，中国 18 位身份证内置国标 MOD 11-2 校验位与生日验证
> - **开箱即用**：内置 3 份模拟数据集（SaaS 账单、API 日志、中英文人事表）
>
> 地址：https://scrubsheet.bond
> 免费版支持 50 行内全部内置规则与掩码/隐去导出；Pro 买断解锁不限行数、完整可逆还原、导出映射字典与自定义正则（首发前 10 位用折扣码 `FIRST10` 立减 $20，仅 $9）。欢迎提规则建议！

---

## 4. X / Twitter Launch Thread
1. Stop pasting raw customer CSVs and `sk-` keys into ChatGPT. I built **ScrubSheet** — a 100% browser-side PII & secret scrubber with reversible tokens. Zero backend. Zero uploads. https://scrubsheet.bond
2. Naive redaction breaks AI analysis (`[REDACTED]` hides repeat customers). Deterministic tokens (`<<EMAIL_001>>`) keep joins & cohort math accurate — then restore locally in Tab 2.
3. Built-in Luhn card checks + API key detection (OpenAI, GitHub, AWS, Stripe, JWT, Bearer) + RFC-4180 CSV/JSON hygiene. Open DevTools → Network to verify 0 KB leaves your tab.

---

## 5. Product Hunt
- **Name:** `ScrubSheet`
- **Tagline:** `Scrub PII & API keys in your browser before pasting into AI`
- **Description:** `100% client-side CSV, JSON, and debug log anonymizer with deterministic reversible tokens. Zero backend, zero uploads — verify 0 KB leaves your browser in DevTools. Free up to 500 rows; $29 lifetime Pro for unlimited local rows, Vault Map exports, and custom regex.`
- **Maker Comment:**
  > Hey Product Hunt! I built ScrubSheet to solve a daily headache: wanting to analyze customer CSVs and production logs with ChatGPT/Claude without risking real emails, phones, credit cards, or leaked API keys.
  >
  > Everything runs locally in browser memory — no accounts, no cloud storage, no servers touching your files. Unique values map consistently to tokens like `<<EMAIL_001>>`, so AI keeps grouping & cohort math accurate, and Tab 2 restores the AI's response back to real values locally.
  >
  > Try the 3 built-in synthetic sample datasets at https://scrubsheet.bond — I'd love your feedback on new detection rules or formats!

---

## 6. 即刻 / 小红书（中文简短种草版）
**标题：** `给 AI 丢表格/日志前，我做了个数据不出浏览器的脱敏小工具`

**正文：**
> 每次把客户 Excel/CSV 或报错日志发给 ChatGPT / DeepSeek / Claude，总担心把手机号、邮箱、银行卡或 API Key 泄露出去了。
>
> 做了个纯本地浏览器工具 **ScrubSheet**（https://scrubsheet.bond）：
> - 打开 F12 网络面板就能验证：**0 KB 上传，数据完全不出浏览器**
> - 支持 **可逆令牌**：把邮箱/卡号替换成 `<<EMAIL_001>>`，让 AI 正常做分析统计，分析完再贴回来一键还原
> - 内置 **7 大规则**（邮箱 / 手机号 / Luhn 校验银行卡 / 18 位身份证国标校验 / IP / 各类 API 密钥），还支持去重、删空行、隐藏指定列
> - 免费版免登录直接用（500 行内），内置 3 份模拟数据可一键体验。
