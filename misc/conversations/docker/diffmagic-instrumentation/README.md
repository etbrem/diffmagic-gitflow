# Diffmagic pipeline instrumentation

## Purpose
Investigate and design fine-grained timing and diagnostic instrumentation for the Diffmagic pipeline used by diffmagic-gitflow. The goal is to identify expensive internal operations, scaling problems, failures and pipeline inefficiencies, while preserving upstream algorithms and avoiding permanent forks of upstream repositories.

The preferred implementation is a maintained patch overlay in this repository: download exact upstream revisions, apply version-pinned patches during the existing Docker build, then compile/package the instrumented components. Upstream repositories remain unmodified.

## Scope
- Audit the current timing ledger and pipeline invocation boundaries.
- Trace the actual Java/JDT -> customized Difftastic -> Python execution path at pinned source revisions.
- Specify low-overhead timing and cardinality metrics at meaningful internal boundaries.
- Design a patch overlay for Java, Rust, Python and shell sources, applied before their respective build/package steps.
- Preserve artifact compatibility and existing timing consumers, with an explicit schema migration if needed.
- Establish representative baseline and instrumented comparisons before recommending algorithmic optimizations.

## Non-goals
- Forking or maintaining independent copies of upstream repositories.
- Changing semantic matching, graph algorithms or output meaning as part of instrumentation.
- Rewriting the pipeline or replacing its components.
- Adding a metrics backend, telemetry service or external data upload.
- Running expensive benchmarks, rebuilding/publishing images, dispatching workflows or merging changes without explicit authorization.

## Key constraints
- Current runtime pins: Java source Bitroix1/diffmagic at aa35f2546c879a247102c7b7365a818cab32f572; customized Difftastic at peleghila/difftastic_for_diffmagic c83b1885c57b4fa3ff568e78a789f1ec072904dd. Re-check actual build arguments and provenance before implementation.
- Upstream repositories are public, but we do not have write access and do not want to fork them.
- Patch application must fail closed if a patch no longer applies or the source revision differs from the manifest.
- Keep source checkouts and patch files out of the final runtime image unless explicitly required; ship only instrumented runtime products and provenance.
- Avoid per-AST-node/per-edge logging. Prefer aggregate counters and timers around meaningful operations.
- Preserve existing timing output and artifact contract until consumers are audited.

## Entry points
- [PROGRESS.md](PROGRESS.md) — current status, gates and next actions.
- [NEXT_PROMPT](NEXT_PROMPT) — bounded handoff.
- [INDEX.md](INDEX.md) — task-specific reading paths.
- [INVESTIGATION.md](INVESTIGATION.md) — findings, proposed metrics, patch design and validation plan.
- Parent Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md).
- Workspace conventions: [../../../playbooks/conversations.md](../../../playbooks/conversations.md).
