# Evidence ledger

## E-001 — Serving source audit (read-only)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Commit | `e3e5c1526f15ed0a45f4052efada817b0b94fbe4` (`main`) |
| Environment | Cursor cloud VM, `diffmagic-gitflow` checkout |
| Method | Static code trace + scoped `scripts/test-*.py` (no image build, no deploy) |
| Result | Findings recorded in [AUDIT.md](AUDIT.md); workspace docs updated |
| Limitations | `mcp` Python package not installed on VM; no network E2E; engine not executed |

### Commands and outcomes

- `python3 scripts/test-api-hardening.py` — **VERIFIED** pass  
- `python3 scripts/test-run-queue.py` — **VERIFIED** pass  
- `python3 scripts/test-run-queue-defer.py` — **VERIFIED** pass  
- `python3 scripts/test-mcp-api.py` — **VERIFIED** pass (skip: mcp package missing for one HTTP auth case)  
- `python3 scripts/test-semantic-report.py` — **VERIFIED** pass (skip: `DIFFMAGIC_DATA` real-run)  
- `python3 scripts/test-repo-git-resolution.py` — **VERIFIED** pass  

## E-002 — Phase A design review and work tracking

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Design base | `cursor/hosted-service-audit-606f` at `0d81b52d2a67b6d88d64284d116563787cfd9a3a` before review amendments |
| Result | Six required security/operational refinements recorded in [PHASE_A_DESIGN.md](PHASE_A_DESIGN.md); canonical Linear parent and three phase issues created |
| Tracking | [LIN-20](https://linear.app/linear-personal34/issue/LIN-20/implement-phase-a-public-multi-tenant-hosted-service-mvp), [LIN-21](https://linear.app/linear-personal34/issue/LIN-21/phase-a1-principal-identity-and-run-ownership), [LIN-22](https://linear.app/linear-personal34/issue/LIN-22/phase-a2-public-repository-admission-and-credential-isolation), [LIN-23](https://linear.app/linear-personal34/issue/LIN-23/phase-a3-security-integration-and-regression-verification) |
| Implementation | Not started; issue creation and documentation updates only |
| Verification | GitHub branch and updated documentation fetched after writes; no application tests run because no application code changed |

## E-003 — Phase A1 principal identity and run ownership (LIN-21)

| Field | Value |
|---|---|
| Date | 2026-12-18 |
| Base | `main` @ `54175651691e33ecaeedb831a350b38d1443195e` |
| Branch | `cursor/lin-21-phase-a1-principal-identity-and-run-ownership-5161` |
| Environment | Cursor cloud VM; Python venv `/tmp/dm-venv`; `mcp==1.30.0` |
| Method | Unit tests via `scripts/test-*.py`; static diff review |

### Commands and outcomes

- `python3 -m venv /tmp/dm-venv && pip install 'mcp==1.30.0'`
- `/tmp/dm-venv/bin/python scripts/test-access-policy.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-multi-tenant.py` — **VERIFIED** pass (cross-principal REST denial)
- `/tmp/dm-venv/bin/python scripts/test-mcp-multi.py` — **VERIFIED** pass (HTTP MCP resource denial)
- `/tmp/dm-venv/bin/python scripts/test-mcp-api.py` — **VERIFIED** pass (no skipped MCP auth)
- `/tmp/dm-venv/bin/python scripts/test-api-hardening.py` — **VERIFIED** pass
- `/tmp/dm-venv/bin/python scripts/test-semantic-report.py` — **VERIFIED** pass (real-run skip only)

### Limitations

- No Docker image rebuild, network E2E, or live `diffmagic serve` HTTP harness in this session.
- A2 public-repo admission and ambient Git credential stripping not implemented (out of A1 scope).
- Secure cookie `Secure` flag not set (local HTTP serve); clients may use Bearer principal tokens.
