#!/usr/bin/env python3
"""Environment-driven configuration for Diffmagic Docker serve (public hosting hardening)."""
from __future__ import annotations

import os
from dataclasses import dataclass


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() not in ("0", "false", "no", "off")


def _env_int(name: str, default: int, *, minimum: int = 0) -> int:
    raw = os.environ.get(name)
    if raw is None or not str(raw).strip():
        return default
    try:
        value = int(str(raw).strip(), 10)
    except ValueError:
        return default
    return max(minimum, value)


_DEFAULT_PRINCIPAL_TTL_SEC = 30 * 24 * 3600


@dataclass(frozen=True)
class ServerConfig:
    api_key: str | None
    get_requires_api_key: bool
    allow_post_runs: bool
    run_timeout_sec: int
    max_queue_length: int
    rate_limit_per_min: float
    rate_limit_burst: float
    max_runs: int
    max_data_bytes: int
    max_run_age_sec: int
    max_repo_bytes: int
    repo_cache: str
    structured_logs: bool
    github_fetch: bool = True
    auth_mode: str = ""
    session_secret: str | None = None
    principal_ttl_sec: int = _DEFAULT_PRINCIPAL_TTL_SEC
    principal_cookie_name: str = "diffmagic_principal"
    mcp_stdio_allow: bool = True
    max_parallel_runs: int = 4

    @classmethod
    def from_environ(cls) -> ServerConfig:
        api_key_raw = os.environ.get("DIFFMAGIC_API_KEY", "").strip()
        api_key = api_key_raw or None
        auth_mode_raw = os.environ.get("DIFFMAGIC_AUTH_MODE")
        auth_mode = ""
        if auth_mode_raw is not None and str(auth_mode_raw).strip():
            auth_mode = str(auth_mode_raw).strip().lower()
            if auth_mode not in ("local", "operator", "multi"):
                raise SystemExit(
                    f"Unsupported DIFFMAGIC_AUTH_MODE={auth_mode_raw!r} "
                    "(expected local, operator, or multi)"
                )
        session_secret = os.environ.get("DIFFMAGIC_SESSION_SECRET", "").strip() or None
        principal_ttl = _env_int(
            "DIFFMAGIC_PRINCIPAL_TTL_SEC", _DEFAULT_PRINCIPAL_TTL_SEC, minimum=3600
        )
        if not auth_mode:
            auth_mode = "operator" if api_key else "local"
        elif auth_mode == "multi" and not session_secret:
            pass  # validate_startup raises
        mcp_stdio_default = auth_mode == "local"
        return cls(
            api_key=api_key,
            get_requires_api_key=_env_bool("DIFFMAGIC_GET_REQUIRES_API_KEY", False),
            allow_post_runs=_env_bool("DIFFMAGIC_ALLOW_POST_RUNS", True),
            run_timeout_sec=_env_int("DIFFMAGIC_RUN_TIMEOUT_SEC", 7200, minimum=60),
            max_queue_length=_env_int("DIFFMAGIC_MAX_QUEUE_LENGTH", 32, minimum=1),
            rate_limit_per_min=float(_env_int("DIFFMAGIC_RATE_LIMIT_POST_PER_MIN", 6, minimum=0)),
            rate_limit_burst=float(_env_int("DIFFMAGIC_RATE_LIMIT_BURST", 3, minimum=1)),
            max_runs=_env_int("DIFFMAGIC_MAX_RUNS", 0, minimum=0),
            max_data_bytes=_env_int("DIFFMAGIC_MAX_DATA_BYTES", 0, minimum=0),
            max_run_age_sec=_env_int("DIFFMAGIC_MAX_RUN_AGE_SEC", 0, minimum=0),
            max_repo_bytes=_env_int("DIFFMAGIC_MAX_REPO_BYTES", 0, minimum=0),
            repo_cache=os.environ.get("DIFFMAGIC_REPO_CACHE", "/cache/repos"),
            structured_logs=_env_bool("DIFFMAGIC_STRUCTURED_LOGS", True),
            github_fetch=_env_bool("DIFFMAGIC_GITHUB_FETCH", True),
            auth_mode=auth_mode,
            session_secret=session_secret,
            principal_ttl_sec=principal_ttl,
            principal_cookie_name=os.environ.get(
                "DIFFMAGIC_PRINCIPAL_COOKIE_NAME", "diffmagic_principal"
            ),
            mcp_stdio_allow=_env_bool("DIFFMAGIC_MCP_STDIO_ALLOW", mcp_stdio_default),
            max_parallel_runs=_env_int("DIFFMAGIC_MAX_PARALLEL_RUNS", 4, minimum=1),
        )

    def validate_startup(self) -> None:
        if self.auth_mode == "multi" and not self.session_secret:
            raise SystemExit(
                "DIFFMAGIC_AUTH_MODE=multi requires DIFFMAGIC_SESSION_SECRET "
                "(rotating the secret invalidates all outstanding principal tokens)"
            )

    def auth_required_for_get(self) -> bool:
        if not self.api_key:
            return False
        return self.get_requires_api_key

    def auth_required_for_post(self) -> bool:
        return bool(self.api_key)