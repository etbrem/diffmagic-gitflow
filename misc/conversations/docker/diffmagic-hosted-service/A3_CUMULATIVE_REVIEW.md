# Independent cumulative A3 security review

**Reviewed HEAD:** see E-015 (branch `etbrem3/lin-23-phase-a3-security-integration-and-regression`).  
**Baseline:** accepted A2 `6b3b5043ed26601ab980bb7ec938022355cdb2de`.

## Scope of this review

Serving-layer verification only: REST/MCP HTTP boundaries, queue/worker admission paths (mocked GitHub and mocked pipeline subprocess), legacy/orphan ownership, cache-backed source reads, Git subprocess isolation, failure diagnostics. No Docker rebuild, live github.com clone/fetch, full semantic pipeline E2E, or deployment.

## Findings

| Area | Result |
|------|--------|
| Manual LHS/RHS ZIP upload | **Not implemented** on accepted A2/A3 trees; criterion remains **blocked** pending owner scope decision. |
| REST inventory | Only JSON `POST /api/runs` and documented GET run-derived routes; no upload API (see `A3_INVENTORY.md`). |
| MCP tools/resources | Eleven tools and two run resources exercised via `test-a1-http-security.py` and `test-a3-integration.py` with **mcp==1.30.0**, zero auth/tool skips. |
| E-013 (1) HTTP proxy | **Retained.** Characterization test documents urllib `ProxyHandler` in default opener chain; not claimed fixed. |
| E-013 (2) Git hook sentinel | **Verification added** (`test_sentinel_post_checkout_hook_does_not_run_on_real_git_operation`); does not change A2 isolation implementation. |
| Live GitHub / full pipeline E2E | **Not executed.** Public-path test uses mocked admission and mocked `diffmagic` worker subprocess. |

## Residual risks (unchanged from E-013 unless noted)

1. Ambient HTTP proxy may route admission/public-source urllib clients.  
2. Hook isolation relies on per-invocation disable; sentinel test adds real-operation evidence but is not a formal proof for all Git verbs.

## Owner handoff

A3 adds executable integration coverage and inventory docs; manual ZIP workflow remains out of scope until a narrow contract is approved. No merge or deployment implied.