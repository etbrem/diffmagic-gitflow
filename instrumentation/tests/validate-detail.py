#!/usr/bin/env python3
"""Phase-4 check for LIN-12 instrumentation output.

Validates one run directory (or a detail file) produced by the instrumented
pipeline:

  * timings.json keeps the unchanged v1 contract;
  * timings_detail.jsonl validates against instrumentation/events.schema.json
    and only uses event names declared in instrumentation/manifest.json;
  * every language that ran emitted events (--require-langs, default all four);
  * per-node records are absent (scope is run/file/stage only) and stage
    timings fit inside the run total;
  * DIFFMAGIC_INSTRUMENTATION=0 leaves no detail sink (--expect-none).

Usage:
  validate-detail.py RUN_DIR [--detail FILE] [--expect-none]
                    [--require-langs shell,java,rust,python]
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SCHEMA = ROOT / "events.schema.json"
MANIFEST = ROOT / "manifest.json"

ALL_LANGS = ("shell", "java", "rust", "python")


def fail(msg: str) -> None:
    print(f"validate-detail: FAIL: {msg}")
    raise SystemExit(1)


def load_json(path: pathlib.Path) -> dict:
    try:
        return json.loads(path.read_text())
    except FileNotFoundError:
        fail(f"missing {path}")
    except json.JSONDecodeError as exc:
        fail(f"{path}: invalid JSON: {exc}")
    return {}


def validate_events(rows: list, schema: dict, events: set, langs: tuple) -> dict:
    try:
        import jsonschema
    except ImportError:
        fail("jsonschema is required (pip install jsonschema)")

    seen_langs: set = set()
    for index, row in enumerate(rows, 1):
        try:
            jsonschema.validate(row, schema)
        except jsonschema.ValidationError as exc:
            fail(f"line {index}: schema: {exc.message}")
        if row["name"] not in events:
            fail(f"line {index}: event {row['name']!r} is not in manifest.json")
        kind = row["scope"]["kind"]
        if kind not in ("run", "file", "stage"):
            fail(f"line {index}: scope kind {kind!r} is not allowed")
        seen_langs.add(row["lang"])

    missing = [lang for lang in langs if lang not in seen_langs]
    if missing:
        fail(f"no events from {', '.join(missing)} (saw {', '.join(sorted(seen_langs))})")
    return {"events": len(rows), "langs": sorted(seen_langs)}


def validate_timings(run_dir: pathlib.Path) -> dict:
    timings = load_json(run_dir / "timings.json")
    if timings.get("schema_version") != 1:
        fail(f"timings.json schema_version is {timings.get('schema_version')!r}, expected 1")
    steps = timings.get("steps")
    if not isinstance(steps, list) or not steps:
        fail("timings.json has no steps")
    total = timings.get("total_ms")
    if not isinstance(total, int) or total <= 0:
        fail("timings.json total_ms is not a positive integer")
    for step in steps:
        for key in ("name", "started_ms", "ended_ms", "duration_ms", "status"):
            if key not in step:
                fail(f"timings.json step {step.get('name')!r} lacks {key}")
    step_sum = sum(step["duration_ms"] for step in steps)
    if step_sum > total:
        fail(f"step durations ({step_sum} ms) exceed total_ms ({total} ms)")
    return {"steps": len(steps), "total_ms": total, "step_sum_ms": step_sum}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_dir", nargs="?", help="run output directory")
    parser.add_argument("--detail", help="detail JSONL (default: RUN_DIR/timings_detail.jsonl)")
    parser.add_argument("--expect-none", action="store_true",
                        help="expect no detail sink (DIFFMAGIC_INSTRUMENTATION=0)")
    parser.add_argument("--require-langs", default=",".join(ALL_LANGS),
                        help="comma separated languages that must appear")
    args = parser.parse_args()

    detail = pathlib.Path(args.detail) if args.detail else (
        pathlib.Path(args.run_dir) / "timings_detail.jsonl" if args.run_dir else None)
    if detail is None:
        fail("give a run directory or --detail")

    if args.expect_none:
        if detail.exists():
            fail(f"{detail} exists but instrumentation was expected to be off")
        print("validate-detail: ok (instrumentation off, no detail sink)")
        return

    if not detail.exists():
        fail(f"missing detail sink {detail}")
    rows = []
    for lineno, line in enumerate(detail.read_text().splitlines(), 1):
        if not line.strip():
            continue
        try:
            rows.append(json.loads(line))
        except json.JSONDecodeError as exc:
            fail(f"{detail}:{lineno}: invalid JSON: {exc}")
    if not rows:
        fail(f"{detail} has no events")

    schema = load_json(SCHEMA)
    manifest = load_json(MANIFEST)
    langs = tuple(l for l in args.require_langs.split(",") if l)

    summary = {"detail": str(detail)}
    summary.update(validate_events(rows, schema, set(manifest["events"]), langs))
    if args.run_dir:
        summary.update(validate_timings(pathlib.Path(args.run_dir)))

    print("validate-detail: ok " + json.dumps(summary, sort_keys=True))


if __name__ == "__main__":
    main()
