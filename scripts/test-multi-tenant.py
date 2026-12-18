#!/usr/bin/env python3
"""Cross-principal denial for REST surfaces in multi auth mode."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from access_policy import RequestContext  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _multi_cfg() -> ServerConfig:
    return ServerConfig(
        api_key="op-key",
        get_requires_api_key=False,
        allow_post_runs=False,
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
        session_secret="cross-principal-secret",
        principal_ttl_sec=3600,
    )


def _fixture_run(data: Path, run_id: str, principal_id: str) -> None:
    artifact = data / run_id / "diffmagic-demo"
    (artifact / "outputs").mkdir(parents=True)
    manifest = {
        "schema_version": 2,
        "artifact_name": "diffmagic-demo",
        "input_references": {"source_repository": "acme/demo", "before_sha": "a" * 40, "after_sha": "b" * 40},
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (artifact / "outputs" / "result.txt").write_text("hello\n", encoding="utf-8")
    for name in ("lhs.json", "rhs.json", "log.txt", "diff_components.json", "diff_nodes.json", "precomputed_diffs.json"):
        (artifact / "outputs" / name).write_text("{}", encoding="utf-8")
    (data / ".jobs").mkdir(exist_ok=True)
    (data / ".jobs" / f"{run_id}.json").write_text(
        json.dumps(
            {
                "id": run_id,
                "status": "done",
                "principal_id": principal_id,
                "principal_kind": "anonymous",
            }
        ),
        encoding="utf-8",
    )


def _token(api: ApiService, principal_id: str) -> str:
    from principal_token import mint_principal_token  # noqa: E402

    return mint_principal_token(api.config.session_secret or "", principal_id, ttl_sec=3600)[0]


def test_cross_principal_rest_denial() -> None:
    owner = "33333333-3333-4333-8333-333333333333"
    other = "44444444-4444-4444-8444-444444444444"
    run_id = "ownedrun0001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        _fixture_run(data, run_id, owner)
        api = ApiService(data, _multi_cfg())
        with api.principal_scope(RequestContext(bearer=_token(api, owner))):
            assert api.get_run(run_id)["id"] == run_id
        with api.principal_scope(RequestContext(bearer=_token(api, other))):
            for method in (
                lambda: api.get_run(run_id),
                lambda: api.get_results(run_id),
                lambda: api.get_pipeline(run_id),
                lambda: api.get_output_file(run_id, "outputs/result.txt"),
                lambda: api.read_resource(f"diffmagic://runs/{run_id}/manifest"),
                lambda: api.artifact_zip_bytes(run_id),
                lambda: api.get_semantic_briefing(run_id),
            ):
                try:
                    method()
                    raise AssertionError("expected 404 for cross-principal access")
                except ApiError as exc:
                    assert exc.code == 404


def test_operator_sees_legacy_and_owned() -> None:
    owner = "55555555-5555-4555-8555-555555555555"
    legacy_id = "legacyrun0002"
    owned_id = "ownedrun0002"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        _fixture_run(data, owned_id, owner)
        orphan = data / legacy_id / "diffmagic-demo"
        (orphan / "outputs").mkdir(parents=True)
        (orphan / "manifest.json").write_text(json.dumps({"artifact_name": "x", "input_references": {}}))
        api = ApiService(data, _multi_cfg())
        with api.principal_scope(RequestContext(bearer="op-key")):
            assert api.get_run(owned_id)["id"] == owned_id
            assert api.get_run(legacy_id)["id"] == legacy_id


def main() -> None:
    test_cross_principal_rest_denial()
    test_operator_sees_legacy_and_owned()
    print("multi-tenant tests passed")


if __name__ == "__main__":
    main()