#!/usr/bin/env python3
"""Unit tests for docker/run_queue.py (validation + single-job rules)."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from run_queue import RunJob, RunQueue, normalize_public_repo, validate_sha
from repo_git import dedupe_key
from server_config import ServerConfig  # noqa: E402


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


def test_single_worker_queue() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        queue = RunQueue(data, allow_post=True, diffmagic_bin="/bin/false", timeout_sec=30)

        class FakeProc:
            returncode = 0

        def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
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



def test_multi_dedupe_is_principal_scoped() -> None:
    cfg = ServerConfig(
        api_key=None, get_requires_api_key=False, allow_post_runs=True,
        run_timeout_sec=60, max_queue_length=4, rate_limit_per_min=0,
        rate_limit_burst=1, max_runs=0, max_data_bytes=0,
        max_run_age_sec=0, max_repo_bytes=0, repo_cache="/tmp/cache",
        structured_logs=False, auth_mode="multi", session_secret="test-secret",
    )
    before = "a" * 40
    after = "b" * 40
    base_key = dedupe_key("octo/demo", before, after)
    owner_a = "11111111-1111-4111-8111-111111111111"
    owner_b = "22222222-2222-4222-8222-222222222222"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        with mock.patch.object(RunQueue, "_ensure_worker", lambda self: None):
            queue = RunQueue(data, config=cfg, allow_post=True)
        existing = RunJob(
            id="dedupeowner01", repo="octo/demo", before=before, after=after,
            status="done", created_at=1.0,
            dedupe_key=queue._scope_dedupe_key(base_key, owner_a),
            principal_id=owner_a, principal_kind="anonymous",
        )
        artifact = data / existing.id / "artifact"
        artifact.mkdir(parents=True)
        (artifact / "manifest.json").write_text('{"artifact_name":"artifact"}', encoding="utf-8")
        queue._jobs[existing.id] = existing
        queue._persist(existing)
        queue._dedupe_index[existing.dedupe_key] = existing.id
        same_owner = queue.enqueue(
            "octo/demo", before, after, principal_id=owner_a, principal_kind="anonymous"
        )
        other_owner = queue.enqueue(
            "octo/demo", before, after, principal_id=owner_b, principal_kind="anonymous"
        )
        assert same_owner.id == existing.id and same_owner.cached_hit
        assert other_owner.id != existing.id
        assert other_owner.principal_id == owner_b


def test_upload_job_runs_run_upload() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        upload_id = "a" * 24
        lhs = data / ".uploads" / upload_id / "extracted" / "lhs"
        rhs = data / ".uploads" / upload_id / "extracted" / "rhs"
        lhs.mkdir(parents=True)
        rhs.mkdir(parents=True)
        (lhs / "A.java").write_text("left\n", encoding="utf-8")
        (rhs / "A.java").write_text("right\n", encoding="utf-8")
        queue = RunQueue(data, allow_post=True, diffmagic_bin="/usr/local/bin/diffmagic", timeout_sec=30)
        commands: list[list[str]] = []

        class FakeProc:
            returncode = 0

        def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
            commands.append(list(cmd))
            if stdout:
                stdout.write(b"ok\n")
            return FakeProc()

        import run_queue as rq_module

        original = rq_module.subprocess.run
        rq_module.subprocess.run = fake_run
        try:
            job = queue.enqueue_upload(upload_id, "upload-abc", str(lhs), str(rhs))
            assert job.source_kind == "upload" and job.upload_id == upload_id
            import time

            deadline = time.time() + 5
            while time.time() < deadline:
                public = queue.get_public(job.id)
                if public and public["status"] == "done":
                    break
                time.sleep(0.05)
            else:
                raise AssertionError(f"upload job did not finish: {public}")
            assert commands, "worker never ran"
            cmd = commands[0]
            assert cmd[1] == "run-upload"
            promoted_lhs = data / job.id / "inputs" / "lhs"
            promoted_rhs = data / job.id / "inputs" / "rhs"
            assert promoted_lhs.is_dir() and promoted_rhs.is_dir()
            assert cmd[cmd.index("--lhs") + 1] == str(promoted_lhs)
            assert cmd[cmd.index("--rhs") + 1] == str(promoted_rhs)
            assert cmd[cmd.index("--source-id") + 1] == "upload-abc"
            assert public["source_kind"] == "upload" and public["source_id"] == "upload-abc"
            assert "source_repository" not in public and "before" not in public
            meta = json.loads((data / ".jobs" / f"{job.id}.json").read_text(encoding="utf-8"))
            assert meta["source_kind"] == "upload" and meta["upload_id"] == upload_id
            again = queue.enqueue_upload(upload_id, "upload-abc", str(lhs), str(rhs))
            assert again.id == job.id, "finalize retry must be idempotent per upload"
            try:
                queue.enqueue_upload(upload_id, "upload-abc", str(rhs), str(lhs))
                raise AssertionError("expected ValueError for swapped sides")
            except ValueError:
                pass
        finally:
            rq_module.subprocess.run = original
            queue.shutdown_and_join(timeout=5)


def main() -> None:
    test_normalize_repo()
    test_validate_sha()
    test_single_worker_queue()
    test_multi_dedupe_is_principal_scoped()
    test_upload_job_runs_run_upload()
    print("run queue tests passed")


if __name__ == "__main__":
    main()