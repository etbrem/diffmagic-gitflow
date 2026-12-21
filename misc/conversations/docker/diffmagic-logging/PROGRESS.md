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
- S1: fetch `aa35f254` full sha and diff fork `221888f3` against it; confirm only logging + the
  exclamation-only marker comments changed on allowlisted java paths.
- S2 (done): id allocation confirmed. `P-008` remains the difftastic `FILES_DIR` entry; `P-009` is
  the next free id. No manifest renumbering.
- S3: author `P-009-logging.patch` against post-P-001..P-008 tree, with `DIFFMAGIC_INSTRUMENTATION`
  runtime gating; drop the exclamation-only markers; add manifest entry + sha256; update
  `instrumentation/README.md`.
- S4: static tests only on this box (no compile). Approval gates G1 build / G2 deploy / G3 benchmark
  not started.

## Deployed state (context)
- `localhost/factory/diffmagic:local` `fbdee5b55f65` = fork `221888f3` with `INSTRUMENTATION=off`
  (no P-007 FILES_DIR patches) → 20/20 rerun jobs failed: empty legacy lhs dir, `Main.java:328`
  `IndexOutOfBoundsException`, missing `lhs.json`/`rhs.json`.
- `diffmagic-serve` running on `127.0.0.1:18080` (MCP 18081); old run dirs deleted, `commits.csv`
  and `saved-run-hashes.txt` kept.
- `rerun.py` resubmitted 20 commits; all failed (pre-fix).
