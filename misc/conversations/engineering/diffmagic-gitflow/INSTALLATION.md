# Installation and runtime image

## Objective

Build the Diffmagic toolchain once from public upstream sources and publish a reusable runtime image. A normal analysis run should pull/use this image rather than cloning and compiling all repositories.

**Public-only requirement:** installation must not use private development forks, private repositories, personal access tokens or other GitHub credentials. The source clone/build must be reproducible by an ordinary user.

## Public source inputs

| Role | Public repository | Initial revision |
|---|---|---|
| Umbrella | \`https://github.com/Diffmagic/Diffmagic.git\` | \`main\` at \`cd663e03084108d6290bf93d6c46629e6d3d5b60\` |
| Java/JDT + Python | \`https://github.com/Bitroix1/diffmagic.git\` | Umbrella gitlink \`aa35f2546c879a247102c7b7365a818cab32f572\` |
| Customized Difftastic | \`https://github.com/peleghila/difftastic_for_diffmagic.git\` | Umbrella gitlink \`5db893726257c79ead436867f4d2e9ec4fbef06d\`; then switch to \`diffmagic\` branch |
| Change viewer | \`https://github.com/Bitroix1/change_viewer.git\` | Umbrella gitlink \`e726e9a64ebe5a889d9015d28ce3e6665394c279\` |

The umbrella's \`main\` currently points to commit \`cd663e03084108d6290bf93d6c46629e6d3d5b60\` ("added submodules"). Its \`.gitmodules\` maps all three submodule paths to the public HTTPS remotes above. The gitlinks match the supplied pinned SHAs.

### Why the submodule repair matters

The umbrella previously contained gitlink entries (mode \`160000\`) for \`diffmagic\`, \`difftastic_for_diffmagic\` and \`change_viewer\`, but no \`.gitmodules\`. A gitlink records a commit SHA, not a remote URL. Without \`.gitmodules\`, a fresh recursive clone has no URL mapping and cannot initialize those submodules.

The repair commit \`cd663e0...\` added \`.gitmodules\` and registered the three public remotes while retaining the pinned gitlinks. This fix is present in the current public umbrella \`main\`.

## Reconstructing the repaired checkout

For a fresh installation, start with:

\`\`\`bash
git clone --recurse-submodules https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic
git submodule update --init --recursive
\`\`\`

If repairing an older checkout where the gitlink directories are empty/broken and \`.gitmodules\` is absent, first update the umbrella checkout to the commit containing the repair (currently \`cd663e0...\`), then run:

\`\`\`bash
git checkout HEAD -- .gitmodules
git submodule sync --recursive
git submodule update --init --recursive
\`\`\`

The original repair procedure for recreating missing submodule registrations manually is recorded in [EVIDENCE.md](EVIDENCE.md). Do not run \`rm -rf\` against populated submodule directories or user changes; that destructive cleanup is only appropriate for confirmed empty/broken placeholders in a disposable checkout.

## Additional compatibility steps required by the current pipeline

After submodules are populated, the umbrella expects a directory named \`difftastic\`, while the submodule path is \`difftastic_for_diffmagic\`. Create the compatibility symlink:

\`\`\`bash
ln -sfn difftastic_for_diffmagic difftastic
\`\`\`

The parent-pinned Difftastic commit \`5db8937...\` does not contain \`diffmagic.sh\`. The public Difftastic repository's \`diffmagic\` branch does contain it. The observed branch head at the time of inspection was \`c83b1885c57b4fa3ff568e78a789f1ec072904dd\`.

Switch the submodule to that branch:

\`\`\`bash
git -C difftastic_for_diffmagic fetch origin
git -C difftastic_for_diffmagic checkout diffmagic
\`\`\`

**Reproducibility requirement:** the branch name is mutable. After checkout, record \`git -C difftastic_for_diffmagic rev-parse HEAD\` and use that exact SHA as the Difftastic build input. The currently observed head \`c83b188...\` is an audit observation, not yet a validated final pin. Confirm it still contains the required script before building.

The clean-install validation must verify:
- \`git submodule status --recursive\` and each submodule's expected origin;
- \`test -L difftastic\` and that it resolves to \`difftastic_for_diffmagic\`;
- \`test -f difftastic_for_diffmagic/diffmagic.sh\`;
- the exact commit SHA of every checked-out repository;
- the entire setup succeeds without credentials or prompts.

## Runtime image design

Use a multi-stage Dockerfile.

**Builder stage**
- Install build dependencies: JDK, Maven, Rust toolchain, C/C++ compiler and only required Python build dependencies.
- Clone/check out the public source repositories at explicit immutable revisions.
- Initialize public submodules; apply the symlink and Difftastic branch/pin compatibility steps.
- Apply only narrowly scoped, documented build/runtime compatibility patches.
- Compile Java classes and collect only required Maven runtime dependencies.
- Build the customized \`difft\` executable using Cargo release mode.
- Prepare the exact Python scripts/modules and runtime dependencies.
- Assemble a runtime payload in a dedicated staging directory.

**Runtime stage**
- Use a compatible minimal base.
- Install only runtime libraries and runtimes needed by Java, Python and \`difft\`.
- Copy compiled Java classes/JAR dependencies, the \`difft\` executable, required Python runtime scripts/modules and wrappers.
- Include source revision labels/provenance.
- Do not copy source checkouts, \`.git\`, Maven \`target\` trees wholesale, Cargo registry/target, test fixtures, compilers, package caches or build-only dependencies.

Runtime Python scripts are allowed where they are required for execution; the prohibition is against carrying full upstream source checkouts and build leftovers. Determine the exact runtime script set from the real call graph rather than copying the whole repository.

## Persistent image and cache

Initial registry target: GHCR. Publish a versioned image from a trusted installation workflow. Use immutable image digests in run workflows; human-readable tags are aliases only.

Use BuildKit/buildx layer caching to accelerate builds. The runtime image itself must be independently executable and must not need source repositories or build tools at run time.

The intended public adoption model requires the Gitflow repository/workflow and runtime image to be accessible to external users. The Gitflow repository is currently private; making it public is a separate release decision/action. Do not use private source repositories as a workaround.

## Installation interface

Target UX:
- a manual GitHub Actions installation workflow for maintainers;
- optionally a small \`install\` command for local/self-hosted installation;
- a single source of truth for source pins and compatibility patches.

Do not build separate, drifting installation implementations. First stabilize the build contract; then have the command and workflow call the same scripts.

## Runtime interface

Target UX:
- a \`run\` command accepting prepared \`lhs/\` and \`rhs/\` directories, output directory and optional metadata;
- deterministic output paths and meaningful exit codes;
- no Maven/Cargo builds or source downloads during execution.

## Known upstream integration risks to audit

The umbrella developer installer \`.cursor/cloud-agent-install-manual.sh\` is a broad environment bootstrap, not a production image builder. It installs a large toolchain, modifies system configuration, initializes submodules and applies compatibility workarounds. Do not copy it wholesale into the runtime stage.

The current \`validation/run-paper-example.sh\`:
- stages inputs under \`difftastic/Files/lhs\` and \`rhs\`;
- calls \`setup-difft-json-paths.sh\` to work around a hardcoded Windows JSON path;
- invokes Maven to construct a classpath at run time;
- invokes Java \`Main\`;
- uses \`|| true\` on the Java invocation, which can mask a pipeline failure;
- copies a set of result files.

These are audit leads, not a verified runtime contract. Trace the full call graph, replace build-at-run-time and permissive failure handling, and validate outputs before declaring the image complete.
