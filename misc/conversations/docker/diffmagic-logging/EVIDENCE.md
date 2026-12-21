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
