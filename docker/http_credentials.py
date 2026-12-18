#!/usr/bin/env python3
"""Parse HTTP Authorization and principal cookies for access policy."""
from __future__ import annotations

from access_policy import RequestContext


def parse_authorization_header(value: str | None) -> tuple[str | None, bool, bool]:
    """Return (bearer_token, header_present, malformed)."""
    if value is None or not str(value).strip():
        return None, False, False
    text = str(value).strip()
    if text.lower().startswith("bearer "):
        token = text[7:].strip()
        if not token:
            return None, True, True
        return token, True, False
    return None, True, True


def parse_principal_cookie(cookie_header: str | None, cookie_name: str) -> tuple[str | None, bool]:
    """Return (principal_token, malformed).

    Malformed when the named cookie appears more than once, is present but empty,
    or when duplicate/conflicting values are sent (fail closed; never pick the first).
    """
    if not cookie_header:
        return None, False
    prefix = f"{cookie_name}="
    values: list[str] = []
    for part in cookie_header.split(";"):
        piece = part.strip()
        if not piece.startswith(prefix):
            continue
        values.append(piece.split("=", 1)[1].strip())
    if not values:
        return None, False
    if len(values) > 1:
        return None, True
    value = values[0]
    if not value:
        return None, True
    return value, False


def build_request_context(
    *,
    client_ip: str = "unknown",
    authorization_header: str | None = None,
    cookie_header: str | None = None,
    principal_cookie_name: str = "diffmagic_principal",
) -> RequestContext:
    bearer, auth_present, auth_malformed = parse_authorization_header(authorization_header)
    cookie, cookie_malformed = parse_principal_cookie(cookie_header, principal_cookie_name)
    return RequestContext(
        client_ip=client_ip,
        bearer=bearer,
        principal_cookie=cookie,
        authorization_present=auth_present,
        authorization_malformed=auth_malformed,
        principal_cookie_malformed=cookie_malformed,
    )