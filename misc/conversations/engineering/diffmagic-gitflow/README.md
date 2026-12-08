# Diffmagic GitHub Actions Gitflow

## Purpose

Build a reusable, GitHub-native way to execute the Diffmagic pipeline between two source trees. Inputs may be two explicitly selected GitHub directories (useful for curated examples) or the before/after commits of a repository. GitHub Actions provides an ephemeral Linux VM for input preparation and execution; outputs are eventually published as a workflow artifact.

The longer-term deliverable is an installation workflow/command plus a run workflow/command, packaged so another repository can adopt the pipeline with minimal setup.

## Scope

- Build from the public Diffmagic umbrella, Java/JDT + Python submodule and customized Difftastic submodule.
- Use only the diff-files/ examples from public Bitroix1/change_viewer, combined with Difftastic's Files/ examples for validation. Do not initialize/build/package the change_viewer application.
- Fix integration/build/runtime defects that prevent clean headless installation and execution. Preserve the legacy semantic pipeline; do not substitute the experimental structural-export adapter.
- Produce a persistent runtime image containing compiled binaries, required runtime dependencies and scripts, but not source repositories, Git metadata, build trees or example fixtures.
- Support two future input modes: explicit lhs/rhs GitHub directory URLs, or before/after commit SHAs with changed-file-only staging.
- Eventually trigger runs from a GitHub issue comment, execute Diffmagic and upload outputs as an artifact.
- Evolve the POC into a reusable workflow/template for consumer repositories.

## Non-goals for the first POC

- Redesigning Diffmagic algorithms or identity propagation.
- Building a hosted service, database or long-lived execution server.
- Provisioning a persistent VPS; the intended compute is GitHub-hosted ephemeral runners.
- Running arbitrary commands supplied in issue comments.
- Solving missing-file behavior by changing Diffmagic algorithms; empty counterpart files are the temporary input-preparation workaround.
- Including full source checkouts or validation fixtures in the runtime image.

## Current status

**Status:** A user-run Linux session successfully cloned the public sources, initialized only the two code submodules, fetched the examples subtree, built Difftastic and ran the Maven-driven pipeline. This is partial validation only: the Maven POM was copied from another checkout and its contents are pending user input; clean reproducibility and container-image validation remain open. The user confirms the Kafka output was acceptable and says to ignore the incidental `Prog.java` log line. Difftastic should follow the public `diffmagic` branch.

The exact transcript-derived flow and caveats are in [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md). See [INDEX.md](INDEX.md), [PROGRESS.md](PROGRESS.md), [INSTALLATION.md](INSTALLATION.md), [EVIDENCE.md](EVIDENCE.md) and [NEXT_PROMPT](NEXT_PROMPT).


## Current execution design (PR #2)

The reusable workflow now uses independent optional selectors: lhs and rhs are GitHub tree-directory URLs; before and after are full commit SHAs. Exactly one selector is required for each side. before always materializes LHS and after always materializes RHS. Directory inputs are recursively materialized with relative paths preserved. A before/after commit pair uses GitHub's compare API and retrieves only changed files, including old/new rename paths.

The reusable workflow restores the exact compiled Difftastic and Maven caches populated by install-diffmagic.yml; a cache miss fails early and directs an operator to run the installation workflow. It does not clone/build upstream source in response to an issue command. See PROGRESS.md for implementation and validation status.

Known upstream semantic limitations remain: empty Java sides, added/deleted files and duplicate basenames are not reliably supported by the current Java/Difftastic pipeline. Materialization does not claim to solve those algorithmic issues.
