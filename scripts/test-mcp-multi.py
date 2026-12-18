#!/usr/bin/env python3
"""HTTP MCP principal enforcement in multi auth mode."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from api_service import ApiError, ApiService  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _multi_cfg() -> ServerConfig:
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
        session_secret="mcp-multi-secret",
        principal_ttl_sec=3600,
    )


def test_mcp_http_resource_denial() -> None:
    try:
        import mcp_server
    except SystemExit as exc:
        raise AssertionError("mcp==1.30.0 required for MCP auth tests") from exc

    from principal_token import mint_principal_token  # noqa: E402

    owner = "66666666-6666-4666-8666-666666666666"
    other = "77777777-7777-4777-8777-777777777777"
    run_id = "mcprun000001"
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact = data / run_id / "artifact"
        (artifact / "outputs").mkdir(parents=True)
        (artifact / "manifest.json").write_text(
            json.dumps({"artifact_name": "artifact", "input_references": {}}), encoding="utf-8"
        )
        (data / ".jobs").mkdir()
        (data / ".jobs" / f"{run_id}.json").write_text(
            json.dumps(
                {
                    "principal_id": owner,
                    "principal_kind": "anonymous",
                    "status": "done",
                }
            ),
            encoding="utf-8",
        )
        api = ApiService(data, _multi_cfg())
        mcp = mcp_server.build_mcp(api)

        class _FakeMCP:
            def __init__(self, bearer: str):
                self._request = SimpleNamespace(headers={"authorization": f"Bearer {bearer}"})

            def get_context(self):
                return SimpleNamespace(request_context=SimpleNamespace(request=self._request))

        other_token = mint_principal_token(api.config.session_secret or "", other, ttl_sec=3600)[0]
        fake = _FakeMCP(other_token)
        try:
            mcp_server._authorize(fake, api)
            api.read_resource(f"diffmagic://runs/{run_id}/manifest")
            raise AssertionError("expected MCP cross-principal denial")
        except ApiError as exc:
            assert exc.code == 404


def main() -> None:
    test_mcp_http_resource_denial()
    print("mcp multi tests passed")


if __name__ == "__main__":
    main()