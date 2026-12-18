#!/usr/bin/env python3
"""Auth modes, principal resolution, and run ownership checks."""
from __future__ import annotations

import json
from dataclasses import dataclass
from enum import Enum
from pathlib import Path

from principal_token import (
    PrincipalTokenError,
    mint_principal_token,
    new_principal_id,
    verify_principal_token,
)
from server_config import ServerConfig


class PolicyError(Exception):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class AuthMode(str, Enum):
    LOCAL = "local"
    OPERATOR = "operator"
    MULTI = "multi"


class PrincipalKind(str, Enum):
    ANONYMOUS = "anonymous"
    OPERATOR = "operator"


@dataclass(frozen=True)
class Principal:
    id: str
    kind: PrincipalKind
    all_runs: bool


@dataclass(frozen=True)
class RequestContext:
    client_ip: str = "unknown"
    bearer: str | None = None
    principal_cookie: str | None = None


@dataclass(frozen=True)
class ResolvedPrincipal:
    principal: Principal
    newly_minted: bool = False
    principal_token: str | None = None
    principal_expires_at: int | None = None


def auth_mode(config: ServerConfig) -> AuthMode:
    raw = (config.auth_mode or "").strip().lower()
    if raw in ("local", "operator", "multi"):
        return AuthMode(raw)
    if config.api_key:
        return AuthMode.OPERATOR
    return AuthMode.LOCAL


def operator_principal() -> Principal:
    return Principal(id="operator", kind=PrincipalKind.OPERATOR, all_runs=True)


def local_principal() -> Principal:
    return Principal(id="local", kind=PrincipalKind.OPERATOR, all_runs=True)


def read_job_principal(data_root: Path, run_id: str) -> tuple[str | None, str | None]:
    job_path = data_root / ".jobs" / f"{run_id}.json"
    if not job_path.is_file():
        return None, None
    try:
        raw = json.loads(job_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None, None
    if not isinstance(raw, dict):
        return None, None
    pid = raw.get("principal_id")
    kind = raw.get("principal_kind")
    if pid and kind:
        return str(pid), str(kind)
    return None, None


def resolve_principal(
    config: ServerConfig,
    ctx: RequestContext,
    *,
    allow_mint: bool,
) -> ResolvedPrincipal:
    mode = auth_mode(config)
    bearer = (ctx.bearer or "").strip()
    cookie_token = (ctx.principal_cookie or "").strip()
    supplied = bool(bearer or cookie_token)

    if config.api_key and bearer == config.api_key:
        return ResolvedPrincipal(principal=operator_principal())

    if mode == AuthMode.LOCAL:
        if allow_mint and config.auth_required_for_post() and config.api_key:
            if bearer != config.api_key:
                raise PolicyError(401, "Unauthorized")
        return ResolvedPrincipal(principal=local_principal())

    if mode == AuthMode.OPERATOR:
        if config.api_key:
            if allow_mint and config.auth_required_for_post() and bearer != config.api_key:
                raise PolicyError(401, "Unauthorized")
            if (
                not allow_mint
                and config.auth_required_for_get()
                and bearer != config.api_key
            ):
                raise PolicyError(401, "Unauthorized")
        return ResolvedPrincipal(principal=operator_principal())

    # multi
    secret = config.session_secret
    if not secret:
        raise PolicyError(
            500, "Server misconfigured: DIFFMAGIC_SESSION_SECRET required in multi mode"
        )

    invalid_supplied = False

    for candidate in (bearer, cookie_token):
        if not candidate or (config.api_key and candidate == config.api_key):
            continue
        try:
            verified = verify_principal_token(secret, candidate)
            return ResolvedPrincipal(
                principal=Principal(
                    id=verified.principal_id,
                    kind=PrincipalKind.ANONYMOUS,
                    all_runs=False,
                ),
            )
        except PrincipalTokenError:
            invalid_supplied = True

    if invalid_supplied:
        raise PolicyError(401, "Invalid or expired principal token")

    if allow_mint and not supplied:
        pid = new_principal_id()
        token, exp = mint_principal_token(secret, pid, ttl_sec=config.principal_ttl_sec)
        return ResolvedPrincipal(
            principal=Principal(id=pid, kind=PrincipalKind.ANONYMOUS, all_runs=False),
            newly_minted=True,
            principal_token=token,
            principal_expires_at=exp,
        )

    if allow_mint:
        raise PolicyError(401, "Invalid or expired principal token")

    return ResolvedPrincipal(
        principal=Principal(id="", kind=PrincipalKind.ANONYMOUS, all_runs=False),
    )


def authorize_run_access(
    config: ServerConfig,
    principal: Principal,
    run_id: str,
    data_root: Path,
) -> None:
    """Raise ApiError(404) when the principal may not access this run id."""
    mode = auth_mode(config)
    if principal.all_runs or mode in (AuthMode.LOCAL, AuthMode.OPERATOR):
        return
    if mode != AuthMode.MULTI:
        return
    if not principal.id:
        raise PolicyError(404, "Unknown run id")
    owner_id, owner_kind = read_job_principal(data_root, run_id)
    if not owner_id or not owner_kind:
        raise PolicyError(404, "Unknown run id")
    if owner_id != principal.id:
        raise PolicyError(404, "Unknown run id")


def run_visible_to_principal(
    config: ServerConfig,
    principal: Principal,
    run_id: str,
    data_root: Path,
) -> bool:
    try:
        authorize_run_access(config, principal, run_id, data_root)
        return True
    except PolicyError:
        return False