#!/usr/bin/env python3
"""Unit tests for docker/upload_sessions.py (LIN-11 upload primitives)."""
from __future__ import annotations

import hashlib
import io
import json
import stat
import sys
import tempfile
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from access_policy import Principal, PrincipalKind  # noqa: E402
from server_config import ServerConfig  # noqa: E402
from upload_sessions import (  # noqa: E402
    UploadError,
    UploadLimits,
    UploadStore,
    safe_upload_relative_path,
    tree_digest,
)


def make_config(auth_mode: str = "local") -> ServerConfig:
    return ServerConfig(
        api_key="op-key" if auth_mode != "local" else None,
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
        repo_cache="/cache",
        structured_logs=False,
        auth_mode=auth_mode,
        session_secret="test-secret" if auth_mode == "multi" else None,
        principal_ttl_sec=3600,
    )


LOCAL = Principal(id="local", kind=PrincipalKind.OPERATOR, all_runs=True)
ALICE = Principal(id="p_alice", kind=PrincipalKind.ANONYMOUS, all_runs=False)
BOB = Principal(id="p_bob", kind=PrincipalKind.ANONYMOUS, all_runs=False)


def expect_error(code: int, fn, *args, **kwargs) -> None:
    try:
        fn(*args, **kwargs)
    except UploadError as exc:
        assert exc.code == code, f"expected {code}, got {exc.code}: {exc.message}"
        return
    raise AssertionError(f"expected UploadError({code})")


def make_zip(entries: list[tuple[str, bytes]]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, data in entries:
            zf.writestr(name, data)
    return buffer.getvalue()


def make_zip_with_modes(entries: list[tuple[str, bytes, int]]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, data, mode in entries:
            info = zipfile.ZipInfo(name)
            info.external_attr = mode << 16
            zf.writestr(info, data)
    return buffer.getvalue()


def create(store: UploadStore, principal=LOCAL, modes=("files", "files")) -> str:
    payload = {"inputs": {"lhs": {"mode": modes[0]}, "rhs": {"mode": modes[1]}}}
    return store.create_session(payload, principal)["upload_id"]


def fake_enqueue(calls: list):
    def enqueue(upload_id, source_id, lhs, rhs):
        calls.append((upload_id, source_id, lhs, rhs))
        return {"id": "run1234", "status": "queued"}

    return enqueue


def materializer_tree_digest(root: Path) -> str:
    """Same algorithm as ``docker/entrypoint.sh`` upload materializer ``tree_digest(records)``."""
    records: dict[str, dict[str, int | str]] = {}
    for path in sorted(root.rglob("*")):
        info = path.lstat()
        if stat.S_ISDIR(info.st_mode):
            continue
        if not stat.S_ISREG(info.st_mode):
            raise AssertionError(f"non-regular file in tree: {path}")
        rel = path.relative_to(root).as_posix()
        mode = stat.S_IMODE(info.st_mode)
        data = path.read_bytes()
        records[rel] = {
            "mode": mode,
            "sha256": hashlib.sha256(data).hexdigest(),
            "size": len(data),
        }
    digest = hashlib.sha256()
    for rel in sorted(records):
        line = json.dumps(
            {
                "mode": records[rel]["mode"],
                "path": rel,
                "sha256": records[rel]["sha256"],
                "size": records[rel]["size"],
            },
            sort_keys=True,
            separators=(",", ":"),
        )
        digest.update((line + "\n").encode("utf-8"))
    return digest.hexdigest()


def deep_rel_path(depth: int, leaf: str = "leaf.txt") -> str:
    return "/".join([f"d{i}" for i in range(depth)] + [leaf])




def test_path_validation() -> None:
    assert safe_upload_relative_path("a/b.java") == "a/b.java"
    for bad in ("", "/abs", "../x", "a/../b", "a//b", "a\\b", "a/\x00b", "C:/x", "a/./b"):
        expect_error(400, safe_upload_relative_path, bad)


def test_create_validation() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config(), UploadLimits(max_active_sessions=1))
        expect_error(400, store.create_session, [], LOCAL)
        expect_error(400, store.create_session, {"inputs": {"lhs": {"mode": "files"}}}, LOCAL)
        expect_error(
            400,
            store.create_session,
            {"inputs": {"lhs": {"mode": "zip"}, "rhs": {"mode": "files"}}},
            LOCAL,
        )
        first = create(store)
        expect_error(429, create, store)
        expect_error(400, store.get_session, "../x", LOCAL)
        expect_error(404, store.get_session, "0" * 24, LOCAL)


def test_files_finalize_idempotent() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "src/A.java", io.BytesIO(b"a\n"), 2, LOCAL)
        store.write_file(upload_id, "rhs", "src/A.java", io.BytesIO(b"b\n"), 2, LOCAL)
        expect_error(409, store.write_file, upload_id, "lhs", "src/A.java", io.BytesIO(b"c"), 1, LOCAL)
        calls: list = []
        result = store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert result["run_id"] == "run1234" and len(calls) == 1
        lhs = Path(calls[0][2])
        rhs = Path(calls[0][3])
        assert (lhs / "src/A.java").read_bytes() == b"a\n"
        assert (rhs / "src/A.java").read_bytes() == b"b\n"
        digest, files, size = tree_digest(lhs)
        assert files == 1 and size == 2
        again = store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert again["run_id"] == "run1234" and len(calls) == 1
        meta = json.loads((store.root / upload_id / "metadata.json").read_text())
        assert meta["status"] == "finalized"
        assert meta["inputs"]["lhs"]["tree_sha256"] == digest
        assert meta["inputs"]["lhs"]["mode"] == "files"
        expect_error(409, store.write_file, upload_id, "rhs", "x.txt", io.BytesIO(b"x"), 1, LOCAL)


def test_archive_finalize() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store, modes=("archive", "archive"))
        lhs_zip = make_zip([("a/A.java", b"left\n"), ("dir/", b"")])
        rhs_zip = make_zip([("a/A.java", b"right\n")])
        store.write_archive(upload_id, "lhs", io.BytesIO(lhs_zip), len(lhs_zip), LOCAL)
        store.write_archive(upload_id, "rhs", io.BytesIO(rhs_zip), len(rhs_zip), LOCAL)
        expect_error(
            409, store.write_archive, upload_id, "lhs", io.BytesIO(lhs_zip), len(lhs_zip), LOCAL
        )
        calls: list = []
        store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert (Path(calls[0][2]) / "a/A.java").read_bytes() == b"left\n"
        assert (Path(calls[0][3]) / "a/A.java").read_bytes() == b"right\n"


def test_archive_rejections() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(
            Path(temp),
            make_config(),
            UploadLimits(
                max_file_bytes=1024,
                max_archive_entries=5,
                max_compression_ratio=5,
                max_active_sessions=20,
            ),
        )
        cases = [
            (make_zip([("../evil", b"x")]), 400),
            (make_zip([("/abs", b"x")]), 400),
            (make_zip([("a\\b", b"x")]), 400),
            (make_zip([("a", b"1"), ("a", b"2")]), 400),
            (make_zip_with_modes([("link", b"target", 0o120777)]), 400),
            (b"not a zip", 400),
            (make_zip([("big", b"x" * 2000)]), 413),
            (make_zip([(f"f{i}", b"x") for i in range(6)]), 413),
        ]
        for index, (archive, code) in enumerate(cases):
            upload_id = create(store, modes=("archive", "files"))
            store.write_archive(upload_id, "lhs", io.BytesIO(archive), len(archive), LOCAL)
            store.write_file(upload_id, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
            expect_error(code, store.finalize, upload_id, LOCAL, fake_enqueue([]))


def test_limits_and_partial_bodies() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(
            Path(temp),
            make_config(),
            UploadLimits(max_file_bytes=4, max_extracted_bytes=6, max_files=2),
        )
        upload_id = create(store)
        expect_error(413, store.write_file, upload_id, "lhs", "a.txt", io.BytesIO(b"12345"), 5, LOCAL)
        expect_error(400, store.write_file, upload_id, "lhs", "a.txt", io.BytesIO(b"12"), 4, LOCAL)
        store.write_file(upload_id, "lhs", "a.txt", io.BytesIO(b"1234"), 4, LOCAL)
        expect_error(413, store.write_file, upload_id, "lhs", "b.txt", io.BytesIO(b"123"), 3, LOCAL)
        store.write_file(upload_id, "lhs", "b.txt", io.BytesIO(b"12"), 2, LOCAL)
        expect_error(413, store.write_file, upload_id, "lhs", "c.txt", io.BytesIO(b"1"), 1, LOCAL)
        assert not (store.root / upload_id / "incoming" / "lhs" / "files" / "a.txt.part").exists()


def test_owner_scoping_and_expiry() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config("multi"), UploadLimits(ttl_sec=60))
        upload_id = create(store, principal=ALICE)
        assert store.get_session(upload_id, ALICE)["upload_id"] == upload_id
        expect_error(404, store.get_session, upload_id, BOB)
        expect_error(404, store.write_file, upload_id, "lhs", "x", io.BytesIO(b"x"), 1, BOB)
        expect_error(404, store.finalize, upload_id, BOB, fake_enqueue([]))
        assert store.get_session(upload_id, LOCAL)["upload_id"] == upload_id
        meta_path = store.root / upload_id / "metadata.json"
        meta = json.loads(meta_path.read_text())
        meta["expires_at"] = 1
        meta_path.write_text(json.dumps(meta))
        expect_error(410, store.write_file, upload_id, "lhs", "x", io.BytesIO(b"x"), 1, ALICE)
        assert store.cleanup_expired() == [upload_id]
        assert not (store.root / upload_id).exists()


def test_enqueue_failure_allows_retry() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "a", io.BytesIO(b"a"), 1, LOCAL)
        store.write_file(upload_id, "rhs", "a", io.BytesIO(b"b"), 1, LOCAL)

        def failing(*_args):
            raise RuntimeError("queue down")

        try:
            store.finalize(upload_id, LOCAL, failing)
            raise AssertionError("expected failure")
        except RuntimeError:
            pass
        meta = json.loads((store.root / upload_id / "metadata.json").read_text())
        assert meta["status"] == "validated"
        assert (store.root / upload_id / "extracted" / "lhs").is_dir()
        calls: list = []
        result = store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert result["run_id"] == "run1234" and len(calls) == 1


def test_empty_side_rejected() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "rhs", "a", io.BytesIO(b"a"), 1, LOCAL)
        expect_error(400, store.finalize, upload_id, LOCAL, fake_enqueue([]))


def test_finalize_recovers_after_enqueue_without_metadata() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "a", io.BytesIO(b"a"), 1, LOCAL)
        store.write_file(upload_id, "rhs", "b", io.BytesIO(b"b"), 1, LOCAL)
        calls: list = []

        def enqueue(up_id, source_id, lhs, rhs):
            calls.append((up_id, lhs, rhs))
            return {"id": "run9999", "status": "queued"}

        store.finalize(upload_id, LOCAL, enqueue)
        assert len(calls) == 1
        meta_path = store.root / upload_id / "metadata.json"
        meta = json.loads(meta_path.read_text())
        meta["status"] = "validated"
        meta["run_id"] = None
        meta_path.write_text(json.dumps(meta))

        def lookup(up_id: str):
            assert up_id == upload_id
            return {"id": "run9999", "status": "queued"}

        retry = store.finalize(upload_id, LOCAL, enqueue, lookup)
        assert retry["run_id"] == "run9999"
        assert len(calls) == 1, "retry must reconcile existing job, not enqueue again"
        meta = json.loads(meta_path.read_text())
        assert meta["status"] == "finalized" and meta["run_id"] == "run9999"


def test_expired_cleanup_keeps_queued_upload_inputs() -> None:
    from run_queue import RunQueue

    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        store = UploadStore(data, make_config(), UploadLimits(ttl_sec=60))
        queue = RunQueue(data, config=make_config(), diffmagic_bin="/bin/false", timeout_sec=30)
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "x", io.BytesIO(b"x"), 1, LOCAL)
        store.write_file(upload_id, "rhs", "y", io.BytesIO(b"y"), 1, LOCAL)

        def enqueue(up_id, source_id, lhs, rhs):
            job = queue.enqueue_upload(up_id, source_id, lhs, rhs)
            return job.to_public()

        result = store.finalize(upload_id, LOCAL, enqueue)
        run_id = result["run_id"]
        meta_path = store.root / upload_id / "metadata.json"
        meta = json.loads(meta_path.read_text())
        meta["expires_at"] = 1
        meta_path.write_text(json.dumps(meta))
        assert (data / run_id / "inputs" / "lhs").is_dir()
        removed = store.cleanup_expired(now=time.time() + 1_000)
        assert upload_id not in removed
        assert (data / run_id / "inputs" / "lhs").is_dir()
        queue.shutdown_and_join(timeout=2)


def test_expired_cleanup_after_terminal_run() -> None:
    from run_queue import RunQueue

    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        store = UploadStore(data, make_config(), UploadLimits(ttl_sec=60))
        queue = RunQueue(data, config=make_config(), diffmagic_bin="/bin/false", timeout_sec=30)
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "x", io.BytesIO(b"x"), 1, LOCAL)
        store.write_file(upload_id, "rhs", "y", io.BytesIO(b"y"), 1, LOCAL)

        def enqueue(up_id, source_id, lhs, rhs):
            job = queue.enqueue_upload(up_id, source_id, lhs, rhs)
            return job.to_public()

        result = store.finalize(upload_id, LOCAL, enqueue)
        run_id = result["run_id"]
        job_path = data / ".jobs" / f"{run_id}.json"
        job = json.loads(job_path.read_text())
        job["status"] = "done"
        job_path.write_text(json.dumps(job))
        meta_path = store.root / upload_id / "metadata.json"
        meta = json.loads(meta_path.read_text())
        meta["expires_at"] = 1
        meta_path.write_text(json.dumps(meta))
        removed = store.cleanup_expired(now=time.time() + 1_000)
        assert upload_id in removed
        queue.shutdown_and_join(timeout=2)


def test_case_insensitive_path_collision() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "lhs", "Foo.java", io.BytesIO(b"a"), 1, LOCAL)
        expect_error(409, store.write_file, upload_id, "lhs", "foo.java", io.BytesIO(b"b"), 1, LOCAL)


def test_archive_respects_max_files() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(
            Path(temp),
            make_config(),
            UploadLimits(max_files=2, max_archive_entries=10, max_active_sessions=20),
        )
        upload_id = create(store, modes=("archive", "files"))
        archive = make_zip([(f"f{i}.txt", b"x") for i in range(3)])
        store.write_archive(upload_id, "lhs", io.BytesIO(archive), len(archive), LOCAL)
        store.write_file(upload_id, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
        expect_error(413, store.finalize, upload_id, LOCAL, fake_enqueue([]))


def test_tree_digest_equals_materializer_and_session_metadata() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        lhs_body = b"class L {\n  int x = 1;\n}\n"
        rhs_body = b"class L {\n  int x = 2;\n}\n"
        store.write_file(upload_id, "lhs", "pkg/L.java", io.BytesIO(lhs_body), len(lhs_body), LOCAL)
        store.write_file(upload_id, "rhs", "pkg/L.java", io.BytesIO(rhs_body), len(rhs_body), LOCAL)
        calls: list = []
        result = store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert len(calls) == 1
        lhs_tree = Path(calls[0][2])
        rhs_tree = Path(calls[0][3])
        for side_root in (lhs_tree, rhs_tree):
            session_digest, _, _ = tree_digest(side_root)
            materializer_digest = materializer_tree_digest(side_root)
            assert session_digest == materializer_digest, (side_root, session_digest, materializer_digest)
        meta = json.loads((store.root / upload_id / "metadata.json").read_text())
        assert meta["inputs"]["lhs"]["tree_sha256"] == materializer_tree_digest(lhs_tree)
        assert meta["inputs"]["rhs"]["tree_sha256"] == materializer_tree_digest(rhs_tree)
        assert result["run_id"] == "run1234"


def test_finalize_recovers_after_enqueue_archive_mode() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store, modes=("archive", "files"))
        lhs_zip = make_zip([("src/A.java", b"left\n")])
        store.write_archive(upload_id, "lhs", io.BytesIO(lhs_zip), len(lhs_zip), LOCAL)
        store.write_file(upload_id, "rhs", "src/A.java", io.BytesIO(b"right\n"), 6, LOCAL)
        calls: list = []

        def enqueue(up_id, source_id, lhs, rhs):
            calls.append((lhs, rhs))
            return {"id": "run8888", "status": "queued"}

        store.finalize(upload_id, LOCAL, enqueue)
        assert len(calls) == 1
        lhs_extracted, rhs_extracted = Path(calls[0][0]), Path(calls[0][1])
        assert (lhs_extracted / "src/A.java").read_bytes() == b"left\n"
        meta_path = store.root / upload_id / "metadata.json"
        meta = json.loads(meta_path.read_text())
        meta["status"] = "validated"
        meta["run_id"] = None
        meta_path.write_text(json.dumps(meta))

        def lookup(up_id: str):
            return {"id": "run8888", "status": "queued"}

        retry = store.finalize(upload_id, LOCAL, enqueue, lookup)
        assert retry["run_id"] == "run8888"
        assert len(calls) == 1
        assert (lhs_extracted / "src/A.java").read_bytes() == b"left\n"
        assert (rhs_extracted / "src/A.java").read_bytes() == b"right\n"


def test_fault_injected_finalize_retry_single_job_and_intact_inputs_files() -> None:
    """Crash seam: after ``enqueue_upload`` persists job, before session metadata finalized."""
    from run_queue import RunQueue
    import run_queue as rq_module

    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        store = UploadStore(data, make_config())
        queue = RunQueue(data, config=make_config(), diffmagic_bin="/bin/true", timeout_sec=30)
        upload_id = create(store)
        lhs_body = b"alpha\n"
        rhs_body = b"beta\n"
        store.write_file(upload_id, "lhs", "A.txt", io.BytesIO(lhs_body), len(lhs_body), LOCAL)
        store.write_file(upload_id, "rhs", "B.txt", io.BytesIO(rhs_body), len(rhs_body), LOCAL)
        enqueue_calls = 0
        commands: list[list[str]] = []
        captured_job: dict = {}

        class FakeProc:
            returncode = 0

        def fake_run(cmd, stdout=None, stderr=None, timeout=None, check=False, env=None):  # noqa: ANN001
            commands.append(list(cmd))
            if stdout:
                stdout.write(b"ok\n")
            return FakeProc()

        original = rq_module.subprocess.run
        rq_module.subprocess.run = fake_run

        def crashing_enqueue(up_id, source_id, lhs, rhs):
            nonlocal enqueue_calls
            enqueue_calls += 1
            job = queue.enqueue_upload(up_id, source_id, lhs, rhs)
            captured_job.update(job.to_public())
            raise RuntimeError("simulated crash after queue persistence")

        try:
            try:
                store.finalize(upload_id, LOCAL, crashing_enqueue)
                raise AssertionError("expected crash after enqueue")
            except RuntimeError as exc:
                assert "simulated crash" in str(exc)
            meta = json.loads((store.root / upload_id / "metadata.json").read_text())
            assert meta["status"] == "validated"
            assert meta.get("run_id") is None
            assert enqueue_calls == 1
            run_id = captured_job["id"]
            promoted_lhs = data / run_id / "inputs" / "lhs" / "A.txt"
            promoted_rhs = data / run_id / "inputs" / "rhs" / "B.txt"
            assert promoted_lhs.read_bytes() == lhs_body
            assert promoted_rhs.read_bytes() == rhs_body

            def steady_enqueue(up_id, source_id, lhs, rhs):
                nonlocal enqueue_calls
                enqueue_calls += 1
                return queue.enqueue_upload(up_id, source_id, lhs, rhs).to_public()

            retry = store.finalize(
                upload_id, LOCAL, steady_enqueue, queue.find_upload_job_public
            )
            assert retry["run_id"] == run_id
            assert enqueue_calls == 1, "retry must reconcile, not enqueue again"
            assert promoted_lhs.read_bytes() == lhs_body
            assert promoted_rhs.read_bytes() == rhs_body
            meta = json.loads((store.root / upload_id / "metadata.json").read_text())
            assert meta["status"] == "finalized" and meta["run_id"] == run_id

            deadline = time.time() + 5
            public = None
            while time.time() < deadline:
                public = queue.get_public(run_id)
                if public and public["status"] == "done":
                    break
                time.sleep(0.05)
            else:
                raise AssertionError(f"job did not finish: {public}")
            assert len(commands) == 1, commands
            cmd = commands[0]
            assert "run-upload" in cmd, cmd
            assert "--lhs" in cmd and "--rhs" in cmd, cmd
            assert cmd[cmd.index("--lhs") + 1] == str(promoted_lhs.parent)
            assert cmd[cmd.index("--rhs") + 1] == str(promoted_rhs.parent)
        finally:
            rq_module.subprocess.run = original
            queue.shutdown_and_join(timeout=2)


def test_max_path_depth_rejected_files_and_archive() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config(), UploadLimits(max_active_sessions=20))
        deep = deep_rel_path(257)
        upload_files = create(store)
        expect_error(400, store.write_file, upload_files, "lhs", deep, io.BytesIO(b"x"), 1, LOCAL)
        upload_arc = create(store, modes=("archive", "files"))
        archive = make_zip([(deep, b"x")])
        store.write_archive(upload_arc, "lhs", io.BytesIO(archive), len(archive), LOCAL)
        store.write_file(upload_arc, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
        expect_error(400, store.finalize, upload_arc, LOCAL, fake_enqueue([]))


def test_archive_case_insensitive_path_collision() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config(), UploadLimits(max_active_sessions=20))
        upload_id = create(store, modes=("archive", "files"))
        archive = make_zip([("Foo.java", b"a"), ("foo.java", b"b")])
        store.write_archive(upload_id, "lhs", io.BytesIO(archive), len(archive), LOCAL)
        store.write_file(upload_id, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
        expect_error(400, store.finalize, upload_id, LOCAL, fake_enqueue([]))


def test_duplicate_explicit_directory_entries() -> None:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as zf:
        zf.writestr("dup/", b"")
        zf.writestr("dup/", b"")
    archive = buffer.getvalue()
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config(), UploadLimits(max_active_sessions=20))
        upload_id = create(store, modes=("archive", "files"))
        store.write_archive(upload_id, "lhs", io.BytesIO(archive), len(archive), LOCAL)
        store.write_file(upload_id, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
        expect_error(400, store.finalize, upload_id, LOCAL, fake_enqueue([]))


def test_unsupported_archive_compression_returns_400() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config(), UploadLimits(max_active_sessions=20))
        upload_id = create(store, modes=("archive", "files"))
        archive = make_zip([("a.txt", b"data")])
        store.write_archive(upload_id, "lhs", io.BytesIO(archive), len(archive), LOCAL)
        store.write_file(upload_id, "rhs", "ok.txt", io.BytesIO(b"ok"), 2, LOCAL)
        real_open = zipfile.ZipFile.open

        def broken_open(self, name, mode="r", pwd=None):  # noqa: ANN001
            raise NotImplementedError("unsupported compression codec")

        zipfile.ZipFile.open = broken_open
        try:
            expect_error(400, store.finalize, upload_id, LOCAL, fake_enqueue([]))
        finally:
            zipfile.ZipFile.open = real_open


def test_max_request_bytes_enforced_on_put() -> None:
    with tempfile.TemporaryDirectory() as temp:
        limits = UploadLimits(max_request_bytes=8, max_file_bytes=100, max_archive_bytes=100, max_active_sessions=20)
        store = UploadStore(Path(temp), make_config(), limits)
        upload_id = create(store)
        expect_error(413, store.write_file, upload_id, "lhs", "a.txt", io.BytesIO(b"123456789"), 9, LOCAL)
        upload_arc = create(store, modes=("archive", "files"))
        blob = b"x" * 9
        expect_error(
            413,
            store.write_archive,
            upload_arc,
            "lhs",
            io.BytesIO(blob),
            len(blob),
            LOCAL,
        )


def test_uploads_excluded_from_run_discovery_and_retention() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        store = UploadStore(data, make_config())
        upload_id = create(store)
        run_dir = data / "run000000001"
        run_dir.mkdir()
        (run_dir / "manifest.json").write_text("{}", encoding="utf-8")
        from run_discovery import discover_runs
        from retention import apply_retention

        assert all(ref.run_id != ".uploads" for ref in discover_runs(data))
        apply_retention(data, max_runs=1, max_data_bytes=0, max_run_age_sec=0)
        assert (store.root / upload_id).is_dir(), ".uploads must not be treated as a run"


def main() -> None:
    test_path_validation()
    test_create_validation()
    test_files_finalize_idempotent()
    test_archive_finalize()
    test_archive_rejections()
    test_limits_and_partial_bodies()
    test_owner_scoping_and_expiry()
    test_enqueue_failure_allows_retry()
    test_empty_side_rejected()
    test_finalize_recovers_after_enqueue_without_metadata()
    test_finalize_recovers_after_enqueue_archive_mode()
    test_fault_injected_finalize_retry_single_job_and_intact_inputs_files()
    test_expired_cleanup_keeps_queued_upload_inputs()
    test_expired_cleanup_after_terminal_run()
    test_case_insensitive_path_collision()
    test_archive_case_insensitive_path_collision()
    test_archive_respects_max_files()
    test_max_path_depth_rejected_files_and_archive()
    test_duplicate_explicit_directory_entries()
    test_unsupported_archive_compression_returns_400()
    test_max_request_bytes_enforced_on_put()
    test_tree_digest_equals_materializer_and_session_metadata()
    test_uploads_excluded_from_run_discovery_and_retention()
    print("upload session tests passed")


if __name__ == "__main__":
    main()
