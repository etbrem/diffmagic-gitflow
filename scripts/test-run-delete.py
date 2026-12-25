#!/usr/bin/env python3
"""Offline tests for deleting a run: ApiService.delete_run, RunQueue.forget, serve DELETE route."""
from __future__ import annotations

import importlib.util
import json
import socket
import sys
import tempfile
import threading
import time
import zipfile
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from api_service import ApiError, ApiService  # noqa: E402
from access_policy import RequestContext  # noqa: E402
from principal_token import mint_principal_token  # noqa: E402
from run_queue import RunJob, RunQueue  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _cfg(data: Path, **overrides) -> ServerConfig:
    values = dict(
        api_key=None,
        get_requires_api_key=False,
        allow_post_runs=False,
        run_timeout_sec=120,
        max_queue_length=4,
        rate_limit_per_min=0,
        rate_limit_burst=1,
        max_runs=0,
        max_data_bytes=0,
        max_run_age_sec=0,
        max_repo_bytes=0,
        repo_cache=str(data / "cache"),
        structured_logs=False,
        github_fetch=False,
    )
    values.update(overrides)
    return ServerConfig(**values)


def _write_run(data: Path, run_id: str, artifact: str = "diffmagic-abc123") -> Path:
    artifact_dir = data / run_id / artifact
    (artifact_dir / "outputs").mkdir(parents=True)
    (artifact_dir / "manifest.json").write_text(
        json.dumps(
            {
                "schema_version": 2,
                "artifact_name": artifact,
                "input_references": {"source_repository": "acme/demo"},
            }
        ),
        encoding="utf-8",
    )
    (artifact_dir / "outputs" / "result.txt").write_text("Unchanged IDs\n", encoding="utf-8")
    # artifact.zip is materialized next to the artifact dir on demand.
    (artifact_dir.parent / f"{artifact}.zip").write_bytes(b"zip")
    return artifact_dir


def _write_zip_run(data: Path, run_id: str) -> Path:
    path = data / f"{run_id}.zip"
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr(
            "manifest.json",
            json.dumps({"artifact_name": run_id, "input_references": {}}),
        )
    return path


def _queue(data: Path) -> RunQueue:
    queue = RunQueue(data, allow_post=False)
    (data / ".jobs").mkdir(parents=True, exist_ok=True)
    return queue


def test_delete_run_dir() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact_dir = _write_run(data, "run-a")
        queue = _queue(data)
        (data / ".jobs" / "run-a.json").write_text("{}", encoding="utf-8")
        (data / ".jobs" / "run-a.log").write_text("log\n", encoding="utf-8")
        (data / ".jobs" / "dedupe-index.json").write_text(
            json.dumps({"key-a": "run-a"}), encoding="utf-8"
        )
        queue._dedupe_index["key-a"] = "run-a"
        queue._jobs["run-a"] = RunJob(
            id="run-a",
            repo="acme/demo",
            before="a" * 40,
            after="b" * 40,
            status="done",
            created_at=time.time(),
            log_path=str(data / ".jobs" / "run-a.log"),
        )
        service = ApiService(data, _cfg(data), queue=queue)

        result = service.delete_run("run-a")
        assert result["deleted"] == "run-a", result
        assert result["freed_bytes"] > 0, result
        assert not (data / "run-a").exists()
        assert not artifact_dir.exists()
        assert not (data / "run-a" / "diffmagic-abc123.zip").exists()
        assert not (data / ".jobs" / "run-a.json").exists()
        assert not (data / ".jobs" / "run-a.log").exists()
        assert queue.get("run-a") is None
        assert "key-a" not in queue._dedupe_index
        on_disk = json.loads((data / ".jobs" / "dedupe-index.json").read_text(encoding="utf-8"))
        assert on_disk == {}
        assert all(run["id"] != "run-a" for run in service.list_runs())

        try:
            service.get_run("run-a")
            raise AssertionError("expected 404 after delete")
        except ApiError as exc:
            assert exc.code == 404, exc.code


def test_delete_zip_run() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        archive = _write_zip_run(data, "run-zip")
        queue = _queue(data)
        service = ApiService(data, _cfg(data), queue=queue)
        assert any(run["id"] == "run-zip" for run in service.list_runs())

        result = service.delete_run("run-zip")
        assert result["deleted"] == "run-zip"
        assert not archive.exists()
        try:
            service.delete_run("run-zip")
            raise AssertionError("expected 404 on the second delete")
        except ApiError as exc:
            assert exc.code == 404, exc.code


def test_refuses_active_and_rejects_bad_ids() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact_dir = _write_run(data, "run-live")
        queue = _queue(data)
        queue._jobs["run-live"] = RunJob(
            id="run-live",
            repo="acme/demo",
            before="a" * 40,
            after="b" * 40,
            status="running",
            created_at=time.time(),
        )
        service = ApiService(data, _cfg(data), queue=queue)

        try:
            service.delete_run("run-live")
            raise AssertionError("expected 409 for a running run")
        except ApiError as exc:
            assert exc.code == 409, exc.code
        assert artifact_dir.exists()

        for bad in ("../etc", "a/b", ""):
            try:
                service.delete_run(bad)
                raise AssertionError(f"expected 400 for {bad!r}")
            except ApiError as exc:
                assert exc.code == 400, (bad, exc.code)

        try:
            service.delete_run("run-nope")
            raise AssertionError("expected 404 for unknown run")
        except ApiError as exc:
            assert exc.code == 404, exc.code


def test_delete_respects_multi_principal_ownership() -> None:
    owner = "33333333-3333-4333-8333-333333333333"
    other = "44444444-4444-4444-8444-444444444444"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        _write_run(data, "run-owned")
        jobs = data / ".jobs"
        jobs.mkdir(exist_ok=True)
        (jobs / "run-owned.json").write_text(
            json.dumps({"id": "run-owned", "principal_id": owner, "principal_kind": "anonymous"}),
            encoding="utf-8",
        )
        secret = "s" * 48
        config = _cfg(data, auth_mode="multi", session_secret=secret)
        service = ApiService(data, config, queue=_queue(data))
        other_token, _ = mint_principal_token(secret, other, ttl_sec=3600)
        with service.principal_scope(RequestContext(bearer=other_token)):
            try:
                service.delete_run("run-owned")
                raise AssertionError("expected 404 for a run owned by another principal")
            except ApiError as exc:
                assert exc.code == 404, exc.code
        owner_token, _ = mint_principal_token(secret, owner, ttl_sec=3600)
        with service.principal_scope(RequestContext(bearer=owner_token)):
            result = service.delete_run("run-owned")
        assert result["deleted"] == "run-owned", result


def test_delete_refuses_symlink_outside_data_root() -> None:
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        data = base / "runs"
        outside = base / "outside"
        data.mkdir()
        outside.mkdir()
        (outside / "manifest.json").write_text(
            json.dumps({"artifact_name": "outside"}), encoding="utf-8"
        )
        (data / "run-link").symlink_to(outside, target_is_directory=True)
        service = ApiService(data, _cfg(data), queue=_queue(data))
        try:
            service.delete_run("run-link")
            raise AssertionError("expected path containment rejection")
        except ApiError as exc:
            assert exc.code == 400, exc.code
        assert (outside / "manifest.json").is_file()


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def test_serve_delete_route() -> None:
    spec = importlib.util.spec_from_file_location(
        "diffmagic_serve_delete", ROOT / "docker" / "serve.py"
    )
    serve = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(serve)

    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        _write_run(data, "run-http")
        queue = _queue(data)
        config = _cfg(data, api_key="secret")
        port = _free_port()
        server = serve.ThreadingHTTPServer(("127.0.0.1", port), serve.Handler)
        serve.Handler.data_root = data
        serve.Handler.app_root = (ROOT / "app").resolve()
        serve.Handler.server_config = config
        serve.Handler.api = ApiService(data, config, queue=queue)
        serve.Handler.mcp_upstream_port = None
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            def delete(path: str, token: str | None = None) -> tuple[int, bytes]:
                conn = HTTPConnection("127.0.0.1", port, timeout=5)
                headers = {"Authorization": f"Bearer {token}"} if token else {}
                conn.request("DELETE", path, headers=headers)
                response = conn.getresponse()
                body = response.read()
                conn.close()
                return response.status, body

            status, _ = delete("/api/runs/run-http")
            assert status == 401, status
            status, _ = delete("/api/runs/run-http", token="wrong")
            assert status == 401, status
            status, body = delete("/api/runs/run-http", token="secret")
            assert status == 200, (status, body)
            payload = json.loads(body.decode("utf-8"))
            assert payload["deleted"] == "run-http", payload
            assert payload["freed_bytes"] > 0, payload
            assert not (data / "run-http").exists()
            status, _ = delete("/api/runs/run-http", token="secret")
            assert status == 404, status
            status, _ = delete("/api/runs/../etc", token="secret")
            assert status in (400, 404), status
        finally:
            server.shutdown()
            server.server_close()


def main() -> None:
    test_delete_run_dir()
    test_delete_zip_run()
    test_refuses_active_and_rejects_bad_ids()
    test_delete_respects_multi_principal_ownership()
    test_delete_refuses_symlink_outside_data_root()
    test_serve_delete_route()
    print("run delete tests passed")


if __name__ == "__main__":
    main()
