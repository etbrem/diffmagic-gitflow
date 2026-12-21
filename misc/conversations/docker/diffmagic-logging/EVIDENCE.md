# EVIDENCE

Facts verified by direct inspection or recorded tool output. Dates in local box time.

## E-001 — logging commit content (verified 2026-12-21)
Commands (in `/tmp/dm-logging`, shallow fetch of `https://github.com/Bitroix1/diffmagic.git`):
- `git log -1 --format='%H %P %an %ad %s'` → `221888f3ce01a2cd11d11d8125981285007735d3`, single
  shallow commit on origin, author `anonymous`, 2026-12-21 15:27:39 +0200, message
  "Add timestamped trace logging to Main and novel_components."
- `Main.java` (479 lines): `LOG_TIME_FORMAT` (`yyyy-MM-dd HH:mm:ss.SSS`), `logWithTimestamp`
  (StackWalker `File:line`), calls at lines 71, 177, 223, 255, 275, 280, 286, 293, 307, 321, 425,
  435, 476; three exclamation-only `//` marker comments at lines 91, 160, 163 (to be dropped from
  the port, D-003). `BASE_DIR` at line 21 is legacy `../../difftastic/Files/`.
- `novel_components.py` (1102 lines): `_trace(msg)` at line 10-13 using `inspect` + `datetime`,
  20 `_trace` call sites (parse_diff_file_novels/unchangeds, filter_novel_edges, create_diff_nodes,
  create_diff_components, `__main__` phases). No `logWithTimestamp`.
- `precompute_diffs.py` (386 lines): no logging helper / `_trace` / timestamp changes observed.
- `EdgeAdder.java`, `PatternMatchingVisitor.java`, `pom.xml`, `.gitignore` present in fork tree;
  logging-specific calls only confirmed in `Main.java` and `novel_components.py` (S1 must still
  byte-diff against pinned `aa35f254`).
- `git fetch --depth=1 origin aa35f254` failed ("couldn't find remote ref aa35f254"); must fetch by
  full 40-hex sha `aa35f2546c879a247102c7b7365a818cab32f572` (or via commit URL/tarball) in S1.

## E-002 — instrumentation manifest ids (verified 2026-12-21, `agent-interface` @ `6d052b5`)
- `instrumentation/manifest.json` patches in order:
  P-001 difftastic `patches/P-001-difftastic-per-file.patch` ready;
  P-002 java `P-002-java-main-phases.patch`; P-003 java visitor; P-004 difftastic Rust;
  P-005 java `P-005-novel-components-events.patch`; P-006 java `P-006-precompute-diffs-events.patch`;
  P-007 java `P-007-java-files-dir.patch`; P-008 difftastic `P-007-difftastic-files-dir.patch`.
  P-008 keeps that entry (I B, 2026-12-21); logging takes P-009.
- `validate-patches.py` checks schema_version 1, env flag, events, pins (40-hex), unique patch ids,
  patch allowlist and 64-hex sha256, forbids binary/mode/rename/submodule lines; has `--plan` and
  `--require-ready`.
- References to P-008: `instrumentation/tests/test-p007-consumer-paths.sh` lines 2 and 187
  (comments), `misc/conversations/docker/diffmagic-docker/LIN-19.md` line 50 ("P-001–P-008 unchanged").
- `Dockerfile` ARGs: `DIFFTASTIC_SHA=c83b1885...`, `JAVA_SHA=aa35f2546c879a247102c7b7365a818cab32f572`;
  `INSTRUMENTATION=on` default (`off` pristine); fail-closed apply in builder stage.

## E-003 — deployed logging image failure (2026-12-21)
- `localhost/factory/diffmagic:local` `fbdee5b55f65`: 20/20 rerun jobs failed (`jobs {'failed': 20}`,
  20 run dirs). Container `/usr/local/bin/diffmagic` L258-300 creates `workspace/run.XXXXXX/Files`
  (`lhs`/`rhs`), exports `FILES_DIR`/`DIFFMAGIC_FILES_DIR=$RUN_FILES`; container `Main.java:21`
  still `BASE_DIR=../../difftastic/Files/` → `getAllJavaFiles` 0 files, `IndexOutOfBoundsException`
  at `Main.java:328` from `main:82`, `lhs.json` missing (`run.Yi8Gz6`, `run.tA5FrX`). Container
  `difftastic_for_diffmagic/diffmagic.sh` used `$BASE_PATH/Files/result.txt` and
  `$BASE_PATH/Files/lhs`; only P-007/P-008 patches make consumers honor `FILES_DIR`, so the logging
  image must be rebuilt with `INSTRUMENTATION=on`.

## E-004 — repo/worktree state (2026-12-21)
- `agent-interface` HEAD `4ad09e8`, origin/main `6d052b5`; working tree `M docker/api_service.py`,
  `?? work/`. Other worktrees: api-materializer `a177ad7`, lin-11-file-uploads `c0cf1cf`,
  publish-paths `2b3b7d0`, lin-13-p0/p1/p3, t3 worktrees.
- Docs branch `origin/docs/diffmagic-instrumentation-workspace` @ `29c0ba5` holds the earlier
  `misc/conversations/docker/diffmagic-instrumentation/` workspace (not on main).
- New docs worktree `/workspace/diffmagic/work/p009-logging-docs` branch
  `docs/diffmagic-logging-workspace` created from `origin/main` `6d052b5` (moved from
  `p008-logging-docs` after the P-009 id correction).

## E-005 — S1 - logging delta classification (2026-12-21)

Read-only local fetch + diff of fork logging commit `221888f3` against java pin `aa35f254`.
No build, no project code run.

Temp dirs: `/tmp/dm-s1.gyGqzy` (fresh `git init` repo used here; an earlier shallow checkout is
`/tmp/dm-logging`). No worktree files besides this EVIDENCE.md section were changed.

### Commands and exit codes
```
TMP=$(mktemp -d /tmp/dm-s1.XXXXXX)                      # -> /tmp/dm-s1.gyGqzy
cd $TMP && git init -q repo && cd repo
git remote add origin https://github.com/Bitroix1/diffmagic.git
git fetch --no-tags origin aa35f2546c879a247102c7b7365a818cab32f572   # exit 0
git fetch --no-tags origin 221888f3ce01a2cd11d11d8125981285007735d3   # exit 0
git log -1 --format='%H %P' 221888f3...                              # exit 0
git merge-base 221888f3... aa35f254...                                # exit 0
git merge-base --is-ancestor aa35f254... 221888f3...                   # exit 0 (is ancestor)
git rev-list --count aa35f254...221888f3...                           # exit 0 -> 1
git diff --stat aa35f254... 221888f3...                               # exit 0
git diff --name-status aa35f254... 221888f3...                        # exit 0
```
Fetching by full 40-hex sha works (the earlier `git fetch --depth=1 origin aa35f254` failure was
only because a short sha is not a remote ref). Both commits are now full (non-shallow) objects.

### Fork base confirmation
- `221888f3` parents: `aa35f2546c879a247102c7b7365a818cab32f572` (single parent).
- `git merge-base aa35f254 221888f3` -> `aa35f2546c879a247102c7b7365a818cab32f572`.
- Distance: 1 commit (`221888f3 Add timestamped trace logging to Main and novel_components.`).
- **Base is exactly the pin: no STOP condition.**

### `git diff --stat aa35f254 221888f3`
```
 diffmagicmaven/src/main/java/Main.java | 54 ++++++++++++++++++++++++++++++----
 novel_components.py                    | 48 +++++++++++++++++++++++++-----
 2 files changed, 89 insertions(+), 13 deletions(-)
```
`--name-status`: `M diffmagicmaven/src/main/java/Main.java`, `M novel_components.py`. No adds,
deletes, renames, mode changes or binary files. Blob ids: Main.java `8dabb6a` -> `2c42643`;
novel_components.py `8deee33` -> `aba9e58`.

### Hunk classification
**Main.java** (13 hunks): all logging-only except 3 marker-comment hunks.
| hunk (new side) | category |
|---|---|
| `@@ -13` imports `LocalDateTime`, `DateTimeFormatter` | logging-only |
| `@@ -23` `LOG_TIME_FORMAT` + `logWithTimestamp` helper (StackWalker `File:line`) | logging-only |
| `@@ -54` `logWithTimestamp("main: start")` (replaces blank line) | logging-only |
| `@@ -73` blank line -> `//!!!` (fork line 91) | marker comment |
| `@@ -142` blank -> `//!!!` (160), trailing `//!!!` (163) | marker comment |
| `@@ -159` `logWithTimestamp("main: end")` in `finally` | logging-only |
| `@@ -204` `executeScript: start - <type>` | logging-only |
| `@@ -234` `executeScript: end - <type>` in new `finally` | logging-only |
| `@@ -253` `getAllJavaFiles: start/end (0 files)` incl. 3 early-return branches | logging-only |
| `@@ -281` `getAllJavaFiles: end - <n> files` | logging-only |
| `@@ -293` `processFiles: start (files, startUniqueId)` + `try {` | logging-only (body wrapped in try/finally) |
| `@@ -393` `} finally { processFiles: end }` | logging-only |
| `@@ -428` `assignDFSIds` overload with `rootCall`, `try/finally`, recursive call passes `false` | logging-only (structural: overload + root-only start/end) |
Marker comments in fork: exactly 3 (`//!!!` at lines 91, 160, 163), matching D-003; 0 in the pin.
14 lines contain `logWithTimestamp` (1 definition + 13 calls).

**novel_components.py** (14 hunks): all logging-only or marker comments.
| hunk (new side) | category |
|---|---|
| `@@ -1` imports `inspect`, `datetime`; `_trace(msg)` (`[ts] [novel_components.py:<line>] msg`, flush) | logging-only |
| `@@ -15` parse_diff_file_novels START | logging-only |
| `@@ -27` parse_diff_file_novels END count | logging-only |
| `@@ -37` parse_diff_file_unchangeds START | logging-only |
| `@@ -49` parse_diff_file_unchangeds END count | logging-only |
| `@@ -320` filter_novel_edges START | logging-only |
| `@@ -397` filter_novel_edges END (components, novel_ids) | logging-only |
| `@@ -552` create_diff_nodes START | logging-only |
| `@@ -632` create_diff_nodes END (+ extra blank line) | logging-only |
| `@@ -813` create_diff_components START | logging-only |
| `@@ -962` create_diff_components END | logging-only |
| `@@ -976` three blank lines -> `#!!!` (1002, 1004, 1006) | marker comment |
| `@@ -1035` `#!!!` (1061) + sinks START/END + `#!!!` (1066) + unify loop START | logging-only + marker |
| `@@ -1059` unify loop END + `#!!!` (1089, 1095, 1098, 1101) + unmatched_sinks START/END + `__main__` END + after body | logging-only + marker |
`_trace` count: 20 occurrences of `_trace(` = 1 definition + 19 call sites.
**Extra finding:** the fork also carries 9 exclamation-only `#!!!` marker comments in
`novel_components.py` (lines 1002, 1004, 1006, 1061, 1066, 1089, 1095, 1098, 1101), 0 in the pin.
They have no runtime effect, but D-003 only names the 3 `Main.java` markers: the port needs a
decision to drop these too (same rationale).

### Per-file conclusions
- `diffmagicmaven/src/main/java/Main.java`: differs; logging-only + 3 marker comments. No
  non-logging behavior change (try/finally blocks only add log calls; no catch added).
- `novel_components.py`: differs; logging-only + 9 marker comments. No behavior change.
- `precompute_diffs.py`: **identical** (blob `03997ed7f471d32469a6927b3c109259605d1f83`);
  `git diff --quiet` exit 0.
- `diffmagicmaven/pom.xml`: **identical** (blob `eb47158e1afe74fb3ef68aea2f10447ad185ab7c`);
  note there is no root `pom.xml` at either commit.
- `diffmagicmaven/src/main/java/EdgeAdder.java`: **identical** (blob `4e70babb...`).
- `diffmagicmaven/src/main/java/PatternMatchingVisitor.java`: **identical** (blob `c47d9cc1...`).
- `.gitignore`: **identical** (blob `e38f03e8...`).
Also `git diff --name-status` limited to everything except the two changed files is empty.

### Conclusion
No non-logging behavior changes: all changes in the fork are logging (imports, helper, calls,
try/finally structure) or exclamation-only marker comments. Fork base = `aa35f254` exactly.
S1 acceptance met; not blocked. Next: S3 port, dropping all marker comments.

## E-006 — S2-S4: id check, P-009 patch, static tests (2026-12-21)

Local edits and static checks only. No compile, no build, no deploy, no push.

### S2 — id allocation re-confirmed
- `instrumentation/manifest.json`: `P-008` = `patches/P-007-difftastic-files-dir.patch` (tree
  `difftastic`, unchanged); no `P-009` entry before this stage; no renumbering.
- Acceptance command and output (run in the docs worktree):
  `python3 instrumentation/scripts/validate-patches.py --manifest instrumentation/manifest.json --patches-root instrumentation --require-ready`
  -> `validate-patches: ok (8 patches, 8 ready, 0 planned/disabled)`, exit 0.
- `--plan` listed P-001..P-008 ready, P-008 still the difftastic FILES_DIR patch.

### S3 — `P-009-logging.patch` authored
- Base: fresh `aa35f2546c879a247102c7b7365a818cab32f572` checkout, then P-002, P-003, P-005, P-006,
  P-007-java applied in manifest order and committed in a temp repo (post-P-001..P-008 java tree,
  D-006). The logging delta `git diff aa35f254 221888f3 -- Main.java novel_components.py` was
  applied with `git apply -3`; 9 conflicts (6 Main.java, 3 novel_components.py) resolved keeping the
  instrumented side and adding the fork's log calls; remaining exclamation-only markers
  (1 `//!!!`, 4 `#!!!` from hunks that applied cleanly) were deleted (D-003/D-007).
- D-004 gating added: `Main.java` `LOGGING_ENABLED`/`initLoggingEnabled()` (reads
  `DIFFMAGIC_INSTRUMENTATION`; unset/empty = on; `0` or `off` = off, case-insensitive `off`) and an
  early return in `logWithTimestamp`; `novel_components.py` `_trace` returns when the trimmed mode
  is `0`/`off`.
- Patch path: `instrumentation/patches/P-009-logging.patch`; sha256
  `f11235e2e01e0b2ccc6ae9f438bbd523ec4f634c93ea76cdb55e54600b75a616`.
  Diffstat: `Main.java +64/-2`, `novel_components.py +39/-5` (96 insertions, 7 deletions total).
- Manifest entry added after P-008: `P-009`, tree `java`, status `ready`,
  patch `patches/P-009-logging.patch`, the sha256 above, targets `Main.java` and
  `novel_components.py`, note on trace logging / D-004 / no new schema events.
- `instrumentation/README.md`: layout count, patch table row P-009, gating paragraph, phase status.
- Post-edit validation:
  `python3 instrumentation/scripts/validate-patches.py --manifest instrumentation/manifest.json --patches-root instrumentation --require-ready`
  -> `validate-patches: ok (9 patches, 9 ready, 0 planned/disabled)`, exit 0.
- Applying the full set to fresh pinned trees:
  `bash instrumentation/scripts/apply-patches.sh --tree java=<aa35f254 clone> --tree difftastic=<c83b1885 clone> --require-ready`
  -> P-001..P-009 each `applied`, `done (applied=9 skipped=0 dry_run=0 verify_only=0)`, exit 0.
- `--dry-run` caveat (pre-existing, not P-009): on pristine trees it stops at P-007 because dry-run
  only runs `git apply --check` and never applies the earlier overlapping patches; P-007-java
  depends on P-002/P-005/P-006 context. Actual apply of the same set succeeds as above.
  P-009 alone checks cleanly on the post-P-008 tree (it was generated against it).

### S4 — static checks
- `bash -n` ok for `scripts/apply-patches.sh`, `tests/test-patch-tooling.sh`,
  `tests/test-p007-consumer-paths.sh`, `tests/test-p009-patch-content.sh`.
- `bash instrumentation/tests/test-patch-tooling.sh` -> all 22 checks `ok`,
  `patch tooling tests passed`, exit 0.
- New `instrumentation/tests/test-p009-patch-content.sh` (no Java compile): asserts the manifest
  P-009 entry/sha256, exactly the two allowlisted paths, D-004 gating in both helpers, kept trace
  calls (14 `logWithTimestamp(` lines, 20 `_trace(` lines), and no added exclamation-only marker.
  Output: 5 `ok` lines, `P-009 patch content tests passed`, exit 0.
- `bash instrumentation/tests/test-p007-consumer-paths.sh` was **not** run to completion: it clones
  the upstream repos and runs `mvn compile` (a build, out of S4 scope per the no-compile rule), and
  the clone hit `fatal: write error: Disk quota exceeded` on the /tmp tmpfs (889 MB free). It is a
  build test, deferred to the S5 build environment.

## E-007 — G1/S5: instrumented image build (2026-12-21)

Approval: I B approved G1 (relayed by the main thread). Rootful podman via `admin sudo`, `layers=false`.

- Build source: `/srv/podman/diffmagic/src` checked out detached at
  `110f82dd57e7f6a78bdaeacb36ef82c77b36f982` (`docs/diffmagic-logging-workspace`, contains P-009).
- Command:
  `admin sudo podman build --layers=false --network=host -f /srv/podman/diffmagic/src/docker/Dockerfile -t localhost/factory/diffmagic:p009 /srv/podman/diffmagic/src`
  (log `/srv/podman/diffmagic/logs/build-p009.log`)
- Exit code: **0**. `INSTRUMENTATION=on` (Dockerfile default). Overlay stage:
  `apply-patches: P-001..P-009 applied`, `done (applied=9 skipped=0 dry_run=0 verify_only=0)`;
  Maven `package` succeeded; final `COMMIT localhost/factory/diffmagic:p009`.
- Image: `25160038dc918799e2621279b2338fa496ffbfc652b5a44b6f8b26bfdc496cff`,
  digest `sha256:119a6d93dce66ee096cc4786fcaf123c0a350d1962f1d9e9da9460cc629e6e35`, 572 MB.
- Previous image `fbdee5b55f65` was kept (now untagged/dangling) for rollback; nothing was deleted.

## E-008 — G2/S6: deploy, smoke, runtime gate check (2026-12-21)

Approval: I B approved G2. Deploy: `podman tag …:p009 …:local` then
`admin sudo bash /srv/podman/factory.sh restart diffmagic` (container `diffmagic-serve`,
host network, 127.0.0.1:18080 API / 18081 MCP, data/cache volumes untouched).
Container now runs image `25160038dc91`; `/healthz` → `status ok, post_enabled true, mcp_enabled true`.

Smoke run (gate on, default): artemis `18a9d8716b` (before `434da6819f5a`), run `295710a87cea`,
status `done`, `timings.json total_ms 28818`, artifact `diffmagic-90dd6563546a22e6` with
`lhs.json`, `rhs.json`, `result.txt`, `diff_components.json`, `diff_nodes.json`,
`precomputed_diffs.json`, `log.txt` (7 files). Trace lines matching
`^[ts Main.java:…]` / `^[ts] [novel_components.py:…]`: **184** in the job log
(`/data/.jobs/295710a87cea.log`) and **184** in `outputs/log.txt`.
`GET /api/runs/295710a87cea/pipeline?tail=4194304`: `timings_detail` available, 110 events,
languages java/python/rust/shell; `logs.run` 4,724,499 B and `logs.output` 4,723,740 B both
`truncated: true` because the API tail cap is 4 MiB (`tail` max 4194304). Trace lines are present
in the returned tail (131 of 209). Caveat: for logs larger than 4 MiB the viewer shows only the
last 4 MiB; this is the pre-existing API cap, not a P-009 change.

Runtime gate (D-004): container restarted with `-e DIFFMAGIC_INSTRUMENTATION=0` (same image,
volumes, host network), quarkus `9188b9cddc` submitted as run `8096925f1ea7` → `done`;
`grep -cE '^\[ts (Main\.java|novel_components\.py):'` on its job log → **0** (grep rc 1);
7 artifact files, `result.txt` sha256 `4c5b420dba7b…` (saved with the other artifact hashes in
`/workspace/diffmagic/work/bench-csv/p009-gateoff-quarkus-result.txt` and
`…-sha256.txt`). The container was then restored to the normal gate-on config and run
`8096925f1ea7` was deleted (run dir + job files) so G3 would rerun that commit instead of
deduping against it.

Semantics check for the same commit: gate-on run `289f8eec1425` `result.txt` sha
`30b16c498048` differs from the gate-off hash only because ids are randomized per run;
after `sed 's/[0-9][0-9]*/N/g'` both files are byte-identical (`cmp` → `NORMALIZED_IDENTICAL`,
38,508 lines each). `result.txt` semantics are unchanged by the gate.

## E-009 — G3/S7: 20-commit benchmark (2026-12-21)

Approval: I B approved G3. Submissions: `python3 rerun.py` from `/workspace/diffmagic/work/bench-csv`
(log `rerun3-p009-20261221T*.log`), 11 s spacing, one 429 retried after 30 s. Queue drained
(`queue_active 0`). **15 done, 5 failed**, on the P-009 image with the gate on.

| # | repo | after | status | total_ms | trace lines (job log) | result.txt sha |
|---|---|---|---|---|---|---|
| 1 | apache/activemq-artemis | 18a9d8716b | done | 28818 | 184 | 1bdb4aa39b04 |
| 2 | apache/camel | efd80d5ee2 | done | 16183 | 162 | a5f991976945 |
| 3 | apache/camel | d2d55e2ad7 | failed | 18598 | 208 | — |
| 4 | apache/hadoop | baaeebe5e4 | done | 13582 | 116 | ff9fa76d1651 |
| 5 | apache/hbase | 83349f1193 | failed | 16960 | 104 | — |
| 6 | apache/kafka | 31636802a6 | failed | 3449 | 8 | — |
| 7 | apache/kafka | a1c6d68ef9 | done | 17504 | 96 | 9526f3f650aa |
| 8 | apache/maven | 07a99131e3 | failed | 7899 | 100 | — |
| 9 | apache/ozone | b389ef4869 | done | 8032 | 184 | a09333dcdb65 |
| 10 | apache/pinot | 5e05b9cf06 | done | 59407 | 296 | 45331e1fdfcd |
| 11 | apache/pulsar | d6210341fb | done | 24776 | 112 | db619d67d367 |
| 12 | apache/solr | cc8b89afb7 | done | 6942 | 76 | b41be0ac0d53 |
| 13 | apache/tika | 94578a2010 | failed | 12514 | 108 | — |
| 14 | apache/tomcat | 864e38e234 | done | 7248 | 52 | 937b40dac4f8 |
| 15 | jenkinsci/jenkins | 89bf2a1d7a | done | 9314 | 80 | 4bbfddf525bc |
| 16 | jline/jline3 | e06da6c398 | done | 9701 | 136 | 0e8ac525d538 |
| 17 | langchain4j/langchain4j | 9ec2a14a16 | done | 11955 | 128 | 315e28b1fbf7 |
| 18 | netty/netty | bccc62a8c3 | done | 9732 | 104 | 8259ad8230a7 |
| 19 | netty/netty | 0c931944de | done | 5921 | 80 | 7731849c3b90 |
| 20 | quarkusio/quarkus | 9188b9cddc | done | 16941 | 128 | 30b16c498048 |

- Every run, including the failures, has timestamped trace lines in its job log, and every done
  run has trace lines in `outputs/log.txt` (same counts as above) and all 7 artifact files.
- Failure causes, all **reproduced** by resubmitting the same 5 commits:
  - camel `d2d55e2ad7`, maven `07a99131e3`, tika `94578a2010`: `novel_components.py` TypeError
    (`string indices must be integers`) at `find_id_internal` (line 1117 in `find_id`).
  - hbase `83349f1193`: `AssertionError: QualifiedName` at
    `generate_rename_name` (`novel_components.py:763`).
  - kafka `31636802a6`: lhs materialized 0 java files (`getAllJavaFiles … (0 files)`), then
    `IndexOutOfBoundsException` at `Main.java:614` in `processFiles`; `lhs.json` missing.
- Baseline comparison: the previous baseline was 20/20 failed on the `INSTRUMENTATION=off`
  image (`fbdee5b55f65`, empty legacy lhs dir, `Main.java:328`, no lhs/rhs.json). With P-007/P-008
  `FILES_DIR` honored, 15/20 now complete end to end. The 5 failures are in unchanged
  `novel_components.py` logic (rename/find-id edge cases) or empty-lhs handling, and the P-009
  diff contains only added `_trace(...)` calls plus the D-004 gate (no logic lines); no causal
  claim is made beyond the measured runs. The kafka empty-lhs case is an open robustness issue.
