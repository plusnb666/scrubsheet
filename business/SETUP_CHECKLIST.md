# ScrubSheet — Go-Live Setup Checklist

Only these minimal steps require human approval/accounts (everything else is automated):

## 1. Deploy Free Live Site (GitHub Pages — $0)
1. Approve pushing this repository to GitHub (e.g. `https://github.com/plusnb666/scrubsheet`).
2. In GitHub repo **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Every push to `main` automatically runs tests, builds `app/dist`, and deploys live.

## 2. Connect Payment & Automated License Keys (Lemon Squeezy — Recommended)
1. Register a free account at [lemonsqueezy.com](https://www.lemonsqueezy.com) (0 monthly fee; ~5% + $0.50 per sale, handles global VAT/sales tax automatically as Merchant of Record).
2. Create a product: **ScrubSheet Pro Lifetime** — One-time payment `$29`.
3. Enable **License Keys** inside the product settings.
4. Copy your **Checkout URL** (e.g. `https://yourstore.lemonsqueezy.com/buy/...`), **Store ID**, and generate a read-only **API Key** for order syncing.

*(Alternative: Gumroad — 10% + $0.50 per direct sale. Copy your Product ID, Checkout URL, and Access Token.)*

## 3. Add Repository Variables & Secrets
In GitHub repo **Settings → Secrets and variables → Actions**:

**Variables (non-secret):**
- `VITE_PAYMENT_PROVIDER` = `lemonsqueezy` (or `gumroad`)
- `VITE_CHECKOUT_URL` = your live checkout link
- `VITE_LEMON_STORE_ID` = your store ID (if Lemon Squeezy)
- `VITE_GUMROAD_PRODUCT_ID` = your product ID (if Gumroad)
- `VITE_CN_CHECKOUT_URL` = optional domestic payment link (e.g. 爱发电 / 面包多)
- `VITE_SUPPORT_EMAIL` = your public support email
- `SITE_URL` = `https://plusnb666.github.io/scrubsheet/` (or your custom domain)

**Secrets (encrypted):**
- `LEMONSQUEEZY_API_KEY` = read-only API key (for daily P&L sync in `daily-ops.yml`)
- *(or `GUMROAD_ACCESS_TOKEN` if using Gumroad)*

## 4. Trigger First Live Check
Re-run the **Build & Deploy** workflow so your checkout URL is baked into the static bundle, and trigger **Daily Business Ops Check** manually once to verify green status.
