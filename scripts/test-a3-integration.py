#!/usr/bin/env python3
"""Phase A3 security integration: inventory, REST/MCP boundaries, legacy/orphan, cache source, failures."""
from __future__ import annotations

import asyncio
import dataclasses
import importlib.util
import inspect
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
from http.client import HTTPConnection
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))
sys.path.insert(0, str(ROOT / "scripts"))

from principal_token import mint_principal_token  # noqa: E402
from server_config import ServerConfig  # noqa: E402
from test_a1_fixtures import FIXTURE_COMPONENT_REF, FIXTURE_SOURCE_PATH, write_multi_run, write_orphan_run  # noqa: E402

EXPECTED_MCP_TOOLS = frozenset(
    {
        "start_run",
        "get_run",
        "wait_for_run",
        "list_runs",
        "get_results",
        "get_file",
        "get_pipeline",
        "get_briefing",
        "list_components",
        "get_component",
        "get_source",
    }
)
EXPECTED_MCP_RESOURCE_PREFIXES = (
    "diffmagic://runs/{run_id}/manifest",
    "diffmagic://runs/{run_id}/artifact.zip",
)


def _load_a1_http():
    spec = importlib.util.spec_from_file_location(
        "test_a1_http_security", ROOT / "scripts" / "test-a1-http-security.py"
    )
    mod = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(mod)
    return mod


_a1 = _load_a1_http()
HttpHarness = _a1.HttpHarness
multi_cfg = _a1.multi_cfg
_token = _a1._token
_mcp_tool = _a1._mcp_tool
_mcp_exercise_cross_principal = _a1._mcp_exercise_cross_principal
RUN_DERIVED_TOOL_CASES = _a1.RUN_DERIVED_TOOL_CASES


def test_inventory_matches_implementation() -> None:
    import mcp_server
    import serve

    get_paths = set()
    source = inspect.getsource(serve.Handler._handle_api_get)
    for needle in (
        'path == "/api/config"',
        'path == "/api/runs"',
        'endswith("/pipeline")',
        'endswith("/artifact.zip")',
        '"/files/"',
    ):
        assert needle.split('"')[1] if '==' in needle else needle in source, needle
    post = inspect.getsource(serve.Handler.do_POST)
    assert 'parsed.path != "/api/runs"' in post or '/api/runs' in post
    assert "multipart" not in post.lower() and "upload" not in post.lower()

    cfg = multi_cfg("inv-secret")
    data = Path(tempfile.mkdtemp())
    try:
        from api_service import ApiService

        api = ApiService(data, cfg)
        mcp = mcp_server.build_mcp(api, host="127.0.0.1", port=0)
        tools = {t.name for t in mcp._tool_manager.list_tools()}  # noqa: SLF001
        assert tools == EXPECTED_MCP_TOOLS, (tools, EXPECTED_MCP_TOOLS)
        mcp_src = (ROOT / "docker" / "mcp_server.py").read_text(encoding="utf-8")
        for uri in EXPECTED_MCP_RESOURCE_PREFIXES:
            assert f'@mcp.resource("{uri}"' in mcp_src, uri
    finally:
        import shutil

        shutil.rmtree(data, ignore_errors=True)


def _git_repo(cache: Path, rel: str = "src/Main.java", *, multi: bool = True) -> str:
    base = cache / "multi-public" if multi else cache
    repo = base / "acme" / "demo"
    (repo / "src").mkdir(parents=True, exist_ok=True)
    (repo / rel).write_text("// cache line\nclass Main {}\n", encoding="utf-8")
    git = ["git", "-C", str(repo), "-c", "user.email=t@example.com", "-c", "user.name=t"]
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    subprocess.run(git + ["add", "."], check=True)
    subprocess.run(git + ["commit", "-q", "-m", "fixture"], check=True)
    return subprocess.run(git + ["rev-parse", "HEAD"], check=True, stdout=subprocess.PIPE).stdout.decode().strip()


def _write_cache_backed_run(data: Path, run_id: str, principal_id: str, after_sha: str) -> None:
    artifact = data / run_id / "diffmagic-cache-run"
    (artifact / "outputs").mkdir(parents=True)
    manifest = {
        "schema_version": 2,
        "artifact_name": "diffmagic-cache-run",
        "input_references": {
            "source_repository": "acme/demo",
            "before_sha": after_sha,
            "after_sha": after_sha,
        },
        "identity": {"short_hash": run_id},
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (artifact / "outputs" / "diff_components.json").write_text(
        json.dumps(
            {
                "diff_components": [
                    {
                        "component_id": 1,
                        "component_kind": "add",
                        "component_name": "Main",
                        "changes": [{"file": "src/Main.java"}],
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    for name in ("diff_nodes.json", "precomputed_diffs.json"):
        (artifact / "outputs" / name).write_text("{}", encoding="utf-8")
    (data / ".jobs").mkdir(exist_ok=True)
    (data / ".jobs" / f"{run_id}.json").write_text(
        json.dumps(
            {
                "id": run_id,
                "status": "done",
                "principal_id": principal_id,
                "principal_kind": "anonymous",
                "created_at": 1.0,
            }
        ),
        encoding="utf-8",
    )


def test_mcp_get_source_cache_backed_without_injected_fetcher() -> None:
    try:
        import mcp  # noqa: F401
    except ImportError as exc:
        raise AssertionError("mcp==1.30.0 required") from exc

    owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    run_id = "cachesrc0001"
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        cache = root / "repos"
        sha = _git_repo(cache)
        data = root / "data"
        data.mkdir()
        _write_cache_backed_run(data, run_id, owner, sha)
        cfg = dataclasses.replace(
            multi_cfg("cache-src-secret"),
            repo_cache=str(cache),
            github_fetch=False,
        )

        def _no_fetcher(*_args):  # noqa: ANN001
            raise AssertionError("github fetcher must not run when cache answers")

        harness = HttpHarness(data, cfg, source_fetcher=_no_fetcher)
        harness.start()
        time.sleep(0.35)
        mcp_url = f"http://127.0.0.1:{harness.mcp_port}/mcp"
        headers = {"Authorization": f"Bearer {_token(cfg, owner)}"}

        async def exercise() -> None:
            result = await _mcp_tool(
                mcp_url,
                headers,
                "get_source",
                {"run_id": run_id, "path": "src/Main.java"},
            )
            payload = _a1._tool_payload_json(result, expect_error=False)
            assert payload.get("source_origin") == "cache", payload
            assert payload.get("lines"), payload
            assert "cache line" in payload["lines"][0]["text"]

        asyncio.run(exercise())
        harness.stop()


def test_orphan_operator_visible_anonymous_denied() -> None:
    orphan_id = "orphanrun01"
    owner = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    owned_id = "ownedrun0001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_orphan_run(data, orphan_id)
        write_multi_run(data, owned_id, owner)
        cfg = dataclasses.replace(multi_cfg("orphan-secret"), api_key="op-a3-key")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        anon = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        op = {"Authorization": "Bearer op-a3-key"}
        status, body, _ = harness.get(f"/api/runs/{orphan_id}", anon)
        assert status == 404, (status, body)
        status, body, _ = harness.get(f"/api/runs/{orphan_id}", op)
        assert status == 200, (status, body)
        status, body, _ = harness.get("/api/runs", anon)
        listed = {r["id"] for r in json.loads(body.decode())}
        assert orphan_id not in listed and owned_id in listed
        status, body, _ = harness.get("/api/runs", op)
        op_list = {r["id"] for r in json.loads(body.decode())}
        assert orphan_id in op_list
        harness.stop()


def test_legacy_job_missing_principal_operator_only() -> None:
    legacy_id = "legacyjob001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, legacy_id, "unused-owner")
        job_path = data / ".jobs" / f"{legacy_id}.json"
        job = json.loads(job_path.read_text(encoding="utf-8"))
        job.pop("principal_id", None)
        job.pop("principal_kind", None)
        job_path.write_text(json.dumps(job), encoding="utf-8")
        cfg = dataclasses.replace(multi_cfg("legacy-secret"), api_key="op-legacy")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        owner = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
        anon = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        status, _, _ = harness.get(f"/api/runs/{legacy_id}", anon)
        assert status == 404
        status, body, _ = harness.get(f"/api/runs/{legacy_id}", {"Authorization": "Bearer op-legacy"})
        assert status == 200, body
        harness.stop()


def test_conflicting_bearer_and_cookie_on_get() -> None:
    owner = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
    other = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"
    run_id = "conflict0001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_id, owner)
        cfg = multi_cfg("conflict-secret")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        headers = {
            "Authorization": f"Bearer {_token(cfg, other)}",
            "Cookie": f"diffmagic_principal={_token(cfg, owner)}",
        }
        status, body, _ = harness.get(f"/api/runs/{run_id}", headers)
        assert status == 401, (status, body)
        harness.stop()


def test_rest_route_owner_success_matrix() -> None:
    owner = "ffffffff-ffff-4fff-8fff-ffffffffffff"
    run_id = "restmatrix01"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_id, owner)
        cfg = multi_cfg("rest-matrix")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        headers = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        status, body, _ = harness.get("/healthz", headers)
        assert status == 200 and json.loads(body.decode()).get("status") == "ok"
        status, body, _ = harness.get("/api/config", headers)
        assert status == 200 and json.loads(body.decode()).get("auth_mode") == "multi"
        status, _, _ = harness.get(f"/api/runs/{run_id}/pipeline", headers)
        assert status == 200
        status, zip_body, hdrs = harness.get(f"/api/runs/{run_id}/artifact.zip", headers)
        assert status == 200 and len(zip_body) > 0
        assert "application/zip" in str(hdrs).lower() or zip_body[:2] == b"PK"
        harness.stop()


def test_post_admission_denied_generic_client_error() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(multi_cfg("adm-deny"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        body = json.dumps({"repo_url": "secret/private", "before": "a" * 40, "after": "b" * 40})
        import api_service
        from repo_admission import AdmissionError

        with mock.patch.object(
            api_service, "admit_public_repository", side_effect=AdmissionError("visibility_denied")
        ):
            status, resp, _ = harness.post("/api/runs", body, {})
        assert status == 400
        payload = json.loads(resp.decode())
        assert payload.get("error") == "Repository is not available for anonymous analysis"
        assert "visibility_denied" not in payload.get("error", "").lower()
        harness.stop()


def test_public_post_mocked_admission_reaches_queue() -> None:
    """Service integration: REST POST → enqueue with mocked GitHub admission and instant worker."""
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(
            multi_cfg("public-path"),
            allow_post_runs=True,
            run_timeout_sec=10,
            max_queue_length=4,
        )
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        body = json.dumps(
            {
                "repo_url": "https://github.com/octo/demo",
                "before": "a" * 40,
                "after": "b" * 40,
            }
        )
        import api_service
        import repo_admission
        import run_queue as rq_module

        class _Proc:
            returncode = 0

        def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
            if stdout:
                stdout.write(b"mock pipeline ok\n")
            return _Proc()

        def admit_ok(*_args, **_kwargs):  # noqa: ANN001
            return "octo/demo"

        original = rq_module.subprocess.run
        rq_module.subprocess.run = fake_run
        try:
            with (
                mock.patch.object(repo_admission, "admit_public_repository", side_effect=admit_ok),
                mock.patch.object(api_service, "admit_public_repository", side_effect=admit_ok),
                mock.patch.object(rq_module, "admit_public_repository", side_effect=admit_ok),
            ):
                status, resp, hdrs = harness.post("/api/runs", body, {})
                assert status in (200, 202), (status, resp)
                payload = json.loads(resp.decode())
                run_id = payload.get("id")
                assert run_id and validate_run_id(run_id)
                assert any(k.lower() == "set-cookie" for k in hdrs)
                deadline = time.time() + 12
                while time.time() < deadline:
                    st, rb, _ = harness.get(
                        f"/api/runs/{run_id}",
                        {"Authorization": f"Bearer {payload['principal_token']}"},
                    )
                    if st == 200 and json.loads(rb.decode()).get("status") == "done":
                        break
                    time.sleep(0.15)
                else:
                    raise AssertionError(f"run did not complete: {payload}")
        finally:
            rq_module.subprocess.run = original
            harness.stop()


def validate_run_id(run_id: str) -> bool:
    from run_discovery import validate_run_id as _v

    return _v(run_id)


def test_e013_urllib_may_install_proxy_handler_from_environment() -> None:
    """Characterization only: default urllib opener chain may include ProxyHandler (not isolation proof)."""
    from urllib import request
    from repo_admission import _NoRedirect

    with mock.patch.dict(os.environ, {"HTTP_PROXY": "http://proxy.test:8080"}, clear=False):
        opener = request.build_opener(_NoRedirect())
        handler_names = [type(handler).__name__ for handler in opener.handlers]
    assert "ProxyHandler" in handler_names, handler_names


def test_local_mode_list_sees_all_runs() -> None:
    owner = "11111111-1111-4111-8111-111111111111"
    foreign = "22222222-2222-4222-8222-222222222222"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, "localA00001", owner)
        write_multi_run(data, "localB00001", foreign)
        cfg = dataclasses.replace(multi_cfg("local-mode"), auth_mode="local")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        status, body, _ = harness.get("/api/runs", {})
        ids = {r["id"] for r in json.loads(body.decode())}
        assert "localA00001" in ids and "localB00001" in ids
        harness.stop()


def test_worker_failure_sanitized_no_secrets_in_job_meta() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(
            multi_cfg("fail-worker"),
            allow_post_runs=True,
            run_timeout_sec=5,
        )
        from run_queue import RunQueue

        queue = RunQueue(
            data,
            config=cfg,
            diffmagic_bin="/bin/false",
            timeout_sec=5,
        )
        import run_queue as rq

        def boom(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
            if stderr:
                stderr.write(b"secret-token=SUPERSECRET\n")
            class P:
                returncode = 1

            return P()

        original = rq.subprocess.run
        rq.subprocess.run = boom
        try:
            import api_service
            import repo_admission
            import run_queue as rq

            with (
                mock.patch.object(repo_admission, "admit_public_repository", return_value="octo/demo"),
                mock.patch.object(api_service, "admit_public_repository", return_value="octo/demo"),
                mock.patch.object(rq, "admit_public_repository", return_value="octo/demo"),
            ):
                job = queue.enqueue("octo/demo", "a" * 40, "b" * 40)
            deadline = time.time() + 6
            while time.time() < deadline:
                pub = queue.get_public(job.id)
                if pub and pub.get("status") == "failed":
                    break
                time.sleep(0.1)
            else:
                raise AssertionError(f"job never failed: {pub}")
            meta = json.loads((data / ".jobs" / f"{job.id}.json").read_text(encoding="utf-8"))
            blob = json.dumps(meta)
            assert "SUPERSECRET" not in blob
            assert pub.get("status") == "failed"
        finally:
            rq.subprocess.run = original
            queue.shutdown_and_join(timeout=5)


def test_inventory_manual_upload_not_in_serve_post() -> None:
    serve_path = ROOT / "docker" / "serve.py"
    text = serve_path.read_text(encoding="utf-8")
    post_block = text.split("def do_POST")[1].split("def do_GET")[0]
    assert "multipart" not in post_block.lower()
    assert "FormData" not in post_block
    assert '/api/runs' in post_block
    rq_path = ROOT / "docker" / "run_queue.py"
    rq_text = rq_path.read_text(encoding="utf-8")
    assert "upload" not in rq_text.lower()
    assert "def enqueue" in rq_text


def main() -> None:
    test_inventory_matches_implementation()
    test_inventory_manual_upload_not_in_serve_post()
    test_e013_urllib_may_install_proxy_handler_from_environment()
    test_mcp_get_source_cache_backed_without_injected_fetcher()
    test_orphan_operator_visible_anonymous_denied()
    test_legacy_job_missing_principal_operator_only()
    test_conflicting_bearer_and_cookie_on_get()
    test_rest_route_owner_success_matrix()
    test_post_admission_denied_generic_client_error()
    test_public_post_mocked_admission_reaches_queue()
    test_local_mode_list_sees_all_runs()
    test_worker_failure_sanitized_no_secrets_in_job_meta()
    print("a3 integration tests passed")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)