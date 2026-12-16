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
  patches/             the .patch files (added in the patch phase)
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
4. `git apply`, then verify no `*.rej` appeared and the working tree is still
   the pinned HEAD plus only allowlisted paths.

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
- `ts_ms` is wall clock, correlation only;
- per-node events are forbidden; only per-file and per-stage records, with
  counters (`nodes`, `edges`, `atoms`, `bytes`) in `attrs`;
- `name` must come from `manifest.json` → `events`;
- a writer must tolerate a missing/read-only detail path and never fail the run
  because of instrumentation.

Detail sink: `DIFFMAGIC_TIMINGS_DETAIL` (default `<work>/timings_detail.jsonl`).
The run wrapper copies it next to `timings.json` in the run output; it is not
added to the artifact manifest.

## Tests

Offline only, no upstream build, no network:

```bash
instrumentation/tests/test-patch-tooling.sh
```

Creates throwaway git repos and fixture patches, then asserts: clean apply,
wrong revision, wrong sha256, path outside the allowlist, a patch that does not
apply, and a partial-apply attempt leaves no `*.rej`.

## Phase status

- Phase 0 (skeleton): this tree.
- Phase 1 (audit): `AUDIT.md`, call sites named at the pins.
- Phase 2 (patches, event contract, all languages): next, after review.
- Phase 3 (Docker wiring + build cache key + provenance).
- Phase 4 (tests: bad pin/bad patch/partial apply/schema compatibility,
  baseline vs instrumented run) — baseline runs need explicit authorization.
