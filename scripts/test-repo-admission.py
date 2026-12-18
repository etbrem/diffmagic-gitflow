#!/usr/bin/env python3
"""Public repository admission contract tests."""
from __future__ import annotations

import json
import sys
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


def test_http_failure_classes_fail_closed():
    cases = (
        (401, "visibility_denied"),
        (403, "visibility_denied"),
        (404, "visibility_denied"),
        (403, "rate_limited"),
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


def main():
    test_public_metadata_is_accepted_without_auth()
    test_private_unknown_and_malformed_fail_closed()
    test_http_failure_classes_fail_closed()
    test_timeout_and_network_failure()
    test_canonicalization_and_phase_validation()
    print("repository admission tests passed")


if __name__ == "__main__":
    main()
