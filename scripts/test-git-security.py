#!/usr/bin/env python3
"""Multi-mode Git subprocess isolation tests."""
from __future__ import annotations

import os
import sys
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

from git_security import git_command, public_cache_root, sanitized_git_environment, sanitize_public_repository  # noqa: E402


def test_multi_environment_removes_ambient_credentials_and_git_overrides():
    source = {
        "PATH": "/usr/bin",
        "HOME": "/home/operator",
        "DIFFMAGIC_AUTH_MODE": "multi",
        "GITHUB_TOKEN": "secret-a",
        "GH_TOKEN": "secret-b",
        "GH_ENTERPRISE_TOKEN": "secret-c",
        "GIT_ASKPASS": "/tmp/askpass",
        "SSH_ASKPASS": "/tmp/ssh-askpass",
        "SSH_AUTH_SOCK": "/tmp/agent.sock",
        "GIT_CONFIG_COUNT": "1",
        "GIT_CONFIG_GLOBAL": "/tmp/evil-global",
        "GIT_CONFIG_SYSTEM": "/tmp/evil-system",
        "GIT_CONFIG_KEY_0": "credential.helper",
        "GIT_CONFIG_VALUE_0": "evil-helper",
        "GIT_DIR": "/tmp/evil.git",
        "GIT_SSH_COMMAND": "evil-ssh",
        "OTHER": "kept",
    }
    env = sanitized_git_environment(source)
    for key in ("GITHUB_TOKEN", "GH_TOKEN", "GH_ENTERPRISE_TOKEN", "SSH_AUTH_SOCK", "GIT_CONFIG_COUNT",
                "GIT_CONFIG_KEY_0", "GIT_CONFIG_VALUE_0", "GIT_DIR", "GIT_SSH_COMMAND"):
        assert key not in env, key
    assert env["GIT_ASKPASS"] == "/bin/false"
    assert env["SSH_ASKPASS"] == "/bin/false"
    assert env["GIT_CONFIG_NOSYSTEM"] == "1"
    assert env["GIT_CONFIG_GLOBAL"] == os.devnull
    assert env["GIT_CONFIG_SYSTEM"] == os.devnull
    assert env["GIT_TERMINAL_PROMPT"] == "0"
    assert env["OTHER"] == "kept"
    cmd = git_command(["fetch", "origin"], env=env)
    assert cmd[:2] == ["git", "-c"]
    assert "credential.helper=" in cmd
    assert "core.sshCommand=/bin/false" in cmd


def test_non_multi_environment_is_preserved():
    source = {"PATH": "/usr/bin", "GITHUB_TOKEN": "operator-token", "DIFFMAGIC_AUTH_MODE": "operator"}
    assert sanitized_git_environment(source) == source
    assert git_command(["status"], env=source) == ["git", "status"]


def test_multi_cache_is_separate():
    assert public_cache_root("/cache/repos", mode="multi") == Path("/cache/repos/multi-public")
    assert public_cache_root("/cache/repos", mode="operator") == Path("/cache/repos")



def test_configured_git_credential_helper_cannot_run():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        marker = root / "credential-helper-ran"
        repo = root / "repo"
        subprocess.run(["git", "init", "-q", str(repo)], check=True)
        helper = f"!touch {marker}"
        subprocess.run(["git", "-C", str(repo), "config", "--local", "credential.helper", helper], check=True)
        env = {
            "PATH": os.environ.get("PATH", "/usr/bin"),
            "HOME": str(root),
            "DIFFMAGIC_AUTH_MODE": "multi",
            "GITHUB_TOKEN": "ambient-token",
            "GH_TOKEN": "ambient-gh-token",
        }
        (root / ".gitconfig").write_text(
            f'[credential]\\n\\thelper = !touch {marker}\\n',
            encoding="utf-8",
        )
        safe = sanitized_git_environment(env, mode="multi")
        command = git_command(["-C", str(repo), "credential", "fill"], env=safe)
        subprocess.run(
            command, input="protocol=https\\nhost=github.com\\n\\n",
            text=True, capture_output=True, check=False, env=safe,
        )
        assert not marker.exists(), "ambient credential helper executed in multi mode"



def test_github_pat_and_proxy_environment_are_removed():
    source = {
        "PATH": "/usr/bin",
        "DIFFMAGIC_AUTH_MODE": "multi",
        "GITHUB_PAT": "pat-secret",
        "GH_PAT": "gh-pat",
        "GITHUB_ACCESS_TOKEN": "access",
        "HTTP_PROXY": "http://proxy.example:8080",
        "HTTPS_PROXY": "http://proxy.example:8080",
        "http_proxy": "http://user:pass@evil:1",
        "NETRC": "/home/operator/.netrc",
    }
    env = sanitized_git_environment(source)
    for key in source:
        if key in ("PATH", "DIFFMAGIC_AUTH_MODE"):
            continue
        assert key not in env, key


def test_multi_git_command_disables_hooks_and_sanitize_strips_executable_hooks():
    env = {"DIFFMAGIC_AUTH_MODE": "multi"}
    cmd = git_command(["status"], env=env)
    assert any("core.hooksPath=" in part for part in cmd), cmd
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        repo = root / "repo"
        marker = root / "hook-ran"
        subprocess.run(["git", "init", "-q", str(repo)], check=True)
        subprocess.run(
            ["git", "-C", str(repo), "config", "--local", "core.hooksPath", str(repo / "evil-hooks")],
            check=True,
        )
        hook = repo / ".git" / "hooks" / "post-checkout"
        hook.write_text(f"#!/bin/sh\ntouch {marker}\n", encoding="utf-8")
        hook.chmod(0o755)
        sanitize_public_repository(repo, "https://github.com/octo/demo.git", mode="multi")
        assert "core.hookspath" not in (repo / ".git" / "config").read_text(encoding="utf-8").lower()
        assert (hook.stat().st_mode & 0o111) == 0


def test_sentinel_post_checkout_hook_does_not_run_on_real_git_operation():
    """E-013 coverage: real Git op with sentinel hook; multi-mode command must not execute it."""
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        repo = root / "repo"
        marker = root / "hook-executed"
        positive = root / "hook-positive-control"
        git_base = ["git", "-C", str(repo), "-c", "user.email=t@e.com", "-c", "user.name=t"]
        subprocess.run(["git", "init", "-q", str(repo)], check=True)
        subprocess.run(git_base + ["commit", "--allow-empty", "-q", "-m", "init"], check=True)
        default_branch = subprocess.run(
            git_base + ["branch", "--show-current"],
            check=True,
            stdout=subprocess.PIPE,
            text=True,
        ).stdout.strip()
        hook_path = repo / ".git" / "hooks" / "post-checkout"
        hook_path.write_text(f"#!/bin/sh\ntouch {marker}\n", encoding="utf-8")
        hook_path.chmod(0o755)
        env = {
            "PATH": os.environ.get("PATH", "/usr/bin"),
            "HOME": str(root),
            "DIFFMAGIC_AUTH_MODE": "multi",
        }
        safe = sanitized_git_environment(env, mode="multi")
        cmd = git_command(
            ["-C", str(repo), "checkout", "-q", "-b", "sentinel-branch"],
            env=safe,
        )
        completed = subprocess.run(cmd, capture_output=True, check=False, env=safe)
        assert completed.returncode == 0, (completed.stderr, completed.stdout)
        branch = subprocess.run(
            git_base + ["branch", "--show-current"],
            check=True,
            stdout=subprocess.PIPE,
            text=True,
            env=env,
        )
        assert branch.stdout.strip() == "sentinel-branch"
        assert not marker.exists(), "post-checkout sentinel hook ran during multi-mode git checkout"

        hook_path.write_text(f"#!/bin/sh\ntouch {positive}\n", encoding="utf-8")
        hook_path.chmod(0o755)
        plain_env = {"PATH": os.environ.get("PATH", "/usr/bin"), "HOME": str(root)}
        subprocess.run(
            ["git", "-C", str(repo), "checkout", "-q", default_branch],
            check=False,
            env=plain_env,
        )
        assert positive.exists(), "positive control: hook did not run under plain git checkout"


def test_local_repo_credentials_and_rewrites_are_removed():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        repo = root / "repo"
        subprocess.run(["git", "init", "-q", str(repo)], check=True)
        subprocess.run(["git", "-C", str(repo), "remote", "add", "origin",
                        "https://user:password@github.com/octo/demo.git"], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "--local", "credential.helper",
                        "!touch " + str(root / "helper-ran")], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "--local",
                        "url.https://evil.example/.insteadOf", "https://github.com/"], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "--local",
                        "http.https://github.com/.extraheader", "Authorization: Bearer secret"], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "--local",
                        "http.https://github.com/.netrc", "true"], check=True)
        subprocess.run(["git", "-C", str(repo), "config", "--local",
                        "http.proxy", "http://user:password@proxy.example:8080"], check=True)
        env = {"PATH": os.environ.get("PATH", "/usr/bin"), "HOME": str(root),
               "DIFFMAGIC_AUTH_MODE": "multi"}
        sanitize_public_repository(repo, "https://github.com/octo/demo.git", mode="multi")
        config = (repo / ".git" / "config").read_text(encoding="utf-8").lower()
        assert "credential" not in config
        assert "insteadof" not in config
        assert "extraheader" not in config
        assert ".netrc" not in config
        assert "proxy" not in config
        assert "https://user:password@" not in config
        assert "https://github.com/octo/demo.git" in config


def main():
    test_multi_environment_removes_ambient_credentials_and_git_overrides()
    test_non_multi_environment_is_preserved()
    test_multi_cache_is_separate()
    test_configured_git_credential_helper_cannot_run()
    test_github_pat_and_proxy_environment_are_removed()
    test_multi_git_command_disables_hooks_and_sanitize_strips_executable_hooks()
    test_sentinel_post_checkout_hook_does_not_run_on_real_git_operation()
    test_local_repo_credentials_and_rewrites_are_removed()
    print("Git security tests passed")


if __name__ == "__main__":
    main()
