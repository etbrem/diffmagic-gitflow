#!/usr/bin/env python3
"""Retention and disk limits for Diffmagic Docker /data."""
from __future__ import annotations

import shutil
import time
from pathlib import Path


def dir_size(path: Path) -> int:
    total = 0
    if not path.exists():
        return 0
    if path.is_file():
        return path.stat().st_size
    for child in path.rglob("*"):
        if child.is_file():
            try:
                total += child.stat().st_size
            except OSError:
                continue
    return total


def list_run_dirs(data_root: Path) -> list[tuple[float, Path]]:
    """Artifact run directories (exclude .jobs and loose zips)."""
    if not data_root.is_dir():
        return []
    items: list[tuple[float, Path]] = []
    for entry in data_root.iterdir():
        if entry.name in (".jobs", ".uploads") or not entry.is_dir():
            continue
        try:
            mtime = entry.stat().st_mtime
        except OSError:
            continue
        items.append((mtime, entry))
    return sorted(items, key=lambda pair: pair[0])


def apply_retention(
    data_root: Path,
    *,
    max_runs: int,
    max_data_bytes: int,
    max_run_age_sec: int,
    protect_ids: set[str] | None = None,
) -> list[str]:
    """Delete oldest runs until limits satisfied. Returns deleted run ids."""
    protect = protect_ids or set()
    deleted: list[str] = []
    now = time.time()

    def should_continue() -> bool:
        if max_run_age_sec > 0:
            for mtime, path in list_run_dirs(data_root):
                if path.name in protect:
                    continue
                if now - mtime > max_run_age_sec:
                    return True
        if max_runs > 0:
            dirs = [p for _, p in list_run_dirs(data_root) if p.name not in protect]
            if len(dirs) > max_runs:
                return True
        if max_data_bytes > 0 and dir_size(data_root) > max_data_bytes:
            return True
        return False

    while should_continue():
        candidates = [(mtime, path) for mtime, path in list_run_dirs(data_root) if path.name not in protect]
        if not candidates:
            break
        mtime, victim = candidates[0]
        reason_age = max_run_age_sec > 0 and (now - mtime) > max_run_age_sec
        dirs = [p for _, p in candidates]
        reason_count = max_runs > 0 and len(dirs) > max_runs
        reason_bytes = max_data_bytes > 0 and dir_size(data_root) > max_data_bytes
        if not (reason_age or reason_count or reason_bytes):
            break
        try:
            shutil.rmtree(victim)
            deleted.append(victim.name)
            jobs_meta = data_root / ".jobs" / f"{victim.name}.json"
            jobs_log = data_root / ".jobs" / f"{victim.name}.log"
            jobs_meta.unlink(missing_ok=True)
            jobs_log.unlink(missing_ok=True)
        except OSError:
            break
    return deleted