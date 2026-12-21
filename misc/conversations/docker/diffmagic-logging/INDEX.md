# INDEX — canonical facts and reading paths

One canonical home per fact; update here first, link elsewhere.

## Start here
- New agent: README.md → PROGRESS.md → NEXT_PROMPT → PLAN.md (§5 stages).
- Before editing: `instrumentation/README.md`, `instrumentation/manifest.json`,
  `instrumentation/scripts/apply-patches.sh`, `instrumentation/scripts/validate-patches.py`.

## Canonical facts
- Pins: java `Bitroix1/diffmagic@aa35f2546c879a247102c7b7365a818cab32f572`; difftastic
  `peleghila/difftastic_for_diffmagic@c83b1885c57b4fa3ff568e78a789f1ec072904dd` (also in EVIDENCE.md).
- Logging source commit: `221888f3ce01a2cd11d11d8125981285007735d3` on `Bitroix1/diffmagic`
  ("Add timestamped trace logging to Main and novel_components", 2026-12-21).
- Id allocation: `P-001..P-008` are taken; `P-008` is the difftastic LIN-19 `FILES_DIR` patch
  (`patches/P-007-difftastic-files-dir.patch`) and stays there. Logging is **P-009**
  (`patches/P-009-logging.patch`).
- Decisions D-001..D-006 live in PLAN.md §4 and README.md §Decisions.
- Patch inventory and ids: `instrumentation/manifest.json` (P-001..P-008 ready on main).
- Failure evidence for `INSTRUMENTATION=off` logging image: EVIDENCE.md (empty legacy Files dir,
  `Main.java:328` IndexOutOfBounds, missing lhs/rhs.json).
- Linear issue: [LIN-35](https://linear.app/linear-personal34/issue/LIN-35/p-008-add-timestamped-trace-logging-as-instrumentation-patch-on-pinned) (Diffmagic project; title predates the P-009 correction).

## P-009 pristine rerun (branch `docs/p009-option1-rerun`)
- Runs the 20 `commits.csv` pairs in image `fbdee5b55f65` (`localhost/factory/diffmagic:local`),
  built from `Bitroix1/diffmagic@221888f3` with no P-00x patches and no `FILES_DIR` wrapper:
  original hardcoded `Diffmagic/difftastic_for_diffmagic/Files/{lhs,rhs}` + `mvn -B -q exec:java`.
- Outcome (all `mat_rc=0`, `mvn_rc=0`): 15 done; 4 partial, no `diff_components.json`
  (camel `d2d55e2ad750`, hbase `83349f11935b`, maven `07a99131e33d`, tika `94578a2010df`);
  1 no output (kafka `31636802a6c3`, empty lhs, `Main.java:328` IndexOutOfBounds).
  The same 5 commits failed on the instrumented `:p009` image.
- Data: `P009-RUN-TRACES.txt` (verbatim trace lines per run), `P009-RUN-TRACES.md`
  (same traces formatted: setup table, summary table, per-run sections with fenced
  blocks), `P009-TRACE-TIMINGS.md`, `P009-RUN-SUMMARY.tsv`; sources as run:
  `p009-sources-as-run/SOURCES.md`; scripts and
  commit pairs: `run-scripts/{inner.sh,run-all.sh,pairs.txt}`.
- This branch starts at `110f82d`; the earlier instrumented `:p009` run docs are on
  `docs/diffmagic-logging-workspace` (not carried here, to avoid mixing runs).

## Paths
- Repo worktree (planning docs): `/workspace/diffmagic/work/p009-logging-docs`
  (branch `docs/diffmagic-logging-workspace`).
- Main dev worktree: `/workspace/diffmagic/work/agent-interface` (dirty `docker/api_service.py`,
  untracked `work/` — preserve).
- Logging fork checkout: `/tmp/dm-logging` (shallow fetch of `Bitroix1/diffmagic` `221888f3`).
- Benchmark inputs: `/workspace/diffmagic/work/bench-csv/commits.csv`.
- Conversation playbook: `/workspace/shared/playbooks/conversations.md`, `plan.md`.
