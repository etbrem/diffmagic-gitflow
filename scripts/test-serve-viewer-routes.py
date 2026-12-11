#!/usr/bin/env python3
"""HTTP checks: Docker serve opens the local viewer without GitHub auth routes."""
from __future__ import annotations

import json
import socket
import sys
import tempfile
import threading
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVE = ROOT / "docker" / "serve.py"
APP = ROOT / "app"


def load_serve():
    import importlib.util

    spec = importlib.util.spec_from_file_location("diffmagic_serve_routes", SERVE)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(module)
    return module


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main() -> None:
    serve = load_serve()
    port = free_port()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / "manifest.json").write_text(
            json.dumps({"schema_version": 2, "artifact_name": "x", "input_references": {}}),
            encoding="utf-8",
        )
        server = serve.ThreadingHTTPServer(
            ("127.0.0.1", port),
            serve.Handler,
        )
        serve.Handler.data_root = data
        serve.Handler.app_root = APP.resolve()
        serve.Handler.server_config = serve.ServerConfig.from_environ()
        serve.Handler.api = serve.ApiService(data, serve.Handler.server_config)
        serve.Handler.mcp_upstream_port = None
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        def get(path: str) -> tuple[int, dict[str, str], bytes]:
            conn = HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("GET", path)
            response = conn.getresponse()
            headers = {k: v for k, v in response.getheaders()}
            body = response.read()
            conn.close()
            return response.status, headers, body

        for path in ("/", "/index.html", "/auth/", "/auth/index.html", "/auth/callback/"):
            status, headers, _ = get(path)
            assert status == 302, (path, status)
            location = headers.get("Location", headers.get("location", ""))
            assert location.startswith("/viewer.html"), (path, location)

        status, _, body = get("/viewer.html")
        assert status == 200, status
        text = body.decode("utf-8")
        assert "startLocalViewer" in text
        assert "auth/" not in text

        status, _, body = get("/api/config")
        assert status == 200
        config = json.loads(body.decode("utf-8"))
        assert config.get("mode") == "local"

        server.shutdown()

    print("serve viewer route tests passed")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)