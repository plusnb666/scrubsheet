#!/usr/bin/env python3
"""
ScrubSheet Official-API Auto-Publisher & IndexNow Submitter (Zero External Dependencies)

Supports ToS-compliant official APIs only (never scrapes or spams forums):
- IndexNow (Bing / Yandex instant URL indexing — zero account required)
- Dev.to Official API (DEVTO_API_KEY)
- Hashnode Official GraphQL API (HASHNODE_API_KEY + HASHNODE_PUB_ID)
- Bluesky ATProto Official API (BSKY_HANDLE + BSKY_APP_PASSWORD)
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_QUEUE = ROOT / "ops" / "content_queue.json"
URL_RE = re.compile(r"https?://[^\s]+")


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def _post_json(url: str, payload: dict[str, Any], headers: dict[str, str] | None = None) -> tuple[int, dict[str, Any]]:
    req_headers = {"Content-Type": "application/json", "Accept": "application/json", "User-Agent": "ScrubSheet-AutoPublish/1.0"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=req_headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        status = int(resp.getcode() or 0)
        raw = resp.read().decode("utf-8").strip()
        return status, (json.loads(raw) if raw else {})


def ping_indexnow(host: str, key: str, urls: list[str]) -> dict[str, Any]:
    payload = {
        "host": host,
        "key": key,
        "keyLocation": f"https://{host}/{key}.txt",
        "urlList": urls,
    }
    status, _ = _post_json("https://api.indexnow.org/indexnow", payload)
    return {"ok": 200 <= status < 300, "status": status, "urls_count": len(urls)}


def publish_to_devto(api_key: str, article: dict[str, Any]) -> str:
    payload = {
        "article": {
            "title": article["title"],
            "body_markdown": article["body_markdown"],
            "published": True,
            "tags": article.get("tags", [])[:4],
            "canonical_url": article.get("canonical_url"),
        }
    }
    _, data = _post_json("https://dev.to/api/articles", payload, headers={"api-key": api_key})
    return str(data.get("url") or "published")


def publish_to_hashnode(api_key: str, pub_id: str, article: dict[str, Any]) -> str:
    mutation = """
    mutation PublishPost($input: PublishPostInput!) {
      publishPost(input: $input) {
        post { url }
      }
    }
    """
    payload = {
        "query": mutation,
        "variables": {
            "input": {
                "title": article["title"],
                "contentMarkdown": article["body_markdown"],
                "publicationId": pub_id,
                "originalArticleURL": article.get("canonical_url"),
                "tags": [{"name": t, "slug": t} for t in article.get("tags", [])[:5]],
            }
        },
    }
    _, data = _post_json("https://gql.hashnode.com", payload, headers={"Authorization": api_key})
    return str(data.get("data", {}).get("publishPost", {}).get("post", {}).get("url") or "published")


def build_bluesky_facets(text: str) -> list[dict[str, Any]]:
    facets: list[dict[str, Any]] = []
    for match in URL_RE.finditer(text):
        url = match.group(0).rstrip(".,);")
        start_byte = len(text[: match.start()].encode("utf-8"))
        end_byte = start_byte + len(url.encode("utf-8"))
        facets.append(
            {
                "index": {"byteStart": start_byte, "byteEnd": end_byte},
                "features": [{"$type": "app.bsky.richtext.facet#link", "uri": url}],
            }
        )
    return facets


def publish_to_bluesky(handle: str, app_password: str, post: dict[str, Any]) -> str:
    _, session = _post_json(
        "https://bsky.social/xrpc/com.atproto.server.createSession",
        {"identifier": handle, "password": app_password},
    )
    access_jwt = session["accessJwt"]
    did = session["did"]
    text = post["text"]
    record: dict[str, Any] = {
        "$type": "app.bsky.feed.post",
        "text": text,
        "createdAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    facets = build_bluesky_facets(text)
    if facets:
        record["facets"] = facets
    _, data = _post_json(
        "https://bsky.social/xrpc/com.atproto.repo.createRecord",
        {"repo": did, "collection": "app.bsky.feed.post", "record": record},
        headers={"Authorization": f"Bearer {access_jwt}"},
    )
    return str(data.get("uri") or "published")


def run_publisher(args: argparse.Namespace) -> int:
    queue_path = Path(args.queue)
    queue = load_json(queue_path)
    today = dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z")
    actions: list[str] = []
    changed = False

    host = queue.get("host", "scrubsheet.bond")
    indexnow_key = queue.get("indexnow_key", "")
    sitemap_urls = queue.get("sitemap_urls", [])

    # 1. IndexNow instant search-engine indexing (zero account required)
    if indexnow_key and sitemap_urls:
        if args.dry_run:
            actions.append(f"[DRY-RUN] IndexNow would submit {len(sitemap_urls)} URLs for {host}")
        else:
            try:
                res = ping_indexnow(host, indexnow_key, sitemap_urls)
                actions.append(f"[OK] IndexNow submitted {res['urls_count']} URLs (HTTP {res['status']})")
            except Exception as exc:
                actions.append(f"[WARN] IndexNow failed: {exc}")
                print(f"[warn] IndexNow failed: {exc}", file=sys.stderr)

    if args.indexnow_only:
        for line in actions:
            print(line)
        return 0

    # 2. Dev.to official API (at most 1 article per run)
    devto_key = os.environ.get("DEVTO_API_KEY", "").strip()
    if devto_key:
        for art in queue.get("articles", []):
            ch = art.setdefault("published_channels", {})
            if "devto" in ch:
                continue
            if args.dry_run:
                actions.append(f"[DRY-RUN] Dev.to would publish: {art['title']}")
            else:
                try:
                    url = publish_to_devto(devto_key, art)
                    ch["devto"] = {"url": url, "at": today}
                    changed = True
                    actions.append(f"[OK] Dev.to published: {url}")
                except Exception as exc:
                    actions.append(f"[WARN] Dev.to publish failed: {exc}")
                    print(f"[warn] Dev.to failed: {exc}", file=sys.stderr)
            break
    else:
        actions.append("[SKIP] Dev.to: DEVTO_API_KEY not configured")

    # 3. Hashnode official GraphQL API (at most 1 article per run)
    hn_key = os.environ.get("HASHNODE_API_KEY", "").strip()
    hn_pub = os.environ.get("HASHNODE_PUB_ID", "").strip()
    if hn_key and hn_pub:
        for art in queue.get("articles", []):
            ch = art.setdefault("published_channels", {})
            if "hashnode" in ch:
                continue
            if args.dry_run:
                actions.append(f"[DRY-RUN] Hashnode would publish: {art['title']}")
            else:
                try:
                    url = publish_to_hashnode(hn_key, hn_pub, art)
                    ch["hashnode"] = {"url": url, "at": today}
                    changed = True
                    actions.append(f"[OK] Hashnode published: {url}")
                except Exception as exc:
                    actions.append(f"[WARN] Hashnode publish failed: {exc}")
                    print(f"[warn] Hashnode failed: {exc}", file=sys.stderr)
            break
    else:
        actions.append("[SKIP] Hashnode: HASHNODE_API_KEY / HASHNODE_PUB_ID not configured")

    # 4. Bluesky ATProto official API (at most 1 post per run)
    bsky_handle = os.environ.get("BSKY_HANDLE", "").strip()
    bsky_pass = os.environ.get("BSKY_APP_PASSWORD", "").strip()
    if bsky_handle and bsky_pass:
        for post in queue.get("social_posts", []):
            ch = post.setdefault("published_channels", {})
            if "bluesky" in ch:
                continue
            if args.dry_run:
                actions.append(f"[DRY-RUN] Bluesky would post: {post['id']}")
            else:
                try:
                    uri = publish_to_bluesky(bsky_handle, bsky_pass, post)
                    ch["bluesky"] = {"uri": uri, "at": today}
                    changed = True
                    actions.append(f"[OK] Bluesky posted: {uri}")
                except Exception as exc:
                    actions.append(f"[WARN] Bluesky post failed: {exc}")
                    print(f"[warn] Bluesky failed: {exc}", file=sys.stderr)
            break
    else:
        actions.append("[SKIP] Bluesky: BSKY_HANDLE / BSKY_APP_PASSWORD not configured")

    if changed and not args.dry_run and args.update_queue:
        save_json(queue_path, queue)

    print("# ScrubSheet Auto-Marketing Report\n")
    for line in actions:
        print(f"- {line}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="ScrubSheet Official-API Auto-Publisher")
    parser.add_argument("--queue", default=str(DEFAULT_QUEUE), help="Path to content_queue.json")
    parser.add_argument("--dry-run", action="store_true", help="Do not make HTTP calls or modify queue")
    parser.add_argument("--indexnow-only", action="store_true", help="Only ping IndexNow")
    parser.add_argument("--update-queue", action="store_true", help="Save published status back to queue")
    args = parser.parse_args()
    return run_publisher(args)


if __name__ == "__main__":
    raise SystemExit(main())
