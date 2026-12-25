#!/usr/bin/env python3
"""Signed opaque bearer tokens for anonymous principals (stateless HMAC)."""
from __future__ import annotations

import base64
import hashlib
import hmac
import re
import time
import uuid
from dataclasses import dataclass

_TOKEN_VERSION = "v1"
_PRINCIPAL_ID = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$",
    re.IGNORECASE,
)
_B64URL_SEGMENT = re.compile(r"^[A-Za-z0-9_-]+$")


class PrincipalTokenError(ValueError):
    """Malformed, expired, or unverifiable principal token."""


@dataclass(frozen=True)
class VerifiedPrincipal:
    principal_id: str
    expires_at: int


def new_principal_id() -> str:
    return str(uuid.uuid4())


def is_valid_principal_id(value: str) -> bool:
    return bool(_PRINCIPAL_ID.match(value or ""))


def mint_principal_token(secret: str, principal_id: str, *, ttl_sec: int) -> tuple[str, int]:
    if not secret:
        raise PrincipalTokenError("session secret required")
    if not _PRINCIPAL_ID.match(principal_id):
        raise PrincipalTokenError("invalid principal id")
    ttl = max(60, int(ttl_sec))
    expires_at = int(time.time()) + ttl
    token = _sign(secret, principal_id, expires_at)
    return token, expires_at


def verify_principal_token(secret: str, token: str) -> VerifiedPrincipal:
    if not secret:
        raise PrincipalTokenError("session secret required")
    raw = (token or "").strip()
    if not raw:
        raise PrincipalTokenError("empty token")
    try:
        principal_id, expires_at = _verify(secret, raw)
    except PrincipalTokenError:
        raise
    except Exception as exc:  # noqa: BLE001
        raise PrincipalTokenError("unverifiable token") from exc
    if expires_at < int(time.time()):
        raise PrincipalTokenError("expired token")
    return VerifiedPrincipal(principal_id=principal_id, expires_at=expires_at)


def _payload(principal_id: str, expires_at: int) -> bytes:
    return f"{_TOKEN_VERSION}|{principal_id}|{expires_at}".encode("utf-8")


def _sign(secret: str, principal_id: str, expires_at: int) -> str:
    digest = hmac.new(
        secret.encode("utf-8"),
        _payload(principal_id, expires_at),
        hashlib.sha256,
    ).digest()
    sig = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    body = base64.urlsafe_b64encode(_payload(principal_id, expires_at)).decode("ascii").rstrip("=")
    return f"{body}.{sig}"


def _decode_b64url_strict(segment: str) -> bytes:
    if not segment or not _B64URL_SEGMENT.match(segment):
        raise PrincipalTokenError("malformed token")
    padded = segment + "=" * (-len(segment) % 4)
    try:
        payload = base64.urlsafe_b64decode(padded.encode("ascii"))
    except (ValueError, UnicodeEncodeError) as exc:
        raise PrincipalTokenError("malformed token") from exc
    if base64.urlsafe_b64encode(payload).decode("ascii").rstrip("=") != segment:
        raise PrincipalTokenError("malformed token")
    return payload


def _verify(secret: str, token: str) -> tuple[str, int]:
    if token.count(".") != 1:
        raise PrincipalTokenError("malformed token")
    body_b64, sig = token.rsplit(".", 1)
    payload = _decode_b64url_strict(body_b64)
    try:
        parts = payload.decode("utf-8").split("|")
    except UnicodeDecodeError as exc:
        raise PrincipalTokenError("malformed token") from exc
    if len(parts) != 3 or parts[0] != _TOKEN_VERSION:
        raise PrincipalTokenError("malformed token")
    principal_id, exp_raw = parts[1], parts[2]
    if not _PRINCIPAL_ID.match(principal_id):
        raise PrincipalTokenError("malformed token")
    try:
        expires_at = int(exp_raw, 10)
    except ValueError as exc:
        raise PrincipalTokenError("malformed token") from exc
    expected = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).digest()
    provided = _decode_b64url_strict(sig)
    if not hmac.compare_digest(expected, provided):
        raise PrincipalTokenError("invalid signature")
    return principal_id, expires_at