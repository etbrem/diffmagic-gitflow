#!/usr/bin/env python3
"""REST Handler + streamable HTTP MCP integration tests for Phase A1 security."""
from __future__ import annotations

import asyncio
import dataclasses
import importlib.util
import json
import socket
import sys
import tempfile
import threading
import time
from http.client import HTTPConnection
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))
sys.path.insert(0, str(ROOT / "scripts"))

from principal_token import mint_principal_token  # noqa: E402
from server_config import ServerConfig  # noqa: E402
from test_a1_fixtures import (  # noqa: E402
    FIXTURE_COMPONENT_REF,
    FIXTURE_SOURCE_PATH,
    write_multi_run,
    write_orphan_run,
)

RUN_DERIVED_TOOL_CASES: tuple[tuple[str, dict], ...] = (
    ("get_run", {"run_id": "{run_id}"}),
    ("wait_for_run", {"run_id": "{run_id}", "timeout_sec": 1}),
    ("get_results", {"run_id": "{run_id}"}),
    ("get_file", {"run_id": "{run_id}", "path": "outputs/result.txt"}),
    ("get_pipeline", {"run_id": "{run_id}"}),
    ("get_briefing", {"run_id": "{run_id}"}),
    ("list_components", {"run_id": "{run_id}"}),
    ("get_component", {"run_id": "{run_id}", "ref": FIXTURE_COMPONENT_REF}),
    ("get_source", {"run_id": "{run_id}", "path": FIXTURE_SOURCE_PATH}),
)


def _fixture_source_fetcher(_repository: str, _rev: str, path: str) -> bytes | None:
    if path == FIXTURE_SOURCE_PATH:
        return b"class Main {}\n"
    return None


def load_serve():
    spec = importlib.util.spec_from_file_location("diffmagic_serve_a1", ROOT / "docker" / "serve.py")
    module = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(module)
    return module


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def multi_cfg(secret: str = "http-a1-secret") -> ServerConfig:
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


class HttpHarness:
    def __init__(
        self,
        data: Path,
        config: ServerConfig,
        *,
        source_fetcher=_fixture_source_fetcher,
    ) -> None:
        serve = load_serve()
        self.serve = serve
        self.data = data
        self.config = config
        self.rest_port = free_port()
        self.mcp_port = free_port()
        queue = None
        if config.allow_post_runs:
            from run_queue import RunQueue

            queue = RunQueue(
                data,
                config=config,
                diffmagic_bin="/bin/false",
                timeout_sec=min(config.run_timeout_sec, 5),
            )
        self.api = serve.ApiService(data, config, source_fetcher=source_fetcher, queue=queue)
        serve.Handler.data_root = data
        serve.Handler.app_root = (ROOT / "app").resolve()
        serve.Handler.server_config = config
        serve.Handler.api = self.api
        serve.Handler.mcp_upstream_port = self.mcp_port
        self.rest_server = serve.ThreadingHTTPServer(("127.0.0.1", self.rest_port), serve.Handler)
        self._rest_thread = threading.Thread(target=self.rest_server.serve_forever, daemon=True)
        self._mcp_thread = serve.start_streamable_http_thread(
            self.api, host="127.0.0.1", port=self.mcp_port
        )

    def start(self) -> None:
        self._rest_thread.start()

    def stop(self) -> None:
        self.rest_server.shutdown()
        self._rest_thread.join(timeout=10)
        if self._rest_thread.is_alive():
            raise RuntimeError("REST harness thread did not stop")
        if self.api.queue is not None:
            self.api.queue.shutdown_and_join(timeout=30)

    def get(self, path: str, headers: dict[str, str] | None = None) -> tuple[int, bytes, dict[str, str]]:
        conn = HTTPConnection("127.0.0.1", self.rest_port, timeout=10)
        conn.request("GET", path, headers=headers or {})
        response = conn.getresponse()
        body = response.read()
        resp_headers = {k: v for k, v in response.getheaders()}
        conn.close()
        return response.status, body, resp_headers

    def post(
        self, path: str, body: str, headers: dict[str, str] | None = None
    ) -> tuple[int, bytes, dict[str, str]]:
        merged = {"Content-Type": "application/json", **(headers or {})}
        conn = HTTPConnection("127.0.0.1", self.rest_port, timeout=10)
        conn.request("POST", path, body=body.encode("utf-8"), headers=merged)
        response = conn.getresponse()
        payload = response.read()
        resp_headers = {k: v for k, v in response.getheaders()}
        conn.close()
        return response.status, payload, resp_headers

    def post_cookie_fields(
        self,
        path: str,
        body: str,
        cookie_fields: list[str],
        *,
        extra_headers: dict[str, str] | None = None,
        port: int | None = None,
    ) -> tuple[int, bytes, dict[str, str]]:
        """POST with multiple separate Cookie header fields (raw HTTP)."""
        target_port = self.rest_port if port is None else port
        payload = body.encode("utf-8")
        conn = HTTPConnection("127.0.0.1", target_port, timeout=10)
        conn.putrequest("POST", path)
        headers = {"Content-Type": "application/json", **(extra_headers or {})}
        for key, value in headers.items():
            conn.putheader(key, value)
        conn.putheader("Content-Length", str(len(payload)))
        for field in cookie_fields:
            conn.putheader("Cookie", field)
        conn.endheaders()
        conn.send(payload)
        response = conn.getresponse()
        resp_body = response.read()
        resp_headers = {k: v for k, v in response.getheaders()}
        conn.close()
        return response.status, resp_body, resp_headers


def _token(cfg: ServerConfig, principal_id: str) -> str:
    return mint_principal_token(cfg.session_secret or "", principal_id, ttl_sec=3600)[0]


def _tool_args(template: dict, run_id: str) -> dict:
    return {
        k: (v.format(run_id=run_id) if isinstance(v, str) else v)
        for k, v in template.items()
    }


def _parse_mcp_tool_json(text: str, *, error: bool) -> dict:
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            if error and "code" not in parsed:
                raise AssertionError(f"MCP tool error JSON missing code: {text[:300]!r}")
            return parsed
    except json.JSONDecodeError:
        if not error:
            raise AssertionError(f"expected JSON MCP tool payload, got {text[:300]!r}") from None
    if error and text.startswith("Error executing tool ") and ": " in text:
        tail = text.split(": ", 1)[1].strip()
        try:
            nested = json.loads(tail)
        except json.JSONDecodeError as exc:
            raise AssertionError(f"unrecognized MCP tool error payload: {text[:300]!r}") from exc
        if not isinstance(nested, dict) or "code" not in nested:
            raise AssertionError(f"MCP tool error JSON missing code: {tail[:300]!r}")
        return nested
    raise AssertionError(f"unrecognized MCP tool payload: {text[:300]!r}")


def _tool_payload_json(result, *, expect_error: bool) -> dict:  # noqa: ANN001
    assert bool(getattr(result, "isError", False)) == expect_error, result
    assert result.content, "empty MCP tool content"
    text = result.content[0].text or ""
    return _parse_mcp_tool_json(text, error=expect_error)


def _assert_owner_tool_success(tool: str, payload: dict, run_id: str) -> None:
    if tool == "get_run":
        assert payload.get("id") == run_id, payload
    elif tool == "wait_for_run":
        assert payload.get("status") == "done", payload
    elif tool == "get_results":
        assert "output_summaries" in payload, payload
    elif tool == "get_file":
        assert payload.get("encoding") == "utf-8" or "content" in payload, payload
    elif tool == "get_pipeline":
        assert payload.get("timings_available") is True or payload.get("steps"), payload
    elif tool == "get_briefing":
        assert "counts" in payload or "highlights" in payload, payload
    elif tool == "list_components":
        items = payload.get("items")
        assert isinstance(items, list) and items, payload
    elif tool == "get_component":
        assert payload.get("ref") == FIXTURE_COMPONENT_REF, payload
    elif tool == "get_source":
        assert payload.get("path") == FIXTURE_SOURCE_PATH and payload.get("lines"), payload
    else:
        raise AssertionError(f"no owner success rule for {tool!r}")


def _mcp_error_with_message(message: str):
    from mcp.shared.exceptions import McpError
    from mcp.types import ErrorData

    return McpError(ErrorData(code=0, message=message))


def test_resource_error_code_rejects_false_positives() -> None:
    class _SubstringTrap(Exception):
        def __str__(self) -> str:
            return 'transport glitch with stray "code": 404 text'

    assert _resource_error_code(_SubstringTrap()) is None
    assert _resource_error_code(Exception('{"code": 404')) is None
    assert _resource_error_code(Exception("not json at all")) is None
    generic_json = 'transport failure: {"error": "x", "code": 404}'
    assert _resource_error_code(Exception(generic_json)) is None
    try:
        raise ExceptionGroup("task", [Exception(generic_json)])
    except BaseException as exc:
        assert _resource_error_code(exc) is None

    payload404 = (
        'Error creating resource from template: {"error": "Unknown run id", "code": 404}'
    )
    assert _resource_error_code(_mcp_error_with_message(payload404)) == 404
    assert _resource_error_code(_mcp_error_with_message('{"error": "nope", "code": 401}')) == 401
    try:
        raise ExceptionGroup(
            "task",
            [ExceptionGroup("inner", [_mcp_error_with_message(payload404)])],
        )
    except BaseException as exc:
        assert _resource_error_code(exc) == 404


def test_non_json_tool_error_does_not_fake_404() -> None:
    class _Block:
        def __init__(self, text: str) -> None:
            self.text = text

    class _Result:
        isError = True
        content = [_Block("plain transport failure not json")]

    try:
        _parse_mcp_tool_json(_Result.content[0].text, error=True)
        raise AssertionError("expected parse failure")
    except AssertionError as exc:
        assert "unrecognized MCP tool" in str(exc)
        assert "404" not in str(exc)


def _assert_auth_error_payload(payload: dict, *, code: int) -> None:
    if payload.get("code") == code:
        return
    nested = payload.get("error", "")
    if isinstance(nested, str) and f'"code": {code}' in nested:
        return
    raise AssertionError(f"expected code {code}, got {payload!r}")


async def _mcp_tool(url: str, headers: dict[str, str], name: str, arguments: dict):
    from mcp import ClientSession
    from mcp.client.streamable_http import streamablehttp_client

    async with streamablehttp_client(url, headers=headers) as streams:
        read_stream, write_stream, _ = streams
        async with ClientSession(read_stream, write_stream) as session:
            await session.initialize()
            return await session.call_tool(name, arguments)


async def _mcp_resource(url: str, headers: dict[str, str], uri: str) -> str:
    from mcp import ClientSession
    from mcp.client.streamable_http import streamablehttp_client

    async with streamablehttp_client(url, headers=headers) as streams:
        read_stream, write_stream, _ = streams
        async with ClientSession(read_stream, write_stream) as session:
            await session.initialize()
            result = await session.read_resource(uri)
            return result.contents[0].text


def _iter_exceptions(exc: BaseException):
    if isinstance(exc, BaseExceptionGroup):
        for sub in exc.exceptions:
            yield from _iter_exceptions(sub)
        return
    yield exc


def _embedded_api_error_payload(text: str) -> dict | None:
    """Parse Diffmagic ApiError JSON embedded in an MCP client/server message."""
    for marker in ('{"error"', '{"code"'):
        start = text.rfind(marker)
        if start < 0:
            continue
        tail = text[start:].strip()
        try:
            data = json.loads(tail)
        except json.JSONDecodeError:
            continue
        if isinstance(data, dict) and isinstance(data.get("code"), int):
            return data
    return None


def _resource_error_code(exc: BaseException) -> int | None:
    from mcp.shared.exceptions import McpError

    for item in _iter_exceptions(exc):
        if not isinstance(item, McpError):
            continue
        payload = _embedded_api_error_payload(item.error.message or "")
        if payload is not None:
            return int(payload["code"])
    return None


async def _mcp_resource_expect_404(url: str, headers: dict[str, str], uri: str) -> None:
    try:
        body = await _mcp_resource(url, headers, uri)
    except BaseException as exc:
        code = _resource_error_code(exc)
        assert code == 404, (uri, exc)
        return
    raise AssertionError(f"expected 404 resource denial for {uri}, got body len {len(body)}")


async def _assert_tool_denied_404(
    url: str, headers: dict[str, str], tool: str, args: dict
) -> None:
    result = await _mcp_tool(url, headers, tool, args)
    payload = _tool_payload_json(result, expect_error=True)
    assert payload.get("code") == 404, (tool, payload)


_MCP_HTTP_HEADERS = {"Accept": "application/json, text/event-stream"}


def _mcp_raw_tools_call(
    harness: HttpHarness,
    cookie_fields: list[str],
    *,
    tool: str,
    arguments: dict,
) -> tuple[int, bytes]:
    init_body = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "a1-http-security", "version": "0"},
            },
        }
    )
    _, _, _ = harness.post_cookie_fields(
        "/mcp", init_body, [], port=harness.mcp_port, extra_headers=_MCP_HTTP_HEADERS
    )
    call_body = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {"name": tool, "arguments": arguments},
        }
    )
    status, body, _ = harness.post_cookie_fields(
        "/mcp",
        call_body,
        cookie_fields,
        port=harness.mcp_port,
        extra_headers=_MCP_HTTP_HEADERS,
    )
    return status, body


def test_rest_duplicate_cookie_header_fields_reject() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(multi_cfg("rest-multi-cookie"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        other = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
        t1, t2 = _token(cfg, owner), _token(cfg, other)
        body = json.dumps({"repo_url": "apache/kafka", "before": "a" * 40, "after": "b" * 40})
        cases = (
            [f"diffmagic_principal={t1}", f"diffmagic_principal={t2}"],
            [f"diffmagic_principal={t1}", f"diffmagic_principal={t1}"],
        )
        for fields in cases:
            status, _, hdrs = harness.post_cookie_fields("/api/runs", body, fields)
            assert status == 401, (fields, status)
            assert not any(k.lower() == "set-cookie" for k in hdrs)
        harness.stop()


def test_mcp_duplicate_cookie_header_fields_reject() -> None:
    owner = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
    other = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
    run_id = "mcpcookie001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_id, owner)
        cfg = multi_cfg("mcp-multi-cookie")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        t1, t2 = _token(cfg, owner), _token(cfg, other)
        status, body = _mcp_raw_tools_call(
            harness,
            [f"diffmagic_principal={t1}", f"diffmagic_principal={t2}"],
            tool="get_run",
            arguments={"run_id": run_id},
        )
        assert status == 200, status
        text = body.decode("utf-8", errors="replace")
        assert "Invalid authorization" in text and "401" in text and "isError" in text, text[:400]
        harness.stop()


def test_post_expired_principal_cookie_does_not_mint() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(multi_cfg("expired-cookie-secret"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        pid = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"
        body = json.dumps({"repo_url": "apache/kafka", "before": "a" * 40, "after": "b" * 40})
        with mock.patch("principal_token.time.time", return_value=1_000_000.0):
            token = mint_principal_token(cfg.session_secret or "", pid, ttl_sec=120)[0]
        with mock.patch("principal_token.time.time", return_value=1_000_500.0):
            status, _, hdrs = harness.post(
                "/api/runs",
                body,
                {"Cookie": f"diffmagic_principal={token}"},
            )
        assert status == 401, status
        assert not any(k.lower() == "set-cookie" for k in hdrs)
        harness.stop()


def test_post_ambiguous_principal_cookie_does_not_mint() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(multi_cfg("cookie-ambig-secret"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        body = json.dumps({"repo_url": "apache/kafka", "before": "a" * 40, "after": "b" * 40})
        owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        token = _token(cfg, owner)
        cases = (
            f"diffmagic_principal={token}; diffmagic_principal={token}",
            f"diffmagic_principal=bad; diffmagic_principal={token}",
            "diffmagic_principal=op-key",
            f"diffmagic_principal=not-a-token",
        )
        for cookie in cases:
            status, _, hdrs = harness.post("/api/runs", body, {"Cookie": cookie})
            assert status == 401, (cookie, status)
            assert not any(k.lower() == "set-cookie" for k in hdrs)
        # This assertion is about operator authentication and cookie minting,
        # not live GitHub metadata availability. Keep the real HTTP/auth stack,
        # but make public-repository admission deterministic; its fail-closed
        # behavior is covered independently by test-repo-admission.py.
        fake_job = mock.Mock()
        fake_job.id = "operator-auth-test"
        fake_job.to_public.return_value = {"id": fake_job.id, "status": "queued"}
        with (
            mock.patch("api_service.admit_public_repository", return_value="apache/kafka"),
            mock.patch.object(harness.api.queue, "enqueue", return_value=fake_job),
        ):
            status, _, hdrs_ok = harness.post("/api/runs", body, {"Authorization": "Bearer op-key"})
        assert status in (200, 202), status
        assert not any(k.lower() == "set-cookie" for k in hdrs_ok)
        harness.stop()


def test_post_malformed_authorization_does_not_mint() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        cfg = dataclasses.replace(multi_cfg("post-auth-secret"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        body = json.dumps({"repo_url": "apache/kafka", "before": "a" * 40, "after": "b" * 40})
        for auth in ("Basic dXNlcjpwYXNz", "Bearer", "Bearer "):
            status, _, hdrs = harness.post("/api/runs", body, {"Authorization": auth})
            assert status == 401, auth
            assert "Set-Cookie" not in {k.title() for k in hdrs} and not any(
                k.lower() == "set-cookie" for k in hdrs
            )
        fake_job = mock.Mock()
        fake_job.id = "anonymous-auth-test"
        fake_job.to_public.return_value = {"id": fake_job.id, "status": "queued"}
        with (
            mock.patch("api_service.admit_public_repository", return_value="apache/kafka"),
            mock.patch.object(harness.api.queue, "enqueue", return_value=fake_job),
        ):
            status, _, hdrs2 = harness.post("/api/runs", body, {})
        assert status in (200, 202), status
        assert any(k.lower() == "set-cookie" for k in hdrs2)
        harness.stop()


def test_queue_forged_job_not_in_rest_list() -> None:
    victim = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    attacker = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    run_id = "victimrun001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        (data / ".jobs").mkdir(parents=True)
        job = {
            "id": run_id,
            "repo": "acme/demo",
            "before": "a" * 40,
            "after": "b" * 40,
            "status": "queued",
            "created_at": 1.0,
            "principal_id": victim,
            "principal_kind": "anonymous",
        }
        (data / ".jobs" / f"{run_id}.json").write_text(json.dumps(job), encoding="utf-8")
        (data / ".jobs" / "zzzzforged01.json").write_text(
            json.dumps({**job, "principal_id": attacker}),
            encoding="utf-8",
        )
        cfg = dataclasses.replace(multi_cfg("queue-list-secret"), allow_post_runs=True)
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        att_headers = {"Authorization": f"Bearer {_token(cfg, attacker)}"}
        vic_headers = {"Authorization": f"Bearer {_token(cfg, victim)}"}
        status, body, _ = harness.get(f"/api/runs/{run_id}", att_headers)
        assert status == 404, (status, body)
        status, body, _ = harness.get("/api/runs", att_headers)
        assert status == 200
        listed = json.loads(body.decode())
        assert run_id not in {r["id"] for r in listed}
        status, body, _ = harness.get("/api/runs", vic_headers)
        assert status == 200
        listed_v = json.loads(body.decode())
        assert run_id in {r["id"] for r in listed_v}
        harness.stop()


def test_rest_cross_principal_and_source_order() -> None:
    owner = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
    other = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
    run_id = "restsec00001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_id, owner)
        cfg = multi_cfg()
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        other_headers = {"Authorization": f"Bearer {_token(cfg, other)}"}
        import run_discovery

        with mock.patch.object(run_discovery, "resolve_run", wraps=run_discovery.resolve_run) as spy:
            status, body, _ = harness.get(
                f"/api/runs/{run_id}/files/src/Main.java?ref={'a' * 40}", other_headers
            )
            assert status == 404, (status, body)
            spy.assert_not_called()
        status, body, _ = harness.get(f"/api/runs/{run_id}", other_headers)
        assert status == 404
        status, body, _ = harness.get(f"/api/runs/{run_id}/artifact.zip", other_headers)
        assert status == 404
        status, body, _ = harness.get(f"/api/runs/{run_id}/pipeline", other_headers)
        assert status == 404
        owner_headers = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        status, body, _ = harness.get(f"/api/runs/{run_id}", owner_headers)
        assert status == 200
        payload = json.loads(body.decode())
        assert payload["id"] == run_id
        harness.stop()


def test_list_does_not_discover_foreign_runs() -> None:
    owner = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"
    foreign = "ffffffff-ffff-4fff-8fff-ffffffffffff"
    owned_id = "ownedlist001"
    foreign_id = "foreignlst01"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, owned_id, owner)
        write_multi_run(data, foreign_id, foreign)
        write_orphan_run(data, "orphanrun01")
        cfg = multi_cfg()
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        import api_service

        with mock.patch("api_service.discover_runs") as discover:
            status, body, _ = harness.get(
                "/api/runs", {"Authorization": f"Bearer {_token(cfg, owner)}"}
            )
            assert status == 200
            runs = json.loads(body.decode())
            ids = {r["id"] for r in runs}
            assert owned_id in ids
            assert foreign_id not in ids
            assert "orphanrun01" not in ids
            discover.assert_not_called()
        harness.stop()


async def _mcp_exercise_cross_principal(
    url: str,
    *,
    owner_run: str,
    foreign_headers: dict[str, str],
    owner_headers: dict[str, str],
    cookie_headers: dict[str, str],
) -> None:
    for tool, arg_template in RUN_DERIVED_TOOL_CASES:
        args = _tool_args(arg_template, owner_run)
        await _assert_tool_denied_404(url, foreign_headers, tool, args)
        owner_result = await _mcp_tool(url, owner_headers, tool, args)
        owner_payload = _tool_payload_json(owner_result, expect_error=False)
        _assert_owner_tool_success(tool, owner_payload, owner_run)

    cookie_run = _tool_payload_json(
        await _mcp_tool(url, cookie_headers, "get_run", {"run_id": owner_run}),
        expect_error=False,
    )
    assert cookie_run.get("id") == owner_run, cookie_run

    for uri in (
        f"diffmagic://runs/{owner_run}/manifest",
        f"diffmagic://runs/{owner_run}/artifact.zip",
    ):
        await _mcp_resource_expect_404(url, foreign_headers, uri)
        owner_text = await _mcp_resource(url, owner_headers, uri)
        assert owner_text


def test_streamable_mcp_tools_and_resources() -> None:
    try:
        import mcp  # noqa: F401
    except ImportError as exc:
        raise AssertionError("mcp==1.30.0 required") from exc

    owner = "11111111-1111-4111-8111-111111111111"
    other = "22222222-2222-4222-8222-222222222222"
    run_a = "mcptools0001"
    run_b = "mcptools0002"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_a, owner)
        write_multi_run(data, run_b, other)
        cfg = multi_cfg("mcp-http-secret")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        mcp_url = f"http://127.0.0.1:{harness.mcp_port}/mcp"
        other_headers = {"Authorization": f"Bearer {_token(cfg, other)}"}
        owner_headers = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        cookie_headers = {"Cookie": f"diffmagic_principal={_token(cfg, owner)}"}

        async def exercise() -> None:
            await _mcp_exercise_cross_principal(
                mcp_url,
                owner_run=run_a,
                foreign_headers=other_headers,
                owner_headers=owner_headers,
                cookie_headers=cookie_headers,
            )

            async def cross_read(peer_run: str, headers: dict[str, str]) -> None:
                await _assert_tool_denied_404(
                    mcp_url, headers, "get_run", {"run_id": peer_run}
                )

            await asyncio.gather(
                cross_read(run_b, owner_headers),
                cross_read(run_a, other_headers),
            )

            for auth in ("Basic dXNlcjpwYXNz", "Bearer"):
                result = await _mcp_tool(
                    mcp_url,
                    {"Authorization": auth},
                    "get_run",
                    {"run_id": run_a},
                )
                payload = _tool_payload_json(result, expect_error=True)
                _assert_auth_error_payload(payload, code=401)
            # Empty bearer is rejected on REST POST; HTTP clients may refuse the header outright.

        asyncio.run(exercise())
        harness.stop()


def test_mcp_through_rest_proxy() -> None:
    owner = "99999999-9999-4999-8999-999999999999"
    other = "88888888-8888-4888-8888-888888888888"
    run_id = "proxyrun0001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        write_multi_run(data, run_id, owner)
        cfg = multi_cfg("proxy-mcp-secret")
        harness = HttpHarness(data, cfg)
        harness.start()
        time.sleep(0.35)
        proxy_url = f"http://127.0.0.1:{harness.rest_port}/mcp"
        owner_headers = {"Authorization": f"Bearer {_token(cfg, owner)}"}
        other_headers = {"Authorization": f"Bearer {_token(cfg, other)}"}
        cookie_headers = {"Cookie": f"diffmagic_principal={_token(cfg, owner)}"}

        async def exercise() -> None:
            await _mcp_exercise_cross_principal(
                proxy_url,
                owner_run=run_id,
                foreign_headers=other_headers,
                owner_headers=owner_headers,
                cookie_headers=cookie_headers,
            )

        asyncio.run(exercise())
        harness.stop()


def main() -> None:
    test_resource_error_code_rejects_false_positives()
    test_non_json_tool_error_does_not_fake_404()
    test_rest_duplicate_cookie_header_fields_reject()
    test_mcp_duplicate_cookie_header_fields_reject()
    test_post_expired_principal_cookie_does_not_mint()
    test_post_ambiguous_principal_cookie_does_not_mint()
    test_post_malformed_authorization_does_not_mint()
    test_queue_forged_job_not_in_rest_list()
    test_rest_cross_principal_and_source_order()
    test_list_does_not_discover_foreign_runs()
    test_streamable_mcp_tools_and_resources()
    test_mcp_through_rest_proxy()
    print("a1 http security tests passed")


if __name__ == "__main__":
    main()