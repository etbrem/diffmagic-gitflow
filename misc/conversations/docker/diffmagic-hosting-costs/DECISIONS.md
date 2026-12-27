# Decisions and recommendations

Status vocabulary: ACCEPTED, RECOMMENDED, OPEN. A recommendation is not a completed deployment decision.

## D-001 — Prefer a simple single-host VPS for the current deployment

**Status:** RECOMMENDED (2026-12-27).

The existing Docker Compose service is a single-host application with persistent local data/cache and an in-process queue. Do not add Kubernetes, Redis, RDS, load balancers, NAT gateways, distributed workers or serverless queue/state infrastructure for the initial deployment. Revisit only if measured demand or availability requirements justify the added architecture.

## D-002 — OVHcloud VPS-2 is the initial hosting candidate

**Status:** RECOMMENDED, pending orderability and benchmark validation (2026-12-27).

VPS-2 advertises 4 vCores, 8 GB RAM and 75 GB NVMe from $8.50/month before tax, with weekly backup included and unlimited traffic under the published plan terms. This is the best current price/specification fit in the comparison. Confirm location availability, final price, IPv4 and renewal terms at checkout.

VPS-1 (2 vCores / 4 GB / 40 GB) is the low-cost fallback. VPS-3 (6 vCores / 12 GB / 100 GB) is an upgrade candidate if measured workload resource use requires it.

## D-003 — AWS is not the price leader for this always-on VPS workload

**Status:** RECOMMENDED (2026-12-27).

For AWS, compare Lightsail bundles rather than treating EC2 as the only option. Lightsail's public-IPv4 Linux plans are $24/month for 4 GB and $44/month for 8 GB. Lightsail is not currently offered in the Israel (Tel Aviv) region; a European or other supported region is required. EC2 in Tel Aviv offers local-region placement but adds separate compute, EBS and public IPv4 charges; the illustrative t3a.medium total is approximately $38–39/month.

This does not mean AWS is universally expensive; it means its current simple VPS-like options cost more than OVH for this specific small, continuously running service.

## D-004 — Preserve serial pipeline execution on the host

**Status:** ACCEPTED PROJECT CONSTRAINT (carried forward).

Set `DIFFMAGIC_MAX_PARALLEL_RUNS=1` in the deployment environment. The checked-in Compose default is 4, but the accepted operating constraint for this deployment is one active pipeline process. Do not increase it without a separate code/workload safety review.

## D-005 — Validate performance, not just nominal resource counts

**Status:** ACCEPTED.

OVH vCores and AWS vCPUs are not directly comparable performance guarantees. Use the same representative Diffmagic workload on the candidate host; measure peak RAM, sustained CPU, disk growth and end-to-end timings before declaring the selected size adequate.

## D-006 — Keep deployment simple and persistent

**Status:** RECOMMENDED.

Use the existing Compose service and GHCR image. Pin an immutable SHA tag/digest for deployment. Persist `/data` and `/cache/repos`; the cache is rebuildable, while run artifacts/data require retention and backup policy. Keep the application bound to loopback behind a TLS reverse proxy; expose only required web ports and restrict administration access. DNS can use the existing provider; Caddy with Let's Encrypt avoids a paid certificate.
