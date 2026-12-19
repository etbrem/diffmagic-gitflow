#!/usr/bin/env python3
"""Staged LHS/RHS upload sessions for hosted Diffmagic runs.

Design: CONTRACT.md in the LIN-11 workspace and D-001..D-017. A session owns a
server-generated directory under ``<data_root>/.uploads/<upload_id>``:

    metadata.json                 authoritative session state (server-written)
    .lock                         advisory lock serializing writes/finalize
    incoming/<side>/archive.zip   one archive per side (archive mode)
    incoming/<side>/files/<path>  individual files (files mode)
    extracted/<side>/<path>       validated, immutable finalized tree

Upload IDs are identifiers, not credentials: every operation re-checks the
request principal against the session owner. Nothing here trusts a client
filename or path as a destination; paths are validated as safe relative POSIX
paths and opened beneath a fixed root with O_NOFOLLOW.
"""
from __future__ import annotations

import fcntl
import json
import os
import re
import secrets
import shutil
import stat
import time
import zipfile
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Callable, Iterator

from access_policy import (
    ANONYMOUS_OWNER_KIND,
    AuthMode,
    Principal,
    auth_mode,
)
from server_config import ServerConfig
from upload_tree_digest import tree_digest_from_root

SIDES = ("lhs", "rhs")
MODES = ("archive", "files")
UPLOAD_ID_RE = re.compile(r"^[0-9a-f]{24}$")
DRIVE_PART_RE = re.compile(r"^[A-Za-z]:$")
CHUNK = 64 * 1024
MAX_RELATIVE_PATH = 1024
MAX_PATH_DEPTH = 256
STATUS_ACTIVE = ("created", "uploading")
STATUS_FINAL = ("finalized",)


class UploadError(Exception):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class UploadLimits:
    """Initial limits from CONTRACT.md §4; configurable through the environment."""

    max_request_bytes: int = 104_857_600  # 100 MiB
    max_archive_bytes: int = 52_428_800  # 50 MiB per side
    max_extracted_bytes: int = 209_715_200  # 200 MiB per side
    max_files: int = 1_000  # per side
    max_file_bytes: int = 20_971_520  # 20 MiB
    ttl_sec: int = 7_200  # 2 h
    max_active_sessions: int = 3  # per owner
    max_archive_entries: int = 4_000
    max_compression_ratio: int = 200

    @classmethod
    def from_environ(cls, env: dict[str, str] | None = None) -> "UploadLimits":
        values = env if env is not None else os.environ
        defaults = cls()
        fields = {
            "max_request_bytes": ("DIFFMAGIC_UPLOAD_MAX_REQUEST_BYTES", defaults.max_request_bytes, 1),
            "max_archive_bytes": ("DIFFMAGIC_UPLOAD_MAX_ARCHIVE_BYTES", defaults.max_archive_bytes, 1),
            "max_extracted_bytes": ("DIFFMAGIC_UPLOAD_MAX_EXTRACTED_BYTES", defaults.max_extracted_bytes, 1),
            "max_files": ("DIFFMAGIC_UPLOAD_MAX_FILES", defaults.max_files, 1),
            "max_file_bytes": ("DIFFMAGIC_UPLOAD_MAX_FILE_BYTES", defaults.max_file_bytes, 1),
            "ttl_sec": ("DIFFMAGIC_UPLOAD_TTL_SEC", defaults.ttl_sec, 60),
            "max_active_sessions": (
                "DIFFMAGIC_UPLOAD_MAX_ACTIVE_SESSIONS",
                defaults.max_active_sessions,
                1,
            ),
            "max_archive_entries": (
                "DIFFMAGIC_UPLOAD_MAX_ARCHIVE_ENTRIES",
                defaults.max_archive_entries,
                1,
            ),
            "max_compression_ratio": (
                "DIFFMAGIC_UPLOAD_MAX_COMPRESSION_RATIO",
                defaults.max_compression_ratio,
                1,
            ),
        }
        parsed: dict[str, int] = {}
        for field, (name, default, minimum) in fields.items():
            raw = values.get(name)
            if raw is None or raw == "":
                parsed[field] = default
                continue
            try:
                number = int(raw)
            except ValueError:
                raise ValueError(f"{name} must be an integer") from None
            if number < minimum:
                raise ValueError(f"{name} must be >= {minimum}")
            parsed[field] = number
        return cls(**parsed)

    def public(self) -> dict:
        return asdict(self)


def safe_upload_relative_path(value: str) -> str:
    """Validate one already-decoded relative POSIX path; raise UploadError(400)."""
    if not isinstance(value, str) or not value:
        raise UploadError(400, "relative path is required")
    if len(value) > MAX_RELATIVE_PATH:
        raise UploadError(400, "relative path is too long")
    if value.startswith("/") or "\\" in value or "\x00" in value:
        raise UploadError(400, "relative path must be a safe POSIX path")
    parts = value.split("/")
    if any(part in ("", ".", "..") for part in parts):
        raise UploadError(400, "relative path must not contain empty, '.' or '..' segments")
    if any(DRIVE_PART_RE.match(part) for part in parts):
        raise UploadError(400, "relative path must not contain a drive prefix")
    return "/".join(parts)


class UploadPathRegistry:
    """Normalized path registry: depth, max_files, exact and case-fold collisions."""

    def __init__(self, *, max_files: int) -> None:
        self.max_files = max_files
        self._file_count = 0
        self._seen_exact: set[str] = set()
        self._seen_files: set[str] = set()
        self._seen_dirs: set[str] = set()
        self._seen_fold: dict[str, str] = {}

    @staticmethod
    def _depth(rel: str) -> int:
        return len([part for part in rel.split("/") if part])

    def _check_depth(self, rel: str) -> None:
        if self._depth(rel) > MAX_PATH_DEPTH:
            raise UploadError(400, "relative path exceeds the maximum depth")

    def _claim_path(self, rel: str) -> None:
        """Record one relative path; reject case-fold collisions on any component."""
        fold = rel.casefold()
        if fold in self._seen_fold and self._seen_fold[fold] != rel:
            raise UploadError(400, "upload path conflicts by case-insensitive name")
        self._seen_exact.add(rel)
        self._seen_fold.setdefault(fold, rel)

    def _register_path_prefixes(self, rel: str, *, include_leaf: bool) -> None:
        parts = [part for part in rel.split("/") if part]
        if not parts:
            raise UploadError(400, "relative path is required")
        end = len(parts) if include_leaf else max(0, len(parts) - 1)
        for index in range(end):
            prefix = "/".join(parts[: index + 1])
            if prefix in self._seen_files:
                raise UploadError(400, "file/directory path collision")
            if prefix in self._seen_exact:
                continue
            self._claim_path(prefix)

    def register_dir(self, rel: str) -> None:
        self._check_depth(rel)
        parts = [part for part in rel.split("/") if part]
        if not parts:
            raise UploadError(400, "relative path is required")
        # Parent directories may have been implicit (or explicitly listed).
        # Only the leaf's explicit registration is a duplicate; a file at any
        # component remains a file/directory collision.
        for index in range(len(parts)):
            prefix = "/".join(parts[: index + 1])
            if prefix in self._seen_files:
                raise UploadError(400, "file/directory path collision")
            if prefix not in self._seen_exact:
                self._claim_path(prefix)
        if rel in self._seen_dirs:
            raise UploadError(400, "duplicate upload path")
        self._seen_dirs.add(rel)

    def register_file(self, rel: str) -> None:
        self._check_depth(rel)
        if self._file_count >= self.max_files:
            raise UploadError(413, "upload file count limit reached")
        if rel in self._seen_files or rel in self._seen_dirs:
            raise UploadError(400, "duplicate upload path")
        self._register_path_prefixes(rel, include_leaf=False)
        self._claim_path(rel)
        self._seen_files.add(rel)
        self._file_count += 1


def tree_digest(root: Path) -> tuple[str, int, int]:
    """SHA-256 over sorted canonical JSON lines (path, mode, size, sha256)."""
    try:
        return tree_digest_from_root(root)
    except ValueError as exc:
        raise UploadError(400, str(exc)) from None


def _prepare_parent(root: Path, rel: str) -> Path:
    """Create parent directories beneath root, refusing symlinks/non-directories."""
    parent = root
    parts = rel.split("/")
    for part in parts[:-1]:
        parent = parent / part
        info = parent.lstat() if parent.exists() or parent.is_symlink() else None
        if info is not None:
            if stat.S_ISLNK(info.st_mode):
                raise UploadError(400, "unsafe upload path")
            if not stat.S_ISDIR(info.st_mode):
                raise UploadError(409, f"path conflict: {rel}")
        else:
            parent.mkdir(mode=0o700)
    return root.joinpath(*parts)


def _open_new_file(path: Path, mode: int = 0o600) -> int:
    return os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)


def _write_stream(dest: Path, stream, length: int, limit: int) -> int:
    """Copy exactly length bytes from a bounded stream to dest via a .part file."""
    if length <= 0:
        raise UploadError(400, "request body is required")
    if length > limit:
        raise UploadError(413, f"request body exceeds the limit ({limit} bytes)")
    tmp = dest.with_name(dest.name + ".part")
    try:
        tmp.unlink(missing_ok=True)
    except OSError:
        pass
    fd = _open_new_file(tmp)
    remaining = length
    written = 0
    try:
        with os.fdopen(fd, "wb") as fp:
            while remaining > 0:
                chunk = stream.read(min(CHUNK, remaining))
                if not chunk:
                    raise UploadError(400, "request body ended before Content-Length")
                fp.write(chunk)
                remaining -= len(chunk)
                written += len(chunk)
            fp.flush()
            os.fsync(fp.fileno())
        os.replace(tmp, dest)
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise
    return written


class UploadStore:
    def __init__(
        self,
        data_root: Path,
        config: ServerConfig,
        limits: UploadLimits | None = None,
    ) -> None:
        self.data_root = Path(data_root).resolve()
        self.root = self.data_root / ".uploads"
        self.config = config
        self.limits = limits or UploadLimits.from_environ()

    # -- paths and metadata -------------------------------------------------

    def _session_dir(self, upload_id: str) -> Path:
        if not isinstance(upload_id, str) or not UPLOAD_ID_RE.match(upload_id):
            raise UploadError(400, "invalid upload id")
        return self.root / upload_id

    def _meta_path(self, session_dir: Path) -> Path:
        return session_dir / "metadata.json"

    @contextmanager
    def _locked(self, session_dir: Path) -> Iterator[None]:
        if not session_dir.is_dir():
            raise UploadError(404, "unknown upload id")
        fd = os.open(session_dir / ".lock", os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX)
            yield
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

    def _read_meta(self, session_dir: Path) -> dict:
        try:
            raw = json.loads(self._meta_path(session_dir).read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            raise UploadError(404, "unknown upload id") from None
        if not isinstance(raw, dict) or raw.get("upload_id") != session_dir.name:
            raise UploadError(404, "unknown upload id")
        return raw

    def _write_meta(self, session_dir: Path, meta: dict) -> None:
        meta["updated_at"] = time.time()
        tmp = session_dir / "metadata.json.part"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fp:
            json.dump(meta, fp, indent=2, sort_keys=True)
            fp.write("\n")
            fp.flush()
            os.fsync(fp.fileno())
        os.replace(tmp, self._meta_path(session_dir))

    def _authorize(self, meta: dict, principal: Principal) -> None:
        mode = auth_mode(self.config)
        if principal.all_runs or mode in (AuthMode.LOCAL, AuthMode.OPERATOR):
            return
        owner = meta.get("owner") or {}
        if (
            principal.id
            and owner.get("principal_id") == principal.id
            and owner.get("principal_kind") == ANONYMOUS_OWNER_KIND
        ):
            return
        # Never disclose whether another principal's upload id exists.
        raise UploadError(404, "unknown upload id")

    @staticmethod
    def _expired(meta: dict, now: float | None = None) -> bool:
        return float(meta.get("expires_at") or 0) <= (now if now is not None else time.time())

    def _require_active(self, meta: dict) -> None:
        if meta.get("status") in STATUS_FINAL:
            raise UploadError(409, "upload session is already finalized")
        if meta.get("status") not in STATUS_ACTIVE:
            raise UploadError(409, "upload session is not active")
        if self._expired(meta):
            raise UploadError(410, "upload session expired")

    def public_state(self, meta: dict) -> dict:
        sides = {}
        for side in SIDES:
            entry = (meta.get("inputs") or {}).get(side) or {}
            sides[side] = {
                "mode": entry.get("mode"),
                "state": entry.get("state", "pending"),
                "files": int(entry.get("files") or 0),
                "bytes": int(entry.get("bytes") or 0),
                "tree_sha256": entry.get("tree_sha256"),
            }
        return {
            "upload_id": meta["upload_id"],
            "status": meta.get("status"),
            "source_id": meta.get("source_id"),
            "run_id": meta.get("run_id"),
            "created_at": meta.get("created_at"),
            "expires_at": meta.get("expires_at"),
            "inputs": sides,
            "limits": self.limits.public(),
        }

    # -- lifecycle ----------------------------------------------------------

    def _upload_ids_with_non_terminal_jobs(self) -> set[str]:
        """Upload sessions referenced by queued, resolving or running jobs."""
        protected: set[str] = set()
        jobs_dir = self.data_root / ".jobs"
        if not jobs_dir.is_dir():
            return protected
        for path in jobs_dir.glob("*.json"):
            try:
                raw = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            if raw.get("source_kind") != "upload":
                continue
            upload_id = raw.get("upload_id")
            if not isinstance(upload_id, str):
                continue
            if raw.get("status") in ("queued", "resolving", "running"):
                protected.add(upload_id)
        return protected

    @staticmethod
    def _run_inputs_ready(data_root: Path, run_id: str) -> bool:
        base = data_root / run_id / "inputs"
        return (base / "lhs").is_dir() and (base / "rhs").is_dir()

    def _job_status(self, run_id: str) -> str | None:
        path = self.data_root / ".jobs" / f"{run_id}.json"
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
        status = raw.get("status")
        return status if isinstance(status, str) else None

    def cleanup_expired(self, now: float | None = None) -> list[str]:
        """Remove expired sessions; never delete inputs for queued/running uploads."""
        removed: list[str] = []
        if not self.root.is_dir():
            return removed
        moment = now if now is not None else time.time()
        active_uploads = self._upload_ids_with_non_terminal_jobs()
        for session_dir in sorted(self.root.iterdir()):
            if not session_dir.is_dir() or not UPLOAD_ID_RE.match(session_dir.name):
                continue
            try:
                with self._locked(session_dir):
                    meta = self._read_meta(session_dir)
                    if not self._expired(meta, moment):
                        continue
                    upload_id = session_dir.name
                    if upload_id in active_uploads:
                        continue
                    if meta.get("status") == "validated":
                        run_id = meta.get("run_id")
                        if run_id and self._job_status(run_id) in ("queued", "resolving", "running"):
                            continue
                    if meta.get("status") in STATUS_FINAL:
                        run_id = meta.get("run_id")
                        if run_id:
                            status = self._job_status(run_id)
                            if status in ("queued", "resolving", "running"):
                                continue
                            if not self._run_inputs_ready(self.data_root, run_id):
                                continue
                    self._remove_session(session_dir)
                    removed.append(session_dir.name)
            except (OSError, UploadError):
                continue
        return removed

    def _remove_session(self, session_dir: Path) -> None:
        for child in sorted(session_dir.rglob("*"), reverse=True):
            try:
                if child.is_dir() and not child.is_symlink():
                    child.rmdir()
                else:
                    child.unlink()
            except OSError:
                pass
        try:
            session_dir.rmdir()
        except OSError:
            pass

    def create_session(self, payload: object, principal: Principal) -> dict:
        if not isinstance(payload, dict):
            raise UploadError(400, "JSON body must be an object")
        inputs = payload.get("inputs")
        if not isinstance(inputs, dict):
            raise UploadError(400, "inputs must be an object with lhs and rhs")
        normalized: dict[str, dict] = {}
        for side in SIDES:
            entry = inputs.get(side)
            if not isinstance(entry, dict):
                raise UploadError(400, f"inputs.{side} is required")
            mode = entry.get("mode")
            if mode not in MODES:
                raise UploadError(400, f"inputs.{side}.mode must be one of {', '.join(MODES)}")
            normalized[side] = {"mode": mode, "state": "pending", "files": 0, "bytes": 0}

        self.cleanup_expired()
        self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
        now = time.time()
        active = 0
        for existing in self.root.iterdir():
            if not existing.is_dir() or not UPLOAD_ID_RE.match(existing.name):
                continue
            try:
                meta = self._read_meta(existing)
            except UploadError:
                continue
            if meta.get("status") in STATUS_ACTIVE and not self._expired(meta, now):
                owner = meta.get("owner") or {}
                if principal.all_runs or owner.get("principal_id") == principal.id:
                    active += 1
        if active >= self.limits.max_active_sessions:
            raise UploadError(429, "too many active upload sessions")

        upload_id = secrets.token_hex(12)
        session_dir = self.root / upload_id
        try:
            os.mkdir(session_dir, 0o700)
        except FileExistsError:
            raise UploadError(503, "could not allocate an upload id") from None
        for name in ("incoming", "extracted"):
            (session_dir / name).mkdir(mode=0o700)
        meta = {
            "schema_version": 1,
            "upload_id": upload_id,
            "source_id": f"upload-{upload_id}",
            "status": "created",
            "owner": {
                "principal_id": principal.id,
                "principal_kind": (
                    ANONYMOUS_OWNER_KIND if principal.kind.value == ANONYMOUS_OWNER_KIND else principal.kind.value
                ),
            },
            "created_at": now,
            "expires_at": now + self.limits.ttl_sec,
            "inputs": normalized,
            "run_id": None,
        }
        self._write_meta(session_dir, meta)
        return self.public_state(meta)

    def get_session(self, upload_id: str, principal: Principal) -> dict:
        session_dir = self._session_dir(upload_id)
        with self._locked(session_dir):
            meta = self._read_meta(session_dir)
            self._authorize(meta, principal)
            return self.public_state(meta)

    def _side_entry(self, meta: dict, side: str) -> dict:
        if side not in SIDES:
            raise UploadError(400, "side must be lhs or rhs")
        return meta["inputs"][side]

    def _files_registry(self, base: Path) -> UploadPathRegistry:
        registry = UploadPathRegistry(max_files=self.limits.max_files)
        if base.is_dir():
            for path in sorted(base.rglob("*")):
                if path.is_file() and not path.is_symlink():
                    registry.register_file(path.relative_to(base).as_posix())
        return registry

    def _open_session(self, upload_id: str, principal: Principal, *, require_active: bool) -> tuple[Path, dict]:
        session_dir = self._session_dir(upload_id)
        meta = self._read_meta(session_dir)
        self._authorize(meta, principal)
        if require_active:
            self._require_active(meta)
        return session_dir, meta

    def write_archive(self, upload_id: str, side: str, stream, length: int, principal: Principal) -> dict:
        session_dir = self._session_dir(upload_id)
        with self._locked(session_dir):
            meta = self._read_meta(session_dir)
            self._authorize(meta, principal)
            self._require_active(meta)
            entry = self._side_entry(meta, side)
            if entry.get("mode") != "archive":
                raise UploadError(409, f"{side} does not accept an archive")
            if entry.get("state") == "complete":
                raise UploadError(409, f"{side} archive already uploaded")
            if length > self.limits.max_request_bytes:
                raise UploadError(413, f"request body exceeds the limit ({self.limits.max_request_bytes} bytes)")
            incoming = session_dir / "incoming" / side
            incoming.mkdir(mode=0o700, parents=True, exist_ok=True)
            archive_limit = min(self.limits.max_archive_bytes, self.limits.max_request_bytes)
            written = _write_stream(incoming / "archive.zip", stream, length, archive_limit)
            entry.update(state="complete", files=1, bytes=written)
            meta["status"] = "uploading"
            self._write_meta(session_dir, meta)
            return self.public_state(meta)

    def write_file(
        self,
        upload_id: str,
        side: str,
        rel_path: str,
        stream,
        length: int,
        principal: Principal,
    ) -> dict:
        rel = safe_upload_relative_path(rel_path)
        session_dir = self._session_dir(upload_id)
        with self._locked(session_dir):
            meta = self._read_meta(session_dir)
            self._authorize(meta, principal)
            self._require_active(meta)
            entry = self._side_entry(meta, side)
            if entry.get("mode") != "files":
                raise UploadError(409, f"{side} does not accept individual files")
            if int(entry.get("files") or 0) >= self.limits.max_files:
                raise UploadError(413, f"{side} file count limit reached")
            if int(entry.get("bytes") or 0) + max(0, length) > self.limits.max_extracted_bytes:
                raise UploadError(413, f"{side} byte limit would be exceeded")
            if length > self.limits.max_request_bytes:
                raise UploadError(413, f"request body exceeds the limit ({self.limits.max_request_bytes} bytes)")
            base = session_dir / "incoming" / side / "files"
            base.mkdir(mode=0o700, parents=True, exist_ok=True)
            dest = _prepare_parent(base, rel)
            if dest.exists() or dest.is_symlink():
                raise UploadError(409, f"duplicate upload path: {rel}")
            registry = self._files_registry(base)
            try:
                registry.register_file(rel)
            except UploadError as exc:
                if exc.code == 400 and "case-insensitive" in exc.message:
                    raise UploadError(409, f"duplicate upload path: {rel}") from exc
                raise
            file_limit = min(self.limits.max_file_bytes, self.limits.max_request_bytes)
            written = _write_stream(dest, stream, length, file_limit)
            entry["state"] = "complete"
            entry["files"] = int(entry.get("files") or 0) + 1
            entry["bytes"] = int(entry.get("bytes") or 0) + written
            meta["status"] = "uploading"
            self._write_meta(session_dir, meta)
            return self.public_state(meta)

    @staticmethod
    def _extracted_side_ready(session_dir: Path, side: str) -> bool:
        extracted = session_dir / "extracted" / side
        if not extracted.is_dir():
            return False
        return any(p.is_file() and not p.is_symlink() for p in extracted.rglob("*"))

    def finalize(
        self,
        upload_id: str,
        principal: Principal,
        enqueue: Callable[[str, str, str, str], dict],
        lookup_job: Callable[[str], dict | None] | None = None,
    ) -> dict:
        """Validate both sides, extract, enqueue once, and record the run id.

        ``enqueue(upload_id, source_id, lhs_path, rhs_path)`` returns the public
        run payload. Repeated finalize of a finalized session returns that run.
        """
        session_dir = self._session_dir(upload_id)
        with self._locked(session_dir):
            meta = self._read_meta(session_dir)
            self._authorize(meta, principal)
            if meta.get("status") in STATUS_FINAL and meta.get("run_id"):
                return {"run_id": meta["run_id"], "status": "finalized", "upload_id": upload_id}
            if lookup_job is not None:
                existing = lookup_job(upload_id)
                if existing and existing.get("id"):
                    run_id = str(existing["id"])
                    meta["status"] = "finalized"
                    meta["run_id"] = run_id
                    meta["finalized_at"] = meta.get("finalized_at") or time.time()
                    self._write_meta(session_dir, meta)
                    return {
                        "run_id": run_id,
                        "status": "finalized",
                        "upload_id": upload_id,
                        "run": existing,
                    }

            both_extracted = all(
                self._extracted_side_ready(session_dir, side) for side in SIDES
            )
            if meta.get("status") == "validated" and both_extracted:
                pass
            else:
                if meta.get("status") in ("validated", "validating") and not both_extracted:
                    for side in SIDES:
                        _remove_tree(session_dir / "extracted" / side)
                        self._side_entry(meta, side)["tree_sha256"] = None
                    meta["status"] = "uploading"
                    self._write_meta(session_dir, meta)
                self._require_active(meta)
                for side in SIDES:
                    entry = self._side_entry(meta, side)
                    if entry.get("state") != "complete" or int(entry.get("files") or 0) <= 0:
                        raise UploadError(400, f"{side} has no uploaded content")

                meta["status"] = "validating"
                self._write_meta(session_dir, meta)
                try:
                    for side in SIDES:
                        entry = self._side_entry(meta, side)
                        extracted = session_dir / "extracted" / side
                        if entry.get("mode") == "archive":
                            files, byte_count = self._extract_archive(
                                session_dir / "incoming" / side / "archive.zip", extracted
                            )
                        else:
                            files, byte_count = self._install_files(
                                session_dir / "incoming" / side / "files", extracted
                            )
                        digest, checked_files, checked_bytes = tree_digest(extracted)
                        if checked_files != files or checked_bytes != byte_count:
                            raise UploadError(400, "uploaded content changed during finalization")
                        entry.update(
                            files=files,
                            bytes=byte_count,
                            tree_sha256=digest,
                            finalized_at=time.time(),
                        )
                    meta["status"] = "validated"
                    self._write_meta(session_dir, meta)
                except BaseException:
                    self._rollback_extracted(session_dir, meta)
                    meta["status"] = "uploading"
                    self._write_meta(session_dir, meta)
                    raise

            lhs = str(session_dir / "extracted" / "lhs")
            rhs = str(session_dir / "extracted" / "rhs")
            source_id = meta["source_id"]
            try:
                job = enqueue(upload_id, source_id, lhs, rhs)
            except BaseException:
                if meta.get("status") != "validated":
                    self._rollback_extracted(session_dir, meta)
                    meta["status"] = "uploading"
                    for side in SIDES:
                        self._side_entry(meta, side)["tree_sha256"] = None
                self._write_meta(session_dir, meta)
                raise
            meta["status"] = "finalized"
            meta["run_id"] = job.get("id")
            meta["finalized_at"] = time.time()
            self._write_meta(session_dir, meta)
            return {"run_id": job.get("id"), "status": "finalized", "upload_id": upload_id, "run": job}

    def _rollback_extracted(self, session_dir: Path, meta: dict) -> None:
        """Undo finalized trees; files-mode inputs go back to incoming for a retry."""
        for side in SIDES:
            extracted = session_dir / "extracted" / side
            incoming = session_dir / "incoming" / side / "files"
            entry = self._side_entry(meta, side)
            if entry.get("mode") == "files" and extracted.is_dir() and not incoming.exists():
                try:
                    os.replace(extracted, incoming)
                    continue
                except OSError:
                    pass
            _remove_tree(extracted)

    def _install_files(self, source: Path, dest: Path) -> tuple[int, int]:
        if not source.is_dir():
            raise UploadError(400, "no files were uploaded")
        if dest.exists():
            raise UploadError(409, "upload was already finalized")
        try:
            os.replace(source, dest)
        except OSError as exc:
            raise UploadError(500, f"could not finalize upload: {exc}") from None
        digest, files, byte_count = tree_digest(dest)
        del digest
        if files == 0:
            raise UploadError(400, "uploaded side is empty")
        if files > self.limits.max_files or byte_count > self.limits.max_extracted_bytes:
            raise UploadError(413, "uploaded side exceeds the limits")
        return files, byte_count

    def _extract_archive(self, archive: Path, dest: Path) -> tuple[int, int]:
        if not archive.is_file():
            raise UploadError(400, "no archive was uploaded")
        dest.mkdir(mode=0o700, parents=True)
        files = 0
        total = 0
        registry = UploadPathRegistry(max_files=self.limits.max_files)
        try:
            with zipfile.ZipFile(archive) as zf:
                infos = zf.infolist()
                if len(infos) > self.limits.max_archive_entries:
                    raise UploadError(413, "archive has too many entries")
                for info in infos:
                    if info.flag_bits & 0x1:
                        raise UploadError(400, "encrypted archives are not supported")
                    raw_name = info.filename
                    is_dir = raw_name.endswith("/")
                    rel = safe_upload_relative_path(raw_name[:-1] if is_dir else raw_name)
                    mode = (info.external_attr >> 16) & 0xFFFF
                    kind = stat.S_IFMT(mode)
                    if kind == stat.S_IFLNK:
                        raise UploadError(400, "archive contains a symbolic link")
                    if kind not in (0, stat.S_IFREG, stat.S_IFDIR):
                        raise UploadError(400, "archive contains a special file")
                    if is_dir or kind == stat.S_IFDIR:
                        registry.register_dir(rel)
                        _prepare_parent(dest, rel + "/x")
                        continue
                    registry.register_file(rel)
                    if info.file_size > self.limits.max_file_bytes:
                        raise UploadError(413, f"archive member exceeds the file limit: {rel}")
                    if total + info.file_size > self.limits.max_extracted_bytes:
                        raise UploadError(413, "archive exceeds the extracted byte limit")
                    if info.file_size > 1_048_576 and (
                        info.compress_size <= 0
                        or info.file_size > info.compress_size * self.limits.max_compression_ratio
                    ):
                        raise UploadError(413, "archive member exceeds the compression ratio limit")
                    target = _prepare_parent(dest, rel)
                    if target.exists() or target.is_symlink():
                        raise UploadError(400, "archive contains duplicate paths")
                    fd = _open_new_file(target)
                    written = 0
                    try:
                        src = zf.open(info)
                    except NotImplementedError as exc:
                        raise UploadError(400, "unsupported archive compression") from exc
                    with src, os.fdopen(fd, "wb") as out:
                        while True:
                            chunk = src.read(CHUNK)
                            if not chunk:
                                break
                            written += len(chunk)
                            if written > info.file_size or total + written > self.limits.max_extracted_bytes:
                                raise UploadError(413, "archive exceeds the extracted byte limit")
                            out.write(chunk)
                        out.flush()
                        os.fsync(out.fileno())
                    if written != info.file_size:
                        raise UploadError(400, "archive member is truncated")
                    total += written
                    files += 1
            if files == 0:
                raise UploadError(400, "archive contains no files")
            if files > self.limits.max_files:
                raise UploadError(413, "archive exceeds the file count limit")
        except zipfile.BadZipFile:
            _remove_tree(dest)
            raise UploadError(400, "archive is not a valid ZIP file") from None
        except BaseException:
            _remove_tree(dest)
            raise
        return files, total


def _remove_tree(root: Path) -> None:
    if not root.exists() and not root.is_symlink():
        return
    for child in sorted(root.rglob("*"), reverse=True):
        try:
            if child.is_dir() and not child.is_symlink():
                child.rmdir()
            else:
                child.unlink()
        except OSError:
            pass
    try:
        root.rmdir()
    except OSError:
        pass
