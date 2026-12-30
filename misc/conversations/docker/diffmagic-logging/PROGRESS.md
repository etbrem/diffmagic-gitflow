# PROGRESS

Snapshot: 2026-12-21.

## Done
- S0 planning workspace created on branch `docs/diffmagic-logging-workspace` (base `origin/main`
  `6d052b5`): README, PLAN, PROGRESS, INDEX, EVIDENCE, NEXT_PROMPT.
- Decision accepted (I B, 2026-12-21): logging commit `221888f3` is ported as an instrumentation
  patch on pinned `aa35f254` (no rebase/fork). Id is **P-009**: `P-008` stays with the difftastic
  `FILES_DIR` patch (`P-007-difftastic-files-dir.patch`), per I B's correction.
- Decision accepted (I B, 2026-12-21): drop the three temporary exclamation-only `//` marker comments
  in `Main.java` (lines 91, 160, 163) from the ported patch.
- Linear issue created in Diffmagic project: [LIN-35](https://linear.app/linear-personal34/issue/LIN-35/p-008-add-timestamped-trace-logging-as-instrumentation-patch-on-pinned), linked to this conversation directory.
  Its title still says P-008 from before the id correction; a comment records the change to P-009.

## Open / next
- S1: **done/accepted** (P1, see E-005 in EVIDENCE.md). Full 40-hex sha fetches work
  (`git fetch origin <sha>`; the earlier failure was the short sha not being a remote ref).
  Fork base confirmed: `221888f3`'s single parent and merge-base are both `aa35f254`, distance 1.
  Diff: 2 files, +89/-13 (`Main.java` 13 hunks, `novel_components.py` 14 hunks), logging-only
  except exclamation-only markers: `Main.java` 91/160/163 (dropped per D-003) and
  `novel_components.py` 1002, 1004, 1006, 1061, 1066, 1089, 1095, 1098, 1101 (D-007, dropped too).
  Identical blobs: `precompute_diffs.py`, `diffmagicmaven/pom.xml`, `EdgeAdder.java`,
  `PatternMatchingVisitor.java`, `.gitignore`. No STOP condition.
- S2: **done** (P1, E-006). `P-008` is still the difftastic `FILES_DIR` entry, `P-009` was free, no
  renumbering. Recorded acceptance: `validate-patches.py --require-ready` ->
  `ok (8 patches, 8 ready, 0 planned/disabled)`, exit 0 (9 ready after the P-009 entry).
- S3: **done** (P1, E-006). `instrumentation/patches/P-009-logging.patch` (sha256
  `f11235e2e01e0b2ccc6ae9f438bbd523ec4f634c93ea76cdb55e54600b75a616`) applies after P-001..P-008
  and adds D-004 `DIFFMAGIC_INSTRUMENTATION` gating; all exclamation-only markers dropped
  (D-003/D-007). Manifest entry + README updated.
- S4: **done** (P1, E-006). `bash -n`, `test-patch-tooling.sh` (22 ok), new
  `test-p009-patch-content.sh` (5 ok), `validate-patches.py --require-ready` (9 ready) and a full
  `apply-patches.sh --require-ready` apply (P-001..P-009, exit 0) all pass. `test-p007-consumer-paths.sh`
  needs a clone + `mvn compile`, so it is deferred to the S5 build environment (also hit a /tmp quota).
- S1-S4: delegated to phase P1 (see Phases); S2-S4 completed in P1.
- P1 report accepted by the plan agent (2026-12-21): independently re-ran `sha256sum`
  (`f11235e2…a616`, matches), `validate-patches.py --require-ready` (`ok (9 patches, 9 ready, 0
  planned/disabled)`, exit 0), `test-p009-patch-content.sh` (5 ok, exit 0) and `bash -n` on all
  instrumentation scripts/tests in commit `f371780`; worktree clean.
- Approval gates G1 build / G2 deploy / G3 benchmark: **I B approved all three** (2026-12-21,
  relayed by the main thread), in that order. G1 is **blocked on disk before starting**: `/` is
  38G/38G with 62M free (checked as `box` and as root via `admin`), and a `layers=false`
  instrumented build needs several GB of peak space. Reclaim candidates checked: rootful podman
  dangling images ~1.3G (`eb8f3802cfab`, `8a3079772e3f`), rootless duplicate test images ~1.1G;
  the 1.4G rclone VFS cache is **in use** by a running mount and cannot be deleted. Waiting for
  I B to approve pruning the podman images and/or free space elsewhere; G2/G3 depend on G1.
  **Update 2026-12-21: I B reclaimed space**; `/` is now 38G total, 28G used, 9.8G free (75%),
  checked as `box` and as root via `admin`. G1 is unblocked and resumed; G2/G3 follow in order.
- **G1 done** (E-007): instrumented image `25160038dc91` built with `--layers=false`,
  `INSTRUMENTATION=on`, overlay applied P-001..P-009 (applied=9), exit 0.
- **G2 done** (E-008): `diffmagic-serve` restarted on the new image (18080/18081, health ok);
  smoke artemis run `295710a87cea` done in 28.8 s with 184 trace lines in the job log and
  `log.txt`, 7 artifact files; gate-off run (`DIFFMAGIC_INSTRUMENTATION=0`) had 0 trace lines and
  an identical normalized `result.txt`. Viewer shows traces but is capped at 4 MiB per log.
- **G3 done** (E-009): 20-commit benchmark on the P-009 image: **15 done, 5 failed**, failures
  reproducible (4 `novel_components.py` edge-case crashes, 1 kafka empty-lhs `Main.java:614`
  IndexOutOfBounds). Baseline was 20/20 failed on the `INSTRUMENTATION=off` image. Traces are
  present in every run. No build/deploy again without I B; the kafka empty-lhs crash is open.
- S8: docs updated for G1-G3 (E-007..E-009); committed locally. No push/PR yet (needs I B).

## Phases
- P1 (S1-S4, local): launched on temp profile `tmp-lin35-p1`, instance `pi-optchat-temp`, runtime
  full-access, in the LIN-35 group. Thread `mcp:launch:3460e825f31257700b185dcc13eb12c4ef5e6cd794db2c5093d1248d567c6ad3`,
  link [LIN-35 P1](t3-thread://v2/f70682ac-a041-45fa-9fd2-a4c223bdfb21/mcp:launch:3460e825f31257700b185dcc13eb12c4ef5e6cd794db2c5093d1248d567c6ad3).
  Profile note: this run is on a throwaway temp profile `tmp-f7b1d902` because the bind raced the
  process start; `tmp-lin35-p1` is bound to this thread for future runs. Both are isolated
  temporary profiles.
- PLAN/PROGRESS were reconciled before launch (uncommitted edits in the worktree): S0 done, S2
  pending until its acceptance command output is recorded, S1-S8 otherwise pending, gates G1-G3
  not started.

## Deployed state (context)
- **Current (2026-12-21, after G2):** `localhost/factory/diffmagic:local` = `25160038dc91`
  (also tagged `:p009`), instrumented build with P-001..P-009 and
  `DIFFMAGIC_INSTRUMENTATION` default on; `diffmagic-serve` runs it on `127.0.0.1:18080`
  (MCP 18081), data/cache volumes unchanged.
- Previous image `fbdee5b55f65` = fork `221888f3` with `INSTRUMENTATION=off` (no P-007 FILES_DIR
  patches) → 20/20 rerun jobs failed: empty legacy lhs dir, `Main.java:328`
  `IndexOutOfBoundsException`, missing `lhs.json`/`rhs.json`. Kept untagged for rollback.
- Benchmark inputs `commits.csv` and `saved-run-hashes.txt` kept;
  `rerun3-p009-*.log` holds the G3 submissions.
