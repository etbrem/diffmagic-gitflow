# Phase 1 — call-graph audit at the pinned revisions

Status: preliminary audit, no patching yet. Sources cloned read-only, no build,
no run (gate from LIN-12 / `docs/diffmagic-instrumentation-workspace`).

## Pins

| tree | repo | revision |
| --- | --- | --- |
| java | https://github.com/Bitroix1/diffmagic | `aa35f2546c879a247102c7b7365a818cab32f572` |
| difftastic | https://github.com/peleghila/difftastic_for_diffmagic | `c83b1885c57b4fa3ff568e78a789f1ec072904dd` |

The Dockerfile already carries both SHAs (`ARG JAVA_SHA`, `ARG DIFFTASTIC_SHA`),
so the patch manifest reuses them and the build can verify them.

## What actually runs (verified, 5 nested stages)

`scripts/diffmagic-pipeline.sh` wraps **one** command:

```
mvn -B -q exec:java            <- single timings.json step "java"
  Main.main (Main.java:53)
    getAllJavaFiles lhs/rhs (Main.java:65,72)
    processFiles lhs, rhs (Main.java:67,74)
      JDT batch parse      ASTParser.createASTs            (Main.java:357)
      EdgeAdder per CU     addEdgesForCompilationUnit      (Main.java:380)
      SyntaxVisitor per CU new SyntaxVisitor + accept      (Main.java:383)
    assignDFSIds lhs/rhs                                   (Main.java:110,116)
    Gson pretty print lhs.json / rhs.json                   (Main.java:132,140)
    executeScript bash  difftastic/diffmagic.sh             (Main.java:146)
      one `difft` process per changed file                  (diffmagic.sh:14-21)
    executeScript python novel_components.py                (Main.java:149)
    executeScript python precompute_diffs.py                (Main.java:154)
```

So today's `timings.json` `steps` = `materialize`, `provenance`, `java`, `stage`
(plus `package`), and the `java` step hides JDT, difftastic, both Python
scripts, and the JSON serialization. That is the gap LIN-12 targets.

## Call sites worth timing

### Java (`diffmagicmaven/src/main/java`)

| point | site | what it is | event name |
| --- | --- | --- | --- |
| J1 | `Main.java:357` `parser.createASTs` | JDT batch parse + binding resolution for all CUs — expected largest Java cost | `jdt.batch_parse` |
| J2 | `Main.java:380` `edgeAdder.addEdgesForCompilationUnit` | per-CU binding walk, 3 inner visitors (`EdgeAdder.java:44`, `:214`, `:225`, `:231`) | `jdt.edges` (per file) |
| J3 | `Main.java:383-384` `new SyntaxVisitor(..)` + `accept` | builds the syntax map; ~150 `visit` methods; helpers `getPositionString` (`SyntaxVisitor.java:182`), `getSpanPositionString` (`:200`), `findCharacterPosition` (`:217`) scan the raw `char[]` per node | `jdt.syntax` (per file) + counters `nodes`, `atoms`, `content_id_cache` |
| J4 | `Main.java:110,116` `assignDFSIds` | id assignment + random `uniqueId` fallback | `jdt.assign_ids` (per side) |
| J5 | `Main.java:132,140` `gson.toJson` | pretty-print of the whole model to `lhs.json`/`rhs.json` | `jdt.serialize` (per side) |
| J6 | `Main.java:146-160` `executeScript` | blocks on each child process, drains stdout line by line | `stage.child` (per child: shell/python/python) |

Hot-loop note: `EdgeAdder.getNameResEdges()` (`EdgeAdder.java:32`) returns the
growing edge list, and `Main.java:387-388` calls it once per file just to print
and store — quadratic copying on big repos, worth a counter before patching it.

### Shell (`difftastic_for_diffmagic/diffmagic.sh`)

| point | site | what it is | event name |
| --- | --- | --- | --- |
| S1 | `diffmagic.sh:14-21` `find … | sort | while read` | one `difft --width 200 lhs rhs >> result.txt` process per file; spawn + full-JSON-parse per file (see R2) | `file.diff` (per file) + `spawn_ms` |
| S2 | `diffmagic.sh:8` `> result.txt` | truncate; result.txt is appended serially | `result.reset` |

### Rust (`difftastic_for_diffmagic`)

| point | site | what it is | event name |
| --- | --- | --- | --- |
| R1 | `src/main.rs:122` `main` → `options::parse_args` (`:127`) | CLI dispatch, one process per file | `difft.process` |
| R2 | `src/main.rs:848-849` `read_to_string("/mnt/c/Users/Bitroix/…/lhs.json")` + `:849` rhs | **every `difft` invocation reads and parses the entire lhs.json *and* rhs.json** from the hardcoded Windows mount | `json.read` + `json.parse` (`bytes`) |
| R3 | `src/main.rs:865-873` `parse_from_json`, `build_id_mapping_from_json` | rebuilds the syntax tree and id maps from JSON, per file | `json.rebuild` |
| R4 | `src/main.rs:836,838` `to_tree_with_limit`, `to_syntax_with_limit` | tree-sitter parse of the *real* files — result discarded in the JSON path | `tsp.parse` (likely wasted work, measure only) |
| R5 | `src/main.rs:895` `unchanged::mark_unchanged`; `:904` `mark_syntax` (`src/diff/dijkstra.rs:188`); `:929` `fix_all_sliders`; `:932` `change_positions`; `:935` `print_change_map` | matching + output | `match.unchanged`, `match.dijkstra`, `match.sliders`, `output.positions`, `output.print` |

### Python (`diffmagic/novel_components.py`, `precompute_diffs.py`)

| point | site | what it is | event name |
| --- | --- | --- | --- |
| P1 | `novel_components.py:324` `json.load(lhs.json)` (and rhs) | full parse of the Java model, twice | `json.load` |
| P2 | `novel_components.py:8,33` `parse_diff_file_novels`, `parse_diff_file_unchangeds` | re-read `result.txt` per side | `result.parse` |
| P3 | `novel_components.py:388` `find_connected_components` (`:230`) | networkx components, then a **quadratic** loop `for edge in edges` inside `for component` | `components.build` |
| P4 | `novel_components.py:798` `create_diff_components` + `components_to_json_structure` (`:403`), `compute_node_reachability` (`:453`) | report model construction | `components.report` |
| P5 | `precompute_diffs.py:331` `main` → `compute_diff_for_file` (`:254`) → `difflib.SequenceMatcher` (`:28`) | viewer line-diff, independent of difftastic | `viewer.diffs` (per file) |

## Corrections to INVESTIGATION.md hypotheses

1. **"one `mvn exec:java` record hides JDT/difftastic/python"** — true, and it is
   worse than stated: `Main` itself forks three child processes sequentially, so
   a single record also hides process spawn, stream draining and the `log.txt`
   tee (`Main.java:167`, `:206-237`).
2. **"difftastic is a separate stage"** — it is not a stage; it is a per-file
   subprocess loop inside the Java step, with `result.txt` rewritten by append.
3. **New finding (not in INVESTIGATION.md):** each `difft` process re-reads and
   re-parses the *entire* `lhs.json`/`rhs.json` (hardcoded mount path,
   `src/main.rs:848-849`), i.e. O(files × model size) I/O and parsing before any
   matching happens. This is a strong candidate for the dominant cost on medium
   and large repos, and it is also the reason the runs cannot be parallelized
   safely (shared `Files/` directory) — same root cause as the "hardcoded paths"
   todo item.
4. **tree-sitter parse is still done** (`to_tree_with_limit`/`to_syntax_with_limit`,
   `src/main.rs:836-838`) even though the JSON path replaces its result; measure
   before proposing removal (removing it changes nothing semantically only if
   the JSON path is always taken — needs a test, and is *not* part of LIN-12).
5. **`result.txt` is the only difftastic→Python contract**; per-file timing is
   therefore available at the shell boundary without touching either language's
   semantics. That makes S1 the cheapest, lowest-risk instrumentation first.
6. **Python components loss is quadratic**, not `O(E log E)`: `find_connected_components`
   walks all edges once per component (`novel_components.py:249-256`).

## Proposed patch order (all languages, one PR — per operator decision)

| id | tree | target | events | status |
| --- | --- | --- | --- | --- |
| P-001 | difftastic | `diffmagic.sh` | `file.diff` (per file + run summary), `result.reset` | ready |
| P-002 | java | `Main.java` | `jdt.batch_parse`, `jdt.edges`, `jdt.syntax`, `jdt.assign_ids`, `jdt.serialize`, `stage.child`, run-level `java.steps` | ready |
| P-003 | java | `SyntaxVisitor.java`, `EdgeAdder.java` | per-file counters only (no per-node lines) | ready |
| P-004 | difftastic | `src/main.rs` | `json.read`, `json.parse`, `json.rebuild`, `tsp.parse`, `match.*`, `output.*` | planned |
| P-005 | java | `novel_components.py` | `json.load`, `result.parse`, `components.build`, `components.report` | ready |
| P-006 | java | `precompute_diffs.py` | `viewer.diffs` (accumulated, per file) | ready |

Instrumentation is **on by default** (`DIFFMAGIC_INSTRUMENTATION=1`), the detail
stream is a separate artifact (`timings_detail.jsonl`), and `timings.json` keeps
`schema_version: 1` with its existing `steps` untouched, so current consumers
(`api_service._timing_block`, Pipeline panel, MCP `get_pipeline`) are unaffected.

## Phase 2 — the patches as authored (all languages, one changeset)

Overhead decisions taken (operator: on by default, all languages together):

- P-001 measures with `$EPOCHREALTIME` when the shell is bash >= 5 (no fork) and
  falls back to `date +%s%N` only there; in `summary` mode the per-file
  `file.diff` records are not written, so a default run pays two clock reads
  per file and nothing else.
- Java/Rust take `System.nanoTime()` / `Instant` (monotonic). Python uses
  `time.perf_counter_ns()`. Every record carries `attrs.clock` so a consumer
  can tell monotonic spans from wall-clock ones; `ts_ms` is wall clock, for
  correlation only.
- Detail lines are written to `$DIFFMAGIC_TIMINGS_DETAIL`, else
  `timings_detail.jsonl` beside `$DIFFMAGIC_TIMINGS_FILE`, else nowhere. The
  path is created by the harness (the run work dir already exists), and every
  writer swallows its own errors: instrumentation never fails a run and never
  changes `result.txt`, `lhs.json`, `rhs.json`, `diff_components.json`,
  `diff_nodes.json` or `precomputed_diffs.json`.
- `timings.json` is untouched (`schema_version: 1`, same `steps`), so
  `api_service._timing_block`, the Pipeline panel and MCP `get_pipeline` keep
  working; the detail stream is a separate, additive artifact.
- Mode semantics: `0`/`off` = no records at all; `1`/`detail` = every event;
  `summary` = stage- and run-scoped events only (per-file records dropped).

| id | what the patch adds | smoke test |
| --- | --- | --- |
| P-001 | `result.reset` (run), `file.diff` per file with `exit_code` + wall clock, `file.diff` run summary (`files`, `mode`, `summary`) | temp `Files/lhs`+`rhs` and a stub `difft`: 3 schema-valid lines; `summary` drops per-file; `off` writes nothing |
| P-002 | fail-open `Inst` helper in `Main` (sink/mode via env, `q()` escaping), `main` wrapped, `processFiles` gains a `side`, `jdt.batch_parse` (files), per-file `jdt.edges`/`jdt.syntax` in detail mode, run-scope `jdt.edges`/`jdt.syntax` summaries, `jdt.assign_ids`, `jdt.serialize` (`ok`/`failed`), `stage.child` with `type` + `exit_code` from `executeScript`, and one run-scope `java.steps` summary at exit with per-phase ms (`setup`, `list_lhs/rhs`, `process_lhs/rhs`, `assign_ids`, `serialize_lhs/rhs`, `child_shell/components/diffs`, `save_log`), `main_ms`, `jvm_ms` (whole JVM life, from `RuntimeMXBean` start time), `jvm_startup_ms` (`jvm_ms` - `main_ms`, i.e. Maven/JVM startup before `main`), `accounted_ms`, `unaccounted_ms`, file counts | not run here (no JDK on this box; modules the cloud build) |
| P-003 | static counters in `SyntaxVisitor` (`instNodes/Atoms/Lists/ContentIdHits/Misses/VisitorRuns`, `counters()`, `resetCounters()`) and in `EdgeAdder` (`instSimpleNames`, `instNameResolutionEdges` + accessors); counters only, no per-node records | compiled with P-002 in the cloud build |
| P-005 | `_dm` helper (same env contract), `components.build` per side, `result.parse` novels/unchangeds, `json.load` per side with bytes, `components.report` for `diff_components`/`diff_nodes` | stub-networkx smoke run: 8 schema-valid lines, rc 0, outputs unchanged |
| P-006 | `_dm` helper, per-file `viewer.diffs` in detail mode (with `hunks`/`lines`/`status_kind`), `viewer.diffs` write event, run-level summary (`files`, `lines`, `diffed_files`, `diff_ns`) | temp fixture: detail 3 lines, `summary` 1 run line, `off` nothing, ledger-adjacent fallback works |

All six apply in one `apply-patches.sh` pass against the pinned clones
(`applied=6 skipped=0`, HEADs still `aa35f25`/`c83b188`) and leave only the files
the patches name modified.

### Tooling fixes found while gating the patches

1. `apply-patches.sh` used to fail when *any* `*.rej` existed in a tree — the
   pinned difftastic checkout ships three in `vendored_parsers/tree-sitter-sql`.
   It now compares the `.rej` set before and after each apply.
2. The "only paths named by the patch may have changed" check compared against
   the whole `git status`, so a second patch to the same tree tripped over the
   first one's files. It now diffs the porcelain output against a snapshot taken
   just before the apply.
3. Manifest `patch` values are relative to the instrumentation root
   (`patches/P-00x-*.patch`); `validate-patches` and the tooling tests both
   resolve them that way, so `--patches-root` must be the instrumentation dir,
   not `patches/`.

## Still open

- P-004 (Rust) is authored and `ready` (269 added lines in `src/main.rs`,
  `git apply`-verified, brace/paren balance checked against the pristine file);
  it is the only patch not yet compiled — the phase-3 image build is its first
  `cargo build`.
- P-001 overhead budget numbers are estimates until a real repo run: 2 clock
  reads/file ≈ hundreds of microseconds, plus one append per file in detail
  mode.
- Pre-existing upstream bug kept as-is (not ours to fix under "no semantic
  change"): `precompute_diffs.py` uses `sys.stderr`/`sys.exit` without
  `import sys` on its missing-`lhs/` error path.
- Phase 3 is wired (`ARG INSTRUMENTATION=on`, `apply-patches.sh --require-ready`
  between checkout and build, `install.sh --instrumentation off`, compose build
  arg, entrypoint copies the sink next to `timings.json`). The remaining work is
  the first real image build + a phase-4 instrumented run.

## Phase 4 — verification on a real run

`instrumentation/tests/validate-detail.py RUN_DIR` automates checks 1–4 below
(`--expect-none` covers the sink half of check 5); the semantic-output
comparison stays manual.

Run list (after the phase-3 image build):

1. `timings.json` still parses as `schema_version: 1` with the same `steps`
   keys (`[timing]` lines unchanged) — consumers (`get_pipeline`, viewer
   Pipeline panel) see no change.
2. `timings_detail.jsonl` appears next to it in the run output and every line
   validates against `events.schema.json` (v/seq/ts_ms/lang/name/status/scope,
   no per-node scopes, `name` in the manifest event list).
3. Coverage: at least one `file.diff` per paired file, `jdt.batch_parse`,
   `jdt.edges`, `jdt.syntax`, `jdt.assign_ids`, `stage.child` ×3,
   `components.*`, `viewer.diffs`.
4. Sum of stage durations ≤ `total_ms` (no double counting), and `dur_ns`
   monotonic where the language can provide it (`clock: wall` only for shell).
5. `DIFFMAGIC_INSTRUMENTATION=0` on the same revision pair produces no
   `timings_detail.jsonl` and byte-identical semantic outputs
   (`result.txt`, `rhs.json`/`lhs.json`, `diff_components.json`).
