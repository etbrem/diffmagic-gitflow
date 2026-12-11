#!/usr/bin/env python3
"""POST enqueue must not block on git; resolution runs in the worker."""
from __future__ import annotations

import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

import run_queue as rq_module  # noqa: E402
from run_queue import RunQueue  # noqa: E402


def test_enqueue_defers_git() -> None:
    started = {"worker": False}

    def fake_coalesce(cache_root, slug, *, before="", after="", commit=""):  # noqa: ANN001
        started["worker"] = True
        time.sleep(0.05)
        a = "7ac0725f2d8bda9bba7a6f2656c902860f568bf5"
        b = "911dc8d2663813a59d2b47364d1807c709bedf4b"
        return b, a, {"inferred": ["before"], "notes": ["test stub"]}

    original = rq_module.coalesce_run_shas
    rq_module.coalesce_run_shas = fake_coalesce
    try:
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp)
            queue = RunQueue(data, allow_post=True, diffmagic_bin="/bin/false", timeout_sec=5)

            class FakeProc:
                returncode = 0

            def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
                if stdout:
                    stdout.write(b"ok\n")
                return FakeProc()

            original_run = rq_module.subprocess.run
            rq_module.subprocess.run = fake_run
            try:
                before = time.time()
                job = queue.enqueue(
                    "https://github.com/apache/kafka",
                    "",
                    "7ac0725f2d8bda9bba7a6f2656c902860f568bf5",
                )
                elapsed = time.time() - before
                assert elapsed < 0.4, f"enqueue blocked for {elapsed:.2f}s"
                assert job.status == "queued"
                deadline = time.time() + 8
                while time.time() < deadline:
                    public = queue.get_public(job.id)
                    assert public is not None
                    if public["status"] in ("done", "failed"):
                        break
                    time.sleep(0.1)
                else:
                    raise AssertionError(f"job did not finish: {public}")
                assert started["worker"], "coalesce_run_shas should run in worker"
                assert len(public.get("before", "")) == 40
                assert len(public.get("after", "")) == 40
            finally:
                rq_module.subprocess.run = original_run
    finally:
        rq_module.coalesce_run_shas = original


def main() -> None:
    test_enqueue_defers_git()
    print("run queue defer tests passed")


if __name__ == "__main__":
    main()