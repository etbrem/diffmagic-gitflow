#!/usr/bin/env python3
"""Static viewer host and local artifact API for Diffmagic Docker."""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse
import zipfile

DOCKER_DIR = Path(__file__).resolve().parent
if str(DOCKER_DIR) not in sys.path:
    sys.path.insert(0, str(DOCKER_DIR))
from rate_limit import TokenBucketLimiter  # noqa: E402
from repo_git import safe_repo_relative_path, validate_sha_label  # noqa: E402
from request_log import log_event  # noqa: E402
from run_queue import RunQueue  # noqa: E402
from server_config import ServerConfig  # noqa: E402

CACHE_ROOT = Path(os.environ.get("DIFFMAGIC_REPO_CACHE", "/cache/repos"))


@dataclass
class RunRef:
    run_id: str
    manifest_path: Path | None = None
    artifact_dir: Path | None = None
    zip_path: Path | None = None


def _load_manifest(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def discover_runs(data_root: Path) -> list[RunRef]:
    if not data_root.is_dir():
        return []
    by_id: dict[str, RunRef] = {}

    def put(ref: RunRef) -> None:
        existing = by_id.get(ref.run_id)
        if existing is None:
            by_id[ref.run_id] = ref
            return
        for field in ("manifest_path", "artifact_dir", "zip_path"):
            if getattr(ref, field) and not getattr(existing, field):
                setattr(existing, field, getattr(ref, field))

    if (data_root / "manifest.json").is_file():
        put(RunRef(data_root.name, manifest_path=data_root / "manifest.json", artifact_dir=data_root))

    for zip_path in sorted(data_root.glob("*.zip")):
        put(RunRef(zip_path.stem, zip_path=zip_path))

    for entry in sorted(data_root.iterdir()):
        if not entry.is_dir() or entry.name == ".jobs":
            continue
        if (entry / "manifest.json").is_file():
            put(RunRef(entry.name, manifest_path=entry / "manifest.json", artifact_dir=entry))
            continue
        nested_manifests = sorted(entry.glob("*/manifest.json"))
        if nested_manifests:
            for manifest in nested_manifests:
                artifact_dir = manifest.parent
                put(
                    RunRef(
                        entry.name,
                        manifest_path=manifest,
                        artifact_dir=artifact_dir,
                    )
                )
            continue
        zips = sorted(entry.glob("*.zip"))
        if zips:
            put(RunRef(entry.name, zip_path=zips[0]))

    return sorted(by_id.values(), key=lambda item: item.run_id)


def list_runs(data_root: Path, queue: RunQueue | None = None) -> list[dict]:
    runs: list[dict] = []
    if queue is not None:
        for active in queue.list_active():
            active.setdefault("artifact_name", active.get("id"))
            runs.append(active)

    for ref in discover_runs(data_root):
        payload = _load_manifest(ref.manifest_path) if ref.manifest_path else None
        if payload is None and ref.zip_path and ref.zip_path.is_file():
            with zipfile.ZipFile(ref.zip_path) as zf:
                if "manifest.json" in zf.namelist():
                    payload = json.loads(zf.read("manifest.json"))
        if payload is None:
            if queue and queue.get(ref.run_id) and queue.get(ref.run_id).status != "done":
                continue
            continue
        source = payload.get("input_references", {}).get("source_repository")
        runs.append(
            {
                "id": ref.run_id,
                "status": "done",
                "artifact_name": payload.get("artifact_name", ref.run_id),
                "identity": payload.get("identity", {}),
                "source_repository": source,
            }
        )
    return runs


def resolve_run(ref_id: str, data_root: Path) -> RunRef | None:
    for ref in discover_runs(data_root):
        if ref.run_id == ref_id:
            return ref
    return None


def run_status_payload(ref_id: str, data_root: Path, queue: RunQueue | None) -> dict | None:
    if queue is not None:
        job_public = queue.get_public(ref_id)
        if job_public is not None:
            return job_public
    ref = resolve_run(ref_id, data_root)
    if ref is None:
        return None
    payload = _load_manifest(ref.manifest_path) if ref.manifest_path else None
    if payload is None:
        return None
    source = payload.get("input_references", {}).get("source_repository")
    return {
        "id": ref.run_id,
        "status": "done",
        "artifact_name": payload.get("artifact_name", ref.run_id),
        "identity": payload.get("identity", {}),
        "source_repository": source,
    }


def artifact_zip_path(data_root: Path, ref: RunRef) -> Path | None:
    if ref.artifact_dir and (ref.artifact_dir / "manifest.json").is_file():
        parent = ref.artifact_dir.parent
        transient = parent / f"{ref.artifact_dir.name}.zip"
        with zipfile.ZipFile(transient, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for path in ref.artifact_dir.rglob("*"):
                if path.is_file():
                    zf.write(path, path.relative_to(ref.artifact_dir).as_posix())
        return transient
    if ref.zip_path and ref.zip_path.is_file():
        return ref.zip_path
    return None


def validate_run_id(run_id: str) -> bool:
    if not run_id or run_id.startswith("/") or ".." in run_id:
        return False
    if any(ch in run_id for ch in ("\x00", "\\", "/")):
        return False
    return True


def git_show_file(repository: str, rev: str, rel_path: str) -> bytes | None:
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repository or ""):
        return None
    rev = validate_sha_label("ref", rev)
    safe_repo_relative_path(rel_path)
    if "/" not in repository:
        return None
    owner, repo = repository.split("/", 1)
    repo_dir = CACHE_ROOT / owner / repo
    if not (repo_dir / ".git").is_dir():
        return None
    result = subprocess.run(
        ["git", "-C", str(repo_dir), "show", f"{rev}:{rel_path}"],
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode != 0:
        return None
    return result.stdout


class Handler(BaseHTTPRequestHandler):
    data_root: Path
    app_root: Path
    server_config: ServerConfig
    run_queue: RunQueue | None = None
    rate_limiter: TokenBucketLimiter | None = None

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        if not self.server_config.structured_logs:
            return
        log_event("http.access", message=fmt % args, path=getattr(self, "path", ""))

    def _client_ip(self) -> str:
        forwarded = self.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        return forwarded or (self.client_address[0] if self.client_address else "unknown")

    def _check_bearer(self, *, for_post: bool) -> bool:
        cfg = self.server_config
        required = cfg.auth_required_for_post() if for_post else cfg.auth_required_for_get()
        if not required:
            return True
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return False
        token = auth[7:].strip()
        return token == cfg.api_key

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 65_536:
            raise ValueError("Request body must be 1–65536 bytes of JSON")
        raw = self.rfile.read(length)
        payload = json.loads(raw.decode("utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("JSON body must be an object")
        return payload

    def _json_response(self, status: int, payload: object) -> None:
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path != "/api/runs":
            self.send_error(404)
            return
        if not self._check_bearer(for_post=True):
            self._json_response(401, {"error": "Unauthorized"})
            return
        queue = self.run_queue
        if queue is None or not queue.posts_enabled():
            self.send_error(405)
            return
        if self.rate_limiter is not None and not self.rate_limiter.allow(self._client_ip()):
            self._json_response(429, {"error": "Rate limit exceeded"})
            return
        try:
            body = self._read_json_body()
            job = queue.enqueue(
                body.get("repo_url") or body.get("repository") or "",
                body.get("before") or "",
                body.get("after") or "",
            )
            public = queue.get_public(job.id) or job.to_public()
            status = 200 if public.get("cached") else 202
            self._json_response(status, public)
        except PermissionError as exc:
            self._json_response(403, {"error": str(exc)})
        except OverflowError as exc:
            self._json_response(503, {"error": str(exc)})
        except (ValueError, json.JSONDecodeError) as exc:
            self._json_response(400, {"error": str(exc)})

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path
        if path == "/healthz":
            queue = self.run_queue
            active = queue.active_count() if queue else 0
            self._json_response(
                200,
                {
                    "status": "ok",
                    "queue_active": active,
                    "post_enabled": bool(queue and queue.posts_enabled()),
                },
            )
            return
        if path.startswith("/api/") and not self._check_bearer(for_post=False):
            self._json_response(401, {"error": "Unauthorized"})
            return
        if path == "/api/config":
            allow_post = self.run_queue is not None and self.run_queue.posts_enabled()
            auth = bool(self.server_config.api_key)
            body = json.dumps(
                {
                    "mode": "local",
                    "schema_version": 2,
                    "allow_post_runs": allow_post,
                    "auth_required_post": self.server_config.auth_required_for_post(),
                    "auth_required_get": self.server_config.auth_required_for_get(),
                    "api_key_configured": auth,
                },
                indent=2,
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/api/runs":
            body = json.dumps(list_runs(self.data_root, self.run_queue), indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/api/runs/") and path.endswith("/artifact.zip"):
            run_id = unquote(path[len("/api/runs/") : -len("/artifact.zip")])
            if not validate_run_id(run_id):
                self.send_error(400)
                return
            ref = resolve_run(run_id, self.data_root)
            if ref is None:
                self.send_error(404)
                return
            artifact = artifact_zip_path(self.data_root, ref)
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
        if path.startswith("/api/runs/") and "/files/" not in path and not path.endswith(".zip"):
            run_id = unquote(path[len("/api/runs/") :].rstrip("/"))
            if not validate_run_id(run_id):
                self.send_error(400)
                return
            payload = run_status_payload(run_id, self.data_root, self.run_queue)
            if payload is None:
                self.send_error(404)
                return
            self._json_response(200, payload)
            return
        if path.startswith("/api/runs/") and "/files/" in path:
            suffix = path[len("/api/runs/") :]
            run_id, _, file_part = suffix.partition("/files/")
            run_id = unquote(run_id)
            if not validate_run_id(run_id):
                self.send_error(400)
                return
            try:
                rel_path = safe_repo_relative_path(unquote(file_part))
            except ValueError:
                self.send_error(400)
                return
            query = parse_qs(parsed.query)
            rev = (query.get("ref") or [""])[0]
            if not rev:
                self.send_error(400)
                return
            ref = resolve_run(run_id, self.data_root)
            if ref is None or ref.manifest_path is None:
                self.send_error(404)
                return
            manifest = _load_manifest(ref.manifest_path)
            repository = manifest.get("input_references", {}).get("source_repository") if manifest else None
            if not repository:
                self.send_error(404)
                return
            content = git_show_file(repository, rev, rel_path)
            if content is None:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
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
    config = ServerConfig.from_environ()
    Handler.data_root = args.data.resolve()
    Handler.app_root = args.app.resolve()
    Handler.server_config = config
    Handler.rate_limiter = (
        TokenBucketLimiter(rate_per_min=config.rate_limit_per_min, burst=config.rate_limit_burst)
        if config.rate_limit_per_min > 0
        else None
    )
    Handler.run_queue = RunQueue(Handler.data_root, config=config) if config.allow_post_runs else None
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    log_event("serve.start", host=args.host, port=args.port, data=str(Handler.data_root))
    print(f"Serving Diffmagic viewer on http://{args.host}:{args.port} (data={Handler.data_root})")
    server.serve_forever()


if __name__ == "__main__":
    main()