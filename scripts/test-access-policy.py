#!/usr/bin/env python3
"""Principal tokens and access policy unit tests."""
from __future__ import annotations

import json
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
    list_trusted_job_run_ids,
    resolve_principal,
)
from http_credentials import (  # noqa: E402
    build_request_context,
    combine_cookie_header_fields,
    parse_principal_cookie,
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


def test_operator_key_with_invalid_cookie_rejected() -> None:
    cfg = _multi_cfg()
    try:
        resolve_principal(
            cfg,
            RequestContext(bearer="op-key", principal_cookie="bad-token"),
            allow_mint=False,
        )
        raise AssertionError("expected rejection")
    except PolicyError as exc:
        assert exc.code == 401


def test_conflicting_bearer_and_cookie() -> None:
    cfg = _multi_cfg()
    secret = cfg.session_secret or ""
    t1, _ = mint_principal_token(secret, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", ttl_sec=3600)
    t2, _ = mint_principal_token(secret, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", ttl_sec=3600)
    try:
        resolve_principal(
            cfg,
            RequestContext(bearer=t1, principal_cookie=t2),
            allow_mint=False,
        )
        raise AssertionError("expected conflict")
    except PolicyError as exc:
        assert exc.code == 401


def test_malformed_metadata_operator_only() -> None:
    import tempfile

    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        run_id = "badmeta00001"
        (data / ".jobs" / f"{run_id}.json").write_text(
            '{"principal_id":"not-a-uuid","principal_kind":"anonymous","status":"done"}',
            encoding="utf-8",
        )
        anon = resolve_principal(cfg, RequestContext(), allow_mint=False).principal
        try:
            authorize_run_access(cfg, anon, run_id, data)
            raise AssertionError("expected deny")
        except PolicyError as exc:
            assert exc.code == 404


def test_malformed_token_table() -> None:
    secret = "fuzz-secret"
    pid = "33333333-3333-4333-8333-333333333333"
    for bad in ("", "a.b", "!!!.zzz", "YWJj.aaa", "notbase64.sig", "aaaa.bbbb"):
        try:
            verify_principal_token(secret, bad)
            raise AssertionError(f"expected error for {bad!r}")
        except PrincipalTokenError:
            pass
    good, _ = mint_principal_token(secret, pid, ttl_sec=60)
    verify_principal_token(secret, good)
    body, sig = good.split(".", 1)
    for tampered in (good + "junk", f"{body}x.{sig}", f"{body}.{sig}extra"):
        try:
            verify_principal_token(secret, tampered)
            raise AssertionError(f"expected reject for tampered token {tampered!r}")
        except PrincipalTokenError:
            pass


def test_parse_principal_cookie_rejects_duplicates() -> None:
    name = "diffmagic_principal"
    token, bad = parse_principal_cookie(f"{name}=abc; {name}=abc", name)
    assert token is None and bad
    token2, bad2 = parse_principal_cookie(f"{name}=one; {name}=two", name)
    assert token2 is None and bad2
    token3, bad3 = parse_principal_cookie(f"{name}=; {name}=ok", name)
    assert token3 is None and bad3
    ok, fine = parse_principal_cookie(f"{name}=only-one", name)
    assert ok == "only-one" and not fine


def test_combine_cookie_header_fields_merges_multiple_fields() -> None:
    from starlette.datastructures import Headers

    name = "diffmagic_principal"
    headers = Headers(
        raw=[
            (b"cookie", b"other=1"),
            (b"cookie", f"{name}=left".encode("ascii")),
            (b"cookie", f"{name}=right".encode("ascii")),
        ]
    )
    combined = combine_cookie_header_fields(headers)
    assert combined is not None
    token, bad = parse_principal_cookie(combined, name)
    assert token is None and bad


def test_duplicate_cookie_resolves_fail_closed() -> None:
    cfg = _multi_cfg()
    secret = cfg.session_secret or ""
    token, _ = mint_principal_token(secret, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", ttl_sec=3600)
    dup_ctx = build_request_context(
        cookie_header=f"diffmagic_principal={token}; diffmagic_principal={token}"
    )
    try:
        resolve_principal(cfg, dup_ctx, allow_mint=True)
        raise AssertionError("expected duplicate cookie rejection")
    except PolicyError as exc:
        assert exc.code == 401


def test_api_key_as_principal_cookie_invalid_not_absent() -> None:
    cfg = _multi_cfg()
    ctx = build_request_context(cookie_header="diffmagic_principal=op-key")
    try:
        resolve_principal(cfg, ctx, allow_mint=True)
        raise AssertionError("expected api-key-as-cookie rejection on mint")
    except PolicyError as exc:
        assert exc.code == 401
    minted = resolve_principal(cfg, RequestContext(), allow_mint=True)
    assert minted.newly_minted
    try:
        resolve_principal(cfg, ctx, allow_mint=False)
        raise AssertionError("expected api-key-as-cookie rejection on GET")
    except PolicyError as exc:
        assert exc.code == 401


def test_malformed_supplied_principal_cookie_blocks_mint() -> None:
    cfg = _multi_cfg()
    secret = cfg.session_secret or ""
    token, _ = mint_principal_token(secret, "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", ttl_sec=3600)
    malformed_ctx = build_request_context(cookie_header=f"diffmagic_principal={token}notvalid")
    try:
        resolve_principal(cfg, malformed_ctx, allow_mint=True)
        raise AssertionError("expected malformed supplied cookie to block mint")
    except PolicyError as exc:
        assert exc.code == 401


def test_expired_principal_cookie_blocks_mint() -> None:
    cfg = _multi_cfg()
    secret = cfg.session_secret or ""
    pid = "ffffffff-ffff-4fff-8fff-ffffffffffff"
    with mock.patch("principal_token.time.time", return_value=1_000_000.0):
        token, _ = mint_principal_token(secret, pid, ttl_sec=120)
    expired_ctx = build_request_context(cookie_header=f"diffmagic_principal={token}")
    with mock.patch("principal_token.time.time", return_value=1_000_500.0):
        try:
            resolve_principal(cfg, expired_ctx, allow_mint=True)
            raise AssertionError("expected expired supplied cookie to block mint")
        except PolicyError as exc:
            assert exc.code == 401


def test_malformed_authorization_header_rejects_mint() -> None:
    cfg = _multi_cfg()
    for header in ("Basic abc", "Bearer", "Bearer "):
        ctx = build_request_context(authorization_header=header)
        try:
            resolve_principal(cfg, ctx, allow_mint=True)
            raise AssertionError(f"expected 401 for {header!r}")
        except PolicyError as exc:
            assert exc.code == 401


def _minimal_job_record(
    run_id: str, principal_id: str, *, status: str = "queued", principal_kind: str = "anonymous"
) -> dict:
    return {
        "id": run_id,
        "repo": "acme/demo",
        "before": "a" * 40,
        "after": "b" * 40,
        "status": status,
        "created_at": 1.0,
        "principal_id": principal_id,
        "principal_kind": principal_kind,
    }


def test_queue_active_ignores_wrong_principal_kind() -> None:
    import tempfile

    from run_queue import RunQueue

    owner = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        run_id = "activebad001"
        (data / ".jobs" / f"{run_id}.json").write_text(
            json.dumps(
                {
                    "id": run_id,
                    "principal_id": owner,
                    "principal_kind": "operator",
                    "status": "running",
                }
            ),
            encoding="utf-8",
        )
        q = RunQueue(data, config=cfg, diffmagic_bin="/bin/false")
        try:
            assert q.list_active_for_principal(owner) == []
        finally:
            q.shutdown_and_join()


def test_queue_mismatched_filename_cannot_overwrite_active() -> None:
    import tempfile

    from run_queue import RunQueue

    victim = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    attacker = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    run_id = "victimrun001"
    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        (data / ".jobs" / f"{run_id}.json").write_text(
            json.dumps(_minimal_job_record(run_id, victim)),
            encoding="utf-8",
        )
        # Lexically later file; JSON claims same run id but different owner.
        (data / ".jobs" / "zzzzforged01.json").write_text(
            json.dumps(_minimal_job_record(run_id, attacker)),
            encoding="utf-8",
        )
        q = RunQueue(data, config=cfg, diffmagic_bin="/bin/false")
        try:
            loaded = q.get(run_id)
            assert loaded is not None
            assert loaded.principal_id == victim
            assert q.list_active_for_principal(attacker) == []
            active = q.list_active_for_principal(victim)
            assert len(active) == 1 and active[0]["id"] == run_id
        finally:
            q.shutdown_and_join()


def test_queue_skips_invalid_job_filename() -> None:
    import tempfile

    from run_queue import RunQueue

    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        (data / ".jobs" / "not-valid-id.json").write_text(
            json.dumps(_minimal_job_record("victimrun001", "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")),
            encoding="utf-8",
        )
        q = RunQueue(data, config=cfg, diffmagic_bin="/bin/false")
        try:
            assert q.get("victimrun001") is None
        finally:
            q.shutdown_and_join()


def test_forged_job_filename_not_listed() -> None:
    import tempfile

    owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    victim = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    cfg = _multi_cfg()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir()
        # File named for run A but claims ownership by owner while id points at foreign run B.
        (data / ".jobs" / "forgedrun0001.json").write_text(
            json.dumps(
                {
                    "id": "victimrun001",
                    "principal_id": owner,
                    "principal_kind": "anonymous",
                    "status": "queued",
                }
            ),
            encoding="utf-8",
        )
        (data / ".jobs" / "victimrun001.json").write_text(
            json.dumps(
                {
                    "id": "victimrun001",
                    "principal_id": victim,
                    "principal_kind": "anonymous",
                    "status": "running",
                }
            ),
            encoding="utf-8",
        )
        assert list_trusted_job_run_ids(data, owner) == []

        from api_service import ApiError, ApiService

        api = ApiService(data, cfg)
        try:
            with api.principal_scope(
                RequestContext(bearer=mint_principal_token(cfg.session_secret or "", owner, ttl_sec=3600)[0]),
                allow_mint=False,
            ):
                api.get_run("victimrun001")
            raise AssertionError("expected foreign deny")
        except ApiError as exc:
            assert exc.code == 404


def test_invalid_auth_mode_fails_startup() -> None:
    try:
        with mock.patch.dict(os.environ, {"DIFFMAGIC_AUTH_MODE": "nope"}, clear=False):
            ServerConfig.from_environ()
        raise AssertionError("expected exit")
    except SystemExit:
        pass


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
    test_operator_key_with_invalid_cookie_rejected()
    test_conflicting_bearer_and_cookie()
    test_malformed_metadata_operator_only()
    test_malformed_token_table()
    test_invalid_auth_mode_fails_startup()
    test_parse_principal_cookie_rejects_duplicates()
    test_combine_cookie_header_fields_merges_multiple_fields()
    test_duplicate_cookie_resolves_fail_closed()
    test_api_key_as_principal_cookie_invalid_not_absent()
    test_malformed_supplied_principal_cookie_blocks_mint()
    test_expired_principal_cookie_blocks_mint()
    test_malformed_authorization_header_rejects_mint()
    test_queue_active_ignores_wrong_principal_kind()
    test_queue_mismatched_filename_cannot_overwrite_active()
    test_queue_skips_invalid_job_filename()
    test_forged_job_filename_not_listed()
    print("access policy tests passed")


if __name__ == "__main__":
    main()