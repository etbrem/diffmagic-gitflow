#!/usr/bin/env python3
"""Canonical upload tree digest shared by upload sessions and run-upload materialization."""
from __future__ import annotations

import hashlib
import json
import stat
from pathlib import Path

CHUNK = 64 * 1024


def tree_digest_from_records(records: dict[str, dict[str, int | str]]) -> str:
    """SHA-256 over sorted canonical JSON lines (path, mode, size, sha256)."""
    digest = hashlib.sha256()
    for rel in sorted(records):
        record = records[rel]
        line = json.dumps(
            {
                "mode": record["mode"],
                "path": rel,
                "sha256": record["sha256"],
                "size": record["size"],
            },
            sort_keys=True,
            separators=(",", ":"),
        )
        digest.update((line + "\n").encode("utf-8"))
    return digest.hexdigest()


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fp:
        while True:
            chunk = fp.read(CHUNK)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def tree_digest_from_root(root: Path) -> tuple[str, int, int]:
    """Digest, file count, and total bytes for a regular-file-only directory tree."""
    records: list[tuple[str, int, int, str]] = []
    for path in sorted(root.rglob("*")):
        info = path.lstat()
        if stat.S_ISDIR(info.st_mode):
            continue
        if not stat.S_ISREG(info.st_mode):
            raise ValueError("upload tree contains a non-regular file")
        rel = path.relative_to(root).as_posix()
        mode = stat.S_IMODE(info.st_mode)
        size = info.st_size
        records.append((rel, mode, size, _sha256_file(path)))
    files = len(records)
    total = sum(item[2] for item in records)
    digest = hashlib.sha256()
    for rel, mode, size, content_hash in sorted(records, key=lambda item: item[0]):
        line = json.dumps(
            {"mode": mode, "path": rel, "sha256": content_hash, "size": size},
            sort_keys=True,
            separators=(",", ":"),
        )
        digest.update((line + "\n").encode("utf-8"))
    return digest.hexdigest(), files, total