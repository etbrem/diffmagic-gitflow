#!/usr/bin/env python3
"""Materialize GitHub directory snapshots or changed files into Diffmagic Files/lhs and rhs."""
from __future__ import annotations

import argparse
import ast
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.github.com"
RAW = "https://raw.githubusercontent.com"
SHA_RE = re.compile(r"^[0-9a-fA-F]{40}$")
DEFAULT_WORKERS = 16


def download_workers() -> int:
    """Concurrent blob downloads; DIFFMAGIC_MATERIALIZE_WORKERS overrides."""
    try:
        value = int(os.environ.get("DIFFMAGIC_MATERIALIZE_WORKERS", DEFAULT_WORKERS))
    except ValueError:
        value = DEFAULT_WORKERS
    return max(1, min(64, value))


class MaterializeError(RuntimeError):
    pass


def request(url: str, token: str | None = None, *, retries: int = 4) -> bytes:
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "diffmagic-gitflow"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    for attempt in range(retries):
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=45) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", "replace")[:500]
            if exc.code in (403, 429) and attempt + 1 < retries:
                delay = int(exc.headers.get("Retry-After", "0") or 0)
                reset = exc.headers.get("X-RateLimit-Reset")
                if reset and not delay:
                    delay = max(1, min(60, int(reset) - int(time.time())))
                time.sleep(max(delay, 2 ** attempt))
                continue
            raise MaterializeError(f"HTTP {exc.code} for {url}: {body}") from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt + 1 == retries:
                raise MaterializeError(f"Network failure for {url}: {exc}") from exc
            time.sleep(2 ** attempt)
    raise MaterializeError(f"Request failed: {url}")


def api_json(path: str, token: str | None) -> dict:
    try:
        return json.loads(request(API + path, token))
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise MaterializeError(f"GitHub API returned invalid JSON for {path}") from exc


def api_tree(path: str, token: str | None) -> dict:
    tree = api_json(path, token)
    if tree.get("truncated"):
        raise MaterializeError(f"Git tree response was truncated at {path}; refusing partial materialization")
    return tree


def safe_relative(value: str) -> PurePosixPath:
    if not value or value.startswith("/") or "\\" in value or "\x00" in value:
        raise MaterializeError(f"Unsafe repository path: {value!r}")
    parts = value.split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise MaterializeError(f"Unsafe repository path: {value!r}")
    return PurePosixPath(*parts)


def parse_directory_url(value: str, token: str | None) -> tuple[str, str, str, str]:
    u = urllib.parse.urlsplit(value)
    if u.scheme != "https" or u.netloc != "github.com" or u.username or u.password or u.query or u.fragment:
        raise MaterializeError(f"Invalid GitHub tree URL: {value}")
    raw_parts = u.path[1:].split("/") if u.path.startswith("/") else []
    if not raw_parts or any(not p for p in raw_parts) or any(re.search(r"%(?![0-9A-Fa-f]{2})", p) for p in raw_parts):
        raise MaterializeError(f"Malformed GitHub tree URL path: {value}")
    parts = [urllib.parse.unquote(p) for p in raw_parts]
    if len(parts) < 5 or parts[2] != "tree":
        raise MaterializeError("Directory selector must be https://github.com/OWNER/REPO/tree/REF/PATH")
    if any(p in {".", ".."} for p in parts):
        raise MaterializeError("Unsafe encoded component in GitHub tree URL")
    owner, repo = parts[0], parts[1]
    if owner in {".", ".."} or repo in {".", ".."} or not re.fullmatch(r"[A-Za-z0-9_.-]+", owner) or not re.fullmatch(r"[A-Za-z0-9_.-]+", repo):
        raise MaterializeError("Invalid repository owner/name")
    tail = parts[3:]
    # Branch names may contain slashes. Resolve the longest valid ref prefix.
    for split in range(len(tail) - 1, 0, -1):
        ref = "/".join(tail[:split])
        subtree = "/".join(tail[split:])
        try:
            commit = api_json(f"/repos/{owner}/{repo}/commits/{urllib.parse.quote(ref, safe='')}", token)
            sha = commit["sha"]
            safe_relative(subtree)
            return f"{owner}/{repo}", sha, ref, subtree
        except (MaterializeError, KeyError):
            continue
    raise MaterializeError("Could not resolve a branch/tag ref and non-empty subtree from the GitHub tree URL")


def resolve_commit(repository: str, sha: str, token: str | None) -> str:
    if not SHA_RE.fullmatch(sha):
        raise MaterializeError(f"Commit selector must be a full 40-character SHA: {sha!r}")
    owner, repo = repository.split("/", 1)
    result = api_json(f"/repos/{owner}/{repo}/commits/{sha.lower()}", token)
    resolved = result.get("sha", "").lower()
    if resolved != sha.lower():
        raise MaterializeError(f"GitHub resolved {sha} to unexpected commit {resolved}")
    return resolved


def git_blob_sha(data: bytes) -> str:
    header = f"blob {len(data)}".encode("ascii") + b"\0"
    return hashlib.sha1(header + data).hexdigest()


def write_bytes(root: Path, rel: str, data: bytes) -> int:
    safe = safe_relative(rel)
    target = root.joinpath(*safe.parts)
    target.parent.mkdir(parents=True, exist_ok=True)
    # Resolve the parent after creation to guard against symlink traversal.
    if not target.parent.resolve().is_relative_to(root.resolve()):
        raise MaterializeError(f"Destination escapes output root: {rel}")
    target.write_bytes(data)
    return len(data)


def fetch_raw(repository: str, revision: str, path: str, token: str | None) -> bytes:
    owner, repo = repository.split("/", 1)
    quoted = "/".join(urllib.parse.quote(p, safe="") for p in safe_relative(path).parts)
    return request(f"{RAW}/{owner}/{repo}/{revision}/{quoted}", token)


def _tree_entries(repository: str, tree_sha: str, token: str | None, *, recursive: bool) -> dict | None:
    """One tree read; recursive is a single request but may be truncated."""
    owner, repo = repository.split("/", 1)
    suffix = "?recursive=1" if recursive else ""
    try:
        return api_tree(f"/repos/{owner}/{repo}/git/trees/{tree_sha}{suffix}", token)
    except MaterializeError:
        if not recursive:
            raise
        return None


def _git_path(value: str) -> str:
    """Decode one path from a git diff header (C-quoted when non-ASCII)."""
    value = value.strip()
    if len(value) >= 2 and value.startswith('"') and value.endswith('"'):
        try:
            raw = ast.literal_eval(value)
        except (SyntaxError, ValueError):
            raw = value[1:-1]
        if isinstance(raw, str):
            try:
                return raw.encode("latin-1").decode("utf-8")
            except (UnicodeEncodeError, UnicodeDecodeError):
                return raw
    return value


_QUOTED_PAIR = re.compile(r'^("(?:\\.|[^"\\])*")\s+("(?:\\.|[^"\\])*")$')


def _split_diff_git_paths(rest: str) -> tuple[str, str]:
    match = _QUOTED_PAIR.match(rest)
    if match:
        old, new = _git_path(match.group(1)), _git_path(match.group(2))
    elif " b/" in rest:
        old, new = rest.rsplit(" b/", 1)
    else:
        raise MaterializeError(f"Malformed diff header: diff --git {rest}")
    if old.startswith("a/"):
        old = old[2:]
    if new.startswith("b/"):
        new = new[2:]
    return old, new


def parse_commit_diff(text: str) -> list[dict]:
    """Parse a GitHub commit/compare .diff into old/new path entries.

    Handles renames and copies, added/deleted files, mode-only changes and
    binary files. Regular-file filtering happens in materialize_diff_pair.
    """
    entries: list[dict] = []
    current: dict | None = None
    in_hunk = False
    for line in text.splitlines():
        if line.startswith("diff --git "):
            if current is not None:
                entries.append(current)
            old, new = _split_diff_git_paths(line[len("diff --git "):])
            current = {
                "old_path": old, "new_path": new, "old_mode": None, "new_mode": None,
                "old_blob": None, "new_blob": None, "status": "M",
            }
            in_hunk = False
            continue
        if current is None:
            continue
        if line.startswith("@@"):
            in_hunk = True
            continue
        if in_hunk:
            continue
        if line.startswith("new file mode "):
            current["new_mode"] = line.rsplit(" ", 1)[-1]
            current["old_path"] = None
            current["status"] = "A"
        elif line.startswith("deleted file mode "):
            current["old_mode"] = line.rsplit(" ", 1)[-1]
            current["new_path"] = None
            current["status"] = "D"
        elif line.startswith("old mode "):
            current["old_mode"] = line.rsplit(" ", 1)[-1]
        elif line.startswith("new mode "):
            current["new_mode"] = line.rsplit(" ", 1)[-1]
        elif line.startswith("rename from "):
            current["old_path"] = _git_path(line[len("rename from "):])
            current["status"] = "R"
        elif line.startswith("rename to "):
            current["new_path"] = _git_path(line[len("rename to "):])
        elif line.startswith("copy from "):
            current["old_path"] = _git_path(line[len("copy from "):])
            current["status"] = "C"
        elif line.startswith("copy to "):
            current["new_path"] = _git_path(line[len("copy to "):])
        elif line.startswith("index "):
            match = re.match(r"index ([0-9a-fA-F]+)\.\.([0-9a-fA-F]+)(?: (\d+))?", line)
            if match:
                current["old_blob"] = match.group(1).lower()
                current["new_blob"] = match.group(2).lower()
                if match.group(3):
                    current["old_mode"] = current["old_mode"] or match.group(3)
                    current["new_mode"] = current["new_mode"] or match.group(3)
        elif line.startswith("--- "):
            value = line[4:]
            if value == "/dev/null":
                current["old_path"] = None
            else:
                path = _git_path(value)
                current["old_path"] = path[2:] if path.startswith("a/") else path
        elif line.startswith("+++ "):
            value = line[4:]
            if value == "/dev/null":
                current["new_path"] = None
            else:
                path = _git_path(value)
                current["new_path"] = path[2:] if path.startswith("b/") else path
    if current is not None:
        entries.append(current)
    return entries


def _regular_mode(mode: str | None) -> bool:
    return mode is None or mode in ("100644", "100755")


def _zero_blob(value: str | None) -> bool:
    return not value or set(value) == {"0"}


def materialize_diff_pair(repository: str, before: str, after: str, left: Path, right: Path,
                          token: str | None) -> dict:
    """Materialize a commit pair from its .diff plus concurrent raw downloads.

    This is one patch request and then only the changed files, instead of a
    clone or a tree walk. Renames/copies are mapped per side, symlinks and
    gitlinks are skipped, and downloaded bytes are checked against the blob
    ids in the patch's index lines.
    """
    owner, repo = repository.split("/", 1)
    url = f"https://github.com/{owner}/{repo}/compare/{before}...{after}.diff"
    text = request(url, token).decode("utf-8", "replace")
    entries = parse_commit_diff(text)
    # GitHub caps compare output; refuse a suspiciously full response rather
    # than silently materializing an incomplete change set.
    if len(entries) >= 300:
        raise MaterializeError("GitHub compare diff may be truncated; refusing incomplete changed-file materialization")
    status_counts: dict[str, int] = {}
    jobs: list[tuple[str, str, str | None, Path]] = []
    skipped = 0
    for entry in entries:
        status = entry["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
        old, new = entry["old_path"], entry["new_path"]
        if old:
            if _regular_mode(entry["old_mode"]):
                jobs.append((before, old, entry["old_blob"], left))
            else:
                skipped += 1
        if new:
            if _regular_mode(entry["new_mode"]):
                jobs.append((after, new, entry["new_blob"], right))
            else:
                skipped += 1

    seen: set[tuple[str, str]] = set()
    unique: list[tuple[str, str, str | None, Path]] = []
    for job in jobs:
        key = (job[0], job[1])
        if key not in seen:
            seen.add(key)
            unique.append(job)

    def one(job: tuple[str, str, str | None, Path]) -> tuple[Path, str, bytes]:
        revision, path, expected, root = job
        data = fetch_raw(repository, revision, path, token)
        if not _zero_blob(expected):
            actual = git_blob_sha(data)
            if not actual.startswith(expected or ""):
                raise MaterializeError(
                    f"Git blob hash mismatch for {path!r} at {revision}: expected {expected}, got {actual}"
                )
        return root, path, data

    lhs_files = rhs_files = lhs_bytes = rhs_bytes = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=download_workers()) as pool:
        for root, path, data in pool.map(one, unique):
            size = write_bytes(root, path, data)
            if root == left:
                lhs_files += 1
                lhs_bytes += size
            else:
                rhs_files += 1
                rhs_bytes += size
    return {
        "changed_paths": len(entries),
        "changes_by_status": status_counts,
        "skipped_non_regular": skipped,
        "lhs_files": lhs_files,
        "rhs_files": rhs_files,
        "lhs_bytes": lhs_bytes,
        "rhs_bytes": rhs_bytes,
    }


def walk_tree(repository: str, revision: str, subtree: str, token: str | None) -> list[tuple[str, str]]:
    owner, repo = repository.split("/", 1)
    commit = api_json(f"/repos/{owner}/{repo}/commits/{urllib.parse.quote(revision, safe='')}", token)
    tree_sha = commit["commit"]["tree"]["sha"]
    prefix = safe_relative(subtree).as_posix() if subtree else ""
    for component in PurePosixPath(prefix).parts if prefix else ():
        tree = _tree_entries(repository, tree_sha, token, recursive=False)
        entry = next((e for e in tree.get("tree", []) if e["path"] == component), None)
        if not entry or entry.get("type") != "tree":
            raise MaterializeError(f"Directory {prefix!r} does not exist at {revision}")
        tree_sha = entry["sha"]
    found: list[tuple[str, str]] = []
    # Fast path: one recursive request. Fall back to level-by-level if GitHub
    # truncates the recursive response.
    recursive = _tree_entries(repository, tree_sha, token, recursive=True)
    if recursive is not None:
        for entry in recursive.get("tree", []):
            if entry.get("type") != "blob":
                continue
            rel = entry["path"]
            safe_relative(rel)
            if entry.get("mode") in ("100644", "100755"):
                found.append((rel, entry["sha"]))
        return found
    stack = [(tree_sha, "")]
    while stack:
        current_sha, rel_prefix = stack.pop()
        tree = _tree_entries(repository, current_sha, token, recursive=False)
        for entry in tree.get("tree", []):
            name = entry["path"]
            safe_relative(name)
            rel = f"{rel_prefix}/{name}".lstrip("/")
            if entry.get("type") == "tree":
                stack.append((entry["sha"], rel))
            elif entry.get("type") == "blob":
                # Git symlinks are blobs with mode 120000; never materialize them.
                if entry.get("mode") in ("100644", "100755"):
                    found.append((rel, entry["sha"]))
    return found


def materialize_entries(repository: str, revision: str, entries: list[tuple[str, str]], root: Path,
                        token: str | None, source_prefix: str = "") -> tuple[int, int]:
    def one(item: tuple[str, str]) -> tuple[str, bytes]:
        path, expected_blob = item
        source_path = f"{source_prefix}/{path}".strip("/") if source_prefix else path
        data = fetch_raw(repository, revision, source_path, token)
        actual_blob = git_blob_sha(data)
        if actual_blob != expected_blob:
            raise MaterializeError(f"Git blob hash mismatch for {source_path!r} at {revision}: expected {expected_blob}, got {actual_blob}")
        return path, data
    total = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=download_workers()) as pool:
        for path, data in pool.map(one, entries):
            total += write_bytes(root, path, data)
    return len(entries), total


def compare_paths(repository: str, before: str, after: str, token: str | None) -> list[dict]:
    owner, repo = repository.split("/", 1)
    url = f"/repos/{owner}/{repo}/compare/{before}...{after}?per_page=100"
    result = api_json(url, token)
    files = result.get("files", [])
    # Compare endpoint is capped; fail rather than silently omit changed files.
    if result.get("total_commits", 0) > 250 or len(files) >= 300:
        raise MaterializeError("GitHub compare response may be truncated; refusing incomplete changed-file materialization")
    return files


def regular_blob_paths(repository: str, revision: str, paths: list[str], token: str | None) -> tuple[list[tuple[str, str]], int]:
    """Resolve changed paths through Git trees and admit regular blobs only."""
    if not paths:
        return [], 0
    owner, repo = repository.split("/", 1)
    commit = api_json(f"/repos/{owner}/{repo}/commits/{revision}", token)
    tree_sha = commit["commit"]["tree"]["sha"]
    regular: list[tuple[str, str]] = []
    skipped = 0
    # Fast path: a single recursive tree request instead of one request per
    # directory for every changed path. Truncated responses use the slow path.
    recursive = _tree_entries(repository, tree_sha, token, recursive=True)
    if recursive is not None:
        index = {item["path"]: item for item in recursive.get("tree", [])}
        for path in paths:
            rel = safe_relative(path).as_posix()
            entry = index.get(rel)
            if entry is None:
                raise MaterializeError(f"Changed path {path!r} is missing from {revision}")
            if entry.get("type") == "blob" and entry.get("mode") in ("100644", "100755"):
                regular.append((path, entry["sha"]))
            else:
                # Symlinks (120000), gitlinks (160000), and non-regular entries
                # are intentionally not dereferenced or copied.
                skipped += 1
        return regular, skipped

    cache: dict[str, dict[str, dict]] = {}

    def entries(tree_id: str) -> dict[str, dict]:
        if tree_id not in cache:
            tree = api_tree(f"/repos/{owner}/{repo}/git/trees/{tree_id}", token)
            cache[tree_id] = {item["path"]: item for item in tree.get("tree", [])}
        return cache[tree_id]

    for path in paths:
        parts = safe_relative(path).parts
        current = tree_sha
        entry = None
        for index, component in enumerate(parts):
            entry = entries(current).get(component)
            if entry is None:
                raise MaterializeError(f"Changed path {path!r} is missing from {revision}")
            if index < len(parts) - 1:
                if entry.get("type") != "tree":
                    entry = None
                    break
                current = entry["sha"]
        if entry and entry.get("type") == "blob" and entry.get("mode") in ("100644", "100755"):
            regular.append((path, entry["sha"]))
        else:
            # Symlinks (120000), gitlinks (160000), and non-regular entries
            # are intentionally not dereferenced or copied.
            skipped += 1
    return regular, skipped


def materialize_commit_pair(repository: str, before: str, after: str, left: Path, right: Path,
                             token: str | None) -> dict:
    changes = compare_paths(repository, before, after, token)
    status_counts: dict[str, int] = {}
    lhs_paths: list[str] = []
    rhs_paths: list[str] = []
    for item in changes:
        status = item.get("status")
        status_counts[status or "unknown"] = status_counts.get(status or "unknown", 0) + 1
        old = item.get("previous_filename") if status == "renamed" else item["filename"]
        new = item["filename"]
        if status != "added":
            lhs_paths.append(old)
        if status != "removed":
            rhs_paths.append(new)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        left_paths = pool.submit(regular_blob_paths, repository, before, lhs_paths, token)
        right_paths = pool.submit(regular_blob_paths, repository, after, rhs_paths, token)
        lhs, skipped_left = left_paths.result()
        rhs, skipped_right = right_paths.result()
    # Both sides are independent: download them concurrently.
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        left_job = pool.submit(materialize_entries, repository, before, lhs, left, token)
        right_job = pool.submit(materialize_entries, repository, after, rhs, right, token)
        left_count, left_bytes = left_job.result()
        right_count, right_bytes = right_job.result()
    return {"changed_paths": len(changes), "changes_by_status": status_counts,
            "skipped_non_regular": skipped_left + skipped_right,
            "lhs_files": left_count, "rhs_files": right_count,
            "lhs_bytes": left_bytes, "rhs_bytes": right_bytes}


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--lhs")
    p.add_argument("--rhs")
    p.add_argument("--before")
    p.add_argument("--after")
    p.add_argument("--source-repository", required=True)
    p.add_argument("--output-root", required=True, type=Path)
    args = p.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", args.source_repository):
        p.error("--source-repository must be OWNER/REPO")
    if bool(args.lhs) == bool(args.before):
        p.error("Supply exactly one of --lhs or --before for the left side")
    if bool(args.rhs) == bool(args.after):
        p.error("Supply exactly one of --rhs or --after for the right side")
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    root = args.output_root.resolve()
    left, right = root / "lhs", root / "rhs"
    for dest in (left, right):
        if dest.exists():
            shutil.rmtree(dest)
        dest.mkdir(parents=True)
    provenance = {"source_repository": args.source_repository, "selectors": {
        "lhs": args.lhs, "rhs": args.rhs, "before": args.before, "after": args.after}}
    try:
        if args.before and args.after:
            before = resolve_commit(args.source_repository, args.before, token)
            after = resolve_commit(args.source_repository, args.after, token)
            stats = materialize_commit_pair(args.source_repository, before, after, left, right, token)
            provenance.update({"before_sha": before, "after_sha": after, "mode": "changed-files", "statistics": stats})
        else:
            stats = {}
            for side, selector, dest in (("lhs", args.lhs, left), ("rhs", args.rhs, right)):
                if selector:
                    repository, revision, ref, subtree = parse_directory_url(selector, token)
                    entries = walk_tree(repository, revision, subtree, token)
                    count, size = materialize_entries(repository, revision, entries, dest, token, source_prefix=subtree)
                    stats[side] = {"repository": repository, "revision": revision, "ref": ref,
                                   "directory": subtree, "files": count, "bytes": size}
                else:
                    revision = resolve_commit(args.source_repository, args.before if side == "lhs" else args.after, token)
                    all_entries = walk_tree(args.source_repository, revision, "", token)
                    count, size = materialize_entries(args.source_repository, revision, all_entries, dest, token)
                    stats[side] = {"repository": args.source_repository, "revision": revision,
                                   "directory": "/", "files": count, "bytes": size}
            provenance.update({"mode": "independent-snapshots", "statistics": stats})
        print(json.dumps(provenance, indent=2, sort_keys=True))
        return 0
    except (MaterializeError, KeyError, ValueError) as exc:
        print(f"materialize.py: error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
