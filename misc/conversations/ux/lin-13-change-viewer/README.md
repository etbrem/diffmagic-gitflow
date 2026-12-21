# LIN-13 — change_viewer reuse in the Docker service

## Purpose

Evaluate the original `Bitroix1/change_viewer` application against the current `app/` browser viewer and Docker service. Determine whether the original application can be run or embedded in Docker, which of its behavior is worth reusing, and whether it should replace `app/`.

## Status

**Selective implementation complete; merge pending.** The recommendation is to retain `app/` as the product viewer and selectively port the relevant interaction behavior from the original folder-compare implementation. Phases 0–3 and 5–6 are complete on `work/lin-13-p3` (PR #47, Docker CI green, open and unmerged); Phase 4 is deferred with no verified parity gap. Do not package or embed the complete Electron application in the Docker image.

## Scope

- Inspect the pinned original project, its folder-compare UI, data contract, dependencies and runtime assumptions.
- Inspect the current `app/`, Docker static serving and artifact/API boundaries.
- Reconcile prior UX design and implementation PRs with the current code (not stale design snapshots).
- Document a concrete, bounded porting plan and verification gates.

## Out of scope

- Replacing the Diffmagic semantic pipeline or changing its output schema.
- Replacing the REST API, upload API, serial run queue, artifact validation or MCP service.
- Rebuilding the application in Electron or introducing React/Electron dependencies into the Docker image.
- Copying the original application wholesale.
- Implementing UI changes in this investigation.

## Recommendation

Keep `app/`. Treat `change_viewer` as the reference implementation for the semantic-review experience. Port only independently useful algorithms/interaction patterns into the existing static browser modules, after adapting them to the current report model and DOM renderer.

The highest-value remaining candidate is component-to-diff highlighting and context expansion/repacking. The current viewer already has a three-region report layout, component grouping, changed-file navigation, unified/split diff rendering, source/node detail, miscellaneous classification, deep links, and mobile panel behavior. The original Electron UI is therefore a source of targeted improvements, not a replacement product.

## Plan and entry points

- [PLAN.md](PLAN.md) — proposed execution sequence, non-negotiable boundaries, phase gates and acceptance criteria. It is a plan, not implementation authorization.
- [INDEX.md](INDEX.md) — task-specific reading paths.
- [PROGRESS.md](PROGRESS.md) — status and next actions.
- [RESEARCH.md](RESEARCH.md) — upstream, app and Docker findings.
- [DECISIONS.md](DECISIONS.md) — recommendation and rationale.
- [PORT_PLAN.md](PORT_PLAN.md) — technical implementation breakdown.
- [EVIDENCE.md](EVIDENCE.md) — source and PR evidence.
- [NEXT_PROMPT](NEXT_PROMPT) — handoff.

Related existing workspace: [../diffmagic-ux/](../diffmagic-ux/). This workspace narrows that broader UX design into LIN-13's explicit replace-or-reuse question.

Playbook: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).
