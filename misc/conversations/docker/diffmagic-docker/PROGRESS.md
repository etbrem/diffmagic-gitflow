# Progress

**Snapshot (2026-12-10):** Documentation only. No Docker code exists yet. Docker is the current focus; the App/gitflow POC is kept and paused ([D-001](DECISIONS.md#d-001--docker-is-the-current-focus-the-appgitflow-poc-is-kept-and-paused)). Docker is not installed on the assistant's box, so image builds need another environment (cloud agent, VPS or I B's machine).

Reference heads at writing: `main` `e3372c9`; `viewer/minimal-report` `af31aa0`. Re-check before starting.

## Next actions

1. **Reorganize the repository layout** ([D-005](DECISIONS.md#d-005--repository-directory-layout)): on its own branch off `main`, move (never delete) the viewer into `app/` and the shared scripts into `scripts/`, create `docker/`, and update the paths the existing workflows reference so they keep working. See [DESIGN.md § Target repository layout](DESIGN.md#target-repository-layout).
2. Extract the pipeline steps into `scripts/diffmagic-pipeline.sh` (P-001) without changing workflow behavior.
3. Add a multi-stage `docker/Dockerfile` and entrypoint with `run` / `serve` / `version`.
4. Verify `run` on the Kafka example against a real Action artifact (same outputs).
5. Add `serve` and the viewer local mode.

## Gates

- No merges, force-pushes or history rewrites without I B's okay.
- Do not remove the App/gitflow POC; do not touch the gh-pages branch or the GitHub App.
- Do not publish an image to any registry.
- No credentials in the image, docs or logs.
