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
        auth_mode="operator",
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
                with mcp_server._mcp_scope(fake, api):
                    pass
                raise AssertionError("expected 401")
            except ApiError as exc:
                assert exc.code == expected
        with mcp_server._mcp_scope(
            _FakeMCP(SimpleNamespace(headers={"authorization": "Bearer secret"})), api
        ):
            pass
        local_cfg = dataclasses.replace(_cfg(), api_key=None, auth_mode="local")
        local_api = ApiService(Path(temp), local_cfg)
        with mcp_server._mcp_scope(_FakeMCP(None), local_api):
            pass


def test_file_ranges_and_timing() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        run_id = "run-timing"
        artifact = data / run_id / "diffmagic-demo"
        (artifact / "outputs").mkdir(parents=True)
        (artifact / "manifest.json").write_text(
            json.dumps({"artifact_name": "diffmagic-demo", "input_references": {}}),
            encoding="utf-8",
        )
        (artifact / "outputs" / "log.txt").write_text("0123456789", encoding="utf-8")
        (artifact / "outputs" / "result.txt").write_text("x" * 4096, encoding="utf-8")
        (artifact / "timings.json").write_text(
            json.dumps(
                {
                    "total_ms": 1500,
                    "steps": [{"name": "java", "duration_ms": 1100, "status": "ok"}],
                }
            ),
            encoding="utf-8",
        )
        (data / ".jobs").mkdir()
        (data / ".jobs" / f"{run_id}.json").write_text(
            json.dumps(
                {
                    "status": "done",
                    "created_at": 1797002784.8,
                    "started_at": 1797002784.83,
                    "finished_at": 1797002786.33,
                }
            ),
            encoding="utf-8",
        )
        api = ApiService(data, _cfg(), max_output_bytes=1024)

        sliced = api.get_output_file(run_id, "outputs/result.txt", offset=100, max_bytes=10)
        assert sliced["content"] == "x" * 10
        assert sliced["returned_bytes"] == 10 and sliced["truncated"] is True
        assert sliced["bytes"] == 4096

        try:
            api.get_output_file(run_id, "outputs/result.txt")
            raise AssertionError("expected 413 for whole file over cap")
        except ApiError as exc:
            assert exc.code == 413

        try:
            api.get_output_file(run_id, "outputs/result.txt", max_bytes=2048)
            raise AssertionError("expected 400 for max_bytes over cap")
        except ApiError as exc:
            assert exc.code == 400

        try:
            api.get_output_file(run_id, "../manifest.json")
            raise AssertionError("expected 400 for traversal")
        except ApiError as exc:
            assert exc.code == 400

        try:
            api.get_output_file(run_id, "outputs/unknown.json")
            raise AssertionError("expected 400 for non-allowlisted output")
        except ApiError as exc:
            assert exc.code == 400

        assert api.get_output_file(run_id, "timings.json")["bytes"] > 0

        # timings_detail.jsonl lives in the run dir, next to the artifact, not inside it.
        detail_rows = [
            {"v": 1, "seq": 1, "ts_ms": 1797002785000, "dur_ns": 100, "lang": "java",
             "name": "jdt.batch_parse", "status": "ok", "scope": {"kind": "run"}},
            {"v": 1, "seq": 2, "ts_ms": 1797002785100, "dur_ns": 200, "lang": "rust",
             "name": "difft.process", "status": "ok", "scope": {"kind": "run"}},
            {"v": 1, "seq": 3, "ts_ms": 1797002785200, "dur_ns": 300, "lang": "java",
             "name": "jdt.batch_parse", "status": "ok", "scope": {"kind": "run"}},
        ]
        detail = data / run_id / "timings_detail.jsonl"
        detail.write_text(
            "".join(json.dumps(row) + "\n" for row in detail_rows), encoding="utf-8"
        )
        detail_file = api.get_output_file(run_id, "timings_detail.jsonl", max_bytes=64)
        assert detail_file["bytes"] == detail.stat().st_size, detail_file
        assert detail_file["truncated"] is True
        try:
            api.get_output_file(run_id, "outputs/timings_detail.jsonl")
            raise AssertionError("expected 400 for detail file under outputs/")
        except ApiError as exc:
            assert exc.code == 400

        run = api.get_run(run_id)
        assert run["duration_ms"] == 1500, run
        assert run["finished_at"] == "2026-12-11T16:46:26Z", run
        assert run["timings"] == [{"name": "java", "duration_ms": 1100, "status": "ok"}]
        assert run["timings_available"] is True
        pipeline = api.get_pipeline(run_id)
        assert pipeline["timings_available"] is True
        assert pipeline["total_ms"] == 1500
        detail_summary = pipeline["timings_detail"]
        assert detail_summary["available"] is True, detail_summary
        assert detail_summary["events"] == 3, detail_summary
        assert detail_summary["languages"] == ["java", "rust"], detail_summary
        assert detail_summary["by_name"] == {"difft.process": 1, "jdt.batch_parse": 2}, detail_summary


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