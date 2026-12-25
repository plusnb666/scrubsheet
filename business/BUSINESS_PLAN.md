# ScrubSheet — Business Plan & Unit Economics

## 1. Product Thesis
**ScrubSheet** is a 100% client-side (zero-backend) CSV, JSON, and log PII scrubber with **deterministic reversible tokenization**. Users scrub emails, phones, Luhn-verified credit cards, SSNs, China 18-digit Resident IDs, IPv4 addresses, and API keys before pasting data into ChatGPT/Claude/DeepSeek — then restore the AI's output back to real values locally.

## 2. Why Zero-Backend Wins
- **Infrastructure cost**: `$0.00 / month` on GitHub Pages or Cloudflare Pages.
- **Data breach liability**: Effectively zero — customer files never leave their browser memory.
- **Gross margin**: `~93%` on Lemon Squeezy (`5% + $0.50`) or `~88%` on Gumroad (`10% + $0.50`) direct sales.
- **Maintenance**: No database migrations, no server crashes, no scaling bills.

## 3. Pricing Strategy
| Tier | Price | Target User | What Converts |
| :--- | :--- | :--- | :--- |
| **Free** | `$0` forever | First-time testers, small logs | Up to 500 rows, all 7 PII rules, Mask & Redact exports |
| **Pro Lifetime (Early Bird)** | **`$29`** / **¥99** (reg. `$49`) | Analysts, founders, devs, agencies | Unlimited local rows, Vault Map `.json` export for round-trip restore, custom regex builder |

## 4. Break-Even & Revenue Targets
- **Monthly fixed cost**: `$0` (using free GitHub Pages hosting + free MoR merchant account).
- **Net profit per $29 sale (Lemon Squeezy)**: `~$27.05`.
- **Break-even**: **1 sale** (even after buying an optional `$10/yr` domain).
- **30-day validation target**: `500+` unique visitors, `5+` paid orders (`~$135+` net profit).
- **90-day target**: `30–50` paid orders/month (`~$810–$1,350/mo` net profit).

## 5. Strict Validation & Kill Criteria
Tracked automatically in `ops/ledger.json` via `ops/daily_ops.py`:
- **Day 14 checkpoint**: If `<100` visitors after organic launch posts, rewrite hero headline & SEO landing pages targeting higher-intent long-tail keywords.
- **Day 30 kill gate**: If `0` paid orders after `500+` qualified visits, stop spending effort on ScrubSheet and pivot to Candidate #2 (Browser-Side Invoice/Quote PDF Generator or AI Prompt/Workflow Pack).
- **Budget discipline**: Monthly operating budget cap is locked at `$0.00` until real revenue verifies demand.

## 6. Candidate Comparison (Why ScrubSheet Won)
1. **ScrubSheet (Selected — Built First)**: Lowest risk, `$0` cost, acute daily pain ("pasting sensitive CSVs/logs into ChatGPT"), instant DevTools-verifiable trust, high global + CN demand.
2. **Local-First Freelancer Invoice PDF Studio**: Strong pain, higher competition from Wave/Stripe free invoicing.
3. **Developer Boilerplate / Starter Kit**: Higher ticket (`$99–$199`), slower build and harder to verify trust without an existing brand.
