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
| P-001 | difftastic | `diffmagic.sh` | `file.diff`, `result.reset` | planned |
| P-002 | java | `Main.java` | `jdt.batch_parse`, `jdt.edges`, `jdt.syntax`, `jdt.assign_ids`, `jdt.serialize`, `stage.child` | planned |
| P-003 | java | `SyntaxVisitor.java`, `EdgeAdder.java` | per-file counters only (no per-node lines) | planned |
| P-004 | difftastic | `src/main.rs` | `json.read`, `json.parse`, `json.rebuild`, `tsp.parse`, `match.*`, `output.*` | planned |
| P-005 | java | `novel_components.py` | `json.load`, `result.parse`, `components.build`, `components.report` | planned |
| P-006 | java | `precompute_diffs.py` | `viewer.diffs` (accumulated, per file) | planned |

Instrumentation is **on by default** (`DIFFMAGIC_INSTRUMENTATION=1`), the detail
stream is a separate artifact (`timings_detail.jsonl`), and `timings.json` keeps
`schema_version: 1` with its existing `steps` untouched, so current consumers
(`api_service._timing_block`, Pipeline panel, MCP `get_pipeline`) are unaffected.

## Still open before patches are authored

- P-001 overhead budget: `date +%s%3N` twice per file ≈ 2–4 ms/file; for 1k files
  that is seconds. Decide: aggregate per-file durations in-memory in the script
  and emit one `file.diff` record per file only when `DIFFMAGIC_INSTRUMENTATION=detail`,
  or always (default "on" = aggregates only)? Proposal: default writes per-file
  records; `=summary` writes only the aggregate.
- Where the detail stream lands: `<work>/timings_detail.jsonl` → copied next to
  `timings.json` in the run output, absent from the artifact manifest unless the
  manifest is extended (additive only).
- Rust `Instant` vs `SystemTime`: use `Instant` for all durations, wall clock
  once per record for correlation.
