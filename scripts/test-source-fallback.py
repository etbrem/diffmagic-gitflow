#!/usr/bin/env python3
"""Cache-first source reads with the per-file GitHub fallback.

Covers the shared choke point (``ApiService.read_source``) that serves both the MCP
``get_source`` tool and the viewer's ``GET /api/runs/{id}/files/{path}`` details view.
A real temporary git cache is used for the cache hit; the GitHub side is always an
injected fetcher, so the suite never reaches the network.
"""
from __future__ import annotations

import json
import socket
import subprocess
import sys
import tempfile
import threading
from http.client import HTTPConnection
from pathlib import Path
from unittest import mock
from dataclasses import replace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

import api_service  # noqa: E402
import github_source  # noqa: E402
import serve  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from server_config import ServerConfig  # noqa: E402

APP = ROOT / "app"
REPO = "acme/demo"
SRC = "src/A.java"
GITHUB_BODY = b"// fetched from github\nclass A {}\n"


def _cfg(cache: Path, *, github_fetch: bool = True) -> ServerConfig:
    return ServerConfig(
        api_key="",
        get_requires_api_key=False,
        allow_post_runs=False,
        run_timeout_sec=60,
        max_queue_length=1,
        rate_limit_per_min=0,
        rate_limit_burst=1,
        max_runs=0,
        max_data_bytes=0,
        max_run_age_sec=0,
        max_repo_bytes=0,
        repo_cache=str(cache),
        structured_logs=False,
        github_fetch=github_fetch,
    )


def _git_repo(cache: Path) -> str:
    # git_show_file reads the module-level CACHE_ROOT, not config.repo_cache.
    api_service.CACHE_ROOT = cache
    repo = cache / REPO
    (repo / "src").mkdir(parents=True)
    (repo / SRC).write_text("// line 1\n// line 2\nclass A {}\n", encoding="utf-8")
    git = ["git", "-C", str(repo), "-c", "user.email=t@example.com", "-c", "user.name=t"]
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    subprocess.run(git + ["add", "."], check=True)
    subprocess.run(git + ["commit", "-q", "-m", "fixture"], check=True)
    return subprocess.run(
        git + ["rev-parse", "HEAD"], check=True, stdout=subprocess.PIPE
    ).stdout.decode().strip()


def _write_run(data: Path, run_id: str, sha: str) -> None:
    artifact = data / run_id / "artifact-fallback"
    (artifact / "outputs").mkdir(parents=True, exist_ok=True)
    manifest = {
        "schema_version": 2,
        "artifact_name": "artifact-fallback",
        "input_references": {
            "source_repository": REPO,
            "before_sha": sha,
            "after_sha": sha,
            "mode": "changed-files",
            "statistics": {"changed_paths": 1},
        },
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    for name, payload in (
        ("diff_components.json", {"diff_components": []}),
        ("diff_nodes.json", {"diff_components": []}),
        ("precomputed_diffs.json", {"files": []}),
    ):
        (artifact / "outputs" / name).write_text(json.dumps(payload), encoding="utf-8")


def test_read_source() -> None:
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        cache = root / "cache"
        sha = _git_repo(cache)
        data = root / "data"
        data.mkdir()
        calls: list[tuple[str, str, str]] = []

        def fetcher(repository: str, rev: str, path: str) -> bytes | None:
            calls.append((repository, rev, path))
            return GITHUB_BODY if path != "src/gone.java" else None

        api = ApiService(data, _cfg(cache), source_fetcher=fetcher)
        cached, origin = api.read_source(REPO, sha, SRC)
        assert origin == "cache" and b"// line 2" in cached
        assert calls == [], "a cache hit must not consult GitHub"

        fetched, origin = api.read_source(REPO, sha, "src/New.java")
        assert origin == "github" and fetched == GITHUB_BODY
        assert calls == [(REPO, sha, "src/New.java")], calls

        assert api.read_source(REPO, "b" * 40, SRC) == (GITHUB_BODY, "github")
        assert api.read_source(REPO, sha, "src/gone.java") is None

        for bad in ("../etc/passwd", "/etc/passwd", ""):
            try:
                api.read_source(REPO, sha, bad)
                raise AssertionError(f"expected ValueError for {bad!r}")
            except ValueError:
                pass

        off = ApiService(data, _cfg(cache, github_fetch=False))
        assert off.read_source(REPO, sha, "src/New.java") is None


def test_get_source_context_origin() -> None:
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        cache = root / "cache"
        sha = _git_repo(cache)
        data = root / "data"
        _write_run(data, "run-src", sha)
        api = ApiService(
            data, _cfg(cache), source_fetcher=lambda repo, rev, path: GITHUB_BODY
        )
        cached = api.get_source_context("run-src", SRC)
        assert cached["source_origin"] == "cache", cached
        assert "repository checkout in the cache" in cached["source"]
        assert [line["text"] for line in cached["lines"]][:2] == ["// line 1", "// line 2"]

        fetched = api.get_source_context("run-src", "src/Added.java")
        assert fetched["source_origin"] == "github", fetched
        assert "fetched from GitHub" in fetched["source"]
        assert fetched["lines"][0]["text"] == "// fetched from github"
        assert fetched["side"] == "after"

        off = ApiService(data, _cfg(cache, github_fetch=False))
        try:
            off.get_source_context("run-src", "src/Added.java")
            raise AssertionError("expected ApiError 404")
        except ApiError as exc:
            assert exc.code == 404
            assert "repository cache" in exc.message and "GitHub" in exc.message


def test_viewer_files_route() -> None:
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        cache = root / "cache"
        sha = _git_repo(cache)
        data = root / "data"
        _write_run(data, "run-src", sha)
        cfg = _cfg(cache)
        handler_api = ApiService(
            data,
            cfg,
            source_fetcher=lambda repo, rev, path: (
                None if path == "src/gone.java" else GITHUB_BODY
            ),
        )
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        server = serve.ThreadingHTTPServer(("127.0.0.1", port), serve.Handler)
        serve.Handler.data_root = data
        serve.Handler.app_root = APP.resolve()
        serve.Handler.server_config = cfg
        serve.Handler.api = handler_api
        serve.Handler.mcp_upstream_port = None
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        def get(path: str) -> tuple[int, dict[str, str], bytes]:
            conn = HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("GET", path)
            response = conn.getresponse()
            headers = {k.lower(): v for k, v in response.getheaders()}
            body = response.read()
            conn.close()
            return response.status, headers, body

        try:
            status, headers, body = get(f"/api/runs/run-src/files/{SRC}?ref={sha}")
            assert status == 200, status
            assert headers.get("x-diffmagic-source") == "cache", headers
            assert b"// line 2" in body

            status, headers, body = get(f"/api/runs/run-src/files/src/Added.java?ref={sha}")
            assert status == 200, status
            assert headers.get("x-diffmagic-source") == "github", headers
            assert body == GITHUB_BODY

            status, _, _ = get(f"/api/runs/run-src/files/src/gone.java?ref={sha}")
            assert status == 404, status

            status, _, _ = get(f"/api/runs/run-src/files/../etc/passwd?ref={sha}")
            assert status in (400, 404), status
        finally:
            server.shutdown()



def test_multi_mode_source_fallback_forces_public_only():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        cache = root / "cache"
        data = root / "data"
        data.mkdir()
        cfg = replace(_cfg(cache), auth_mode="multi", session_secret="test-secret")
        api = ApiService(data, cfg)
        with mock.patch.object(api_service.github_source, "fetch_file", return_value=GITHUB_BODY) as fetch:
            assert api.source_fetcher(REPO, "a" * 40, SRC) == GITHUB_BODY
            fetch.assert_called_once_with(REPO, "a" * 40, SRC, public_only=True)


def main() -> None:
    test_read_source()
    test_multi_mode_source_fallback_forces_public_only()
    test_get_source_context_origin()
    test_viewer_files_route()
    print("source fallback tests passed")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)
