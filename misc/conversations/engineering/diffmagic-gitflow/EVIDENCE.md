# Source audit evidence

**Audit date:** 2026-12-08  
**Status:** Initial repository inspection only; no build or execution verification.

## Repositories observed

| Role | Repository | Observed default branch | Notes |
|---|---|---|---|
| Umbrella | `personal34/Diffmagic` | `main` | Private; inspected branch head `4a9f2008def0f498e15006392499624dd13b49f7`; tree contains gitlinks for Java, Difftastic and change viewer |
| Java/Python | `personal34/diffmagic2` | `main` | Private; Maven project and Python processing scripts |
| Difftastic fork | `personal34/difftastic_for_diffmagic` | `a_star_module` | Private; inspected branch head `f84dbb27999bcac0c698d5c54b3bbffe6bdb1788`; Rust Cargo project, binary target `difft` |

## Umbrella repository observations

At the inspected `main` tree:
- `diffmagic` is a gitlink at `51752546fecc1a3ff77099358dcea55689e33053`.
- `difftastic` is a gitlink at `dd519b3bf8f1b7b1b19b54ff1a8d34e326852324`.
- `change_viewer` is a gitlink at `e726e9a64ebe5a889d9015d28ce3e6665394c279`.
- Top-level tracked runtime-related scripts include `.cursor/cloud-agent-install-manual.sh`, `validation/run-paper-example.sh` and `validation/setup-difft-json-paths.sh`.
- No top-level README.md was present in the inspected tree.

The umbrella `.gitmodules` maps `diffmagic` to `https://github.com/personal34/diffmagic2.git` and `difftastic` to `https://github.com/personal34/difftastic_for_diffmagic.git`; `change_viewer` maps to `Bitroix1/change_viewer`. The inspected umbrella gitlinks are Java `51752546fecc1a3ff77099358dcea55689e33053` and Difftastic `dd519b3bf8f1b7b1b19b54ff1a8d34e326852324`, which differ from the inspected branch heads above. Decide and record the intended reproducible pin set; do not silently build branch heads instead of the umbrella gitlinks (or vice versa).

## Developer installer observations

`.cursor/cloud-agent-install-manual.sh` installs a broad Ubuntu/Debian developer toolchain: C/C++ compilers, Java (Temurin 21 with fallback), Maven, Rust stable, Python/networkx, and supporting tools. It also:
- writes `/etc/profile.d/diffmagic-toolchain.sh`;
- sets Maven compiler source/target overrides;
- sets Rust linker flags;
- creates a `python` symlink for a Java subprocess assumption;
- links workspace forks or initializes submodules;
- handles a nested Dart parser submodule URL issue;
- invokes a JSON-path setup helper.

This is useful compatibility evidence, but it is not a minimal runtime installer and should not be copied wholesale into the final image.

## Java/Python repository observations

- Maven project: `diffmagicmaven/pom.xml`.
- Artifact coordinates: `com.diffmagic:diffmagicmaven:0.0.1-SNAPSHOT`.
- The inspected POM declares Java release 17 and Eclipse JDT Core 3.44.0, Gson 2.8.9, org.json 20231013 and JUnit 4.13.2 (test scope).
- Top-level Python scripts include `novel_components.py`, `precompute_diffs.py` and `structural_match_adapter.py`.
- The structural adapter exists but is not the intended pipeline for this project. Preserve the legacy semantic pipeline.
- The repository tree includes a Maven `target/` directory; do not copy it wholesale without determining which compiled classes are needed.

## Difftastic observations

- Cargo package is `difftastic` version 0.16.0, Rust edition 2018.
- Binary target is named `difft` at `src/main.rs`.
- It uses vendored tree-sitter grammars, including C/C++ parser build dependencies. Runtime packaging should need the compiled binary, not the Cargo tree or vendor source.

## Headless execution context from prior audit

A recent review of the umbrella Java entry point found that `Main.java` uses JDT's `ASTParser` directly and does not launch the Eclipse IDE. Therefore an Eclipse GUI is not inherently required by the parser architecture. This is prior inspection evidence only: a clean end-to-end headless command has not yet been verified. The runtime audit must still identify all external process, display, filesystem and working-directory assumptions.

## Current example-runner observations

`validation/run-paper-example.sh`:
- stages `lhs/` and `rhs/` into `difftastic/Files`;
- clears old JSON/log/result files;
- invokes `validation/setup-difft-json-paths.sh` because Difftastic reads JSON inputs from a hardcoded Windows path;
- builds the Java classpath with Maven at run time;
- executes `java -cp ... Main`;
- appends `|| true`, which can hide a Java/pipeline failure;
- copies a list of result files to an output directory.

This is an audit finding, not a verified working command. The Java entry point and all subprocess behavior must be traced before defining the replacement wrapper.

## Existing issue-comment gitflow precedent

Inspected `personal34/ws-xmix/.github/workflows/xmix-cpu.yml`:
- listens to `issue_comment: created`;
- uses exact commands `/run-xmix-ci` and `/run-xmix-ci-clean`;
- checks open issue state and author association (`OWNER`, `MEMBER`, `COLLABORATOR`);
- has a dedicated validation job that resolves and pins a 40-character SHA;
- uses read-only permissions for validation/execution;
- sets checkout `persist-credentials: false`;
- isolates a private dependency-fetch job with a read token and transfers its output as an artifact to a separate job with no secret;
- distinguishes issue-control and PR contexts.

Adapt the security and validation principles. Do not copy the xMix-specific command, PR target assumptions, private llama.cpp logic or test suite.

## Unverified

- Current end-to-end behavior of the legacy pipeline on a clean Ubuntu runner.
- Exact JDT Java entrypoint and all runtime dependencies.
- Exact Difftastic executable invocation and any custom environment requirements.
- Which output files are mandatory and their schemas.
- Correctness of the current submodule URL and gitlink pins.
- Whether the private source repositories are accessible to the installation workflow credential; current metadata marks all three private.
- Whether the private workflow repository can be shared with the intended consumer repositories, and whether the GHCR runtime package should be public or private.
- Final image size, startup behavior and absence of source/build leftovers.
