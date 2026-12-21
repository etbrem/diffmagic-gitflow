# P-009 logging — execution plan

Status: S0-S4 done (S1-S4 in phase P1, 2026-12-21); S5-S7 done at the approved gates G1-G3
(2026-12-21, E-007..E-009: image built, serve deployed + smoke, 20-commit benchmark 15/20 done);
S8 docs updated, PR/publish still needs I B. Owner: diffmagicbot / coding agent. Linear issue: [LIN-35](https://linear.app/linear-personal34/issue/LIN-35/p-008-add-timestamped-trace-logging-as-instrumentation-patch-on-pinned) (title predates the P-009 id correction).

## 1. Objective
Ship the timestamped trace logging from `Bitroix1/diffmagic@221888f3` as instrumentation patch
**P-009** in the diffmagic-gitflow overlay, on top of the pinned upstream `aa35f254`, and provide a
rebuilt instrumented image whose runs contain full trace logs in the job log, `log.txt` and the viewer.

Success means:
1. `instrumentation/manifest.json` lists `P-009` = `patches/P-009-logging.patch` (tree `java`,
   revision `aa35f254...`, status `ready`) and `validate-patches.py --require-ready` passes.
2. `apply-patches.sh --dry-run` applies P-001..P-009 cleanly to fresh pinned trees.
3. An image built with `INSTRUMENTATION=on` runs a commit end-to-end with trace lines present and
   artifact outputs (`lhs.json`, `rhs.json`, `result.txt`, component JSONs, timings) semantically
   identical to a baseline run with instrumentation off.
4. `DIFFMAGIC_INSTRUMENTATION=off` (and the unpatched `INSTRUMENTATION=off` build) produce no trace
   lines and unchanged behavior.
5. Viewer displays the full log, not a truncated subset.

## 2. Scope and non-goals
In scope: `instrumentation/patches/P-009-logging.patch`, `instrumentation/manifest.json`,
`instrumentation/tests/` (targeted checks), `instrumentation/README.md`,
`misc/conversations/docker/diffmagic-docker/LIN-19.md` (only if it needs an id note), Docker
build/redeploy on approval, benchmark rerun on approval.

Out of scope: upstream repos (no push, no fork, no cherry-pick), matcher/JDT algorithm changes,
`result.txt` semantics, `id`/`uniqueId` assignment, changing the schema-v1 `timings.json` contract,
removing or renumbering P-001..P-008, PR merge/release without I B.

## 3. Current state and constraints

### Repository
- Repo `etbrem/diffmagic-gitflow` (GitHub), worktree `/workspace/diffmagic/work/agent-interface`,
  `origin/main` = `6d052b5` (Merge PR #48). Local `main` at `4ad09e8` with uncommitted
  `docker/api_service.py` (+11/-6) and untracked `work/` — preserve, do not touch.
- This plan's docs live on branch `docs/diffmagic-logging-workspace` (worktree
  `/workspace/diffmagic/work/p009-logging-docs`), based on `6d052b5`.
- Instrumentation overlay on main: `instrumentation/` with manifest schema v1, 8 patch entries
  P-001..P-008, patch files P-001..P-008 (P-007 has java and difftastic files), scripts `apply-patches.sh`,
  `validate-patches.py`, tests `test-patch-tooling.sh`, `validate-detail.py`,
  `test-p007-consumer-paths.sh`.

### Pins and allowed paths (manifest)
- java: `Bitroix1/diffmagic` @ `aa35f2546c879a247102c7b7365a818cab32f572`
- difftastic: `peleghila/difftastic_for_diffmagic` @ `c83b1885c57b4fa3ff568e78a789f1ec072904dd`
- `Dockerfile` ARGs `JAVA_SHA`, `DIFFTASTIC_SHA`, `INSTRUMENTATION=on` default
  (`off` = pristine, apply-patches skipped). Fail-closed `apply-patches.sh --require-ready` runs in the
  builder stage.
- Manifest entry `P-002` patch `P-002-java-main-phases.patch`; `P-005` `P-005-novel-components-events.patch`;
  `P-006` `P-006-precompute-diffs-events.patch`; `P-007` `P-007-java-files-dir.patch`;
  **`P-008`** `P-007-difftastic-files-dir.patch` (tree difftastic) and stays there (I B). `P-009` is
  the next free id, for logging.

### Logging source (`221888f3`)
Verified in `/tmp/dm-logging` (single-commit fetch of fork origin `Bitroix1/diffmagic`, author
`anonymous`, 2026-12-21 15:27:39 +0200):
- `diffmagicmaven/src/main/java/Main.java`: imports `LocalDateTime`/`DateTimeFormatter`,
  `LOG_TIME_FORMAT = "yyyy-MM-dd HH:mm:ss.SSS"`, `logWithTimestamp(String)` formatting
  `[<ts> <File>:<line>] <message>` via `StackWalker`; calls around `main: start/end`,
  `executeScript: start/end - <type>`, `getAllJavaFiles: start/end - <dir>` (incl. 0-files branches),
  `processFiles: start/end`, `assignDFSIds: start/end`.
- `novel_components.py`: `_trace(msg)` with `inspect` lineno + timestamp
  (`[<ts>] [novel_components.py:<line>] <msg>`, flush=True), ~20 calls (parse_diff_*,
  filter_novel_edges, create_diff_nodes, create_diff_components, `__main__` phases).
- `Main.java` also contains three exclamation-only `//` marker comments (lines 91, 160, 163) —
  temporary markers, no runtime effect; dropped from the port (D-003).
- `precompute_diffs.py`: no logging changes found (`logWithTimestamp`/`_trace` absent).
- `EdgeAdder.java`, `PatternMatchingVisitor.java`, `pom.xml`, `.gitignore`: existing prints/config;
  need a byte-level diff against `aa35f254` in S1 to confirm no hidden behavioral change.

### Why logging failed on the deployed image
Image `localhost/factory/diffmagic:local` (`fbdee5b55f65`, built from fork `221888f3` with
`INSTRUMENTATION=off`) ran 20/20 rerun jobs into failure: `Main.java:21` `BASE_DIR` resolves to
`../../difftastic/Files/lhs` (legacy dir, empty), `getAllJavaFiles` reports 0 files,
`IndexOutOfBoundsException` at `Main.java:328`, `lhs.json`/`rhs.json` missing (`run.Yi8Gz6`,
`run.tA5FrX`; log `.jobs/60263f3cc136.log`). Root cause is structural: `entrypoint.sh` creates
per-run `workspace/run.XXXXXX/Files/{lhs,rhs}` and exports `FILES_DIR`/`DIFFMAGIC_FILES_DIR`, which
only P-007/P-008 (`java-files-dir`, `difftastic-files-dir`) make `Main.java`/`diffmagic.sh` honor;
those patches are absent when `INSTRUMENTATION=off`. So the P-009 image must be built with
instrumentation on (P-007/P-008 FILES_DIR + P-009 logging), not from the fork.

### Operational constraints
- Do not build/compile/install/run project code on this box unless I B asks; git, read-only
  inspection, text edits and `bash -n` are fine. Compile/build happens via podman
  (`layers=false` due to low disk) at the approval gate, with `admin` for privileged shell
  (`/home/box/.local/bin/admin ssh ubuntu@vps-1`, never root).
- Live service: podman container `diffmagic-serve` (`127.0.0.1:18080`, MCP `127.0.0.1:18081`),
  deployed from factory script; restart/deploy needs approval.
- `commits.csv` = `/workspace/diffmagic/work/bench-csv/commits.csv` (20 commits); old run dirs were
  deleted, hashes preserved in `saved-run-hashes.txt`.
- Rate limit observed: ~6 runs/min burst 3 → 429; resubmission backs off 30 s.

## 4. Design decisions

- **D-001 (accepted, corrected 2026-12-21):** logging is **P-009**, implemented as an
  instrumentation patch on the pinned upstream tree, not a rebase/fork.
- **D-002 (superseded):** an earlier proposal renumbered difftastic `FILES_DIR` `P-008` → `P-007b`
  to free P-008. I B decided P-008 stays as it was; logging takes P-009. No renumbering.
- **D-003 (accepted):** drop the three exclamation-only `//` marker comments (lines 91, 160, 163)
  from the P-009 patch; keep all functional trace calls and their wording.
- **D-004 (proposed):** runtime gating inside P-009: read `DIFFMAGIC_INSTRUMENTATION`; when unset
  default on; when `0`/`off` make `logWithTimestamp` and `_trace` no-ops. Belt-and-braces with
  the build-time `INSTRUMENTATION=off` unpatched path.
- **D-005 (proposed):** `logWithTimestamp` output goes to the existing stdout (as in the fork), so
  the job log and `Main`'s captured `log.txt` include it; `_trace` prints to stdout with flush.
  Confirm in S3 that Main's `PrintStream` capture does not recurse or truncate (trace print uses
  the captured stream if `System.out` is swapped — check `originalOut` semantics).
- **D-006 (proposed):** patch generated against post-P-001..P-008-java java tree, so P-009 applies
  last for `Main.java` and `novel_components.py`.
- **D-007 (accepted at plan level 2026-12-21, flagged to I B):** S1 also found nine
  exclamation-only `#!!!` marker comments in `novel_components.py` (1002, 1004, 1006, 1061, 1066,
  1089, 1095, 1098, 1101) with no runtime effect. Drop them from the P-009 patch too, by the same
  rationale as D-003: temporary markers, no runtime effect, keep all functional trace calls.

## 5. Phases and stages

### Phase 0 — planning (this task)
- S0 docs/workspace + Linear issue. **Owner:** diffmagicbot. **Status:** done in this task.
  Deliverables: `misc/conversations/docker/diffmagic-logging/{README,PLAN,PROGRESS,INDEX,EVIDENCE}.md`,
  `NEXT_PROMPT`, Linear issue in Diffmagic project. Acceptance: files committed on
  `docs/diffmagic-logging-workspace`; issue created and linked in README/PLAN.

### Phase 1 — patch authoring (local, no build)

T3 execution mapping: phase thread **P1** (`tmp-lin35-p1`, instance `pi-optchat-temp`) owns S1-S4;
each stage runs as a `delegate_task` child inside it (stage agents do the jobs, never spawn agents).
S5-S7 stay at the approval gates below; S8 is reviewed by main.
- **S1 — Extract and classify the logging delta** (read-only, local; owner: agent/Cursor or
  diffmagicbot). Prereqs: network fetch permitted for read-only git. Scope: fetch
  `aa35f2546c879a247102c7b7365a818cab32f572` from `Bitroix1/diffmagic` and `8e49b67`/`221888f3`
  as needed into a temp dir; produce a file-by-file diff `221888f3` vs `aa35f254` for the allowlisted
  java paths. Deliverable: EVIDENCE entry listing every changed file and hunk category; confirm no
  non-logging behavior changes. Acceptance: `git diff --stat` and hunk classification recorded;
  `precompute_diffs.py`, `pom.xml`, `EdgeAdder.java`, `PatternMatchingVisitor.java` either identical
  or changes explained. Stop if fork base differs from `aa35f254` (report exact base/merge-base).
- **S2 — Confirm id allocation** (local edit; owner: agent). Prereqs: none. Status: done in P1
  (re-confirmed 2026-12-21; acceptance output in EVIDENCE E-006). Scope: verify
  `instrumentation/manifest.json` keeps `P-008` = `patches/P-007-difftastic-files-dir.patch` and that
  `P-009` is unused; no renumbering (I B decision). Deliverable: EVIDENCE note. Acceptance:
  `python3 instrumentation/scripts/validate-patches.py --require-ready` exit 0.
- **S3 — Author `P-009-logging.patch`** (local edit; owner: agent). Prereqs: S1, S2.
  Scope: materialize `aa35f254` java files into a temp dir, apply existing P-002/P-003/P-005/P-007-java
  patches (via `apply-patches.sh --dry-run` plan or `git apply` in temp), port the `logWithTimestamp`
  and `_trace` hunks plus D-004 gating, drop the exclamation-only marker comments (D-003), generate unified diff limited
  to `diffmagicmaven/src/main/java/Main.java` and `novel_components.py`
  (`diffmagicmaven/src/main/java/` and `novel_components.py` are allowlisted).
  Add manifest entry:
  `{"id":"P-009","tree":"java","status":"ready","patch":"patches/P-009-logging.patch","sha256":"<64hex>","revision":"aa35f254..."}`
  after P-008; update `instrumentation/README.md` patch list and events/flag docs (trace logs are
  not new schema events; note stdout/log behavior). Deliverable: patch file + manifest + docs.
  Acceptance: `validate-patches.py --require-ready` exit 0 (allowlist, sha256, no binary/mode/rename);
  `apply-patches.sh --dry-run` plan shows P-001..P-009 ready; applying P-001..P-009 to a fresh
  `aa35f254` tree exits 0. Do not compile.
- **S4 — Static checks and tests** (local; owner: agent). Prereqs: S3. Scope: run
  `instrumentation/tests/test-patch-tooling.sh`, `test-p007-consumer-paths.sh`, any new static test
  asserting P-009 patch content (presence of fatal-free logging calls, flag gating strings, absence
  of the exclamation-only marker comments) without building Java. Deliverable: EVIDENCE with exact
  commands/exit codes.
  Acceptance: all static tests pass; any new test documented. Stop if tests need compilation on this
  box — defer to S5 build environment.

### Phase 2 — build and deploy (approval gates)
- **S5 — Build instrumented image** (APPROVAL REQUIRED: podman build on vps-1, `layers=false`,
  low disk). Prereqs: S4 + I B approval. Scope: build `localhost/factory/diffmagic:local` (or new
  tag) with `INSTRUMENTATION=on` (default) from merged/target commit via factory/podman flow;
  capture build log showing `apply-patches.sh --require-ready` applied P-001..P-009 and Maven build
  success; record image digest and provenance labels (`diffmagic.java.sha=aa35f254...`,
  `diffmagic.difftastic.sha=c83b1885...`). Acceptance: build exit 0, image digest recorded,
  container starts. Stop on patch-apply failure or disk pressure; do not free space destructively.
- **S6 — Deploy serve + smoke test** (APPROVAL REQUIRED: restart `diffmagic-serve`/factory up).
  Prereqs: S5. Scope: deploy new image to `:18080`; run 1 small public-repo commit; verify:
  trace lines (`[<ts> <File>:<line>] ...` and `[<ts>] [novel_components.py:<line>] ...`) in job log,
  `log.txt`, and viewer full log; `lhs.json`/`rhs.json`/`result.txt`/components produced; compare
  artifact JSON against a baseline run of same commit with `DIFFMAGIC_INSTRUMENTATION=off` (or
  prior artifact) ignoring timestamps/timings; run one job with `DIFFMAGIC_INSTRUMENTATION=0` to
  confirm no trace lines. Acceptance: smoke passes, evidence recorded. Stop on any 0-files /
  `IndexOutOfBounds` failure (indicates P-007/P-008 not applied).

### Phase 3 — benchmark and close-out (approval gate for live reruns)
- **S7 — Rerun 20-commit benchmark** (APPROVAL REQUIRED: live service load, network).
  Prereqs: S6. Use `rerun.py`/`commits.csv` with 429 backoff (30 s); record per-run status, timing,
  log presence; compare against the failed 20/20 baseline and the 2-commit API-vs-git timings
  (`artemis` api 72.27 s vs git 7.93 s; `camel` api timeout). Acceptance: results table in EVIDENCE,
  failure causes categorized. No causal claims beyond measured runs.
- **S8 — Review/finalize docs** (owner: agent + I B review). Update `PROGRESS.md`, `EVIDENCE.md`,
  `NEXT_PROMPT`, `instrumentation/README.md`; open PR for the branch when authorized; merge/publish
  only with I B. Optional follow-up (separate conversation): upstream logging into public repos /
  removing the overlay patch once upstream carries it.

## 6. Dependency graph
```
S0 (done)
 └─> S1 ─┐
S2 ──────┴─> S3 ─> S4 ─> [gate] S5 ─> [gate] S6 ─> [gate] S7 ─> S8
```
- S1 and S2 are independent; S2 confirms ids, S1 read-only temp fetch.
- S3 owns shared files (`Main.java`/`novel_components.py` inside the patch, manifest, README);
  serialize manifest edits after S2.
- Max safe concurrency: 2 (S1 read-only parallel with S2 check).
- Integration owner: S3 author; final diff review at S8.

## 7. Verification and approval gates
Local/offline (no approval needed, within box rules): git fetch/diff in temp dirs, text edits,
`python3 validate-patches.py --require-ready`, `apply-patches.sh --dry-run` / temp `git apply`,
`bash -n`, static instrumentation tests that do not compile project code.

Approval required (ask I B, state exact command/impact):
- **G1 (S5):** podman image build with network (Maven/Rust deps, GitHub fetch), CPU/disk use,
  low-disk `layers=false`.
- **G2 (S6):** restart/deploy `diffmagic-serve` on vps-1 podman, local port 18080/18081.
- **G3 (S7):** resubmit 20 benchmark runs (network to github.com, service load; backoff to respect
  rate limits).
- Any push/PR creation: allowed as docs/PR when I B asks (branch already local); merge/release never
  without I B.

## 8. Risks and stop conditions
- **Patch context drift:** P-002/P-005/P-007-java modify the same files/methods as logging; P-009 must
  be generated against the post-patch tree and ordered last. Stop if `git apply --check` fails.
- **Output/log capture interaction:** `Main.java` captures stdout into `logBuffer`; trace output
  could bloat `log.txt` or interact with the capture stream. Verify in S6 and check `viewer` full-log
  path; if truncated, open a viewer fix (separate from P-009) instead of weakening logs.
- **Log volume:** `_trace` is phase-level (~20 lines), not per-node; check log size on a large repo.
- **ID collision:** the validator requires unique ids; P-008 is taken by difftastic `FILES_DIR`, so
  the logging entry must be P-009 and the patch file `P-009-logging.patch`.
- **Fork provenance:** fork commit `221888f3` is a single shallow commit by `anonymous`; confirm its
  base is exactly `aa35f254` and no unrelated files changed before porting.
- **Disk:** low disk on vps-1; build with `layers=false`; no extra images kept without approval.
- **Rate limit / timeouts:** 20-run rerun hits 429 and long runs (camel API timeout 900 s);
  throttle, record failures as failures.

## 9. Final handoff
At completion: changed files list, manifest sha256 of P-009, branch/commit ids, build digest and
provenance, exact commands + exit codes for checks, smoke/benchmark evidence paths, remaining risks
and next recommended action (upstream logging or viewer log follow-up).
