#!/usr/bin/env python3
"""Delegating wrapper: streamable HTTP MCP tests live in test-a1-http-security.py."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
  subprocess.check_call(
      [sys.executable, str(ROOT / "scripts" / "test-a1-http-security.py")],
      cwd=str(ROOT),
  )
  print("mcp multi tests passed (via HTTP transport suite)")


if __name__ == "__main__":
    main()