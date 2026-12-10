#!/usr/bin/env python3
"""Git helpers for API dedupe, SHA normalization, and safe source file paths."""
from __future__ import annotations

import re
import subprocess
from pathlib import Path, PurePosixPath

SHA_RE = re.compile(r"^[0-9a-fA-F]{7,40}$")
FULL_SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def validate_sha_label(label: str, value: str) -> str:
    sha = (value or "").strip()
    if not SHA_RE.fullmatch(sha):
        raise ValueError(f"{label} must be a git commit SHA (7–40 hex digits)")
    return sha.lower()


def safe_repo_relative_path(rel_path: str) -> str:
    raw = (rel_path or "").strip()
    if raw.startswith("/") or raw.startswith("\\"):
        raise ValueError("Invalid file path")
    value = raw.lstrip("/")
    if not value or "\\" in value or "\x00" in value:
        raise ValueError("Invalid file path")
    parts = value.split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise ValueError("Invalid file path")
    return PurePosixPath(*parts).as_posix()


def repo_dir_for_slug(cache_root: Path, slug: str) -> Path:
    owner, repo = slug.split("/", 1)
    return cache_root / owner / repo


def resolve_full_sha(repo_dir: Path, rev: str) -> str:
    rev = validate_sha_label("commit", rev)
    if FULL_SHA_RE.fullmatch(rev):
        return rev
    if not (repo_dir / ".git").is_dir():
        raise ValueError("Repository not available in cache to resolve short SHA")
    result = subprocess.run(
        ["git", "-C", str(repo_dir), "rev-parse", "--verify", f"{rev}^{{commit}}"],
        check=False,
        text=True,
        capture_output=True,
    )
    if result.returncode != 0:
        raise ValueError(f"Could not resolve commit: {rev}")
    full = result.stdout.strip().lower()
    if not FULL_SHA_RE.fullmatch(full):
        raise ValueError(f"Could not resolve commit: {rev}")
    return full


def dedupe_key(slug: str, before: str, after: str) -> str:
    return f"{slug}:{before}:{after}"