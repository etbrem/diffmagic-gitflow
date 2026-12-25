#!/usr/bin/env python3
"""Discover Diffmagic artifact runs on disk (shared by serve and MCP)."""
from __future__ import annotations

import json
import zipfile
from dataclasses import dataclass
from pathlib import Path


@dataclass
class RunRef:
    run_id: str
    manifest_path: Path | None = None
    artifact_dir: Path | None = None
    zip_path: Path | None = None


def load_manifest(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def discover_runs(data_root: Path) -> list[RunRef]:
    if not data_root.is_dir():
        return []
    by_id: dict[str, RunRef] = {}

    def put(ref: RunRef) -> None:
        existing = by_id.get(ref.run_id)
        if existing is None:
            by_id[ref.run_id] = ref
            return
        for field in ("manifest_path", "artifact_dir", "zip_path"):
            if getattr(ref, field) and not getattr(existing, field):
                setattr(existing, field, getattr(ref, field))

    if (data_root / "manifest.json").is_file():
        put(RunRef(data_root.name, manifest_path=data_root / "manifest.json", artifact_dir=data_root))

    for zip_path in sorted(data_root.glob("*.zip")):
        put(RunRef(zip_path.stem, zip_path=zip_path))

    for entry in sorted(data_root.iterdir()):
        if not entry.is_dir() or entry.name in (".jobs", ".uploads"):
            continue
        if (entry / "manifest.json").is_file():
            put(RunRef(entry.name, manifest_path=entry / "manifest.json", artifact_dir=entry))
            continue
        nested_manifests = sorted(entry.glob("*/manifest.json"))
        if nested_manifests:
            for manifest in nested_manifests:
                artifact_dir = manifest.parent
                put(
                    RunRef(
                        entry.name,
                        manifest_path=manifest,
                        artifact_dir=artifact_dir,
                    )
                )
            continue
        zips = sorted(entry.glob("*.zip"))
        if zips:
            put(RunRef(entry.name, zip_path=zips[0]))

    return sorted(by_id.values(), key=lambda item: item.run_id)


def resolve_run(ref_id: str, data_root: Path) -> RunRef | None:
    for ref in discover_runs(data_root):
        if ref.run_id == ref_id:
            return ref
    return None


def artifact_zip_path(data_root: Path, ref: RunRef) -> Path | None:
    if ref.artifact_dir and (ref.artifact_dir / "manifest.json").is_file():
        parent = ref.artifact_dir.parent
        transient = parent / f"{ref.artifact_dir.name}.zip"
        with zipfile.ZipFile(transient, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for path in ref.artifact_dir.rglob("*"):
                if path.is_file():
                    zf.write(path, path.relative_to(ref.artifact_dir).as_posix())
        return transient
    if ref.zip_path and ref.zip_path.is_file():
        return ref.zip_path
    return None


def validate_run_id(run_id: str) -> bool:
    if not run_id or run_id.startswith("/") or ".." in run_id:
        return False
    if any(ch in run_id for ch in ("\x00", "\\", "/")):
        return False
    return True


def resolve_artifact_dir(ref: RunRef) -> Path | None:
    if ref.artifact_dir and (ref.artifact_dir / "manifest.json").is_file():
        return ref.artifact_dir
    if ref.manifest_path and ref.manifest_path.is_file():
        return ref.manifest_path.parent
    return None