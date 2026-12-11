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
                "get_briefing",
                "list_components",
                "get_component",
                "get_source",
            ):
                assert expected in names, names
            result = await session.call_tool("get_run", {"run_id": "fixture-run"})
            payload = json.loads(result.content[0].text) if result.content else {}
            assert payload.get("status") == "done", payload
            listed = await session.call_tool("list_runs", {"limit": 5})
            list_payload = json.loads(listed.content[0].text) if listed.content else {}
            assert any(r.get("id") == "fixture-run" for r in list_payload.get("runs", []))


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
        asyncio.run(run_integration(data))
    print("mcp integration tests passed")


if __name__ == "__main__":
    main()