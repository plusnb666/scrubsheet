#!/usr/bin/env python3
"""
ScrubSheet Daily Autonomous Ops Script (Zero External Dependencies)

- Reads ops/ledger.json and ops/metrics.json
- Optionally checks SITE_URL and CHECKOUT_URL health & latency
- Optionally syncs real paid orders from Lemon Squeezy or Gumroad API (idempotent)
- Computes real P&L (revenue, expenses, net profit, gross margin)
- Evaluates operational alerts & validation kill-switch rules
- Emits a clean Markdown executive report
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LEDGER = ROOT / "ops" / "ledger.json"
DEFAULT_METRICS = ROOT / "ops" / "metrics.json"


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def check_url(url: str, timeout: int = 10) -> dict[str, Any]:
    if not url:
        return {"configured": False, "ok": True, "status": None, "latency_ms": None, "error": None}
    start = time.monotonic()
    req = urllib.request.Request(
        url,
        method="GET",
        headers={"User-Agent": "ScrubSheet-DailyOps/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status = int(resp.getcode() or 0)
            latency_ms = round((time.monotonic() - start) * 1000, 1)
            return {
                "configured": True,
                "ok": 200 <= status < 400,
                "status": status,
                "latency_ms": latency_ms,
                "error": None,
            }
    except urllib.error.HTTPError as exc:
        latency_ms = round((time.monotonic() - start) * 1000, 1)
        return {
            "configured": True,
            "ok": 200 <= exc.code < 400,
            "status": exc.code,
            "latency_ms": latency_ms,
            "error": str(exc.reason),
        }
    except Exception as exc:
        latency_ms = round((time.monotonic() - start) * 1000, 1)
        return {
            "configured": True,
            "ok": False,
            "status": None,
            "latency_ms": latency_ms,
            "error": str(exc),
        }


def fetch_self_analytics(base_url: str, token: str = "") -> dict[str, Any]:
    url = f"{base_url.rstrip('/')}/stats"
    headers = {"Accept": "application/json", "User-Agent": "ScrubSheet-DailyOps/1.0"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_creem_transactions(api_key: str) -> list[dict[str, Any]]:
    base_url = "https://test-api.creem.io/v1" if api_key.startswith("creem_test_") else "https://api.creem.io/v1"
    url = f"{base_url}/transactions/search?page_number=1&page_size=50"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "x-api-key": api_key,
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    orders: list[dict[str, Any]] = []
    for item in payload.get("items", []):
        if item.get("status") != "paid":
            continue
        amount_cents = float(item.get("amount_paid") or item.get("amount") or 0)
        fee_cents = float(item.get("fee") or item.get("platform_fee") or 0)
        raw_created = item.get("created_at")
        if isinstance(raw_created, (int, float)):
            date_str = dt.datetime.fromtimestamp(raw_created / 1000 if raw_created > 1e11 else raw_created, tz=dt.timezone.utc).date().isoformat()
        else:
            date_str = str(raw_created or "")[:10] or dt.date.today().isoformat()
        product_name = (
            item.get("product", {}).get("name")
            if isinstance(item.get("product"), dict)
            else item.get("product_name")
        ) or "ScrubSheet Pro"
        orders.append(
            {
                "id": f"creem-{item.get('id')}",
                "date": date_str,
                "type": "revenue",
                "amount_usd": round(amount_cents / 100.0, 2),
                "fee_usd": round(fee_cents / 100.0, 2),
                "source": "creem",
                "description": product_name,
            }
        )
    return orders


def fetch_lemonsqueezy_orders(api_key: str, store_id: str = "") -> list[dict[str, Any]]:
    url = "https://api.lemonsqueezy.com/v1/orders?page[size]=50"
    if store_id:
        url += f"&filter[store_id]={store_id}"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.api+json",
            "Authorization": f"Bearer {api_key}",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    orders: list[dict[str, Any]] = []
    for item in payload.get("data", []):
        attrs = item.get("attributes", {})
        if attrs.get("status") not in {"paid", "partial_refund"}:
            continue
        total_cents = float(attrs.get("total_usd") or attrs.get("total") or 0)
        fee_cents = float(attrs.get("total_formatted_fee") or 0)
        orders.append(
            {
                "id": f"ls-{item.get('id')}",
                "date": str(attrs.get("created_at", ""))[:10] or dt.date.today().isoformat(),
                "type": "revenue",
                "amount_usd": round(total_cents / 100.0, 2),
                "fee_usd": round(fee_cents / 100.0, 2),
                "source": "lemonsqueezy",
                "description": attrs.get("first_order_item", {}).get("product_name", "ScrubSheet Pro"),
            }
        )
    return orders


def fetch_gumroad_sales(access_token: str) -> list[dict[str, Any]]:
    url = f"https://api.gumroad.com/v2/sales?access_token={access_token}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    orders: list[dict[str, Any]] = []
    for sale in payload.get("sales", []):
        if sale.get("refunded") or sale.get("chargebacked"):
            continue
        price_cents = float(sale.get("price") or 0)
        fee_cents = float(sale.get("gumroad_fee") or 0)
        orders.append(
            {
                "id": f"gr-{sale.get('id')}",
                "date": str(sale.get("created_at", ""))[:10] or dt.date.today().isoformat(),
                "type": "revenue",
                "amount_usd": round(price_cents / 100.0, 2),
                "fee_usd": round(fee_cents / 100.0, 2),
                "source": "gumroad",
                "description": sale.get("product_name", "ScrubSheet Pro"),
            }
        )
    return orders


def ingest_transactions(ledger: dict[str, Any], new_items: list[dict[str, Any]]) -> int:
    txs = ledger.setdefault("transactions", [])
    existing_ids = {t.get("id") for t in txs if t.get("id")}
    added = 0
    for item in new_items:
        tx_id = item.get("id")
        if tx_id and tx_id in existing_ids:
            continue
        txs.append(item)
        if tx_id:
            existing_ids.add(tx_id)
        added += 1
    return added


def compute_pnl(ledger: dict[str, Any]) -> dict[str, Any]:
    revenue = 0.0
    fees = 0.0
    expenses = 0.0
    paid_orders = 0

    for tx in ledger.get("transactions", []):
        tx_type = tx.get("type")
        amount = float(tx.get("amount_usd") or 0.0)
        fee = float(tx.get("fee_usd") or 0.0)
        if tx_type == "revenue":
            revenue += amount
            fees += fee
            paid_orders += 1
        elif tx_type == "expense":
            expenses += amount

    total_costs = fees + expenses
    net_profit = revenue - total_costs
    gross_margin = (net_profit / revenue * 100.0) if revenue > 0 else 0.0

    return {
        "paid_orders": paid_orders,
        "revenue_usd": round(revenue, 2),
        "fees_usd": round(fees, 2),
        "expenses_usd": round(expenses, 2),
        "net_profit_usd": round(net_profit, 2),
        "gross_margin_pct": round(gross_margin, 1),
    }


def evaluate_alerts(
    ledger: dict[str, Any],
    pnl: dict[str, Any],
    site_health: dict[str, Any],
    checkout_health: dict[str, Any],
    today: dt.date | None = None,
) -> list[str]:
    alerts: list[str] = []
    now = today or dt.date.today()

    if site_health.get("configured") and not site_health.get("ok"):
        alerts.append(
            f"CRITICAL: Live site check failed (status={site_health.get('status')}, error={site_health.get('error')})"
        )

    if checkout_health.get("configured") and not checkout_health.get("ok"):
        alerts.append(
            f"CRITICAL: Checkout URL check failed (status={checkout_health.get('status')}, error={checkout_health.get('error')})"
        )

    started_str = ledger.get("started_at")
    gate = ledger.get("validation_gate", {})
    kill_days = int(gate.get("kill_if_zero_sales_after_days", 30))
    if started_str:
        try:
            started_date = dt.date.fromisoformat(started_str)
            age_days = (now - started_date).days
            if age_days >= kill_days and pnl["paid_orders"] == 0:
                alerts.append(
                    f"VALIDATION_GATE: {age_days} days elapsed with 0 paid orders (threshold={kill_days}d). Review positioning or pivot."
                )
        except ValueError:
            pass

    budget_cap = float(ledger.get("monthly_budget_cap_usd") or 0.0)
    if pnl["expenses_usd"] > budget_cap:
        alerts.append(
            f"BUDGET_EXCEEDED: Expenses ${pnl['expenses_usd']:.2f} exceed cap ${budget_cap:.2f}."
        )

    return alerts


def format_report(
    ledger: dict[str, Any],
    pnl: dict[str, Any],
    site_health: dict[str, Any],
    checkout_health: dict[str, Any],
    new_orders_synced: int,
    alerts: list[str],
    date_str: str,
    traffic: dict[str, Any] | None = None,
) -> str:
    def health_line(label: str, h: dict[str, Any]) -> str:
        if not h.get("configured"):
            return f"- **{label}**: Not configured yet"
        state = "OK" if h.get("ok") else "FAIL"
        return f"- **{label}**: {state} (HTTP {h.get('status')}, {h.get('latency_ms')} ms)"

    traffic_block = ""
    if traffic is not None:
        today_views = (traffic.get("daily") or {}).get(date_str, 0)
        checkout_clicks = (traffic.get("events") or {}).get("checkout-click", 0)
        promo_copies = (traffic.get("events") or {}).get("promo-copy", 0)
        traffic_block = f"""
## Traffic (Self-Hosted Analytics)
- **All-Time Views**: {traffic.get('total_views', 0)}
- **Today Views**: {today_views}
- **Checkout Clicks**: {checkout_clicks}
- **Promo Copies**: {promo_copies}
"""

    alert_block = (
        "\n".join(f"- {a}" for a in alerts)
        if alerts
        else "- None (all configured checks healthy)"
    )

    return f"""# {ledger.get('project', 'ScrubSheet')} Daily Ops Report — {date_str}

## Financials (All-Time)
- **Paid Orders**: {pnl['paid_orders']} (+{new_orders_synced} synced today)
- **Gross Revenue**: ${pnl['revenue_usd']:.2f}
- **Processor Fees**: ${pnl['fees_usd']:.2f}
- **Operating Expenses**: ${pnl['expenses_usd']:.2f}
- **Net Profit**: ${pnl['net_profit_usd']:.2f}
- **Gross Margin**: {pnl['gross_margin_pct']:.1f}%
{traffic_block}
## System Health
{health_line('Live Site', site_health)}
{health_line('Checkout URL', checkout_health)}

## Alerts & Action Triggers
{alert_block}
"""


def run_ops(args: argparse.Namespace) -> int:
    ledger_path = Path(args.ledger)
    metrics_path = Path(args.metrics)
    ledger = load_json(ledger_path)
    metrics = load_json(metrics_path) if metrics_path.exists() else {"project": ledger.get("project"), "snapshots": []}

    today_str = dt.date.today().isoformat()
    site_url = args.site_url or os.environ.get("SITE_URL", "").strip()
    checkout_url = args.checkout_url or os.environ.get("CHECKOUT_URL", "").strip()

    site_health = (
        {"configured": bool(site_url), "ok": True, "status": "DRY_RUN", "latency_ms": 0.0, "error": None}
        if args.dry_run
        else check_url(site_url)
    )
    checkout_health = (
        {"configured": bool(checkout_url), "ok": True, "status": "DRY_RUN", "latency_ms": 0.0, "error": None}
        if args.dry_run
        else check_url(checkout_url)
    )

    new_orders_synced = 0
    traffic: dict[str, Any] | None = None
    if not args.dry_run:
        self_stats_url = os.environ.get("SELF_ANALYTICS_URL", "").strip()
        stats_token = os.environ.get("STATS_TOKEN", "").strip()
        if self_stats_url:
            try:
                traffic = fetch_self_analytics(self_stats_url, stats_token)
            except Exception as exc:
                print(f"[warn] Self analytics fetch failed: {exc}", file=sys.stderr)
        creem_key = os.environ.get("CREEM_API_KEY", "").strip()
        ls_key = os.environ.get("LEMONSQUEEZY_API_KEY", "").strip()
        ls_store = os.environ.get("LEMONSQUEEZY_STORE_ID", "").strip()
        gr_token = os.environ.get("GUMROAD_ACCESS_TOKEN", "").strip()
        if creem_key:
            try:
                creem_orders = fetch_creem_transactions(creem_key)
                new_orders_synced += ingest_transactions(ledger, creem_orders)
            except Exception as exc:
                print(f"[warn] Creem sync failed: {exc}", file=sys.stderr)
        if ls_key:
            try:
                orders = fetch_lemonsqueezy_orders(ls_key, ls_store)
                new_orders_synced += ingest_transactions(ledger, orders)
            except Exception as exc:
                print(f"[warn] Lemon Squeezy sync failed: {exc}", file=sys.stderr)
        if gr_token:
            try:
                sales = fetch_gumroad_sales(gr_token)
                new_orders_synced += ingest_transactions(ledger, sales)
            except Exception as exc:
                print(f"[warn] Gumroad sync failed: {exc}", file=sys.stderr)

    pnl = compute_pnl(ledger)
    alerts = evaluate_alerts(ledger, pnl, site_health, checkout_health)
    report = format_report(ledger, pnl, site_health, checkout_health, new_orders_synced, alerts, today_str, traffic=traffic)

    if not args.dry_run and (args.update_metrics or new_orders_synced > 0):
        save_json(ledger_path, ledger)
    if not args.dry_run and args.update_metrics:
        snapshots = metrics.setdefault("snapshots", [])
        snapshots.append(
            {
                "date": today_str,
                "paid_orders": pnl["paid_orders"],
                "revenue_usd": pnl["revenue_usd"],
                "expenses_usd": pnl["expenses_usd"],
                "net_profit_usd": pnl["net_profit_usd"],
                "site_ok": site_health.get("ok"),
                "checkout_ok": checkout_health.get("ok"),
                "alerts_count": len(alerts),
            }
        )
        save_json(metrics_path, metrics)

    if args.write_report:
        out_path = Path(args.write_report)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(report, encoding="utf-8")

    print(report)
    if alerts and args.fail_on_alert:
        return 2
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="ScrubSheet Daily Ops Automation")
    parser.add_argument("--ledger", default=str(DEFAULT_LEDGER), help="Path to ledger.json")
    parser.add_argument("--metrics", default=str(DEFAULT_METRICS), help="Path to metrics.json")
    parser.add_argument("--site-url", default="", help="Live site URL to check")
    parser.add_argument("--checkout-url", default="", help="Checkout URL to check")
    parser.add_argument("--dry-run", action="store_true", help="Skip HTTP calls and file writes")
    parser.add_argument("--update-metrics", action="store_true", help="Append daily snapshot to metrics.json")
    parser.add_argument("--write-report", default="", help="Write Markdown report to file")
    parser.add_argument("--fail-on-alert", action="store_true", help="Exit with code 2 if alerts trigger")
    args = parser.parse_args()
    return run_ops(args)


if __name__ == "__main__":
    raise SystemExit(main())
