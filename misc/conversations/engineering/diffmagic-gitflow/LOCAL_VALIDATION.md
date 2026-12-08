# Local installation and execution log

**Validation date:** 2026-12-08  
**Environment:** User-run Linux machine; shell prompt shows an activated Python virtual environment. The transcript does not include the OS release, Java version, Maven version, Python version or Java/Maven environment variables.  
**Result:** Public checkout, submodule initialization, fixture checkout, Rust release build and Maven build/run commands completed without reported command failures. The user confirms the Kafka output was acceptable; ignore the incidental `Prog.java` log line. The Maven POM used was copied from another local checkout; its details will be supplied later and remain an explicit placeholder.

This document records what was actually run. It distinguishes transcript evidence from expected/canonical pins and unresolved observations.

## 1. Clone the public umbrella and initialize only code submodules

```bash
git clone https://github.com/Diffmagic/Diffmagic.git
cd Diffmagic/
git checkout --detach cd663e03084108d6290bf93d6c46629e6d3d5b60
git submodule sync
git submodule update --init -- diffmagic difftastic_for_diffmagic
```

Observed revisions:

| Component | Observed SHA |
|---|---|
| Umbrella | `cd663e03084108d6290bf93d6c46629e6d3d5b60` |
| Java/Python `diffmagic` submodule | `aa35f2546c879a247102c7b7365a818cab32f572` |
| Difftastic parent gitlink | `5db893726257c79ead436867f4d2e9ec4fbef06d` |
| `change_viewer` gitlink | `e726e9a64ebe5a889d9015d28ce3e6665394c279`, left uninitialized |

The recorded `git submodule status` was:

```text
-e726e9a64ebe5a889d9015d28ce3e6665394c279 change_viewer
 aa35f2546c879a247102c7b7365a818cab32f572 diffmagic (aa35f25)
 5db893726257c79ead436867f4d2e9ec4fbef06d difftastic_for_diffmagic (0.64.0-2-g5db893726)
```

This confirms selective initialization: no recursive submodule update was used and the `change_viewer` gitlink remained uninitialized.

## 2. Check out the Difftastic integration branch and create the expected directory alias

The transcript ran:

```bash
git -C difftastic_for_diffmagic fetch origin diffmagic
git -C difftastic_for_diffmagic checkout diffmagic
ln -sfn difftastic_for_diffmagic difftastic
```

The checkout switched to a local `diffmagic` branch tracking `origin/diffmagic`. **The transcript did not run `git rev-parse HEAD` after this checkout.** Therefore the exact immutable branch commit used by this run is not established by the checkout output alone.

The required source selection is the public `diffmagic` branch. The user confirms that following this branch is sufficient; a separate immutable SHA pin is not required. Record the resolved branch HEAD at image-build time for traceability, but do not block on reconciling it with the earlier candidate SHA.

The symlink is required because Java expects a directory named `difftastic` while the submodule directory is named `difftastic_for_diffmagic`.

## 3. Fetch only the change-viewer examples subtree

The commands were:

```bash
git clone --filter=blob:none --no-checkout \
  https://github.com/Bitroix1/change_viewer.git \
  change_viewer-examples
git -C change_viewer-examples sparse-checkout init --cone
git -C change_viewer-examples sparse-checkout set diff-files
git -C change_viewer-examples checkout --detach \
  e726e9a64ebe5a889d9015d28ce3e6665394c279
find change_viewer-examples/diff-files -maxdepth 2 -type d
```

The checkout showed the three intended projects: `0-kafka`, `1-maven-scm` and `2-flink`. No change-viewer application build was performed.

## 4. Satisfy the absolute Difftastic JSON-path assumption

The local run created the developer-machine path expected by the Rust code and pointed it at this checkout:

```bash
sudo mkdir -p /mnt/c/Users/Bitroix/Desktop/Technion/Diff
sudo ln -sfn "$(pwd)/difftastic" \
  /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic
ls -l /mnt/c/Users/Bitroix/Desktop/Technion/Diff/difftastic
```

The resulting symlink target shown in the log was:

```text
/home/et/workspace/technion/diffmagic-tmp2/Diffmagic/difftastic
```

This is a local workaround, not a portable runtime fix. The final container must not depend on this host-specific path.

## 5. Build the customized Difftastic binary

The transcript changed into the `difftastic` symlink and ran:

```bash
cd difftastic
cargo build --release
./target/release/difft --version
```

Observed result:

- Cargo release build completed: `Finished release [optimized] target(s) in 2m 21s`.
- Binary identified itself as `Difftastic 0.65.0`.
- Reported revision: `5db893726 2025-06-16`.
- Toolchain: `1.75.0`.
- System: `linux x86_64`.

**Branch policy:** the required source is the public `diffmagic` branch. Record its resolved HEAD in build metadata for traceability; an immutable SHA pin is not required.

## 6. Stage the Kafka example pair

The transcript then ran from the umbrella checkout:

```bash
FILES=difftastic/Files
rm -rf "$FILES/lhs" "$FILES/rhs"
cp -a change_viewer-examples/diff-files/0-kafka/lhs "$FILES/"
cp -a change_viewer-examples/diff-files/0-kafka/rhs "$FILES/"
find "$FILES/lhs" -type f | sort
find "$FILES/rhs" -type f | sort
```

The recorded output for the first listing was:

```text
difftastic/Files/lhs/core/src/main/java/kafka/server/mirror/MirrorCoordinator.java
difftastic/Files/lhs/core/src/main/java/kafka/server/mirror/MirrorMetadataManager.java
```

The recorded output for the second listing also contained paths beginning with `difftastic/Files/lhs/`, rather than `difftastic/Files/rhs/`. This may be a transcription error, but it must be checked rather than assumed away.

## 7. Maven build and execution

Before building, the transcript copied a POM from a **different existing local checkout**:

```bash
cd diffmagic/diffmagicmaven/
cp ~/workspace/technion/diffmagic-tmp/Diffmagic/diffmagic/diffmagicmaven/pom.xml .
mvn -q package dependency:build-classpath -Dmdep.outputFile=cp.txt
mvn -q compile exec:java
```

Both Maven commands returned to the shell without a reported error. The copied POM was a local modification to the fresh clone. Its content/diff was not included in the transcript, so it cannot be established whether it was identical to the root `pom.xml` later committed to this Gitflow repository by PR #3. The current Actions workflow now copies that committed root POM into the upstream Maven project and tests it explicitly. Do not retroactively claim the earlier local run used the same file.

The execution log showed the Java entry point parsing `Prog.java`, reporting 107 edges, and writing `lhs.json` and `rhs.json`. It then reported:

- `diffmagic.sh` completed with exit code 0 and wrote `result.txt`;
- `novel_components.py` completed with exit code 0 and wrote `diff_components.json` (reported 0 components);
- `precompute_diffs.py` completed with exit code 0 and wrote `precomputed_diffs.json` (reported one file, `Modified+Prog.java`, one hunk and 56 lines);
- `log.txt` was saved.

The transcript establishes that the Java entry point and its shell/Python subprocess sequence ran to completion for the input it actually read. The user confirms that the Kafka output was acceptable and explicitly says to ignore the incidental `Prog.java` log line. Do not treat it as a Kafka failure. The RHS `find` output repeats the `lhs/` prefix in the pasted transcript; retain that as a transcript anomaly, not a blocker.

## 8. What this run establishes

| Gate | Result | Qualification |
|---|---|---|
| Public umbrella clone | Passed | Public HTTPS clone completed |
| Selective code-submodule initialization | Passed | Exact Java/Python and parent Difftastic gitlink SHAs recorded; change_viewer remained uninitialized |
| Examples-only checkout | Passed | Sparse checkout of `diff-files/`; three fixture project directories listed |
| Difftastic branch checkout | Passed | Public `diffmagic` branch is the required selector; record resolved HEAD as build provenance |
| Difftastic release build | Passed | Cargo completed; binary version/revision conflicts with prior source audit and needs reconciliation |
| Maven package/classpath build | Passed with local modification | Copied POM contents are pending; placeholder retained until user supplies it |
| Headless Java-to-shell/Python execution | Passed for Kafka example | User confirms output was acceptable; ignore incidental `Prog.java` line |
| Correct semantic result | User-confirmed acceptable Kafka output | User confirms the Kafka output was OK; ignore the incidental `Prog.java` line |
| Clean reproducible install | Not established | POM details are pending; portable path fix and image validation remain |
| Container image | Not tested | No Docker build or image inspection in this run |

## 9. Required follow-up evidence

1. **POM placeholder:** user will provide the POM later; until then, do not guess its contents or diff.
2. Use the public Difftastic `diffmagic` branch and record its resolved HEAD as build provenance; no immutable SHA pin is required.
3. Replace the host-specific absolute-path symlink with a portable runtime fix.
4. Once the POM is supplied, incorporate its verified changes into a fresh-clone build.
5. Build and inspect the multi-stage runtime image.

Do not mark clean-install, semantic-correctness or container-image gates as passed until these follow-ups are complete.


## Follow-up: committed Maven build input and CI workflow

After this local run, PR #3 merged a root `pom.xml` into the Gitflow repository. The installation-validation workflow now uses that file as the explicit build input by copying it to `Diffmagic/diffmagic/diffmagicmaven/pom.xml` before Maven runs. The committed POM specifies Java release 21 and the compiler/exec plugin versions. The earlier terminal transcript did not capture the copied POM, so identity with the committed file remains unverified.

The workflow also installs NetworkX, follows the public Difftastic `diffmagic` branch, records its resolved HEAD, and checks the expected output files after the Kafka run. It has not yet been executed on GitHub Actions. The host-specific absolute-path symlink remains a temporary compatibility workaround, not a portable fix.

The workflow's artifact contract is the seven root-level outputs `lhs.json`, `rhs.json`, `result.txt`, `log.txt`, `diff_components.json`, `diff_nodes.json` and `precomputed_diffs.json`. The run #12 log confirmed those files were produced by the real pipeline; artifact staging failed only because the helper had an incorrect additional requirement. The corrected helper stages the seven outputs, input diff, provenance and manifest. Upload remains pending a fresh run.
