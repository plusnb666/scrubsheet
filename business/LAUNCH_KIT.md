# ScrubSheet — Organic Launch Kit (Zero Ad Spend)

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
> Free for up to 500 rows with partial mask/redact exports; one-time $29 Pro license unlocks unlimited rows, Vault Map `.json` export, and custom regex rules.
>
> Live: `[YOUR_SITE_URL]`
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
> There's a free tier (500 rows) with no signup required, plus 3 built-in synthetic sample datasets so you can test it immediately: `[YOUR_SITE_URL]`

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
> 地址：`[YOUR_SITE_URL]`
> 免费版支持 500 行内全部内置规则与掩码/隐去导出；Pro 买断解锁不限行数、导出映射字典与自定义正则。欢迎提规则建议！

---

## 4. X / Twitter Launch Thread
1. Stop pasting raw customer CSVs and `sk-` keys into ChatGPT. I built **ScrubSheet** — a 100% browser-side PII & secret scrubber with reversible tokens. Zero backend. Zero uploads. `[YOUR_SITE_URL]`
2. Naive redaction breaks AI analysis (`[REDACTED]` hides repeat customers). Deterministic tokens (`<<EMAIL_001>>`) keep joins & cohort math accurate — then restore locally in Tab 2.
3. Built-in Luhn card checks + API key detection (OpenAI, GitHub, AWS, Stripe, JWT, Bearer) + RFC-4180 CSV/JSON hygiene. Open DevTools → Network to verify 0 KB leaves your tab.
