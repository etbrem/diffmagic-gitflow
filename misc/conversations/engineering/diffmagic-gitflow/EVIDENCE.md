# Source audit and installation evidence

**Audit date:** 2026-12-08  
**Status:** Public repository metadata, umbrella submodule registration and source-path checks verified. Clean clone, build and pipeline execution are NOT YET verified.

## Public repositories and revisions

| Role | Public repository | Revision / use | Evidence |
|---|---|---|---|
| Umbrella | Diffmagic/Diffmagic | main = `cd663e03084108d6290bf93d6c46629e6d3d5b60` | Current main head; commit message "added submodules" |
| Java/JDT + Python | Bitroix1/diffmagic | Gitlink `aa35f2546c879a247102c7b7365a818cab32f572` | Exact umbrella gitlink |
| Difftastic | peleghila/difftastic_for_diffmagic | Gitlink `5db893726257c79ead436867f4d2e9ec4fbef06d`; `diffmagic` branch observed at `c83b1885c57b4fa3ff568e78a789f1ec072904dd` | Parent pin lacks `diffmagic.sh`; branch contains it |
| Example fixtures only | Bitroix1/change_viewer | `diff-files/` at `e726e9a64ebe5a889d9015d28ce3e6665394c279` | Exact umbrella gitlink; only this subtree is wanted |

All four repositories are public. The change_viewer repository is **not** a required code dependency and must not be initialized as an umbrella submodule or included in the runtime image.

## Umbrella submodule repair

The public umbrella previously contained gitlink entries (mode 160000) for `diffmagic`, `difftastic_for_diffmagic` and `change_viewer`, but no `.gitmodules`. Gitlinks store commit IDs, not clone URLs. The repair commit:

- Commit: `cd663e03084108d6290bf93d6c46629e6d3d5b60`
- Message: `added submodules`
- Branch: `main`

added these public URL mappings:

| Path | Public remote | Gitlink |
|---|---|---|
| diffmagic | https://github.com/Bitroix1/diffmagic | aa35f2546c879a247102c7b7365a818cab32f572 |
| difftastic_for_diffmagic | https://github.com/peleghila/difftastic_for_diffmagic | 5db893726257c79ead436867f4d2e9ec4fbef06d |
| change_viewer | https://github.com/Bitroix1/change_viewer | e726e9a64ebe5a889d9015d28ce3e6665394c279 |

The commit details, `.gitmodules` content and gitlink values were inspected through GitHub's public API. This confirms the repair is present upstream, not that a fresh checkout/build has been tested.

## Required checkout procedure (no recursive submodules)

Do not run `git clone --recurse-submodules` or `git submodule update --init --recursive`. The only code submodules needed are `diffmagic` and `difftastic_for_diffmagic`:

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic
git checkout cd663e03084108d6290bf93d6c46629e6d3d5b60
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

The `change_viewer` gitlink should remain uninitialized. If recovering an old checkout with missing `.gitmodules`, check out the repair commit, restore `.gitmodules`, synchronize, and initialize only the two required paths.

The earlier manual `git submodule add` recovery procedure is not part of normal installation. It is only relevant to reconstructing a disposable checkout whose gitlink metadata/configuration is damaged; never delete populated user work.

## Fetching the change-viewer examples only

The required examples are at:

`https://github.com/Bitroix1/change_viewer/tree/e726e9a64ebe5a889d9015d28ce3e6665394c279/diff-files`

Fetch only that subtree, for example:

```bash
git clone --filter=blob:none --no-checkout https://github.com/Bitroix1/change_viewer.git change_viewer-examples
git -C change_viewer-examples sparse-checkout init --cone
git -C change_viewer-examples sparse-checkout set diff-files
git -C change_viewer-examples checkout --detach e726e9a64ebe5a889d9015d28ce3e6665394c279
```

Combine these examples with `difftastic_for_diffmagic/Files/` from the Difftastic `diffmagic` branch as a validation corpus. First inventory both layouts, preserve provenance, and handle filename collisions explicitly. Do not build change_viewer, initialize its umbrella submodule, or copy its other application/source files.

## Difftastic compatibility

The umbrella expects a `difftastic/` directory although the submodule is named `difftastic_for_diffmagic`:

```bash
ln -sfn difftastic_for_diffmagic difftastic
```

The parent-pinned Difftastic commit `5db8937...` does not contain `diffmagic.sh`; the public `diffmagic` branch does. At audit time, that branch head was `c83b1885c57b4fa3ff568e78a789f1ec072904dd`, and the script was present there.

```bash
git -C difftastic_for_diffmagic fetch origin
git -C difftastic_for_diffmagic checkout diffmagic
git -C difftastic_for_diffmagic rev-parse HEAD
```

The branch is mutable. Record the resulting SHA and use it as the immutable build input; the observed head is not yet a validated final pin.

## Existing pipeline observations

### Umbrella developer installer

`.cursor/cloud-agent-install-manual.sh` installs a broad Ubuntu/Debian toolchain (C/C++, Java, Maven, Rust, Python/networkx and supporting tools), modifies system profile/Maven/Rust settings, creates a `python` symlink for a Java subprocess assumption, links workspace forks or initializes submodules, handles a nested Dart parser submodule URL issue, and invokes a JSON-path setup helper. This is compatibility evidence, not a production installer. Do not copy it wholesale.

### Java/Python project

- Maven project: `diffmagicmaven/pom.xml`.
- Artifact: `com.diffmagic:diffmagicmaven:0.0.1-SNAPSHOT`.
- POM declares Java release 17, Eclipse JDT Core 3.44.0, Gson 2.8.9, org.json 20231013 and JUnit 4.13.2 (test scope).
- Python scripts include `novel_components.py`, `precompute_diffs.py` and `structural_match_adapter.py`.
- The structural adapter is not the intended pipeline. Preserve the legacy semantic path.

### Difftastic

- Cargo package `difftastic`, version 0.16.0, Rust edition 2018.
- Binary target `difft` at `src/main.rs`.
- Uses vendored tree-sitter grammars; final runtime should need the compiled binary, not Cargo source/cache trees.

### Headless execution and example runner

The Java entry point uses JDT's ASTParser directly and does not inherently launch Eclipse IDE; a clean end-to-end headless run remains unverified.

`validation/run-paper-example.sh` stages `lhs/` and `rhs/` under `difftastic/Files`, calls `setup-difft-json-paths.sh` for a hardcoded Windows JSON path workaround, invokes Maven to construct a classpath at run time, invokes Java `Main`, uses `|| true` (potentially masking failure), and copies result files. Trace the full call graph and replace build-at-run-time/permissive failure handling only after confirming the contract.

## Remaining validation

- [ ] Fresh public umbrella clone with no credentials configured.
- [ ] Initialize only `diffmagic` and `difftastic_for_diffmagic`; verify `change_viewer` remains uninitialized.
- [ ] Verify origins, gitlink SHAs, clean working trees and the compatibility symlink.
- [ ] Fetch only `change_viewer/diff-files` at the pinned commit and combine its examples with Difftastic's `Files/` corpus.
- [ ] Checkout Difftastic `diffmagic` branch; record immutable SHA and verify `diffmagic.sh`.
- [ ] Build Java, Difftastic and Python runtime components in a clean environment.
- [ ] Run the combined known-example corpus headlessly and inspect outputs.
- [ ] Build final image; verify no source/build leftovers or change_viewer application code.
- [ ] Verify execution does not clone sources or compile during runtime.

## Existing issue-comment Gitflow precedent (future phase)

The xMix workflow uses exact commands, author-association validation, full SHA pinning, least privilege and separation of dependency-fetch from execution. Reuse the generic pattern later; do not bring private xMix dependencies into Diffmagic installation.
