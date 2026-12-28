#!/usr/bin/env python3
"""Deterministic agent-facing projection over Diffmagic semantic artifacts.

This module is an interpretation/navigation layer, not a second semantic diff
engine. It reads only artifacts the pipeline already wrote:

  diff_components.json   change batches ("components") with their retained
                         causality edges and endpoints
  diff_nodes.json        per-component scored nodes (causality score
                         ``reachable_by``, computed per side)
  precomputed_diffs.json textual diff inventory (hunks/lines) used for coverage

Facts that are not persisted are not invented here. In particular there is no
cross-component graph, no persisted old/new symbol pairing, no likely-source
field and no per-component summary. See the workspace EVIDENCE.md for the audit
that established this.
"""
from __future__ import annotations

import fnmatch
import json
import re
from pathlib import Path
from typing import Any, Callable, Iterable

SCHEMA_VERSION = "0.2.0"
POSITION_RE = re.compile(r"^(\d+):(\d+)-(?:(\d+):)?(\d+)$")

KINDS = ("add", "delete", "rename")
SIDE_BY_CHANGE_KIND = {"Removal": "before", "Addition": "after"}
SIDE_BY_NODE_KIND = {"Removal": "before", "Addition": "after"}

MAX_LABEL_CHARS = 300
MAX_CONTENT_CHARS = 200
MAX_MEMBERS = 250
MAX_NODES_PER_SIDE = 250
MAX_HIGHLIGHTS = 50

# Artifact read caps: these three files are small in practice (largest observed
# precomputed_diffs.json was 553 KB); the cap only guards against absurd input.
MAX_ARTIFACT_BYTES = 64 * 1024 * 1024


class ProjectionError(Exception):
    """Bad projection input (unknown ref, malformed filter)."""


def parse_position(value: Any) -> dict | None:
    """Parse a producer position string.

    Producer format (SyntaxVisitor.getPositionString / getSpanPositionString):
    ``line:startCol-endCol`` or ``startLine:startCol-endLine:endCol``, with
    1-based lines, 0-based columns and an exclusive end column. Anything else is
    unparseable; callers must report that rather than guess.
    """
    if not isinstance(value, str) or not value or len(value) > 80:
        return None
    match = POSITION_RE.match(value)
    if match is None:
        return None
    start_line, start_col, end_line, end_col = match.groups()
    start_line = int(start_line)
    start_col = int(start_col)
    end_line = int(end_line) if end_line is not None else start_line
    end_col = int(end_col)
    if start_line < 1 or end_line < start_line or end_col < 0:
        return None
    if end_line == start_line and end_col <= start_col:
        return None
    return {
        "start_line": start_line,
        "start_column": start_col,
        "end_line": end_line,
        "end_column": end_col,
    }


def _clip(value: Any, limit: int) -> str:
    text = value if isinstance(value, str) else ""
    return text[:limit]


def _parse_json_doc(data: bytes | None) -> tuple[Any | None, str | None]:
    """Return (parsed, error) for raw artifact JSON bytes."""
    if data is None:
        return None, "missing"
    if len(data) > MAX_ARTIFACT_BYTES:
        return None, f"too large ({len(data)} bytes)"
    try:
        return json.loads(data.decode("utf-8")), None
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        return None, f"unreadable ({exc.__class__.__name__})"


def _read_json(path: Path) -> tuple[Any | None, str | None]:
    """Return (parsed, error). Never raises for missing/invalid files."""
    try:
        size = path.stat().st_size
    except OSError:
        return None, "missing"
    if size > MAX_ARTIFACT_BYTES:
        return None, f"too large ({size} bytes)"
    try:
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle), None
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        return None, f"unreadable ({exc.__class__.__name__})"


def relation_family(edge_label: Any) -> str | None:
    """Producer-defined relation token of an edge, e.g. ``NameRes``.

    The producer builds edge ids as ``<family>:<kind>:<text>@<offset>`` (see
    diffmagic2 EdgeAdder.java). We return the verbatim leading token and never
    a curated enum: the vocabulary is producer text, not a documented schema.
    """
    if not isinstance(edge_label, str) or not edge_label:
        return None
    token = edge_label.split(":", 1)[0].strip()
    return token or None


_DUPLICATE_IN_RE = re.compile(r"(\S+) in \1 in ")


def clean_label(value: Any) -> str:
    """Collapse the producer's repeated enclosing-member name in labels.

    When the renamed symbol *is* its enclosing member the producer writes
    ``Variable renamed from a to b in b in Foo``; the repeated ``in b`` adds no
    information, so only adjacent ``in NAME in NAME`` runs are collapsed. Every
    other character is kept verbatim.
    """
    text = _clip(value, MAX_LABEL_CHARS)
    while True:
        collapsed = _DUPLICATE_IN_RE.sub(r"\1 in ", text)
        if collapsed == text:
            return text
        text = collapsed


def is_import_batch(label: str, kind: str) -> bool:
    """True for batches that only carry import declarations.

    The producer names them ``Import <fqn> added|removed in <file>``. This is a
    label heuristic over producer text, not a semantic classification.
    """
    return kind in ("add", "delete") and isinstance(label, str) and label.startswith("Import ")

def _diff_entries(precomputed: Any) -> list[dict]:
    if not isinstance(precomputed, dict):
        return []
    entries: list[dict] = []
    for key, value in precomputed.items():
        if not isinstance(key, str) or "+" not in key:
            continue
        status, path = key.split("+", 1)
        if not path or not isinstance(value, dict):
            continue
        entries.append({"id": key, "status": status, "path": path, "diff": value})
    entries.sort(key=lambda item: (item["status"], item["path"]))
    return entries


class Projection:
    """Deterministic projection for one run's artifact directory."""

    def __init__(
        self,
        artifact_dir: Path | None,
        manifest: dict | None = None,
        run_id: str = "",
        file_reader: Callable[[str], bytes | None] | None = None,
    ) -> None:
        self.artifact_dir = Path(artifact_dir) if artifact_dir is not None else None
        self.outputs_dir = (self.artifact_dir / "outputs") if self.artifact_dir is not None else None
        self.run_id = run_id
        self.manifest = manifest if isinstance(manifest, dict) else {}
        self.warnings: list[dict] = []

        if file_reader is None and self.outputs_dir is None:
            raise ProjectionError("artifact directory or reader required")

        def read_output(name: str) -> tuple[Any | None, str | None]:
            if file_reader is not None:
                return _parse_json_doc(file_reader(f"outputs/{name}"))
            return _read_json(self.outputs_dir / name)

        components_raw, comp_err = read_output("diff_components.json")
        nodes_raw, nodes_err = read_output("diff_nodes.json")
        diffs_raw, diffs_err = read_output("precomputed_diffs.json")

        self.components_raw = components_raw
        self.nodes_raw = nodes_raw
        self.diffs_raw = diffs_raw
        self.availability = {
            "diff_components": _availability(comp_err, components_raw, "diff_components"),
            "diff_nodes": _availability(nodes_err, nodes_raw, "diff_components"),
            "precomputed_diffs": _availability(diffs_err, diffs_raw, None),
        }
        if comp_err:
            self._warn("semantic_components_unavailable", f"diff_components.json {comp_err}")
        if nodes_err:
            self._warn("causality_unavailable", f"diff_nodes.json {nodes_err}")
        if diffs_err:
            self._warn("textual_diff_unavailable", f"precomputed_diffs.json {diffs_err}")

        self.components = self._load_components()
        self.nodes_by_component = self._load_nodes()
        self.diff_entries = _diff_entries(diffs_raw)
        self._paths_by_basename: dict[str, list[str]] = {}
        for entry in self.diff_entries:
            basename = entry["path"].rsplit("/", 1)[-1]
            self._paths_by_basename.setdefault(basename, []).append(entry["path"])
        self._unmapped_files: set[str] = set()

    # -- loading ---------------------------------------------------------

    def _warn(self, code: str, detail: str) -> None:
        item = {"code": code, "detail": detail}
        if item not in self.warnings:
            self.warnings.append(item)

    def _load_components(self) -> list[dict]:
        raw = self.components_raw
        if not isinstance(raw, dict) or not isinstance(raw.get("diff_components"), list):
            return []
        items = [item for item in raw["diff_components"] if isinstance(item, dict)]
        if len(items) != len(raw["diff_components"]):
            self._warn("malformed_components", "some diff_components entries are not objects")
        seen: set[int] = set()
        loaded: list[dict] = []
        for index, item in enumerate(items):
            component_id = item.get("component_id")
            if not isinstance(component_id, int) or isinstance(component_id, bool):
                self._warn("malformed_components", f"component at index {index} has no integer id")
                continue
            if component_id in seen:
                self._warn("duplicate_component_id", f"component_id {component_id} repeats")
            seen.add(component_id)
            kind = item.get("component_kind")
            loaded.append(
                {
                    "ref": f"cmp-{index + 1:06d}",
                    "component_id": component_id,
                    "kind": kind if kind in KINDS else "unknown",
                    "raw_kind": kind,
                    "label": clean_label(item.get("component_name")),
                    "changes": [c for c in (item.get("changes") or []) if isinstance(c, dict)],
                }
            )
        return loaded

    def _load_nodes(self) -> dict[int, list[dict]]:
        raw = self.nodes_raw
        if not isinstance(raw, dict) or not isinstance(raw.get("diff_components"), list):
            return {}
        by_component: dict[int, list[dict]] = {}
        for group in raw["diff_components"]:
            if not isinstance(group, dict):
                continue
            component_id = group.get("component_id")
            nodes = group.get("nodes")
            if not isinstance(component_id, int) or isinstance(component_id, bool):
                continue
            if not isinstance(nodes, list):
                continue
            by_component[component_id] = [n for n in nodes if isinstance(n, dict)]
        if by_component and self.components:
            component_ids = {c["component_id"] for c in self.components}
            node_ids = set(by_component)
            if component_ids != node_ids:
                self._warn(
                    "component_id_mismatch",
                    "diff_components.json and diff_nodes.json disagree on component ids; "
                    "causality is not joined",
                )
                return {}
        return by_component

    # -- shared helpers --------------------------------------------------

    def _resolve_path(self, raw_file: Any) -> str | None:
        """Map a component's file field to a repo-relative path.

        The producer writes basenames; the textual diff carries full relative
        paths. Only a unique match is accepted; duplicates and misses are
        reported as unmapped rather than guessed.
        """
        if not isinstance(raw_file, str) or not raw_file:
            return None
        if raw_file in {entry["path"] for entry in self.diff_entries}:
            return raw_file
        matches = self._paths_by_basename.get(raw_file, [])
        if len(matches) == 1:
            return matches[0]
        if len(matches) > 1:
            self._unmapped_files.add(raw_file)
            self._warn("ambiguous_file", f"{raw_file} matches {len(matches)} paths")
        else:
            self._unmapped_files.add(raw_file)
            self._warn("file_not_in_textual_diff", raw_file)
        return None

    def _location(
        self,
        side: str,
        endpoint: dict,
        path_index: Callable[[str | None], int | None] | None = None,
    ) -> dict:
        """One endpoint. ``path`` is reported once per payload as a table entry;
        locations carry ``path_index`` into ``ComponentDetail.files`` (or null
        when the producer basename is ambiguous or absent from the diff)."""
        parsed = parse_position(endpoint.get("position"))
        path = self._resolve_path(endpoint.get("file"))
        return {
            "side": side,
            "path_index": path_index(path) if path_index is not None else None,
            "file": _clip(endpoint.get("file"), MAX_LABEL_CHARS),
            "raw_position": _clip(endpoint.get("position"), 80) or None,
            "node_type": _clip(endpoint.get("type"), 120) or None,
            "content": _clip(endpoint.get("content"), MAX_CONTENT_CHARS) or None,
            "range": parsed,
            "position_parsed": parsed is not None,
        }

    # -- components ------------------------------------------------------

    def _component_by_ref(self, ref: str) -> dict:
        for component in self.components:
            if component["ref"] == ref:
                return component
        raise ProjectionError(f"unknown component ref {ref!r}; use list_components for refs")

    def _sides(self, component: dict) -> list[str]:
        sides = {SIDE_BY_CHANGE_KIND.get(change.get("kind")) for change in component["changes"]}
        sides.discard(None)
        return [side for side in ("before", "after") if side in sides]

    def summary(self, component: dict) -> dict:
        changes = component["changes"]
        files: list[str] = []
        unresolved: list[str] = []
        for change in changes:
            for key in ("from", "to"):
                endpoint = change.get(key)
                if not isinstance(endpoint, dict):
                    continue
                path = self._resolve_path(endpoint.get("file"))
                if path and path not in files:
                    files.append(path)
                elif not path:
                    name = _clip(endpoint.get("file"), MAX_LABEL_CHARS)
                    if name and name not in unresolved:
                        unresolved.append(name)
        nodes = self.nodes_by_component.get(component["component_id"], [])
        return {
            "ref": component["ref"],
            "kind": component["kind"],
            "label": component["label"] or None,
            "import_only": is_import_batch(component["label"], component["kind"]),
            "sides": self._sides(component),
            "files": files,
            "unresolved_files": sorted(unresolved),
            "change_count": len(changes),
            "node_count": len(nodes),
        }

    def _causality(
        self,
        component: dict,
        path_index: Callable[[str | None], int | None] | None = None,
    ) -> dict:
        nodes = self.nodes_by_component.get(component["component_id"])
        if nodes is None:
            return {
                "available": False,
                "reason": "diff_nodes.json missing or not joinable; no score is claimed",
                "score_kind": None,
                "sides": [],
                "likely_source": None,
            }
        sides: list[dict] = []
        for side in ("before", "after"):
            side_nodes = [n for n in nodes if SIDE_BY_NODE_KIND.get(n.get("kind")) == side]
            if not side_nodes:
                continue
            scored = [n for n in side_nodes if isinstance(n.get("reachable_by"), int)]
            if not scored:
                sides.append(
                    {"side": side, "node_count": len(side_nodes), "scored_node_count": 0,
                     "max_score": None, "tied": None, "top": []}
                )
                continue
            best = max(n["reachable_by"] for n in scored)
            top = [n for n in scored if n["reachable_by"] == best]
            sides.append(
                {
                    "side": side,
                    "node_count": len(side_nodes),
                    "scored_node_count": len(scored),
                    "max_score": best,
                    "tied": len(top) > 1,
                    "top_count": len(top),
                    "top": [self._node_view(side, n, path_index) for n in top[:MAX_NODES_PER_SIDE]],
                }
            )
        # Claim a single likely source only when exactly one side is scored and
        # its maximum is unique: per-side scores are separate graphs and the
        # producer itself breaks ties by iteration order, not by score alone.
        scored_sides = [side for side in sides if side["max_score"] is not None]
        likely: dict | None = None
        if len(scored_sides) == 1 and not scored_sides[0]["tied"]:
            single = scored_sides[0]
            likely = {**single["top"][0], "side": single["side"], "score": single["max_score"]}
        return {
            "available": True,
            "score_kind": "reachable_by",
            "score_meaning": (
                "number of nodes that can reach this node in the component's collapsed "
                "causality graph for that side; computed separately per side"
            ),
            "comparable_across_sides": False,
            "sides": sides,
            "likely_source": likely,
            "likely_source_note": (
                "the producer persists no likely-source marker; this is the unique "
                "highest-scoring node of the only scored side"
                if likely
                else "not claimed: ties or two incomparable sides"
            ),
        }

    def _node_view(
        self,
        side: str,
        node: dict,
        path_index: Callable[[str | None], int | None] | None = None,
    ) -> dict:
        endpoint = {
            "position": node.get("position"),
            "file": node.get("file"),
            "content": node.get("content"),
            "type": node.get("type"),
        }
        location = self._location(side, endpoint, path_index)
        return {
            "score": node.get("reachable_by"),
            "location": location,
        }

    def component_detail(self, ref: str, member_offset: int = 0, member_limit: int = MAX_MEMBERS) -> dict:
        component = self._component_by_ref(ref)
        try:
            member_offset = max(0, int(member_offset))
            member_limit = max(1, min(int(member_limit), MAX_MEMBERS))
        except (TypeError, ValueError) as exc:
            raise ProjectionError("member_offset and member_limit must be integers") from exc
        detail = self.summary(component)
        files: list[str] = list(detail["files"])
        positions: dict[str, int] = {path: index for index, path in enumerate(files)}

        def path_index(path: str | None) -> int | None:
            """Report each resolved path once; locations point here by index."""
            if path is None:
                return None
            if path not in positions:
                positions[path] = len(files)
                files.append(path)
            return positions[path]

        members: list[dict] = []
        changes = component["changes"]
        page = changes[member_offset:member_offset + member_limit]
        for index, change in enumerate(page, start=member_offset):
            side = SIDE_BY_CHANGE_KIND.get(change.get("kind"))
            member: dict[str, Any] = {
                "index": index,
                "kind": change.get("kind") if change.get("kind") in SIDE_BY_CHANGE_KIND else None,
                "side": side,
                "relation_family": relation_family(change.get("edge_label")),
                "from": self._location(side, change.get("from") or {}, path_index)
                if isinstance(change.get("from"), dict) else None,
                "to": self._location(side, change.get("to") or {}, path_index)
                if isinstance(change.get("to"), dict) else None,
                "evidence": {"edge_label": _clip(change.get("edge_label"), 400) or None},
            }
            members.append(member)
        nodes = self.nodes_by_component.get(component["component_id"], [])
        coverage = self.component_coverage(component)
        for span in coverage["spans"]:
            span["path_index"] = path_index(span.pop("path", None))
        detail.update(
            {
                "schema_version": SCHEMA_VERSION,
                "files": files,
                "members": members,
                "members_truncated": member_offset + len(members) < len(changes),
                "member_count": len(changes),
                "member_offset": member_offset,
                "member_limit": member_limit,
                "next_member_offset": member_offset + len(members) if member_offset + len(members) < len(changes) else None,
                "nodes": {
                    "available": component["component_id"] in self.nodes_by_component,
                    "count": len(nodes),
                    "items": [self._node_view(SIDE_BY_NODE_KIND.get(n.get("kind"), "before"),
                                              n, path_index)
                              for n in nodes[:MAX_NODES_PER_SIDE]],
                    "truncated": len(nodes) > MAX_NODES_PER_SIDE,
                },
                "causality": self._causality(component, path_index),
                "coverage": coverage,
                "evidence": {
                    "artifact": "outputs",
                    "component_id": component["component_id"],
                    "artifacts": ["diff_components.json", "diff_nodes.json"],
                    # locations carry path_index into the top-level `files` table
                },
            }
        )
        return detail

    # -- coverage --------------------------------------------------------

    def semantic_lines(self) -> dict[tuple[str, str], set[int]]:
        """Line numbers covered by semantic AST spans, per (path, side)."""
        lines: dict[tuple[str, str], set[int]] = {}
        for component in self.components:
            for change in component["changes"]:
                side = SIDE_BY_CHANGE_KIND.get(change.get("kind"))
                if side is None:
                    continue
                for key in ("from", "to"):
                    endpoint = change.get(key)
                    if isinstance(endpoint, dict):
                        self._add_lines(lines, side, endpoint)
            for node in self.nodes_by_component.get(component["component_id"], []):
                side = SIDE_BY_NODE_KIND.get(node.get("kind"))
                if side is not None:
                    self._add_lines(lines, side, node)
        return lines

    def _add_lines(self, lines: dict[tuple[str, str], set[int]], side: str, record: dict) -> None:
        parsed = parse_position(record.get("position"))
        path = self._resolve_path(record.get("file"))
        if parsed is None or path is None:
            return
        bucket = lines.setdefault((path, side), set())
        end = min(parsed["end_line"], parsed["start_line"] + 5000)
        bucket.update(range(parsed["start_line"], end + 1))

    def coverage(self) -> dict:
        semantic = self.semantic_lines()
        paths_with_components: set[str] = set()
        for component in self.components:
            paths_with_components.update(self.summary(component)["files"])
        has_inventory = self.availability["precomputed_diffs"]["present"]
        changed = 0
        covered = 0
        unknown = 0
        per_file: list[dict] = []
        if has_inventory:
            for entry in self.diff_entries:
                entry_changed = 0
                entry_covered = 0
                hunks = entry["diff"].get("hunks")
                for hunk in hunks if isinstance(hunks, list) else []:
                    hunk_lines = hunk.get("lines") if isinstance(hunk, dict) else None
                    for line in hunk_lines if isinstance(hunk_lines, list) else []:
                        if not isinstance(line, dict):
                            continue
                        kind = line.get("type")
                        if kind not in ("Add", "Delete"):
                            continue
                        side = "before" if kind == "Delete" else "after"
                        number = line.get("oldLineNumber") if side == "before" else line.get("newLineNumber")
                        if not isinstance(number, int) or isinstance(number, bool):
                            unknown += 1
                            continue
                        entry_changed += 1
                        if number in semantic.get((entry["path"], side), ()):
                            entry_covered += 1
                changed += entry_changed
                covered += entry_covered
                per_file.append(
                    {
                        "path": entry["path"],
                        "status": entry["status"],
                        "changed_lines": entry_changed,
                        "covered_lines": entry_covered,
                        "unassigned_lines": entry_changed - entry_covered,
                        "has_semantic_component": entry["path"] in paths_with_components,
                    }
                )
        else:
            self._warn("coverage_unavailable", "precomputed_diffs.json missing; no line inventory")
        return {
            "status": "derived" if has_inventory and self.components else "partial",
            "changed_lines": changed if has_inventory else None,
            "covered_lines": covered if has_inventory else None,
            "unassigned_lines": (changed - covered) if has_inventory else None,
            "unknown_line_numbers": unknown,
            "method": (
                "a changed textual line is 'covered' when its line number falls inside the "
                "start..end span of a semantic node or change endpoint on the same side and "
                "path; broader AST spans can cover lines that were not edited, so this is a "
                "line-overlap estimate, not an assignment of edits"
            ),
            "semantic_component_count": len(self.components),
            "files": per_file,
            "files_without_components": [f["path"] for f in per_file if not f["has_semantic_component"]],
        }

    def list_files(self, path: str = "", offset: int = 0, limit: int = 100) -> dict:
        """Paginated changed-file inventory derived from the textual diff coverage table."""
        if not isinstance(path, str):
            raise ProjectionError("path filter must be a string")
        try:
            offset = max(0, int(offset))
            limit = max(1, min(int(limit), 500))
        except (TypeError, ValueError) as exc:
            raise ProjectionError("offset and limit must be integers") from exc
        coverage = self.coverage()
        files = coverage["files"]
        has_glob = any(char in path for char in "*?[")
        if path:
            if has_glob:
                files = [item for item in files if fnmatch.fnmatchcase(item["path"], path)]
            else:
                files = [item for item in files if item["path"].startswith(path)]
        page = files[offset:offset + limit]
        next_offset = offset + len(page)
        return {
            "run_id": self.run_id,
            "status": coverage["status"],
            "total": len(files),
            "offset": offset,
            "limit": limit,
            "returned": len(page),
            "next_offset": next_offset if next_offset < len(files) else None,
            "files": page,
            "warnings": self.warnings,
        }

    def get_coverage(
        self,
        path: str = "",
        offset: int = 0,
        limit: int = 100,
        only_unassigned: bool = True,
    ) -> dict:
        """Return coverage aggregates and a bounded page of changed-line excerpts.

        Unknown line numbers are counted separately and are not silently labelled
        unassigned. With only_unassigned=False, they appear with line_number=null.
        """
        if not isinstance(path, str):
            raise ProjectionError("path filter must be a string")
        try:
            offset = max(0, int(offset))
            limit = max(1, min(int(limit), 500))
        except (TypeError, ValueError) as exc:
            raise ProjectionError("offset and limit must be integers") from exc
        aggregate = self.coverage()
        semantic = self.semantic_lines()
        has_glob = any(char in path for char in "*?[")
        page: list[dict] = []
        total = 0
        unknown = 0
        for entry in self.diff_entries:
            file_path = entry["path"]
            if path and not (fnmatch.fnmatchcase(file_path, path) if has_glob else file_path.startswith(path)):
                continue
            hunks = entry["diff"].get("hunks")
            for hunk in hunks if isinstance(hunks, list) else []:
                hunk_lines = hunk.get("lines") if isinstance(hunk, dict) else None
                for line in hunk_lines if isinstance(hunk_lines, list) else []:
                    if not isinstance(line, dict) or line.get("type") not in ("Add", "Delete"):
                        continue
                    side = "before" if line["type"] == "Delete" else "after"
                    number = line.get("oldLineNumber") if side == "before" else line.get("newLineNumber")
                    valid_number = isinstance(number, int) and not isinstance(number, bool)
                    if not valid_number:
                        unknown += 1
                        if only_unassigned:
                            continue
                        covered = None
                    else:
                        covered = number in semantic.get((file_path, side), ())
                        if only_unassigned and covered:
                            continue
                    if offset <= total < offset + limit:
                        page.append({
                            "path": file_path,
                            "status": entry["status"],
                            "side": side,
                            "type": line["type"],
                            "line_number": number if valid_number else None,
                            "coverage": "covered" if covered is True else "unassigned" if covered is False else "unknown",
                            "text": _clip(line.get("text"), 500),
                        })
                    total += 1
        return {
            "run_id": self.run_id,
            "status": aggregate["status"],
            "coverage": {
                "changed_lines": aggregate["changed_lines"],
                "covered_lines": aggregate["covered_lines"],
                "unassigned_lines": aggregate["unassigned_lines"],
                "unknown_line_numbers": aggregate["unknown_line_numbers"],
            },
            "path_filter": path or None,
            "only_unassigned": only_unassigned,
            "total": total,
            "offset": offset,
            "limit": limit,
            "returned": len(page),
            "next_offset": offset + len(page) if offset + len(page) < total else None,
            "unknown_line_excerpts": unknown if not only_unassigned else 0,
            "lines": page,
            "warnings": self.warnings,
        }

    def component_coverage(self, component: dict) -> dict:
        # Local coverage for one component only: its semantic spans by side.
        lines: dict[tuple[str, str], set[int]] = {}
        for change in component["changes"]:
            side = SIDE_BY_CHANGE_KIND.get(change.get("kind"))
            if side is None:
                continue
            for key in ("from", "to"):
                endpoint = change.get(key)
                if isinstance(endpoint, dict):
                    self._add_lines(lines, side, endpoint)
        for node in self.nodes_by_component.get(component["component_id"], []):
            side = SIDE_BY_NODE_KIND.get(node.get("kind"))
            if side is not None:
                self._add_lines(lines, side, node)
        spans = [
            {
                "path": path,
                "side": side,
                "lines": len(numbers),
                "start_line": min(numbers),
                "end_line": max(numbers),
            }
            for (path, side), numbers in sorted(lines.items())
            if numbers
        ]
        return {"semantic_line_count": sum(span["lines"] for span in spans), "spans": spans}

    # -- briefing --------------------------------------------------------

    def run_identity(self) -> dict:
        refs = self.manifest.get("input_references") if isinstance(self.manifest, dict) else None
        refs = refs if isinstance(refs, dict) else {}
        stats = refs.get("statistics") if isinstance(refs.get("statistics"), dict) else {}
        return {
            "run_id": self.run_id,
            "source_kind": refs.get("source_kind") or "repository",
            "source_id": refs.get("source_id"),
            "repository": refs.get("source_repository"),
            "before": refs.get("before_sha"),
            "after": refs.get("after_sha"),
            "mode": refs.get("mode"),
            "changed_paths": stats.get("changed_paths"),
            "manifest_schema_version": self.manifest.get("schema_version") if isinstance(self.manifest, dict) else None,
        }

    def briefing(self, limit: int = 8, include_imports: bool = False) -> dict:
        limit = max(1, min(int(limit), MAX_HIGHLIGHTS))
        by_kind: dict[str, int] = {}
        for component in self.components:
            by_kind[component["kind"]] = by_kind.get(component["kind"], 0) + 1
        summaries = [self.summary(component) for component in self.components]
        import_batches = sum(1 for item in summaries if item["import_only"])
        eligible = [item for item in summaries if include_imports or not item["import_only"]]
        eligible.sort(key=lambda item: (-item["change_count"], -item["node_count"], item["ref"]))
        highlights = eligible[:limit]
        coverage = self.coverage()
        return {
            "schema_version": SCHEMA_VERSION,
            "run": self.run_identity(),
            "counts": {
                "components": len(self.components),
                "components_by_kind": by_kind,
                "import_batches": import_batches,
                "changed_files": len(self.diff_entries) if self.diff_entries else None,
                "files_by_status": _status_counts(self.diff_entries),
                "semantic_nodes": sum(len(nodes) for nodes in self.nodes_by_component.values()),
                "highlight_candidates": len(eligible),
            },
            "highlights": highlights,
            "highlights_limit": limit,
            "highlights_truncated": len(eligible) > limit,
            "imports_included": include_imports,
            "ranking": (
                "highlights are ordered by change_count, then node_count, then ref; "
                "import-only batches are excluded unless include_imports is set. "
                "This is a size ordering, not an importance score"
            ),
            "coverage": {key: coverage[key] for key in
                         ("status", "changed_lines", "covered_lines", "unassigned_lines",
                          "unknown_line_numbers", "method", "files_without_components")},
            "availability": self.availability,
            "warnings": self.warnings,
            "terminology": {
                "component": "one final merged change batch from diff_components.json",
                "kind": "producer component_kind (add, delete or rename); there is no modify category",
                "sides": "before = Removal records, after = Addition records",
                "score": "reachable_by, per-side reachability; not comparable across sides or components",
                "import_only": "label heuristic: batch name starts with 'Import' (producer text)",
            },
        }

    def list_components(
        self,
        kind: str | None = None,
        offset: int = 0,
        limit: int = 20,
        include_imports: bool = True,
        path: str = "",
        query: str = "",
    ) -> dict:
        if kind is not None and kind not in KINDS:
            raise ProjectionError(f"kind must be one of {', '.join(KINDS)} (or omitted)")
        if not isinstance(path, str) or not isinstance(query, str):
            raise ProjectionError("path and query filters must be strings")
        try:
            offset = max(0, int(offset))
            limit = max(1, min(int(limit), 200))
        except (TypeError, ValueError) as exc:
            raise ProjectionError("offset and limit must be integers") from exc
        selected = []
        needle = query.casefold()
        has_glob = any(char in path for char in "*?[")
        for component in self.components:
            if kind is not None and component["kind"] != kind:
                continue
            summary = self.summary(component)
            if not include_imports and summary["import_only"]:
                continue
            if path and not any(
                fnmatch.fnmatchcase(file_path, path) if has_glob else file_path.startswith(path)
                for file_path in summary["files"]
            ):
                continue
            if needle:
                searchable = [component["label"]]
                for change in component["changes"]:
                    for endpoint_key in ("from", "to"):
                        endpoint = change.get(endpoint_key)
                        if isinstance(endpoint, dict):
                            searchable.append(str(endpoint.get("content") or ""))
                if not any(needle in value.casefold() for value in searchable):
                    continue
            selected.append(summary)
        page = selected[offset: offset + limit]
        return {
            "schema_version": SCHEMA_VERSION,
            "run": self.run_identity(),
            "total": len(selected),
            "offset": offset,
            "limit": limit,
            "returned": len(page),
            "imports_included": include_imports,
            "items": page,
            "warnings": self.warnings,
        }


def _status_counts(entries: Iterable[dict]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for entry in entries:
        counts[entry["status"]] = counts.get(entry["status"], 0) + 1
    return counts


def _availability(error: str | None, parsed: Any, list_key: str | None) -> dict:
    if error is not None:
        return {"present": False, "reason": error}
    if list_key is not None:
        if not isinstance(parsed, dict) or not isinstance(parsed.get(list_key), list):
            return {"present": False, "reason": f"unexpected shape (no {list_key} list)"}
    elif not isinstance(parsed, dict):
        return {"present": False, "reason": "unexpected shape (not an object)"}
    return {"present": True, "reason": None}


def render_briefing_text(briefing: dict, max_highlights: int = 20) -> str:
    """Render a briefing payload as compact plain text for an LLM context.

    Same facts as the JSON, roughly a fifth of the tokens; refs, paths and line
    numbers stay verbatim so a caller can still drill down.
    """
    run = briefing.get("run") or {}
    counts = briefing.get("counts") or {}
    coverage = briefing.get("coverage") or {}
    kinds = counts.get("components_by_kind") or {}
    lines: list[str] = [
        "run {run} {repo} {before}..{after} ({files} files changed)".format(
            run=run.get("run_id") or "?",
            repo=run.get("repository") or "?",
            before=(run.get("before") or "?")[:8],
            after=(run.get("after") or "?")[:8],
            files=counts.get("changed_files") if counts.get("changed_files") is not None else "?",
        ),
        "components {total} ({kinds}) | semantic nodes {nodes} | import-only batches {imports}".format(
            total=counts.get("components"),
            kinds=", ".join(f"{kind} {count}" for kind, count in sorted(kinds.items())) or "none",
            nodes=counts.get("semantic_nodes"),
            imports=counts.get("import_batches"),
        ),
    ]
    changed, covered = coverage.get("changed_lines"), coverage.get("covered_lines")
    if isinstance(changed, int) and changed and isinstance(covered, int):
        lines.append(
            f"coverage {covered}/{changed} changed lines covered ({100 * covered // changed}%), "
            f"{coverage.get('unassigned_lines')} unassigned, "
            f"{coverage.get('unknown_line_numbers')} without a line number"
        )
    else:
        lines.append("coverage unavailable (no textual diff inventory)")
    warnings = briefing.get("warnings") or []
    if warnings:
        lines.append("warnings: " + ", ".join(str(w.get("code", "?")) for w in warnings))
    highlights = briefing.get("highlights") or []
    scope = "imports included" if briefing.get("imports_included") else "import-only excluded"
    lines.append(
        "highlights {shown}/{candidates} ({scope}){truncated}".format(
            shown=len(highlights),
            candidates=counts.get("highlight_candidates"),
            scope=scope,
            truncated=", truncated" if briefing.get("highlights_truncated") else "",
        )
    )
    for index, item in enumerate(highlights[:max_highlights], 1):
        files = item.get("files") or item.get("unresolved_files") or []
        lines.append(
            "{index}. {ref} {kind} {changes} changes / {nodes} nodes  {files}".format(
                index=index,
                ref=item.get("ref"),
                kind=item.get("kind"),
                changes=item.get("change_count"),
                nodes=item.get("node_count"),
                files=", ".join(files) or "?",
            )
        )
        if item.get("label"):
            lines.append(f"   {item['label']}")
    if len(highlights) > max_highlights:
        lines.append(f"... {len(highlights) - max_highlights} more highlights in the JSON payload")
    lines.append(
        "drill down: list_components(run_id) / get_component(run_id, ref) / "
        "get_source(run_id, path, start_line, end_line)"
    )
    return "\n".join(lines)
