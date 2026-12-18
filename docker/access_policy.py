#!/usr/bin/env python3
"""Auth modes, principal resolution, and run ownership checks."""
from __future__ import annotations

import json
from dataclasses import dataclass
from enum import Enum
from pathlib import Path

from principal_token import (
    PrincipalTokenError,
    is_valid_principal_id,
    mint_principal_token,
    new_principal_id,
    verify_principal_token,
)
from run_discovery import validate_run_id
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


ANONYMOUS_OWNER_KIND = "anonymous"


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
    authorization_present: bool = False
    authorization_malformed: bool = False
    principal_cookie_malformed: bool = False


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


def parse_trusted_anonymous_owner(record: object) -> str | None:
    """Return principal_id only for well-formed anonymous ownership metadata."""
    if not isinstance(record, dict):
        return None
    if record.get("principal_kind") != ANONYMOUS_OWNER_KIND:
        return None
    pid = record.get("principal_id")
    if not isinstance(pid, str) or not is_valid_principal_id(pid):
        return None
    return pid


def _trusted_job_record(raw: object, *, path_stem: str) -> tuple[str, str] | None:
    """Return (run_id, principal_id) when metadata is self-consistent and trusted."""
    if not isinstance(raw, dict):
        return None
    rid = raw.get("id")
    if not isinstance(rid, str) or not validate_run_id(rid):
        return None
    if rid != path_stem:
        return None
    owner = parse_trusted_anonymous_owner(raw)
    if owner is None:
        return None
    return rid, owner


def trusted_anonymous_owner(data_root: Path, run_id: str) -> str | None:
    if not validate_run_id(run_id):
        return None
    job_path = data_root / ".jobs" / f"{run_id}.json"
    if not job_path.is_file():
        return None
    try:
        raw = json.loads(job_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    parsed = _trusted_job_record(raw, path_stem=job_path.stem)
    if parsed is None or parsed[0] != run_id:
        return None
    return parsed[1]


def list_trusted_job_run_ids(data_root: Path, principal_id: str) -> list[str]:
    jobs_dir = data_root / ".jobs"
    if not jobs_dir.is_dir():
        return []
    run_ids: list[str] = []
    for path in sorted(jobs_dir.glob("*.json")):
        if path.name == "dedupe-index.json":
            continue
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        parsed = _trusted_job_record(raw, path_stem=path.stem)
        if parsed is None or parsed[1] != principal_id:
            continue
        run_ids.append(parsed[0])
    return run_ids


def job_record_trusted_owner(record: object, *, path_stem: str) -> str | None:
    """Trusted anonymous owner when record is bound to its on-disk filename stem."""
    parsed = _trusted_job_record(record, path_stem=path_stem)
    return parsed[1] if parsed else None


def _principal_token_locations(
    ctx: RequestContext, api_key: str | None
) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    bearer = (ctx.bearer or "").strip()
    cookie = (ctx.principal_cookie or "").strip()
    if bearer and bearer != (api_key or ""):
        out.append(("bearer", bearer))
    if cookie:
        out.append(("cookie", cookie))
    return out


def _supplied_principal_credential(ctx: RequestContext, api_key: str | None) -> bool:
    """True when the client sent any principal cookie or non-operator bearer."""
    if ctx.principal_cookie_malformed:
        return True
    cookie = (ctx.principal_cookie or "").strip()
    if cookie:
        return True
    bearer = (ctx.bearer or "").strip()
    return bool(bearer and bearer != (api_key or ""))


def resolve_principal(
    config: ServerConfig,
    ctx: RequestContext,
    *,
    allow_mint: bool,
) -> ResolvedPrincipal:
    mode = auth_mode(config)
    bearer = (ctx.bearer or "").strip()
    cookie_token = (ctx.principal_cookie or "").strip()
    supplied_principal = _supplied_principal_credential(ctx, config.api_key)
    is_operator_bearer = bool(config.api_key and bearer == config.api_key)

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

    secret = config.session_secret
    if not secret:
        raise PolicyError(
            500, "Server misconfigured: DIFFMAGIC_SESSION_SECRET required in multi mode"
        )

    if ctx.authorization_malformed or ctx.principal_cookie_malformed:
        raise PolicyError(401, "Invalid authorization")

    if (
        config.api_key
        and cookie_token == config.api_key
        and not is_operator_bearer
    ):
        raise PolicyError(401, "Invalid or expired principal token")

    verified_by_loc: dict[str, object] = {}
    had_invalid = False
    for location, candidate in _principal_token_locations(ctx, config.api_key):
        try:
            verified_by_loc[location] = verify_principal_token(secret, candidate)
        except PrincipalTokenError:
            had_invalid = True

    if had_invalid:
        raise PolicyError(401, "Invalid or expired principal token")

    if verified_by_loc:
        principal_ids = {v.principal_id for v in verified_by_loc.values()}  # type: ignore[attr-defined]
        if len(principal_ids) > 1:
            raise PolicyError(401, "Conflicting principal credentials")
        if is_operator_bearer:
            raise PolicyError(401, "Conflicting principal credentials")
        verified = next(iter(verified_by_loc.values()))
        return ResolvedPrincipal(
            principal=Principal(
                id=verified.principal_id,  # type: ignore[attr-defined]
                kind=PrincipalKind.ANONYMOUS,
                all_runs=False,
            ),
        )

    if is_operator_bearer:
        return ResolvedPrincipal(principal=operator_principal())

    if allow_mint and not supplied_principal and not is_operator_bearer:
        pid = new_principal_id()
        token, exp = mint_principal_token(secret, pid, ttl_sec=config.principal_ttl_sec)
        return ResolvedPrincipal(
            principal=Principal(id=pid, kind=PrincipalKind.ANONYMOUS, all_runs=False),
            newly_minted=True,
            principal_token=token,
            principal_expires_at=exp,
        )

    if allow_mint and (supplied_principal or is_operator_bearer):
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
    mode = auth_mode(config)
    if principal.all_runs or mode in (AuthMode.LOCAL, AuthMode.OPERATOR):
        return
    if mode != AuthMode.MULTI:
        return
    if not principal.id:
        raise PolicyError(404, "Unknown run id")
    owner_id = trusted_anonymous_owner(data_root, run_id)
    if owner_id is None:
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