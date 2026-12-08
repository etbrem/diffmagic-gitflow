# Work Planning Playbook

Use this playbook for substantial work across bots-backup projects: code changes, infrastructure, research, debugging, benchmarks, documentation and multi-agent tasks. The goal is to turn an objective into bounded, verifiable work without losing the overall intent.

This is a planning method, not a requirement to use a particular agent runtime, task manager or orchestration service. A stage may be performed by the user, one bot, a coding agent, a separate session or a conventional script.

## 1. Plan before execution

For substantial or risky work, first inspect the current repository and produce a concrete plan and (when useful) a reusable execution prompt. State:

- Objective, expected outcome, scope and explicit non-goals.
- Current repository/branch/working-tree state and relevant architecture.
- Existing constraints, decisions, interfaces and user approvals.
- Phases, ordered stages, dependencies and ownership.
- Deliverables, acceptance criteria and verification strategy.
- Risks, rollback/stop conditions and any external or billable actions requiring approval.

Do not begin implementation while important scope, ownership or safety questions remain unresolved. For small, reversible tasks, use a proportionate plan rather than imposing unnecessary ceremony.

## 2. Phases and stages

- **Phase** = a milestone or coherent part of the overall outcome.
- **Stage** = one bounded unit of work with one primary owner and a verifiable result.
- Give each stage one primary objective, explicit in-scope files/interfaces, prerequisites, deliverables and acceptance criteria.
- Keep a stage small enough to complete and verify in one focused session. Split work that requires unrelated expertise, broad context or independent deliverables.
- Make stage prompts self-contained: include the necessary context, accepted decisions, constraints, prerequisite outputs, exact task, checks and required handoff. Do not rely on hidden chat history.
- Require a stage report with changed files, decisions, exact test/check commands and results, remaining risks, and commit/branch identifiers when applicable.

A stage is not automatically a separate agent or a separate commit. Choose the execution unit that fits the work and its risk.

## 3. Dependencies and parallel work

Draw a dependency graph or table when multiple stages are involved. Mark stages as:

- **Sequential:** must wait for a prerequisite decision, contract, artifact or implementation.
- **Parallel:** independent work with disjoint files and stable agreed interfaces.
- **Parallel with coordination:** can proceed together only after agreeing on shared contracts; avoid concurrent edits to the same files.

Typical order:

1. Discovery, repository inspection and interface/contract decisions.
2. Independent research or implementation stages where boundaries are clear.
3. Integration after prerequisite work finishes.
4. Cross-component checks, regression fixes and documentation.
5. Final review, acceptance and merge/release when authorized.

Never parallelize competing changes to the same code or let downstream stages guess an unfinished interface. Identify integration ownership and serialize shared-file edits. Prefer independent read-only research in parallel; serialize changes to shared files and branch history.

## 4. Execution boundaries and external operations

Before execution, distinguish local/read-only work from actions with external effects.

- Inspecting files, reading documentation, static analysis and narrowly scoped offline tests are generally local actions; still respect repository and user constraints.
- Network access, package/model downloads, cloud image builds, deployments, workers, inference, benchmarks, provider/API calls, messaging and account changes may have cost, security or operational impact.
- Do not perform an external or potentially billable action unless the user explicitly authorized that action and its relevant scope. Record any limits: provider, compute type, time/cost cap, number of attempts, allowed inputs and stop conditions.
- Approval is specific. Do not infer permission for a different provider, larger workload, additional attempt, deployment, or follow-up action.
- Never print, copy into prompts, or commit credentials. Use the repository's documented secret-handling mechanism and redact logs.

When authorization is missing, complete the useful read-only/offline preparation and present the exact action, expected impact and approval needed.

## 5. Repository and branch discipline

At the start of a task, inspect the actual repository state rather than assuming a previous handoff is current:

- Confirm repository, branch, HEAD, working-tree status and remote.
- Fetch or inspect the intended base/head when network access is authorized.
- Identify existing user changes and preserve them.
- Use an isolated worktree or branch for substantial parallel work when practical.
- Do not reset, clean, overwrite, force-push or discard work unless explicitly authorized.
- Keep changes scoped; review the complete diff and check for unrelated files.
- Commit only when requested or clearly within the task authorization. Push, merge and release are separate actions and require appropriate authorization.

A handoff should identify the exact commit and branch, not just a short hash or a claim that work was pushed.

## 6. Verification and acceptance

Define verification before implementation. Use the cheapest check that provides meaningful evidence, then increase scope only when necessary.

Examples:

- Documentation: link/path validation, terminology review and diff inspection.
- Python or other code: formatting/linting, type/static checks, focused unit tests, then broader relevant tests.
- Build changes: inspect actual compiler/configuration commands and produced artifacts; configuration-cache values alone may not prove the intended binary was built.
- Performance work: preserve a comparable baseline, workload, model, hardware, runtime, concurrency and measurement method. Record warm/cold state and completion semantics. Do not compare unlike workloads or imply causation from a single run.
- Infrastructure: validate configuration and permissions offline first; separate image build, deployment, health check and live workload gates.
- Research: distinguish primary-source facts, measured evidence, vendor claims and hypotheses; record dates and version scope.

A stage is complete only when its acceptance criteria pass or its result is explicitly classified as blocked, failed or inconclusive. Record exact commands, exit codes, relevant output, environment/version identifiers and limitations. Do not hide failed attempts or silently weaken tests.

## 7. Integration and completion

Integrate only after required stages finish. Then:

1. Inspect the combined diff and ensure it matches the approved scope.
2. Run relevant focused tests and the appropriate broader/offline checks on the exact integration head.
3. Verify dependencies, documentation, links and generated artifacts.
4. Check that no secrets or unintended files were added.
5. Confirm acceptance criteria and unresolved risks.
6. Commit, push, merge or release only within the user's authorization.

A successful local test is not the same as passing CI; passing CI is not the same as live-provider validation; a successful deployment is not proof of production readiness.

## 8. Planning outline

For a substantial task, use this structure:

### Objective
What outcome is required, and why?

### Scope and non-goals
Which components/files/workflows are included? What must not change?

### Current state and constraints
Repository/branch/HEAD, relevant architecture, accepted decisions, user approvals, cost/security constraints and known unknowns.

### Phases and stages
For each stage specify:
- ID and objective
- Owner and execution mode
- Prerequisites
- Scope and likely files
- Deliverables
- Acceptance criteria and exact checks
- Risks, stop conditions and handoff

### Dependency graph
Show sequential, parallel and coordinated stages. Identify shared files and the integration owner.

### Verification and approval gates
List local/offline checks separately from network, provider, cloud, deployment, inference and billable validation. State exactly which require further approval.

### Final handoff
State completed work, changed files, commit/branch, tests and results, evidence links, limitations, remaining work and the next recommended action.

## 9. Reusable planning prompt

> Inspect the current repository and relevant project workspace before proposing changes. Produce a proportionate execution plan for the stated objective: scope, non-goals, current state, constraints, phases and bounded stages. For every stage specify its owner, prerequisites, files/interfaces, deliverables, acceptance criteria, exact checks and handoff. Show dependencies and which work can safely run in parallel; identify shared-file conflicts and an integration owner. Separate read-only/offline work from network, provider, cloud, deployment, inference or potentially billable actions. Do not perform actions outside the user's explicit authorization. Preserve existing user changes, accepted architecture and repository conventions. Do not invent interfaces, assume old handoffs are current or broaden scope.

## 10. Reusable stage execution prompt

> Execute only the assigned stage from the approved plan. First verify the repository, branch, HEAD and working tree; read the supplied canonical context and inspect the actual implementation. Stay within the stage's scope and agreed interfaces. Preserve existing changes and respect all approval, security, cost and stop constraints. Run only the specified checks that are authorized. Report changed files, decisions, exact commands and results, acceptance-criteria status, commit/branch if applicable, risks, blockers and a usable handoff. Do not start dependent stages, perform unapproved external actions or claim completion when an acceptance criterion remains unmet.
