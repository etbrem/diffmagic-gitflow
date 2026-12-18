#!/usr/bin/env python3
"""Shared fixtures for Phase A1 security HTTP tests."""
from __future__ import annotations

import json
from pathlib import Path

# Report-local component ref for the first (only) seeded change batch.
FIXTURE_COMPONENT_REF = "cmp-000001"
FIXTURE_SOURCE_PATH = "Main.java"


def write_multi_run(data: Path, run_id: str, principal_id: str) -> None:
    """Write a completed multi-tenant run with semantic artifacts usable by all MCP tools."""
    artifact = data / run_id / "diffmagic-demo"
    (artifact / "outputs").mkdir(parents=True)
    before_sha = "a" * 40
    after_sha = "b" * 40
    manifest = {
        "schema_version": 2,
        "artifact_name": "diffmagic-demo",
        "input_references": {
            "source_repository": "acme/demo",
            "before_sha": before_sha,
            "after_sha": after_sha,
        },
        "identity": {"short_hash": run_id},
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (artifact / "timings.json").write_text(
        json.dumps(
            {
                "schema_version": 1,
                "total_ms": 100,
                "steps": [{"name": "materialize", "duration_ms": 100, "status": "ok"}],
            }
        ),
        encoding="utf-8",
    )
    (artifact / "outputs" / "result.txt").write_text("fixture-result\n", encoding="utf-8")
    (artifact / "outputs" / "log.txt").write_text("log-line\n", encoding="utf-8")
    (artifact / "outputs" / "lhs.json").write_text("{}", encoding="utf-8")
    (artifact / "outputs" / "rhs.json").write_text("{}", encoding="utf-8")
    (artifact / "outputs" / "diff_components.json").write_text(
        json.dumps(
            {
                "diff_components": [
                    {
                        "component_id": 1,
                        "component_kind": "add",
                        "component_name": "Main",
                        "changes": [{"file": FIXTURE_SOURCE_PATH}],
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    (artifact / "outputs" / "diff_nodes.json").write_text(
        json.dumps({"diff_components": [{"component_id": 1, "nodes": []}]}),
        encoding="utf-8",
    )
    (artifact / "outputs" / "precomputed_diffs.json").write_text(
        json.dumps({f"M+{FIXTURE_SOURCE_PATH}": {"hunks": []}}),
        encoding="utf-8",
    )
    (data / ".jobs").mkdir(exist_ok=True)
    (data / ".jobs" / f"{run_id}.json").write_text(
        json.dumps(
            {
                "id": run_id,
                "status": "done",
                "principal_id": principal_id,
                "principal_kind": "anonymous",
                "created_at": 1.0,
            }
        ),
        encoding="utf-8",
    )


def write_orphan_run(data: Path, run_id: str) -> None:
    artifact = data / run_id / "diffmagic-orphan"
    (artifact / "outputs").mkdir(parents=True)
    (artifact / "manifest.json").write_text(
        json.dumps({"artifact_name": "orphan", "input_references": {"source_repository": "acme/x"}}),
        encoding="utf-8",
    )