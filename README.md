# ScrubSheet — Autonomous Zero-Backend Commercial System

A complete, revenue-ready commercial system built inside `d:\my_projects\money_maker`:

- **`app/`** — Production React 19 + TypeScript + Tailwind v4 + Vite 6 web app (`ScrubSheet`). 100% client-side PII/secret scrubber & reversible LLM anonymizer (bilingual EN/中文).
- **`ops/`** — Automated Business OS: financial ledger (`ledger.json`), KPI snapshots (`metrics.json`), zero-dependency daily health/P&L sync script (`daily_ops.py`), and `unittest` suite.
- **`.github/workflows/`** — Automated GitHub Pages CI/CD deployment (`deploy.yml`) and daily scheduled ops cron (`daily-ops.yml`).
- **`business/`** — Unit economics & validation gates (`BUSINESS_PLAN.md`), organic launch kit (`LAUNCH_KIT.md`), and minimal go-live checklist (`SETUP_CHECKLIST.md`).

## Quick Local Commands

```powershell
# Run app unit tests, typecheck, and production build
cd app
npm test
npm run typecheck
npm run build

# Run app locally
npm run dev

# Run ops tests & dry-run report
cd ..
python -m unittest ops/test_daily_ops.py -v
python ops/daily_ops.py --dry-run
```
