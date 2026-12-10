# Evidence — Docker phase 1 (`cursor/docker-phase1-7781`)

## 2026-12-10 — Podman / Docker CLI on cloud VM

**VERIFIED**

```bash
docker --version          # podman 4.9.3 (docker CLI emulation)
sudo podman run --rm alpine:3.20 echo ok   # ok
```

Rootless `podman run` fails without `newuidmap` (`uidmap` package). Builds and runs use `sudo docker` (Podman). Container default bridge DNS failed (`bad address` for apt); **`sudo docker build --network=host`** and **`docker run --network=host`** required for image build and `git clone` inside `run`.

## 2026-12-10 — Image build

**VERIFIED** — commit on branch after fixes (`docker/Dockerfile`, `docker/entrypoint.sh`).

```bash
cd /agent/repos/diffmagic-gitflow
START=$(date +%s)
sudo docker build --network=host -f docker/Dockerfile -t diffmagic:local .
END=$(date +%s); echo $((END-START))   # 151 seconds (first full build)
sudo docker images diffmagic:local --format 'SIZE={{.Size}}'   # 3.29 GB (final tag)
```

Fixes applied:

- Fully qualified base images: `docker.io/library/eclipse-temurin:…`
- `JAVA_HOME` / `/opt/java/openjdk/bin` on `PATH` for `version` and `mvn exec:java`
- `chown -R diffmagic:diffmagic` for `/opt/diffmagic` and Technion compatibility symlink dir
- `FILES_DIR` → `$DIFFMAGIC_ROOT/difftastic_for_diffmagic/Files` (Java output path)
- EXIT trap cleanup: explicit `trap - EXIT` before `rm -rf "$work"`

## 2026-12-10 — `diffmagic version`

**VERIFIED**

```bash
sudo docker run --rm diffmagic:local version
```

Output includes `difftastic_source_sha=c83b1885…`, `java_source_sha=aa35f254…`, `openjdk version "21.0.13.1"`, `Difftastic 0.64.0`.

## 2026-12-10 — change_viewer `e726e9a` empty diff

**VERIFIED (not a bug):** `install-diffmagic.yml` smoke uses `--before` and `--after` both `e726e9a64ebe5a889d9015d28ce3e6665394c279`. `materialize-public-git.py` reports `changed_paths: 0`. Same-SHA materialization is intentionally empty.

```bash
python3 scripts/materialize-public-git.py \
  --source-repository Bitroix1/change_viewer \
  --before e726e9a64ebe5a889d9015d28ce3e6665394c279 \
  --after e726e9a64ebe5a889d9015d28ce3e6665394c279 \
  --output-root /tmp/cv-mat --cache-root /tmp/repo-cache
```

## 2026-12-10 — `diffmagic run` (public repos)

**VERIFIED** — `apache/kafka` (2 modified `.java` files):

```bash
sudo chown 10001:10001 /tmp/kafka-out /tmp/repo-cache
sudo docker run --rm --network=host \
  -v /tmp/kafka-out:/out -v /tmp/repo-cache:/cache/repos \
  diffmagic:local run apache/kafka \
  911dc8d2663813a59d2b47364d1807c709bedf4b \
  7ac0725f2d8bda9bba7a6f2656c902860f568bf5 \
  --out /out
```

Artifact: `diffmagic-1fc90a7e4604e1e2/` + `.zip` (~2.8 MB). Layout: `manifest.json` schema 2, `provenance.txt`, `input-diff.patch`, `outputs/{7 files}`; checksum map lists 9 payload paths (manifest self excluded).

**VERIFIED** — `Bitroix1/diffmagic` (`d8b79e5` → `a5917ff`, EdgeAdder + novel_components): `diffmagic-70547b58c72a40c7`.

**REPORTED failure** — `Bitroix1/diffmagic` `bbb72dd` → `f3a7d44`: `novel_components.py` `AssertionError: QualifiedName` during pipeline (before staging).

## 2026-12-10 — `diffmagic serve`

**VERIFIED** — data layout `/data/<run-id>/<artifact-name>/manifest.json`:

```bash
sudo rm -rf /tmp/diffmagic-data && sudo mkdir -p /tmp/diffmagic-data/e2e-kafka
sudo cp -a /tmp/kafka-out/* /tmp/diffmagic-data/e2e-kafka/
sudo chown -R 10001:10001 /tmp/diffmagic-data
sudo docker run -d --name diffmagic-serve --network=host \
  -v /tmp/diffmagic-data:/data:Z \
  diffmagic:local serve --host 0.0.0.0 --port 18080 --data /data
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18080/                    # 200
curl -sS http://127.0.0.1:18080/api/runs                                              # lists e2e-kafka
curl -sS -o /dev/null -w '%{http_code} %{size_download}\n' \
  http://127.0.0.1:18080/api/runs/e2e-kafka/artifact.zip                              # 200 2829622
```

## 2026-12-10 — Offline tests

**VERIFIED**

| Suite | Result |
|---|---|
| `python3 scripts/test-materialize.py` | PASS (14) |
| `python3 scripts/test-run-workflow-cache.py` | PASS |
| `python3 scripts/test-stage-diffmagic-artifact.py` | PASS |
| `app/test-*.mjs` | PASS |
| `app/test-viewer-core.mjs` with `DIFFMAGIC_ARTIFACT_DIR`, `DIFFMAGIC_ARTIFACT_ZIP`, `DIFFMAGIC_SOURCE_REPOSITORY=apache/kafka` | PASS (offline verify) |

## Layout reorganization (D-005)

**VERIFIED (local):** prior round — `app/`, `scripts/`, `docker/`; workflow path updates.