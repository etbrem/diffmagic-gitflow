# Progress

**Snapshot (2026-12-27):** Provider and price comparison documented. OVH VPS-2 is the preferred initial candidate on advertised price/specification grounds. No host has been purchased or provisioned.

## Completed

- [x] Read and follow [misc/playbooks/conversations.md](../../../../../../playbooks/conversations.md).
- [x] Inspected current Compose configuration and Docker operator guide.
- [x] Compared OVHcloud VPS-1 through VPS-4 with AWS Lightsail IPv4 bundles.
- [x] Separated AWS Lightsail bundled pricing from EC2 compute + EBS + public IPv4 pricing.
- [x] Recorded AWS Tel Aviv EC2 estimates and Lightsail regional availability limitation.
- [x] Recorded Diffmagic sizing constraints, serial-worker override and deployment shape.
- [x] Documented price-source and benchmark-evidence limitations.

## Current recommendation

Start with OVH VPS-2 (4 vCores / 8 GB / 75 GB NVMe, advertised from $8.50/month before tax), subject to actual location availability, checkout price, IPv4 confirmation and workload benchmark. VPS-1 may be enough but has less memory headroom. VPS-3 is the next step if measured resource use justifies it.

## Next actions (1–5)

1. Confirm which OVH VPS-2 locations are orderable and closest/acceptable for the service; confirm public IPv4 allocation, final tax-inclusive price and renewal terms.
2. Provision only after explicit deployment approval.
3. Deploy the existing Compose service on one host, using a pinned GHCR image digest/SHA tag rather than mutable `latest`.
4. Set `DIFFMAGIC_MAX_PARALLEL_RUNS=1` in the deployment environment to preserve the accepted serial execution invariant; do not inherit Compose's default of 4.
5. Run the same representative workload and capture peak RAM, sustained CPU, disk use and run timings; adjust size only from evidence.

## Gates and non-claims

- No instance has been created; no billing has been incurred.
- No live benchmark has been run on OVH or AWS as part of this investigation.
- Advertised provider prices are not a checkout quote and may exclude VAT/tax, regional differences or commitment conditions.
- OVH vCore performance is not assumed equivalent to AWS vCPU performance.
- No static IPv4 allocation or exact OVH location has been independently confirmed for the specific order configuration.
- The original RERUN8 timing artifact was not found in the current main tree during this session; reported metrics remain reported rather than independently verified from that artifact.
