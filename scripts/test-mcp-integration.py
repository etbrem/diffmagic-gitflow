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