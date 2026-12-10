#!/usr/bin/env python3
"""Tests for Diffmagic Docker API hardening (auth, rate limit, dedupe, security)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import time
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from rate_limit import TokenBucketLimiter  # noqa: E402
from repo_git import dedupe_key, safe_repo_relative_path  # noqa: E402
from retention import apply_retention  # noqa: E402
from run_queue import RunJob, RunQueue, normalize_public_repo  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def test_server_config_api_key() -> None:
    with mock.patch.dict(os.environ, {"DIFFMAGIC_API_KEY": "secret", "DIFFMAGIC_GET_REQUIRES_API_KEY": "1"}, clear=False):
        cfg = ServerConfig.from_environ()
        assert cfg.api_key == "secret"
        assert cfg.auth_required_for_post()
        assert cfg.auth_required_for_get()


def test_token_bucket() -> None:
    limiter = TokenBucketLimiter(rate_per_min=60.0, burst=2.0)
    assert limiter.allow("1.2.3.4")
    assert limiter.allow("1.2.3.4")
    assert not limiter.allow("1.2.3.4")


def test_safe_paths() -> None:
    assert safe_repo_relative_path("src/Main.java") == "src/Main.java"
    for bad in ("../etc/passwd", "/abs", "a/../b", ""):
        try:
            safe_repo_relative_path(bad)
            raise AssertionError(f"expected error for {bad!r}")
        except ValueError:
            pass


def test_dedupe_key_normalization() -> None:
    repo = normalize_public_repo("https://github.com/apache/kafka.git/")
    k1 = dedupe_key(repo, "a" * 40, "b" * 40)
    k2 = dedupe_key(repo, "a" * 40, "b" * 40)
    assert k1 == k2


def test_queue_overflow() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = ServerConfig(
            api_key=None,
            get_requires_api_key=False,
            allow_post_runs=True,
            run_timeout_sec=120,
            max_queue_length=1,
            rate_limit_per_min=0,
            rate_limit_burst=1,
            max_runs=0,
            max_data_bytes=0,
            max_run_age_sec=0,
            max_repo_bytes=0,
            repo_cache=str(data / "cache"),
            structured_logs=False,
        )
        queue = RunQueue(data, config=cfg, diffmagic_bin="/bin/sleep")
        import run_queue as rq

        def slow_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
            time.sleep(0.5)
            class P:
                returncode = 0

            return P()

        original = rq.subprocess.run
        rq.subprocess.run = slow_run
        try:
            queue.enqueue("apache/kafka", "a" * 40, "b" * 40)
            time.sleep(0.05)
            try:
                queue.enqueue("apache/kafka", "c" * 40, "d" * 40)
                raise AssertionError("expected queue overflow")
            except OverflowError:
                pass
            time.sleep(0.7)
        finally:
            rq.subprocess.run = original


def test_dedupe_returns_done_job() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = ServerConfig(
            api_key=None,
            get_requires_api_key=False,
            allow_post_runs=True,
            run_timeout_sec=120,
            max_queue_length=4,
            rate_limit_per_min=0,
            rate_limit_burst=1,
            max_runs=0,
            max_data_bytes=0,
            max_run_age_sec=0,
            max_repo_bytes=0,
            repo_cache=str(data / "cache"),
            structured_logs=False,
        )
        queue = RunQueue(data, config=cfg, diffmagic_bin="/bin/true")
        job = RunJob(
            id="deadbeef0001",
            repo="apache/kafka",
            before="911dc8d2663813a59d2b47364d1807c709bedf4b",
            after="7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
            status="done",
            created_at=time.time(),
            dedupe_key=dedupe_key(
                "apache/kafka",
                "911dc8d2663813a59d2b47364d1807c709bedf4b",
                "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
            ),
        )
        out = data / job.id / "diffmagic-abc"
        out.mkdir(parents=True)
        (out / "manifest.json").write_text('{"artifact_name":"diffmagic-abc"}', encoding="utf-8")
        queue._jobs[job.id] = job
        queue._persist(job)
        queue._dedupe_index[job.dedupe_key] = job.id
        queue._save_dedupe_index()
        again = queue.enqueue(
            "https://github.com/apache/kafka",
            "911dc8d2663813a59d2b47364d1807c709bedf4b",
            "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
        )
        assert again.id == job.id
        assert again.cached_hit


def test_retention_max_runs() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        for name in ("run-a", "run-b", "run-c"):
            (data / name).mkdir()
            time.sleep(0.01)
        deleted = apply_retention(data, max_runs=2, max_data_bytes=0, max_run_age_sec=0)
        assert "run-a" in deleted
        assert (data / "run-b").is_dir() and (data / "run-c").is_dir()


def test_interrupted_marked_failed() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        jobs = data / ".jobs"
        jobs.mkdir(parents=True)
        running = {
            "id": "abc123",
            "repo": "apache/kafka",
            "before": "a" * 40,
            "after": "b" * 40,
            "status": "running",
            "created_at": time.time(),
        }
        (jobs / "abc123.json").write_text(json.dumps(running), encoding="utf-8")
        cfg = ServerConfig(
            api_key=None,
            get_requires_api_key=False,
            allow_post_runs=True,
            run_timeout_sec=60,
            max_queue_length=4,
            rate_limit_per_min=0,
            rate_limit_burst=1,
            max_runs=0,
            max_data_bytes=0,
            max_run_age_sec=0,
            max_repo_bytes=0,
            repo_cache=str(data / "cache"),
            structured_logs=False,
        )
        queue = RunQueue(data, config=cfg, diffmagic_bin="/bin/true")
        assert queue.get("abc123") is not None
        assert queue.get("abc123").status == "failed"


def main() -> None:
    test_server_config_api_key()
    test_token_bucket()
    test_safe_paths()
    test_dedupe_key_normalization()
    test_queue_overflow()
    test_dedupe_returns_done_job()
    test_retention_max_runs()
    test_interrupted_marked_failed()
    print("api hardening tests passed")


if __name__ == "__main__":
    main()