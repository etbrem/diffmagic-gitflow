#!/usr/bin/env python3
"""Tests for docker/semantic_report.py and its ApiService surface.

Two layers:

* synthetic artifacts in a temporary data root (always run), covering the
  documented edge cases: ties, ambiguous basenames, malformed positions,
  missing artifacts, empty analysis, unknown line numbers;
* one real archived run, gated by ``DIFFMAGIC_DATA`` (the corpus used for the
  workspace audit), checked against invariants rather than golden output.
"""
from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "docker"))

import api_service  # noqa: E402
from api_service import ApiError, ApiService  # noqa: E402
from semantic_report import (  # noqa: E402
    Projection,
    ProjectionError,
    clean_label,
    parse_position,
    render_briefing_text,
)
from mcp_views import render_component_text, render_components_text, slim_briefing, slim_component  # noqa: E402
from server_config import ServerConfig  # noqa: E402


def _cfg() -> ServerConfig:
    return ServerConfig(
        api_key="",
        get_requires_api_key=False,
        allow_post_runs=False,
        run_timeout_sec=60,
        max_queue_length=1,
        rate_limit_per_min=0,
        rate_limit_burst=1,
        max_runs=0,
        max_data_bytes=0,
        max_run_age_sec=0,
        max_repo_bytes=0,
        repo_cache="/cache",
        structured_logs=False,
        github_fetch=False,
    )


def _write_run(data: Path, run_id: str, *, components=None, nodes=None, diffs=None, manifest=None) -> Path:
    artifact = data / run_id / "diffmagic-test"
    (artifact / "outputs").mkdir(parents=True, exist_ok=True)
    base_manifest = {
        "schema_version": 2,
        "artifact_name": "diffmagic-test",
        "input_references": {
            "source_repository": "acme/demo",
            "before_sha": "a" * 40,
            "after_sha": "b" * 40,
            "mode": "changed-files",
            "statistics": {"changed_paths": len(diffs or {})},
        },
    }
    if manifest:
        base_manifest.update(manifest)
    (artifact / "manifest.json").write_text(json.dumps(base_manifest), encoding="utf-8")
    outputs = artifact / "outputs"
    for name, payload in (
        ("diff_components.json", components),
        ("diff_nodes.json", nodes),
        ("precomputed_diffs.json", diffs),
    ):
        if payload is not None:
            (outputs / name).write_text(json.dumps(payload), encoding="utf-8")
    return artifact


def _endpoint(file: str, position: str, content: str, java_id: int) -> dict:
    return {"java_id": java_id, "type": "SimpleName (atom)", "content": content, "position": position, "file": file}


def _change(from_file: str, from_pos: str, from_content: str, to_file: str, to_pos: str, to_content: str,
            kind: str, label: str, ids: tuple[int, int] = (1, 2)) -> dict:
    return {
        "from": _endpoint(from_file, from_pos, from_content, ids[0]),
        "to": _endpoint(to_file, to_pos, to_content, ids[1]),
        "edge_label": label,
        "edge_label_full": f"{label} -> {label}",
        "kind": kind,
    }


def _node(file: str, position: str, content: str, score: int, kind: str, java_id: int) -> dict:
    return {
        "java_id": java_id,
        "type": "SimpleName (atom)",
        "content": content,
        "position": position,
        "file": file,
        "reachable_by": score,
        "kind": kind,
    }


SRC = "src/main/java/A.java"
TEST = "src/test/java/A.java"


def _diffs(*, extra_files: dict | None = None) -> dict:
    header = {"oldStartLine": 1, "oldLineCount": 2, "newStartLine": 1, "newLineCount": 3}
    payload = {
        "Modified+" + SRC: {
            "kind": "Text",
            "text": "x",
            "maxLineNumber": 12,
            "hasHiddenBidiChars": False,
            "hunks": [
                {
                    "header": header,
                    "unifiedDiffStart": "1",
                    "unifiedDiffEnd": "6",
                    "expansionType": "None",
                    "lines": [
                        {"text": "@@ -1,2 +1,3 @@", "type": "Hunk", "originalLineNumber": 1,
                         "oldLineNumber": None, "newLineNumber": None, "noTrailingNewLine": False},
                        {"text": " ctx", "type": "Context", "originalLineNumber": 2,
                         "oldLineNumber": 10, "newLineNumber": 10, "noTrailingNewLine": False},
                        {"text": "-old", "type": "Delete", "originalLineNumber": 3,
                         "oldLineNumber": 11, "newLineNumber": None, "noTrailingNewLine": False},
                        {"text": "+new", "type": "Add", "originalLineNumber": 4,
                         "oldLineNumber": None, "newLineNumber": 11, "noTrailingNewLine": False},
                        {"text": "+orphan", "type": "Add", "originalLineNumber": 5,
                         "oldLineNumber": None, "newLineNumber": None, "noTrailingNewLine": False},
                    ],
                }
            ],
        },
        "Modified+" + TEST: {
            "kind": "Text",
            "text": "y",
            "maxLineNumber": 4,
            "hasHiddenBidiChars": False,
            "hunks": [
                {
                    "header": header,
                    "unifiedDiffStart": "1",
                    "unifiedDiffEnd": "2",
                    "expansionType": "None",
                    "lines": [
                        {"text": "+added", "type": "Add", "originalLineNumber": 1,
                         "oldLineNumber": None, "newLineNumber": 4, "noTrailingNewLine": False},
                    ],
                }
            ],
        },
    }
    if extra_files:
        payload.update(extra_files)
    return payload


def _components() -> list[dict]:
    return [
        {
            "component_id": 1,
            "component_name": "Method renamed from foo to bar in A",
            "component_kind": "rename",
            "changes": [
                _change(SRC, "11:4-12", "foo", SRC, "3:9-12", "foo", "Removal",
                        "NameRes:SimpleName:foo@10", ids=(11, 12)),
                _change(SRC, "11:4-12", "bar", SRC, "3:9-12", "bar", "Addition",
                        "NameRes:SimpleName:bar@20", ids=(21, 22)),
            ],
        },
        {
            "component_id": 2,
            "component_name": "Method added in A",
            "component_kind": "add",
            "changes": [
                _change(TEST, "4:1-10", "added", TEST, "4:1-10", "added", "Addition",
                        "ArgToParam:Expression:x@30", ids=(31, 32)),
            ],
        },
        {
            "component_id": 3,
            "component_name": "",
            "component_kind": "delete",
            "changes": [
                _change("A.java", "5:0-4", "ghost", "A.java", "5:0-4", "ghost", "Removal",
                        "TypeToDecl:Type:g@40", ids=(41, 42)),
                _change("Ghost.java", "bad-position", "ghost", "Ghost.java", "5:0-4", "ghost", "Removal",
                        "TypeToDecl:Type:g@41", ids=(43, 44)),
            ],
        },
    ]


def _nodes() -> list[dict]:
    return [
        {
            "component_id": 1,
            "nodes": [
                _node(SRC, "3:9-12", "foo", 2, "Removal", 12),
                _node(SRC, "3:9-12", "bar", 3, "Addition", 22),
            ],
        },
        {
            "component_id": 2,
            # tie: two nodes share the maximum score, so no likely source may be claimed
            "nodes": [
                _node(TEST, "4:1-10", "added", 1, "Addition", 31),
                _node(TEST, "4:1-10", "added", 1, "Addition", 32),
            ],
        },
        {"component_id": 3, "nodes": [_node("Ghost.java", "5:0-4", "ghost", 0, "Removal", 42)]},
    ]


def test_parse_position() -> None:
    assert parse_position("12:19-26") == {"start_line": 12, "start_column": 19, "end_line": 12, "end_column": 26}
    assert parse_position("199:4-217:5") == {"start_line": 199, "start_column": 4, "end_line": 217, "end_column": 5}
    assert parse_position("12:19-19") is None  # zero-width same-line range
    assert parse_position("0:0-0") is None  # producer sentinel
    assert parse_position("bad-position") is None
    assert parse_position(None) is None


def test_briefing_and_coverage() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact = _write_run(data, "run-a", components={"diff_components": _components()},
                              nodes={"diff_components": _nodes()}, diffs=_diffs())
        projection = Projection(artifact, json.loads((artifact / "manifest.json").read_text()), "run-a")
        briefing = projection.briefing(limit=2)

        assert briefing["run"]["repository"] == "acme/demo"
        assert briefing["counts"]["components"] == 3
        assert briefing["counts"]["components_by_kind"] == {"rename": 1, "add": 1, "delete": 1}
        assert briefing["counts"]["changed_files"] == 2
        # ranked by change_count then node_count: two 2-change batches, then the 1-change one
        assert [item["ref"] for item in briefing["highlights"]] == ["cmp-000001", "cmp-000003"]
        assert briefing["highlights_truncated"] is True
        assert briefing["counts"]["highlight_candidates"] == 3
        assert briefing["counts"]["import_batches"] == 0
        assert briefing["highlights_limit"] == 2
        assert briefing["imports_included"] is False

        coverage = briefing["coverage"]
        # changed lines with a number: A.java before 11, A.java after 11, test file after 4
        # plus one Add line without a number, which must be counted as unknown, not covered
        assert coverage["changed_lines"] == 3
        assert coverage["unknown_line_numbers"] == 1
        # those three lines all fall inside semantic AST spans (3..12 on A.java, 1..10 on the test file)
        assert coverage["covered_lines"] == 3
        assert coverage["unassigned_lines"] == 0
        assert coverage["files_without_components"] == []

        codes = {warning["code"] for warning in briefing["warnings"]}
        assert "ambiguous_file" in codes  # src/main and src/test share the basename A.java
        assert "file_not_in_textual_diff" in codes  # Ghost.java

        items = projection.list_components(limit=1)
        assert items["total"] == 3 and items["returned"] == 1

        only_add = projection.list_components(kind="add")
        assert only_add["total"] == 1
        try:
            projection.list_components(kind="modify")
            raise AssertionError("expected ProjectionError for unsupported kind")
        except ProjectionError:
            pass


def test_component_detail() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact = _write_run(data, "run-b", components={"diff_components": _components()},
                              nodes={"diff_components": _nodes()}, diffs=_diffs())
        projection = Projection(artifact, None, "run-b")

        rename = projection.component_detail("cmp-000001")
        assert rename["kind"] == "rename"
        assert rename["sides"] == ["before", "after"]
        assert rename["member_count"] == 2
        first = rename["members"][0]
        assert first["side"] == "before"
        assert first["relation_family"] == "NameRes"
        assert first["from"]["range"]["start_line"] == 11
        assert rename["files"][first["from"]["path_index"]] == SRC
        # the path is reported once in the file table, not per endpoint
        assert "path" not in first["from"]
        assert rename["files"].count(SRC) == 1
        assert rename["causality"]["available"] is True
        # two scored sides are not comparable, so no likely source
        assert rename["causality"]["likely_source"] is None

        added = projection.component_detail("cmp-000002")
        scored = [side for side in added["causality"]["sides"] if side["max_score"] is not None]
        assert added["causality"]["likely_source"] is None
        assert added["causality"]["sides"][0]["tied"] is True
        assert added["causality"]["sides"][0]["top_count"] == 2

        ghost = projection.component_detail("cmp-000003")
        ambiguous, broken = ghost["members"][0], ghost["members"][1]
        # a bare basename present on two paths is unmapped, never guessed
        assert ambiguous["from"]["path_index"] is None
        assert ambiguous["from"]["file"] == "A.java"
        assert broken["from"]["position_parsed"] is False
        assert broken["from"]["range"] is None
        assert broken["from"]["raw_position"] == "bad-position"
        assert broken["from"]["path_index"] is None  # Ghost.java is not in the textual diff

        try:
            projection.component_detail("cmp-999999")
            raise AssertionError("expected ProjectionError for unknown ref")
        except ProjectionError:
            pass


def test_likely_source_when_unique() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        components = [{
            "component_id": 1,
            "component_name": "Method added in A",
            "component_kind": "add",
            "changes": [_change(TEST, "4:1-10", "added", TEST, "4:1-10", "added", "Addition",
                                "ArgToParam:Expression:x@30")],
        }]
        nodes = [{"component_id": 1, "nodes": [
            _node(TEST, "4:1-10", "added", 2, "Addition", 32),
            _node(TEST, "4:1-10", "leaf", 0, "Addition", 31),
        ]}]
        artifact = _write_run(data, "run-c", components={"diff_components": components},
                              nodes={"diff_components": nodes}, diffs=_diffs())
        projection = Projection(artifact, None, "run-c")
        detail = projection.component_detail("cmp-000001")
        likely = detail["causality"]["likely_source"]
        assert likely is not None
        assert likely["side"] == "after" and likely["score"] == 2
        assert detail["files"][likely["location"]["path_index"]] == TEST
        # only one scored side, so this is a defensible single source
        assert detail["causality"]["sides"][0]["tied"] is False


def test_label_cleanup() -> None:
    assert clean_label(
        "Variable renamed from a to b in b in AbstractStickyAssignor"
    ) == "Variable renamed from a to b in AbstractStickyAssignor"
    # unrelated repeats are left alone
    untouched = "Method added in A in B"
    assert clean_label(untouched) == untouched
    assert clean_label(None) == ""


def test_ranking_and_import_filter() -> None:
    components = [
        {   # import-only batch, smallest
            "component_id": 1,
            "component_name": "Import java.util.List added in A",
            "component_kind": "add",
            "changes": [_change(SRC, "1:1-10", "import", SRC, "1:1-10", "import", "Addition",
                                "ImportDecl:ImportDeclaration:x@1")],
        },
        {   # largest batch
            "component_id": 2,
            "component_name": "Method renamed from foo to bar in A",
            "component_kind": "rename",
            "changes": [
                _change(SRC, "11:4-12", "foo", SRC, "3:9-12", "foo", "Removal",
                        "NameRes:SimpleName:foo@10", ids=(11, 12)),
                _change(SRC, "11:4-12", "bar", SRC, "3:9-12", "bar", "Addition",
                        "NameRes:SimpleName:bar@20", ids=(21, 22)),
                _change(TEST, "4:1-10", "added", TEST, "4:1-10", "added", "Addition",
                        "ArgToParam:Expression:x@30", ids=(31, 32)),
            ],
        },
        {   # one change, two nodes
            "component_id": 3,
            "component_name": "Method added in A",
            "component_kind": "add",
            "changes": [_change(TEST, "4:1-10", "added", TEST, "4:1-10", "added", "Addition",
                                "ArgToParam:Expression:x@30", ids=(41, 42))],
        },
    ]
    nodes = [
        {"component_id": 1, "nodes": []},  # ids must match diff_nodes for the join to hold
        {"component_id": 2, "nodes": [_node(TEST, "4:1-10", "added", 1, "Addition", 32)]},
        {"component_id": 3, "nodes": [
            _node(TEST, "4:1-10", "added", 1, "Addition", 41),
            _node(TEST, "4:1-10", "leaf", 0, "Addition", 42),
        ]},
    ]
    with tempfile.TemporaryDirectory() as temp:
        artifact = _write_run(Path(temp), "run-rank",
                              components={"diff_components": components},
                              nodes={"diff_components": nodes}, diffs=_diffs())
        projection = Projection(artifact, None, "run-rank")

        default = projection.briefing(limit=8)
        refs = [item["ref"] for item in default["highlights"]]
        # import-only batches are excluded by default; the rest is size-ranked
        assert refs == ["cmp-000002", "cmp-000003"]
        assert default["counts"]["components"] == 3
        assert default["counts"]["import_batches"] == 1
        assert default["counts"]["highlight_candidates"] == 2
        assert default["imports_included"] is False
        assert default["highlights_truncated"] is False

        with_imports = projection.briefing(limit=8, include_imports=True)
        assert [item["ref"] for item in with_imports["highlights"]] == [
            "cmp-000002", "cmp-000003", "cmp-000001",
        ]
        assert with_imports["imports_included"] is True
        assert with_imports["highlights"][-1]["import_only"] is True

        # a truncated briefing keeps the largest batches and says so
        first_only = projection.briefing(limit=1, include_imports=True)
        assert [item["ref"] for item in first_only["highlights"]] == ["cmp-000002"]
        assert first_only["highlights_truncated"] is True
        # limit is clamped to at least one highlight instead of silently yielding one
        assert first_only["highlights_limit"] == 1
        zero = projection.briefing(limit=0)
        assert zero["highlights_limit"] == 1 and len(zero["highlights"]) == 1

        listing = projection.list_components(limit=10, include_imports=False)
        assert listing["total"] == 2
        assert listing["imports_included"] is False
        assert projection.list_components(limit=10)["total"] == 3


def test_briefing_text_renderer() -> None:
    with tempfile.TemporaryDirectory() as temp:
        artifact = _write_run(Path(temp), "run-text", components={"diff_components": _components()},
                              nodes={"diff_components": _nodes()}, diffs=_diffs())
        projection = Projection(artifact, json.loads((artifact / "manifest.json").read_text()),
                                "run-text")
        briefing = projection.briefing(limit=2)
        text = render_briefing_text(briefing)
        assert "run run-text acme/demo" in text
        assert "components 3" in text
        assert "cmp-000001" in text and "cmp-000003" in text
        assert SRC in text  # paths stay verbatim so the caller can drill down
        assert "{" not in text and "\n" in text
        assert len(text) < 1500
        # real payloads stay small too
        assert len(render_briefing_text(projection.briefing(limit=50))) < 4000


def test_source_context() -> None:
    import subprocess

    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        data = root / "data"
        cache = root / "cache"
        repo_dir = cache / "acme" / "demo"
        (repo_dir / "src/main/java").mkdir(parents=True)
        (repo_dir / "src/main/java/A.java").write_text(
            "\n".join(f"// line {number}" for number in range(1, 21)) + "\n", encoding="utf-8"
        )
        git = ["git", "-C", str(repo_dir), "-c", "user.email=bot@example.invalid",
               "-c", "user.name=bot"]
        subprocess.run(["git", "init", "-q", str(repo_dir)], check=True)
        subprocess.run(git + ["add", "-A"], check=True)
        subprocess.run(git + ["commit", "-q", "-m", "init"], check=True)
        sha = subprocess.run(git + ["rev-parse", "HEAD"], check=True,
                             stdout=subprocess.PIPE).stdout.decode().strip()
        _write_run(
            data, "run-src",
            components={"diff_components": _components()},
            nodes={"diff_components": _nodes()},
            diffs=_diffs(),
            manifest={"input_references": {
                "source_repository": "acme/demo",
                "before_sha": sha,
                "after_sha": sha,
                "mode": "changed-files",
                "statistics": {"changed_paths": 2},
            }},
        )
        previous = api_service.CACHE_ROOT
        api_service.CACHE_ROOT = cache
        try:
            # Cache-only: the per-file GitHub fallback is covered by
            # scripts/test-source-fallback.py with an injected fetcher.
            api = ApiService(data, _cfg(), source_fetcher=lambda *args: None)
            window = api.get_source_context("run-src", SRC, start_line=3, end_line=5)
            assert [item["line"] for item in window["lines"]] == [3, 4, 5]
            assert window["lines"][0]["text"] == "// line 3"
            assert window["total_lines"] == 20
            assert window["truncated_before"] is True and window["truncated_after"] is True
            assert window["revision"] == sha and window["side"] == "after"
            whole = api.get_source_context("run-src", SRC)
            assert whole["returned"] == 20 and whole["truncated_after"] is False
            before = api.get_source_context("run-src", SRC, 1, 2, side="before")
            assert before["side"] == "before" and before["returned"] == 2
            for call in (
                lambda: api.get_source_context("run-src", "../etc/passwd"),
                lambda: api.get_source_context("run-src", SRC, side="middle"),
                lambda: api.get_source_context("run-src", "src/missing.java"),
                lambda: api.get_source_context("nope", SRC),
            ):
                try:
                    call()
                    raise AssertionError("expected ApiError")
                except ApiError as exc:
                    assert exc.code in (400, 404)
        finally:
            api_service.CACHE_ROOT = previous


def test_missing_artifacts() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        artifact = _write_run(data, "run-d", components={"diff_components": _components()},
                              nodes=None, diffs=None)
        projection = Projection(artifact, None, "run-d")
        briefing = projection.briefing()
        assert briefing["availability"]["diff_nodes"]["present"] is False
        assert briefing["availability"]["precomputed_diffs"]["present"] is False
        assert briefing["coverage"]["changed_lines"] is None
        codes = {warning["code"] for warning in briefing["warnings"]}
        assert {"causality_unavailable", "textual_diff_unavailable"} <= codes
        detail = projection.component_detail("cmp-000001")
        assert detail["causality"]["available"] is False
        assert detail["causality"]["likely_source"] is None
        assert detail["coverage"]["semantic_line_count"] == 0  # no path resolvable without the diff

        # missing semantic artifacts entirely
        empty = _write_run(data, "run-e", components=None, nodes=None, diffs=_diffs())
        projection = Projection(empty, None, "run-e")
        briefing = projection.briefing()
        assert briefing["counts"]["components"] == 0
        assert briefing["availability"]["diff_components"]["present"] is False
        assert briefing["coverage"]["status"] == "partial"
        assert projection.list_components()["total"] == 0


def test_empty_analysis_and_mismatched_ids() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        empty = _write_run(data, "run-f", components={"diff_components": []},
                           nodes={"diff_components": []}, diffs={})
        projection = Projection(empty, None, "run-f")
        briefing = projection.briefing()
        assert briefing["counts"]["components"] == 0
        assert briefing["coverage"]["changed_lines"] == 0

        mismatched = _write_run(
            data, "run-g",
            components={"diff_components": _components()},
            nodes={"diff_components": [{"component_id": 99, "nodes": _nodes()[0]["nodes"]}]},
            diffs=_diffs(),
        )
        projection = Projection(mismatched, None, "run-g")
        assert projection.nodes_by_component == {}
        codes = {warning["code"] for warning in projection.warnings}
        assert "component_id_mismatch" in codes
        assert projection.component_detail("cmp-000001")["causality"]["available"] is False


def test_service_surface() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        _write_run(data, "run-h", components={"diff_components": _components()},
                   nodes={"diff_components": _nodes()}, diffs=_diffs())
        api = ApiService(data, _cfg())

        briefing = api.get_semantic_briefing("run-h", limit=3)
        assert briefing["run"]["run_id"] == "run-h"
        listing = api.list_semantic_components("run-h", kind="rename")
        assert listing["total"] == 1
        detail = api.get_semantic_component("run-h", "cmp-000002")
        assert detail["ref"] == "cmp-000002"

        for call in (
            lambda: api.get_semantic_component("run-h", "cmp-999999"),
            lambda: api.list_semantic_components("run-h", kind="modify"),
            lambda: api.get_semantic_briefing("bad id"),
            lambda: api.get_semantic_briefing("nope"),
        ):
            try:
                call()
                raise AssertionError("expected ApiError")
            except ApiError as exc:
                assert exc.code in (400, 404)



def test_mcp_views_and_pagination() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        components = _components()
        components[0]["changes"] = components[0]["changes"] * 3
        extra = {
            "Modified+src/misc/Orphan.java": {
                "kind": "Text",
                "hunks": [{"lines": [
                    {"type": "Add", "newLineNumber": 88, "oldLineNumber": None, "text": "+orphan edit"},
                    {"type": "Delete", "oldLineNumber": None, "newLineNumber": None, "text": "-unknown line"},
                ]}],
            }
        }
        artifact = _write_run(
            data, "run-mcp-views",
            components={"diff_components": components},
            nodes={"diff_components": _nodes()},
            diffs=_diffs(extra_files=extra),
        )
        projection = Projection(artifact, None, "run-mcp-views")

        first = projection.component_detail("cmp-000001", member_offset=0, member_limit=1)
        second = projection.component_detail("cmp-000001", member_offset=1, member_limit=1)
        assert first["member_count"] == 6
        assert first["member_offset"] == 0 and first["next_member_offset"] == 1
        assert second["members"][0]["index"] == 1
        assert second["next_member_offset"] == 2

        compact = slim_component(first)
        assert "members" in compact
        assert "items" not in compact["nodes"]
        assert "evidence" not in compact
        endpoint = compact["members"][0]["from"]
        assert "path_index" in endpoint and "range" in endpoint
        assert not ({"file", "raw_position", "position_parsed"} & set(endpoint))
        full = slim_component(first, detail_level="full")
        assert "items" in full["nodes"]
        assert "raw_position" in full["members"][0]["from"]
        assert "edge_label" in full["members"][0]["evidence"]
        summary = slim_component(first, detail_level="summary")
        assert "members" not in summary
        try:
            slim_component(first, detail_level="bogus")
            raise AssertionError("expected ValueError")
        except ValueError:
            pass

        briefing = projection.briefing()
        compact_briefing = slim_briefing(briefing)
        assert "ranking" not in compact_briefing and "terminology" not in compact_briefing
        assert "method" not in compact_briefing["coverage"]
        assert "ranking" in slim_briefing(briefing, verbose=True)

        listing = projection.list_components(query="foo")
        assert listing["total"] >= 1
        assert projection.list_components(path=SRC)["total"] >= 1
        assert projection.list_components(path="src/*/java/A.java")["total"] >= 2
        listing_text = render_components_text(listing)
        component_text = render_component_text(compact)
        assert "components " in listing_text and "\n" in listing_text
        assert "members " in component_text and component_text.count("\n") >= 2
        assert "items" in first["nodes"]  # compact copy must not mutate the service payload

        files = projection.list_files()
        assert files["total"] == 3
        assert projection.list_files(path="src/misc/*.java")["total"] == 1
        assert any(item["path"] == "src/misc/Orphan.java" for item in files["files"])
        orphan = projection.get_coverage(path="src/misc/", only_unassigned=True)
        assert orphan["total"] == 1
        assert orphan["lines"][0]["coverage"] == "unassigned"
        assert orphan["lines"][0]["text"] == "+orphan edit"
        all_changes = projection.get_coverage(path="src/misc/", only_unassigned=False)
        assert all_changes["total"] == 2
        assert all_changes["unknown_line_excerpts"] == 1
        assert all_changes["lines"][1]["coverage"] == "unknown"
        paged = projection.get_coverage(path="src/misc/", only_unassigned=False, offset=1, limit=1)
        assert paged["returned"] == 1 and paged["next_offset"] is None


def test_service_coverage_surface() -> None:
    with tempfile.TemporaryDirectory() as temp:
        data = Path(temp)
        extra = {
            "Modified+src/misc/Loose.java": {
                "kind": "Text",
                "hunks": [{"lines": [
                    {"type": "Add", "newLineNumber": 50, "oldLineNumber": None, "text": "+loose"},
                ]}],
            }
        }
        _write_run(
            data, "run-service-coverage",
            components={"diff_components": _components()},
            nodes={"diff_components": _nodes()},
            diffs=_diffs(extra_files=extra),
        )
        api = ApiService(data, _cfg())
        assert api.list_semantic_files("run-service-coverage")["total"] == 3
        coverage = api.get_semantic_coverage("run-service-coverage", path="src/misc/")
        assert coverage["total"] == 1
        filtered = api.list_semantic_components("run-service-coverage", query="foo")
        assert filtered["total"] >= 1


def test_real_run_invariants() -> None:
    data_root = os.environ.get("DIFFMAGIC_DATA")
    if not data_root:
        print("SKIP real-run test: set DIFFMAGIC_DATA to a data root with archived runs")
        return
    roots = sorted(Path(data_root).glob("*/diffmagic-*"))
    candidates = [root for root in roots if (root / "manifest.json").is_file()][:3]
    assert candidates, f"no archived runs under {data_root}"
    for artifact in candidates:
        manifest = json.loads((artifact / "manifest.json").read_text(encoding="utf-8"))
        projection = Projection(artifact, manifest, artifact.name)
        briefing = projection.briefing(limit=5)
        assert briefing["counts"]["components"] == len(projection.components)
        refs = [component["ref"] for component in projection.components]
        assert refs == [f"cmp-{index + 1:06d}" for index in range(len(refs))]
        coverage = briefing["coverage"]
        if coverage["changed_lines"] is not None:
            assert coverage["covered_lines"] <= coverage["changed_lines"]
        for component in projection.components[:5]:
            detail = projection.component_detail(component["ref"])
            for member in detail["members"]:
                for key in ("from", "to"):
                    endpoint = member[key]
                    if endpoint["raw_position"] and endpoint["raw_position"] != "0:0-0":
                        assert endpoint["position_parsed"] is True, endpoint
            causality = detail["causality"]
            if causality["available"]:
                for side in causality["sides"]:
                    if side["tied"]:
                        assert causality["likely_source"] is None
            else:
                assert causality["likely_source"] is None
        print(f"real run ok: {artifact.name} components={len(projection.components)} "
              f"covered={coverage['covered_lines']}/{coverage['changed_lines']}")


def main() -> None:
    test_parse_position()
    test_briefing_and_coverage()
    test_component_detail()
    test_likely_source_when_unique()
    test_label_cleanup()
    test_ranking_and_import_filter()
    test_briefing_text_renderer()
    test_source_context()
    test_missing_artifacts()
    test_empty_analysis_and_mismatched_ids()
    test_service_surface()
    test_mcp_views_and_pagination()
    test_service_coverage_surface()
    test_real_run_invariants()
    print("semantic report tests passed")


if __name__ == "__main__":
    main()
