#!/usr/bin/env python3
"""HTTP checks: /api/runs/<id>/pipeline returns step timings and logs."""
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

RUN_ID = "0123456789ab"
# a header longer than the smallest tail so ?tail=1024 really truncates
RUN_LOG = "header " + "h" * 2000 + "\n" + "\n".join(f"line {index}" for index in range(40)) + "\n"
OUTPUT_LOG = "maven: analysis finished\n"


def load_serve():
    import importlib.util

    spec = importlib.util.spec_from_file_location("diffmagic_serve_pipeline", SERVE)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(module)
    return module


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def write_run(data: Path) -> None:
    run_dir = data / RUN_ID
    artifact = run_dir / f"diffmagic-{RUN_ID}"
    (artifact / "outputs").mkdir(parents=True)
    (artifact / "manifest.json").write_text(
        json.dumps(
            {
                "schema_version": 2,
                "artifact_name": f"diffmagic-{RUN_ID}",
                "identity": {"short_hash": RUN_ID},
                "input_references": {
                    "source_repository": "acme/demo",
                    "before_sha": "a" * 40,
                    "after_sha": "b" * 40,
                },
            }
        ),
        encoding="utf-8",
    )
    (artifact / "outputs" / "log.txt").write_text(OUTPUT_LOG, encoding="utf-8")
    (run_dir / "timings.json").write_text(
        json.dumps(
            {
                "schema_version": 1,
                "started_ms": 1000,
                "finished_ms": 11_000,
                "total_ms": 10_000,
                "steps": [
                    {"name": "materialize", "started_ms": 1000, "ended_ms": 4000, "duration_ms": 3000, "status": "ok"},
                    {"name": "java", "started_ms": 4000, "ended_ms": 10_000, "duration_ms": 6000, "status": "ok"},
                    {"name": "package", "started_ms": 10_000, "ended_ms": 11_000, "duration_ms": 1000, "status": "failed"},
                ],
            }
        ),
        encoding="utf-8",
    )
    jobs = data / ".jobs"
    jobs.mkdir()
    (jobs / f"{RUN_ID}.log").write_text(RUN_LOG, encoding="utf-8")


def main() -> None:
    serve = load_serve()
    port = free_port()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_run(data)
        server = serve.ThreadingHTTPServer(("127.0.0.1", port), serve.Handler)
        serve.Handler.data_root = data
        serve.Handler.app_root = APP.resolve()
        serve.Handler.server_config = serve.ServerConfig.from_environ()
        serve.Handler.api = serve.ApiService(data, serve.Handler.server_config)
        serve.Handler.mcp_upstream_port = None
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        def get(path: str) -> tuple[int, bytes]:
            conn = HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("GET", path)
            response = conn.getresponse()
            body = response.read()
            conn.close()
            return response.status, body

        status, body = get(f"/api/runs/{RUN_ID}/pipeline")
        assert status == 200, status
        payload = json.loads(body.decode("utf-8"))
        assert payload["run_id"] == RUN_ID, payload
        assert payload["status"] == "done", payload
        assert payload["source_repository"] == "acme/demo", payload
        assert payload["timings_available"] is True, payload
        assert payload["total_ms"] == 10_000, payload
        assert [step["name"] for step in payload["steps"]] == ["materialize", "java", "package"], payload
        assert payload["steps"][2]["status"] == "failed", payload
        assert set(payload["logs"]) == {"run", "output"}, payload
        assert payload["logs"]["run"]["text"].strip().endswith("line 39"), payload["logs"]["run"]
        assert payload["logs"]["output"]["text"] == OUTPUT_LOG, payload["logs"]["output"]
        assert payload["logs"]["run"]["truncated"] is False, payload["logs"]["run"]

        # `tail` caps the returned log text but reports the full size.
        status, body = get(f"/api/runs/{RUN_ID}/pipeline?tail=1024")
        assert status == 200, status
        tailed = json.loads(body.decode("utf-8"))
        assert tailed["log_tail_bytes"] == 1024, tailed["log_tail_bytes"]  # echoes the effective tail
        assert tailed["logs"]["run"]["truncated"] is True, tailed["logs"]["run"]
        assert tailed["logs"]["run"]["bytes"] > tailed["logs"]["run"]["returned_bytes"], tailed["logs"]["run"]

        status, _ = get("/api/runs/ffffffffffff/pipeline")
        assert status == 404, status
        status, _ = get("/api/runs/..%2Fetc/pipeline")
        assert status in (400, 404), status

        # Runs without timings still serve logs.
        other = data / "fedcba987654"
        (other / "artifact" / "outputs").mkdir(parents=True)
        (other / "artifact" / "manifest.json").write_text(
            json.dumps({"schema_version": 2, "artifact_name": "artifact", "input_references": {}}),
            encoding="utf-8",
        )
        status, body = get("/api/runs/fedcba987654/pipeline")
        assert status == 200, status
        legacy = json.loads(body.decode("utf-8"))
        assert legacy["steps"] == [], legacy
        assert legacy["timings_available"] is False, legacy

        server.shutdown()

    print("serve pipeline tests passed")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)
