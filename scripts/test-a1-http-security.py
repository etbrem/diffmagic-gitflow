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
from test_a1_fixtures import write_multi_run, write_orphan_run  # noqa: E402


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
    def __init__(self, data: Path, config: ServerConfig) -> None:
        serve = load_serve()
        self.serve = serve
        self.data = data
        self.config = config
        self.rest_port = free_port()
        self.mcp_port = free_port()
        self.api = serve.ApiService(data, config)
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


def _token(cfg: ServerConfig, principal_id: str) -> str:
    return mint_principal_token(cfg.session_secret or "", principal_id, ttl_sec=3600)[0]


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
        status, _, hdrs2 = harness.post("/api/runs", body, {})
        assert status in (200, 202), status
        assert any(k.lower() == "set-cookie" for k in hdrs2)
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


def _tool_payload(result) -> dict:  # noqa: ANN001
    if not result.content:
        return {"code": 500, "error": "empty tool result"}
    text = result.content[0].text or ""
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"code": 404 if getattr(result, "isError", False) else 200, "error": text}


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

        cookie_headers = {
            "Cookie": f"diffmagic_principal={_token(cfg, owner)}",
        }

        async def assert_tool_denied(tool: str, args: dict) -> None:
            result = await _mcp_tool(mcp_url, other_headers, tool, args)
            payload = _tool_payload(result)
            assert result.isError, (tool, payload)
            assert payload.get("code") in (404, 400, 408, 409), (tool, payload)

        async def exercise() -> None:
            for tool, args in (
                ("get_run", {"run_id": run_a}),
                ("wait_for_run", {"run_id": run_a, "timeout_sec": 1}),
                ("get_results", {"run_id": run_a}),
                ("get_file", {"run_id": run_a, "path": "outputs/result.txt"}),
                ("get_pipeline", {"run_id": run_a}),
                ("get_briefing", {"run_id": run_a}),
                ("list_components", {"run_id": run_a}),
                ("get_component", {"run_id": run_a, "ref": "c0"}),
                ("get_source", {"run_id": run_a, "path": "Main.java"}),
            ):
                await assert_tool_denied(tool, args)

            owner_run = _tool_payload(
                await _mcp_tool(mcp_url, owner_headers, "get_run", {"run_id": run_a})
            )
            assert owner_run.get("id") == run_a, owner_run
            owner_wait = _tool_payload(
                await _mcp_tool(mcp_url, owner_headers, "wait_for_run", {"run_id": run_a, "timeout_sec": 1})
            )
            assert owner_wait.get("status") == "done", owner_wait

            good = _tool_payload(
                await _mcp_tool(mcp_url, cookie_headers, "get_run", {"run_id": run_a})
            )
            assert good.get("id") == run_a, good

            for uri in (
                f"diffmagic://runs/{run_a}/manifest",
                f"diffmagic://runs/{run_a}/artifact.zip",
            ):
                denied = False
                try:
                    await _mcp_resource(mcp_url, other_headers, uri)
                except Exception:
                    denied = True
                assert denied, uri
                owner_text = await _mcp_resource(mcp_url, owner_headers, uri)
                assert owner_text

            async def cross_read(peer_run: str, headers: dict[str, str]) -> None:
                result = await _mcp_tool(mcp_url, headers, "get_run", {"run_id": peer_run})
                payload = _tool_payload(result)
                assert result.isError and payload.get("code") == 404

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
                payload = _tool_payload(result)
                assert result.isError, (auth, payload)
                assert payload.get("code") == 401 or '"code": 401' in str(
                    payload.get("error", "")
                ), (auth, payload)
            try:
                await _mcp_tool(mcp_url, {"Authorization": "Bearer "}, "get_run", {"run_id": run_a})
                raise AssertionError("expected Bearer-space denial")
            except Exception:
                pass

        asyncio.run(exercise())
        harness.stop()


def test_mcp_through_rest_proxy() -> None:
    owner = "99999999-9999-4999-8999-999999999999"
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

        async def exercise() -> None:
            good = _tool_payload(await _mcp_tool(proxy_url, owner_headers, "get_run", {"run_id": run_id}))
            assert good.get("id") == run_id
            denied = False
            try:
                await _mcp_resource(
                    proxy_url,
                    {"Authorization": f"Bearer {_token(cfg, '88888888-8888-4888-8888-888888888888')}"},
                    f"diffmagic://runs/{run_id}/manifest",
                )
            except Exception:
                denied = True
            assert denied

        asyncio.run(exercise())
        harness.stop()


def main() -> None:
    test_post_malformed_authorization_does_not_mint()
    test_rest_cross_principal_and_source_order()
    test_list_does_not_discover_foreign_runs()
    test_streamable_mcp_tools_and_resources()
    test_mcp_through_rest_proxy()
    print("a1 http security tests passed")


if __name__ == "__main__":
    main()