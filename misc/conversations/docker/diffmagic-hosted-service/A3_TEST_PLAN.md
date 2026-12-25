# Phase A3 integration and regression test plan

**Tracking:** [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification)  
**Base:** accepted A2 HEAD `6b3b5043ed26601ab980bb7ec938022355cdb2de`  
**Branch:** `etbrem3/lin-23-phase-a3-security-integration-and-regression`  
**Status:** A3 verification and correction committed on this branch (E-015–E-017). Owner disposition 2026-12-19 accepts documented residual limitations for proceeding to the next phase (E-018). Manual LHS/RHS ZIP remains **blocked**; live GitHub and full pipeline E2E remain **not claimed**.

## Gate and accepted predecessor state

A2 was explicitly accepted by the repository owner on 2026-12-19, with both E-013 limitations retained. The acceptance is recorded in the LIN-22 discussion. It does not claim either limitation is fixed:

1. Python urllib clients used for anonymous admission and public-source retrieval may inherit process-level HTTP proxy configuration. Proxy URL credentials may be exposed to the configured proxy.
2. Git hook isolation has configuration-inspection coverage but lacks a real Git operation with a sentinel hook proving non-execution.

**A2 acceptance wording above is historical** (what the owner accepted on 2026-12-19). A3 **added** a real-operation sentinel test and positive control in `scripts/test-git-security.py` (E-016). That **does not** alter or rewrite A2 acceptance; **E-013** remains the accepted A2 residual record. A3 verification reduces uncertainty for one Git verb; it is **not** claimed as full hook isolation for all worker paths.

Keep E-013 (1) and the **accepted** E-013 (2) record visible. If either blocks a future deployment threat model, request a scoped owner decision; do not silently expand scope.

## Test strategy

Use layered evidence and label it accurately:

- **Unit/policy:** isolated parsing, validation, ownership, and error mapping.
- **Service integration:** actual ApiService + RunQueue + filesystem with deterministic fixtures.
- **HTTP integration:** live in-process REST server and Streamable HTTP MCP client, using the pinned MCP dependency.
- **Subprocess integration:** real Git commands and isolated temporary HOME/XDG/Git config, credential helper, hooks, askpass, and environment.
- **Live GitHub:** explicitly separate network-dependent admission/fetch tests; record whether they ran and the repository/ref used.
- **Full pipeline E2E:** only claim when the real worker launches the actual pipeline and produces retrievable artifacts. A mocked pipeline is not E2E.
- **Docker/deployment:** out of scope and not authorized.

## Requirement-to-evidence matrix

| Requirement | Existing baseline | A3 verification required |
|---|---|---|
| Anonymous session establishment and cookie/bearer behavior | A1 `test-a1-http-security.py`, `test-access-policy.py` | Run against actual REST handler and MCP HTTP stack; cover absent, valid, malformed, expired, conflicting cookie/bearer, duplicate Cookie fields, and simultaneous principals |
| REST enqueue/list/get/status/results/source/ZIP | A1 HTTP and multi-tenant suites | Enumerate every route and run-derived read; owner success plus foreign known-ID denial; assert no artifact/source bytes or metadata leak |
| MCP tools and resources | `test-a1-http-security.py`, `test-mcp-api.py`, `test-mcp-multi.py` | Inventory all registered tools/resources; owner success and cross-principal denial for each; record exact installed `mcp` version; zero auth/resource/tool skips |
| Public repository admission | `test-repo-admission.py`, `test-github-source.py`, `test-source-fallback.py` | REST request to queue to worker; public success plus private/unknown/rate-limit/outage/timeout/malformed/redirect failure; distinguish mocked metadata from live GitHub |
| Credential isolation | `test-git-security.py` and A2 E-012 | Real clone/fetch under adversarial Git config, credential helper, askpass, SSH agent, URL rewrite, extraHeader, proxy and hook setup; sentinel credential must never be invoked in multi mode |
| E-013 proxy limitation | No HTTP-client proxy isolation proof | Preserve as known risk. Add a focused test only if it can characterize current behavior without claiming isolation; escalate if required for safe integration |
| E-013 hook limitation | E-013: no real-operation sentinel at A2 acceptance | **Done (A3 verification only):** `test-git-security.py::test_sentinel_post_checkout_hook_does_not_run_on_real_git_operation` + positive control. E-013 text unchanged as A2 acceptance artifact |
| Queue/worker ownership and dedupe | `test-run-queue.py`, `test-run-queue-defer.py`, `test-a1-concurrency.py` | Two principals concurrently enqueue same repo/ref; prove independent jobs/results/cache/filesystem ownership and same-principal dedupe |
| Legacy/orphan data | A1 access-policy and HTTP security coverage | Seed legacy jobs missing principal metadata, malformed/mismatched job files, orphan run dirs, artifact ZIPs and source trees; anonymous 404/no disclosure; operator access succeeds |
| Manual LHS/RHS ZIP upload | **No server-side upload endpoint or queue path found in the accepted A2 branch.** `serve.py` accepts only JSON `POST /api/runs`; `RunQueue.enqueue` accepts repository/ref inputs. The browser `artifact-proof.html` is an unrelated GitHub Actions artifact download/extraction harness. | Treat as an interface/scope discrepancy, not existing coverage. Do not invent a new upload API or platform. Locate the intended supported manual LHS/RHS ZIP contract (possibly an existing external/local workflow) and obtain an explicit scoped decision before adding server-side upload behavior. If no such path exists, record this A3 criterion as blocked/not implemented rather than claiming verification |
| Local/operator compatibility | `test-api-hardening.py`, `test-serve-pipeline.py`, queue and MCP suites | Exercise actual local/operator service boundaries, operator all-runs behavior and existing CLI/API workflows |
| Failure paths and diagnostics | A2 reason-code and API hardening tests | Generic client errors and sanitized **job** fields; **known behavior:** worker subprocess output (including secret-bearing stderr) is written to `.jobs/{id}.log` and may be returned in owner-authorized `GET /api/runs/{id}/pipeline` log tails — **redaction deferred** (see Owner disposition) |
| Docs and evidence | E-012/E-013; A1 review | New A3 evidence entry with exact commit, Python/MCP versions, commands, exit status, test names, skips and evidence classification; update progress and API docs only if behavior changes |

## Manual LHS/RHS ZIP path — confirmed gap

The accepted A2 tree contains no anonymous REST upload route: `serve.Handler.do_POST` proxies MCP or accepts only `/api/runs`, parses a small JSON body, and calls repository-based `ApiService.start_run`. `RunQueue.enqueue` takes repository URL and revision inputs and has no uploaded-tree inputs. The documented CLI entrypoint also materializes GitHub repository changes; the older design note's mention of `--lhs/--rhs` is not implemented by the current `cmd_run` argument parser. The browser artifact-proof harness downloads and inspects GitHub Actions artifacts; it is not a user source-upload workflow.

Therefore the requested manual LHS/RHS ZIP workflow cannot presently be verified as an existing hosted-service feature. This must not trigger an unapproved general upload-platform redesign. Before implementing this slice, identify the intended existing supported contract and request a narrow owner scope decision if it requires a new endpoint or queue input type. Other A3 workstreams can proceed independently.

## Initial source-trace observations

- `docker/serve.py` owns the REST HTTP boundary and proxies `/mcp`; tests must exercise this boundary rather than only invoking service methods.
- `docker/mcp_server.py` registers run-derived tools and two resources (`run_manifest`, `run_artifact_zip)); build an explicit inventory from the complete registrations before writing assertions.
- `docker/api_service.py` owns run-derived reads and source fallback; verify authorization precedes queue/filesystem/artifact access.
- `docker/run_queue.py` persists principal metadata and executes the worker; verify the entire persisted job → worker → artifact lifecycle, not only enqueue.
- A1's independent review explicitly states it was not a line-by-line audit of every API method/artifact edge case and did not independently trace every worker execution path. A3 must close those gaps.
- A1 review also notes owner-success for `get_source` used an injected fetcher rather than a real Git-cache checkout. Add cache-backed integration coverage.
- A2 E-012 mostly mocks GitHub HTTP and does not establish a live public clone/fetch or full pipeline run.

## Execution sequence

1. **A3.1 — inventory and threat-model review:** enumerate REST routes, MCP tools/resources, queue transitions, artifact/source filesystem paths, upload entry points, and all relevant tests. Record a requirement-to-test map and confirm the actual upload contract before implementation.
2. **A3.2 — REST/MCP cross-principal suite:** extend the real HTTP harness for every route/tool/resource, conflicting credentials, legacy/orphan data, and concurrent principals.
3. **A3.3 — repository-to-artifact integration:** exercise public admission, worker rechecks, isolated materialization, pipeline invocation and owner-only retrieval. Keep mocked pipeline and real pipeline outcomes separate.
4. **A3.4 — manual ZIP path:** verify the existing supported upload flow end-to-end; fix only demonstrated serving-layer defects.
5. **A3.5 — Git and source isolation:** adversarial subprocess tests, cache-backed source success, sentinel hook proof; retain E-013 HTTP proxy risk unless a separately approved fix is necessary.
6. **A3.6 — local/operator and failure regressions:** real boundary tests, cleanup, diagnostics and secret-leak assertions.
7. **A3.7 — cumulative verification and independent review:** rerun A1/A2 scripts plus all A3 suites; inspect complete cumulative diff from accepted A2 HEAD.
8. **A3.8 — evidence and handoff:** update EVIDENCE.md, PROGRESS.md and only behaviorally affected API/README/design docs. A3 readiness is owner-review only; no deployment or merge implied.

## Scope controls

- No OAuth, GitHub App, private repository access, or principal/session redesign.
- No engine, Java/JDT, Difftastic, semantic pipeline, report schema/projection, viewer redesign, Docker deployment redesign, or concurrency architecture changes.
- Do not modify A1/A2 history.
- No Docker rebuild, deployment, PR, merge, rebase, or force-push.
- Do not claim live-network or full-pipeline E2E based on mocks.

## Owner disposition (2026-12-19)

The owner accepts the following as **documented known limitations** for proceeding past LIN-23 serving-layer verification. They are **not** silently resolved; retain for future remediation.

| Topic | Disposition |
|-------|-------------|
| **Worker log / pipeline disclosure** | **Confirmed product behavior**, not a missing test only. `RunQueue` captures worker stdout/stderr into `.jobs/{id}.log`. `ApiService.get_pipeline` (REST `GET /api/runs/{id}/pipeline`) tails that file **after** `_authorize_run_id`. In **multi** mode, only the run **owner** principal or **operator** (API key / `all_runs`) receives a 200; foreign anonymous principals get **404** before filesystem access. Secret-bearing subprocess output can therefore appear in **owner-visible** pipeline JSON; sanitization/redaction is **deferred**. |
| **Legacy job, missing principal, REST `GET .../files/...`** | **Test-coverage gap** only. **Expected contract (source):** jobs without trustworthy anonymous ownership metadata are **operator-only** in multi (`access_policy.trusted_anonymous_owner`, `authorize_run_access` → 404 for non-operator). No dedicated A3 HTTP regression for legacy `.../files/...`; orphan/operator REST source cases exist for disk orphans, not legacy job files. |
| **Independent review artifact (E-017)** | Separate reviewer agent `bc-6f88fab6-b9f9-5fa5-9102-01b47a18cc89` reviewed cumulative A2→`2effe74`. **Full report text and session URL were not archived in-repo**; only summary in E-017. Do not fabricate URLs. |
| **Validation transcript** | Agent-reported cumulative runs (E-015/E-016) are documented in evidence narratives; path `/opt/cursor/artifacts/a3-validation-transcript.txt` was **ephemeral on the implementation VM**, not a durable repository artifact. Reproduce locally with documented commands. |
| **E-013** | (1) HTTP proxy — still accepted limitation. (2) Hooks — A2 acceptance record stands; A3 sentinel is additive verification only. |
| **Live GitHub / full pipeline E2E / manual ZIP** | Remain **open** or **blocked** as elsewhere in this plan; not completed. |
