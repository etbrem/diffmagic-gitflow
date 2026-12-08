# Installation and runtime image

## Objective

Build the Diffmagic toolchain once from public upstream sources and publish a reusable runtime image. A normal analysis run should pull/use this image rather than cloning and compiling all repositories.

**Public-only requirement:** installation must not use private development forks, private repositories, personal access tokens or other GitHub credentials. The source clone/build must be reproducible by an ordinary user.

## Public source inputs

| Role | Public repository | Revision / use |
|---|---|---|
| Umbrella | `https://github.com/Diffmagic/Diffmagic.git` | `main` at `cd663e03084108d6290bf93d6c46629e6d3d5b60` |
| Java/JDT + Python | `https://github.com/Bitroix1/diffmagic.git` | Umbrella gitlink `aa35f2546c879a247102c7b7365a818cab32f572` |
| Customized Difftastic | `https://github.com/peleghila/difftastic_for_diffmagic.git` | Umbrella gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`; then switch to `diffmagic` branch and pin its resolved SHA |
| Change-viewer examples only | `https://github.com/Bitroix1/change_viewer.git` | Read only `diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279`; do not initialize or build the repository |

The umbrella's `main` currently points to commit `cd663e03084108d6290bf93d6c46629e6d3d5b60` ("added submodules"). Its `.gitmodules` maps all three submodule paths to public HTTPS remotes. The gitlinks match the supplied pinned SHAs.

### Why the submodule repair matters

The umbrella previously contained gitlink entries (mode `160000`) for `diffmagic`, `difftastic_for_diffmagic` and `change_viewer`, but no `.gitmodules`. A gitlink records a commit SHA, not a remote URL. Without `.gitmodules`, Git cannot initialize those submodules. The repair commit `cd663e0...` added the URL mappings while retaining the pinned gitlinks.

## Reconstructing the required checkout

Do **not** use `--recurse-submodules` or `git submodule update --init --recursive`: the `change_viewer` repository is not a runtime dependency. We need only its example fixtures under `diff-files/`.

For a fresh checkout, initialize only the two required code submodules:

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic
git checkout cd663e03084108d6290bf93d6c46629e6d3d5b60
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

If repairing an older checkout where the gitlink directories are empty/broken and `.gitmodules` is absent, first check out the umbrella repair commit, then restore and synchronize its submodule configuration:

```bash
git checkout cd663e03084108d6290bf93d6c46629e6d3d5b60
git checkout HEAD -- .gitmodules
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

Do not run destructive cleanup against populated submodule directories or user changes. The manual reconstruction procedure for a disposable checkout is retained in [EVIDENCE.md](EVIDENCE.md).

## Example fixture sources

The test/example corpus should combine two sources, without treating either examples directory as an additional runtime dependency:

1. Difftastic examples: `difftastic_for_diffmagic/Files/` from the checked-out `diffmagic` branch.
2. Change-viewer examples: `diff-files/` from `Bitroix1/change_viewer` at commit `e726e9a64ebe5a889d9015d28ce3e6665394c279`.

Fetch only the required `diff-files/` subtree from change_viewer. For example, use a filtered sparse checkout at the exact commit:

```bash
git clone --filter=blob:none --no-checkout https://github.com/Bitroix1/change_viewer.git change_viewer-examples
git -C change_viewer-examples sparse-checkout init --cone
git -C change_viewer-examples sparse-checkout set diff-files
git -C change_viewer-examples checkout --detach e726e9a64ebe5a889d9015d28ce3e6665394c279
```

The build/validation process should inventory both directories, understand their layouts, and combine them into one maintained fixture corpus. Keep source provenance clear and avoid silently overwriting same-named fixtures; use source-specific subdirectories or explicit collision handling where needed. Do not copy the rest of change_viewer, initialize its umbrella submodule, or build its application.

## Additional compatibility steps required by the current pipeline

The umbrella expects a directory named `difftastic`, while the submodule path is `difftastic_for_diffmagic`. Create the compatibility symlink:

```bash
ln -sfn difftastic_for_diffmagic difftastic
```

The parent-pinned Difftastic commit `5db8937...` does not contain `diffmagic.sh`. The public Difftastic repository's `diffmagic` branch does contain it. The observed branch head at inspection was `c83b1885c57b4fa3ff568e78a789f1ec072904dd`.

```bash
git -C difftastic_for_diffmagic fetch origin
git -C difftastic_for_diffmagic checkout diffmagic
git -C difftastic_for_diffmagic rev-parse HEAD
```

**Reproducibility requirement:** record the resulting immutable SHA and use it as the Difftastic build input. The observed `c83b188...` is an audit observation, not yet a validated final pin. Confirm it contains the required script before building.

Clean-install validation must verify:
- only `diffmagic` and `difftastic_for_diffmagic` are initialized as umbrella submodules;
- their origins, exact SHAs and working trees;
- `change_viewer` remains uninitialized in the umbrella checkout;
- the sparse examples checkout contains only the needed `diff-files/` tree at the expected commit;
- `test -L difftastic` and that it resolves to `difftastic_for_diffmagic`;
- `test -f difftastic_for_diffmagic/diffmagic.sh`;
- the complete setup succeeds without credentials or prompts.

## Runtime image design

Use a multi-stage Dockerfile.

**Builder stage**
- Install build dependencies: JDK, Maven, Rust toolchain, C/C++ compiler and only required Python build dependencies.
- Clone/check out the public source repositories at explicit immutable revisions.
- Initialize only the two required code submodules; do not recursively initialize the unused change_viewer submodule.
- Fetch only change_viewer's `diff-files/` examples at the pinned commit, preferably via filtered sparse checkout.
- Apply the symlink and Difftastic branch/pin compatibility steps.
- Compile Java classes and collect only required Maven runtime dependencies.
- Build the customized `difft` executable using Cargo release mode.
- Prepare the exact Python scripts/modules and runtime dependencies.
- Assemble a runtime payload in a dedicated staging directory.

**Runtime stage**
- Use a compatible minimal base.
- Install only runtime libraries and runtimes needed by Java, Python and `difft`.
- Copy compiled Java classes/JAR dependencies, the `difft` executable, required Python runtime scripts/modules and wrappers.
- Include source revision labels/provenance.
- Do not copy source checkouts, `.git`, Maven `target` trees wholesale, Cargo registry/target, test fixtures, compilers, package caches or build-only dependencies. Examples belong in the validation/test corpus, not the production runtime image unless a later runtime contract explicitly requires them.

Runtime Python scripts are allowed where required for execution; the prohibition is against carrying full upstream source checkouts and build leftovers. Determine the exact runtime script set from the real call graph rather than copying the whole repository.

## Persistent image and cache

Initial registry target: GHCR. Publish a versioned image from a trusted installation workflow. Use immutable image digests in run workflows; human-readable tags are aliases only.

Use BuildKit/buildx layer caching to accelerate builds. The runtime image itself must be independently executable and must not need source repositories or build tools at run time.

The intended public adoption model requires the Gitflow repository/workflow and runtime image to be accessible to external users. The Gitflow repository is currently private; making it public is a separate release decision/action. Do not use private source repositories as a workaround.

## Installation and runtime interfaces

Target UX:
- a manual GitHub Actions installation workflow for maintainers;
- optionally a small `install` command for local/self-hosted installation;
- a `run` command accepting prepared `lhs/` and `rhs/` directories, output directory and optional metadata;
- one source of truth for source pins and compatibility patches.

Do not build separate, drifting installation implementations. First stabilize the build contract; then have the command and workflow call the same scripts. Runtime execution must not run Maven/Cargo builds or download source repositories.

## Known upstream integration risks to audit

The umbrella developer installer `.cursor/cloud-agent-install-manual.sh` is a broad environment bootstrap, not a production image builder. It installs a large toolchain, modifies system configuration, initializes submodules and applies compatibility workarounds. Do not copy it wholesale into the runtime stage.

The current `validation/run-paper-example.sh` stages inputs under `difftastic/Files/lhs` and `rhs`, calls `setup-difft-json-paths.sh` for a hardcoded Windows JSON path workaround, invokes Maven to construct a classpath at run time, invokes Java `Main`, uses `|| true` on the Java invocation (potentially masking failure), and copies result files.

These are audit leads, not a verified runtime contract. Trace the full call graph, replace build-at-run-time and permissive failure handling, and validate outputs before declaring the image complete.
