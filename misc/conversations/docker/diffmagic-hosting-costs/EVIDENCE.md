# Evidence ledger

## E-001 — Provider plan and advertised price snapshot

| Field | Value |
|---|---|
| Date | 2026-12-27 |
| Method | Current public provider pricing pages and AWS documentation/search results |
| Status | VERIFIED as advertised plan information; not a checkout quote |

### OVHcloud VPS 2027

The official OVHcloud page advertises:
- VPS-1: 2 vCores, 4 GB RAM, 40 GB NVMe, $4.54/month.
- VPS-2: 4 vCores, 8 GB RAM, 75 GB NVMe, $8.50/month.
- VPS-3: 6 vCores, 12 GB RAM, 100 GB NVMe, $12.32/month.
- VPS-4: 8 vCores, 24 GB RAM, 200 GB NVMe, $23.37/month.

The published plans include weekly backup and unlimited traffic with plan-specific public bandwidth. Prices are advertised starting prices, before applicable tax; locations and availability vary. See [OVHcloud VPS pricing](https://us.ovhcloud.com/vps/) and [OVHcloud VPS configurator](https://www.ovhcloud.com/en/vps/configurator/).

## E-002 — AWS Lightsail IPv4 bundles

| Field | Value |
|---|---|
| Date | 2026-12-27 |
| Method | AWS Lightsail official pricing and bundle documentation |
| Status | VERIFIED published list prices/specifications |

Linux/Unix bundles with public IPv4:
- 2 vCPU / 2 GB / 60 GB SSD: $12/month.
- 2 vCPU / 4 GB / 80 GB SSD: $24/month.
- 2 vCPU / 8 GB / 160 GB SSD: $44/month.

The public-IPv4 bundles include a static IP address and a monthly transfer allowance (3 TB, 4 TB and 5 TB respectively). Do not confuse these with the lower-priced IPv6-only bundles: those have different prices and are not the comparison used here.

Official sources: [Lightsail pricing](https://aws.amazon.com/lightsail/pricing/) and [Lightsail bundle specifications](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html).

## E-003 — AWS Lightsail regional availability

| Field | Value |
|---|---|
| Date | 2026-12-27 |
| Method | AWS official region list |
| Status | VERIFIED |

Lightsail's published supported-region list does not include Israel (Tel Aviv / `il-central-1`). For an Israel-based user, Lightsail therefore means choosing a supported region elsewhere, such as Frankfurt or Paris, and accepting the resulting latency. Source: [AWS Lightsail regions](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-regions-and-availability-zones-in-lightsail.html).

## E-004 — AWS EC2 Tel Aviv illustrative monthly cost

| Component | Approximate monthly cost |
|---|---:|
| t3a.medium compute, 2 vCPU / 4 GiB, $0.0429/hour × 730 h | $31.32 |
| Public IPv4, $0.005/hour × 730 h | $3.65 |
| 40 GB gp3 EBS | approximately $3–4 |
| **Illustrative total** | **approximately $38–39/month** |

For t3a.large (2 vCPU / 8 GiB), compute is approximately $62.63/month at $0.0858/hour; adding public IPv4 and 40 GB EBS puts the illustrative total around $69–70/month.

The EC2 figures are estimates, not a formal AWS quote. EBS pricing, taxes, data transfer, snapshots, CPU-credit behavior and any other billable items can change the total. The compute hourly rates were cross-checked against current regional price indexes; AWS's official T3 page documents the instance specifications and burstable CPU-credit model, but its displayed sample prices are for US East (N. Virginia). Sources: [t3a.medium Tel Aviv price index](https://calculator.holori.com/aws/ec2/t3a.medium?region=il-central-1), [t3a.large Tel Aviv price index](https://whichvm.com/aws/t3a.large), [AWS T3/T3a specifications](https://aws.amazon.com/ec2/instance-types/t3/). The public IPv4 rate is documented at [AWS public IPv4 pricing](https://aws.amazon.com/vpc/pricing/).

## E-005 — Diffmagic runtime requirements inspected on main

| Field | Value |
|---|---|
| Date | 2026-12-27 |
| Repository HEAD inspected | `d6a785eb835f0e751217ea26b5df16e2c4118454` |
| Files | `docker-compose.yml`, `docker/README.md` |
| Status | VERIFIED from source |

- Compose runs one Diffmagic service, exposes container port 8080 and defaults host binding to loopback.
- Persistent mounts are `/data` and `/cache/repos`.
- The checked-in default for `DIFFMAGIC_MAX_PARALLEL_RUNS` is 4. The deployment must override it to 1 to preserve the project's accepted serial-execution constraint.
- Queue maximum defaults to 32; run timeout defaults to 7200 seconds.
- Retention limits default to zero (disabled); set explicit non-zero limits for an internet-facing deployment.
- Healthcheck uses `/healthz`; restart policy is `unless-stopped`; stop grace period is 60 seconds.
- `docker/README.md` says pulling the prebuilt GHCR image is faster than building on a fresh host; local image build can take 10–25 minutes and requires outbound HTTPS.
- Publish workflow supports immutable SHA image tags in addition to mutable tags.

## E-006 — Workload timing information reported in the earlier conversation

| Field | Value |
|---|---|
| Date reported | 2026-12-27 |
| Run set | RERUN8, 15 successful runs, AppCDS image, one worker |
| Status | REPORTED; original artifact not located in the current main tree during this documentation session |

Reported timings:
- Mean run duration: 11.13 s.
- Median: 7.36 s.
- Maximum: 46.36 s.
- Largest Apache Pinot run: Java analysis 41.34 s; shell/Difftastic phase 21.66 s.
- Java analysis was reported as approximately 85% of execution time.
- Repository materialization mean: 0.61 s.

The earlier conversation referenced `misc/conversations/docker/diffmagic-logging/RERUN8-RUN-TIMINGS.md#per-run-breakdown-done-runs-seconds`, but the current `main` conversation tree contains no `diffmagic-logging` directory and GitHub code search did not find `RERUN8`. Recover the original artifact before treating these numbers as independently reproducible evidence. Crucially, these timing figures do **not** provide peak RAM or sustained CPU utilization; they cannot prove that 4 GB is enough or that any provider's vCores are adequate.

## E-007 — Benchmark and pricing limitations

- No OVH or AWS host was provisioned and no cross-provider benchmark was executed.
- OVH nominal vCore counts do not prove equivalent sustained CPU to AWS vCPUs. AWS T3a is burstable and subject to CPU-credit/baseline behavior.
- OVH exact location availability, public IPv4 assignment, tax-inclusive checkout amount, renewal term and backup restore behavior remain to be confirmed for the chosen order.
- AWS Lightsail pricing is a bundled plan price; EC2 is a separate line-item product. Do not mix the two models.
- Estimates assume 730 hours/month and continuous operation.
