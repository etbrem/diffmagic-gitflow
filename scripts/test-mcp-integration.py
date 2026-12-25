#!/usr/bin/env python3
"""MCP stdio integration: initialize, list tools, call get_run on fixture."""
from __future__ import annotations

import asyncio
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MCP_SCRIPT = ROOT / "docker" / "mcp_server.py"


async def run_integration(data: Path) -> None:
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    params = StdioServerParameters(
        command=sys.executable,
        args=[str(MCP_SCRIPT), "--stdio", "--data", str(data)],
        env={"DIFFMAGIC_ALLOW_POST_RUNS": "0", "PYTHONPATH": str(ROOT / "docker")},
    )
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = await session.list_tools()
            names = {t.name for t in tools.tools}
            for expected in (
                "start_run",
                "get_run",
                "list_runs",
                "get_results",
                "get_file",
                "get_pipeline",
                "get_briefing",
                "list_components",
                "get_component",
                "get_source",
                "delete_run",
                "list_files",
                "get_coverage",
            ):
                assert expected in names, names
            result = await session.call_tool("get_run", {"run_id": "fixture-run"})
            payload = json.loads(result.content[0].text) if result.content else {}
            assert payload.get("status") == "done", payload
            listed = await session.call_tool("list_runs", {"limit": 5})
            list_payload = json.loads(listed.content[0].text) if listed.content else {}
            runs = list_payload.get("runs", [])
            assert any(r.get("id") == "fixture-run" for r in runs)
            fixture = next(r for r in runs if r.get("id") == "fixture-run")
            assert fixture.get("duration_ms") == 1500, fixture
            assert fixture.get("finished_at"), fixture

            pipeline = await session.call_tool("get_pipeline", {"run_id": "fixture-run"})
            pipe_payload = json.loads(pipeline.content[0].text) if pipeline.content else {}
            assert pipe_payload.get("timings_available") is True, pipe_payload
            assert [step["name"] for step in pipe_payload["steps"]] == ["materialize", "java"], pipe_payload

            ranged = await session.call_tool(
                "get_file",
                {"run_id": "fixture-run", "path": "outputs/log.txt", "offset": 4, "max_bytes": 5},
            )
            ranged_payload = json.loads(ranged.content[0].text) if ranged.content else {}
            assert ranged_payload.get("content") == "45678", ranged_payload
            assert ranged_payload.get("truncated") is True, ranged_payload

            briefing = await session.call_tool("get_briefing", {"run_id": "fixture-run"})
            briefing_payload = json.loads(briefing.content[0].text)
            assert "ranking" not in briefing_payload and "terminology" not in briefing_payload

            listed_components = await session.call_tool(
                "list_components", {"run_id": "fixture-run", "format": "json"}
            )
            component_payload = json.loads(listed_components.content[0].text)
            assert component_payload["total"] == 1, component_payload

            compact = await session.call_tool(
                "get_component", {"run_id": "fixture-run", "ref": "cmp-000001"}
            )
            compact_payload = json.loads(compact.content[0].text)
            assert compact_payload["member_count"] == 1, compact_payload
            assert "items" not in compact_payload["nodes"], compact_payload
            assert "raw_position" not in compact_payload["members"][0]["from"], compact_payload

            summary = await session.call_tool(
                "get_component",
                {"run_id": "fixture-run", "ref": "cmp-000001", "detail": "summary"},
            )
            summary_payload = json.loads(summary.content[0].text)
            assert "members" not in summary_payload, summary_payload

            files_result = await session.call_tool("list_files", {"run_id": "fixture-run"})
            files_payload = json.loads(files_result.content[0].text)
            assert files_payload["total"] == 1, files_payload

            coverage_result = await session.call_tool("get_coverage", {"run_id": "fixture-run"})
            coverage_payload = json.loads(coverage_result.content[0].text)
            assert coverage_payload["total"] == 1, coverage_payload
            assert coverage_payload["lines"][0]["coverage"] == "unassigned", coverage_payload

            text_listing = await session.call_tool(
                "list_components", {"run_id": "fixture-run", "format": "text"}
            )
            assert "cmp-000001" in text_listing.content[0].text

            deleted = await session.call_tool("delete_run", {"run_id": "fixture-run"})
            deleted_payload = json.loads(deleted.content[0].text) if deleted.content else {}
            assert deleted_payload.get("deleted") == "fixture-run", deleted_payload
            assert deleted_payload.get("freed_bytes", 0) > 0, deleted_payload
            assert not (data / "fixture-run").exists()
            after = await session.call_tool("list_runs", {"limit": 5})
            after_payload = json.loads(after.content[0].text) if after.content else {}
            assert all(r.get("id") != "fixture-run" for r in after_payload.get("runs", []))


def main() -> None:
    try:
        import mcp  # noqa: F401
    except ImportError:
        print("SKIP mcp integration: mcp package not installed")
        return
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        run_id = "fixture-run"
        art = data / run_id / "diffmagic-x"
        (art / "outputs").mkdir(parents=True)
        (art / "manifest.json").write_text(
            json.dumps(
                {
                    "schema_version": 2,
                    "artifact_name": "diffmagic-x",
                    "input_references": {"source_repository": "acme/demo"},
                }
            ),
            encoding="utf-8",
        )
        for name in (
            "lhs.json",
            "rhs.json",
            "result.txt",
            "log.txt",
            "diff_components.json",
            "diff_nodes.json",
            "precomputed_diffs.json",
        ):
            (art / "outputs" / name).write_text("{}", encoding="utf-8")
        (art / "outputs" / "log.txt").write_text("0123456789", encoding="utf-8")
        (art / "outputs" / "diff_components.json").write_text(
            json.dumps({"diff_components": [{
                "component_id": 1,
                "component_name": "Method added in A",
                "component_kind": "add",
                "changes": [{
                    "kind": "Addition",
                    "edge_label": "NameRes:SimpleName:added@1",
                    "from": {"file": "A.java", "position": "2:0-5", "type": "SimpleName", "content": "added"},
                    "to": {"file": "A.java", "position": "2:0-5", "type": "SimpleName", "content": "added"},
                }],
            }]}),
            encoding="utf-8",
        )
        (art / "outputs" / "diff_nodes.json").write_text(
            json.dumps({"diff_components": [{"component_id": 1, "nodes": [{
                "kind": "Addition", "file": "A.java", "position": "2:0-5",
                "type": "SimpleName", "content": "added", "reachable_by": 1,
            }]}]}),
            encoding="utf-8",
        )
        (art / "outputs" / "precomputed_diffs.json").write_text(
            json.dumps({"Modified+src/A.java": {"hunks": [{"lines": [
                {"type": "Add", "newLineNumber": 2, "oldLineNumber": None, "text": "+added"},
                {"type": "Add", "newLineNumber": 9, "oldLineNumber": None, "text": "+misc"},
            ]}]}}),
            encoding="utf-8",
        )
        (art / "timings.json").write_text(
            json.dumps(
                {
                    "schema_version": 1,
                    "total_ms": 1500,
                    "steps": [
                        {"name": "materialize", "duration_ms": 400, "status": "ok"},
                        {"name": "java", "duration_ms": 1100, "status": "ok"},
                    ],
                }
            ),
            encoding="utf-8",
        )
        (data / ".jobs").mkdir()
        (data / ".jobs" / "fixture-run.json").write_text(
            json.dumps(
                {
                    "id": "fixture-run",
                    "status": "done",
                    "created_at": 1797002784.8,
                    "started_at": 1797002784.83,
                    "finished_at": 1797002786.33,
                }
            ),
            encoding="utf-8",
        )
        asyncio.run(run_integration(data))
    print("mcp integration tests passed")


if __name__ == "__main__":
    main()
