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
    mtime: float = 0.0


def load_manifest(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def discover_runs(data_root: Path) -> list[RunRef]:
    if not data_root.is_dir():
        return []
    by_id: dict[str, RunRef] = {}

    def ref_mtime(ref: RunRef) -> float:
        for path in (ref.zip_path, ref.manifest_path):
            if path is not None:
                try:
                    return path.stat().st_mtime
                except OSError:
                    continue
        return 0.0

    def put(ref: RunRef) -> None:
        ref.mtime = ref_mtime(ref)
        existing = by_id.get(ref.run_id)
        if existing is None:
            by_id[ref.run_id] = ref
            return
        existing.mtime = max(existing.mtime, ref.mtime)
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


def _safe_member(rel: str) -> str | None:
    """Normalize an artifact-relative path; None when it escapes the artifact."""
    name = (rel or "").lstrip("/")
    if not name or "\\" in name or "\x00" in name:
        return None
    parts = name.split("/")
    if any(part in ("", ".", "..") for part in parts):
        return None
    return name


def artifact_file_size(ref: RunRef, rel: str) -> int | None:
    """Size of one artifact file, from the extracted dir or the kept zip."""
    name = _safe_member(rel)
    if name is None:
        return None
    artifact_dir = resolve_artifact_dir(ref)
    if artifact_dir is not None:
        path = artifact_dir / name
        return path.stat().st_size if path.is_file() else None
    if ref.zip_path and ref.zip_path.is_file():
        try:
            with zipfile.ZipFile(ref.zip_path) as zf:
                try:
                    return zf.getinfo(name).file_size
                except KeyError:
                    return None
        except (OSError, zipfile.BadZipFile):
            return None
    return None


def read_artifact_file(ref: RunRef, rel: str) -> bytes | None:
    """Read one artifact file, from the extracted dir or the kept zip."""
    name = _safe_member(rel)
    if name is None:
        return None
    artifact_dir = resolve_artifact_dir(ref)
    if artifact_dir is not None:
        path = artifact_dir / name
        try:
            return path.read_bytes() if path.is_file() else None
        except OSError:
            return None
    if ref.zip_path and ref.zip_path.is_file():
        try:
            with zipfile.ZipFile(ref.zip_path) as zf:
                try:
                    return zf.read(name)
                except KeyError:
                    return None
        except (OSError, zipfile.BadZipFile):
            return None
    return None


def read_artifact_file_slice(
    ref: RunRef, rel: str, start: int, length: int
) -> tuple[bytes, int] | None:
    """Read ``length`` bytes at ``start`` of one artifact file.

    Returns (bytes, size) or None when the file is absent. Reads zip members
    sequentially so a large member is never loaded whole.
    """
    name = _safe_member(rel)
    if name is None:
        return None
    artifact_dir = resolve_artifact_dir(ref)
    if artifact_dir is not None:
        path = artifact_dir / name
        if not path.is_file():
            return None
        with path.open("rb") as handle:
            size = path.stat().st_size
            if start:
                handle.seek(start)
            return handle.read(length), size
    if ref.zip_path and ref.zip_path.is_file():
        try:
            with zipfile.ZipFile(ref.zip_path) as zf:
                try:
                    info = zf.getinfo(name)
                except KeyError:
                    return None
                with zf.open(info) as handle:
                    if start:
                        handle.read(start)
                    return handle.read(length), info.file_size
        except (OSError, zipfile.BadZipFile):
            return None
    return None