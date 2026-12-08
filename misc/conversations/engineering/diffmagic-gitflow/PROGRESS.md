# Progress

**Status:** Documentation/design baseline created; implementation not started.

## Completed

- [x] Inspected the new repository: private, empty at project start, default branch `main`.
- [x] Read `misc/playbooks/conversations.md` and `misc/playbooks/plan.md` from `personal34/ws-diffmagic`.
- [x] Copied both playbooks into this repository without intentional content changes.
- [x] Reviewed the existing xMix issue-comment workflow as a precedent.
- [x] Inspected the Diffmagic umbrella submodule layout, installer, Maven project metadata, Difftastic Cargo metadata and current example runner.
- [x] Created this project workspace and recorded the initial architecture and decisions.

## Not yet done

- [ ] Implement or test any GitHub Actions workflow.
- [ ] Build, publish or validate a Docker image.
- [ ] Prove a clean headless Diffmagic run in a fresh GitHub-hosted runner.
- [ ] Verify complete artifact contents and missing-file behavior.
- [ ] Create a reusable workflow interface and consumer template.

## Immediate next actions

1. Pin and audit the exact source commits/branches for all three repositories and inspect the actual Java entry point, Python stages, Difftastic invocation and output locations.
2. Implement the installer/build pipeline as a multi-stage image build; ensure the final image contains no repository source trees.
3. Add a small deterministic run command that accepts a workspace with `lhs/` and `rhs/`, invokes the full pipeline, and returns a meaningful nonzero status on failure.
4. Implement the issue-comment POC with strict command parsing, actor/issue validation, two SHA inputs, changed-file staging and artifact upload.
5. Verify with a small fixture covering modified, added, deleted and renamed files.

## Gates

- **G1 — source audit:** execution contract and exact source pins understood.
- **G2 — clean install:** fresh builder produces a minimal runtime image; no source checkout survives in the final image.
- **G3 — local/VM run:** same two-commit input produces expected Diffmagic outputs and propagates failures.
- **G4 — comment POC:** only authorized exact commands start runs; artifact is attached to the expected workflow run.
- **G5 — reusable package:** consumer can install and invoke without duplicating implementation.

No gate has passed yet. Do not report the project as runnable until supported by evidence.
