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

## Paths
- Repo worktree (planning docs): `/workspace/diffmagic/work/p009-logging-docs`
  (branch `docs/diffmagic-logging-workspace`).
- Main dev worktree: `/workspace/diffmagic/work/agent-interface` (dirty `docker/api_service.py`,
  untracked `work/` — preserve).
- Logging fork checkout: `/tmp/dm-logging` (shallow fetch of `Bitroix1/diffmagic` `221888f3`).
- Benchmark inputs: `/workspace/diffmagic/work/bench-csv/commits.csv`.
- Conversation playbook: `/workspace/shared/playbooks/conversations.md`, `plan.md`.
- P-009 verbatim per-run trace lines: `P009-RUN-TRACES.txt` (20 G3 runs, from
  `data/.jobs/<run-id>.log`); readable Markdown copy: `P009-RUN-TRACES.md`.
- P-009 patched sources as run in the container: `p009-patched-sources/`
  (`Main.java`, `novel_components.py`, provenance in `SOURCES.md`).
