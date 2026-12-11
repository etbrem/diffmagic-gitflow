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

from api_service import ApiError, ApiService  # noqa: E402
from semantic_report import Projection, ProjectionError, parse_position  # noqa: E402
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
        assert briefing["highlights_truncated"] is True
        assert [item["ref"] for item in briefing["highlights"]] == ["cmp-000001", "cmp-000002"]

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
        assert first["from"]["path"] == SRC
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
        assert ambiguous["from"]["path"] is None
        assert ambiguous["from"]["file"] == "A.java"
        assert broken["from"]["position_parsed"] is False
        assert broken["from"]["range"] is None
        assert broken["from"]["raw_position"] == "bad-position"
        assert broken["from"]["path"] is None  # Ghost.java is not in the textual diff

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
        assert likely["location"]["path"] == TEST
        # only one scored side, so this is a defensible single source
        assert detail["causality"]["sides"][0]["tied"] is False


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
    test_missing_artifacts()
    test_empty_analysis_and_mismatched_ids()
    test_service_surface()
    test_real_run_invariants()
    print("semantic report tests passed")


if __name__ == "__main__":
    main()
