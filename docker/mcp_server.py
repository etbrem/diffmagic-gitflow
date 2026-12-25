#!/usr/bin/env python3
"""MCP server (stdio + streamable HTTP) over Diffmagic ApiService."""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
import threading
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

DOCKER_DIR = Path(__file__).resolve().parent
if str(DOCKER_DIR) not in sys.path:
    sys.path.insert(0, str(DOCKER_DIR))

from access_policy import AuthMode, auth_mode  # noqa: E402
from http_credentials import build_request_context, combine_cookie_header_fields  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from semantic_report import render_briefing_text  # noqa: E402
from mcp_views import (  # noqa: E402
    render_component_text, render_components_text, slim_briefing, slim_component,
)
from server_config import ServerConfig  # noqa: E402

try:
    from mcp.server.fastmcp import FastMCP
    from mcp.server.fastmcp.exceptions import ToolError
except ImportError as exc:  # pragma: no cover
    raise SystemExit("mcp package required; pip install 'mcp==1.30.0'") from exc


def _tool_error(exc: Exception) -> "ToolError":
    """Structured error payload with MCP ``isError: true`` (as validation errors do)."""
    payload = {"error": exc.message, "code": exc.code} if isinstance(exc, ApiError) else {
        "error": str(exc), "code": 500,
    }
    return ToolError(json.dumps(payload))


def _http_request_context(mcp: FastMCP, config: ServerConfig) -> tuple[bool, object]:
    try:
        request_context = mcp.get_context().request_context
    except Exception:  # noqa: BLE001
        return False, build_request_context()
    request = getattr(request_context, "request", None)
    if request is None:
        return False, build_request_context()
    headers = getattr(request, "headers", None)
    if headers is None or not hasattr(headers, "get"):
        return True, build_request_context()
    return True, build_request_context(
        authorization_header=str(headers.get("authorization", "") or ""),
        cookie_header=combine_cookie_header_fields(headers),
        principal_cookie_name=config.principal_cookie_name,
    )


@contextmanager
def _mcp_scope(mcp: FastMCP, service: ApiService, *, for_write: bool = False) -> Iterator[None]:
    over_http, ctx = _http_request_context(mcp, service.config)
    if not over_http:
        mode = auth_mode(service.config)
        if mode != AuthMode.LOCAL or not service.config.mcp_stdio_allow:
            raise ApiError(403, "MCP stdio is disabled for this auth mode")
        ctx = build_request_context()
    with service.principal_scope(ctx, allow_mint=for_write):
        yield


def build_mcp(service: ApiService, *, host: str = "127.0.0.1", port: int = 8091) -> FastMCP:
    mcp = FastMCP(
        "diffmagic",
        instructions=(
            "Diffmagic semantic diff runs for public GitHub repositories. "
            "Use start_run then wait_for_run or poll get_run. For a completed run, call "
            "get_briefing first: it returns the largest change batches (components), "
            "per-side source ranges and textual-diff coverage without parsing artifacts. "
            "Drill down with list_components and get_component, then read the actual code "
            "with get_source (start_line/end_line come from the ranges). Keep "
            "get_results/get_file for raw artifacts. Use list_files for file-centric inventory "
            "and get_coverage for bounded unassigned Add/Delete excerpts; miscellaneous changes "
            "must not be inferred from an empty component list. Causality scores are per-side "
            "reachability counts, not impact. Errors are returned as {error, code} with isError true."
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
            with _mcp_scope(mcp, service, for_write=True):
                return service.start_run(
                    repo_url, before, after, commit=commit, client_key="mcp"
                )
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_run(run_id: str) -> dict:
        """Return run status and optional log tail."""
        try:
            with _mcp_scope(mcp, service):
                return service.get_run(run_id)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def wait_for_run(run_id: str, timeout_sec: int = 3600) -> dict:
        """Block until run is done/failed or timeout."""
        try:
            with _mcp_scope(mcp, service):
                return service.wait_for_run(run_id, timeout_sec=timeout_sec)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def list_runs(limit: int = 20) -> dict:
        """List recent and active runs."""
        try:
            with _mcp_scope(mcp, service):
                return {"runs": service.list_runs(limit=limit)}
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_results(run_id: str) -> dict:
        """Manifest, output summaries, and HTTP/resource links for a completed run."""
        try:
            with _mcp_scope(mcp, service):
                return service.get_results(run_id)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_file(
        run_id: str,
        path: str,
        offset: int = 0,
        max_bytes: int = 0,
    ) -> dict:
        """Read one artifact file: outputs/* or run-level manifest/log/timings.

        Run-level files that sit in the run directory rather than inside the
        artifact (timings.json, timings_detail.jsonl) are found there too.
        Large files (logs, result.txt of big diffs) are read in slices with
        offset (byte offset) and max_bytes (default 1 MiB cap, never more);
        the reply reports bytes, returned_bytes and truncated. A whole-file
        read over the cap returns 413, so slice instead.
        """
        try:
            with _mcp_scope(mcp, service):
                return service.get_output_file(run_id, path, offset=offset, max_bytes=max_bytes)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_pipeline(run_id: str, tail_bytes: int = 8192) -> dict:
        """Per-step timings and log tails (job + pipeline log) for one run.

        Returns started/finished timings, total_ms, steps[{name,duration_ms,status}],
        a timings_detail summary (events, languages, by_name; available=false when
        the run has no timings_detail.jsonl) and bounded log tails; tail_bytes is
        clamped to 1024..4 MiB.
        """
        try:
            with _mcp_scope(mcp, service):
                return service.get_pipeline(run_id, tail_bytes=tail_bytes)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_briefing(
        run_id: str,
        max_components: int = 8,
        include_imports: bool = False,
        format: str = "json",
        verbose: bool = False,
    ) -> Any:
        """Start here for a completed run: ranked change batches, before/after ranges, coverage.

        Highlights are ordered by size (change_count, node_count), so a truncated
        briefing keeps the largest batches. Import-only batches are excluded
        unless include_imports is true; counts.import_batches still reports them.
        format="text" returns the same facts as compact plain text (~1/5 the tokens).
        """
        try:
            with _mcp_scope(mcp, service):
                if format not in ("json", "text", "markdown"):
                    raise ApiError(400, "format must be 'json', 'text' or 'markdown'")
                briefing = service.get_semantic_briefing(
                    run_id, limit=max_components, include_imports=include_imports
                )
                if format in ("text", "markdown"):
                    return render_briefing_text(briefing)
                return slim_briefing(briefing, verbose=verbose)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def list_components(
        run_id: str,
        component_kind: str = "",
        offset: int = 0,
        limit: int = 20,
        include_imports: bool = True,
        path: str = "",
        query: str = "",
        format: str = "json",
    ) -> Any:
        """Paginated batch inventory; optional path-prefix/glob and label/member-content filters."""
        try:
            with _mcp_scope(mcp, service):
                if format not in ("json", "text"):
                    raise ApiError(400, "format must be 'json' or 'text'")
                listing = service.list_semantic_components(
                    run_id, kind=component_kind or None, offset=offset, limit=limit,
                    include_imports=include_imports, path=path, query=query,
                )
                return render_components_text(listing) if format == "text" else listing
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_component(
        run_id: str,
        ref: str,
        detail: str = "members",
        member_offset: int = 0,
        member_limit: int = 50,
        include_evidence: bool = False,
        include_nodes: bool = False,
        verbose: bool = False,
        format: str = "json",
    ) -> Any:
        """One batch. Defaults omit repeated location metadata, edge labels and full node lists.

        detail is summary, members (default) or full. Members are paginated; full opts
        into verbose locations, evidence and node items. Use format=text for a compact view.
        """
        try:
            with _mcp_scope(mcp, service):
                if detail not in ("summary", "members", "full"):
                    raise ApiError(400, "detail must be 'summary', 'members' or 'full'")
                if format not in ("json", "text"):
                    raise ApiError(400, "format must be 'json' or 'text'")
                payload = service.get_semantic_component(
                    run_id, ref, member_offset=member_offset, member_limit=member_limit
                )
                compact = slim_component(
                    payload, detail_level=detail, include_evidence=include_evidence,
                    include_nodes=include_nodes, verbose=verbose,
                )
                return render_component_text(compact) if format == "text" else compact
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def list_files(
        run_id: str,
        path: str = "",
        offset: int = 0,
        limit: int = 100,
    ) -> dict:
        """Paginated changed-file inventory with changed/covered/unassigned line counts."""
        try:
            with _mcp_scope(mcp, service):
                return service.list_semantic_files(run_id, path=path, offset=offset, limit=limit)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_coverage(
        run_id: str,
        path: str = "",
        offset: int = 0,
        limit: int = 100,
        only_unassigned: bool = True,
    ) -> dict:
        """Coverage aggregates plus bounded Add/Delete excerpts; unknown line numbers stay explicit."""
        try:
            with _mcp_scope(mcp, service):
                return service.get_semantic_coverage(
                    run_id, path=path, offset=offset, limit=limit, only_unassigned=only_unassigned
                )
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def get_source(
        run_id: str,
        path: str,
        start_line: int = 0,
        end_line: int = 0,
        side: str = "after",
    ) -> dict:
        """Numbered source lines for one file of a run, at its pinned revision.

        Use the path and range from get_component. side="before" reads the old
        revision, "after" (default) the new one. Returns up to 400 lines. The
        local repository cache is read first; on a miss the one file is fetched
        from GitHub at the run's pinned revision, so 404 means neither source had
        it (or DIFFMAGIC_GITHUB_FETCH=0). source_origin is "cache" or "github".
        """
        try:
            with _mcp_scope(mcp, service):
                return service.get_source_context(
                    run_id, path, start_line=start_line, end_line=end_line, side=side
                )
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.tool()
    def delete_run(run_id: str) -> dict:
        """Delete one finished run: artifacts, job record and dedupe entry.

        Refuses a run that is queued, resolving or running (409); unknown run
        ids return 404. The reply is {"deleted": run_id, "freed_bytes": N}.
        """
        try:
            with _mcp_scope(mcp, service, for_write=True):
                return service.delete_run(run_id)
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.resource("diffmagic://runs/{run_id}/manifest")
    def run_manifest(run_id: str) -> str:
        try:
            with _mcp_scope(mcp, service):
                text, _ = service.read_resource(f"diffmagic://runs/{run_id}/manifest")
                return text
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

    @mcp.resource("diffmagic://runs/{run_id}/artifact.zip")
    def run_artifact_zip(run_id: str) -> str:
        try:
            with _mcp_scope(mcp, service):
                text, _ = service.read_resource(f"diffmagic://runs/{run_id}/artifact.zip")
                return text
        except Exception as exc:  # noqa: BLE001
            raise _tool_error(exc) from exc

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
