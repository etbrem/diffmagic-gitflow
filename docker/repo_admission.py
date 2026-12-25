#!/usr/bin/env python3
"""Fail-closed, unauthenticated GitHub public-repository admission."""
from __future__ import annotations

import json
import socket
from urllib import error, request

API_ROOT = "https://api.github.com/repos/"
TIMEOUT_SEC = 8


class AdmissionError(RuntimeError):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class _NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        return None


def fetch_repo_metadata_unauthenticated(slug: str) -> dict:
    req = request.Request(
        API_ROOT + slug,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "diffmagic-public-admission",
            "X-GitHub-Api-Version": "2022-11-28",
        },
        method="GET",
    )
    opener = request.build_opener(_NoRedirect())
    try:
        with opener.open(req, timeout=TIMEOUT_SEC) as response:
            if response.status != 200:
                raise AdmissionError("upstream_outage")
            raw = response.read(256 * 1024 + 1)
    except error.HTTPError as exc:
        if exc.code in (401, 403, 404, 429):
            reason = "visibility_denied"
            headers = exc.headers or {}
            if exc.code == 429 or (exc.code == 403 and (headers.get("X-RateLimit-Remaining") == "0" or headers.get("Retry-After"))):
                reason = "rate_limited"
            raise AdmissionError(reason) from None
        if 300 <= exc.code < 400:
            raise AdmissionError("redirect_rejected") from None
        if exc.code >= 500:
            raise AdmissionError("upstream_outage") from None
        raise AdmissionError("malformed_response") from None
    except (TimeoutError, socket.timeout) as exc:
        raise AdmissionError("timeout") from exc
    except (error.URLError, OSError, ValueError) as exc:
        if isinstance(getattr(exc, "reason", None), (TimeoutError, socket.timeout)):
            raise AdmissionError("timeout") from exc
        raise AdmissionError("upstream_outage") from exc

    if len(raw) > 256 * 1024:
        raise AdmissionError("malformed_response")
    try:
        payload = json.loads(raw)
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise AdmissionError("malformed_response") from None
    if not isinstance(payload, dict):
        raise AdmissionError("malformed_response")
    private = payload.get("private")
    visibility = payload.get("visibility")
    if not isinstance(private, bool):
        raise AdmissionError("malformed_response")
    if visibility is not None and not isinstance(visibility, str):
        raise AdmissionError("malformed_response")
    if private is not False or (visibility is not None and visibility.lower() != "public"):
        raise AdmissionError("visibility_denied")
    return payload


def admit_public_repository(repo_url: str, *, phase: str) -> str:
    if phase not in ("enqueue", "execute"):
        raise ValueError("phase must be enqueue or execute")
    try:
        # Late import avoids a module cycle: RunQueue itself uses this admission helper.
        from run_queue import normalize_public_repo

        slug = normalize_public_repo(repo_url)
    except ValueError:
        raise AdmissionError("malformed_repository") from None
    fetch_repo_metadata_unauthenticated(slug)
    return slug
