# Instrumentation overlay for the Diffmagic pipeline (LIN-12)

Fine-grained timing for the JDT producer, the difftastic matcher and the Python
report stages, applied as a **fail-closed patch overlay** to the pinned upstream
revisions. No forks, no upstream edits, no semantic changes.

- On by default: `DIFFMAGIC_INSTRUMENTATION` defaults to `1`; build with
  `--build-arg INSTRUMENTATION=off` to get an unpatched image.
- All languages in one change set (shell, Java, Rust, Python) — operator decision.
- Existing contract kept: `timings.json` stays `schema_version: 1` with its
  `steps` unchanged. Detailed events go to a separate artifact
  (`timings_detail.jsonl`) so the Pipeline panel and `get_pipeline` do not flood.

## Layout

```
instrumentation/
  manifest.json        pins, patch order, allowlists, event names
  AUDIT.md             phase 1 call-graph audit at the pinned revisions
  events.schema.json   contract for one timings_detail.jsonl line
  patches/             P-001..P-009 .patch files, all ready
  scripts/
    apply-patches.sh       verify pins -> git apply --check -> apply, fail closed
    validate-patches.py    static validation of manifest + patch files
  tests/
    test-patch-tooling.sh  offline fixtures: apply, bad pin, reject, bad path
```

## How a build uses it

```bash
# inside the builder, after each tree is checked out at its pinned SHA and
# before cargo build / mvn package / file install
instrumentation/scripts/apply-patches.sh \
  --tree java=/build/Diffmagic/diffmagic \
  --tree difftastic=/build/Diffmagic/difftastic_for_diffmagic \
  --require-ready
```

`apply-patches.sh` reads `manifest.json`, validates every patch statically
(`validate-patches.py`), then for each patch in order:

1. the tree exists and `git rev-parse HEAD` equals the pinned revision — else
   exit non-zero, nothing is applied;
2. the patch file's sha256 equals the manifest value;
3. `git apply --check` (no fuzz, no 3-way) — else exit non-zero;
4. `git apply`, then verify no *new* `*.rej` appeared (the pinned difftastic
   tree ships some under `vendored_parsers/`) and that the paths this patch
   changed are exactly the ones it names (changes left by earlier patches in
   the same tree are ignored).

`--dry-run` stops after `--check`; `--verify-only` runs steps 1–2 only;
`--allow-planned` (default) skips entries whose `status` is not `ready`,
`--require-ready` fails instead. Docker wiring uses `--require-ready`.

## Event contract (v1)

One JSON object per line, appended by any language. See `events.schema.json`.

```json
{"v":1,"seq":12,"ts_ms":1765900000123,"dur_ns":412000,"lang":"shell",
 "name":"file.diff","status":"ok","scope":{"kind":"file","path":"src/A.java"},
 "attrs":{"exit_code":0,"result_bytes":8123}}
```

Rules:

- `dur_ns` is a monotonic duration (`System.nanoTime`, `Instant`, `perf_counter`,
  or `date +%s%3N` difference for shell, which is wall clock — flagged with
  `"clock":"wall"` in `attrs`);
- `seq` is per writer process (monotonic inside it); writers append to the
  shared sink without a lock, so a reader orders across writers by `ts_ms`
  (ties within the same millisecond are unordered);
- `ts_ms` is wall clock, correlation only;
- per-node events are forbidden; only per-file and per-stage records, with
  counters (`nodes`, `edges`, `atoms`, `bytes`) in `attrs`;
- `name` must come from `manifest.json` → `events`;
- a writer must tolerate a missing/read-only detail path and never fail the run
  because of instrumentation.

Detail sink: `DIFFMAGIC_TIMINGS_DETAIL` (default `<work>/timings_detail.jsonl`,
falling back to `timings_detail.jsonl` beside `DIFFMAGIC_TIMINGS_FILE`).
The run wrapper copies it next to `timings.json` in the run output; it is not
added to the artifact manifest.

Mode values: `0`/`off` writes nothing, `1`/`detail` writes every event,
`summary` keeps stage- and run-scoped events and drops the per-file ones
(P-001 per-file `file.diff`, P-002 per-file `jdt.edges`/`jdt.syntax`,
P-006 per-file `viewer.diffs`).

## Patches in this change set

| id | tree | file(s) | events |
| --- | --- | --- | --- |
| P-001 | difftastic | `diffmagic.sh` | `result.reset`, `file.diff` (per file + run summary) |
| P-002 | java | `Main.java` | `jdt.batch_parse`, `jdt.edges`, `jdt.syntax`, `jdt.assign_ids`, `jdt.serialize`, `stage.child`, `java.steps` (run summary) |
| P-003 | java | `SyntaxVisitor.java`, `EdgeAdder.java` | counters only, consumed by P-002 |
| P-004 | difftastic | `src/main.rs` | `difft.process`, `tsp.parse`, `json.read`/`json.parse`/`json.rebuild`, `match.*`, `output.*` |
| P-005 | java | `novel_components.py` | `json.load`, `result.parse`, `components.build`, `components.report` |
| P-006 | java | `precompute_diffs.py` | `viewer.diffs` |
| P-009 | java | `Main.java`, `novel_components.py` | trace logging on stdout / `log.txt` (no new schema events) |

P-009 ports the timestamped trace logging (`logWithTimestamp` in `Main.java`,
`_trace` in `novel_components.py`) from the fork commit `221888f3`. It emits no
`timings_detail.jsonl` events; it is gated at runtime by
`DIFFMAGIC_INSTRUMENTATION` (`0`/`off` makes both helpers no-ops, unset defaults
to on), belt-and-braces with the build-time `INSTRUMENTATION=off` path.

Every patch is fail-open: if the sink is unset or unwritable, if the mode is
`0`, or if the emitter itself throws, the run continues exactly as before.

## Tests

Offline only, no upstream build, no network:

```bash
instrumentation/tests/test-patch-tooling.sh
```

Creates throwaway git repos and fixture patches, then asserts: clean apply,
wrong revision, wrong sha256, path outside the allowlist, a patch that does not
apply, and a partial-apply attempt leaves no `*.rej`.

Against a run output directory (needs `jsonschema`):

```bash
instrumentation/tests/validate-detail.py data/<run_id>
instrumentation/tests/validate-detail.py data/<run_id> --expect-none   # INSTRUMENTATION=0
```

## Phase status

- Phase 0 (skeleton): this tree.
- Phase 1 (audit): `AUDIT.md`, call sites named at the pins.
- Phase 2 (patches, event contract, all languages): P-001, P-002, P-003,
  P-004, P-005, P-006, P-007, P-008 and P-009 (trace logging) authored,
  `ready` in the manifest, gated by
  `validate-patches.py` + `apply-patches.sh` and smoke-tested for the shell and
  Python parts (no JDK here; Java patches are verified by `git apply` only and
  need the cloud build). P-004 (Rust) compiles in the image build.
- Phase 3 (Docker wiring): `docker/Dockerfile` copies `instrumentation/` into the
  builder and runs `apply-patches.sh --require-ready` between the pinned
  checkout and `cargo build` / `mvn package`; `ARG INSTRUMENTATION=on` (off =
  pristine image), exposed as `./install.sh --instrumentation off` and
  `DIFFMAGIC_INSTRUMENTATION_BUILD` in compose. `entrypoint.sh` copies the sink
  to `timings_detail.jsonl` next to `timings.json`.
- Phase 4 (tests): `instrumentation/tests/validate-detail.py RUN_DIR` checks a
  real run against this contract (see the phase-4 section in `AUDIT.md`).
