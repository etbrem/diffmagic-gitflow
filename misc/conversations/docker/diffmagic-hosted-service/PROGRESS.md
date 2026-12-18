# Progress

**Snapshot (2026-12-18):** Read-only source audit on `main` at `e3e5c15`. Serving layer exists in `docker/` (`serve`, `ApiService`, `RunQueue`, MCP). Public anonymous **submit** works without OAuth when no API key; **read isolation and private-repo GitHub App auth are not implemented**. See [AUDIT.md](AUDIT.md) and [EVIDENCE.md](EVIDENCE.md).

## Requirements established
- [x] Public GitHub repositories remain usable without sign-in (submit path).
- [x] GitHub authentication is optional; private-repository access is gated (**design only**; code is public-github-only + optional global token).
- [x] Private access bounded by user/App grants (**not implemented**).
- [x] Preserve local and single-operator modes (**implemented** via `DIFFMAGIC_API_KEY`).
- [x] Multi-user support does not require parallel workers (**serialized queue verified**).

## Architecture vs implementation
- [x] Documented target flows in [ARCHITECTURE.md](ARCHITECTURE.md).
- [x] Reconciled with code — [AUDIT.md](AUDIT.md) gap matrix G-01–G-13.
- [ ] Anonymous principal and ownership enforcement (G-01, G-05).
- [ ] GitHub App private path (G-02).
- [ ] Visibility check before enqueue (G-03).
- [ ] Multi-user global-token policy (G-04, product decision).

## Open
1. **Next bounded task:** Phase A in AUDIT.md — principal + ownership on list/read/MCP; regression tests; preserve operator mode.
2. Product decisions in AUDIT.md (session shape, listing policy, token policy, revocation).
3. Deployment target selection (self-hosted image vs managed) — ops docs only; no deploy work in-repo until authorized.

## Gates
- Private access fails closed — **required**; **not met** until Phase B.
- No public endpoint exposes another principal's data — **not met** today (`list_runs`, run id reads).
- No implicit global-token fallback in multi-user mode — **not met** while `github_source._token()` is unconditional.
- Regression: anonymous public execution without token/OAuth — **met for submit**; **not met for tenant isolation**.
- Design/implementation: do not change Diffmagic engine or report semantics in serving tasks.