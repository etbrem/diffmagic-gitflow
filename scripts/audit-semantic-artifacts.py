#!/usr/bin/env python3
"""Re-verify the semantic artifact invariants the agent interface relies on.

Read-only audit over archived run artifacts (``<data>/*/diffmagic-*``). Prints
one line per run plus a summary, and exits non-zero if an invariant that
``docker/semantic_report.py`` depends on is violated:

* component ids are identical and in the same order in diff_components.json and
  diff_nodes.json;
* every component's nodes are sorted by (-reachable_by, java_id) per side;
* every position string parses;
* component files resolve to at most one textual-diff path.

Usage:
    python scripts/audit-semantic-artifacts.py [--data /path/to/data]
"""
from __future__ import annotations

import argparse
import collections
import json
import re
import sys
from pathlib import Path

POSITION_RE = re.compile(r"^(\d+):(\d+)-(?:(\d+):)?(\d+)$")
SIDE_BY_NODE_KIND = {"Removal": "before", "Addition": "after"}


def load(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def audit(artifact: Path) -> tuple[dict, list[str]]:
    problems: list[str] = []
    components = (load(artifact / "outputs" / "diff_components.json") or {}).get("diff_components")
    nodes = (load(artifact / "outputs" / "diff_nodes.json") or {}).get("diff_components")
    diffs = load(artifact / "outputs" / "precomputed_diffs.json")
    manifest = load(artifact / "manifest.json") or {}
    if not isinstance(components, list) or not isinstance(nodes, list):
        return {"run": artifact.name, "components": 0, "files": 0}, problems

    component_ids = [c.get("component_id") for c in components]
    node_ids = [c.get("component_id") for c in nodes]
    if component_ids != node_ids:
        problems.append(f"{artifact.name}: component id order differs between the two artifacts")

    paths = [key.split("+", 1)[1] for key in (diffs or {}) if "+" in key]
    by_basename: dict[str, list[str]] = collections.defaultdict(list)
    for path in paths:
        by_basename[path.rsplit("/", 1)[-1]].append(path)

    for component, node_group in zip(components, nodes):
        for node in node_group.get("nodes") or []:
            if not POSITION_RE.match(str(node.get("position"))):
                problems.append(f"{artifact.name}: unparseable node position {node.get('position')!r}")
        for side in ("before", "after"):
            scores = [
                (n.get("reachable_by"), n.get("java_id"))
                for n in node_group.get("nodes") or []
                if SIDE_BY_NODE_KIND.get(n.get("kind")) == side and isinstance(n.get("reachable_by"), int)
            ]
            if scores != sorted(scores, key=lambda item: (-item[0], item[1])):
                problems.append(f"{artifact.name}: component {component.get('component_id')} {side} nodes unsorted")
        for change in component.get("changes") or []:
            for key in ("from", "to"):
                endpoint = change.get(key) or {}
                if not POSITION_RE.match(str(endpoint.get("position"))):
                    problems.append(f"{artifact.name}: unparseable endpoint position {endpoint.get('position')!r}")
                name = endpoint.get("file")
                matches = by_basename.get(name, [])
                if len(matches) > 1:
                    problems.append(f"{artifact.name}: ambiguous basename {name} ({len(matches)} paths)")

    changed = covered = unknown = 0
    semantic: dict[tuple[str, str], set[int]] = collections.defaultdict(set)
    for component, node_group in zip(components, nodes):
        records = []
        for change in component.get("changes") or []:
            side = {"Removal": "before", "Addition": "after"}.get(change.get("kind"))
            if side:
                records.extend((side, change.get(key) or {}) for key in ("from", "to"))
        for node in node_group.get("nodes") or []:
            side = SIDE_BY_NODE_KIND.get(node.get("kind"))
            if side:
                records.append((side, node))
        for side, record in records:
            match = POSITION_RE.match(str(record.get("position")))
            matches = by_basename.get(record.get("file"), [])
            if not match or len(matches) != 1:
                continue
            start, _s, end, _e = match.groups()
            semantic[(matches[0], side)].update(range(int(start), int(end or start) + 1))
    for key, entry in (diffs or {}).items():
        path = key.split("+", 1)[1]
        for hunk in entry.get("hunks") or []:
            for line in hunk.get("lines") or []:
                if line.get("type") not in ("Add", "Delete"):
                    continue
                side = "before" if line["type"] == "Delete" else "after"
                number = line.get("oldLineNumber") if side == "before" else line.get("newLineNumber")
                if not isinstance(number, int):
                    unknown += 1
                    continue
                changed += 1
                if number in semantic.get((path, side), ()):
                    covered += 1

    reference = (manifest.get("input_references") or {})
    return (
        {
            "run": artifact.name,
            "repo": reference.get("source_repository"),
            "components": len(components),
            "files": len(paths),
            "changed_lines": changed,
            "covered_lines": covered,
            "unknown_line_numbers": unknown,
        },
        problems,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=Path("/data"))
    args = parser.parse_args()
    artifacts = sorted(p for p in args.data.glob("*/diffmagic-*") if (p / "manifest.json").is_file())
    if not artifacts:
        print(f"no artifacts under {args.data}", file=sys.stderr)
        return 2

    problems: list[str] = []
    totals = collections.Counter()
    for artifact in artifacts:
        row, found = audit(artifact)
        problems.extend(found)
        totals.update({key: value for key, value in row.items() if isinstance(value, int)})
        share = f"{100 * row.get('covered_lines', 0) / row['changed_lines']:.0f}%" if row.get("changed_lines") else "-"
        print(
            f"{row['run']:<34} {row.get('repo') or '-':<28} components={row.get('components', 0):>3} "
            f"files={row.get('files', 0):>2} changed={row.get('changed_lines', 0):>5} "
            f"covered={row.get('covered_lines', 0):>5} ({share})"
        )
    print(
        f"TOTAL components={totals['components']} files={totals['files']} "
        f"changed={totals['changed_lines']} covered={totals['covered_lines']} "
        f"unknown_line_numbers={totals['unknown_line_numbers']}"
    )
    for problem in problems[:20]:
        print(f"PROBLEM {problem}", file=sys.stderr)
    if len(problems) > 20:
        print(f"PROBLEM ... {len(problems) - 20} more", file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
