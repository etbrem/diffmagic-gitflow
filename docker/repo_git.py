#!/usr/bin/env python3
"""Git helpers for API dedupe, SHA normalization, and safe source file paths."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path, PurePosixPath
from git_security import git_command, repo_cache_lock, sanitized_git_environment, sanitize_public_repository
from typing import Any

SHA_RE = re.compile(r"^[0-9a-fA-F]{40}$")
SHORT_SHA_RE = re.compile(r"^[0-9a-fA-F]{7,40}$")

GITHUB_COMMIT_URL = re.compile(
    r"^https://github\.com/(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+)/commit/(?P<sha>[0-9a-fA-F]{7,40})/?$",
    re.IGNORECASE,
)
GITHUB_COMPARE_URL = re.compile(
    r"^https://github\.com/(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+)/compare/(?P<before>[0-9a-fA-F]{7,40})\.{2,3}(?P<after>[0-9a-fA-F]{7,40})/?$",
    re.IGNORECASE,
)


def validate_sha_label(label: str, value: str) -> str:
    sha = (value or "").strip()
    if not SHORT_SHA_RE.fullmatch(sha):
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


def _git_mode_for_path(path: Path) -> str | None:
    return "multi" if "multi-public" in path.parts else None


def _run_git(repo_dir: Path, *args: str) -> str:
    mode = _git_mode_for_path(repo_dir)
    env = sanitized_git_environment(mode=mode)
    if mode:
        env["DIFFMAGIC_AUTH_MODE"] = mode
    result = subprocess.run(
        git_command(["-C", str(repo_dir), *args], env=env),
        check=False,
        text=True,
        capture_output=True,
        env=env,
    )
    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "git failed").strip()
        raise ValueError(detail)
    return result.stdout


def _repo_disk_bytes(repo_dir: Path) -> int:
    total = 0
    git_dir = repo_dir / ".git"
    if not git_dir.is_dir():
        return 0
    for path in git_dir.rglob("*"):
        if path.is_file():
            try:
                total += path.stat().st_size
            except OSError:
                continue
    return total


def _git_remote_url(slug: str) -> str:
    return f"https://github.com/{slug}.git"


def is_repo_cache_healthy(repo_dir: Path) -> bool:
    if not (repo_dir / ".git").is_dir():
        return False
    try:
        _run_git(repo_dir, "rev-parse", "--git-dir")
        return True
    except ValueError:
        return False


def remove_corrupt_repo_cache(repo_dir: Path) -> None:
    """Drop a partial or broken clone so the next fetch can start clean."""
    if not repo_dir.exists():
        return
    if not is_repo_cache_healthy(repo_dir):
        shutil.rmtree(repo_dir, ignore_errors=True)


def ensure_repo_clone(cache_root: Path, slug: str) -> Path:
    """Blobless clone in cache (public GitHub). Reused by inference and materialization."""
    with repo_cache_lock(cache_root, slug):
        return _ensure_repo_clone_locked(cache_root, slug)


def _ensure_repo_clone_locked(cache_root: Path, slug: str) -> Path:
    dest = repo_dir_for_slug(cache_root, slug)
    remove_corrupt_repo_cache(dest)
    url = _git_remote_url(slug)
    dest.parent.mkdir(parents=True, exist_ok=True)
    max_bytes = int(os.environ.get("DIFFMAGIC_MAX_REPO_BYTES", "0") or "0")
    if not (dest / ".git").is_dir():
        try:
            mode = _git_mode_for_path(cache_root)
            env = sanitized_git_environment(mode=mode)
            if mode:
                env["DIFFMAGIC_AUTH_MODE"] = mode
            with tempfile.TemporaryDirectory(prefix="diffmagic-empty-git-template-") as template_dir:
                subprocess.run(
                    git_command([
                        "clone", "--filter=blob:none", f"--template={template_dir}",
                        url, str(dest),
                    ], env=env),
                    check=True,
                    capture_output=True,
                    text=True,
                    env=env,
                )
        except subprocess.CalledProcessError as exc:
            remove_corrupt_repo_cache(dest)
            detail = (exc.stderr or exc.stdout or str(exc)).strip()
            raise ValueError(f"Failed to clone {slug}: {detail}") from exc
        if max_bytes > 0 and _repo_disk_bytes(dest) > max_bytes:
            raise ValueError(
                f"Repository cache exceeds DIFFMAGIC_MAX_REPO_BYTES={max_bytes} after clone"
            )
    try:
        mode = _git_mode_for_path(cache_root)
        if mode:
            sanitize_public_repository(dest, url, mode=mode)
        _run_git(dest, "fetch", "--tags", "origin")
    except ValueError as exc:
        remove_corrupt_repo_cache(dest)
        raise ValueError(f"Failed to fetch {slug}: {exc}") from exc
    if max_bytes > 0 and _repo_disk_bytes(dest) > max_bytes:
        raise ValueError(f"Repository cache exceeds DIFFMAGIC_MAX_REPO_BYTES={max_bytes} after fetch")
    return dest


def _init_bare_remote_repo(dest: Path, slug: str) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        remove_corrupt_repo_cache(dest)
    dest.mkdir(parents=True, exist_ok=True)
    mode = _git_mode_for_path(dest)
    if mode:
        with tempfile.TemporaryDirectory(prefix="diffmagic-empty-git-template-") as template_dir:
            _run_git(dest, "init", f"--template={template_dir}")
    else:
        _run_git(dest, "init")
    try:
        _run_git(dest, "remote", "add", "origin", _git_remote_url(slug))
    except ValueError:
        _run_git(dest, "remote", "set-url", "origin", _git_remote_url(slug))


def shallow_fetch_commit(repo_dir: Path, rev: str, *, depth: int = 2, slug: str | None = None) -> str:
    """Fetch a single commit (and parents when depth>1). Returns full SHA."""
    rev = validate_sha_label("commit", rev)
    mode = _git_mode_for_path(repo_dir)
    if slug and mode:
        sanitize_public_repository(repo_dir, _git_remote_url(slug), mode=mode)
    try:
        env = sanitized_git_environment(mode=mode)
        if mode:
            env["DIFFMAGIC_AUTH_MODE"] = mode
        subprocess.run(
            git_command([
                "-C",
                str(repo_dir),
                "fetch",
                "--depth",
                str(depth),
                "--filter=blob:none",
                "origin",
                rev,
            ], env=env),
            check=True,
            capture_output=True,
            text=True,
            env=env,
        )
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or exc.stdout or str(exc)).strip()
        raise ValueError(f"Shallow fetch failed for {rev}: {detail}") from exc
    full = _run_git(repo_dir, "rev-parse", "--verify", "FETCH_HEAD").strip().lower()
    if not SHA_RE.fullmatch(full):
        raise ValueError(f"Could not resolve commit after shallow fetch: {rev}")
    return full


def ensure_shallow_for_after_inference(cache_root: Path, slug: str, after_ref: str) -> Path:
    """Minimal cache entry: fetch only `after` and its parent (depth 2)."""
    with repo_cache_lock(cache_root, slug):
        return _ensure_shallow_for_after_inference_locked(cache_root, slug, after_ref)


def _ensure_shallow_for_after_inference_locked(cache_root: Path, slug: str, after_ref: str) -> Path:
    dest = repo_dir_for_slug(cache_root, slug)
    if is_repo_cache_healthy(dest):
        try:
            shallow_fetch_commit(dest, after_ref, depth=2, slug=slug)
            return dest
        except ValueError:
            remove_corrupt_repo_cache(dest)
    _init_bare_remote_repo(dest, slug)
    shallow_fetch_commit(dest, after_ref, depth=2)
    return dest


def resolve_full_sha(repo_dir: Path, rev: str) -> str:
    rev = validate_sha_label("commit", rev)
    if SHA_RE.fullmatch(rev):
        try:
            _run_git(repo_dir, "cat-file", "-e", f"{rev}^{{commit}}")
            return rev
        except ValueError:
            pass
    if not (repo_dir / ".git").is_dir():
        raise ValueError("Repository not available in cache to resolve short SHA")
    full = _run_git(repo_dir, "rev-parse", "--verify", f"{rev}^{{commit}}").strip().lower()
    if not SHA_RE.fullmatch(full):
        raise ValueError(f"Could not resolve commit: {rev}")
    return full


def resolve_remote_default_branch(repo_dir: Path) -> str:
    try:
        ref = _run_git(repo_dir, "symbolic-ref", "refs/remotes/origin/HEAD").strip()
        if ref.startswith("refs/remotes/origin/"):
            return ref.removeprefix("refs/remotes/origin/")
    except ValueError:
        pass
    for candidate in ("main", "master"):
        try:
            _run_git(repo_dir, "rev-parse", "--verify", f"origin/{candidate}^{{commit}}")
            return candidate
        except ValueError:
            continue
    raise ValueError("Could not determine default branch for repository")


def first_parent_sha(repo_dir: Path, commit: str) -> str:
    full = resolve_full_sha(repo_dir, commit)
    try:
        parent = _run_git(repo_dir, "rev-parse", "--verify", f"{full}^").strip().lower()
    except ValueError as exc:
        raise ValueError(
            f"Commit {full[:12]} has no parent (root commit); provide an explicit before SHA"
        ) from exc
    if not SHA_RE.fullmatch(parent):
        raise ValueError(f"Could not resolve parent of {full[:12]}")
    return parent


def next_child_on_default_branch(repo_dir: Path, commit: str) -> tuple[str, str]:
    """Return (child_sha, default_branch) for the first commit after `commit` on the default branch."""
    full = resolve_full_sha(repo_dir, commit)
    branch = resolve_remote_default_branch(repo_dir)
    tip = resolve_full_sha(repo_dir, f"origin/{branch}")
    if full == tip:
        raise ValueError(
            f"Commit {full[:12]} is already the tip of {branch}; no child commit exists on that branch"
        )
    lines = _run_git(
        repo_dir,
        "rev-list",
        "--reverse",
        "--ancestry-path",
        f"{full}..{tip}",
    ).splitlines()
    if not lines:
        raise ValueError(
            f"Commit {full[:12]} is not an ancestor of origin/{branch}; "
            "cannot infer a child commit on the default branch"
        )
    child = lines[0].strip().lower()
    if not SHA_RE.fullmatch(child):
        raise ValueError(f"Could not resolve child commit after {full[:12]}")
    return child, branch


def parse_github_refs(value: str) -> dict[str, str] | None:
    """Parse GitHub commit or compare URLs into repo slug and SHAs."""
    raw = (value or "").strip()
    if not raw:
        return None
    match = GITHUB_COMMIT_URL.match(raw)
    if match:
        slug = f"{match.group('owner')}/{match.group('repo')}"
        return {"repo": slug, "commit": match.group("sha").lower()}
    match = GITHUB_COMPARE_URL.match(raw)
    if match:
        slug = f"{match.group('owner')}/{match.group('repo')}"
        return {
            "repo": slug,
            "before": match.group("before").lower(),
            "after": match.group("after").lower(),
        }
    return None


def needs_async_resolution(before: str, after: str, commit: str) -> bool:
    before_raw = (before or "").strip()
    after_raw = (after or "").strip()
    commit_raw = (commit or "").strip()
    if commit_raw and not after_raw:
        after_raw = commit_raw
    if not before_raw and not after_raw:
        return True
    if not before_raw or not after_raw:
        return True
    if len(before_raw) < 40 or len(after_raw) < 40:
        return True
    return False


def coalesce_run_shas(
    cache_root: Path,
    slug: str,
    *,
    before: str = "",
    after: str = "",
    commit: str = "",
) -> tuple[str, str, dict[str, Any]]:
    """
    Resolve a before/after pair, inferring missing ends from git history when needed.
    Returns full 40-char SHAs and a public metadata dict for API responses.
    """
    before_raw = (before or "").strip()
    after_raw = (after or "").strip()
    commit_raw = (commit or "").strip()
    if commit_raw and not after_raw:
        after_raw = commit_raw
    if not before_raw and not after_raw:
        raise ValueError("Provide before and after SHAs, a single commit/after SHA, or a GitHub compare URL")

    meta: dict[str, Any] = {"inferred": [], "notes": []}
    both_given = bool(before_raw and after_raw)

    if both_given and len(before_raw) >= 40 and len(after_raw) >= 40:
        b = validate_sha_label("before", before_raw)
        a = validate_sha_label("after", after_raw)
        if SHA_RE.fullmatch(b) and SHA_RE.fullmatch(a):
            return b, a, meta

    repo_dir: Path | None = None

    if after_raw and not before_raw:
        repo_dir = ensure_shallow_for_after_inference(cache_root, slug, after_raw)
        a = resolve_full_sha(repo_dir, after_raw)
        b = first_parent_sha(repo_dir, a)
        meta["inferred"].append("before")
        meta["notes"].append(
            f"Only after commit provided; using first parent {b[:12]} as before."
        )
        meta["fetch_strategy"] = "shallow-depth-2"
        return b, a, meta

    if before_raw and not after_raw:
        repo_dir = ensure_repo_clone(cache_root, slug)
        b = resolve_full_sha(repo_dir, before_raw)
        a, branch = next_child_on_default_branch(repo_dir, b)
        meta["inferred"].append("after")
        meta["default_branch"] = branch
        meta["notes"].append(
            f"Only before commit provided; using next commit {a[:12]} on origin/{branch} as after."
        )
        meta["fetch_strategy"] = "blobless-default-branch"
        return b, a, meta

    if both_given:
        repo_dir = ensure_repo_clone(cache_root, slug)
        b = resolve_full_sha(repo_dir, before_raw)
        a = resolve_full_sha(repo_dir, after_raw)
        return b, a, meta

    raise ValueError("Unable to resolve commit range")


def dedupe_key(slug: str, before: str, after: str) -> str:
    return f"{slug}:{before}:{after}"