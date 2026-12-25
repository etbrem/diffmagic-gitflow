#!/usr/bin/env python3
"""Run queue for Diffmagic Docker serve (POST /api/runs) with persistence and dedupe."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import threading
import time
import uuid
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Callable

from repo_git import (
    coalesce_run_shas,
    dedupe_key,
    needs_async_resolution,
    parse_github_refs,
    validate_sha_label,
)
from retention import apply_retention
from access_policy import AuthMode, auth_mode, trusted_anonymous_owner
from run_discovery import validate_run_id
from server_config import ServerConfig
from git_security import sanitized_git_environment, public_cache_root
from repo_admission import AdmissionError, admit_public_repository
from request_log import log_event

GITHUB_HTTPS = re.compile(
    r"^https://github\.com/(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+?)(?:\.git)?/?$",
    re.IGNORECASE,
)
GITHUB_SLUG = re.compile(r"^(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+)$")
LOG_TAIL_BYTES = 16_384


@dataclass
class RunJob:
    id: str
    repo: str
    before: str
    after: str
    status: str  # queued | resolving | running | done | failed
    created_at: float
    started_at: float | None = None
    finished_at: float | None = None
    error: str | None = None
    artifact_name: str | None = None
    log_path: str | None = None
    dedupe_key: str | None = None
    cached_hit: bool = False
    sha_resolution: dict | None = None
    request_before: str = ""
    request_after: str = ""
    request_commit: str = ""
    principal_id: str | None = None
    principal_kind: str | None = None
    source_kind: str = "repository"  # repository | upload
    upload_id: str | None = None
    source_id: str | None = None

    def to_public(self, log_tail: str | None = None) -> dict:
        payload = {
            "id": self.id,
            "status": self.status,
            "source_kind": self.source_kind,
            "created_at": self.created_at,
        }
        if self.source_kind == "upload":
            payload["source_id"] = self.source_id
            payload["upload_id"] = self.upload_id
        else:
            payload["source_repository"] = self.repo
            payload["before"] = self.before
            payload["after"] = self.after
        if self.started_at is not None:
            payload["started_at"] = self.started_at
        if self.finished_at is not None:
            payload["finished_at"] = self.finished_at
        if self.error:
            payload["error"] = self.error
        if self.artifact_name:
            payload["artifact_name"] = self.artifact_name
        if log_tail is not None:
            payload["log_tail"] = log_tail
        if self.cached_hit:
            payload["cached"] = True
        if self.sha_resolution:
            payload["sha_resolution"] = self.sha_resolution
        return payload


def normalize_public_repo(repo_url: str) -> str:
    value = (repo_url or "").strip()
    if not value:
        raise ValueError("repo_url is required")
    match = GITHUB_HTTPS.match(value)
    if match:
        return f"{match.group('owner')}/{match.group('repo')}"
    match = GITHUB_SLUG.match(value)
    if match:
        return f"{match.group('owner')}/{match.group('repo')}"
    raise ValueError("repo_url must be https://github.com/OWNER/REPO or OWNER/REPO (public GitHub only)")


def validate_sha(label: str, value: str) -> str:
    return validate_sha_label(label, value)


def normalize_run_request(
    repo_url: str,
    before: str = "",
    after: str = "",
    *,
    commit: str = "",
) -> tuple[str, str, str, str, dict | None]:
    """
    Parse repo URL / GitHub compare links and return (repo_slug, before, after, commit, url_parse).
    """
    url_parse: dict | None = None
    repo_raw = (repo_url or "").strip()
    parsed = parse_github_refs(repo_raw)
    if parsed and "repo" in parsed:
        repo_raw = parsed["repo"]
        url_parse = {k: v for k, v in parsed.items() if k != "repo"}
    if not repo_raw:
        gh = parse_github_refs((before or "").strip()) or parse_github_refs((after or "").strip())
        if gh and "repo" in gh:
            repo_raw = gh["repo"]
            url_parse = {k: v for k, v in gh.items() if k != "repo"}
    repo = normalize_public_repo(repo_raw)
    before_v = (before or "").strip()
    after_v = (after or "").strip()
    commit_v = (commit or "").strip()
    if url_parse:
        before_v = before_v or url_parse.get("before", "")
        after_v = after_v or url_parse.get("after", "")
        commit_v = commit_v or url_parse.get("commit", "")
    return repo, before_v, after_v, commit_v, url_parse


def read_log_tail(path: Path | None) -> str:
    if path is None or not path.is_file():
        return ""
    try:
        data = path.read_bytes()
        if len(data) <= LOG_TAIL_BYTES:
            return data.decode("utf-8", errors="replace")
        return data[-LOG_TAIL_BYTES:].decode("utf-8", errors="replace")
    except OSError:
        return ""


class _CachedRedirect(Exception):
    def __init__(self, job: RunJob) -> None:
        self.job = job


class RunQueue:
    def __init__(
        self,
        data_root: Path,
        *,
        config: ServerConfig | None = None,
        diffmagic_bin: str = "/usr/local/bin/diffmagic",
        allow_post: bool | None = None,
        timeout_sec: int | None = None,
        on_complete: Callable[[], None] | None = None,
        worker_enabled: bool = True,
    ) -> None:
        self.data_root = data_root.resolve()
        self.config = config or ServerConfig.from_environ()
        self.jobs_dir = self.data_root / ".jobs"
        self.dedupe_path = self.jobs_dir / "dedupe-index.json"
        self.diffmagic_bin = diffmagic_bin
        if allow_post is not None:
            self.allow_post = allow_post
        else:
            self.allow_post = self.config.allow_post_runs
        self.timeout_sec = timeout_sec if timeout_sec is not None else self.config.run_timeout_sec
        self.max_queue_length = self.config.max_queue_length
        self.on_complete = on_complete
        self._worker_enabled = worker_enabled
        self.max_parallel_runs = max(1, int(getattr(self.config, "max_parallel_runs", 1) or 1))
        self._lock = threading.Lock()
        self._jobs: dict[str, RunJob] = {}
        self._dedupe_index: dict[str, str] = {}
        self._wake = threading.Condition()
        self._worker_lock = threading.Lock()
        self._retention_lock = threading.Lock()
        self._workers: list[threading.Thread] = []
        self._shutdown = False
        if self.allow_post:
            self.jobs_dir.mkdir(parents=True, exist_ok=True)
            self._load_dedupe_index()
            self._load_jobs_from_disk()
            self._recover_interrupted()
            if self._worker_enabled:
                self._ensure_worker()

    def start_worker(self) -> None:
        """Start (or wake) the background worker after jobs were enqueued with it disabled."""
        self._worker_enabled = True
        self._ensure_worker()
        self._notify()

    def _load_dedupe_index(self) -> None:
        if not self.dedupe_path.is_file():
            return
        try:
            raw = json.loads(self.dedupe_path.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                self._dedupe_index = {str(k): str(v) for k, v in raw.items()}
        except (OSError, json.JSONDecodeError):
            self._dedupe_index = {}

    def _save_dedupe_index(self) -> None:
        self.dedupe_path.write_text(json.dumps(self._dedupe_index, indent=2, sort_keys=True), encoding="utf-8")

    def _load_jobs_from_disk(self) -> None:
        for path in sorted(self.jobs_dir.glob("*.json")):
            if path.name == "dedupe-index.json":
                continue
            stem = path.stem
            if not validate_run_id(stem):
                continue
            try:
                raw = json.loads(path.read_text(encoding="utf-8"))
                job = RunJob(**{k: raw[k] for k in RunJob.__dataclass_fields__ if k in raw})
            except (OSError, json.JSONDecodeError, TypeError, KeyError):
                continue
            if job.id != stem:
                continue
            self._jobs[stem] = job

    def _recover_interrupted(self) -> None:
        changed = False
        with self._lock:
            for job in self._jobs.values():
                if job.status in ("running", "resolving"):
                    job.status = "failed"
                    job.finished_at = time.time()
                    job.error = "Interrupted by server restart"
                    self._persist(job)
                    changed = True
        if changed:
            self._notify()

    def _persist(self, job: RunJob) -> None:
        path = self.jobs_dir / f"{job.id}.json"
        path.write_text(json.dumps(asdict(job), indent=2), encoding="utf-8")

    def _notify(self) -> None:
        with self._wake:
            self._wake.notify_all()

    def _ensure_worker(self) -> None:
        if self._shutdown or not self._worker_enabled:
            return
        with self._worker_lock:
            self._workers = [worker for worker in self._workers if worker.is_alive()]
            while len(self._workers) < self.max_parallel_runs:
                index = len(self._workers) + 1
                worker = threading.Thread(
                    target=self._worker_loop,
                    name=f"diffmagic-run-queue-{index}",
                    daemon=True,
                )
                self._workers.append(worker)
                worker.start()

    def shutdown_and_join(self, timeout: float = 30.0) -> None:
        """Stop the background workers and wait for them to exit (tests and graceful teardown)."""
        with self._worker_lock:
            workers = list(self._workers)
        if not workers:
            return
        self._shutdown = True
        self._notify()
        deadline = time.monotonic() + max(0.1, float(timeout))
        for worker in workers:
            worker.join(timeout=max(0.1, deadline - time.monotonic()))
        if any(worker.is_alive() for worker in workers):
            raise RuntimeError("RunQueue worker did not stop within timeout")
        with self._worker_lock:
            self._workers = [worker for worker in self._workers if worker.is_alive()]

    def posts_enabled(self) -> bool:
        return self.allow_post

    def active_count(self) -> int:
        with self._lock:
            return sum(
                1
                for j in self._jobs.values()
                if j.status in ("queued", "resolving", "running")
            )

    def _resolve_job_shas(self, job: RunJob) -> None:
        cache_root = public_cache_root(self.config.repo_cache, mode=auth_mode(self.config).value)
        log_path = Path(job.log_path) if job.log_path else self.jobs_dir / f"{job.id}.log"
        with log_path.open("ab") as log_fp:
            log_fp.write(b"\n--- resolving commit range (git) ---\n")
        before_sha, after_sha, meta = coalesce_run_shas(
            cache_root,
            job.repo,
            before=job.request_before or job.before,
            after=job.request_after or job.after,
            commit=job.request_commit,
        )
        key = dedupe_key(job.repo, before_sha, after_sha)
        existing = self._find_dedupe_job(key, principal_id=job.principal_id)
        with self._lock:
            if existing is not None and existing.id != job.id:
                job.status = "done"
                job.finished_at = time.time()
                job.before = before_sha
                job.after = after_sha
                job.sha_resolution = meta or None
                job.dedupe_key = key
                job.cached_hit = True
                job.artifact_name = existing.artifact_name
                self._persist(job)
                raise _CachedRedirect(existing)

            job.before = before_sha
            job.after = after_sha
            job.sha_resolution = meta or None
            job.dedupe_key = key
            self._persist(job)

    def _scope_dedupe_key(self, key: str, principal_id: str | None) -> str:
        if auth_mode(self.config) == AuthMode.MULTI and principal_id:
            return f"{principal_id}:{key}"
        return key

    def _find_dedupe_job(self, key: str, *, principal_id: str | None = None) -> RunJob | None:
        key = self._scope_dedupe_key(key, principal_id)
        job_id = self._dedupe_index.get(key)
        if job_id:
            job = self._jobs.get(job_id)
            if job and job.status == "done" and self._artifact_exists(job):
                job.cached_hit = True
                return job
        with self._lock:
            for job in self._jobs.values():
                if job.dedupe_key == key and job.status == "done" and self._artifact_exists(job):
                    job.cached_hit = True
                    self._dedupe_index[key] = job.id
                    self._save_dedupe_index()
                    return job
        return None

    def _artifact_exists(self, job: RunJob) -> bool:
        out_dir = self.data_root / job.id
        if not out_dir.is_dir():
            return False
        for child in out_dir.iterdir():
            if child.is_dir() and (child / "manifest.json").is_file():
                return True
        return bool(list(out_dir.glob("*.zip")))

    def enqueue(
        self,
        repo_url: str,
        before: str = "",
        after: str = "",
        *,
        commit: str = "",
        principal_id: str | None = None,
        principal_kind: str | None = None,
    ) -> RunJob:
        if not self.allow_post:
            raise PermissionError("POST /api/runs is disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)")
        repo, before_v, after_v, commit_v, _url_meta = normalize_run_request(
            repo_url, before, after, commit=commit
        )
        if not before_v and not after_v and not commit_v:
            raise ValueError(
                "Provide before and after SHAs, a single commit/after SHA, or a GitHub compare URL"
            )

        defer_resolution = needs_async_resolution(before_v, after_v, commit_v)
        before_sha = ""
        after_sha = ""
        key = None
        sha_resolution = None
        if not defer_resolution:
            before_sha = validate_sha("before", before_v)
            after_sha = validate_sha("after", after_v)
            key = dedupe_key(repo, before_sha, after_sha)
            existing = self._find_dedupe_job(key, principal_id=principal_id)
            if existing is not None:
                return existing

        with self._lock:
            active = sum(
                1
                for j in self._jobs.values()
                if j.status in ("queued", "resolving", "running")
            )
            if active >= self.max_queue_length:
                raise OverflowError(
                    f"Queue is full ({active} jobs, limit {self.max_queue_length}); try again later"
                )

        job_id = uuid.uuid4().hex[:12]
        log_path = self.jobs_dir / f"{job_id}.log"
        job = RunJob(
            id=job_id,
            repo=repo,
            before=before_sha or before_v,
            after=after_sha or after_v,
            status="queued",
            created_at=time.time(),
            log_path=str(log_path),
            dedupe_key=key,
            sha_resolution=sha_resolution,
            request_before=before_v,
            request_after=after_v,
            request_commit=commit_v,
            principal_id=principal_id,
            principal_kind=principal_kind,
        )
        with self._lock:
            self._jobs[job_id] = job
            self._persist(job)
        self._notify()
        self._ensure_worker()
        return job

    def upload_side_dir(self, upload_id: str, side: str) -> Path:
        """Staged finalized tree under ``.uploads`` (validation only)."""
        if side not in ("lhs", "rhs"):
            raise ValueError("side must be lhs or rhs")
        if not re.fullmatch(r"[0-9a-f]{24}", upload_id or ""):
            raise ValueError("invalid upload id")
        return self.data_root / ".uploads" / upload_id / "extracted" / side

    @staticmethod
    def run_input_dir(data_root: Path, run_id: str, side: str) -> Path:
        if side not in ("lhs", "rhs"):
            raise ValueError("side must be lhs or rhs")
        return data_root / run_id / "inputs" / side

    def find_upload_job(self, upload_id: str) -> RunJob | None:
        with self._lock:
            for job in self._jobs.values():
                if job.source_kind == "upload" and job.upload_id == upload_id:
                    return job
        return None

    def find_upload_job_public(self, upload_id: str) -> dict | None:
        job = self.find_upload_job(upload_id)
        if job is None:
            return None
        log_tail = read_log_tail(Path(job.log_path) if job.log_path else None)
        return job.to_public(log_tail=log_tail)

    def _promote_upload_inputs(self, job_id: str, lhs_src: Path, rhs_src: Path) -> tuple[Path, Path]:
        """Copy validated staging trees into the run-owned input directory."""
        lhs_dest = self.run_input_dir(self.data_root, job_id, "lhs")
        rhs_dest = self.run_input_dir(self.data_root, job_id, "rhs")
        if lhs_dest.is_dir() and rhs_dest.is_dir():
            return lhs_dest, rhs_dest
        lhs_dest.parent.mkdir(parents=True, exist_ok=True)
        if lhs_dest.exists() or rhs_dest.exists():
            raise ValueError("run input directory is already partially prepared")
        shutil.copytree(lhs_src, lhs_dest)
        shutil.copytree(rhs_src, rhs_dest)
        return lhs_dest, rhs_dest

    def enqueue_upload(
        self,
        upload_id: str,
        source_id: str,
        lhs_path: str,
        rhs_path: str,
        *,
        principal_id: str | None = None,
        principal_kind: str | None = None,
    ) -> RunJob:
        """Queue a run over finalized upload trees; no repo admission/SHA/dedupe."""
        if not self.allow_post:
            raise PermissionError("POST /api/runs is disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)")
        if not isinstance(source_id, str) or not source_id or len(source_id) > 128:
            raise ValueError("invalid source id")
        for side, given in (("lhs", lhs_path), ("rhs", rhs_path)):
            expected = self.upload_side_dir(upload_id, side).resolve()
            try:
                actual = Path(given).resolve()
            except (OSError, TypeError) as exc:
                raise ValueError(f"invalid {side} path") from exc
            if actual != expected or not actual.is_dir():
                raise ValueError(f"{side} path is not the finalized upload tree")

        # Idempotent finalize: one run per upload session, including after a crash
        # between a successful enqueue and the session metadata write.
        with self._lock:
            for existing in self._jobs.values():
                if existing.source_kind == "upload" and existing.upload_id == upload_id:
                    return existing
            active = sum(
                1 for j in self._jobs.values() if j.status in ("queued", "resolving", "running")
            )
            if active >= self.max_queue_length:
                raise OverflowError(
                    f"Queue is full ({active} jobs, limit {self.max_queue_length}); try again later"
                )

        job_id = uuid.uuid4().hex[:12]
        lhs_src = Path(lhs_path).resolve()
        rhs_src = Path(rhs_path).resolve()
        lhs_dest, rhs_dest = self._promote_upload_inputs(job_id, lhs_src, rhs_src)
        job = RunJob(
            id=job_id,
            repo="",
            before="",
            after="",
            status="queued",
            created_at=time.time(),
            log_path=str(self.jobs_dir / f"{job_id}.log"),
            principal_id=principal_id,
            principal_kind=principal_kind,
            source_kind="upload",
            upload_id=upload_id,
            source_id=source_id,
        )
        with self._lock:
            self._jobs[job_id] = job
            self._persist(job)
        _ = lhs_dest, rhs_dest
        self._notify()
        self._ensure_worker()
        return job

    def get(self, job_id: str) -> RunJob | None:
        with self._lock:
            return self._jobs.get(job_id)

    def get_public(self, job_id: str) -> dict | None:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                return None
            log_tail = read_log_tail(Path(job.log_path) if job.log_path else None)
            return job.to_public(log_tail=log_tail)

    def forget(self, job_id: str) -> int:
        """Drop one finished job's records (json, log, dedupe entries). Returns bytes freed."""
        paths = [self.jobs_dir / f"{job_id}.json", self.jobs_dir / f"{job_id}.log"]
        with self._lock:
            self._jobs.pop(job_id, None)
            stale = [key for key, value in self._dedupe_index.items() if value == job_id]
            for key in stale:
                self._dedupe_index.pop(key, None)
            if stale:
                self._save_dedupe_index()
        freed = 0
        for path in paths:
            try:
                if path.is_file():
                    freed += path.stat().st_size
                    path.unlink()
            except OSError:
                continue
        return freed

    def list_active(self) -> list[dict]:
        with self._lock:
            out = []
            for job in self._jobs.values():
                if job.status in ("queued", "resolving", "running"):
                    log_tail = read_log_tail(Path(job.log_path) if job.log_path else None)
                    out.append(job.to_public(log_tail=log_tail))
            return sorted(out, key=lambda item: item["created_at"])

    def list_active_for_principal(self, principal_id: str) -> list[dict]:
        with self._lock:
            out = []
            for job in self._jobs.values():
                if trusted_anonymous_owner(self.data_root, job.id) != principal_id:
                    continue
                if job.status in ("queued", "resolving", "running"):
                    log_tail = read_log_tail(Path(job.log_path) if job.log_path else None)
                    out.append(job.to_public(log_tail=log_tail))
            return sorted(out, key=lambda item: item["created_at"])

    def _worker_loop(self) -> None:
        while not self._shutdown:
            with self._wake:
                self._wake.wait(timeout=2.0)
            if self._shutdown:
                break
            job = self._pick_next()
            if job is None:
                continue
            self._execute(job)

    def _pick_next(self) -> RunJob | None:
        with self._lock:
            active = sum(
                1 for j in self._jobs.values() if j.status in ("running", "resolving")
            )
            if active >= self.max_parallel_runs:
                return None
            for job in sorted(self._jobs.values(), key=lambda j: j.created_at):
                if job.status == "queued":
                    job.started_at = time.time()
                    if job.source_kind == "repository" and needs_async_resolution(
                        job.request_before, job.request_after, job.request_commit
                    ):
                        job.status = "resolving"
                    else:
                        job.status = "running"
                    self._persist(job)
                    return job
        return None

    def _execute(self, job: RunJob) -> None:
        out_dir = self.data_root / job.id
        log_path = Path(job.log_path) if job.log_path else self.jobs_dir / f"{job.id}.log"
        try:
            if job.source_kind == "repository" and auth_mode(self.config) == AuthMode.MULTI:
                try:
                    admit_public_repository(job.repo, phase="execute")
                except AdmissionError as exc:
                    log_event("repository.admission.denied", phase="execute", reason=exc.reason)
                    raise
            if job.status == "resolving":
                try:
                    self._resolve_job_shas(job)
                except _CachedRedirect:
                    if self.on_complete:
                        try:
                            self.on_complete()
                        except Exception:
                            pass
                    return
                except ValueError as exc:
                    with self._lock:
                        job.status = "failed"
                        job.finished_at = time.time()
                        job.error = str(exc)
                        self._persist(job)
                    return
                with self._lock:
                    job.status = "running"
                    self._persist(job)
        except AdmissionError:
            with self._lock:
                job.status = "failed"
                job.finished_at = time.time()
                job.error = "Repository is not available for anonymous analysis"
                self._persist(job)
            return
        except Exception as exc:
            with self._lock:
                job.status = "failed"
                job.finished_at = time.time()
                job.error = str(exc)
                self._persist(job)
            return

        if job.source_kind == "repository" and auth_mode(self.config) == AuthMode.MULTI:
            try:
                admit_public_repository(job.repo, phase="execute")
            except AdmissionError as exc:
                log_event("repository.admission.denied", phase="execute", reason=exc.reason)
                with self._lock:
                    job.status = "failed"
                    job.finished_at = time.time()
                    job.error = "Repository is not available for anonymous analysis"
                    self._persist(job)
                return

        out_dir.mkdir(parents=True, exist_ok=True)
        env = sanitized_git_environment(os.environ.copy(), mode=auth_mode(self.config).value)
        env["DIFFMAGIC_AUTH_MODE"] = auth_mode(self.config).value
        env["DIFFMAGIC_REPO_CACHE"] = str(self.config.repo_cache)
        if self.config.max_repo_bytes > 0:
            env["DIFFMAGIC_MAX_REPO_BYTES"] = str(self.config.max_repo_bytes)
        if job.source_kind == "upload":
            lhs = self.run_input_dir(self.data_root, job.id, "lhs")
            rhs = self.run_input_dir(self.data_root, job.id, "rhs")
            cmd = [
                self.diffmagic_bin,
                "run-upload",
                "--lhs",
                str(lhs),
                "--rhs",
                str(rhs),
                "--out",
                str(out_dir),
                "--source-id",
                str(job.source_id),
            ]
            log_line = f"\n--- diffmagic run-upload {job.source_id} ---\n"
        else:
            cmd = [
                self.diffmagic_bin,
                "run",
                job.repo,
                job.before,
                job.after,
                "--out",
                str(out_dir),
            ]
            log_line = f"\n--- diffmagic run {job.repo} {job.before} -> {job.after} ---\n"
        try:
            with log_path.open("ab") as log_fp:
                log_fp.write(log_line.encode())
                log_fp.flush()
                result = subprocess.run(
                    cmd,
                    stdout=log_fp,
                    stderr=subprocess.STDOUT,
                    timeout=self.timeout_sec,
                    check=False,
                    env=env,
                )
            if result.returncode != 0:
                raise subprocess.CalledProcessError(result.returncode, cmd)
            artifact_name = self._detect_artifact_name(out_dir)
            with self._lock:
                job.status = "done"
                job.finished_at = time.time()
                job.artifact_name = artifact_name
                if job.dedupe_key:
                    scoped = self._scope_dedupe_key(job.dedupe_key, job.principal_id)
                    self._dedupe_index[scoped] = job.id
                    self._save_dedupe_index()
                self._persist(job)
            with self._lock:
                protect = {
                    j.id
                    for j in self._jobs.values()
                    if j.status in ("queued", "resolving", "running")
                }
            with self._retention_lock:
                apply_retention(
                    self.data_root,
                    max_runs=self.config.max_runs,
                    max_data_bytes=self.config.max_data_bytes,
                    max_run_age_sec=self.config.max_run_age_sec,
                    protect_ids=protect,
                )
        except subprocess.TimeoutExpired:
            with self._lock:
                job.status = "failed"
                job.finished_at = time.time()
                job.error = f"Run exceeded timeout ({self.timeout_sec}s)"
                self._persist(job)
        except (subprocess.CalledProcessError, OSError) as exc:
            with self._lock:
                job.status = "failed"
                job.finished_at = time.time()
                job.error = str(exc)
                self._persist(job)
        finally:
            self._notify()
            if self.on_complete:
                try:
                    self.on_complete()
                except Exception:
                    pass

    @staticmethod
    def _detect_artifact_name(out_dir: Path) -> str | None:
        for child in sorted(out_dir.iterdir()) if out_dir.is_dir() else []:
            if child.is_dir() and (child / "manifest.json").is_file():
                try:
                    manifest = json.loads((child / "manifest.json").read_text(encoding="utf-8"))
                    return manifest.get("artifact_name") or child.name
                except (OSError, json.JSONDecodeError):
                    return child.name
        zips = list(out_dir.glob("*.zip"))
        if zips:
            return zips[0].stem
        return None
