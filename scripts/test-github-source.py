#!/usr/bin/env python3
"""Offline tests for docker/github_source.py (per-file GitHub fallback).

No network: the two seams ``_get`` (HTTP) and the memoized download are patched, so
these run anywhere, including the image smoke test.
"""
from __future__ import annotations

import base64
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

import github_source  # noqa: E402

REPO = "acme/demo"
SHA = "a" * 40
PATH = "src/main/java/A.java"
BODY = b"class A {}\n"


def _contents_json(content: bytes, *, encoding: str = "base64", kind: str = "file") -> bytes:
    payload = {
        "type": kind,
        "encoding": encoding,
        "content": base64.b64encode(content).decode() if encoding == "base64" else "",
    }
    return json.dumps(payload).encode()


def _fake_get(responses: dict[str, bytes | None]):
    calls: list[str] = []

    def get(url: str, accept: str, *, public_only: bool = False) -> bytes | None:
        calls.append(url)
        for prefix, value in responses.items():
            if url.startswith(prefix):
                return value
        return None

    return get, calls


def test_inline_base64() -> None:
    get, calls = _fake_get({"https://api.github.com/": _contents_json(BODY)})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) == BODY
        assert len(calls) == 1, calls
    finally:
        github_source._get = original


def test_github_url_and_slug_are_both_accepted() -> None:
    get, _ = _fake_get({"https://api.github.com/repos/acme/demo/": _contents_json(BODY)})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) == BODY
    finally:
        github_source._get = original


def test_large_file_falls_back_to_raw_url() -> None:
    # Contents API reports >1 MiB files as encoding "none" with empty content.
    api_payload = _contents_json(b"", encoding="none")
    get, calls = _fake_get(
        {
            "https://api.github.com/": api_payload,
            "https://raw.githubusercontent.com/acme/demo/": BODY,
        }
    )
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) == BODY
        assert any(url.startswith("https://raw.githubusercontent.com/") for url in calls), calls
    finally:
        github_source._get = original


def test_api_failure_falls_back_to_raw() -> None:
    get, _ = _fake_get({"https://raw.githubusercontent.com/": BODY})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) == BODY
    finally:
        github_source._get = original


def test_miss_is_none_and_memoized() -> None:
    get, calls = _fake_get({})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) is None
        first = len(calls)
        assert github_source.fetch_file(REPO, SHA, PATH) is None
        assert len(calls) == first, "pinned revision misses must not re-hit the network"
        assert github_source.fetch_file(REPO, SHA, PATH.lower()) is None
    finally:
        github_source._get = original


def test_directory_and_unsafe_inputs_never_hit_the_network() -> None:
    get, calls = _fake_get({"https://": _contents_json(BODY, kind="dir")})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) is None
        for repo, rev, path in (
            ("acme", SHA, PATH),
            ("acme/demo", "not-a-sha", PATH),
            ("acme/demo", SHA, ""),
            ("acme/demo", SHA, "../etc/passwd"),
            ("acme/demo", SHA, "/etc/passwd"),
            ("acme/demo", SHA, "src//A.java"),
        ):
            assert github_source.fetch_file(repo, rev, path) is None, (repo, rev, path)
        assert len(calls) == 1 and calls[0].startswith(
            "https://api.github.com/repos/acme/demo/contents/"
        ), calls
    finally:
        github_source._get = original


def test_operator_switch_disables_the_fallback() -> None:
    get, calls = _fake_get({"https://api.github.com/": _contents_json(BODY)})
    original = github_source._get
    github_source._get = get
    github_source.clear_cache()
    previous = os.environ.get("DIFFMAGIC_GITHUB_FETCH")
    os.environ["DIFFMAGIC_GITHUB_FETCH"] = "0"
    try:
        assert github_source.fetch_file(REPO, SHA, PATH) is None
        assert calls == [], calls
    finally:
        github_source._get = original
        if previous is None:
            os.environ.pop("DIFFMAGIC_GITHUB_FETCH", None)
        else:
            os.environ["DIFFMAGIC_GITHUB_FETCH"] = previous


def test_multi_mode_ignores_github_pat_env() -> None:
    previous = {name: os.environ.pop(name, None) for name in ("GITHUB_PAT", "GH_TOKEN", "DIFFMAGIC_AUTH_MODE")}
    try:
        os.environ["DIFFMAGIC_AUTH_MODE"] = "multi"
        os.environ["GITHUB_PAT"] = "pat-secret"
        assert github_source._token() is None
        assert "Authorization" not in github_source._headers("application/vnd.github.v3+json")
    finally:
        for name, value in previous.items():
            os.environ.pop(name, None)
            if value is not None:
                os.environ[name] = value


def test_public_only_rejects_untrusted_hosts_without_network() -> None:
    assert not github_source._trusted_github_url("https://evil.example/steal")
    assert github_source._trusted_github_url("https://api.github.com/repos/x")
    assert github_source._trusted_github_url("https://raw.githubusercontent.com/x/y/z")


def test_token_header() -> None:
    previous = {name: os.environ.pop(name, None) for name in ("GITHUB_TOKEN", "GH_TOKEN", "DIFFMAGIC_AUTH_MODE")}
    try:
        os.environ["DIFFMAGIC_AUTH_MODE"] = "operator"
        assert "Authorization" not in github_source._headers("application/vnd.github.v3+json")
        os.environ["GITHUB_TOKEN"] = " tok "
        headers = github_source._headers("application/vnd.github.v3+json")
        assert headers["Authorization"] == "Bearer tok", headers
        assert "Authorization" not in github_source._headers("x", public_only=True)
        os.environ.pop("GITHUB_TOKEN")
        os.environ["GH_TOKEN"] = "alt"
        assert github_source._headers("x")["Authorization"] == "Bearer alt"
        os.environ["DIFFMAGIC_AUTH_MODE"] = "multi"
        assert github_source._token() is None
        assert "Authorization" not in github_source._headers("x")
    finally:
        for name, value in previous.items():
            os.environ.pop(name, None)
            if value is not None:
                os.environ[name] = value


def main() -> None:
    test_inline_base64()
    test_github_url_and_slug_are_both_accepted()
    test_large_file_falls_back_to_raw_url()
    test_api_failure_falls_back_to_raw()
    test_miss_is_none_and_memoized()
    test_directory_and_unsafe_inputs_never_hit_the_network()
    test_operator_switch_disables_the_fallback()
    test_multi_mode_ignores_github_pat_env()
    test_public_only_rejects_untrusted_hosts_without_network()
    test_token_header()
    print("github source fallback tests passed")


if __name__ == "__main__":
    try:
        main()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)
