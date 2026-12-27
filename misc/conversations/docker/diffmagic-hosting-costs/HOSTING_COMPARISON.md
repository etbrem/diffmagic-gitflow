# Hosting comparison and deployment direction

Pricing snapshot: **2026-12-27**. USD, advertised list prices before applicable taxes unless noted. Prices and regional availability can change; verify the checkout quote before purchase.

## 1. VPS resource and price comparison

### OVHcloud VPS 2027

| Plan | vCPU / vCore | RAM | Storage | Advertised monthly price |
|---|---:|---:|---:|---:|
| VPS-1 | 2 vCores | 4 GB | 40 GB NVMe | **$4.54** |
| VPS-2 | 4 vCores | 8 GB | 75 GB NVMe | **$8.50** |
| VPS-3 | 6 vCores | 12 GB | 100 GB NVMe | **$12.32** |
| VPS-4 | 8 vCores | 24 GB | 200 GB NVMe | **$23.37** |

The plans advertise weekly backup and unlimited traffic, with plan-specific public bandwidth. OVH pricing is a starting price, before tax; actual location availability and checkout price can differ. Some configurator views show only a subset of locations for a selected plan. Sources: [OVHcloud VPS plans](https://us.ovhcloud.com/vps/) and [VPS configurator](https://www.ovhcloud.com/en/vps/configurator/).

### AWS Lightsail (Linux/Unix, public IPv4 bundles)

| Plan | vCPU | RAM | Storage | Transfer allowance | Monthly price |
|---|---:|---:|---:|---:|---:|
| Small-2GB | 2 | 2 GB | 60 GB SSD | 3 TB | **$12** |
| Medium-4GB | 2 | 4 GB | 80 GB SSD | 4 TB | **$24** |
| Large-8GB | 2 | 8 GB | 160 GB SSD | 5 TB | **$44** |

Public IPv4/static IP is included in these bundles. The cheaper IPv6-only plans are not used for this comparison. Sources: [AWS Lightsail pricing](https://aws.amazon.com/lightsail/pricing/) and [AWS bundle details](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html).

### AWS EC2 (Tel Aviv, il-central-1)

EC2 has no fixed bundle equivalent to Lightsail: compute, EBS storage, public IPv4 and data transfer are billed separately.

| Instance | vCPU | RAM | Storage | Compute only / month | Approx. with 40 GB EBS + IPv4 |
|---|---:|---:|---|---:|---:|
| t3a.medium | 2 | 4 GiB | Separate EBS | ~$31.32 | **~$38–39** |
| t3a.large | 2 | 8 GiB | Separate EBS | ~$62.63 | **~$69–70** |

The estimate uses 730 hours/month, public IPv4 at $0.005/hour, and an approximate 40 GB gp3 EBS cost. Taxes, snapshots, data transfer, CPU-credit overages and other services are excluded. The compute price is regional; do not substitute the US East price for Tel Aviv.

## 2. What the comparison means

- OVH VPS-1 has the same nominal 2-core / 4 GB class as Lightsail 4 GB, but less storage (40 GB vs 80 GB) and a much lower starting price ($4.54 vs $24).
- OVH VPS-2 has 4 advertised vCores and 8 GB RAM versus Lightsail's 2 vCPUs and 8 GB RAM, at $8.50 vs $44.
- OVH VPS-3 offers 6 vCores / 12 GB / 100 GB at $12.32.
- OVH VPS-4 offers 8 vCores / 24 GB / 200 GB at $23.37, still below the Lightsail 4 GB plan's price.
- This is a nominal specification comparison, not a CPU benchmark. OVH vCores and AWS vCPUs are not guaranteed to provide equivalent sustained performance.

### Region trade-off

AWS EC2 has an Israel (Tel Aviv) region. Lightsail's official supported-region list does **not** include Tel Aviv, so Lightsail would need to run in a supported region such as Frankfurt or Paris. OVH orderable locations must be checked in its configurator for the selected VPS tier. Measure latency from the actual users and check GitHub access/egress performance rather than assuming a location.

## 3. Diffmagic workload and sizing

The current service is already packaged as one Docker Compose service. It persists:
- `/data` — run metadata, results and artifacts; this is durable application data.
- `/cache/repos` — materialized repository cache; this is useful but rebuildable.

Important runtime settings from the checked-in Compose file:
- Container listens on 8080; host binding defaults to `127.0.0.1`.
- `DIFFMAGIC_MAX_PARALLEL_RUNS` defaults to 4 in Compose, but the deployment must explicitly set **1** to preserve the accepted serialized pipeline execution invariant.
- Queue length defaults to 32 and run timeout to 7200 seconds.
- Retention settings default to disabled (0); set explicit caps/age limits for a public-facing service.
- Healthcheck is `/healthz`; restart policy is `unless-stopped`.

Reported RERUN8 timings show short typical runs but a long tail (mean 11.13 s, median 7.36 s, max 46.36 s). Java analysis was the dominant phase in the largest reported run. These numbers do not include peak memory or sustained CPU measurements, so they do not settle the host size. See [EVIDENCE.md](EVIDENCE.md#e-006--workload-timing-information-reported-in-the-earlier-conversation).

### Sizing recommendation

**Start with OVH VPS-2 (4 vCores / 8 GB / 75 GB NVMe)** if the orderable region and checkout terms are acceptable. It gives practical memory headroom and more nominal CPU than VPS-1 without a meaningful increase in monthly price.

VPS-1 may work for a light, low-traffic deployment, but there is no peak-RAM evidence yet. Choose it only after measuring or if the workload is known to be small. VPS-3 is the natural step up if concurrent non-pipeline service work, memory use, or measured CPU saturation requires it. Keep pipeline parallelism at one regardless of host size unless that invariant is separately reviewed.

## 4. Recommended single-host deployment shape

No architecture redesign is required.

1. Provision one OVH VPS-2 running a supported Ubuntu LTS release.
2. Install Docker Engine and the Compose plugin.
3. Pull the published GHCR image and pin a full SHA tag or digest. Avoid deploying mutable `latest` as the production reference.
4. Keep Compose's application port bound to loopback. Put Caddy (or an equivalent small reverse proxy) in front for HTTPS; Let's Encrypt certificates do not require a paid certificate.
5. Point an existing DNS A record (for example, in Cloudflare DNS) to the server's public IPv4. Confirm that the selected OVH VPS includes/assigns a stable public IPv4 at checkout; this was not independently verified for the exact configuration.
6. Expose only the required web ingress (normally TCP 80/443). Restrict SSH to key authentication and trusted source IPs or a private management network.
7. Persist `/data` and `/cache/repos` on the VPS disk. Configure non-zero retention limits and monitor disk usage.
8. Set `DIFFMAGIC_MAX_PARALLEL_RUNS=1` explicitly. Do not rely on the Compose default of 4.
9. Treat the OVH included weekly backup as a provider recovery aid, not as a substitute for an application-level backup/restore test of `/data`. The repository cache can be rebuilt.
10. Configure basic host monitoring, log rotation, disk alerts and a tested restore procedure.

The GHCR image is the preferred first boot path: the operator guide says a fresh local image build may take 10–25 minutes and requires outbound HTTPS. Do not make image compilation a prerequisite for routine host deployment.

## 5. Why not serverless or a larger AWS architecture now?

The current application uses a persistent filesystem, an in-process queue and a single serialized pipeline worker. Moving to Lambda/Fargate plus SQS/S3 or adding RDS/Redis would require a separate redesign of queue ownership, state and artifacts. It is not justified by the current workload evidence or the user's preference for simple, self-contained infrastructure.

Revisit a managed/distributed design only if measured availability, scaling, isolation or throughput requirements demand it.
