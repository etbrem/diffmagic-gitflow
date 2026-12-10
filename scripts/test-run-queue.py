#!/usr/bin/env python3
"""Unit tests for docker/run_queue.py (validation + single-job rules)."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from run_queue import RunQueue, normalize_public_repo, validate_sha  # noqa: E402


def test_normalize_repo() -> None:
    assert normalize_public_repo("apache/kafka") == "apache/kafka"
    assert normalize_public_repo("https://github.com/apache/kafka") == "apache/kafka"
    assert normalize_public_repo("https://github.com/apache/kafka.git/") == "apache/kafka"
    try:
        normalize_public_repo("https://gitlab.com/foo/bar")
        raise AssertionError("expected ValueError")
    except ValueError:
        pass


def test_validate_sha() -> None:
    assert validate_sha("before", "911dc8d2663813a59d2b47364d1807c709bedf4b") == (
        "911dc8d2663813a59d2b47364d1807c709bedf4b"
    )
    try:
        validate_sha("before", "not-a-sha")
        raise AssertionError("expected ValueError")
    except ValueError:
        pass


def test_single_job_queue() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        queue = RunQueue(data, allow_post=True, diffmagic_bin="/bin/false")

        class FakeProc:
            returncode = 0

        def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False):  # noqa: ANN001
            if stdout:
                stdout.write(b"ok\n")
            return FakeProc()

        import run_queue as rq_module

        original = rq_module.subprocess.run
        rq_module.subprocess.run = fake_run
        try:
            job = queue.enqueue(
                "https://github.com/apache/kafka",
                "911dc8d2663813a59d2b47364d1807c709bedf4b",
                "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
            )
            assert job.status in ("queued", "running", "done")
            try:
                queue.enqueue("apache/kafka", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb")
                raise AssertionError("expected busy queue error")
            except RuntimeError:
                pass
            import time

            deadline = time.time() + 5
            while time.time() < deadline:
                public = queue.get_public(job.id)
                assert public is not None
                if public["status"] == "done":
                    manifest_path = data / job.id
                    break
                time.sleep(0.1)
            else:
                raise AssertionError(f"job did not finish: {public}")
            meta = json.loads((data / ".jobs" / f"{job.id}.json").read_text(encoding="utf-8"))
            assert meta["status"] == "done"
        finally:
            rq_module.subprocess.run = original


def main() -> None:
    test_normalize_repo()
    test_validate_sha()
    test_single_job_queue()
    print("run queue tests passed")


if __name__ == "__main__":
    main()