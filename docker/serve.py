#!/usr/bin/env python3
"""Minimal static viewer host and local artifact listing for Diffmagic Docker."""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse
import zipfile


def list_runs(data_root: Path) -> list[dict]:
    runs: list[dict] = []
    if not data_root.is_dir():
        return runs
    for entry in sorted(data_root.iterdir()):
        if not entry.is_dir():
            continue
        manifest = next(entry.glob("*/manifest.json"), None)
        if manifest is None:
            continue
        try:
            payload = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        runs.append(
            {
                "id": entry.name,
                "artifact_name": payload.get("artifact_name", entry.name),
                "identity": payload.get("identity", {}),
            }
        )
    return runs


def find_artifact_zip(data_root: Path, run_id: str) -> Path | None:
    run_dir = data_root / run_id
    if not run_dir.is_dir():
        return None
    zips = list(run_dir.glob("*.zip"))
    if zips:
        return zips[0]
    # Build a transient zip from the staged directory if needed.
    for candidate in run_dir.iterdir():
        if candidate.is_dir() and (candidate / "manifest.json").is_file():
            target = run_dir / f"{candidate.name}.zip"
            if not target.is_file():
                with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                    for path in candidate.rglob("*"):
                        if path.is_file():
                            zf.write(path, path.relative_to(candidate).as_posix())
            return target
    return None


class Handler(BaseHTTPRequestHandler):
    data_root: Path
    app_root: Path

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        return

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path
        if path == "/api/runs":
            body = json.dumps(list_runs(self.data_root), indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/api/runs/") and path.endswith("/artifact.zip"):
            run_id = unquote(path[len("/api/runs/") : -len("/artifact.zip")])
            if ".." in run_id or run_id.startswith("/"):
                self.send_error(400)
                return
            artifact = find_artifact_zip(self.data_root, run_id)
            if artifact is None or not artifact.is_file():
                self.send_error(404)
                return
            data = artifact.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/zip")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        rel = path.lstrip("/") or "index.html"
        if ".." in rel.split("/"):
            self.send_error(400)
            return
        file_path = (self.app_root / rel).resolve()
        if not str(file_path).startswith(str(self.app_root.resolve())):
            self.send_error(403)
            return
        if file_path.is_dir():
            file_path = file_path / "index.html"
        if not file_path.is_file():
            self.send_error(404)
            return
        content = file_path.read_bytes()
        mime, _ = mimetypes.guess_type(str(file_path))
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--app", type=Path, required=True)
    args = parser.parse_args()
    Handler.data_root = args.data.resolve()
    Handler.app_root = args.app.resolve()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Serving Diffmagic viewer on http://{args.host}:{args.port} (data={Handler.data_root})")
    server.serve_forever()


if __name__ == "__main__":
    main()