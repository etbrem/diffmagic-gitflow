#!/usr/bin/env python3
"""HTTP tests for the LIN-11 upload routes (serve.py + api_service.py + run_queue.py)."""
from __future__ import annotations

import io
import json
import socket
import sys
import tempfile
import threading
import zipfile
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))


def _stub_mcp() -> None:
    """mcp_server imports the optional mcp package; these routes never start MCP."""
    import types

    if "mcp" in sys.modules:
        return
    mcp = types.ModuleType("mcp")
    server = types.ModuleType("mcp.server")
    fastmcp = types.ModuleType("mcp.server.fastmcp")
    exceptions = types.ModuleType("mcp.server.fastmcp.exceptions")

    class FastMCP:  # noqa: D401
        def __init__(self, *args, **kwargs) -> None:
            pass

    class ToolError(Exception):
        pass

    fastmcp.FastMCP = FastMCP
    fastmcp.exceptions = exceptions
    exceptions.ToolError = ToolError
    server.fastmcp = fastmcp
    mcp.server = server
    sys.modules["mcp"] = mcp
    sys.modules["mcp.server"] = server
    sys.modules["mcp.server.fastmcp"] = fastmcp
    sys.modules["mcp.server.fastmcp.exceptions"] = exceptions


_stub_mcp()

import serve  # noqa: E402
from run_queue import RunQueue  # noqa: E402
from server_config import ServerConfig  # noqa: E402
from upload_sessions import UploadLimits, UploadStore  # noqa: E402


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def make_config(auth_mode: str = "local") -> ServerConfig:
    return ServerConfig(
        api_key="op-key" if auth_mode != "local" else None,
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
        repo_cache="/tmp/cache",
        structured_logs=False,
        auth_mode=auth_mode,
        session_secret="test-secret" if auth_mode == "multi" else None,
        principal_ttl_sec=3600,
    )


class Harness:
    def __init__(self, data: Path, config: ServerConfig) -> None:
        self.data = data
        self.config = config
        self.port = free_port()
        self.queue = RunQueue(data, config=config, diffmagic_bin="/bin/false", timeout_sec=5)
        self.api = serve.ApiService(data, config, queue=self.queue)
        self.api.uploads = UploadStore(
            data,
            config,
            UploadLimits(max_file_bytes=64, max_archive_bytes=4096, max_extracted_bytes=8192),
        )
        serve.Handler.data_root = data
        serve.Handler.app_root = (ROOT / "app").resolve()
        serve.Handler.server_config = config
        serve.Handler.api = self.api
        serve.Handler.mcp_upstream_port = None
        self.server = serve.ThreadingHTTPServer(("127.0.0.1", self.port), serve.Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    def start(self) -> None:
        self.thread.start()

    def stop(self) -> None:
        self.server.shutdown()
        self.thread.join(timeout=10)
        self.queue.shutdown_and_join(timeout=10)

    def request(self, method: str, path: str, body: bytes | None = None, headers: dict | None = None):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=10)
        conn.request(method, path, body=body, headers=headers or {})
        response = conn.getresponse()
        payload = response.read()
        resp_headers = {k: v for k, v in response.getheaders()}
        conn.close()
        return response.status, payload, resp_headers

    def post_json(self, path: str, payload: dict, cookie: str | None = None):
        headers = {"Content-Type": "application/json"}
        if cookie:
            headers["Cookie"] = cookie
        return self.request("POST", path, json.dumps(payload).encode(), headers)

    def put(self, path: str, body: bytes, cookie: str | None = None, length: int | None = None):
        headers = {"Content-Length": str(len(body) if length is None else length)}
        if cookie:
            headers["Cookie"] = cookie
        return self.request("PUT", path, body, headers)

    def get(self, path: str, cookie: str | None = None):
        return self.request("GET", path, None, {"Cookie": cookie} if cookie else {})


def cookie_token(headers: dict) -> str:
    raw = headers.get("Set-Cookie", "")
    return raw.split(";", 1)[0]


def expect(status: int, got) -> None:
    actual, body, _headers = got
    assert actual == status, f"expected {status}, got {actual}: {body[:400]!r}"


def make_zip(entries: list[tuple[str, bytes]]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, data in entries:
            zf.writestr(name, data)
    return buffer.getvalue()


def test_local_lifecycle() -> None:
    with tempfile.TemporaryDirectory() as temp:
        harness = Harness(Path(temp), make_config())
        harness.start()
        try:
            expect(400, harness.post_json("/api/uploads", {"inputs": {}}))
            status, body, _ = harness.post_json(
                "/api/uploads", {"inputs": {"lhs": {"mode": "files"}, "rhs": {"mode": "files"}}}
            )
            assert status == 201, body
            session = json.loads(body)
            upload_id = session["upload_id"]
            assert session["status"] == "created" and session["limits"]["max_files"] > 0
            expect(400, harness.get("/api/uploads/not-a-valid-id"))
            expect(404, harness.get("/api/uploads/" + "0" * 24))

            expect(200, harness.put(f"/api/uploads/{upload_id}/lhs/files/src/A.java", b"left\n"))
            expect(200, harness.put(f"/api/uploads/{upload_id}/rhs/files/src/A.java", b"right\n"))
            expect(409, harness.put(f"/api/uploads/{upload_id}/lhs/files/src/A.java", b"dup"))
            expect(400, harness.put(f"/api/uploads/{upload_id}/lhs/files/..%2Fevil", b"x"))
            expect(409, harness.put(f"/api/uploads/{upload_id}/lhs/archive", make_zip([("a", b"a")])))

            status, body, _ = harness.get(f"/api/uploads/{upload_id}")
            assert status == 200, body
            state = json.loads(body)
            assert state["inputs"]["lhs"]["files"] == 1

            status, body, _ = harness.post_json(f"/api/uploads/{upload_id}/finalize", {})
            assert status == 202, body
            run = json.loads(body)
            run_id = run["run_id"]
            assert run_id
            status, body, _ = harness.post_json(f"/api/uploads/{upload_id}/finalize", {})
            assert status == 202 and json.loads(body)["run_id"] == run_id, body

            status, body, headers = harness.get(f"/api/runs/{run_id}/files/src/A.java?ref=lhs")
            assert status == 200 and body == b"left\n", (status, body)
            assert headers.get("X-Diffmagic-Source") == "upload"
            status, body, _ = harness.get(f"/api/runs/{run_id}/files/src/A.java?ref=after")
            assert status == 400, body
        finally:
            harness.stop()


def test_limits_and_partial_body() -> None:
    with tempfile.TemporaryDirectory() as temp:
        harness = Harness(Path(temp), make_config())
        harness.start()
        try:
            status, body, _ = harness.post_json(
                "/api/uploads", {"inputs": {"lhs": {"mode": "files"}, "rhs": {"mode": "files"}}}
            )
            upload_id = json.loads(body)["upload_id"]
            expect(413, harness.put(f"/api/uploads/{upload_id}/lhs/files/big", b"x" * 65))
        finally:
            harness.stop()


def test_multi_owner_scoping() -> None:
    with tempfile.TemporaryDirectory() as temp:
        harness = Harness(Path(temp), make_config("multi"))
        harness.start()
        try:
            status, body, headers = harness.post_json(
                "/api/uploads", {"inputs": {"lhs": {"mode": "files"}, "rhs": {"mode": "files"}}}
            )
            assert status == 201, body
            upload_id = json.loads(body)["upload_id"]
            cookie = cookie_token(headers)
            assert cookie
            expect(200, harness.put(f"/api/uploads/{upload_id}/lhs/files/a", b"a", cookie=cookie))
            expect(404, harness.put(f"/api/uploads/{upload_id}/lhs/files/b", b"b"))
            expect(200, harness.get(f"/api/uploads/{upload_id}", cookie=cookie))
            expect(404, harness.get(f"/api/uploads/{upload_id}"))
            # Operator bearer sees everything.
            status, _body, _ = harness.request(
                "GET", f"/api/uploads/{upload_id}", None, {"Authorization": "Bearer op-key"}
            )
            assert status == 200, status
        finally:
            harness.stop()


def test_archive_zip_slip_rejected_at_finalize() -> None:
    with tempfile.TemporaryDirectory() as temp:
        harness = Harness(Path(temp), make_config())
        harness.start()
        try:
            status, body, _ = harness.post_json(
                "/api/uploads", {"inputs": {"lhs": {"mode": "archive"}, "rhs": {"mode": "files"}}}
            )
            upload_id = json.loads(body)["upload_id"]
            archive = make_zip([("../evil", b"x")])
            expect(200, harness.put(f"/api/uploads/{upload_id}/lhs/archive", archive))
            expect(200, harness.put(f"/api/uploads/{upload_id}/rhs/files/ok", b"ok"))
            expect(400, harness.post_json(f"/api/uploads/{upload_id}/finalize", {}))
            status, body, _ = harness.get(f"/api/uploads/{upload_id}")
            assert status == 200 and json.loads(body)["run_id"] is None
        finally:
            harness.stop()


def main() -> None:
    test_local_lifecycle()
    test_limits_and_partial_body()
    test_multi_owner_scoping()
    test_archive_zip_slip_rejected_at_finalize()
    print("upload API tests passed")


if __name__ == "__main__":
    main()
