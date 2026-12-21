# Diffmagic logging (P-008 instrumentation)

## Purpose
Add the timestamped trace logging from `Bitroix1/diffmagic` commit
`221888f3ce01a2cd11d11d8125981285007735d3` ("Add timestamped trace logging to Main and novel_components")
as instrumentation patch **P-008** in the diffmagic-gitflow instrumentation overlay, keeping the pinned
upstream source `aa35f2546c879a247102c7b7365a818cab32f572` unmodified. Upstream repositories are not
forked or changed by this work.

## Scope
- Port the logging deltas of `221888f3` (`Main.java` `logWithTimestamp` + calls, `novel_components.py`
  `_trace` + calls) into a `P-008-logging.patch` applied after the existing instrumentation patches.
- Free the `P-008` manifest id: the difftastic LIN-19 `FILES_DIR` patch currently carries id `P-008`
  in `instrumentation/manifest.json` (filename `P-007-difftastic-files-dir.patch`) and is renumbered
  to `P-007b`.
- Gate the trace output on `DIFFMAGIC_INSTRUMENTATION` so `off` stays pristine/quiet.
- Rebuild the instrumented image with `INSTRUMENTATION=on` (the deployed `localhost/factory/diffmagic:local`
  was built with `INSTRUMENTATION=off`, which caused the 20/20 rerun failures via legacy `../../difftastic/Files`).
- Verify trace lines appear in run logs and in the viewer full log view, and that artifacts are unchanged.

## Non-goals
- Rebase, cherry-pick or push to any public upstream repository.
- Changing JDT/difftastic algorithms, output `result.txt` semantics, ids, or artifact shape.
- Replacing the instrumentation overlay with a fork or an in-repo copy of upstream sources.
- Merging or publishing images without explicit I B approval.

## Key constraints
- Pins: `Bitroix1/diffmagic` `aa35f2546c879a247102c7b7365a818cab32f572`;
  `peleghila/difftastic_for_diffmagic` `c83b1885c57b4fa3ff568e78a789f1ec072904dd`.
- Patch overlay is fail-closed (`validate-patches.py --require-ready`, `apply-patches.sh --dry-run`).
- P-008 must be generated against the tree after P-001..P-007 (P-002/P-005/P-007-java also touch
  `Main.java`; P-005/P-006 touch `novel_components.py`/`precompute_diffs.py`).
- No builds, compiles, installs or project-code runs on this box unless I B asks; static patch tooling
  and git/read-only inspection only. Cloud/vps builds happen at the approval gate.
- Do not invent causality; record measured evidence with commands and dates.

## Decisions (accepted)
- D-001: Logging is **P-008**, added as an instrumentation patch (not a rebase, not a fork commit).
  Accepted by I B, 2026-12-21.
- D-002: The difftastic LIN-19 `FILES_DIR` manifest entry is renumbered from `P-008` to `P-007b`
  so the logging patch can own `P-008`. Filename stays `P-007-difftastic-files-dir.patch`.

## Entry points
- [PLAN.md](PLAN.md) — P-008 logging execution plan (objective, stages, checks, gates).
- [PROGRESS.md](PROGRESS.md) — current status and next actions.
- [INDEX.md](INDEX.md) — reading paths and canonical facts.
- [EVIDENCE.md](EVIDENCE.md) — verified facts, commands, hashes.
- [NEXT_PROMPT](NEXT_PROMPT) — handoff for the next agent.
- Parent Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md).
- Instrumentation overlay: `instrumentation/README.md` in this repository.
- Workspace conventions: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).
