import datetime as dt
import io
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))

import daily_ops


class DailyOpsTests(unittest.TestCase):
    def test_compute_pnl_empty_ledger(self):
        ledger = {"transactions": []}
        pnl = daily_ops.compute_pnl(ledger)
        self.assertEqual(pnl["paid_orders"], 0)
        self.assertEqual(pnl["revenue_usd"], 0.0)
        self.assertEqual(pnl["net_profit_usd"], 0.0)
        self.assertEqual(pnl["gross_margin_pct"], 0.0)

    def test_compute_pnl_with_sales_fees_and_expenses(self):
        ledger = {
            "transactions": [
                {"id": "ls-1", "type": "revenue", "amount_usd": 29.0, "fee_usd": 1.95},
                {"id": "ls-2", "type": "revenue", "amount_usd": 29.0, "fee_usd": 1.95},
                {"id": "exp-1", "type": "expense", "amount_usd": 10.0, "fee_usd": 0.0},
            ]
        }
        pnl = daily_ops.compute_pnl(ledger)
        self.assertEqual(pnl["paid_orders"], 2)
        self.assertEqual(pnl["revenue_usd"], 58.0)
        self.assertEqual(pnl["fees_usd"], 3.9)
        self.assertEqual(pnl["expenses_usd"], 10.0)
        self.assertEqual(pnl["net_profit_usd"], 44.1)
        self.assertEqual(pnl["gross_margin_pct"], 76.0)

    def test_ingest_transactions_is_idempotent(self):
        ledger = {"transactions": [{"id": "ls-100", "type": "revenue", "amount_usd": 29.0}]}
        incoming = [
            {"id": "ls-100", "type": "revenue", "amount_usd": 29.0},
            {"id": "ls-101", "type": "revenue", "amount_usd": 29.0},
        ]
        added = daily_ops.ingest_transactions(ledger, incoming)
        self.assertEqual(added, 1)
        self.assertEqual(len(ledger["transactions"]), 2)

    def test_evaluate_alerts_triggers_kill_gate_and_downtime(self):
        ledger = {
            "started_at": "2026-11-01",
            "monthly_budget_cap_usd": 0.0,
            "validation_gate": {"kill_if_zero_sales_after_days": 30},
        }
        pnl = {"paid_orders": 0, "expenses_usd": 5.0}
        site = {"configured": True, "ok": False, "status": 503, "error": "Service Unavailable"}
        checkout = {"configured": True, "ok": True, "status": 200, "error": None}
        alerts = daily_ops.evaluate_alerts(
            ledger, pnl, site, checkout, today=dt.date(2026, 12, 15)
        )
        self.assertTrue(any("CRITICAL" in a for a in alerts))
        self.assertTrue(any("VALIDATION_GATE" in a for a in alerts))
        self.assertTrue(any("BUDGET_EXCEEDED" in a for a in alerts))

    def test_fetch_creem_transactions_filters_paid_and_ingests(self):
        fake_payload = {
            "items": [
                {
                    "id": "tx_001",
                    "status": "paid",
                    "amount_paid": 2900,
                    "fee": 150,
                    "created_at": 1766620800,
                    "product": {"name": "ScrubSheet Pro Lifetime"},
                },
                {
                    "id": "tx_002",
                    "status": "refunded",
                    "amount_paid": 2900,
                    "fee": 0,
                    "created_at": 1766620800,
                },
            ]
        }
        fake_resp = mock.MagicMock()
        fake_resp.read.return_value = json.dumps(fake_payload).encode("utf-8")
        fake_resp.__enter__.return_value = fake_resp
        with mock.patch("urllib.request.urlopen", return_value=fake_resp) as mocked:
            orders = daily_ops.fetch_creem_transactions("creem_test_abc")
            req_arg = mocked.call_args[0][0]
            self.assertIn("test-api.creem.io", req_arg.full_url)
            self.assertEqual(req_arg.get_header("X-api-key"), "creem_test_abc")
        self.assertEqual(len(orders), 1)
        self.assertEqual(orders[0]["id"], "creem-tx_001")
        self.assertEqual(orders[0]["amount_usd"], 29.0)
        self.assertEqual(orders[0]["fee_usd"], 1.5)
        self.assertEqual(orders[0]["source"], "creem")

        ledger = {"transactions": []}
        self.assertEqual(daily_ops.ingest_transactions(ledger, orders), 1)
        self.assertEqual(daily_ops.ingest_transactions(ledger, orders), 0)

    def test_format_report_includes_self_analytics_traffic(self):
        ledger = {"project": "ScrubSheet"}
        pnl = {
            "paid_orders": 0,
            "revenue_usd": 0.0,
            "fees_usd": 0.0,
            "expenses_usd": 0.69,
            "net_profit_usd": -0.69,
            "gross_margin_pct": 0.0,
        }
        traffic = {
            "total_views": 42,
            "daily": {"2026-12-26": 17},
            "events": {"checkout-click": 5, "promo-copy": 8},
        }
        report = daily_ops.format_report(
            ledger,
            pnl,
            {"configured": False, "ok": True},
            {"configured": False, "ok": True},
            0,
            [],
            "2026-12-26",
            traffic=traffic,
        )
        self.assertIn("Traffic (Self-Hosted Analytics)", report)
        self.assertIn("42", report)
        self.assertIn("17", report)
        self.assertIn("5", report)

    def test_format_report_contains_key_sections(self):
        ledger = {"project": "ScrubSheet"}
        pnl = {
            "paid_orders": 1,
            "revenue_usd": 29.0,
            "fees_usd": 1.95,
            "expenses_usd": 0.0,
            "net_profit_usd": 27.05,
            "gross_margin_pct": 93.3,
        }
        report = daily_ops.format_report(
            ledger,
            pnl,
            {"configured": False, "ok": True},
            {"configured": False, "ok": True},
            1,
            [],
            "2026-12-25",
        )
        self.assertIn("ScrubSheet Daily Ops Report", report)
        self.assertIn("$27.05", report)
        self.assertIn("All-Time", report)


if __name__ == "__main__":
    unittest.main()
