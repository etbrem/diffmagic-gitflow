#!/usr/bin/env python3
"""Unit tests for docker/serve.py run discovery (no HTTP)."""
from __future__ import annotations

import json
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVE = ROOT / "docker" / "serve.py"


def load_module():
    import importlib.util

    import sys

    spec = importlib.util.spec_from_file_location("diffmagic_serve", SERVE)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader and spec.name
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def write_artifact_dir(base: Path, name: str) -> Path:
    root = base / name
    (root / "outputs").mkdir(parents=True)
    (root / "manifest.json").write_text(
        json.dumps(
            {
                "schema_version": 2,
                "artifact_name": name,
                "identity": {"short_hash": "abcd1234"},
                "input_references": {"source_repository": "acme/demo"},
                "file_checksums_sha256": {},
            }
        ),
        encoding="utf-8",
    )
    for fname in ("lhs.json", "log.txt"):
        (root / "outputs" / fname).write_text("x\n", encoding="utf-8")
    return root


def main() -> None:
    serve = load_module()
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        nested = data / "run-a"
        write_artifact_dir(nested, "artifact-nested")
        flat = write_artifact_dir(data, "artifact-flat")

        zip_only = data / "solo.zip"
        with zipfile.ZipFile(zip_only, "w") as zf:
            zf.writestr("manifest.json", json.dumps({"schema_version": 2, "artifact_name": "solo", "input_references": {}}))

        runs = serve.list_runs(data)
        ids = {item["id"] for item in runs}
        assert "run-a" in ids, runs
        assert "artifact-flat" in ids or any("flat" in item["artifact_name"] for item in runs), runs

        flat_ref = serve.discover_runs(data)
        assert any(ref.run_id == "artifact-flat" for ref in flat_ref)

    print("serve discovery tests passed")


if __name__ == "__main__":
    main()