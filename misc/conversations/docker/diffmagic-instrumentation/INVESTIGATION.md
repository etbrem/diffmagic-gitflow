# Diffmagic pipeline instrumentation — investigation and design

**Date:** 2026-12-15  
**Status:** Preliminary source review and design proposal. No instrumentation has been implemented or benchmarked.

## Objective
Expose enough internal timing and cardinality data to determine where Diffmagic spends time, identify pathological input-dependent behavior, distinguish CPU/algorithm costs from process/startup/I/O overhead, and diagnose failures or incomplete outputs.

The implementation preference is a patch overlay maintained in diffmagic-gitflow, not upstream forks. The overlay should be deterministic, revision-pinned, auditable and optional at build time.

## 1. Existing timing

### docker/entrypoint.sh
- now_ms() uses date +%s%3N (wall-clock epoch milliseconds).
- begin_step() records one current step name and start timestamp.
- end_step() records a completed step.
- record_step() appends JSONL to the temporary steps.jsonl and emits a [timing] log line.
- An EXIT trap calls write_timings() so partial results survive a failed run.
- write_timings() emits timings.json with schema_version 1, started_ms, finished_ms, total_ms and a flat steps array.
- Existing records contain name, started_ms, ended_ms, duration_ms and status.

The wrapper currently records top-level materialize, provenance and package intervals. The pipeline adds its own records to the same JSONL ledger.

### scripts/diffmagic-pipeline.sh
- run_timed() wraps a command and records elapsed wall-clock milliseconds.
- timing_add() appends to DIFFMAGIC_TIMINGS_FILE when configured; outside the Docker wrapper it is a no-op.
- The complete mvn -B -q exec:java invocation is currently one java timing record.
- Artifact staging is a separate stage timing record.

**Main gap:** Java's Maven execution includes Java/JDT processing and launches downstream Difftastic and Python scripts. They are not separate top-level records today. The current schema is flat, and current clocks are wall-clock rather than monotonic.

The timing code is useful and should be extended, not replaced casually. Before changing the schema, search all readers, tests, artifact consumers and viewer assumptions.

## 2. Pipeline boundaries

The source-level call graph already documented in the engineering workspace establishes these broad boundaries:

1. Main.java is the Java entry point, run from Diffmagic/diffmagicmaven.
2. Java/JDT reads Files/lhs/ and Files/rhs/, constructs syntax representations and writes lhs.json / rhs.json.
3. Java invokes ../../difftastic/diffmagic.sh.
4. The customized shell script enumerates LHS Java files and invokes the release difft executable for corresponding RHS files, appending output to result.txt.
5. Java invokes ../../diffmagic/novel_components.py, which reads the syntax JSON and Difftastic result and writes diff_components.json / diff_nodes.json.
6. Java invokes ../../diffmagic/precompute_diffs.py, which walks LHS/RHS files and writes precomputed_diffs.json.

The pinned sources and existing documentation:
- [Bitroix1/diffmagic at aa35f254](https://github.com/Bitroix1/diffmagic/tree/aa35f2546c879a247102c7b7365a818cab32f572).
- [Customized Difftastic at c83b188](https://github.com/peleghila/difftastic_for_diffmagic/tree/c83b1885c57b4fa3ff568e78a789f1ec072904dd).
- [Engineering workspace INSTALLATION.md](../../engineering/diffmagic-gitflow/INSTALLATION.md#actual-pipeline-call-graph-and-compatibility-constraints).

### Important boundary nuance
The Maven interval is not just AST parsing: it includes the entire Java main program and its child scripts. Timers only around shell commands improve attribution but do not reveal JDT parsing versus visitor/traversal costs.

The shell wrapper loops over LHS files, skips a file when the corresponding RHS path is absent, invokes difft --width 200 and appends the result. Existing engineering notes identify weak error propagation in this wrapper and Java subprocess execution. Instrumentation should record failures and output validation; it must not make a failed invocation appear successful.

## 3. Java/JDT instrumentation

### First-level timing boundaries to verify in source
Instrument real call sites in Main.java and subordinate classes, after exact method names and call nesting have been confirmed:
- LHS and RHS file discovery/enumeration.
- JDT parser configuration and environment setup.
- Batch ASTParser.createASTs() invocation.
- Per-compilation-unit callback work, if exposed by the implementation.
- Edge construction through EdgeAdder.
- Pattern matching through PatternMatchingVisitor.
- Syntax-tree construction through SyntaxVisitor.
- Node/edge ID assignment and map/list construction.
- Gson/JSON serialization and output writes for LHS/RHS.
- Launch and wait time for each downstream child process.

Do not assume these are independent sequential phases. JDT batch parsing may invoke callbacks, and visitors may be nested inside callbacks. Avoid double-counting or clearly label inclusive versus exclusive durations.

### Suggested counters
- Java files discovered and successfully parsed, separately by side.
- AST node count, if collectable without a second traversal.
- Parse problems/errors and unresolved bindings.
- Edge counts by actual edge category/type.
- Pattern-match attempts and successful matches by actual matcher/category.
- Syntax nodes emitted and output bytes.
- Child process count, exit code and elapsed time.

Binding-resolution failure and fallback counters are useful only if the exact code paths exist in the pinned source; verify before adding them.

### Measurement strategy
- Use System.nanoTime() for elapsed time.
- Aggregate repeated operations in memory; emit once per file or phase, not once per AST node or binding.
- Record side, relative path, operation, duration, counts and status.
- Use inclusive parent timers plus exclusive child timers only when accounting is explicit.
- Keep event output outside measured hot loops; avoid synchronous console logging during AST traversal.

## 4. Difftastic instrumentation

### Shell-level first pass
Instrument diffmagic.sh before Rust internals:
- Number of LHS Java files considered.
- Number skipped because RHS counterpart is absent.
- Number of difft processes started and failed.
- Per-file elapsed time and LHS/RHS byte sizes.
- Aggregate process startup + execution time.
- Total bytes of result.txt generated.

This separates process-launch overhead and workload skew. A small number of slow files can be identified without Rust events.

### Rust-level follow-up
Only after shell measurements identify a need, trace the exact Rust call graph and consider timers around:
- Input file reads.
- Language selection/detection.
- Tree-sitter parse for left and right inputs.
- Syntax representation / structural diff preparation.
- Core diff computation and matching.
- Hunk generation and output formatting.

These are conceptual boundaries, not verified function names. Do not write patches against guessed names. Rust elapsed time should use std::time::Instant; aggregate counters should be emitted to a separate structured diagnostics stream or stderr, not mixed into machine-readable diff output.

## 5. Python post-processing

### First-level boundaries
Instrument actual entry points and major functions in novel_components.py and precompute_diffs.py. Initial candidates:
- Input file loading and JSON/text parsing.
- Novel-edge filtering and diff-result parsing.
- Node/parent mapping construction.
- Connected-component discovery and component merging.
- Reachability computation.
- Diff-node/component serialization and output writes.
- Per-file textual diff generation and aggregation in precompute_diffs.py.

Earlier discussion suggested possible helpers named filter_novel_edges(), parse_diff_file_novels(), build_node_mappings(), find_connected_components() and compute_node_reachability(). **Their exact names and roles have not been verified against the pinned Python source.** Treat them only as search terms until the call graph is inspected; patch only actual functions.

### Suggested counters
- Input bytes, edge count, node count and unique identifiers.
- Counts after each filter/normalization stage.
- Number and size distribution of connected components.
- Reachability input sizes and visited-node counts, if naturally available.
- Number of files, lines and hunks processed.
- Output sizes and serialization duration.

Do not add an extra full traversal solely to count nodes/edges if counts can be accumulated during existing loops.

## 6. Event model and output compatibility

### Existing contract
timings.json is currently schema version 1 with a flat steps array. The temporary JSONL ledger is streamed into the run log and later aggregated into the artifact.

### Proposed extension
Prefer a backward-compatible schema version 1 extension initially, if consumers ignore unknown fields and accept additional step records. Otherwise introduce schema 2 with an explicit migration and update all readers/tests together.

Candidate record fields:
- name: stable operation identifier.
- component: java, difftastic, python or pipeline.
- parent_id / event_id: optional nesting/correlation.
- started_ms / ended_ms: wall-clock correlation timestamps.
- duration_ns or duration_ms: monotonic elapsed duration.
- status: ok, failed or skipped.
- side: lhs, rhs or both.
- file: sanitized relative path.
- metrics: bounded numeric counters and sizes.

Use monotonic time for duration and wall-clock timestamps only for correlation. Define whether parent durations are inclusive; do not sum nested inclusive durations as if disjoint. A flat event list with parent IDs may be easier to stream than nested JSON.

### Logging and overhead
- Aggregate counters and emit at phase/file boundaries.
- Do not emit per AST node, edge or graph traversal step.
- Prefer one event per file or logical operation; cap or sample detailed events for very large repositories.
- Write diagnostics to stderr or a dedicated JSONL file; never contaminate result.txt, JSON outputs or Difftastic stdout.
- Avoid allowing diagnostics I/O to break semantic processing unless strict diagnostics mode is enabled.

## 7. Patch-overlay design

Proposed layout (names provisional):

    instrumentation/
      README.md
      manifest.json
      patches/java/
      patches/difftastic/
      patches/python/
      scripts/apply-patches.sh
      scripts/validate-patches.sh
      tests/

For each patch, record upstream repository URL and exact source SHA, patch ID/path/hash, target source files, event names, purpose, build/test command and expected overhead.

The patch runner must:
1. Verify the source revision before applying patches.
2. Apply patches in deterministic order.
3. Fail the build on any rejected or partially applied patch.
4. Avoid fuzzy/three-way fallback silently.
5. Validate the resulting diff against an allowlist of expected paths.

### Build integration
Current Docker builder sequence (recheck before implementation):
1. Fetch exact customized Difftastic commit and build with Cargo.
2. Fetch exact Java/Python commit, copy the repository POM into its Maven module, build Maven products.
3. Download diffmagic.sh, novel_components.py and precompute_diffs.py at pinned revisions.
4. Copy only compiled/runtime products into the final image.

Patch insertion points:
- Java patches after checkout and before Maven compilation.
- Rust patches after checkout and before cargo build.
- Python/shell patches after exact-revision downloads and before copying into runtime payload.
- Add instrumentation manifest/hash to build cache keys and image provenance.

The current Dockerfile builds directly from fetched sources. The GitHub Actions installation workflow may have a separate source-build/cache path. Audit it before claiming both paths are equivalent; either apply the same patches and include their hash in cache keys, or label that build uninstrumented.

Prefer an explicit build option such as DIFFMAGIC_INSTRUMENTATION=on|off. Decide deliberately whether the default is instrumented or uninstrumented. Do not ship source/build trees in the runtime image solely to support instrumentation.

## 8. Validation plan

### Source and patch validation
- Verify exact upstream SHAs before applying patches.
- Apply every patch to a clean checkout; ensure no unexpected paths change.
- Compile Java and Rust; run Python syntax/import checks.
- Test event serialization, timing aggregation, missing/invalid manifest, wrong SHA, patch conflict and partial patch failure.
- Verify semantic outputs remain byte-identical where deterministic, otherwise compare parsed structures and explain expected diagnostics/timing differences.

### Runtime comparison
Use identical source repository, before/after commits, toolchain, container resources and cache state for baseline and instrumented runs.

Candidate fixtures from prior project work:
- Apache Camel and Maven were previously identified as slow/problematic workloads.
- Kafka and junit4 have prior Docker E2E evidence and are useful smoke/regression fixtures.

These are historical observations, not fresh measurements for this effort. Re-run only with explicit authorization.

Compare total wall time, per-stage time, CPU time, peak RSS, per-file Difftastic duration distributions, Java phase durations, Python phase durations, graph cardinalities, output sizes, semantic equivalence and instrumentation overhead. Separate cold/warm caches and host noise.

### Reporting
Produce a compact report with pipeline waterfall, inclusive/exclusive accounting, top slow files/operations, stage input/output cardinalities, failures/skips/missing outputs, instrumentation overhead and provenance (source SHAs, patch hashes, image digest, workload SHAs and toolchain versions).

## 9. Open questions
1. Should instrumentation be enabled by default in the Docker image, opt-in via build arg, or shipped as a separate instrumented image?
2. Which GitHub Actions installation/cache paths remain active and must receive the same overlay?
3. Do viewers/API clients parse timings.json strictly, or can schema v1 accept additional records/fields?
4. Should detailed events be embedded in timings.json, stored as timings.jsonl, or both?
5. What per-file detail volume is acceptable, and should there be a configurable event cap?
6. Should timing events include per-side AST callbacks or only aggregate JDT batch parsing plus visitor work?
7. Which prior Camel/Maven revisions are canonical reproducible stress fixtures?
8. Should the first patch set be Java-only, with shell/Python follow-ups, or land all layers together?

## 10. Current recommendation
1. Complete a precise source-level call-graph audit; do not patch guessed function names.
2. Specify event names, inclusive/exclusive accounting, counters and compatibility.
3. Implement and test the fail-closed patch overlay and source/patch manifest.
4. Instrument Java/JDT first because Maven currently hides nearly the entire pipeline.
5. Add per-file shell timing around Difftastic invocations.
6. Instrument Python post-processing.
7. Add Rust internals only if per-file measurements show shell-level timing cannot localize the bottleneck.
8. Compare instrumented and baseline runs and measure overhead before optimizing.

No instrumentation changes or runtime experiments have been performed as of this document's date.
