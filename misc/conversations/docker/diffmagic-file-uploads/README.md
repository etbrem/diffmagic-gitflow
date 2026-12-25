# LIN-11 — File uploads

**Status:** Architecture approved; `diffmagic run-upload` CLI adapter implemented and offline-tested (2026-12-19); API/queue integration in progress.
**Linear:** [LIN-11 — File uploads](https://linear.app/linear-personal34/issue/LIN-11/file-uploads)  
**Repository:** [etbrem/diffmagic-gitflow](https://github.com/etbrem/diffmagic-gitflow)  
**Implementation branch:** `etbrem3/lin-11-file-uploads`

## Purpose

Allow a user to submit two source trees—left-hand side (LHS) and right-hand side (RHS)—as ZIP archives or individual files, execute the existing Diffmagic analysis against those trees, and receive the normal report and artifacts.

This workspace owns the LIN-11 source-upload capability from API and secure input handling through pipeline integration and hosted UI. It is a distinct milestone after LIN-19.

## Scope

- LHS/RHS source ZIP uploads and individual source-file uploads.
- Upload sessions, bounded transport, validation, safe extraction and cleanup.
- Per-run input isolation and integration with the existing analysis and artifact lifecycle.
- Hosted UI for choosing, uploading and submitting source inputs.
- Security, regression and overlapping-upload tests.

## Explicit non-goals

- Loading an already-generated report ZIP is not source upload and does not satisfy LIN-11.
- No change to Diffmagic's semantic analysis algorithm or report schema.
- No queue concurrency: the existing single-worker serial execution model remains.
- No reopening or modifying completed LIN-20/A1/A2/A3 work.
- No unrelated authentication redesign, deployment redesign, Docker infrastructure redesign or distributed workers.
- Historical PRs #24, #25 and #26 are context only; they are already merged.

## Architecture approval

The user approved the staged-upload architecture on 2026-12-19. The detailed contract and implementation gates are in [CONTRACT.md](CONTRACT.md), the rationale in [DECISIONS.md](DECISIONS.md), and the implementation/test sequence in [PLAN.md](PLAN.md). The `diffmagic run` lifecycle audit is complete: the upload adapter is `diffmagic run-upload`, sharing the existing CLI run lifecycle and emitting explicit upload provenance (see CONTRACT.md §6 and EVIDENCE.md E-009 through E-019).

Approval is for the architecture and bounded scope, not blanket authorization for deployment, unrelated infrastructure changes or queue concurrency.

## Existing canonical workspaces

- [Hosted-service architecture](../diffmagic-hosted-service/ARCHITECTURE.md)
- [Hosted-service decisions](../diffmagic-hosted-service/DECISIONS.md)
- [Hosted-service progress](../diffmagic-hosted-service/PROGRESS.md)
- [Hosted-service tests and evidence](../diffmagic-hosted-service/EVIDENCE.md)
- [Diffmagic UX](../../ux/diffmagic-ux/README.md) — especially [UX_APP.md](../../ux/diffmagic-ux/UX_APP.md)

Keep service-wide architecture and pre-existing UX decisions in those workspaces. This workspace records only LIN-11-specific decisions and work.
