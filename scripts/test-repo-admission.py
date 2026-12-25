#!/usr/bin/env python3
"""Public repository admission contract tests."""
from __future__ import annotations

import json
import sys
import tempfile
from email.message import Message
from urllib import error
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

import repo_admission as admission  # noqa: E402


class Response:
    status = 200
    def __init__(self, payload: object):
        self.data = json.dumps(payload).encode()
    def __enter__(self):
        return self
    def __exit__(self, *_args):
        return False
    def read(self, _limit: int):
        return self.data


class Opener:
    def __init__(self, response=None, exc=None):
        self.response, self.exc, self.request = response, exc, None
    def open(self, req, timeout):
        self.request = req
        assert timeout == admission.TIMEOUT_SEC
        if self.exc:
            raise self.exc
        return self.response


def run_response(payload):
    opener = Opener(response=Response(payload))
    with mock.patch.object(admission.request, "build_opener", return_value=opener):
        result = admission.fetch_repo_metadata_unauthenticated("octo/demo")
    assert "Authorization" not in {k.title(): v for k, v in opener.request.header_items()}
    return result


def test_public_metadata_is_accepted_without_auth():
    result = run_response({"private": False, "visibility": "public"})
    assert result["private"] is False


def test_private_unknown_and_malformed_fail_closed():
    for payload, reason in (
        ({"private": True, "visibility": "private"}, "visibility_denied"),
        ({"private": False, "visibility": "internal"}, "visibility_denied"),
        ({"visibility": "public"}, "malformed_response"),
        ({"private": "false", "visibility": "public"}, "malformed_response"),
        ([], "malformed_response"),
    ):
        opener = Opener(response=Response(payload))
        with mock.patch.object(admission.request, "build_opener", return_value=opener):
            try:
                admission.fetch_repo_metadata_unauthenticated("octo/demo")
                raise AssertionError("expected AdmissionError")
            except admission.AdmissionError as exc:
                assert exc.reason == reason, (payload, exc.reason)



def test_malformed_and_oversized_response_fail_closed():
    class RawResponse(Response):
        def __init__(self, raw):
            self.data = raw
    for raw in (b"{not-json", b" " * (256 * 1024 + 1)):
        opener = Opener(response=RawResponse(raw))
        with mock.patch.object(admission.request, "build_opener", return_value=opener):
            try:
                admission.fetch_repo_metadata_unauthenticated("octo/demo")
                raise AssertionError("expected malformed response")
            except admission.AdmissionError as exc:
                assert exc.reason == "malformed_response"


def test_http_failure_classes_fail_closed():
    cases = (
        (401, "visibility_denied"),
        (403, "visibility_denied"),
        (404, "visibility_denied"),
        (403, "rate_limited"),
        (429, "rate_limited"),
        (503, "upstream_outage"),
        (302, "redirect_rejected"),
    )
    for code, expected in cases:
        headers = Message()
        if expected == "rate_limited":
            headers["X-RateLimit-Remaining"] = "0"
        exc = error.HTTPError("https://api.github.com/repos/octo/demo", code, "error", headers, None)
        opener = Opener(exc=exc)
        with mock.patch.object(admission.request, "build_opener", return_value=opener):
            try:
                admission.fetch_repo_metadata_unauthenticated("octo/demo")
                raise AssertionError("expected AdmissionError")
            except admission.AdmissionError as got:
                assert got.reason == expected, (code, got.reason)


def test_timeout_and_network_failure():
    for exc, expected in ((TimeoutError(), "timeout"), (error.URLError("offline"), "upstream_outage")):
        opener = Opener(exc=exc)
        with mock.patch.object(admission.request, "build_opener", return_value=opener):
            try:
                admission.fetch_repo_metadata_unauthenticated("octo/demo")
                raise AssertionError("expected AdmissionError")
            except admission.AdmissionError as got:
                assert got.reason == expected


def test_canonicalization_and_phase_validation():
    with mock.patch.object(admission, "fetch_repo_metadata_unauthenticated", return_value={"private": False}):
        assert admission.admit_public_repository("https://github.com/octo/demo.git", phase="enqueue") == "octo/demo"
        assert admission.admit_public_repository("octo/demo", phase="execute") == "octo/demo"
    try:
        admission.admit_public_repository("https://gitlab.com/octo/demo", phase="enqueue")
        raise AssertionError("expected malformed repository")
    except admission.AdmissionError as exc:
        assert exc.reason == "malformed_repository"



def test_api_enqueue_gate_and_generic_error():
    from types import SimpleNamespace
    from unittest import mock
    import api_service
    from api_service import ApiError, ApiService
    from server_config import ServerConfig

    cfg = ServerConfig(
        api_key=None, get_requires_api_key=False, allow_post_runs=True,
        run_timeout_sec=60, max_queue_length=4, rate_limit_per_min=0,
        rate_limit_burst=1, max_runs=0, max_data_bytes=0,
        max_run_age_sec=0, max_repo_bytes=0, repo_cache="/tmp/cache",
        structured_logs=False, auth_mode="multi", session_secret="test-secret",
    )
    class Queue:
        def __init__(self):
            self.called = False
        def posts_enabled(self):
            return True
        def enqueue(self, *args, **kwargs):
            self.called = True
            return SimpleNamespace(id="run-enqueue", to_public=lambda: {"id": "run-enqueue"})
        def get_public(self, run_id):
            return {"id": run_id, "status": "queued"}

    with tempfile.TemporaryDirectory() as temp:
        queue = Queue()
        api = ApiService(Path(temp), cfg, queue=queue)
        api.current_principal = lambda: SimpleNamespace(id="11111111-1111-4111-8111-111111111111", all_runs=False)
        with mock.patch.object(api_service, "admit_public_repository", return_value="octo/demo") as gate:
            payload = api.start_run("octo/demo", "a" * 40, "b" * 40)
            assert payload["id"] == "run-enqueue" and queue.called
            assert gate.call_args.kwargs["phase"] == "enqueue"

        queue.called = False
        with mock.patch.object(api_service, "admit_public_repository", side_effect=admission.AdmissionError("timeout")):
            try:
                api.start_run("octo/private", "a" * 40, "b" * 40)
                raise AssertionError("expected generic admission error")
            except ApiError as exc:
                assert exc.code == 400
                assert exc.message == "Repository is not available for anonymous analysis"
            assert not queue.called


def test_queue_rechecks_visibility_before_pipeline():
    from types import SimpleNamespace
    from unittest import mock
    import tempfile
    import run_queue as rq
    from run_queue import RunJob, RunQueue
    from server_config import ServerConfig

    cfg = ServerConfig(
        api_key=None, get_requires_api_key=False, allow_post_runs=False,
        run_timeout_sec=60, max_queue_length=4, rate_limit_per_min=0,
        rate_limit_burst=1, max_runs=0, max_data_bytes=0,
        max_run_age_sec=0, max_repo_bytes=0, repo_cache="/tmp/cache",
        structured_logs=False, auth_mode="multi", session_secret="test-secret",
    )
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        (root / ".jobs").mkdir()
        queue = RunQueue(root, config=cfg, allow_post=False, diffmagic_bin="/bin/true")
        job = RunJob(
            id="run-execute", repo="octo/demo", before="a" * 40, after="b" * 40,
            status="resolving", created_at=1.0, log_path=str(root / ".jobs" / "run-execute.log"),
            principal_id="11111111-1111-4111-8111-111111111111", principal_kind="anonymous",
        )
        checks = []
        events = []
        captured = {}
        def fake_admit(repo, *, phase):
            checks.append((repo, phase))
            events.append("admission")
            return repo
        def fake_coalesce(cache_root, slug, *, before="", after="", commit=""):
            events.append("resolve")
            return before, after, {"inferred": [], "notes": []}
        def fake_run(cmd, **kwargs):
            captured.update(kwargs.get("env") or {})
            return SimpleNamespace(returncode=0)
        with mock.patch.object(rq, "admit_public_repository", side_effect=fake_admit), \
             mock.patch.object(rq, "coalesce_run_shas", side_effect=fake_coalesce), \
             mock.patch.object(rq.subprocess, "run", side_effect=fake_run):
            queue._execute(job)
        assert checks == [("octo/demo", "execute"), ("octo/demo", "execute")], checks
        assert events == ["admission", "resolve", "admission"], events
        assert captured.get("DIFFMAGIC_AUTH_MODE") == "multi"
        assert "GITHUB_TOKEN" not in captured and "GH_TOKEN" not in captured


def main():
    test_public_metadata_is_accepted_without_auth()
    test_private_unknown_and_malformed_fail_closed()
    test_malformed_and_oversized_response_fail_closed()
    test_http_failure_classes_fail_closed()
    test_timeout_and_network_failure()
    test_canonicalization_and_phase_validation()
    test_api_enqueue_gate_and_generic_error()
    test_queue_rechecks_visibility_before_pipeline()
    print("repository admission tests passed")


if __name__ == "__main__":
    main()
