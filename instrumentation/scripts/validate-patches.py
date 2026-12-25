#!/usr/bin/env python3
"""Static validation of the instrumentation manifest and its patch files.

Checks, without a source tree and without network:

* manifest shape (pins, event list, patch entries);
* every ``status: ready`` entry has an existing patch whose sha256 matches;
* every patch touches only allowlisted paths of its tree;
* no binary hunks, no mode changes, no renames, no submodule bumps.

With ``--plan`` it prints a TSV plan for ``apply-patches.sh``:

    id <TAB> tree <TAB> status <TAB> patch-path <TAB> sha256-or-dash <TAB> revision
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

SHA_RE = re.compile(r"^[0-9a-f]{40}$")
PATCH_SHA_RE = re.compile(r"^[0-9a-f]{64}$")
ALLOWED_STATUS = {"planned", "ready", "disabled"}
FORBIDDEN_LINES = (
    ("GIT binary patch", "binary hunk"),
    ("Binary files ", "binary file diff"),
    ("old mode ", "file mode change"),
    ("new mode ", "file mode change"),
    ("deleted file mode ", "file mode change"),
    ("new file mode ", "file mode change"),
    ("rename from ", "rename"),
    ("rename to ", "rename"),
    ("Subproject commit ", "submodule bump"),
)
DIFF_GIT_RE = re.compile(r"^diff --git a/(\S+) b/(\S+)$")


class Invalid(Exception):
    pass


def load_manifest(path: Path) -> dict:
    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except OSError as exc:
        raise Invalid(f"cannot read manifest {path}: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise Invalid(f"manifest {path} is not JSON: {exc}") from exc
    if doc.get("schema_version") != 1:
        raise Invalid("manifest schema_version must be 1")
    env = doc.get("env") or {}
    if not env.get("flag"):
        raise Invalid("manifest env.flag is required")
    if env.get("default") not in (env.get("values") or []):
        raise Invalid("manifest env.default must be one of env.values")
    events = doc.get("events")
    if not isinstance(events, list) or not events:
        raise Invalid("manifest events must be a non-empty list")
    upstream = doc.get("upstream")
    if not isinstance(upstream, dict) or not upstream:
        raise Invalid("manifest upstream must be a non-empty object")
    for tree, entry in upstream.items():
        if not SHA_RE.match(str(entry.get("revision", ""))):
            raise Invalid(f"upstream.{tree}.revision must be a 40-hex commit")
        if not entry.get("repo"):
            raise Invalid(f"upstream.{tree}.repo is required")
        allowed = entry.get("allowed_paths")
        if not isinstance(allowed, list) or not allowed:
            raise Invalid(f"upstream.{tree}.allowed_paths must be a non-empty list")
    patches = doc.get("patches")
    if not isinstance(patches, list):
        raise Invalid("manifest patches must be a list")
    seen = set()
    for i, patch in enumerate(patches):
        pid = patch.get("id")
        if not pid:
            raise Invalid(f"patches[{i}] has no id")
        if pid in seen:
            raise Invalid(f"duplicate patch id {pid}")
        seen.add(pid)
        tree = patch.get("tree")
        if tree not in upstream:
            raise Invalid(f"{pid}: tree {tree!r} is not in upstream")
        status = patch.get("status")
        if status not in ALLOWED_STATUS:
            raise Invalid(f"{pid}: status must be one of {sorted(ALLOWED_STATUS)}")
        events_used = patch.get("events") or []
        unknown = [e for e in events_used if e not in events]
        if unknown:
            raise Invalid(f"{pid}: events not declared in manifest.events: {unknown}")
        targets = patch.get("targets") or []
        if not isinstance(targets, list) or not targets:
            raise Invalid(f"{pid}: targets must be a non-empty list")
        allowed = upstream[tree]["allowed_paths"]
        for target in targets:
            if not any(target == a or target.startswith(a) for a in allowed):
                raise Invalid(f"{pid}: target {target!r} is outside upstream.{tree}.allowed_paths")
        if not patch.get("patch"):
            raise Invalid(f"{pid}: patch path is required")
    return doc


def patch_paths(text: str) -> list[str]:
    paths = []
    for line in text.splitlines():
        match = DIFF_GIT_RE.match(line)
        if match:
            paths.append(match.group(1))
            if match.group(2) != match.group(1):
                raise Invalid(f"patch renames a/{match.group(1)} to b/{match.group(2)}")
    return paths


def resolve_patch(patches_root: Path, rel: str) -> Path:
    """Manifest paths are repo-relative ("patches/P-001-....patch"). Accept
    either --patches-root at the repo root or at the patches directory."""
    rel_path = Path(rel)
    candidates = [
        patches_root / rel_path,
        patches_root / rel_path.name,
        patches_root.parent / rel_path,
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return candidates[0]


def check_patch(doc: dict, patch: dict, patches_root: Path) -> str:
    pid = patch["id"]
    path = resolve_patch(patches_root, patch["patch"])
    if not path.is_file():
        raise Invalid(f"{pid}: patch file missing: {path}")
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    declared = patch.get("sha256")
    if patch.get("status") == "ready":
        if not declared or not PATCH_SHA_RE.match(str(declared)):
            raise Invalid(f"{pid}: ready patch needs a 64-hex sha256 in the manifest")
        if declared != digest:
            raise Invalid(f"{pid}: sha256 mismatch (manifest {declared}, file {digest})")
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise Invalid(f"{pid}: patch is not UTF-8: {exc}") from exc
    for marker, what in FORBIDDEN_LINES:
        if marker in text:
            raise Invalid(f"{pid}: {what} is not allowed in the overlay")
    paths = patch_paths(text)
    if not paths:
        raise Invalid(f"{pid}: no 'diff --git' headers found")
    declared_targets = patch.get("targets") or []
    allowed = doc["upstream"][patch["tree"]]["allowed_paths"]
    for path_str in paths:
        if not any(path_str == a or path_str.startswith(a) for a in allowed):
            raise Invalid(f"{pid}: patch touches {path_str!r}, outside allowlist")
        if not any(path_str.startswith(t) or t.startswith(path_str) for t in declared_targets):
            raise Invalid(f"{pid}: patch touches {path_str!r}, not in declared targets")
    return digest


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--patches-root", type=Path, required=True)
    parser.add_argument("--plan", action="store_true")
    parser.add_argument("--require-ready", action="store_true")
    args = parser.parse_args(argv)
    try:
        doc = load_manifest(args.manifest)
        plan = []
        for patch in doc["patches"]:
            digest = "-"
            if patch.get("status") != "planned":
                digest = check_patch(doc, patch, args.patches_root)
            elif patch.get("sha256"):
                check_patch(doc, patch, args.patches_root)
                digest = patch["sha256"]
            if args.require_ready and patch.get("status") != "ready":
                raise Invalid(f"{patch['id']}: status {patch.get('status')} but --require-ready given")
            revision = doc["upstream"][patch["tree"]]["revision"]
            plan.append((patch["id"], patch["tree"], patch.get("status", ""), patch["patch"], digest, revision))
    except Invalid as exc:
        print(f"validate-patches: ERROR: {exc}", file=sys.stderr)
        return 1
    if args.plan:
        for row in plan:
            print("\t".join(row))
    else:
        ready = sum(1 for row in plan if row[2] == "ready")
        print(f"validate-patches: ok ({len(plan)} patches, {ready} ready, {len(plan) - ready} planned/disabled)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
