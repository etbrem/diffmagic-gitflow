# PROGRESS

Snapshot: 2026-12-21.

## Done
- S0 planning workspace created on branch `docs/diffmagic-logging-workspace` (base `origin/main`
  `6d052b5`): README, PLAN, PROGRESS, INDEX, EVIDENCE, NEXT_PROMPT.
- Decision accepted (I B, 2026-12-21): logging commit `221888f3` is **P-008**, added as an
  instrumentation patch on pinned `aa35f254` (no rebase/fork). Next steps proposed: read
  `shared/playbooks/conversations.md` + `plan.md`, create conversation dir + PLAN.md, create Linear
  issue in Diffmagic project linked to the directory.
- Linear issue created in Diffmagic project: [LIN-35](https://linear.app/linear-personal34/issue/LIN-35/p-008-add-timestamped-trace-logging-as-instrumentation-patch-on-pinned), linked to this conversation directory.

## Open / next
- S1: fetch `aa35f254` full sha and diff fork `221888f3` against it; confirm only logging + `//!!!`
  markers changed on allowlisted java paths.
- S2: renumber difftastic `FILES_DIR` manifest entry `P-008` → `P-007b` to free `P-008`; update
  `test-p007-consumer-paths.sh` comment and `LIN-19.md` line 50; run `validate-patches.py`.
- S3: author `P-008-logging.patch` against post-P-001..P-007 tree, with `DIFFMAGIC_INSTRUMENTATION`
  runtime gating; drop `//!!!` markers (proposed); add manifest entry + sha256; update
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
