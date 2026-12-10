#!/usr/bin/env python3
"""Proxy /mcp streamable HTTP to the internal MCP listener."""
from __future__ import annotations

import http.client
from typing import Iterable
from urllib.parse import urlparse


def forward_mcp_request(
    *,
    method: str,
    path: str,
    headers: Iterable[tuple[str, str]],
    body: bytes | None,
    upstream_host: str,
    upstream_port: int,
) -> tuple[int, list[tuple[str, str]], bytes]:
    parsed = urlparse(path)
    req_path = parsed.path or "/mcp"
    if parsed.query:
        req_path = f"{req_path}?{parsed.query}"
    conn = http.client.HTTPConnection(upstream_host, upstream_port, timeout=120)
    clean_headers = [(k, v) for k, v in headers if k.lower() not in ("host", "connection", "content-length")]
    conn.request(method, req_path, body=body, headers=dict(clean_headers))
    resp = conn.getresponse()
    data = resp.read()
    out_headers = list(resp.getheaders())
    conn.close()
    return resp.status, out_headers, data