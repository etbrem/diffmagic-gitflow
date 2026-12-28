#!/usr/bin/env python3
"""Static viewer host and local artifact API for Diffmagic Docker."""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import signal
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

DOCKER_DIR = Path(__file__).resolve().parent
if str(DOCKER_DIR) not in sys.path:
    sys.path.insert(0, str(DOCKER_DIR))
from http_credentials import build_request_context, combine_cookie_header_fields  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from mcp_http_proxy import forward_mcp_request  # noqa: E402
from mcp_server import start_streamable_http_thread  # noqa: E402
from rate_limit import TokenBucketLimiter  # noqa: E402
from repo_git import safe_repo_relative_path  # noqa: E402
from request_log import log_event  # noqa: E402
from run_discovery import validate_run_id  # noqa: E402
from run_queue import RunQueue  # noqa: E402
from server_config import ServerConfig  # noqa: E402
from upload_sessions import UPLOAD_ID_RE  # noqa: E402

# Re-export for scripts/test-serve-discovery.py compatibility
from run_discovery import RunRef, discover_runs, load_manifest  # noqa: E402, F401


def list_runs(data_root: Path, queue: RunQueue | None = None) -> list[dict]:
    config = ServerConfig.from_environ()
    q = queue
    if q is None and config.allow_post_runs:
        q = RunQueue(data_root.resolve(), config=config)
    return ApiService(data_root, config, queue=q).list_runs(limit=500)


class Handler(BaseHTTPRequestHandler):
    data_root: Path
    app_root: Path
    server_config: ServerConfig
    api: ApiService
    mcp_upstream_port: int | None = None

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        if not self.server_config.structured_logs:
            return
        log_event("http.access", message=fmt % args, path=getattr(self, "path", ""))

    def _client_ip(self) -> str:
        forwarded = self.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        return forwarded or (self.client_address[0] if self.client_address else "unknown")

    def _request_context(self):
        return build_request_context(
            client_ip=self._client_ip(),
            authorization_header=self.headers.get("Authorization"),
            cookie_header=combine_cookie_header_fields(self.headers),
            principal_cookie_name=self.server_config.principal_cookie_name,
        )

    def _cookie_secure(self) -> bool:
        if os.environ.get("DIFFMAGIC_HTTPS", "").strip().lower() in ("1", "true", "yes"):
            return True
        forwarded = self.headers.get("X-Forwarded-Proto", "").split(",")[0].strip().lower()
        return forwarded == "https"

    def _principal_set_cookie(self, token: str, max_age: int) -> str:
        flags = ["HttpOnly", "Path=/", "SameSite=Lax"]
        if self._cookie_secure():
            flags.append("Secure")
        return f"{self.server_config.principal_cookie_name}={token}; " + "; ".join(flags) + f"; Max-Age={max_age}"

    def _json_response(self, status: int, payload: object, extra_headers: list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if extra_headers:
            for key, value in extra_headers:
                self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self) -> bytes:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return b""
        return self.rfile.read(length)

    def _redirect(self, location: str, query: str = "") -> None:
        target = location
        if query:
            target = f"{target}?{query}"
        body = f"Redirecting to {target}\n".encode("utf-8")
        self.send_response(302)
        self.send_header("Location", target)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _handle_api_error(self, exc: ApiError) -> None:
        self._json_response(exc.code, {"error": exc.message})

    def _mcp_path(self, path: str) -> bool:
        return path == "/mcp" or path.startswith("/mcp/")

    def _proxy_mcp(self, method: str) -> None:
        if self.mcp_upstream_port is None:
            self.send_error(404)
            return
        body = self._read_body() if method in ("POST", "PUT", "PATCH") else None
        headers = list(self.headers.items())
        try:
            status, resp_headers, data = forward_mcp_request(
                method=method,
                path=self.path,
                headers=headers,
                body=body,
                upstream_host="127.0.0.1",
                upstream_port=self.mcp_upstream_port,
            )
        except OSError as exc:
            self._json_response(502, {"error": f"MCP upstream unavailable: {exc}"})
            return
        self.send_response(status)
        for key, value in resp_headers:
            if key.lower() in ("transfer-encoding", "connection"):
                continue
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def _parse_upload_route(
        self, path: str, method: str
    ) -> tuple[str, str | None, str | None, str | None] | None:
        """Route /api/uploads[/...] for one HTTP method."""
        if path == "/api/uploads":
            return ("create", None, None, None) if method == "POST" else None
        prefix = "/api/uploads/"
        if not path.startswith(prefix):
            return None
        rest = path[len(prefix):]
        parts = rest.split("/")
        upload_id = parts[0]
        if not UPLOAD_ID_RE.match(upload_id):
            raise ApiError(400, "Invalid upload id")
        if method == "GET" and len(parts) == 1:
            return ("state", upload_id, None, None)
        if method == "POST" and len(parts) == 2 and parts[1] == "finalize":
            return ("finalize", upload_id, None, None)
        if method == "PUT" and len(parts) >= 3 and parts[1] in ("lhs", "rhs"):
            side = parts[1]
            if parts[2] == "archive" and len(parts) == 3:
                return ("archive", upload_id, side, None)
            if parts[2] == "files" and len(parts) >= 4:
                # URL-decoded exactly once; the store validates it as a safe path.
                return ("file", upload_id, side, unquote("/".join(parts[3:])))
        return None

    def _upload_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 65_536:
            raise ApiError(400, "Request body must be 1–65536 bytes of JSON")
        try:
            payload = json.loads(self._read_body().decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ApiError(400, f"invalid JSON body: {exc}") from exc
        if not isinstance(payload, dict):
            raise ApiError(400, "JSON body must be an object")
        return payload

    def _handle_upload_post(self, route: tuple[str, str | None, str | None, str | None]) -> None:
        kind, upload_id, _side, _rel = route
        if kind == "create":
            with self.api.principal_scope(self._request_context(), allow_mint=True):
                payload = self._upload_json_body()
                result = self.api.create_upload(payload, client_key=self._client_ip())
                extra: list[tuple[str, str]] = []
                token = result.get("principal_token")
                exp = result.get("principal_expires_at")
                if token and exp:
                    max_age = max(0, int(exp) - int(__import__("time").time()))
                    extra.append(("Set-Cookie", self._principal_set_cookie(token, max_age)))
                self._json_response(201, result, extra_headers=extra or None)
            return
        if kind == "finalize":
            with self.api.principal_scope(self._request_context(), allow_mint=False):
                result = self.api.finalize_upload(upload_id or "", client_key=self._client_ip())
                self._json_response(202, result)
            return
        self.send_error(404)

    def do_PUT(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        try:
            route = self._parse_upload_route(parsed.path, "PUT")
            if route is None:
                self.send_error(404)
                return
            kind, upload_id, side, rel = route
            length_header = self.headers.get("Content-Length")
            if length_header is None:
                self.close_connection = True
                raise ApiError(411, "Content-Length is required")
            try:
                length = int(length_header)
            except ValueError:
                self.close_connection = True
                raise ApiError(400, "Invalid Content-Length") from None
            if length <= 0:
                raise ApiError(400, "Request body is required")
            with self.api.principal_scope(self._request_context(), allow_mint=False):
                if kind == "archive":
                    result = self.api.put_upload_archive(upload_id or "", side or "", self.rfile, length)
                elif kind == "file":
                    result = self.api.put_upload_file(
                        upload_id or "", side or "", rel or "", self.rfile, length
                    )
                else:
                    self.send_error(404)
                    return
            self._json_response(200, result)
        except ApiError as exc:
            # An unread request body would desynchronize a keep-alive connection.
            self.close_connection = True
            self._handle_api_error(exc)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if self._mcp_path(parsed.path):
            self._proxy_mcp("POST")
            return
        try:
            route = self._parse_upload_route(parsed.path, "POST")
        except ApiError as exc:
            self._handle_api_error(exc)
            return
        if route is not None:
            try:
                self._handle_upload_post(route)
            except ApiError as exc:
                self._handle_api_error(exc)
            return
        if parsed.path != "/api/runs":
            self.send_error(404)
            return
        try:
            with self.api.principal_scope(self._request_context(), allow_mint=True):
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 65_536:
                    raise ApiError(400, "Request body must be 1–65536 bytes of JSON")
                payload = json.loads(self._read_body().decode("utf-8"))
                if not isinstance(payload, dict):
                    raise ApiError(400, "JSON body must be an object")
                result = self.api.start_run(
                    payload.get("repo_url") or payload.get("repository") or "",
                    payload.get("before") or "",
                    payload.get("after") or "",
                    commit=payload.get("commit") or "",
                    client_key=self._client_ip(),
                )
                status = int(result.pop("_http_status", 202))
                extra: list[tuple[str, str]] = []
                token = result.get("principal_token")
                exp = result.get("principal_expires_at")
                if token and exp:
                    max_age = max(0, int(exp) - int(__import__("time").time()))
                    extra.append(("Set-Cookie", self._principal_set_cookie(token, max_age)))
                self._json_response(status, result, extra_headers=extra or None)
        except ApiError as exc:
            self._handle_api_error(exc)
        except json.JSONDecodeError as exc:
            self._handle_api_error(ApiError(400, str(exc)))

    def do_DELETE(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if self._mcp_path(parsed.path):
            self._proxy_mcp("DELETE")
            return
        if not parsed.path.startswith("/api/runs/"):
            self.send_error(404)
            return
        run_id = unquote(parsed.path[len("/api/runs/") :].rstrip("/"))
        try:
            with self.api.principal_scope(self._request_context(), allow_mint=True):
                self._json_response(200, self.api.delete_run(run_id))
        except ApiError as exc:
            self._handle_api_error(exc)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path
        if self._mcp_path(path):
            self._proxy_mcp("GET")
            return
        if path == "/healthz":
            self._json_response(200, self.api.health_payload())
            return
        if path.startswith("/api/"):
            try:
                with self.api.principal_scope(self._request_context(), allow_mint=False):
                    self._handle_api_get(path, parsed)
            except ApiError as exc:
                self._handle_api_error(exc)
            return
        if path in ("/", "/index.html"):
            self._redirect("/viewer.html", parsed.query)
            return
        if path == "/auth" or path.startswith("/auth/"):
            self._redirect("/viewer.html", parsed.query)
            return
        rel = path.lstrip("/") or "viewer.html"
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

    def _handle_api_get(self, path: str, parsed) -> None:  # noqa: ANN001
        if path == "/api/config":
            self._json_response(200, self.api.config_payload())
            return
        try:
            upload_route = self._parse_upload_route(path, "GET")
        except ApiError as exc:
            self._handle_api_error(exc)
            return
        if upload_route is not None:
            _kind, upload_id, _side, _rel = upload_route
            try:
                self._json_response(200, self.api.get_upload(upload_id or ""))
            except ApiError as exc:
                self._handle_api_error(exc)
            return
        if path == "/api/runs":
            query = parse_qs(parsed.query)
            try:
                limit = int((query.get("limit") or ["50"])[0] or 50)
                offset = int((query.get("offset") or ["0"])[0] or 0)
            except ValueError:
                self.send_error(400)
                return
            page = self.api.list_runs_page(limit=limit, offset=offset)
            self._json_response(
                200,
                page["runs"],
                extra_headers=[
                    ("X-Total-Count", str(page["total"])),
                    ("X-Limit", str(page["limit"])),
                    ("X-Offset", str(page["offset"])),
                ],
            )
            return
        if path.startswith("/api/runs/") and path.endswith("/pipeline"):
            run_id = unquote(path[len("/api/runs/") : -len("/pipeline")].rstrip("/"))
            if not validate_run_id(run_id):
                self.send_error(400)
                return
            query = parse_qs(parsed.query)
            try:
                tail_bytes = int((query.get("tail") or ["0"])[0] or 0)
            except ValueError:
                self.send_error(400)
                return
            try:
                payload = (
                    self.api.get_pipeline(run_id, tail_bytes)
                    if tail_bytes > 0
                    else self.api.get_pipeline(run_id)
                )
            except ApiError as exc:
                self._handle_api_error(exc)
                return
            self._json_response(200, payload)
            return
        if path.startswith("/api/runs/") and path.endswith("/artifact.zip"):
            run_id = unquote(path[len("/api/runs/") : -len("/artifact.zip")])
            if not validate_run_id(run_id):
                self.send_error(400)
                return
            try:
                data = self.api.artifact_zip_bytes(run_id)
            except ApiError as exc:
                self._handle_api_error(exc)
                return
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
            try:
                self._json_response(200, self.api.get_run(run_id))
            except ApiError as exc:
                self._handle_api_error(exc)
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
            try:
                content, origin = self.api.fetch_run_source_at_revision(run_id, rel_path, rev)
            except ApiError as exc:
                self._handle_api_error(exc)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("X-Diffmagic-Source", origin)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return
        self.send_error(404)


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() not in ("0", "false", "no", "off")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--app", type=Path, required=True)
    args = parser.parse_args()
    config = ServerConfig.from_environ()
    config.validate_startup()
    data_root = args.data.resolve()
    rate_limiter = (
        TokenBucketLimiter(rate_per_min=config.rate_limit_per_min, burst=config.rate_limit_burst)
        if config.rate_limit_per_min > 0
        else None
    )
    public_base = os.environ.get(
        "DIFFMAGIC_PUBLIC_BASE_URL",
        f"http://{args.host}:{args.port}" if args.host != "0.0.0.0" else f"http://127.0.0.1:{args.port}",
    )
    api = ApiService(data_root, config, rate_limiter=rate_limiter, public_base_url=public_base)
    Handler.data_root = data_root
    Handler.app_root = args.app.resolve()
    Handler.server_config = config
    Handler.api = api
    Handler.mcp_upstream_port = None
    if _env_bool("DIFFMAGIC_MCP_HTTP", True):
        mcp_port = int(os.environ.get("DIFFMAGIC_MCP_PORT", str(args.port + 1)))
        start_streamable_http_thread(api, host="127.0.0.1", port=mcp_port)
        Handler.mcp_upstream_port = mcp_port
        log_event("mcp.http.start", port=mcp_port, proxy_path="/mcp")
    server = ThreadingHTTPServer((args.host, args.port), Handler)

    # As PID 1 in a container, default signal actions are ignored, so a
    # `docker stop` / `compose down` would always fall through to SIGKILL after
    # the grace period. Handle both signals so the process drains and exits 0.
    def _shutdown(signum: int, _frame: object) -> None:
        log_event("serve.stop", signal=signum)
        # shutdown() waits for serve_forever() to return, so run it off-thread.
        threading.Thread(target=server.shutdown, name="diffmagic-shutdown", daemon=True).start()

    for _sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(_sig, _shutdown)

    log_event("serve.start", host=args.host, port=args.port, data=str(data_root))
    print(f"Serving Diffmagic viewer on http://{args.host}:{args.port} (data={data_root})")
    try:
        server.serve_forever()
    finally:
        server.server_close()
        log_event("serve.stopped")


if __name__ == "__main__":
    main()
