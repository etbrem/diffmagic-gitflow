# Progress

**Snapshot (2026-12-13):** Architecture discussion documented. No implementation changes have been made.

## Requirements established
- [x] Public GitHub repositories remain usable without sign-in.
- [x] GitHub authentication is optional; private-repository access is gated.
- [x] Private access is bounded by user permissions and App grants.
- [x] Preserve local and single-operator modes.
- [x] Multi-user support does not require parallel workers.

## Proposed architecture (not implemented)
- [x] Separate anonymous-public and authenticated-private access paths.
- [x] Credential-provider abstraction rather than one global user token.
- [x] Per-run ownership and consistent REST/viewer/MCP authorization.
- [x] Anonymous session identity and quotas.
- [x] Public/private cache separation; authorize before cache reads.
- [x] Scoped installation credentials for private background work.

## Open
1. Audit current routes, data paths, source fetch, Git transport, queue, run discovery and MCP.
2. Choose primary deployment target while preserving self-hosted operation where practical.
3. Specify anonymous session lifecycle, quotas and public-run visibility.
4. Choose persistence and migration strategy.
5. Decide where user access tokens are needed versus installation tokens.
6. Define revocation and access behavior for already-created private results.

## Gates
- Design review before implementation.
- Private access fails closed without verified user + repository authorization.
- No public endpoint can expose another principal's private data.
- No implicit global-token fallback in multi-user mode.
- Regression tests prove anonymous public execution needs no GitHub token or OAuth.
