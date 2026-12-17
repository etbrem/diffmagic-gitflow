#!/usr/bin/env python3
"""Materialize changed files for public repos, choosing the API or git backend.

--backend auto (default, or env DIFFMAGIC_MATERIALIZER): try the GitHub API
backend (scripts/materialize-public-api.py); if it fails for any reason (rate
limit, truncated compare, non-linear pair, network), remove any partial lhs/rhs
and fall back to the local git backend (scripts/materialize-public-git.py).
--backend api: API only, fail closed.
--backend git: local clone only (previous behaviour).

Both backends take the same arguments and emit the same provenance JSON shape
with a "backend" field; in auto mode the provenance also records which backends
were attempted and why the API attempt failed.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
API_SCRIPT = "materialize-public-api.py"
GIT_SCRIPT = "materialize-public-git.py"
BACKENDS = ("auto", "git", "api")


class MaterializeError(RuntimeError):
    pass


def run_backend(script: str, forwarded: list[str]) -> tuple[bool, str, str]:
    result = subprocess.run(
        [sys.executable, str(HERE / script), *forwarded],
        check=False,
        text=True,
        capture_output=True,
    )
    return result.returncode == 0, result.stdout, result.stderr.strip()


def clean_sides(output_root: Path) -> None:
    for name in ("lhs", "rhs"):
        shutil.rmtree(output_root / name, ignore_errors=True)


def first_line(text: str, limit: int = 500) -> str:
    line = next((part.strip() for part in text.splitlines() if part.strip()), "")
    return line[:limit]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-repository", required=True)
    parser.add_argument("--before", required=True)
    parser.add_argument("--after", required=True)
    parser.add_argument("--output-root", required=True, type=Path)
    parser.add_argument("--cache-root", default=Path("/cache/repos"), type=Path)
    parser.add_argument(
        "--backend",
        choices=BACKENDS,
        default=os.environ.get("DIFFMAGIC_MATERIALIZER", "auto") or "auto",
        help="auto (API, git fallback), api, or git; default env DIFFMAGIC_MATERIALIZER or auto",
    )
    args = parser.parse_args()
    forwarded = [
        "--source-repository", args.source_repository,
        "--before", args.before,
        "--after", args.after,
        "--output-root", str(args.output_root),
        "--cache-root", str(args.cache_root),
    ]
    output_root = args.output_root.resolve()

    if args.backend == "api":
        ok, out, err = run_backend(API_SCRIPT, forwarded)
        if not ok:
            clean_sides(output_root)
            print(f"materialize-public.py: error: {err or 'api backend failed'}", file=sys.stderr)
            return 1
        provenance = json.loads(out)
        provenance["attempted"] = ["api"]
        print(json.dumps(provenance, indent=2, sort_keys=True))
        return 0

    if args.backend == "git":
        ok, out, err = run_backend(GIT_SCRIPT, forwarded)
        if not ok:
            print(f"materialize-public.py: error: {err or 'git backend failed'}", file=sys.stderr)
            return 1
        provenance = json.loads(out)
        provenance["attempted"] = ["git"]
        print(json.dumps(provenance, indent=2, sort_keys=True))
        return 0

    # auto: API first, git fallback
    ok, out, api_err = run_backend(API_SCRIPT, forwarded)
    if ok:
        provenance = json.loads(out)
        provenance["attempted"] = ["api"]
        print(json.dumps(provenance, indent=2, sort_keys=True))
        return 0
    clean_sides(output_root)
    ok, out, git_err = run_backend(GIT_SCRIPT, forwarded)
    if not ok:
        print(
            "materialize-public.py: error: api backend failed: "
            f"{first_line(api_err) or 'unknown error'}; git backend failed: "
            f"{first_line(git_err) or 'unknown error'}",
            file=sys.stderr,
        )
        return 1
    provenance = json.loads(out)
    provenance["attempted"] = ["api", "git"]
    provenance["fallback"] = "git"
    provenance["api_error"] = first_line(api_err) or "api backend failed"
    print(json.dumps(provenance, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (MaterializeError, json.JSONDecodeError, OSError) as exc:
        print(f"materialize-public.py: error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
