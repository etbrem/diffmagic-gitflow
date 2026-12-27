# Diffmagic hosting options and cost comparison

## Purpose

Evaluate a low-complexity, always-on host for the existing Diffmagic Docker Compose service, comparing OVHcloud VPS, AWS Lightsail and AWS EC2. This workspace records the provider/cost investigation and a practical deployment direction; it does not implement or deploy hosting.

## Scope

- Compare nominal vCPU, RAM, storage, bundled networking and advertised monthly prices.
- Explain the difference between AWS Lightsail bundles and EC2 line-item billing.
- Translate the existing Diffmagic runtime and benchmark observations into a sensible initial host size.
- Record deployment constraints, cost assumptions, caveats and validation gates.

## Out of scope

- Changes to the Diffmagic engine, pipeline, API, viewer or queue implementation.
- Provisioning a VPS/EC2/Lightsail instance, DNS changes, TLS setup or production deployment.
- Introducing Kubernetes, managed databases, Redis, distributed workers, object storage or other services not required by the current single-host Compose architecture.

## Current conclusion

**Preferred starting point: OVHcloud VPS-2 (4 vCores, 8 GB RAM, 75 GB NVMe; advertised from $8.50/month before tax).** It provides more nominal CPU and the same RAM as AWS Lightsail's 8 GB plan for a much lower advertised price. VPS-1 is a lower-cost 4 GB alternative, but the workload's peak RAM has not been measured. VPS-3 is a reasonable upgrade if measurements show a need.

AWS remains viable if AWS ecosystem integration is a requirement. Lightsail is the relevant simple VPS-style AWS comparison; EC2 in Tel Aviv is materially more expensive for a continuously running small instance.

This is a **provider shortlist, not a final performance verdict**. OVH vCores and AWS vCPUs are not guaranteed to have equivalent sustained CPU performance. Benchmark the same Diffmagic workload on the chosen host before treating capacity as validated.

## Entry points

- [INDEX.md](INDEX.md) — task-specific reading paths.
- [PROGRESS.md](PROGRESS.md) — current state, gates and next actions.
- [NEXT_PROMPT](NEXT_PROMPT) — next-session bootstrap.
- [HOSTING_COMPARISON.md](HOSTING_COMPARISON.md) — plans, pricing, estimates and deployment shape.
- [DECISIONS.md](DECISIONS.md) — current recommendations and open decisions.
- [EVIDENCE.md](EVIDENCE.md) — source snapshot, workload evidence and limitations.
- Existing Docker implementation notes: [docker/README.md](../../../../docker/README.md) and [docker-compose.yml](../../../../docker-compose.yml).
- Existing Docker workspace: [../diffmagic-docker/README.md](../diffmagic-docker/README.md).
- Workspace rules: [../../../../playbooks/conversations.md](../../../playbooks/conversations.md).

## Status

**Research and documentation complete; deployment not started.** No cloud resources, DNS, firewall rules, secrets or production settings were changed.
