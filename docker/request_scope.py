#!/usr/bin/env python3
"""Per-request principal resolution using contextvars (thread/task isolated)."""
from __future__ import annotations

from contextlib import contextmanager
from contextvars import ContextVar, Token
from typing import Iterator

from access_policy import RequestContext, ResolvedPrincipal, resolve_principal
from server_config import ServerConfig

_resolved: ContextVar[ResolvedPrincipal | None] = ContextVar("diffmagic_resolved_principal", default=None)


def current_resolved() -> ResolvedPrincipal | None:
    return _resolved.get()


@contextmanager
def principal_scope(
    config: ServerConfig,
    ctx: RequestContext,
    *,
    allow_mint: bool = False,
) -> Iterator[ResolvedPrincipal]:
    resolved = resolve_principal(config, ctx, allow_mint=allow_mint)
    reset_token: Token = _resolved.set(resolved)
    try:
        yield resolved
    finally:
        _resolved.reset(reset_token)