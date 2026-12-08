# Installation and runtime image

## Objective

Build the Diffmagic toolchain once and publish a reusable runtime image. A normal analysis run should pull/use this image rather than cloning and compiling all repositories.

## Source inputs

The installation process must clone or check out these repositories:
- `personal34/Diffmagic` — umbrella orchestration and integration scripts;
- `personal34/diffmagic2` — Java/JDT pipeline and Python result-processing code;
- `personal34/difftastic_for_diffmagic` — customized Rust Difftastic.

Record exact commit SHAs for all three in image labels and build provenance. Avoid tracking a moving branch as the only reproducibility record. The umbrella repository currently records gitlinks for `diffmagic` and `difftastic`; inspect and reconcile those pins with the intended forks before building. The current Difftastic fork's observed default branch is `a_star_module`.

## Multi-stage build

Use a multi-stage Dockerfile:

**Builder stage**
- Install OS build dependencies, JDK, Maven, Rust toolchain, C/C++ compiler and Python build/runtime dependencies.
- Clone the exact pinned commits.
- Apply narrowly scoped compatibility patches, each documented and preferably maintained as patch files in this repository.
- Compile Java classes and collect required Maven runtime JARs.
- Build the customized `difft` executable with Cargo release profile.
- Prepare Python runtime dependencies.
- Assemble only the runtime payload in a dedicated staging directory.

**Runtime stage**
- Start from a small compatible base image.
- Install only shared libraries and runtime components needed by Java, Python and `difft`.
- Copy in compiled Java classes/JARs, the `difft` binary, required Python scripts/modules and the run/install wrappers.
- Set explicit environment variables and entrypoint.
- Include source revision labels and build metadata.
- Do not copy source directories, `.git`, Maven `target` build tree wholesale, Cargo registry/target, test fixtures, compiler toolchains or package caches.

The final image may contain executable orchestration scripts and Python source files required at runtime; "no sources" means no upstream project checkouts or compiler/build source trees. Confirm whether any runtime Python scripts are required, and package only those exact scripts.

## Persistent image and cache

Initial target: GitHub Container Registry (GHCR), under this repository's package namespace. The installation workflow is explicitly dispatched from a trusted branch and publishes a versioned image. Use immutable digests in run workflows; tags such as `latest` or `stable` are convenience aliases only.

Use BuildKit/buildx layer caching to speed up future image builds. Do not confuse a build cache with the runtime image. The published image must remain independently executable and must not require source repositories at run time.

## Installation interface

Target UX:
- a manual GitHub Actions installation workflow for trusted maintainers;
- a small `install` command/wrapper for local or self-hosted use, if useful;
- configuration for source pins, compatibility patches and image tag/digest.

Do not implement a local command until the build contract is stable. Avoid maintaining two independent installation implementations; the command should call the same script/workflow logic.

## Runtime interface

Target UX:
- a `run` command accepting prepared `lhs/` and `rhs/` directories, output directory and optional metadata;
- the reusable workflow invokes the same command inside the published image;
- deterministic output paths and meaningful exit codes;
- no Maven, Cargo or source downloads during a run.

## Known upstream integration risks to audit

The current umbrella installer `.cursor/cloud-agent-install-manual.sh` is a developer-environment bootstrap, not a production image builder. It installs a large toolchain, modifies system configuration, initializes submodules, and includes compatibility workarounds. Do not copy it wholesale into the runtime stage.

The current `validation/run-paper-example.sh`:
- stages inputs under `difftastic/Files/lhs` and `rhs`;
- calls `setup-difft-json-paths.sh` to work around a hardcoded Windows JSON path;
- invokes Maven to construct a classpath at run time;
- invokes Java `Main`;
- uses `|| true` on the Java invocation, which can mask a failed pipeline;
- archives a set of known output files.

These are audit leads, not an endorsement of the script as the final runtime interface. Replace build-at-run-time and permissive failure handling with a compiled runtime and explicit status/output validation. Inspect the Java and Python code to determine exact runtime files and all hidden path assumptions before implementing fixes.
