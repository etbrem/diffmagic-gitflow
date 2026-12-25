#!/usr/bin/env python3
"""Single-file reads from GitHub at a pinned commit (stdlib only).

The pipeline artifacts carry source positions, not text. The server resolves text from
the local repository cache; when the cache cannot answer (no checkout, or the pinned
revision is not there) it fetches exactly one file from GitHub at that same commit —
never the whole repository.

Uses ``GITHUB_TOKEN`` or ``GH_TOKEN`` when present (private repos, higher rate limit);
public repositories work without a token.
"""
from __future__ import annotations

import base64
import functools
import json
import os
import re
from urllib import error, parse, request

API_ROOT = "https://api.github.com"
RAW_ROOT = "https://raw.githubusercontent.com"
REPO_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
SHA_RE = re.compile(r"^[0-9a-f]{7,40}$")
TIMEOUT_SEC = 10
MAX_BYTES = 4 * 1024 * 1024
_TRUSTED_FETCH_HOSTS = frozenset({"api.github.com", "raw.githubusercontent.com"})


class _NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        return None


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() not in ("0", "false", "no", "off")


def enabled() -> bool:
    """Operator switch; the fallback is on unless DIFFMAGIC_GITHUB_FETCH says otherwise."""
    return _env_bool("DIFFMAGIC_GITHUB_FETCH", True)


def _token(*, public_only: bool = False) -> str | None:
    # Public multi-tenant requests must never inherit a server-wide GitHub credential.
    if public_only or (os.environ.get("DIFFMAGIC_AUTH_MODE") or "").strip().lower() == "multi":
        return None
    for name in ("GITHUB_TOKEN", "GH_TOKEN"):
        value = (os.environ.get(name) or "").strip()
        if value:
            return value
    return None


def _headers(accept: str, *, public_only: bool = False) -> dict[str, str]:
    headers = {
        "Accept": accept,
        "User-Agent": "diffmagic-serve",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = _token(public_only=public_only)
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _trusted_github_url(url: str) -> bool:
    try:
        host = (parse.urlsplit(url).hostname or "").lower()
    except ValueError:
        return False
    return host in _TRUSTED_FETCH_HOSTS


def _get(url: str, accept: str, *, public_only: bool = False) -> bytes | None:
    """One GET; None on any HTTP or network failure. No retries, no exceptions upward."""
    if public_only and not _trusted_github_url(url):
        return None
    req = request.Request(url, headers=_headers(accept, public_only=public_only))
    opener = request.build_opener(_NoRedirect()) if public_only else None
    try:
        open_fn = opener.open if opener is not None else request.urlopen
        with open_fn(req, timeout=TIMEOUT_SEC) as response:
            if public_only and response.status != 200:
                return None
            return response.read(MAX_BYTES)
    except (error.HTTPError, error.URLError, OSError, ValueError):
        return None


def _valid(repository: str, rev: str, rel_path: str) -> bool:
    if not REPO_RE.fullmatch(repository or "") or not SHA_RE.fullmatch(rev or ""):
        return False
    path = (rel_path or "").strip()
    if not path or path.startswith("/") or "\\" in path:
        return False
    return not any(part in ("", ".", "..") for part in path.split("/"))


def _download(repository: str, rev: str, rel_path: str, *, public_only: bool = False) -> bytes | None:
    """Contents API first (base64 inline); raw URL for files above the 1 MiB inline cap."""
    quoted = "/".join(request.quote(part, safe="") for part in rel_path.split("/"))
    payload = _get(
        f"{API_ROOT}/repos/{repository}/contents/{quoted}?ref={rev}",
        "application/vnd.github.v3+json",
        public_only=public_only,
    )
    if payload is not None:
        try:
            meta = json.loads(payload)
        except ValueError:
            meta = None
        if isinstance(meta, dict):
            if meta.get("type") != "file":
                return None
            if meta.get("encoding") == "base64" and meta.get("content"):
                try:
                    return base64.b64decode(meta["content"])
                except (ValueError, TypeError):
                    return None
    return _get(
        f"{RAW_ROOT}/{repository}/{rev}/{quoted}",
        "application/vnd.github.raw",
        public_only=public_only,
    )


@functools.lru_cache(maxsize=128)
def _cached_download(repository: str, rev: str, rel_path: str, public_only: bool = False) -> bytes | None:
    return _download(repository, rev, rel_path, public_only=public_only)


def fetch_file(repository: str, rev: str, rel_path: str, *, public_only: bool = False) -> bytes | None:
    """Bytes of one file at one commit, or None. Pinned commits are immutable, so results
    (including misses) are memoized for the process lifetime."""
    if not enabled() or not _valid(repository, rev, rel_path):
        return None
    return _cached_download(repository, rev.lower(), rel_path, public_only)


def clear_cache() -> None:
    _cached_download.cache_clear()
