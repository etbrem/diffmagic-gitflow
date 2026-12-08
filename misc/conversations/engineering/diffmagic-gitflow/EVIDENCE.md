# Source audit and installation evidence

**Audit date:** 2026-12-08  
**Status:** Public repository metadata, submodule registration and source-path checks verified. Clean clone, build and pipeline execution are NOT YET verified.

## Public repositories and revisions

All four repositories below were verified as public through GitHub repository metadata on 2026-12-08.

| Role | Public repository | Branch / pin | Evidence |
|---|---|---|---|
| Umbrella | Diffmagic/Diffmagic | main = cd663e03084108d6290bf93d6c46629e6d3d5b60 | Current main head; commit message "added submodules" |
| Java/JDT + Python | Bitroix1/diffmagic | Umbrella gitlink aa35f2546c879a247102c7b7365a818cab32f572 | Exact gitlink in umbrella commit |
| Difftastic | peleghila/difftastic_for_diffmagic | Umbrella gitlink 5db893726257c79ead436867f4d2e9ec4fbef06d; diffmagic branch observed at c83b1885c57b4fa3ff568e78a789f1ec072904dd | Parent pin lacks diffmagic.sh; branch contains it |
| Change viewer | Bitroix1/change_viewer | Umbrella gitlink e726e9a64ebe5a889d9015d28ce3e6665394c279 | Exact gitlink in umbrella commit |

The public umbrella main head is cd663e03084108d6290bf93d6c46629e6d3d5b60. Its .gitmodules content is:

    [submodule "diffmagic"]
        path = diffmagic
        url = https://github.com/Bitroix1/diffmagic
    [submodule "difftastic_for_diffmagic"]
        path = difftastic_for_diffmagic
        url = https://github.com/peleghila/difftastic_for_diffmagic
    [submodule "change_viewer"]
        path = change_viewer
        url = https://github.com/Bitroix1/change_viewer

GitHub metadata confirms all listed repositories are public. Public source access therefore does not require a PAT. This metadata check is not equivalent to proving a clean clone with no credentials configured.

## Upstream submodule repair

The public umbrella previously contained gitlink entries (mode 160000) for diffmagic, difftastic_for_diffmagic and change_viewer, but no .gitmodules. Gitlinks store commit IDs, not clone URLs. Without .gitmodules, git clone --recurse-submodules and git submodule update --init --recursive have no URL mapping and cannot initialize those paths.

The repair was committed to public Diffmagic/Diffmagic as:

- Commit: cd663e03084108d6290bf93d6c46629e6d3d5b60
- Message: added submodules
- Current branch: main

It added .gitmodules and registered the public remotes while retaining these pinned gitlinks:

| Path | Public remote | Pinned commit |
|---|---|---|
| diffmagic | https://github.com/Bitroix1/diffmagic | aa35f2546c879a247102c7b7365a818cab32f572 |
| difftastic_for_diffmagic | https://github.com/peleghila/difftastic_for_diffmagic | 5db893726257c79ead436867f4d2e9ec4fbef06d |
| change_viewer | https://github.com/Bitroix1/change_viewer | e726e9a64ebe5a889d9015d28ce3e6665394c279 |

The commit details, .gitmodules contents and current gitlink values were independently inspected through GitHub's public API. This confirms the repair is present upstream, not that a fresh recursive clone/build has already been tested.

## Reconstructing the repair

The supplied manual recovery procedure for a disposable checkout with confirmed empty/broken gitlink placeholders was:

    cd /path/to/Diffmagic

    # Only for confirmed empty/broken placeholders in a disposable checkout:
    rm -rf change_viewer diffmagic difftastic_for_diffmagic

    git submodule add https://github.com/Bitroix1/diffmagic diffmagic
    git -C diffmagic checkout aa35f2546c879a247102c7b7365a818cab32f572

    git submodule add https://github.com/peleghila/difftastic_for_diffmagic difftastic_for_diffmagic
    git -C difftastic_for_diffmagic checkout 5db893726257c79ead436867f4d2e9ec4fbef06d

    git submodule add https://github.com/Bitroix1/change_viewer change_viewer
    git -C change_viewer checkout e726e9a64ebe5a889d9015d28ce3e6665394c279

    git add .gitmodules change_viewer diffmagic difftastic_for_diffmagic
    git commit -m "added submodules"

For a fresh clone after the upstream repair:

    git clone --recurse-submodules https://github.com/Diffmagic/Diffmagic.git
    cd Diffmagic
    git submodule update --init --recursive

For an existing checkout where gitlinks remain but .gitmodules is missing, after checking out the repair commit:

    git checkout HEAD -- .gitmodules
    git submodule sync --recursive
    git submodule update --init --recursive

Do not run the destructive rm -rf commands against populated submodules or uncommitted user work. A normal fresh clone should not need manual git submodule add commands after the fix.

## Additional runtime compatibility steps

After submodules populate, the umbrella's scripts expect a directory named difftastic, while the submodule directory is named difftastic_for_diffmagic:

    ln -sfn difftastic_for_diffmagic difftastic

The parent-pinned Difftastic commit 5db8937... does not contain diffmagic.sh; fetching that path at the commit returns 404. The public Difftastic diffmagic branch does contain it. At audit time:
- branch diffmagic existed;
- branch head was c83b1885c57b4fa3ff568e78a789f1ec072904dd;
- diffmagic.sh was present at the branch head.

The supplied compatibility procedure is:

    git -C difftastic_for_diffmagic fetch origin
    git -C difftastic_for_diffmagic checkout diffmagic

The branch name is mutable. The installer must record the resulting git rev-parse HEAD and use that immutable SHA as build provenance. The observed c83b188... is not yet accepted as the final pin until clean-install validation succeeds.

## Existing pipeline observations to retain

### Umbrella developer installer

The .cursor/cloud-agent-install-manual.sh script installs a broad Ubuntu/Debian toolchain: C/C++ compilers, Java (Temurin 21 with fallback), Maven, Rust stable, Python/networkx and supporting tools. It also writes system profile configuration, adjusts Maven compiler settings, sets Rust linker flags, creates a python symlink for a Java subprocess assumption, links workspace forks or initializes submodules, handles a nested Dart parser submodule URL issue, and invokes a JSON-path setup helper.

This is compatibility evidence, not a production runtime installer. Do not copy it wholesale into the final image.

### Java/Python project

- Maven project: diffmagicmaven/pom.xml.
- Artifact coordinates: com.diffmagic:diffmagicmaven:0.0.1-SNAPSHOT.
- Inspected POM declares Java release 17, Eclipse JDT Core 3.44.0, Gson 2.8.9, org.json 20231013 and JUnit 4.13.2 (test scope).
- Python scripts include novel_components.py, precompute_diffs.py and structural_match_adapter.py.
- The structural adapter is not the intended pipeline. Preserve the legacy semantic path.
- Do not copy Maven target/ wholesale without identifying required runtime classes.

### Difftastic

- Cargo package difftastic, version 0.16.0, Rust edition 2018.
- Binary target difft at src/main.rs.
- Uses vendored tree-sitter grammars; final runtime should need the compiled binary, not Cargo source/cache trees.

### Headless execution

A prior review found that the Java entry point uses JDT's ASTParser directly and does not inherently launch the Eclipse IDE. A clean end-to-end headless run is still unverified; inspect all subprocess, display, filesystem and working-directory assumptions.

### Example runner

validation/run-paper-example.sh:
- stages lhs/ and rhs/ under difftastic/Files;
- calls setup-difft-json-paths.sh for a hardcoded Windows JSON path workaround;
- invokes Maven to build a classpath at runtime;
- invokes Java Main;
- uses || true, potentially hiding failure;
- copies a set of result files.

Replace runtime compilation and permissive failure handling only after tracing the actual call graph and output requirements.

## Remaining validation

- [ ] Fresh recursive clone of public umbrella with no credentials configured.
- [ ] Verify all submodule origins, gitlinks and checked-out SHAs.
- [ ] Verify difftastic symlink.
- [ ] Checkout Difftastic diffmagic branch; record immutable resulting SHA and verify diffmagic.sh.
- [ ] Determine whether change_viewer is needed in the runtime image.
- [ ] Build Java, Difftastic and Python runtime components in a clean environment.
- [ ] Run a known fixture headlessly and inspect outputs.
- [ ] Build final image and inspect it for source/build leftovers.
- [ ] Verify execution does not clone sources or compile during runtime.

## Existing issue-comment gitflow precedent (future phase)

The xMix workflow listens to issue_comment: created, uses exact commands, validates author association and issue state, pins a full commit SHA, uses read-only permissions and isolates its private dependency-fetch job from execution. Reuse the general validation/security pattern later; do not bring private xMix dependencies into Diffmagic installation.
