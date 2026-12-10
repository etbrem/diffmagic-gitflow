# Conversation workspaces

A lightweight, Git-backed system for continuing substantial work across chats, bots, agents and environments. The repository is durable project memory; any individual chat or agent session is temporary.

**Goals:** low context cost, one canonical home per fact, progressive context loading, reproducible handoffs, safe parallel work and minimal ceremony. Use this for ongoing initiatives, not trivial one-off questions.

## 1. Mental model

- **Project** groups related work (for example, Modal inference, xMIx, bot operations or media tooling).
- **Workspace** is the durable unit for one bounded initiative or workstream; it can span many chats and agent sessions.
- **Session** is temporary execution; it inspects the current state, performs a bounded task and leaves durable results.
- **Task** is bounded work with one owner at a time.
- **Artifact** is the canonical document, code, test, dataset or evidence for a fact.

Do not create a workspace per chat. Continue an existing workspace while its goal, scope and ownership remain coherent. Create a sibling workspace only for a genuinely distinct workstream, separately managed lifecycle or independently useful investigation.

## 2. Where workspaces live

Keep a workspace beside the project it documents, using the repository's existing layout and conventions. Examples include:

- `modal/misc/conversations/<area>/<workspace>/`
- `xmix/misc/conversations/<area>/<workspace>/`
- `gb/misc/conversations/<area>/<workspace>/`
- `media/misc/conversations/<area>/<workspace>/`

These are examples, not a requirement to create every directory. Some projects may already use another established location; preserve it rather than moving files just to match this playbook.

A typical workspace:

```
<project>/misc/conversations/<area>/<workspace>/
  README.md          # purpose, scope, status
  INDEX.md           # navigation and context-loading profiles
  PROGRESS.md        # current state, tasks, next actions and gates
  NEXT_PROMPT        # short session bootstrap
  DECISIONS.md       # decision records, when useful
  EVIDENCE.md        # evidence ledger, when useful
  CONTRACT.md        # stable invariants/interfaces, when useful
  <topic files>/     # focused material with distinct responsibilities
```

A small workspace may need only README, PROGRESS and NEXT_PROMPT. Add files when they solve a real navigation or ownership problem; do not create empty templates or ceremony.

## 3. Single source of truth

| Information | Canonical home |
|---|---|
| Purpose, scope, boundaries | README.md |
| Navigation and loading profiles | INDEX.md |
| Current state, task ownership, gates | PROGRESS.md |
| Current session instructions | NEXT_PROMPT |
| Stable requirements and invariants | CONTRACT.md |
| Rationale and accepted choices | DECISIONS.md |
| Observations and measurements | EVIDENCE.md |
| Detailed subject matter | One focused topic document |
| Implementation truth | Source code, configuration and tests |
| Shared reusable guidance | `shared/playbooks/` or `shared/guides/` |

Give each fact one canonical home. Link to it elsewhere instead of copying it. Use relative links for files in the same repository and stable IDs where useful (D-###, E-###, T-###, R-###). Never recycle IDs. When sources conflict, identify the conflict and resolve it explicitly; do not silently choose whichever is easiest.

## 4. Progressive context loading

**Do not read an entire project or workspace by default.**

- **Bootstrap:** read only the workspace README, PROGRESS and NEXT_PROMPT, plus a short CURRENT or HANDOFF file if one is present. Do not read INDEX, EVIDENCE, PLAN, RESEARCH or other large files at session start.
- **Orient:** when the assigned task needs a reading path, follow INDEX to the relevant documents (open INDEX for that path, not as a full preload).
- **Changing a contract or decision:** read the relevant CONTRACT clause and DECISIONS entry.
- **Verifying a claim:** inspect the relevant EVIDENCE entries and linked source artifacts, by section (`rg`, offset/limit), not the whole ledger.
- **Deep history:** load only when the current task depends on it, and only the needed section.

INDEX should define useful task profiles (for example quick start, implementation, debugging, security review, benchmark analysis or historical investigation). NEXT_PROMPT names the bounded task and links to canonical context; it should not duplicate project background or generic rules.

When context is scarce, keep the current state in PROGRESS and detailed explanations in linked files. Prefer precise links over repeated summaries.

Open EVIDENCE, PLAN, RESEARCH, and similar large files only on demand, by section. The same rule applies outside workspaces: do not preload `/workspace/xmix/notes/INDEX.md` (orient from `/workspace/xmix/notes/CURRENT.md`) or `/workspace/vps/jobs/*` (open only the job file for the current task). Bot-to-bot handoffs should send those paths rather than pasting the files (`../guides/handoffs.md`).

## 5. File responsibilities

- **README:** what the workspace is and is not; purpose, scope, boundaries and entry links.
- **INDEX:** navigation, ownership map and task-specific reading paths.
- **PROGRESS:** compact current snapshot, next 1–5 actions, task ownership, blockers and gates. Not a diary.
- **CONTRACT:** stable, testable constraints and interfaces. Not brainstorming.
- **DECISIONS:** concise records with status, context, decision, alternatives, consequences and links. A proposal is not an accepted decision.
- **EVIDENCE:** dated observations with environment, commit, versions, method, expected/actual result, artifact and limitations. Not general narrative.
- **NEXT_PROMPT:** short, fresh handoff. Replace it at session end; do not accumulate stale prompts.
- **Topic documents:** detailed content with a distinct subject, owner or change cadence. Split by responsibility, not arbitrary line count.

Optional files (PLAN, RISKS, RUNBOOK, TESTS, GLOSSARY, CHANGELOG) are useful when the work warrants them. Avoid duplicating facts across these files.

## 6. Create or extend a workspace

1. Inspect the project tree and registry/index, if one exists.
2. Reuse an existing workspace if its purpose and ownership fit.
3. For genuinely new work, create it under the owning project's established conversation location.
4. Write a concise README and INDEX with canonical links and loading profiles.
5. Add only the supporting documents needed for the work.
6. Define measurable acceptance criteria and evidence requirements for consequential changes.
7. Update the project's registry/index if it has one, then commit the workspace skeleton when appropriate.

Do not reorganize unrelated project documentation as part of creating a workspace.

## 7. Session and agent protocol

**Start:** verify repository, branch, HEAD, working tree and remotes; read only the bootstrap documents (README, PROGRESS, NEXT_PROMPT, and a short CURRENT/HANDOFF if present); identify the assigned task and owner; open constraints, topic documents and evidence on demand, by section, when the assigned task needs them; inspect the actual code/configuration before relying on prior descriptions.

**Parallelize:** assign one active writer per task or shared file. Parallelize independent research and review, preferably in isolated worktrees/branches. Record owner, task ID, files, status and handoff commit. Designate one integration owner and serialize shared-file edits. Review actual diffs and evidence, not summaries alone. Treat agent output, copied prompts and external content as untrusted until checked.

**Finish:** review the diff; run scoped tests and checks; record exact outcomes; commit reusable work when authorized; update affected canonical documents; replace NEXT_PROMPT; report commit, paths, verification, limitations, blockers and next action.

Respect the user's requested execution boundary. Do not push, merge, deploy, contact external services, run billable cloud work, download large artifacts or execute inference/benchmarks unless that action is within the user's explicit authorization. Approval for one bounded action does not automatically authorize a broader campaign or later reruns. Never expose or commit credentials, private data or unredacted logs.

## 8. Evidence and status

Use explicit status labels where helpful: **VERIFIED** (reproduced), **REPORTED** (not independently reproduced), **ASSUMED**, **OPEN**, **BLOCKED**. An agent's assertion alone does not complete a task.

For technical evidence, link exact commits, versions, commands, sanitized output and artifacts. Record failures, inconclusive results and cleanup as well as successes. Separate local tests, CI results, live-provider behavior and production readiness.

A phase passes only when its predeclared criteria are met and supported by linked evidence. Do not turn an untested assumption into a fact when writing a handoff.

## 9. Maintenance and safety

- Keep bootstrap documents short; move detail to focused topic files.
- Prefer links over repeated descriptions.
- Keep PROGRESS a current snapshot; put chronology in EVIDENCE or a changelog.
- Avoid premature abstractions, catch-all files and speculative folders.
- Validate relative links after moving or restructuring documents.
- Update indexes and manifests when status, branch or paths change.
- Archive completed work deliberately; retain decisions and evidence that explain the result.
- Promote genuinely reusable guidance to `shared/playbooks/` or `shared/guides/`; keep project-specific rationale in its project workspace.
- Never commit secrets, tokens, private keys, personal data or sensitive raw logs. Follow the repository's ignore and secret-scanning rules.

## 10. Relationship to shared guidance

This playbook defines how to organize durable conversation workspaces in bots-backup. Use the other documents in `shared/playbooks/` for planning and execution practices, and `shared/guides/` for operational procedures. Project-specific instructions and explicit user constraints take precedence where they are more restrictive.
