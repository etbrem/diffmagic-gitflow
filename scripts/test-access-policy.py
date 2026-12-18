#!/usr/bin/env python3
"""Principal tokens and access policy unit tests."""
from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from access_policy import (  # noqa: E402
    PolicyError,
    RequestContext,
    authorize_run_access,
    resolve_principal,
)
from principal_token import PrincipalTokenError, mint_principal_token, verify_principal_token  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _multi_cfg(*, secret: str = "test-session-secret") -> ServerConfig:
    return ServerConfig(
        api_key="op-key",
        get_requires_api_key=False,
        allow_post_runs=True,
        run_timeout_sec=60,
        max_queue_length=4,
        rate_limit_per_min=0,
        rate_limit_burst=1,
        max_runs=0,
        max_data_bytes=0,
        max_run_age_sec=0,
        max_repo_bytes=0,
        repo_cache="/cache",
        structured_logs=False,
        auth_mode="multi",
        session_secret=secret,
        principal_ttl_sec=3600,
    )


def test_principal_token_roundtrip() -> None:
    secret = "roundtrip-secret"
    token, exp = mint_principal_token(secret, "11111111-1111-4111-8111-111111111111", ttl_sec=120)
    verified = verify_principal_token(secret, token)
    assert verified.principal_id == "11111111-1111-4111-8111-111111111111"
    assert verified.expires_at == exp


def test_expired_token_rejected() -> None:
    secret = "exp-secret"
    pid = "22222222-2222-4222-8222-222222222222"
    with mock.patch("principal_token.time.time", return_value=1_000_000.0):
        token, _ = mint_principal_token(secret, pid, ttl_sec=120)
    with mock.patch("principal_token.time.time", return_value=1_000_500.0):
        try:
            verify_principal_token(secret, token)
            raise AssertionError("expected expiry")
        except PrincipalTokenError:
            pass


def test_invalid_token_no_mint() -> None:
    cfg = _multi_cfg()
    try:
        resolve_principal(
            cfg,
            RequestContext(bearer="not-a-valid-token"),
            allow_mint=False,
        )
        raise AssertionError("expected rejection")
    except PolicyError as exc:
        assert exc.code == 401


def test_operator_precedence() -> None:
    cfg = _multi_cfg()
    resolved = resolve_principal(cfg, RequestContext(bearer="op-key"), allow_mint=False)
    assert resolved.principal.all_runs


def test_mint_on_post_only() -> None:
    cfg = _multi_cfg()
    resolved = resolve_principal(cfg, RequestContext(), allow_mint=True)
    assert resolved.newly_minted
    assert resolved.principal_token


def test_mode_inference() -> None:
    with mock.patch.dict(os.environ, {"DIFFMAGIC_API_KEY": "k"}, clear=False):
        os.environ.pop("DIFFMAGIC_AUTH_MODE", None)
        cfg = ServerConfig.from_environ()
        assert cfg.auth_mode == "operator"
    with mock.patch.dict(os.environ, {}, clear=True):
        cfg = ServerConfig.from_environ()
        assert cfg.auth_mode == "local"


def test_legacy_run_operator_only_in_multi() -> None:
    import tempfile

    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        run_id = "legacyrun0001"
        (data / ".jobs" / f"{run_id}.json").write_text('{"status": "done"}', encoding="utf-8")
        anon = resolve_principal(cfg, RequestContext(), allow_mint=False).principal
        try:
            authorize_run_access(cfg, anon, run_id, data)
            raise AssertionError("expected deny")
        except PolicyError as exc:
            assert exc.code == 404
        op = resolve_principal(cfg, RequestContext(bearer="op-key"), allow_mint=False).principal
        authorize_run_access(cfg, op, run_id, data)


def main() -> None:
    test_principal_token_roundtrip()
    test_expired_token_rejected()
    test_invalid_token_no_mint()
    test_operator_precedence()
    test_mint_on_post_only()
    test_mode_inference()
    test_legacy_run_operator_only_in_multi()
    print("access policy tests passed")


if __name__ == "__main__":
    main()