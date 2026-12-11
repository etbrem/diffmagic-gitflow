#!/usr/bin/env python3
"""Unit tests for docker/repo_git commit inference."""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from repo_git import coalesce_run_shas, needs_async_resolution, parse_github_refs  # noqa: E402
from run_queue import normalize_run_request  # noqa: E402


def _init_repo(temp: Path) -> Path:
    repo = temp / "demo"
    subprocess.run(["git", "init", "-b", "main", str(repo)], check=True, capture_output=True)
    subprocess.run(["git", "-C", str(repo), "config", "user.email", "t@example.com"], check=True)
    subprocess.run(["git", "-C", str(repo), "config", "user.name", "t"], check=True)
    (repo / "a.txt").write_text("1\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(repo), "add", "a.txt"], check=True, capture_output=True)
    subprocess.run(["git", "-C", str(repo), "commit", "-m", "c1"], check=True, capture_output=True)
    (repo / "a.txt").write_text("2\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(repo), "add", "a.txt"], check=True, capture_output=True)
    subprocess.run(["git", "-C", str(repo), "commit", "-m", "c2"], check=True, capture_output=True)
    subprocess.run(["git", "-C", str(repo), "remote", "add", "origin", str(repo)], check=True)
    return repo


def test_parse_github_urls() -> None:
    c = parse_github_refs("https://github.com/apache/kafka/commit/7ac0725f2d8bda9bba7a6f2656c902860f568bf5")
    assert c and c["repo"] == "apache/kafka"
    cmp_url = parse_github_refs(
        "https://github.com/apache/kafka/compare/"
        "911dc8d2663813a59d2b47364d1807c709bedf4b...7ac0725f2d8bda9bba7a6f2656c902860f568bf5"
    )
    assert cmp_url and cmp_url["before"].startswith("911dc8d2")
    assert cmp_url["after"].startswith("7ac0725f")


def test_coalesce_after_only() -> None:
    with tempfile.TemporaryDirectory() as temp:
        repo = _init_repo(Path(temp))
        cache = Path(temp) / "cache"
        slug = "acme/demo"
        dest = cache / "acme" / "demo"
        dest.parent.mkdir(parents=True)
        subprocess.run(["git", "clone", str(repo), str(dest)], check=True, capture_output=True)
        tip = subprocess.check_output(["git", "-C", str(dest), "rev-parse", "HEAD"], text=True).strip()
        before, after, meta = coalesce_run_shas(cache, slug, after=tip)
        assert after == tip
        assert before != after
        assert "before" in meta.get("inferred", [])


def test_normalize_run_request_compare_url() -> None:
    repo, before, after, commit, _ = normalize_run_request(
        "https://github.com/o/r/compare/" + "a" * 7 + "..." + "b" * 7,
        "",
        "",
    )
    assert repo == "o/r"
    assert before.startswith("a")
    assert after.startswith("b")


def test_needs_async_resolution() -> None:
    assert needs_async_resolution("", "a" * 40, "")
    assert not needs_async_resolution("a" * 40, "b" * 40, "")


def main() -> None:
    test_parse_github_urls()
    test_needs_async_resolution()
    test_coalesce_after_only()
    test_normalize_run_request_compare_url()
    print("repo git resolution tests passed")


if __name__ == "__main__":
    main()