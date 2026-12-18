#!/usr/bin/env python3
"""Git subprocess environment and command policy for public multi-tenant mode."""
from __future__ import annotations

import os
from pathlib import Path


_SECRET_ENV = {
    "GITHUB_TOKEN", "GH_TOKEN", "GIT_ASKPASS", "SSH_ASKPASS", "SSH_AUTH_SOCK",
    "GIT_SSH", "GIT_SSH_COMMAND", "GIT_CONFIG", "GIT_CONFIG_PARAMETERS",
    "GIT_CONFIG_COUNT", "GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE",
    "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES",
}


def is_multi_mode(environ: dict[str, str] | None = None) -> bool:
    env = os.environ if environ is None else environ
    return (env.get("DIFFMAGIC_AUTH_MODE") or "").strip().lower() == "multi"


def sanitized_git_environment(
    base: dict[str, str] | None = None, *, mode: str | None = None
) -> dict[str, str]:
    """Return a public-only Git environment that cannot consult ambient credentials."""
    env = dict(os.environ if base is None else base)
    if not is_multi_mode(env) and (mode or "").strip().lower() != "multi":
        return env
    for key in list(env):
        if key in _SECRET_ENV or key.startswith("GIT_"):
            env.pop(key, None)
    env["GIT_CONFIG_NOSYSTEM"] = "1"
    env["GIT_CONFIG_SYSTEM"] = os.devnull
    env["GIT_CONFIG_GLOBAL"] = os.devnull
    env["GIT_TERMINAL_PROMPT"] = "0"
    env["GIT_ASKPASS"] = "/bin/false"
    env["SSH_ASKPASS"] = "/bin/false"
    env["GCM_INTERACTIVE"] = "Never"
    env.pop("SSH_AUTH_SOCK", None)
    return env


def git_command(args: list[str], *, env: dict[str, str] | None = None) -> list[str]:
    if not is_multi_mode(env):
        return ["git", *args]
    return [
        "git",
        "-c", "credential.helper=",
        "-c", "core.askPass=/bin/false",
        "-c", "core.sshCommand=/bin/false",
        "-c", "protocol.file.allow=never",
        *args,
    ]


def public_cache_root(configured: str | Path, *, mode: str | None = None) -> Path:
    root = Path(configured)
    active_mode = mode or (os.environ.get("DIFFMAGIC_AUTH_MODE") or "").strip().lower()
    if active_mode == "multi":
        return root / "multi-public"
    return root
