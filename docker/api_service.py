#!/usr/bin/env python3
"""Shared REST/MCP API over run queue + on-disk artifacts."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Callable, Iterator

import github_source
from repo_admission import AdmissionError, admit_public_repository
from git_security import git_command, sanitized_git_environment, public_cache_root
from request_log import log_event
from access_policy import (
    ANONYMOUS_OWNER_KIND,
    AuthMode,
    PolicyError,
    Principal,
    RequestContext,
    ResolvedPrincipal,
    authorize_run_access,
    auth_mode,
    list_trusted_job_run_ids,
    resolve_principal,
)
from request_scope import current_resolved, principal_scope as _principal_scope
from rate_limit import TokenBucketLimiter
from semantic_report import Projection, ProjectionError
from repo_git import safe_repo_relative_path, validate_sha_label
from run_discovery import (
    artifact_file_size,
    artifact_zip_path,
    discover_runs,
    load_manifest,
    read_artifact_file,
    read_artifact_file_slice,
    resolve_artifact_dir,
    resolve_run,
    validate_run_id,
)
from run_queue import RunQueue, normalize_run_request
from server_config import ServerConfig
from upload_sessions import UploadError, UploadStore

CACHE_ROOT = Path(os.environ.get("DIFFMAGIC_REPO_CACHE", "/cache/repos"))
PIPELINE_LOG_TAIL_BYTES = 262_144
MAX_SOURCE_LINES = 400
MAX_SOURCE_LINE_CHARS = 400
OUTPUT_NAMES = (
    "lhs.json",
    "rhs.json",
    "result.txt",
    "log.txt",
    "diff_components.json",
    "diff_nodes.json",
    "precomputed_diffs.json",
)
# Run-level files next to outputs/ (readable through get_output_file).
RUN_FILE_NAMES = (
    "manifest.json",
    "input-diff.patch",
    "provenance.txt",
    "timings.json",
    "timings_detail.jsonl",
    "log.txt",
)


class ApiError(Exception):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class ApiService:
    def __init__(
        self,
        data_root: Path,
        config: ServerConfig | None = None,
        *,
        queue: RunQueue | None = None,
        rate_limiter: TokenBucketLimiter | None = None,
        public_base_url: str | None = None,
        max_output_bytes: int | None = None,
        source_fetcher: Callable[[str, str, str], bytes | None] | None = None,
    ) -> None:
        self.data_root = data_root.resolve()
        self.config = config or ServerConfig.from_environ()
        # Per-file GitHub fallback for cache misses. Tests inject their own fetcher (or
        # None) so offline suites never reach the network.
        if source_fetcher is not None:
            self.source_fetcher = source_fetcher
        else:
            if not self.config.github_fetch:
                self.source_fetcher = None
            elif auth_mode(self.config) == AuthMode.MULTI:
                self.source_fetcher = lambda repository, rev, path: github_source.fetch_file(
                    repository, rev, path, public_only=True
                )
            else:
                self.source_fetcher = github_source.fetch_file
        self.queue = queue
        if self.queue is None and self.config.allow_post_runs:
            self.queue = RunQueue(self.data_root, config=self.config)
        if rate_limiter is None and self.config.rate_limit_per_min > 0:
            rate_limiter = TokenBucketLimiter(
                rate_per_min=self.config.rate_limit_per_min,
                burst=self.config.rate_limit_burst,
            )
        self.rate_limiter = rate_limiter
        base = public_base_url or os.environ.get("DIFFMAGIC_PUBLIC_BASE_URL", "")
        self.public_base_url = base.rstrip("/")
        self.max_output_bytes = max_output_bytes if max_output_bytes is not None else _env_int(
            "DIFFMAGIC_MCP_MAX_OUTPUT_BYTES", 1_048_576, minimum=1024
        )
        self.config.validate_startup()
        self.uploads = UploadStore(self.data_root, self.config)

    @contextmanager
    def principal_scope(
        self, ctx: RequestContext, *, allow_mint: bool = False
    ) -> Iterator[ResolvedPrincipal]:
        try:
            with _principal_scope(self.config, ctx, allow_mint=allow_mint) as resolved:
                yield resolved
        except PolicyError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def bind_request(self, ctx: RequestContext, *, allow_mint: bool = False) -> ResolvedPrincipal:
        """Compatibility helper: callers must still wrap the request in principal_scope()."""
        try:
            return resolve_principal(self.config, ctx, allow_mint=allow_mint)
        except PolicyError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def current_principal(self) -> Principal:
        resolved = current_resolved()
        if resolved is not None:
            return resolved.principal
        return resolve_principal(self.config, RequestContext(), allow_mint=False).principal

    def last_mint_metadata(self) -> tuple[str | None, int | None]:
        resolved = current_resolved()
        if resolved is None or not resolved.newly_minted:
            return None, None
        return resolved.principal_token, resolved.principal_expires_at

    def _authorize_run_id(self, run_id: str) -> None:
        if not validate_run_id(run_id):
            raise ApiError(400, "Invalid run id")
        principal = self.current_principal()
        try:
            authorize_run_access(self.config, principal, run_id, self.data_root)
        except PolicyError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def check_auth(self, bearer: str | None, *, for_write: bool) -> None:
        required = (
            self.config.auth_required_for_post()
            if for_write
            else self.config.auth_required_for_get()
        )
        if not required:
            return
        key = self.config.api_key
        if not key or (bearer or "").strip() != key:
            raise ApiError(401, "Unauthorized")

    def check_rate_limit(self, client_key: str) -> None:
        if self.rate_limiter is not None and not self.rate_limiter.allow(client_key):
            raise ApiError(429, "Rate limit exceeded")

    def start_run(
        self,
        repo_url: str,
        before: str = "",
        after: str = "",
        *,
        commit: str = "",
        client_key: str = "api",
    ) -> dict:
        principal = self.current_principal()
        self.check_rate_limit(client_key)
        if self.queue is None or not self.queue.posts_enabled():
            raise ApiError(403, "POST runs disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)")
        if auth_mode(self.config) == AuthMode.MULTI:
            try:
                normalized_repo = normalize_run_request(
                    repo_url, before, after, commit=commit
                )[0]
                admit_public_repository(normalized_repo, phase="enqueue")
            except AdmissionError as exc:
                log_event("repository.admission.denied", phase="enqueue", reason=exc.reason)
                raise ApiError(400, "Repository is not available for anonymous analysis") from None
            except ValueError as exc:
                raise ApiError(400, str(exc)) from exc
        pid = None
        pkind = None
        if auth_mode(self.config) == AuthMode.MULTI and not principal.all_runs:
            pid = principal.id
            pkind = ANONYMOUS_OWNER_KIND
        try:
            job = self.queue.enqueue(
                repo_url,
                before,
                after,
                commit=commit,
                principal_id=pid,
                principal_kind=pkind,
            )
        except PermissionError as exc:
            raise ApiError(403, str(exc)) from exc
        except OverflowError as exc:
            raise ApiError(503, str(exc)) from exc
        except ValueError as exc:
            raise ApiError(400, str(exc)) from exc
        public = self.queue.get_public(job.id) or job.to_public()
        public["_http_status"] = 200 if public.get("cached") else 202
        token, exp = self.last_mint_metadata()
        if token:
            public["principal_token"] = token
            public["principal_expires_at"] = exp
        return public

    # -- upload sessions (LIN-11) -----------------------------------------

    @staticmethod
    def _owner_fields(principal: Principal) -> tuple[str | None, str | None]:
        if principal.all_runs:
            return None, None
        return principal.id, ANONYMOUS_OWNER_KIND

    def create_upload(self, payload: object, *, client_key: str = "api") -> dict:
        self.check_rate_limit(client_key)
        try:
            result = self.uploads.create_session(payload, self.current_principal())
        except UploadError as exc:
            raise ApiError(exc.code, exc.message) from exc
        token, exp = self.last_mint_metadata()
        if token:
            result["principal_token"] = token
            result["principal_expires_at"] = exp
        return result

    def get_upload(self, upload_id: str) -> dict:
        try:
            return self.uploads.get_session(upload_id, self.current_principal())
        except UploadError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def put_upload_archive(self, upload_id: str, side: str, stream, length: int) -> dict:
        try:
            return self.uploads.write_archive(
                upload_id, side, stream, length, self.current_principal()
            )
        except UploadError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def put_upload_file(
        self, upload_id: str, side: str, rel_path: str, stream, length: int
    ) -> dict:
        try:
            return self.uploads.write_file(
                upload_id, side, rel_path, stream, length, self.current_principal()
            )
        except UploadError as exc:
            raise ApiError(exc.code, exc.message) from exc

    def finalize_upload(self, upload_id: str, *, client_key: str = "api") -> dict:
        self.check_rate_limit(client_key)
        if self.queue is None or not self.queue.posts_enabled():
            raise ApiError(403, "POST runs disabled (DIFFMAGIC_ALLOW_POST_RUNS=0)")
        principal = self.current_principal()
        principal_id, principal_kind = self._owner_fields(principal)

        def enqueue(up_id: str, source_id: str, lhs: str, rhs: str) -> dict:
            job = self.queue.enqueue_upload(
                up_id,
                source_id,
                lhs,
                rhs,
                principal_id=principal_id,
                principal_kind=principal_kind,
            )
            public = self.queue.get_public(job.id) or job.to_public()
            public["_http_status"] = 202
            return public

        def lookup_upload_job(up_id: str) -> dict | None:
            if self.queue is None:
                return None
            return self.queue.find_upload_job_public(up_id)

        try:
            result = self.uploads.finalize(upload_id, principal, enqueue, lookup_upload_job)
        except UploadError as exc:
            raise ApiError(exc.code, exc.message) from exc
        except PermissionError as exc:
            raise ApiError(403, str(exc)) from exc
        except OverflowError as exc:
            raise ApiError(503, str(exc)) from exc
        except ValueError as exc:
            raise ApiError(400, str(exc)) from exc
        return result

    def get_run(self, run_id: str) -> dict:
        self._authorize_run_id(run_id)
        payload = self._run_status_payload(run_id)
        if payload is None:
            raise ApiError(404, "Unknown run id")
        return payload

    def wait_for_run(self, run_id: str, timeout_sec: int = 7200) -> dict:
        deadline = time.time() + max(1, timeout_sec)
        while time.time() < deadline:
            payload = self.get_run(run_id)
            if payload.get("status") in ("done", "failed"):
                return payload
            time.sleep(1.0)
        raise ApiError(408, f"Timeout waiting for run {run_id}")

    def list_runs(self, limit: int = 50, offset: int = 0) -> list[dict]:
        return self.list_runs_page(limit=limit, offset=offset)["runs"]

    def list_runs_page(self, limit: int = 50, offset: int = 0) -> dict:
        limit = max(1, min(int(limit), 500))
        offset = max(0, int(offset))
        principal = self.current_principal()
        mode = auth_mode(self.config)
        if mode == AuthMode.MULTI and not principal.all_runs:
            runs = self._list_runs_multi_anonymous(principal.id)
            return {
                "runs": runs[offset : offset + limit],
                "total": len(runs),
                "limit": limit,
                "offset": offset,
            }
        active: list[dict] = []
        if self.queue is not None:
            for item in self.queue.list_active():
                item.setdefault("artifact_name", item.get("id"))
                active.append(item)
        active.sort(key=lambda item: float(item.get("created_at") or 0), reverse=True)
        refs = discover_runs(self.data_root)
        refs.sort(key=lambda ref: (ref.mtime, ref.run_id), reverse=True)
        total = len(active) + len(refs)
        runs: list[dict] = []
        end = min(offset + limit, total)
        for index in range(offset, end):
            if index < len(active):
                runs.append(active[index])
                continue
            entry = self._local_run_entry(refs[index - len(active)])
            if entry is not None:
                runs.append(entry)
        return {"runs": runs, "total": total, "limit": limit, "offset": offset}

    def get_results(self, run_id: str) -> dict:
        payload = self.get_run(run_id)
        if payload.get("status") != "done":
            raise ApiError(409, f"Run not complete (status={payload.get('status')})")
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            raise ApiError(404, "Unknown run id")
        artifact_dir = resolve_artifact_dir(ref)
        manifest_bytes = read_artifact_file(ref, "manifest.json")
        if manifest_bytes is None:
            raise ApiError(404, "Artifact not found" if artifact_dir is None else "Manifest missing")
        try:
            manifest = json.loads(manifest_bytes.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            manifest = None
        if manifest is None:
            raise ApiError(404, "Manifest missing")
        summaries: dict[str, object] = {}
        for name in OUTPUT_NAMES:
            rel = f"outputs/{name}"
            size = artifact_file_size(ref, rel)
            if size is None:
                continue
            entry: dict[str, object] = {"bytes": size}
            if name.endswith(".txt") and size <= 8192:
                data = read_artifact_file(ref, rel) or b""
                entry["preview"] = data.decode("utf-8", errors="replace")[:4000]
            if name.endswith(".json") and size <= 262_144:
                try:
                    parsed = json.loads((read_artifact_file(ref, rel) or b"").decode("utf-8"))
                    if isinstance(parsed, list):
                        entry["item_count"] = len(parsed)
                    elif isinstance(parsed, dict):
                        entry["key_count"] = len(parsed)
                except (UnicodeDecodeError, json.JSONDecodeError):
                    pass
            summaries[name] = entry
        links = self._run_links(run_id)
        return {
            "run": payload,
            "manifest": manifest,
            "output_summaries": summaries,
            "links": links,
        }

    def delete_run(self, run_id: str) -> dict:
        """Delete one run's artifacts and job records. Refuses runs still in progress."""
        self._authorize_run_id(run_id)
        if run_id in (".", "..") or Path(run_id).name != run_id:
            raise ApiError(400, "Invalid run id")
        if self.queue is not None:
            try:
                self.queue.jobs_dir.resolve(strict=False).relative_to(self.data_root)
            except ValueError:
                raise ApiError(400, "Job record path is outside the data root") from None
        job = self.queue.get(run_id) if self.queue is not None else None
        if job is not None and job.status in ("queued", "resolving", "running"):
            raise ApiError(409, f"Run is {job.status}; wait for it to finish or fail")
        ref = resolve_run(run_id, self.data_root)
        if ref is None and job is None:
            raise ApiError(404, "Unknown run id")
        targets: list[Path] = [self.data_root / run_id]
        if ref is not None:
            if ref.artifact_dir is not None:
                targets.append(ref.artifact_dir)
                # artifact.zip is written next to the artifact dir on demand
                targets.append(ref.artifact_dir.parent / f"{ref.artifact_dir.name}.zip")
            if ref.zip_path is not None:
                targets.append(ref.zip_path)
        freed = 0
        seen: set[str] = set()
        for path in targets:
            path = Path(path)
            try:
                path.resolve(strict=False).relative_to(self.data_root)
            except ValueError:
                raise ApiError(400, "Run path is outside the data root") from None
            key = str(path.resolve(strict=False))
            if key in seen:
                continue
            seen.add(key)
            if path.resolve(strict=False) == self.data_root or path.name in ("", ".jobs"):
                continue
            freed += _path_bytes(path)
            _remove_path(path)
        if self.queue is not None:
            freed += self.queue.forget(run_id)
        return {"deleted": run_id, "freed_bytes": freed}

    def _run_dir(self, run_id: str, ref=None) -> Path:
        """Directory holding run-level metadata (timings.json, job log)."""
        if ref is None:
            ref = resolve_run(run_id, self.data_root)
        artifact_dir = resolve_artifact_dir(ref) if ref is not None else None
        return artifact_dir or (self.data_root / run_id)

    def _load_timings(self, run_id: str, ref=None) -> dict:
        """timings.json next to the artifact or in the run dir; {} when absent."""
        for candidate in (self._run_dir(run_id, ref) / "timings.json", self.data_root / run_id / "timings.json"):
            if not candidate.is_file():
                continue
            try:
                loaded = json.loads(candidate.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            if isinstance(loaded, dict):
                return loaded
        return {}

    @staticmethod
    def _iso(epoch_sec: float | None) -> str | None:
        if not epoch_sec:
            return None
        return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(float(epoch_sec)))

    def _timing_block(self, run_id: str, ref=None) -> dict:
        """Timestamps + per-step timings attached to run status payloads.

        Created/started/finished come from the job file in .jobs (epoch
        seconds, float); step timings come from the run's timings.json
        (epoch milliseconds). Both are optional.
        """
        block: dict = {}
        job_path = self.data_root / ".jobs" / f"{run_id}.json"
        if job_path.is_file():
            try:
                job = json.loads(job_path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                job = {}
            if isinstance(job, dict):
                block["created_at"] = self._iso(job.get("created_at"))
                block["started_at"] = self._iso(job.get("started_at"))
                block["finished_at"] = self._iso(job.get("finished_at"))
                started, finished = job.get("started_at"), job.get("finished_at")
                if started and finished:
                    block["duration_ms"] = int(round((float(finished) - float(started)) * 1000))
                if job.get("error"):
                    block["error"] = job.get("error")
        timings = self._load_timings(run_id, ref)
        steps = [
            {
                "name": step.get("name"),
                "duration_ms": step.get("duration_ms"),
                "status": step.get("status"),
            }
            for step in (timings.get("steps") or [])
            if isinstance(step, dict)
        ]
        if steps:
            block["timings"] = steps
            block["timings_available"] = True
            if timings.get("total_ms") is not None:
                block["total_ms"] = timings.get("total_ms")
            if "duration_ms" not in block and timings.get("total_ms") is not None:
                block["duration_ms"] = timings.get("total_ms")
        else:
            block["timings_available"] = False
        return block

    def get_pipeline(self, run_id: str, tail_bytes: int = 0) -> dict:
        """Step timings and logs for one run (local serve viewer "Pipeline" panel).

        ``tail_bytes`` 0 (the default) returns the complete log files, so the
        viewer shows every line; a positive value keeps only that many trailing
        bytes (MCP callers still ask for a bounded tail).
        """
        self._authorize_run_id(run_id)
        status = self._run_status_payload(run_id)
        if status is None:
            raise ApiError(404, "Unknown run id")
        tail = max(1024, min(int(tail_bytes), 4_194_304)) if tail_bytes else 0
        run_dir = self.data_root / run_id

        timings = self._load_timings(run_id)
        raw_steps = timings.get("steps")
        steps = [step for step in raw_steps if isinstance(step, dict)] if isinstance(raw_steps, list) else []

        logs: dict[str, dict] = {}
        run_log = self._tail_text(self.data_root / ".jobs" / f"{run_id}.log", tail)
        if run_log is not None:
            logs["run"] = run_log
        output_log = self._find_output_log(run_dir)
        if output_log is not None:
            entry = self._tail_text(output_log, tail)
            if entry is not None:
                logs["output"] = entry

        return {
            "run_id": run_id,
            "status": status.get("status"),
            "source_repository": status.get("source_repository"),
            "before": status.get("before"),
            "after": status.get("after"),
            "error": status.get("error"),
            "started_ms": timings.get("started_ms"),
            "finished_ms": timings.get("finished_ms"),
            "total_ms": timings.get("total_ms"),
            "steps": steps,
            "timings_available": bool(steps),
            "timings_detail": self._timings_detail(run_id),
            "logs": logs,
            "log_tail_bytes": tail,
        }

    def _timings_detail(self, run_id: str) -> dict:
        """Summary of the instrumentation events file (timings_detail.jsonl)."""
        for candidate in (
            self._run_dir(run_id) / "timings_detail.jsonl",
            self.data_root / run_id / "timings_detail.jsonl",
        ):
            try:
                if not candidate.is_file():
                    continue
                names: dict[str, int] = {}
                langs: set[str] = set()
                events = 0
                with candidate.open("r", encoding="utf-8", errors="replace") as handle:
                    for line in handle:
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            row = json.loads(line)
                        except json.JSONDecodeError:
                            continue
                        if not isinstance(row, dict):
                            continue
                        events += 1
                        name = row.get("name")
                        if isinstance(name, str):
                            names[name] = names.get(name, 0) + 1
                        lang = row.get("lang")
                        if isinstance(lang, str):
                            langs.add(lang)
            except OSError:
                continue
            return {
                "available": True,
                "path": "timings_detail.jsonl",
                "events": events,
                "languages": sorted(langs),
                "by_name": dict(sorted(names.items())),
            }
        return {"available": False}

    @staticmethod
    def _find_output_log(run_dir: Path) -> Path | None:
        try:
            candidates = sorted(run_dir.glob("*/outputs/log.txt"))
        except OSError:
            return None
        for candidate in candidates:
            if candidate.is_file():
                return candidate
        return None

    @staticmethod
    def _tail_text(path: Path, tail_bytes: int) -> dict | None:
        try:
            size = path.stat().st_size
            with path.open("rb") as handle:
                if tail_bytes > 0 and size > tail_bytes:
                    handle.seek(size - tail_bytes)
                data = handle.read(tail_bytes if tail_bytes > 0 else -1)
        except OSError:
            return None
        truncated = tail_bytes > 0 and size > tail_bytes
        text = data.decode("utf-8", errors="replace")
        if truncated:
            newline = text.find("\n")
            if newline != -1:
                text = text[newline + 1 :]
        return {
            "bytes": size,
            "returned_bytes": len(data),
            "truncated": truncated,
            "text": text,
        }

    def get_output_file(
        self,
        run_id: str,
        relative_path: str,
        offset: int = 0,
        max_bytes: int = 0,
    ) -> dict:
        """Read an allowed artifact file, optionally a byte range of it.

        ``offset``/``max_bytes`` slice large files (e.g. a 1.3 MB log) without
        hitting the whole-file cap; the returned slice never exceeds
        ``max_output_bytes``.
        """
        self._authorize_run_id(run_id)
        try:
            rel = safe_repo_relative_path(relative_path)
        except ValueError as exc:
            raise ApiError(400, str(exc)) from exc
        if rel.startswith("outputs/"):
            basename = Path(rel).name
            if basename not in OUTPUT_NAMES:
                raise ApiError(400, "Output not in allowed set")
        elif rel not in RUN_FILE_NAMES:
            raise ApiError(400, "Only outputs/* and run-level files are allowed")
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            raise ApiError(404, "Unknown run id")
        artifact_dir = resolve_artifact_dir(ref)
        run_dir = (self.data_root / run_id).resolve()
        source_path: Path | None = None
        zip_backed = False
        if artifact_dir is not None or ref.zip_path is not None:
            # Artifacts live in an extracted dir (older runs) or only in the
            # kept run zip; both are read through run_discovery helpers.
            zip_backed = artifact_dir is None
        if zip_backed or artifact_dir is not None:
            size = artifact_file_size(ref, rel)
            if size is None and not rel.startswith("outputs/"):
                # Some run-level files (timings.json, timings_detail.jsonl) are written
                # next to the artifact, in the run dir, not inside it.
                candidate = (run_dir / rel).resolve()
                if str(candidate).startswith(str(run_dir)) and candidate.is_file():
                    source_path = candidate
                    size = candidate.stat().st_size
            if size is None:
                raise ApiError(404, "File not found")
        else:
            raise ApiError(404, "Artifact not found")
        start = max(0, int(offset or 0))
        if start and start >= size:
            raise ApiError(400, f"Offset {start} is beyond the file size ({size})")
        requested = max(0, int(max_bytes or 0))
        if requested > self.max_output_bytes:
            raise ApiError(400, f"max_bytes exceeds cap ({self.max_output_bytes})")
        if not start and not requested and size > self.max_output_bytes:
            raise ApiError(413, f"File exceeds cap ({size} > {self.max_output_bytes}); pass offset/max_bytes")
        length = requested or (size - start)
        length = min(length, self.max_output_bytes, size - start)
        if source_path is not None:
            with source_path.open("rb") as handle:
                if start:
                    handle.seek(start)
                data = handle.read(length)
        else:
            sliced = read_artifact_file_slice(ref, rel, start, length)
            if sliced is None:
                raise ApiError(404, "File not found")
            data = sliced[0]
        payload = {
            "path": rel,
            "bytes": size,
            "offset": start,
            "returned_bytes": len(data),
            "truncated": start + len(data) < size,
        }
        try:
            text = data.decode("utf-8")
            payload.update({"encoding": "utf-8", "content": text})
        except UnicodeDecodeError:
            payload.update(
                {
                    "encoding": "base64",
                    "content": __import__("base64").b64encode(data).decode("ascii"),
                }
            )
        return payload

    # -- agent-facing semantic projection --------------------------------

    def _semantic_projection(self, run_id: str) -> "Projection":
        """Build the deterministic projection for a completed run.

        Raises ApiError 400/404/409 exactly like get_results so REST and MCP
        report the same failure modes.
        """
        self._authorize_run_id(run_id)
        payload = self.get_run(run_id)
        if payload.get("status") != "done":
            raise ApiError(409, f"Run not complete (status={payload.get('status')})")
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            raise ApiError(404, "Unknown run id")
        artifact_dir = resolve_artifact_dir(ref)
        if artifact_dir is not None:
            manifest_bytes = read_artifact_file(ref, "manifest.json")
            try:
                manifest = json.loads(manifest_bytes.decode("utf-8")) if manifest_bytes else None
            except (UnicodeDecodeError, json.JSONDecodeError):
                manifest = None
            if manifest is None:
                raise ApiError(404, "Manifest missing")
            return Projection(artifact_dir, manifest, run_id)
        if ref.zip_path is not None and ref.zip_path.is_file():
            manifest_bytes = read_artifact_file(ref, "manifest.json")
            if manifest_bytes is None:
                raise ApiError(404, "Artifact not found")
            try:
                manifest = json.loads(manifest_bytes.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                manifest = None
            if manifest is None:
                raise ApiError(404, "Manifest missing")
            return Projection(
                None, manifest, run_id, file_reader=lambda rel: read_artifact_file(ref, rel)
            )
        raise ApiError(404, "Artifact not found")

    def get_semantic_briefing(
        self, run_id: str, limit: int = 8, include_imports: bool = False
    ) -> dict:
        """Compact semantics + coverage briefing for one completed run.

        Highlights are ranked by batch size; import-only batches are left out
        unless ``include_imports`` is set, and ``counts.import_batches`` still
        reports how many were skipped.
        """
        return self._semantic_projection(run_id).briefing(
            limit=limit, include_imports=include_imports
        )

    def list_semantic_components(
        self,
        run_id: str,
        kind: str | None = None,
        offset: int = 0,
        limit: int = 20,
        include_imports: bool = True,
        path: str = "",
        query: str = "",
    ) -> dict:
        """Paginated change-batch inventory (report-local refs)."""
        projection = self._semantic_projection(run_id)
        try:
            return projection.list_components(
                kind=kind, offset=offset, limit=limit, include_imports=include_imports,
                path=path, query=query,
            )
        except ProjectionError as exc:
            raise ApiError(400, str(exc)) from exc

    def list_semantic_files(self, run_id: str, path: str = "", offset: int = 0, limit: int = 100) -> dict:
        """Paginated changed-file inventory with semantic coverage counts."""
        projection = self._semantic_projection(run_id)
        try:
            return projection.list_files(path=path, offset=offset, limit=limit)
        except ProjectionError as exc:
            raise ApiError(400, str(exc)) from exc

    def get_semantic_coverage(
        self, run_id: str, path: str = "", offset: int = 0, limit: int = 100,
        only_unassigned: bool = True,
    ) -> dict:
        """Coverage aggregates and a bounded page of changed-line excerpts."""
        projection = self._semantic_projection(run_id)
        try:
            return projection.get_coverage(
                path=path, offset=offset, limit=limit, only_unassigned=only_unassigned
            )
        except ProjectionError as exc:
            raise ApiError(400, str(exc)) from exc

    def get_source_context(
        self,
        run_id: str,
        path: str,
        start_line: int = 0,
        end_line: int = 0,
        side: str = "after",
        max_lines: int = MAX_SOURCE_LINES,
    ) -> dict:
        """Source text for one file of a run, from the cached repository checkout.

        The artifacts carry positions only; the code itself comes from
        ``<repo cache>/<owner>/<repo>`` at the run's pinned revision, so nothing
        is re-derived from lhs.json/rhs.json (6-25 MB each). Returns 404 when the
        repository or revision is not cached: the caller gets an explicit gap
        instead of a guess.
        """
        if side not in ("before", "after"):
            raise ApiError(400, "side must be 'before' or 'after'")
        try:
            rel_path = safe_repo_relative_path(path)
        except ValueError as exc:
            raise ApiError(400, str(exc)) from exc
        try:
            max_lines = max(1, min(int(max_lines), MAX_SOURCE_LINES))
            start_line = max(0, int(start_line))
            end_line = max(0, int(end_line))
        except (TypeError, ValueError) as exc:
            raise ApiError(400, "start_line and end_line must be integers") from exc

        identity = self._semantic_projection(run_id).run_identity()
        source_kind = identity.get("source_kind") or "repository"
        if source_kind == "upload":
            repository = None
            revision = "lhs" if side == "before" else "rhs"
            data = self._upload_source_bytes(run_id, revision, rel_path)
            origin = "upload"
        else:
            repository = identity.get("repository")
            revision = identity.get(side)
            if not repository or not revision:
                raise ApiError(409, f"run has no {side} revision in its manifest")
            found = self.read_source(repository, revision, rel_path)
            if found is None:
                raise ApiError(
                    404,
                    f"source unavailable: {repository}@{revision[:12]}:{rel_path} is not in the "
                    "repository cache (DIFFMAGIC_REPO_CACHE) and was not fetched from GitHub "
                    "at that revision; the artifact keeps positions only",
                )
            data, origin = found
        text = data.decode("utf-8", errors="replace")
        all_lines = text.splitlines()
        total = len(all_lines)
        first = start_line if start_line > 0 else 1
        last = end_line if end_line > 0 else min(total, first + max_lines - 1)
        first = min(first, total + 1) if total else 1
        last = min(max(last, first - 1), total)
        window = all_lines[first - 1: last] if last >= first else []
        return {
            "run_id": run_id,
            "source_kind": source_kind,
            "source_id": identity.get("source_id"),
            "repository": repository,
            "revision": revision,
            "side": side,
            "path": rel_path,
            "total_lines": total,
            "start_line": first,
            "end_line": last,
            "returned": len(window),
            "truncated_before": first > 1,
            "truncated_after": last < total,
            "lines": [{"line": first + index, "text": line[:MAX_SOURCE_LINE_CHARS]}
                      for index, line in enumerate(window)],
            "source": (
                "run-local uploaded LHS/RHS input tree; the artifact stores positions, not text"
                if origin == "upload"
                else (
                    "repository checkout in the cache at the run's pinned revision; "
                    "the artifact stores positions, not text"
                    if origin == "cache"
                    else "single file fetched from GitHub at the run's pinned revision "
                    "because the local cache could not answer; the artifact stores "
                    "positions, not text"
                )
            ),
            "source_origin": origin,
        }

    def get_semantic_component(
        self, run_id: str, ref: str, member_offset: int = 0, member_limit: int = 250
    ) -> dict:
        """Detail and evidence for one change batch, with bounded member pagination."""
        projection = self._semantic_projection(run_id)
        try:
            return projection.component_detail(
                ref, member_offset=member_offset, member_limit=member_limit
            )
        except ProjectionError as exc:
            raise ApiError(400, str(exc)) from exc

    def config_payload(self) -> dict:
        mode = auth_mode(self.config)
        return {
            "mode": mode.value,
            "auth_mode": mode.value,
            "schema_version": 2,
            "allow_post_runs": bool(self.queue and self.queue.posts_enabled()),
            "auth_required_post": self.config.auth_required_for_post(),
            "auth_required_get": self.config.auth_required_for_get(),
            "api_key_configured": bool(self.config.api_key),
            "operator_key_configured": bool(self.config.api_key),
            "principal_cookie_name": self.config.principal_cookie_name,
            "mcp_enabled": True,
        }

    def health_payload(self) -> dict:
        return {
            "status": "ok",
            "queue_active": self.queue.active_count() if self.queue else 0,
            "post_enabled": bool(self.queue and self.queue.posts_enabled()),
            "mcp_enabled": _env_bool("DIFFMAGIC_MCP_HTTP", True),
        }

    def _run_links(self, run_id: str) -> dict[str, str]:
        links = {
            "resource_manifest": f"diffmagic://runs/{run_id}/manifest",
            "resource_artifact_zip": f"diffmagic://runs/{run_id}/artifact.zip",
        }
        if self.public_base_url:
            base = self.public_base_url
            links["http_artifact_zip"] = f"{base}/api/runs/{run_id}/artifact.zip"
            links["http_run"] = f"{base}/api/runs/{run_id}"
        return links

    def read_resource(self, uri: str) -> tuple[str, str]:
        match = re.fullmatch(r"diffmagic://runs/([^/]+)/(manifest|artifact\.zip)", uri)
        if not match:
            raise ApiError(404, "Unknown resource URI")
        run_id, kind = match.group(1), match.group(2)
        self._authorize_run_id(run_id)
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            raise ApiError(404, "Unknown run")
        if kind == "manifest":
            manifest_bytes = read_artifact_file(ref, "manifest.json")
            if manifest_bytes is None:
                raise ApiError(404, "Manifest missing")
            return manifest_bytes.decode("utf-8"), "application/json"
        zip_path = artifact_zip_path(self.data_root, ref)
        if zip_path is None or not zip_path.is_file():
            raise ApiError(404, "Artifact zip missing")
        data = zip_path.read_bytes()
        return __import__("base64").b64encode(data).decode("ascii"), "application/zip+base64"

    def _job_source_record(self, run_id: str) -> dict | None:
        """Queue/on-disk job descriptor for a run id (source kind and upload id)."""
        if not validate_run_id(run_id):
            return None
        if self.queue is not None:
            job = self.queue.get(run_id)
            if job is not None:
                return {
                    "source_kind": job.source_kind,
                    "upload_id": job.upload_id,
                    "source_id": job.source_id,
                }
        path = self.data_root / ".jobs" / f"{run_id}.json"
        if not path.is_file():
            return None
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
        if not isinstance(raw, dict) or raw.get("id") != run_id:
            return None
        return {
            "source_kind": raw.get("source_kind") or "repository",
            "upload_id": raw.get("upload_id"),
            "source_id": raw.get("source_id"),
        }

    def _upload_source_bytes(self, run_id: str, side: str, rel_path: str) -> bytes:
        """Read one uploaded input file by side (lhs/rhs), never a fabricated revision."""
        if side not in ("lhs", "rhs"):
            raise ApiError(400, "ref must be lhs or rhs for upload runs")
        record = self._job_source_record(run_id)
        upload_id = (record or {}).get("upload_id")
        if not isinstance(upload_id, str) or not re.fullmatch(r"[0-9a-f]{24}", upload_id):
            raise ApiError(404, "Source not found")
        run_inputs = (self.data_root / run_id / "inputs" / side).resolve()
        if run_inputs.is_dir():
            root = run_inputs
        else:
            root = (self.data_root / ".uploads" / upload_id / "extracted" / side).resolve()
        if not root.is_dir():
            raise ApiError(404, "Source not found")
        target = (root / rel_path).resolve()
        if target != root and root not in target.parents:
            raise ApiError(400, "Invalid source path")
        if not target.is_file() or target.is_symlink():
            raise ApiError(404, "Source not found")
        fd = os.open(target, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0))
        try:
            with os.fdopen(fd, "rb") as handle:
                return handle.read()
        except OSError as exc:
            raise ApiError(404, f"Source not found: {exc}") from None

    def fetch_run_source_at_revision(
        self, run_id: str, rel_path: str, rev: str
    ) -> tuple[bytes, str]:
        """REST source handler: authorize before any run discovery or manifest read."""
        self._authorize_run_id(run_id)
        record = self._job_source_record(run_id)
        if record is not None and record.get("source_kind") == "upload":
            return self._upload_source_bytes(run_id, rev, rel_path), "upload"
        rev = validate_sha_label("ref", rev)
        ref = resolve_run(run_id, self.data_root)
        if ref is None or ref.manifest_path is None:
            raise ApiError(404, "Unknown run id")
        manifest = load_manifest(ref.manifest_path)
        refs = (manifest or {}).get("input_references", {}) or {}
        if refs.get("source_kind") == "upload":
            return self._upload_source_bytes(run_id, rev, rel_path), "upload"
        repository = refs.get("source_repository")
        if not repository:
            raise ApiError(404, "Unknown run id")
        found = self.read_source(repository, rev, rel_path)
        if found is None:
            raise ApiError(404, "Source not found")
        return found

    def artifact_zip_bytes(self, run_id: str) -> bytes:
        self._authorize_run_id(run_id)
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            raise ApiError(404, "Unknown run id")
        zip_path = artifact_zip_path(self.data_root, ref)
        if zip_path is None or not zip_path.is_file():
            raise ApiError(404, "Artifact zip missing")
        return zip_path.read_bytes()

    def _local_run_entry(self, ref) -> dict | None:
        payload = load_manifest(ref.manifest_path) if ref.manifest_path else None
        if payload is None and ref.zip_path and ref.zip_path.is_file():
            import zipfile

            try:
                with zipfile.ZipFile(ref.zip_path) as zf:
                    if "manifest.json" in zf.namelist():
                        payload = json.loads(zf.read("manifest.json"))
            except (OSError, json.JSONDecodeError, zipfile.BadZipFile):
                payload = None
        if payload is None:
            return None
        refs = payload.get("input_references", {}) or {}
        source = refs.get("source_repository")
        entry = {
            "id": ref.run_id,
            "status": "done",
            "artifact_name": payload.get("artifact_name", ref.run_id),
            "identity": payload.get("identity", {}),
            "source_kind": refs.get("source_kind") or "repository",
            "source_id": refs.get("source_id"),
            "source_repository": source,
            "before": refs.get("before_sha"),
            "after": refs.get("after_sha"),
        }
        entry.update(self._timing_block(ref.run_id, ref))
        return entry

    def _list_runs(self) -> list[dict]:
        principal = self.current_principal()
        mode = auth_mode(self.config)
        if mode == AuthMode.MULTI and not principal.all_runs:
            return self._list_runs_multi_anonymous(principal.id)
        active: list[dict] = []
        if self.queue is not None:
            for item in self.queue.list_active():
                item.setdefault("artifact_name", item.get("id"))
                active.append(item)
        active.sort(key=lambda item: float(item.get("created_at") or 0), reverse=True)
        refs = discover_runs(self.data_root)
        refs.sort(key=lambda ref: (ref.mtime, ref.run_id), reverse=True)
        runs = list(active)
        for ref in refs:
            entry = self._local_run_entry(ref)
            if entry is not None:
                runs.append(entry)
        return runs

    def _list_runs_multi_anonymous(self, principal_id: str) -> list[dict]:
        runs: list[dict] = []
        if self.queue is not None:
            for active in self.queue.list_active_for_principal(principal_id):
                active.setdefault("artifact_name", active.get("id"))
                runs.append(active)
        seen = {str(r.get("id")) for r in runs}
        for run_id in list_trusted_job_run_ids(self.data_root, principal_id):
            if run_id in seen:
                continue
            payload = self._run_status_payload(run_id)
            if payload is not None:
                runs.append(payload)
                seen.add(run_id)
        def _created_epoch(item: dict) -> float:
            raw = item.get("created_at")
            if isinstance(raw, (int, float)):
                return float(raw)
            return 0.0

        return sorted(runs, key=_created_epoch, reverse=True)

    def _run_status_payload(self, run_id: str) -> dict | None:
        if self.queue is not None:
            job_public = self.queue.get_public(run_id)
            if job_public is not None:
                if job_public.get("status") == "done":
                    job_public.update(self._timing_block(run_id))
                return job_public
        ref = resolve_run(run_id, self.data_root)
        if ref is None:
            return None
        payload = load_manifest(ref.manifest_path) if ref.manifest_path else None
        if payload is None:
            return None
        refs = payload.get("input_references", {}) or {}
        result = {
            "id": ref.run_id,
            "status": "done",
            "artifact_name": payload.get("artifact_name", ref.run_id),
            "identity": payload.get("identity", {}),
            "source_kind": refs.get("source_kind") or "repository",
            "source_id": refs.get("source_id"),
            "source_repository": refs.get("source_repository"),
            "before": refs.get("before_sha"),
            "after": refs.get("after_sha"),
        }
        result.update(self._timing_block(ref.run_id))
        return result

    def read_source(
        self, repository: str, rev: str, rel_path: str
    ) -> tuple[bytes, str] | None:
        """Source bytes at a pinned revision plus where they came from.

        "cache" is the local git checkout; "github" is the per-file fallback, used when
        the cache has no checkout or no such revision. The repository cache is checked
        first and its absence is a plain condition, not an error.
        """
        cached = self.git_show_file(repository, rev, rel_path)
        if cached is not None:
            return cached, "cache"
        if self.source_fetcher is None:
            return None
        fetched = self.source_fetcher(repository, rev, rel_path)
        if fetched is None:
            return None
        return fetched, "github"

    def git_show_file(self, repository: str, rev: str, rel_path: str) -> bytes | None:
        if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repository or ""):
            return None
        rev = validate_sha_label("ref", rev)
        safe_repo_relative_path(rel_path)
        owner, repo = repository.split("/", 1)
        cache_root = public_cache_root(
            self.config.repo_cache, mode=auth_mode(self.config).value
        )
        repo_dir = cache_root / owner / repo
        if not (repo_dir / ".git").is_dir():
            return None
        env = sanitized_git_environment(mode=auth_mode(self.config).value)
        if auth_mode(self.config) == AuthMode.MULTI:
            env["DIFFMAGIC_AUTH_MODE"] = "multi"
        result = subprocess.run(
            git_command(["-C", str(repo_dir), "show", f"{rev}:{rel_path}"], env=env),
            check=False,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=env,
        )
        if result.returncode != 0:
            return None
        return result.stdout


def _path_bytes(path: Path) -> int:
    if path.is_file():
        try:
            return path.stat().st_size
        except OSError:
            return 0
    if not path.is_dir():
        return 0
    total = 0
    for child in path.rglob("*"):
        if child.is_file():
            try:
                total += child.stat().st_size
            except OSError:
                continue
    return total


def _remove_path(path: Path) -> None:
    try:
        if path.is_symlink():
            path.unlink()
        elif path.is_dir():
            shutil.rmtree(path)
        elif path.exists():
            path.unlink()
    except OSError as exc:
        raise ApiError(500, f"Could not delete {path.name}: {exc}") from exc


def _env_int(name: str, default: int, *, minimum: int = 0) -> int:
    raw = os.environ.get(name)
    if raw is None or not str(raw).strip():
        return default
    try:
        value = int(str(raw).strip(), 10)
    except ValueError:
        return default
    return max(minimum, value)


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() not in ("0", "false", "no", "off")
