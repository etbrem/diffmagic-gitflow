# Workspace index

## Bootstrap

1. [README.md](README.md) — purpose, scope and current direction.
2. [PROGRESS.md](PROGRESS.md) — verified state, blockers and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — fresh session handoff.

## Task profiles

| Task | Read |
|---|---|
| Understand reload/session defect | README, PROGRESS, EVIDENCE, parent GITHUB_PAGES |
| Inspect deployed exchange Worker | EVIDENCE, ARCHITECTURE |
| Understand BFF protocol | ARCHITECTURE, DECISIONS |
| Implement/validate BFF endpoints later | API_CONTRACT, ARCHITECTURE, SECURITY_TESTS |
| Review GitHub API permissions and writes | API_CONTRACT, parent GITHUB_PAGES |
| Review OAuth, cookie, CSRF and refresh rotation | ARCHITECTURE, SECURITY_TESTS, EVIDENCE |
| Evaluate DPoP/replay | ARCHITECTURE §10, DECISIONS |
| Choose Cloudflare hosting/domain | ARCHITECTURE §11, EVIDENCE |
| Plan migration/rollback | ARCHITECTURE §12, SECURITY_TESTS |
| Revisit PR #21 interim workaround | PROGRESS, EVIDENCE, PR #21 |
| Implement after explicit approval | All relevant docs, then re-inspect live refs and configuration |

## Canonical ownership

- Purpose and boundaries: [README.md](README.md)
- Current status and task gates: [PROGRESS.md](PROGRESS.md)
- BFF protocol, state model, hosting and migration: [ARCHITECTURE.md](ARCHITECTURE.md)
- Exact GitHub API inventory and endpoint contract: [API_CONTRACT.md](API_CONTRACT.md)
- Security/acceptance tests: [SECURITY_TESTS.md](SECURITY_TESTS.md)
- Facts, proposals and open decisions: [DECISIONS.md](DECISIONS.md)
- Dated evidence and source references: [EVIDENCE.md](EVIDENCE.md)
- Current handoff: [NEXT_PROMPT](NEXT_PROMPT)

## Related workspace ownership

The parent [Diffmagic Gitflow workspace](../diffmagic-gitflow/INDEX.md) remains canonical for workflows, Pages artifacts, report schema, browser proof and viewer implementation. This workspace owns only authentication/session architecture and its security/deployment design.

Do not duplicate the parent workspace's implementation history. Link to its canonical documents and inspect deployed `gh-pages` separately from `main`.
