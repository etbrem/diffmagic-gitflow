# Workspace index

## Bootstrap

1. [README.md](README.md) — purpose, scope and architectural direction.
2. [PROGRESS.md](PROGRESS.md) — current facts, state and next actions.
3. [NEXT_PROMPT](NEXT_PROMPT) — task for the next session.

## Task profiles

| Task | Read |
|---|---|
| Understand current sign-in and reload issue | README, PROGRESS, EVIDENCE, main workspace GITHUB_PAGES |
| Compare browser persistence and BFF | ARCHITECTURE, DECISIONS |
| Design OAuth/session lifecycle | ARCHITECTURE, EVIDENCE, RFC 9700 |
| Review replay/DPoP options | ARCHITECTURE, EVIDENCE, RFC 9449 |
| Reuse VPS-1 security patterns | EVIDENCE, VPS-1 Gate source links |
| Design Cloudflare deployment/routing | ARCHITECTURE, EVIDENCE, Cloudflare docs |
| Plan GitHub API proxy and artifact download | ARCHITECTURE, main workspace GITHUB_PAGES and REPORT_SCHEMA |
| Implement after explicit approval | All bootstrap docs, then inspect current repository, deployed Worker and Cloudflare configuration |

## Canonical ownership

- Purpose and boundaries: [README.md](README.md)
- Current implementation and status: [PROGRESS.md](PROGRESS.md)
- Architecture alternatives and proposed protocol: [ARCHITECTURE.md](ARCHITECTURE.md)
- Decisions and unresolved questions: [DECISIONS.md](DECISIONS.md)
- Source facts, references and research limitations: [EVIDENCE.md](EVIDENCE.md)
- Current handoff: [NEXT_PROMPT](NEXT_PROMPT)

## Related workspace ownership

The parent [Diffmagic Gitflow workspace](../diffmagic-gitflow/INDEX.md) remains canonical for the reusable workflow, Pages artifact access, report schema, browser proof and viewer implementation. This workspace owns only authentication/session architecture and its security/deployment design.

Do not copy the parent workspace's large progress history here. Link to the canonical source instead.
