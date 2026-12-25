import argparse
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))

import auto_publish


class AutoPublishTests(unittest.TestCase):
    def test_build_bluesky_facets_utf8_offsets(self):
        text = "试试 ScrubSheet: https://scrubsheet.bond"
        facets = auto_publish.build_bluesky_facets(text)
        self.assertEqual(len(facets), 1)
        idx = facets[0]["index"]
        raw = text.encode("utf-8")
        self.assertEqual(
            raw[idx["byteStart"] : idx["byteEnd"]].decode("utf-8"),
            "https://scrubsheet.bond",
        )

    def test_ping_indexnow_payload(self):
        with mock.patch.object(auto_publish, "_post_json", return_value=(202, {})) as mocked:
            res = auto_publish.ping_indexnow("scrubsheet.bond", "abc123", ["https://scrubsheet.bond/"])
        self.assertTrue(res["ok"])
        self.assertEqual(res["status"], 202)
        sent_url, sent_payload = mocked.call_args[0][0], mocked.call_args[0][1]
        self.assertEqual(sent_url, "https://api.indexnow.org/indexnow")
        self.assertEqual(sent_payload["keyLocation"], "https://scrubsheet.bond/abc123.txt")
        self.assertEqual(sent_payload["urlList"], ["https://scrubsheet.bond/"])

    def test_dry_run_does_not_call_http_or_mutate_queue(self):
        with tempfile.TemporaryDirectory() as tmp:
            q_path = Path(tmp) / "queue.json"
            original = {
                "host": "scrubsheet.bond",
                "indexnow_key": "k1",
                "sitemap_urls": ["https://scrubsheet.bond/"],
                "articles": [{"id": "a1", "title": "T1", "body_markdown": "B", "published_channels": {}}],
                "social_posts": [],
            }
            q_path.write_text(json.dumps(original), encoding="utf-8")
            args = argparse.Namespace(queue=str(q_path), dry_run=True, indexnow_only=False, update_queue=True)
            with mock.patch.object(auto_publish, "_post_json") as mocked:
                code = auto_publish.run_publisher(args)
            self.assertEqual(code, 0)
            mocked.assert_not_called()
            after = json.loads(q_path.read_text(encoding="utf-8"))
            self.assertEqual(after["articles"][0]["published_channels"], {})

    def test_devto_publish_is_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp:
            q_path = Path(tmp) / "queue.json"
            original = {
                "host": "scrubsheet.bond",
                "indexnow_key": "",
                "sitemap_urls": [],
                "articles": [
                    {
                        "id": "a1",
                        "title": "Test Article",
                        "body_markdown": "Hello world",
                        "tags": ["privacy", "ai"],
                        "canonical_url": "https://scrubsheet.bond/",
                        "published_channels": {},
                    }
                ],
                "social_posts": [],
            }
            q_path.write_text(json.dumps(original), encoding="utf-8")
            args = argparse.Namespace(queue=str(q_path), dry_run=False, indexnow_only=False, update_queue=True)
            with mock.patch.dict(os.environ, {"DEVTO_API_KEY": "fake_key"}, clear=False):
                with mock.patch.object(
                    auto_publish, "_post_json", return_value=(201, {"url": "https://dev.to/u/test-article"})
                ) as mocked:
                    auto_publish.run_publisher(args)
                    self.assertEqual(mocked.call_count, 1)
                    # Second run must skip already-published article
                    auto_publish.run_publisher(args)
                    self.assertEqual(mocked.call_count, 1)
            after = json.loads(q_path.read_text(encoding="utf-8"))
            self.assertEqual(after["articles"][0]["published_channels"]["devto"]["url"], "https://dev.to/u/test-article")

    def test_bluesky_creates_session_and_posts(self):
        responses = [
            (200, {"accessJwt": "jwt123", "did": "did:plc:abc"}),
            (200, {"uri": "at://did:plc:abc/app.bsky.feed.post/xyz"}),
        ]
        with mock.patch.object(auto_publish, "_post_json", side_effect=responses) as mocked:
            uri = auto_publish.publish_to_bluesky(
                "user.bsky.social",
                "app-pass",
                {"text": "Try ScrubSheet https://scrubsheet.bond"},
            )
        self.assertEqual(uri, "at://did:plc:abc/app.bsky.feed.post/xyz")
        self.assertEqual(mocked.call_count, 2)


if __name__ == "__main__":
    unittest.main()
