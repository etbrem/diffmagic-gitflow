#!/usr/bin/env python3
"""Unit tests for docker/api_service.py (MCP + REST shared layer)."""
from __future__ import annotations

import json
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from api_service import ApiError, ApiService  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _cfg() -> ServerConfig:
    return ServerConfig(
        api_key="secret",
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
    )


def test_auth_and_get_results() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        run_id = "run-fixture"
        artifact = data / run_id / "diffmagic-demo"
        (artifact / "outputs").mkdir(parents=True)
        manifest = {
            "schema_version": 2,
            "artifact_name": "diffmagic-demo",
            "input_references": {"source_repository": "acme/demo"},
        }
        (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
        (artifact / "outputs" / "result.txt").write_text("hello diff\n", encoding="utf-8")
        (artifact / "outputs" / "log.txt").write_text("ok\n", encoding="utf-8")
        for name in (
            "lhs.json",
            "rhs.json",
            "diff_components.json",
            "diff_nodes.json",
            "precomputed_diffs.json",
        ):
            (artifact / "outputs" / name).write_text("{}", encoding="utf-8")

        api = ApiService(data, _cfg(), public_base_url="http://127.0.0.1:9")
        api.check_auth("secret", for_write=True)
        try:
            api.check_auth("wrong", for_write=True)
            raise AssertionError("expected 401")
        except ApiError as exc:
            assert exc.code == 401

        results = api.get_results(run_id)
        assert results["manifest"]["artifact_name"] == "diffmagic-demo"
        assert "http_artifact_zip" in results["links"]
        file_payload = api.get_output_file(run_id, "outputs/result.txt")
        assert "hello" in file_payload["content"]

        uri_text, _ = api.read_resource(f"diffmagic://runs/{run_id}/manifest")
        assert "diffmagic-demo" in uri_text


def test_mcp_server_http_auth() -> None:
    """Streamable HTTP must enforce DIFFMAGIC_API_KEY; stdio stays trusted."""
    try:
        import mcp_server
    except SystemExit:
        print("skip mcp http auth test: mcp package missing")
        return

    import dataclasses
    from types import SimpleNamespace

    class _FakeMCP:
        def __init__(self, request):
            self._request = request

        def get_context(self):
            return SimpleNamespace(request_context=SimpleNamespace(request=self._request))

    with tempfile.TemporaryDirectory() as temp:
        cfg = dataclasses.replace(_cfg(), get_requires_api_key=True)
        api = ApiService(Path(temp), cfg)
        cases = (
            (_FakeMCP(SimpleNamespace(headers={})), 401),
            (_FakeMCP(SimpleNamespace(headers={"authorization": "Bearer nope"})), 401),
        )
        for fake, expected in cases:
            try:
                mcp_server._authorize(fake, api)
                raise AssertionError("expected 401")
            except ApiError as exc:
                assert exc.code == expected
        mcp_server._authorize(
            _FakeMCP(SimpleNamespace(headers={"authorization": "Bearer secret"})), api
        )
        mcp_server._authorize(_FakeMCP(None), api)  # stdio


def test_list_runs_limit() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        api = ApiService(data, _cfg())
        assert api.list_runs(limit=5) == []


def main() -> None:
    test_auth_and_get_results()
    test_mcp_server_http_auth()
    test_list_runs_limit()
    print("mcp api tests passed")


if __name__ == "__main__":
    main()