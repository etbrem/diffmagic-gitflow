#!/usr/bin/env python3
"""Shared fixtures for Phase A1 security HTTP tests."""
from __future__ import annotations

import json
from pathlib import Path


def write_multi_run(data: Path, run_id: str, principal_id: str) -> None:
    artifact = data / run_id / "diffmagic-demo"
    (artifact / "outputs").mkdir(parents=True)
    manifest = {
        "schema_version": 2,
        "artifact_name": "diffmagic-demo",
        "input_references": {
            "source_repository": "acme/demo",
            "before_sha": "a" * 40,
            "after_sha": "b" * 40,
        },
        "identity": {"short_hash": run_id},
    }
    (artifact / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    for name in (
        "lhs.json",
        "rhs.json",
        "result.txt",
        "log.txt",
        "diff_components.json",
        "diff_nodes.json",
        "precomputed_diffs.json",
    ):
        (artifact / "outputs" / name).write_text("{}", encoding="utf-8")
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