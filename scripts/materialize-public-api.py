#!/usr/bin/env python3
"""Materialize changed files for public repos via the GitHub API (Compare API + raw downloads).

Same CLI, output layout (lhs/, rhs/) and provenance shape as
scripts/materialize-public-git.py. No local clone is made. An optional token is
read from GITHUB_TOKEN or GH_TOKEN; without one the API calls are unauthenticated.
Fails closed: any truncated compare response, hash mismatch or unsafe path
removes lhs/rhs and exits non-zero so callers never see a partial tree.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import importlib.util
import json
import os
import re
import shutil
import sys
from pathlib import Path

_HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("materialize", _HERE / "materialize.py")
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)

MaterializeError = m.MaterializeError
SHA_RE = re.compile(r"^[0-9a-fA-F]{40}$")
SHA_SHORT_RE = re.compile(r"^[0-9a-fA-F]{7,40}$")
MAX_COMPARE_FILES = 300
MAX_COMPARE_COMMITS = 250

STATUS_LETTERS = {
    "added": "A",
    "removed": "D",
    "modified": "M",
    "renamed": "R",
    "copied": "C",
    "changed": "T",
}


def parse_repository(value: str) -> tuple[str, str]:
    value = value.strip()
    if value.startswith("https://github.com/"):
        value = value.removeprefix("https://github.com/").rstrip("/")
        if value.endswith(".git"):
            value = value[:-4]
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", value):
        raise MaterializeError("Repository must be OWNER/REPO or a public https://github.com/ URL")
    owner, repo = value.split("/", 1)
    return owner, repo


def resolve_commit(repository: str, rev: str, token: str | None) -> str:
    if not SHA_SHORT_RE.fullmatch(rev):
        raise MaterializeError("before/after must be git commit SHAs (7\u201340 hex digits)")
    owner, repo = repository.split("/", 1)
    result = m.api_json(f"/repos/{owner}/{repo}/commits/{rev.lower()}", token)
    sha = (result.get("sha") or "").lower()
    if not SHA_RE.fullmatch(sha) or not sha.startswith(rev.lower()):
        raise MaterializeError(f"Could not resolve commit: {rev}")
    return sha


def compare_changes(repository: str, before: str, after: str, token: str | None) -> list[dict]:
    owner, repo = repository.split("/", 1)
    path = f"/repos/{owner}/{repo}/compare/{before}...{after}"
    result = m.api_json(path, token)
    status = result.get("status")
    if status not in ("ahead", "identical"):
        raise MaterializeError(
            f"GitHub compare status {status!r} for {before}...{after}; refusing non-linear comparison"
        )
    base = (result.get("base_commit") or {}).get("sha", "").lower()
    if base != before:
        raise MaterializeError(
            f"GitHub compare base {base or 'missing'} does not match before {before}; refusing merge-base diff"
        )
    files = result.get("files") or []
    total_commits = result.get("total_commits", 0)
    if total_commits > MAX_COMPARE_COMMITS or len(files) >= MAX_COMPARE_FILES:
        raise MaterializeError(
            f"GitHub compare response may be truncated ({len(files)} files, {total_commits} commits); "
            "refusing incomplete changed-file materialization"
        )
    return files


def fetch_raw(repository: str, revision: str, path: str) -> bytes:
    """Raw download by full SHA; anonymous on purpose (no token sent to raw host)."""
    owner, repo = repository.split("/", 1)
    quoted = "/".join(m.urllib.parse.quote(p, safe="") for p in m.safe_relative(path).parts)
    return m.request(f"{m.RAW}/{owner}/{repo}/{revision}/{quoted}", None)


def materialize_entries(repository: str, revision: str, entries: list[tuple[str, str]], root: Path) -> tuple[int, int]:
    def one(item: tuple[str, str]) -> tuple[str, bytes]:
        path, expected_blob = item
        data = fetch_raw(repository, revision, path)
        actual_blob = m.git_blob_sha(data)
        if actual_blob != expected_blob:
            raise MaterializeError(
                f"Git blob hash mismatch for {path!r} at {revision}: expected {expected_blob}, got {actual_blob}"
            )
        return path, data

    total = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=m.MAX_WORKERS) as pool:
        for path, data in pool.map(one, entries):
            total += m.write_bytes(root, path, data)
    return len(entries), total


def materialize_commit_pair(
    repository: str, before: str, after: str, left: Path, right: Path, token: str | None
) -> dict:
    changes = compare_changes(repository, before, after, token)
    status_counts: dict[str, int] = {}
    lhs_paths: list[str] = []
    rhs_paths: list[str] = []
    for item in changes:
        status = item.get("status") or "unknown"
        letter = STATUS_LETTERS.get(status, status[:1].upper())
        status_counts[letter] = status_counts.get(letter, 0) + 1
        old = item.get("previous_filename") if status == "renamed" else item["filename"]
        new = item["filename"]
        if status != "added":
            lhs_paths.append(old)
        if status != "removed":
            rhs_paths.append(new)
    lhs, skipped_left = m.regular_blob_paths(repository, before, lhs_paths, token)
    rhs, skipped_right = m.regular_blob_paths(repository, after, rhs_paths, token)
    left_count, left_bytes = materialize_entries(repository, before, lhs, left)
    right_count, right_bytes = materialize_entries(repository, after, rhs, right)
    return {
        "changed_paths": len(changes),
        "changes_by_status": status_counts,
        "skipped_non_regular": skipped_left + skipped_right,
        "lhs_files": left_count,
        "rhs_files": right_count,
        "lhs_bytes": left_bytes,
        "rhs_bytes": right_bytes,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-repository", required=True)
    parser.add_argument("--before", required=True)
    parser.add_argument("--after", required=True)
    parser.add_argument("--output-root", required=True, type=Path)
    # Accepted for CLI parity with materialize-public-git.py; the API backend uses no local cache.
    parser.add_argument("--cache-root", default=Path("/cache/repos"), type=Path)
    args = parser.parse_args()
    parse_repository(args.source_repository)
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or None
    root = args.output_root.resolve()
    left, right = root / "lhs", root / "rhs"
    try:
        before = resolve_commit(args.source_repository, args.before, token)
        after = resolve_commit(args.source_repository, args.after, token)
        for dest in (left, right):
            if dest.exists():
                shutil.rmtree(dest)
            dest.mkdir(parents=True)
        stats = materialize_commit_pair(args.source_repository, before, after, left, right, token)
    except BaseException:
        # Fail closed: never leave a partial lhs/rhs behind.
        for dest in (left, right):
            shutil.rmtree(dest, ignore_errors=True)
        raise
    provenance = {
        "source_repository": args.source_repository,
        "selectors": {"before": args.before, "after": args.after},
        "before_sha": before,
        "after_sha": after,
        "mode": "changed-files",
        "statistics": stats,
        "materializer": "materialize-public-api.py",
        "backend": "api",
        "authenticated": token is not None,
    }
    print(json.dumps(provenance, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (MaterializeError, OSError, KeyError, ValueError) as exc:
        print(f"materialize-public-api.py: error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
