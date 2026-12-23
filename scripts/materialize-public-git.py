#!/usr/bin/env python3
"""Materialize changed files for public repos using a local git clone (no API token)."""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))
from git_security import git_command, repo_cache_lock, sanitized_git_environment, public_cache_root, sanitize_public_repository  # noqa: E402

SHA_RE = re.compile(r"^[0-9a-fA-F]{40}$")
SHA_SHORT_RE = re.compile(r"^[0-9a-fA-F]{7,40}$")


class MaterializeError(RuntimeError):
    pass


def safe_relative(value: str) -> PurePosixPath:
    if not value or value.startswith("/") or "\\" in value or "\x00" in value:
        raise MaterializeError(f"Unsafe repository path: {value!r}")
    parts = value.split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise MaterializeError(f"Unsafe repository path: {value!r}")
    return PurePosixPath(*parts)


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


def _load_api_materializer():
    """Load the sibling GitHub-API materializer (scripts/materialize.py)."""
    path = Path(__file__).resolve().with_name("materialize.py")
    spec = importlib.util.spec_from_file_location("diffmagic_materialize_api", path)
    if spec is None or spec.loader is None:
        raise MaterializeError(f"Cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def api_token() -> str | None:
    return os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")


def select_materializer(mode: str, token: str | None) -> str:
    """auto: token -> API; no token -> diff (no clone, no API budget)."""
    if mode != "auto":
        return mode
    return "api" if token else "diff"


def resolve_api_commit(api, repository: str, revision: str, token: str | None) -> str:
    revision = revision.strip()
    if not SHA_SHORT_RE.fullmatch(revision):
        raise MaterializeError(f"Commit must be a 7-40 character hex SHA: {revision!r}")
    if len(revision) == 40:
        return revision.lower()
    owner, repo = repository.split("/", 1)
    commit = api.api_json(f"/repos/{owner}/{repo}/commits/{revision.lower()}", token)
    sha = str(commit.get("sha", "")).lower()
    if not SHA_RE.fullmatch(sha):
        raise MaterializeError(f"GitHub did not resolve {revision!r} to a commit")
    return sha


def _prepare_output(root: Path) -> tuple[Path, Path]:
    left, right = root / "lhs", root / "rhs"
    for dest in (left, right):
        if dest.exists():
            shutil.rmtree(dest)
        dest.mkdir(parents=True)
    return left, right


def materialize_with_api(repository: str, before: str, after: str, root: Path) -> tuple[str, str, dict]:
    """Changed files only: compare, walk those paths, download those blobs."""
    api = _load_api_materializer()
    token = api_token()
    before_sha = resolve_api_commit(api, repository, before, token)
    after_sha = resolve_api_commit(api, repository, after, token)
    left, right = _prepare_output(root)
    stats = api.materialize_commit_pair(repository, before_sha, after_sha, left, right, token)
    return before_sha, after_sha, stats


def materialize_with_diff(repository: str, before: str, after: str, root: Path) -> tuple[str, str, dict]:
    """Changed files only: one .diff request, then concurrent raw downloads."""
    api = _load_api_materializer()
    token = api_token()
    before_sha = resolve_api_commit(api, repository, before, token)
    after_sha = resolve_api_commit(api, repository, after, token)
    left, right = _prepare_output(root)
    stats = api.materialize_diff_pair(repository, before_sha, after_sha, left, right, token)
    return before_sha, after_sha, stats


def run_git(repo_dir: Path, *args: str) -> str:
    env = sanitized_git_environment()
    result = subprocess.run(
        git_command(["-C", str(repo_dir), *args], env=env),
        check=False,
        text=True,
        capture_output=True,
        env=env,
    )
    if result.returncode != 0:
        raise MaterializeError(result.stderr.strip() or result.stdout.strip() or "git failed")
    return result.stdout


def repo_disk_bytes(repo_dir: Path) -> int:
    total = 0
    git_dir = repo_dir / ".git"
    if not git_dir.exists():
        return 0
    for path in git_dir.rglob("*"):
        if path.is_file():
            try:
                total += path.stat().st_size
            except OSError:
                continue
    return total


def enforce_repo_size_limit(repo_dir: Path, max_bytes: int) -> None:
    if max_bytes <= 0:
        return
    used = repo_disk_bytes(repo_dir)
    if used > max_bytes:
        raise MaterializeError(
            f"Repository cache size {used} bytes exceeds DIFFMAGIC_MAX_REPO_BYTES={max_bytes}"
        )


def _has_commit(repo_dir: Path, rev: str) -> bool:
    env = sanitized_git_environment()
    result = subprocess.run(
        git_command(["-C", str(repo_dir), "cat-file", "-e", f"{rev}^{{commit}}"]),
        check=False,
        text=True,
        capture_output=True,
        env=env,
    )
    return result.returncode == 0


def ensure_commits(owner: str, repo: str, cache_root: Path, revisions: tuple[str, ...]) -> Path:
    """Minimal repo cache: only the requested commits, no branches or tags."""
    cache_root = public_cache_root(cache_root)
    with repo_cache_lock(cache_root, f"{owner}/{repo}"):
        return _ensure_commits_locked(owner, repo, cache_root, revisions)


def _ensure_commits_locked(owner: str, repo: str, cache_root: Path, revisions: tuple[str, ...]) -> Path:
    dest = cache_root / owner / repo
    url = f"https://github.com/{owner}/{repo}.git"
    dest.parent.mkdir(parents=True, exist_ok=True)
    max_bytes = int(os.environ.get("DIFFMAGIC_MAX_REPO_BYTES", "0") or "0")
    env = sanitized_git_environment()
    if not (dest / ".git").is_dir():
        if dest.exists():
            shutil.rmtree(dest)
        subprocess.run(git_command(["init", str(dest)], env=env), check=True,
                       text=True, capture_output=True, env=env)
        subprocess.run(git_command(["-C", str(dest), "remote", "add", "origin", url], env=env),
                       check=True, text=True, capture_output=True, env=env)
    if (os.environ.get("DIFFMAGIC_AUTH_MODE") or "").strip().lower() == "multi":
        sanitize_public_repository(dest, url, mode="multi")
    for rev in revisions:
        rev = (rev or "").strip()
        if not rev or _has_commit(dest, rev):
            continue
        fetch = ["-C", str(dest), "fetch", "--filter=blob:none", "--no-tags"]
        if SHA_RE.fullmatch(rev):
            fetch += ["--depth=1", "origin", rev]
        else:
            # A short SHA cannot be fetched directly; get the default branch
            # and resolve it locally.
            fetch += ["origin"]
        result = subprocess.run(git_command(fetch, env=env), check=False, text=True,
                                capture_output=True, env=env)
        if result.returncode != 0:
            detail = (result.stderr or result.stdout or "git fetch failed").strip()
            raise MaterializeError(detail)
    enforce_repo_size_limit(dest, max_bytes)
    return dest


def resolve_commit(repo_dir: Path, rev: str) -> str:
    if not SHA_SHORT_RE.fullmatch(rev):
        raise MaterializeError("before/after must be git commit SHAs (7–40 hex digits)")
    full = run_git(repo_dir, "rev-parse", "--verify", f"{rev}^{{commit}}").strip()
    if not SHA_RE.fullmatch(full):
        raise MaterializeError(f"Could not resolve commit: {rev}")
    return full.lower()


def file_mode(repo_dir: Path, commit: str, rel: str) -> str | None:
    try:
        mode = run_git(repo_dir, "ls-tree", commit, "--", rel).strip().split()
    except MaterializeError:
        return None
    if len(mode) < 2:
        return None
    return mode[0]


def export_blob(repo_dir: Path, commit: str, rel: str, dest: Path) -> int:
    dest.parent.mkdir(parents=True, exist_ok=True)
    env = sanitized_git_environment()
    blob = subprocess.run(
        git_command(["-C", str(repo_dir), "show", f"{commit}:{rel}"], env=env),
        check=False,
        stdout=subprocess.PIPE,
        env=env,
    )
    if blob.returncode != 0:
        raise MaterializeError(f"Missing blob {commit}:{rel}")
    dest.write_bytes(blob.stdout)
    return len(blob.stdout)


def parse_name_status(repo_dir: Path, before: str, after: str) -> list[tuple[str, str, str]]:
    out = run_git(repo_dir, "diff", "--name-status", "-M", before, after)
    changes: list[tuple[str, str, str]] = []
    for line in out.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        status = parts[0]
        if status.startswith("R") and len(parts) == 3:
            changes.append(("R", parts[1], parts[2]))
        elif len(parts) == 2:
            changes.append((status, parts[1], parts[1]))
        else:
            raise MaterializeError(f"Unexpected diff line: {line!r}")
    return changes


def materialize_commit_pair(
    repository: str,
    repo_dir: Path,
    before: str,
    after: str,
    left: Path,
    right: Path,
) -> dict:
    changes = parse_name_status(repo_dir, before, after)
    status_counts: dict[str, int] = {}
    lhs_jobs: list[tuple[str, str]] = []
    rhs_jobs: list[tuple[str, str]] = []
    skipped = 0
    for status, old, new in changes:
        base = status[0]
        status_counts[base] = status_counts.get(base, 0) + 1
        if base != "A":
            mode = file_mode(repo_dir, before, old)
            if mode in ("100644", "100755"):
                lhs_jobs.append((before, old))
            else:
                skipped += 1
        if base != "D":
            mode = file_mode(repo_dir, after, new)
            if mode in ("100644", "100755"):
                rhs_jobs.append((after, new))
            else:
                skipped += 1
    left_count = left_bytes = right_count = right_bytes = 0
    for commit, rel in lhs_jobs:
        rel_posix = safe_relative(rel).as_posix()
        left_count += 1
        left_bytes += export_blob(repo_dir, commit, rel_posix, left / rel_posix)
    for commit, rel in rhs_jobs:
        rel_posix = safe_relative(rel).as_posix()
        right_count += 1
        right_bytes += export_blob(repo_dir, commit, rel_posix, right / rel_posix)
    return {
        "changed_paths": len(changes),
        "changes_by_status": status_counts,
        "skipped_non_regular": skipped,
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
    parser.add_argument("--cache-root", default=Path("/cache/repos"), type=Path)
    parser.add_argument("--materializer", choices=("auto", "api", "diff", "git"), default="auto",
                        help="api: GitHub API changed-files (tree walk); diff: commit .diff + concurrent "
                             "raw downloads; git: local clone; auto: api with GITHUB_TOKEN/GH_TOKEN, "
                             "else diff (falls back to git on failure)")
    args = parser.parse_args()
    owner, repo = parse_repository(args.source_repository)
    repository = f"{owner}/{repo}"
    root = args.output_root.resolve()
    selected = select_materializer(args.materializer, api_token())
    if selected in ("api", "diff"):
        try:
            if selected == "api":
                before, after, stats = materialize_with_api(repository, args.before, args.after, root)
                name = "github-api"
            else:
                before, after, stats = materialize_with_diff(repository, args.before, args.after, root)
                name = "github-diff"
        except Exception as exc:  # noqa: BLE001 - auto mode falls back to the git path
            if args.materializer != "auto":
                raise
            print(f"materialize-public-git.py: {selected} materializer failed ({exc}); falling back to git",
                  file=sys.stderr)
        else:
            provenance = {
                "source_repository": args.source_repository,
                "selectors": {"before": args.before, "after": args.after},
                "before_sha": before,
                "after_sha": after,
                "mode": "changed-files",
                "statistics": stats,
                "materializer": name,
            }
            print(json.dumps(provenance, indent=2, sort_keys=True))
            return 0
    repo_dir = ensure_commits(owner, repo, args.cache_root, (args.before, args.after))
    before = resolve_commit(repo_dir, args.before)
    after = resolve_commit(repo_dir, args.after)
    left, right = root / "lhs", root / "rhs"
    for dest in (left, right):
        if dest.exists():
            shutil.rmtree(dest)
        dest.mkdir(parents=True)
    stats = materialize_commit_pair(args.source_repository, repo_dir, before, after, left, right)
    enforce_repo_size_limit(repo_dir, int(os.environ.get("DIFFMAGIC_MAX_REPO_BYTES", "0") or "0"))
    provenance = {
        "source_repository": args.source_repository,
        "selectors": {"before": args.before, "after": args.after},
        "before_sha": before,
        "after_sha": after,
        "mode": "changed-files",
        "statistics": stats,
        "materializer": "materialize-public-git.py",
    }
    print(json.dumps(provenance, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (MaterializeError, subprocess.CalledProcessError, OSError) as exc:
        print(f"materialize-public-git.py: error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc