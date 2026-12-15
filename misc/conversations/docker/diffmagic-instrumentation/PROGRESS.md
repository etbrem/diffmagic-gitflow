# Progress

**Snapshot (2026-12-15):** Investigation and instrumentation proposal documented. No source patches, Docker changes, builds, benchmarks or runtime experiments have been performed for this workstream.

## Verified current implementation
- [x] Read the shared conversation-workspace playbook.
- [x] Re-read current main source for docker/entrypoint.sh, scripts/diffmagic-pipeline.sh and docker/Dockerfile.
- [x] Confirm current main at inspection: 291f67ee41e8b4650652ce050f33263689408ec5.
- [x] Confirm Docker build currently pins Java source aa35f2546c879a247102c7b7365a818cab32f572 and customized Difftastic source c83b1885c57b4fa3ff568e78a789f1ec072904dd.
- [x] Record existing timing contract and instrumentation opportunities in INVESTIGATION.md.
- [x] Create this dedicated workspace on branch docs/diffmagic-instrumentation-workspace.

## Open
- [ ] Complete a line-by-line call-graph audit of Java Main.java, EdgeAdder, PatternMatchingVisitor, SyntaxVisitor, Difftastic Rust parser/diff modules, diffmagic.sh, novel_components.py and precompute_diffs.py.
- [ ] Confirm exact method names, invocation counts, nesting and data structures before specifying patch hunks. Treat function-level candidates in INVESTIGATION.md as hypotheses until verified.
- [ ] Decide event schema and compatibility strategy for timings.json and streamed JSONL.
- [ ] Design and implement fail-closed patch application and revision/hash manifest.
- [ ] Implement Java instrumentation first, then shell/Rust and Python in independently testable patches.
- [ ] Add instrumentation tests and baseline-vs-instrumented overhead comparison.
- [ ] Update Docker build cache keys and provenance to include patch manifest/hash.
- [ ] Verify Docker and any GitHub Actions installation/build path still supported receive equivalent instrumentation or are explicitly documented as uninstrumented.

## Gates
- Documentation only so far; no upstream source or runtime behavior changed.
- No pipeline execution, benchmark, Docker build, image publish, workflow dispatch, merge or deployment authorized by this task.
- Do not treat proposed function-level metrics as verified until the pinned source call graph is inspected.
