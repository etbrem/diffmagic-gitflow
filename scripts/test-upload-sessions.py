#!/usr/bin/env python3
"""Unit tests for docker/upload_sessions.py (LIN-11 upload primitives)."""
from __future__ import annotations

import io
import json
import sys
import tempfile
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
        assert not (store.root / upload_id / "extracted" / "lhs").exists()
        calls: list = []
        result = store.finalize(upload_id, LOCAL, fake_enqueue(calls))
        assert result["run_id"] == "run1234" and len(calls) == 1


def test_empty_side_rejected() -> None:
    with tempfile.TemporaryDirectory() as temp:
        store = UploadStore(Path(temp), make_config())
        upload_id = create(store)
        store.write_file(upload_id, "rhs", "a", io.BytesIO(b"a"), 1, LOCAL)
        expect_error(400, store.finalize, upload_id, LOCAL, fake_enqueue([]))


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
    test_uploads_excluded_from_run_discovery_and_retention()
    print("upload session tests passed")


if __name__ == "__main__":
    main()
