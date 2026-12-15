# Plan: organize the Diffmagic project in Linear

**Status:** Proposed structure; no Linear issues, milestones, labels or project settings have been changed by this planning task.  
**Planning date:** 2026-12-15  
**Linear project:** [Diffmagic](https://linear.app/linear-personal34/project/diffmagic-4febb5f1d321) (P-LIN-1)

## Objective

Turn the existing empty Linear Diffmagic project into a useful, accurate map of the whole Diffmagic product and its active engineering work. People should be able to understand the product, see the major workstreams and their dependencies, prioritize outcomes, and assign bounded tasks to humans or (later) T3 agents without duplicating the detailed Git-backed project documentation.

## Scope and non-goals

### In scope

- Reconcile the product scope and current status across the existing Diffmagic repositories and conversation workspaces.
- Define the project-level hierarchy: outcomes/workstreams, milestones and independently executable issues.
- Identify which work is completed, active, planned, paused or deferred before creating tasks.
- Link every substantial issue to its canonical workspace, plan section, source repository and relevant PR/evidence.
- Align issue states and labels with the routing conventions in shared/guides/linear.md.
- Populate and validate the Linear project after the structure is reviewed.

### Out of scope

- Rewriting the product roadmap or treating every historical POC as active work.
- Reopening completed work merely to mirror it in Linear.
- Creating one Linear issue per file, commit, PR or conversation.
- Copying whole plans, investigations or transcripts into Linear.
- Enabling automatic dispatch or changing the T3/VPS/Cloudflare setup.
- Merging, releasing, deploying, publishing images, running benchmarks or spending on cloud resources.

## Current state and evidence

### Linear

The Diffmagic project currently exists with:
- Project ID/identifier: P-LIN-1.
- Team: Linear-personal34 (LIN).
- Project state: Backlog.
- No issues, milestones, project documents or project resources.
- Project description: semantic diff understanding; initial scope covers website, MCP access and a Docker utility; GitHub workflow integration is explicitly low priority/deferred.
- Existing issue labels: Bug, Feature, Improvement.
- Existing team issue states: Backlog, Todo, In Progress, In Review, Done, Canceled, Duplicate.

No agent:<bot> or optchat:<mode> routing labels currently exist in the inspected issue-label set. The team also has no explicit Ready for Agent, Waiting for Human, Needs Review or Changes Requested state. Do not assume that Todo is already a dispatch authorization state.

### Product workspaces found

| Workstream | Canonical workspace | What the current notes say |
|---|---|---|
| Docker utility / local execution | misc/conversations/docker/diffmagic-docker/ | Local Docker CLI and local viewer are the stated current focus; the workspace records earlier API hardening and MCP work as completed, and a public multi-tenant website as open. |
| Hosted service | misc/conversations/docker/diffmagic-hosted-service/ | Design for anonymous public-repository use plus optional GitHub authentication for private repositories; design/open, not an implementation claim. |
| GitHub Actions / Gitflow | misc/conversations/engineering/diffmagic-gitflow/ | Reusable workflow, artifact lifecycle and static viewer work; the README says GitHub Pages is preferred and distinguishes verified, incomplete and design-only work. The main product project description defers GitHub workflow integration. |
| Pipeline instrumentation | misc/conversations/docker/diffmagic-instrumentation/ | Investigation/design only. No instrumentation patches, builds, benchmarks or runtime experiments have been performed. |
| Viewer POC | Related work in personal34/ws-diffmagic | Separate repository/workspace referenced by the Gitflow workspace; its current status must be checked before backlog import. |

These notes are useful discovery evidence, not a current implementation audit. Their dates and status statements differ; verify actual repository branches, PRs, merged commits and runnable behavior before marking Linear issues Done or In Progress.

## Proposed Linear information architecture

### 1. Keep one Diffmagic project

Use the existing **Diffmagic** project as the umbrella for the product. Do not create a separate Linear project for every repository or component. Repositories and conversation workspaces are implementation locations, not necessarily product boundaries.

Keep the project description short and product-oriented:
- Outcome and intended users.
- The public-repository-first principle.
- The major product capabilities.
- Links to the canonical project index/workspaces.
- Explicitly deferred scope.

The description should not become the detailed roadmap or duplicate every issue.

### 2. Organize by durable product workstream

Use parent issues as outcome-oriented workstream containers, with child issues only for independently actionable deliverables. Proposed parent issue candidates:

1. **Docker utility and local execution** — package the pipeline for local CLI use and local report viewing.
2. **Diffmagic API and MCP** — stable execution API, MCP server/tool contract, lifecycle and client compatibility.
3. **Web report viewer** — report projection, static/web presentation, run discovery and artifact access.
4. **Hosted multi-user service** — anonymous public-repository execution plus optional authenticated private-repository access, tenancy, authorization, quotas and retention.
5. **Pipeline correctness and observability** — core pipeline reliability, diagnostics, timing and performance evidence.
6. **Distribution and GitHub integration** — onboarding and reusable workflow integration; keep deferred/paused items visibly out of the active critical path unless reprioritized.
7. **Release readiness and cross-cutting quality** — documentation, security, compatibility, packaging and release acceptance where these are real deliverables rather than duplicated subtasks.

These are candidate containers, not seven issues to create blindly. Merge or omit a parent if inventory shows the scope is too small, already delivered, or better represented under another outcome. In particular, avoid creating separate parents for Docker, API and MCP if they are still one tightly coupled delivery increment.

### 3. Use milestones for delivery increments, not repository names

Milestones should represent reviewable product outcomes with exit criteria. Candidate sequence:

- **M0 — Scope and architecture baseline:** current product boundaries, supported modes, source-of-truth links and delivery priorities reconciled.
- **M1 — Local Docker utility:** local CLI and local viewer meet their documented acceptance criteria.
- **M2 — API and MCP capability:** API/MCP contract, lifecycle and client interoperability are validated.
- **M3 — Public web experience:** public-facing viewer/website can safely present the intended report projection and user flow.
- **M4 — Hosted multi-user capability:** anonymous public use and optional private-repository authorization work with correct isolation.
- **M5 — Release hardening:** security, documentation, packaging, operational checks and release criteria are met.

Do not assign dates until dependencies and scope are confirmed. Do not create milestones for already completed increments merely to make the timeline look populated. GitHub workflow integration remains a separately visible deferred item unless the user changes its priority.

### 4. Keep task issues small and execution-ready

A child issue should describe one bounded result, not an entire investigation or repository. Each substantial issue should include:
- Objective and expected result.
- In-scope repository/files/interfaces.
- Explicit non-goals.
- Prerequisites and blocking dependencies.
- Deliverables.
- Measurable acceptance criteria and exact checks.
- Canonical workspace and relevant plan section.
- Relevant source PRs, commits or evidence.
- Human assignee/accountability.

Split work when it has a different owner, independent deliverable, meaningful dependency boundary or separate verification. Do not split purely by file or language if the changes share an unfinished contract.

### 5. Keep labels orthogonal

Retain existing type labels (Bug, Feature, Improvement) where useful. Do not create a large taxonomy of labels when parent issues, milestones and project filters already express the information.

For agent-dispatched issues, follow the two independent routing dimensions from shared/guides/linear.md:
- Exactly one agent:<bot> label selects the bot/T3 project.
- Exactly one optchat:<mode> label selects owner, window, mcp or none.

The routing labels are not human assignees and do not imply automatic dispatch. Create them as two single-select label groups only after confirming the desired team/workspace scope and exact seven-bot allowlist. Apply them only to issues intended for agent execution; human-only backlog items need not be routed.

### 6. Resolve the dispatch-state gap before automation

The existing team states do not include an explicit Ready for Agent state. The guide requires an explicit ready gate in addition to the two routing labels. Before dispatch is enabled, choose one of:
- Add a dedicated Ready for Agent state to the team workflow; preferred if supported and acceptable.
- Explicitly designate an existing state as the dispatch equivalent, with a written rule that prevents ordinary Todo items from being dispatched accidentally.

Do not silently treat Todo as ready. Keep automatic dispatch disabled until this state decision, label groups, T3 mappings and all four OptChat mode behaviors are implemented and tested.

## Proposed initial backlog shape

The first pass should be intentionally small. Create only the parent issues needed to represent active product outcomes, then add children for known open work. A likely first set after verification:

| Candidate issue | Initial treatment |
|---|---|
| Reconcile Diffmagic product scope, repositories and delivery status | First planning task; may be tracked as a temporary project-setup parent or a standalone issue, then closed when the inventory is accepted. |
| Complete Docker local CLI and local viewer | Create/retain only if current source and PR status show meaningful open work. |
| Validate and finish API/MCP integration | Audit current implementation and outstanding interoperability/operational gaps; do not recreate completed API/MCP tasks. |
| Complete public web report viewer | Distinguish static viewer/report projection from a hosted multi-user service. |
| Design/implement hosted multi-user access | Keep public anonymous use as a hard product requirement; private repository access is optional/authenticated. |
| Instrument the Diffmagic pipeline | Parent outcome linked to the existing instrumentation workspace; call-graph audit and event-schema decision precede component-specific implementation. |
| GitHub Actions integration | Keep deferred/paused unless reprioritized; preserve existing GitHub-native work and avoid treating it as the current release critical path. |

Do not create all candidate issues until the inventory phase confirms which are still open and how their boundaries fit the actual code.

## Phases and bounded stages

### Phase 0 — Inventory and reconcile

**Objective:** Establish an accurate, deduplicated picture of the full Diffmagic project before creating backlog entries.

**Owner:** Diffmagic project planning (human-led; read-only research can be parallelized).

**Tasks:**
1. Inspect current repository trees, default branches, active branches and PRs for etbrem/diffmagic-gitflow, Diffmagic/Diffmagic, personal34/ws-diffmagic and any other repository linked from the canonical workspaces.
2. Read each workspace's bootstrap documents and only the relevant status/design sections.
3. For each capability, classify status as VERIFIED, IMPLEMENTED-UNVERIFIED, DESIGN-ONLY, OPEN, PAUSED/DEFERRED, BLOCKED or DONE.
4. Reconcile conflicts between old workspace notes and current source/PR state.
5. Identify duplicate, superseded and cross-repository tasks.
6. Produce a concise workstream inventory with canonical links and dependencies.

**Deliverables:** Verified inventory; list of open decisions; proposed parent/child mapping.

**Acceptance:** Every candidate issue has a canonical source, current status evidence, a clear owner/workstream and no duplicate representation. Unknown status stays unknown rather than being guessed.

**Checks:** Read-only GitHub/API inspection; no code changes or live workflow runs.

### Phase 1 — Agree the Linear model

**Objective:** Confirm the project description, workstream parents, milestone strategy, state mapping and label conventions.

**Prerequisites:** Phase 0 inventory.

**Deliverables:** Accepted project description; parent issue outline; milestone definitions with exit criteria; status/label decision.

**Acceptance:** The structure represents all active product work without making each repository a separate project, and deferred work is visibly distinguished from active delivery.

**Checks:** Review the proposed hierarchy and sample issue descriptions against shared/guides/linear.md.

### Phase 2 — Populate the project

**Objective:** Create/update the agreed Linear project structure and import only verified open work.

**Prerequisites:** Explicit approval of the Phase 1 structure and the proposed initial issue list.

**Deliverables:** Parent issues, bounded child issues, dependencies, links, priorities, human assignees where known, and milestones if accepted.

**Acceptance:** Every created issue has a concise brief, acceptance criteria, canonical workspace/plan links and a truthful status. Completed work is represented only where it provides useful project history; no duplicate tasks are created.

**Checks:** Re-list the project issues and milestones; verify parent relationships, project membership, links, labels, assignees and dependency graph.

**Approval gate:** Do not create or modify Linear objects until the user approves the proposed structure and initial backlog.

### Phase 3 — Prepare agent-ready work (not automatic dispatch)

**Objective:** Make selected child issues suitable for later T3 execution.

**Prerequisites:** Phase 2; confirmed bot-to-T3 project mappings; agreed state and label design.

**Deliverables:** Routing label groups and descriptions; a small set of correctly labelled pilot issues; self-contained task envelopes and links.

**Acceptance:** Every pilot issue has exactly one supported agent:<bot> and one optchat:<mode> label, a human assignee, explicit acceptance criteria and satisfied dependencies. No issue dispatches merely because it is labelled.

**Approval gate:** Creating labels and applying them changes Linear state; obtain explicit approval before doing so. Automatic dispatch remains off.

### Phase 4 — Validate workflow and maintain the backlog

**Objective:** Establish reliable human review and a low-risk path to future automation.

**Deliverables:** Documented state transitions, review/changes-requested behavior, issue-to-PR linking, stale-task review and backlog ownership.

**Acceptance:** Human acceptance remains the completion gate; merges, deployments, releases and paid operations remain separate approvals. Future dispatcher work is handled under the T3/Linear workflow plan, not smuggled into project organization.

## Dependency graph

    Phase 0: inventory + status reconciliation
                      |
                      v
    Phase 1: agree hierarchy, milestones, states and labels
                      |
                      v
    Phase 2: populate Linear project
                      |
                      v
    Phase 3: prepare selected issues for agent execution
                      |
                      v
    Phase 4: validate workflow and maintain backlog

Within Phase 0, repository/workspace read-only inventories can run in parallel after agreeing on the status vocabulary. A single integration owner reconciles overlaps and updates the inventory. Do not parallelize Linear writes to the same project or parent/child hierarchy.

## Risks and stop conditions

- **Stale workspace status:** dates and implementation states may be old. Verify source and PR state before issue creation.
- **Over-modeling:** too many parents, milestones or labels make the project harder to use. Start with the minimum structure that supports real work.
- **Duplicate tracking:** do not recreate GitHub issues/PRs or conversation plans as duplicate Linear tasks; link them.
- **Ambiguous dispatch readiness:** existing team states have no explicit Ready for Agent. Do not enable automation until resolved.
- **Incomplete routing implementation:** PR #95 documents the four modes, but the dispatcher proposal must not be assumed to implement all four.
- **Security and cost:** no deployment, webhook, credential changes, cloud work, benchmark, image build/publish or paid inference is part of this plan.
- **Scope drift:** GitHub workflow integration is currently deferred in the Linear project description. Do not promote it into the active critical path without a user decision.

## Final handoff requirements

At completion, report:
- Linear project URL and final description.
- Created/updated parent issues, child issues, milestones and labels.
- Verified issue hierarchy and dependencies.
- Canonical workspace links for each workstream.
- Status evidence and unresolved discrepancies.
- Any state/label decisions still blocking dispatch.
- Exact API/tool actions taken and verification results.
- Confirmation that no T3 dispatch, merge, deployment or billable operation occurred unless separately authorized.
