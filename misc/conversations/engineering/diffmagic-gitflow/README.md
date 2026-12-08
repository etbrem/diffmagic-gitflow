# Diffmagic GitHub Actions Gitflow

## Purpose

Build a reusable, GitHub-native way to execute the Diffmagic pipeline between two commits of a Git repository. GitHub Actions provides an ephemeral Linux VM for input preparation and execution; the resulting files are published as a workflow artifact.

The project begins with a proof of concept driven by a command in a GitHub issue comment. The longer-term deliverable is an installation workflow/command plus a run workflow/command, packaged so another repository can adopt the pipeline with minimal setup.

## Scope

- Install/build the three required repositories: [Diffmagic umbrella](https://github.com/personal34/Diffmagic), [diffmagic2](https://github.com/personal34/diffmagic2), and [difftastic_for_diffmagic](https://github.com/personal34/difftastic_for_diffmagic).
- Fix integration/build/runtime defects that prevent a clean headless installation and execution. Preserve the legacy semantic pipeline; do not substitute the experimental structural-export adapter.
- Produce a persistent runtime image containing compiled binaries, required runtime dependencies and scripts, but not source repositories, Git metadata, build trees or other source leftovers.
- Trigger a run from a GitHub issue comment, prepare both sides from two commit SHAs, execute Diffmagic, and upload outputs as an artifact.
- Evolve the POC into a reusable workflow/template for consumer repositories.

## Non-goals for the first POC

- Redesigning Diffmagic algorithms or identity propagation.
- Building a hosted service, database, or long-lived execution server.
- Running arbitrary commands supplied in issue comments.
- Solving the missing-file behavior in the Diffmagic implementation itself. The POC uses empty counterpart files as a temporary workaround.
- Including full source checkouts in the runtime image.

## Current status

<badge>Documentation and initial design</badge>

The repository was empty at project start. Shared playbooks have been copied from `personal34/ws-diffmagic`; this workspace records the initial architecture, decisions, POC contract, installation design, security model and staged plan. No workflow, Dockerfile, installer or runner has been implemented or executed yet.

Start with [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md) and [NEXT_PROMPT](NEXT_PROMPT).
