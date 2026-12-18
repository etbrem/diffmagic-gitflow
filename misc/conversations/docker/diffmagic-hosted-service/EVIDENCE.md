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