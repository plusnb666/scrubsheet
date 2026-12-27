#!/usr/bin/env python3
"""
ScrubSheet Daily Official-API Auto-Publisher & IndexNow Submitter (Zero External Dependencies)

Supports 6 ToS-compliant official APIs only (never scrapes or spams forums):
1. IndexNow (Bing / Yandex instant URL indexing — zero account required)
2. Dev.to Official API (DEVTO_API_KEY)
3. Hashnode Official GraphQL API (HASHNODE_API_KEY + HASHNODE_PUB_ID)
4. Bluesky ATProto Official API (BSKY_HANDLE + BSKY_APP_PASSWORD)
5. Mastodon Official API (MASTODON_INSTANCE + MASTODON_ACCESS_TOKEN)
6. X / Twitter Official API v2 OAuth 1.0a (X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET)
"""

from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import time
import urllib.error
import urllib.parse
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
    req_headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "ScrubSheet-AutoPublish/1.0",
    }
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


def publish_to_mastodon(instance: str, access_token: str, post: dict[str, Any]) -> str:
    host = instance.strip().replace("https://", "").replace("http://", "").rstrip("/")
    url = f"https://{host}/api/v1/statuses"
    _, data = _post_json(
        url,
        {"status": post["text"], "visibility": "public"},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    return str(data.get("url") or data.get("uri") or "published")


def _rfc3986(value: str) -> str:
    return urllib.parse.quote(str(value), safe="~")


def build_oauth1_header(
    method: str,
    url: str,
    api_key: str,
    api_secret: str,
    access_token: str,
    access_secret: str,
    nonce: str | None = None,
    timestamp: str | None = None,
) -> str:
    oauth_params = {
        "oauth_consumer_key": api_key,
        "oauth_nonce": nonce or secrets.token_hex(16),
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": timestamp or str(int(time.time())),
        "oauth_token": access_token,
        "oauth_version": "1.0",
    }
    sorted_params = "&".join(f"{_rfc3986(k)}={_rfc3986(v)}" for k, v in sorted(oauth_params.items()))
    base_string = "&".join([method.upper(), _rfc3986(url), _rfc3986(sorted_params)])
    signing_key = f"{_rfc3986(api_secret)}&{_rfc3986(access_secret)}"
    digest = hmac.new(signing_key.encode("utf-8"), base_string.encode("utf-8"), hashlib.sha1).digest()
    oauth_params["oauth_signature"] = base64.b64encode(digest).decode("utf-8")
    header_fields = ", ".join(f'{_rfc3986(k)}="{_rfc3986(v)}"' for k, v in sorted(oauth_params.items()))
    return f"OAuth {header_fields}"


def publish_to_x(
    api_key: str,
    api_secret: str,
    access_token: str,
    access_secret: str,
    post: dict[str, Any],
) -> str:
    url = "https://api.twitter.com/2/tweets"
    auth_header = build_oauth1_header("POST", url, api_key, api_secret, access_token, access_secret)
    _, data = _post_json(url, {"text": post["text"]}, headers={"Authorization": auth_header})
    tweet_id = (data.get("data") or {}).get("id")
    return f"https://x.com/i/web/status/{tweet_id}" if tweet_id else "published"


def check_queue_remaining(items: list[dict[str, Any]], channel: str) -> int:
    return sum(1 for item in items if channel not in item.get("published_channels", {}))


def _publish_next_article(
    queue: dict[str, Any],
    channel: str,
    label: str,
    publisher_fn: Any,
    today: str,
    dry_run: bool,
    actions: list[str],
) -> bool:
    articles = queue.get("articles", [])
    for art in articles:
        ch = art.setdefault("published_channels", {})
        if channel in ch:
            continue
        if dry_run:
            actions.append(f"[DRY-RUN] {label} would publish: {art['title']}")
            return False
        try:
            url = publisher_fn(art)
            ch[channel] = {"url": url, "at": today}
            remaining = check_queue_remaining(articles, channel)
            actions.append(f"[OK] {label} published: {url} (remaining={remaining})")
            if remaining <= 2:
                actions.append(f"[ALERT] Queue low for {label}: only {remaining} article(s) left.")
            return True
        except Exception as exc:
            actions.append(f"[WARN] {label} publish failed: {exc}")
            print(f"[warn] {label} failed: {exc}", file=sys.stderr)
            return False
    actions.append(f"[ALERT] Queue empty for {label}: add more articles to ops/content_queue.json.")
    return False


def _publish_next_social(
    queue: dict[str, Any],
    channel: str,
    label: str,
    publisher_fn: Any,
    today: str,
    dry_run: bool,
    actions: list[str],
) -> bool:
    posts = queue.get("social_posts", [])
    for post in posts:
        ch = post.setdefault("published_channels", {})
        if channel in ch:
            continue
        if dry_run:
            actions.append(f"[DRY-RUN] {label} would post: {post['id']}")
            return False
        try:
            ref = publisher_fn(post)
            ch[channel] = {"url": ref, "at": today}
            remaining = check_queue_remaining(posts, channel)
            actions.append(f"[OK] {label} posted: {ref} (remaining={remaining})")
            if remaining <= 2:
                actions.append(f"[ALERT] Queue low for {label}: only {remaining} post(s) left.")
            return True
        except Exception as exc:
            actions.append(f"[WARN] {label} post failed: {exc}")
            print(f"[warn] {label} failed: {exc}", file=sys.stderr)
            return False
    actions.append(f"[ALERT] Queue empty for {label}: add more social_posts to ops/content_queue.json.")
    return False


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

    # 2. Dev.to official API
    devto_key = os.environ.get("DEVTO_API_KEY", "").strip()
    if devto_key:
        changed |= _publish_next_article(
            queue, "devto", "Dev.to", lambda a: publish_to_devto(devto_key, a), today, args.dry_run, actions
        )
    else:
        actions.append("[SKIP] Dev.to: DEVTO_API_KEY not configured")

    # 3. Hashnode official GraphQL API
    hn_key = os.environ.get("HASHNODE_API_KEY", "").strip()
    hn_pub = os.environ.get("HASHNODE_PUB_ID", "").strip()
    if hn_key and hn_pub:
        changed |= _publish_next_article(
            queue, "hashnode", "Hashnode", lambda a: publish_to_hashnode(hn_key, hn_pub, a), today, args.dry_run, actions
        )
    else:
        actions.append("[SKIP] Hashnode: HASHNODE_API_KEY / HASHNODE_PUB_ID not configured")

    # 4. Bluesky ATProto official API
    bsky_handle = os.environ.get("BSKY_HANDLE", "").strip()
    bsky_pass = os.environ.get("BSKY_APP_PASSWORD", "").strip()
    if bsky_handle and bsky_pass:
        changed |= _publish_next_social(
            queue, "bluesky", "Bluesky", lambda p: publish_to_bluesky(bsky_handle, bsky_pass, p), today, args.dry_run, actions
        )
    else:
        actions.append("[SKIP] Bluesky: BSKY_HANDLE / BSKY_APP_PASSWORD not configured")

    # 5. Mastodon official API
    masto_instance = os.environ.get("MASTODON_INSTANCE", "").strip()
    masto_token = os.environ.get("MASTODON_ACCESS_TOKEN", "").strip()
    if masto_instance and masto_token:
        changed |= _publish_next_social(
            queue, "mastodon", "Mastodon", lambda p: publish_to_mastodon(masto_instance, masto_token, p), today, args.dry_run, actions
        )
    else:
        actions.append("[SKIP] Mastodon: MASTODON_INSTANCE / MASTODON_ACCESS_TOKEN not configured")

    # 6. X / Twitter official API v2 (OAuth 1.0a)
    x_key = os.environ.get("X_API_KEY", "").strip()
    x_secret = os.environ.get("X_API_SECRET", "").strip()
    x_token = os.environ.get("X_ACCESS_TOKEN", "").strip()
    x_token_secret = os.environ.get("X_ACCESS_SECRET", "").strip()
    if x_key and x_secret and x_token and x_token_secret:
        changed |= _publish_next_social(
            queue,
            "x",
            "X/Twitter",
            lambda p: publish_to_x(x_key, x_secret, x_token, x_token_secret, p),
            today,
            args.dry_run,
            actions,
        )
    else:
        actions.append("[SKIP] X/Twitter: X_API_KEY / X_API_SECRET / X_ACCESS_TOKEN / X_ACCESS_SECRET not configured")

    if changed and not args.dry_run and args.update_queue:
        save_json(queue_path, queue)

    print("# ScrubSheet Daily Auto-Marketing Report\n")
    for line in actions:
        print(f"- {line}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="ScrubSheet Daily Official-API Auto-Publisher")
    parser.add_argument("--queue", default=str(DEFAULT_QUEUE), help="Path to content_queue.json")
    parser.add_argument("--dry-run", action="store_true", help="Do not make HTTP calls or modify queue")
    parser.add_argument("--indexnow-only", action="store_true", help="Only ping IndexNow")
    parser.add_argument("--update-queue", action="store_true", help="Save published status back to queue")
    args = parser.parse_args()
    return run_publisher(args)


if __name__ == "__main__":
    raise SystemExit(main())
