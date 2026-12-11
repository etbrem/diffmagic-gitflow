#!/usr/bin/env python3
"""MCP server (stdio + streamable HTTP) over Diffmagic ApiService."""
from __future__ import annotations

import argparse
import asyncio
import os
import sys
import threading
from pathlib import Path
from typing import Any

DOCKER_DIR = Path(__file__).resolve().parent
if str(DOCKER_DIR) not in sys.path:
    sys.path.insert(0, str(DOCKER_DIR))

from api_service import ApiError, ApiService  # noqa: E402
from server_config import ServerConfig  # noqa: E402

try:
    from mcp.server.fastmcp import FastMCP
except ImportError as exc:  # pragma: no cover
    raise SystemExit("mcp package required; pip install 'mcp==1.30.0'") from exc


def _tool_error(exc: Exception) -> dict[str, Any]:
    if isinstance(exc, ApiError):
        return {"error": exc.message, "code": exc.code}
    return {"error": str(exc), "code": 500}


def _http_bearer(mcp: FastMCP) -> tuple[bool, str | None]:
    """(over_http, bearer) for the current call; stdio has no HTTP transport identity."""
    try:
        request_context = mcp.get_context().request_context
    except Exception:  # noqa: BLE001
        return False, None
    request = getattr(request_context, "request", None)
    if request is None:
        return False, None
    headers = getattr(request, "headers", None)
    value = headers.get("authorization", "") if hasattr(headers, "get") else ""
    if isinstance(value, str) and value.lower().startswith("bearer "):
        return True, value[7:].strip()
    return True, None


def _authorize(mcp: FastMCP, service: ApiService, *, for_write: bool = False) -> None:
    """Enforce DIFFMAGIC_API_KEY on streamable HTTP calls (stdio is trusted)."""
    over_http, bearer = _http_bearer(mcp)
    if not over_http:
        return
    service.check_auth(bearer, for_write=for_write)


def build_mcp(service: ApiService, *, host: str = "127.0.0.1", port: int = 8091) -> FastMCP:
    mcp = FastMCP(
        "diffmagic",
        instructions=(
            "Diffmagic semantic diff runs for public GitHub repositories. "
            "Use start_run then wait_for_run or poll get_run. For a completed run, call "
            "get_briefing first: it returns change batches (components), per-side source "
            "ranges and textual-diff coverage without parsing artifacts. Drill down with "
            "list_components and get_component; keep get_results/get_file for raw artifacts. "
            "Causality scores are per-side reachability counts, not impact; unbatched "
            "changes are reported as coverage, not as components."
        ),
        host=host,
        port=port,
        streamable_http_path="/mcp",
        stateless_http=True,
        json_response=True,
    )

    @mcp.tool()
    def start_run(
        repo_url: str,
        before: str = "",
        after: str = "",
        commit: str = "",
    ) -> dict:
        """Enqueue a public-repo diff run (dedupe honored). Optional single commit infers its parent as before."""
        try:
            _authorize(mcp, service, for_write=True)
            return service.start_run(
                repo_url, before, after, commit=commit, client_key="mcp"
            )
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def get_run(run_id: str) -> dict:
        """Return run status and optional log tail."""
        try:
            _authorize(mcp, service)
            return service.get_run(run_id)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def wait_for_run(run_id: str, timeout_sec: int = 3600) -> dict:
        """Block until run is done/failed or timeout."""
        try:
            _authorize(mcp, service)
            return service.wait_for_run(run_id, timeout_sec=timeout_sec)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def list_runs(limit: int = 20) -> dict:
        """List recent and active runs."""
        try:
            _authorize(mcp, service)
            return {"runs": service.list_runs(limit=limit)}
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def get_results(run_id: str) -> dict:
        """Manifest, output summaries, and HTTP/resource links for a completed run."""
        try:
            _authorize(mcp, service)
            return service.get_results(run_id)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def get_file(run_id: str, path: str) -> dict:
        """Read one artifact output (outputs/*, manifest.json) with size cap."""
        try:
            _authorize(mcp, service)
            return service.get_output_file(run_id, path)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def get_briefing(run_id: str, max_components: int = 8) -> dict:
        """Compact semantic briefing for a completed run: batches, before/after locations, coverage."""
        try:
            _authorize(mcp, service)
            return service.get_semantic_briefing(run_id, limit=max_components)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def list_components(
        run_id: str,
        component_kind: str = "",
        offset: int = 0,
        limit: int = 20,
    ) -> dict:
        """Paginated change-batch inventory; kind is add, delete or rename (empty = all)."""
        try:
            _authorize(mcp, service)
            return service.list_semantic_components(
                run_id, kind=component_kind or None, offset=offset, limit=limit
            )
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.tool()
    def get_component(run_id: str, ref: str) -> dict:
        """One change batch: members, relations, per-side scored nodes, location coverage."""
        try:
            _authorize(mcp, service)
            return service.get_semantic_component(run_id, ref)
        except Exception as exc:  # noqa: BLE001
            return _tool_error(exc)

    @mcp.resource("diffmagic://runs/{run_id}/manifest")
    def run_manifest(run_id: str) -> str:
        text, _ = service.read_resource(f"diffmagic://runs/{run_id}/manifest")
        return text

    @mcp.resource("diffmagic://runs/{run_id}/artifact.zip")
    def run_artifact_zip(run_id: str) -> str:
        text, _ = service.read_resource(f"diffmagic://runs/{run_id}/artifact.zip")
        return text

    return mcp


def start_streamable_http_thread(service: ApiService, *, host: str, port: int) -> threading.Thread:
    mcp = build_mcp(service, host=host, port=port)

    def _run() -> None:
        asyncio.run(mcp.run_streamable_http_async())

    thread = threading.Thread(target=_run, name="diffmagic-mcp-http", daemon=True)
    thread.start()
    return thread


def main() -> None:
    parser = argparse.ArgumentParser(description="Diffmagic MCP server")
    parser.add_argument("--data", type=Path, default=Path(os.environ.get("DIFFMAGIC_DATA", "/data")))
    parser.add_argument("--stdio", action="store_true", help="Run MCP over stdio (default)")
    parser.add_argument("--http", action="store_true", help="Run streamable HTTP only")
    parser.add_argument("--host", default=os.environ.get("DIFFMAGIC_MCP_HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("DIFFMAGIC_MCP_PORT", "8091")))
    args = parser.parse_args()

    config = ServerConfig.from_environ()
    service = ApiService(args.data.resolve(), config)
    mcp = build_mcp(service, host=args.host, port=args.port)

    if args.http:
        mcp.run(transport="streamable-http")
    else:
        mcp.run(transport="stdio")


if __name__ == "__main__":
    main()