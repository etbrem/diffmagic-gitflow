#!/usr/bin/env python3
"""Single-worker run queue for Diffmagic Docker serve (POST /api/runs)."""
from __future__ import annotations

import json
import os
import re
import subprocess
import threading
import time
import uuid
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Callable

GITHUB_HTTPS = re.compile(
    r"^https://github\.com/(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+?)(?:\.git)?/?$",
    re.IGNORECASE,
)
GITHUB_SLUG = re.compile(r"^(?P<owner>[A-Za-z0-9_.-]+)/(?P<repo>[A-Za-z0-9_.-]+)$")
SHA_RE = re.compile(r"^[0-9a-fA-F]{7,40}$")
LOG_TAIL_BYTES = 16_384


@dataclass
class RunJob:
    id: str
    repo: str
    before: str
    after: str
    status: str  # queued | running | done | failed
    created_at: float
    started_at: float | None = None
    finished_at: float | None = None
    error: str | None = None
    artifact_name: str | None = None
    log_path: str | None = None

    def to_public(self, log_tail: str | None = None) -> dict:
        payload = {
            "id": self.id,
            "status": self.status,
            "source_repository": self.repo,
            "before": self.before,
            "after": self.after,
            "created_at": self.created_at,
        }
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
    sha = (value or "").strip()
    if not SHA_RE.fullmatch(sha):
        raise ValueError(f"{label} must be a git commit SHA (7–40 hex digits)")
    return sha.lower()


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


class RunQueue:
    def __init__(
        self,
        data_root: Path,
        *,
        diffmagic_bin: str = "/usr/local/bin/diffmagic",
        allow_post: bool | None = None,
        timeout_sec: int | None = None,
        on_complete: Callable[[], None] | None = None,
    ) -> None:
        self.data_root = data_root.resolve()
        self.jobs_dir = self.data_root / ".jobs"
        self.diffmagic_bin = diffmagic_bin
        self.allow_post = allow_post if allow_post is not None else os.environ.get("DIFFMAGIC_ALLOW_POST_RUNS", "1") != "0"
        timeout_env = os.environ.get("DIFFMAGIC_RUN_TIMEOUT_SEC", "7200")
        self.timeout_sec = timeout_sec if timeout_sec is not None else max(60, int(timeout_env))
        self.on_complete = on_complete
        self._lock = threading.Lock()
        self._jobs: dict[str, RunJob] = {}
        self._wake = threading.Event()
        self._worker: threading.Thread | None = None
        if self.allow_post:
            self.jobs_dir.mkdir(parents=True, exist_ok=True)
            self._load_jobs_from_disk()

    def _load_jobs_from_disk(self) -> None:
        for path in sorted(self.jobs_dir.glob("*.json")):
            try:
                raw = json.loads(path.read_text(encoding="utf-8"))
                job = RunJob(**{k: raw[k] for k in RunJob.__dataclass_fields__ if k in raw})
                self._jobs[job.id] = job
            except (OSError, json.JSONDecodeError, TypeError, KeyError):
                continue
        self._ensure_worker()

    def _persist(self, job: RunJob) -> None:
        path = self.jobs_dir / f"{job.id}.json"
        path.write_text(json.dumps(asdict(job), indent=2), encoding="utf-8")

    def _ensure_worker(self) -> None:
        if self._worker and self._worker.is_alive():
            return
        self._worker = threading.Thread(target=self._worker_loop, name="diffmagic-run-queue", daemon=True)
        self._worker.start()

    def posts_enabled(self) -> bool:
        return self.allow_post

    def enqueue(self, repo_url: str, before: str, after: str) -> RunJob:
        if not self.allow_post:
            raise PermissionError("POST /api/runs is disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)")
        repo = normalize_public_repo(repo_url)
        before_sha = validate_sha("before", before)
        after_sha = validate_sha("after", after)
        job_id = uuid.uuid4().hex[:12]
        log_path = self.jobs_dir / f"{job_id}.log"
        job = RunJob(
            id=job_id,
            repo=repo,
            before=before_sha,
            after=after_sha,
            status="queued",
            created_at=time.time(),
            log_path=str(log_path),
        )
        with self._lock:
            if any(j.status in ("queued", "running") for j in self._jobs.values()):
                raise RuntimeError("Another run is already queued or running (single-job queue)")
            self._jobs[job_id] = job
            self._persist(job)
        self._wake.set()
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

    def list_active(self) -> list[dict]:
        with self._lock:
            out = []
            for job in self._jobs.values():
                if job.status in ("queued", "running"):
                    log_tail = read_log_tail(Path(job.log_path) if job.log_path else None)
                    out.append(job.to_public(log_tail=log_tail))
            return sorted(out, key=lambda item: item["created_at"])

    def _worker_loop(self) -> None:
        while True:
            self._wake.wait(timeout=2.0)
            self._wake.clear()
            job = self._pick_next()
            if job is None:
                continue
            self._execute(job)

    def _pick_next(self) -> RunJob | None:
        with self._lock:
            for job in sorted(self._jobs.values(), key=lambda j: j.created_at):
                if job.status == "queued":
                    job.status = "running"
                    job.started_at = time.time()
                    self._persist(job)
                    return job
        return None

    def _execute(self, job: RunJob) -> None:
        out_dir = self.data_root / job.id
        log_path = Path(job.log_path) if job.log_path else self.jobs_dir / f"{job.id}.log"
        out_dir.mkdir(parents=True, exist_ok=True)
        cmd = [
            self.diffmagic_bin,
            "run",
            job.repo,
            job.before,
            job.after,
            "--out",
            str(out_dir),
        ]
        try:
            with log_path.open("ab") as log_fp:
                log_fp.write(f"\n--- diffmagic run {job.repo} {job.before} -> {job.after} ---\n".encode())
                log_fp.flush()
                result = subprocess.run(
                    cmd,
                    stdout=log_fp,
                    stderr=subprocess.STDOUT,
                    timeout=self.timeout_sec,
                    check=False,
                )
            if result.returncode != 0:
                raise subprocess.CalledProcessError(result.returncode, cmd)
            artifact_name = self._detect_artifact_name(out_dir)
            with self._lock:
                job.status = "done"
                job.finished_at = time.time()
                job.artifact_name = artifact_name
                self._persist(job)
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