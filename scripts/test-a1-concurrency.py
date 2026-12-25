#!/usr/bin/env python3
"""Concurrent principal isolation on a shared ApiService instance."""
from __future__ import annotations

import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from access_policy import RequestContext  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from principal_token import mint_principal_token  # noqa: E402
from server_config import ServerConfig  # noqa: E402
sys.path.insert(0, str(ROOT / "scripts"))
from test_a1_fixtures import write_multi_run  # noqa: E402


def _cfg(secret: str = "race-secret") -> ServerConfig:
    return ServerConfig(
        api_key="op-key",
        get_requires_api_key=False,
        allow_post_runs=False,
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
        auth_mode="multi",
        session_secret=secret,
        principal_ttl_sec=3600,
    )


def test_concurrent_principal_isolation() -> None:
    owner_a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    owner_b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    run_a = "runaaaa00001"
    run_b = "runbbbb00001"
    barrier = threading.Barrier(2)
    outcomes: list[str] = []

    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_a, owner_a)
        write_multi_run(data, run_b, owner_b)
        api = ApiService(data, _cfg())
        token_a = mint_principal_token(api.config.session_secret or "", owner_a, ttl_sec=3600)[0]
        token_b = mint_principal_token(api.config.session_secret or "", owner_b, ttl_sec=3600)[0]

        def worker(token: str, own: str, other: str) -> None:
            with api.principal_scope(RequestContext(bearer=token)):
                barrier.wait()
                with api.principal_scope(RequestContext(bearer=token)):
                    api.get_run(own)
                    try:
                        api.get_run(other)
                        outcomes.append("leak")
                    except ApiError as exc:
                        outcomes.append(f"deny-{exc.code}")

        threads = [
            threading.Thread(target=worker, args=(token_a, run_a, run_b)),
            threading.Thread(target=worker, args=(token_b, run_b, run_a)),
        ]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=10)
    assert outcomes.count("leak") == 0
    assert outcomes.count("deny-404") == 2


def main() -> None:
    test_concurrent_principal_isolation()
    print("a1 concurrency tests passed")


if __name__ == "__main__":
    main()