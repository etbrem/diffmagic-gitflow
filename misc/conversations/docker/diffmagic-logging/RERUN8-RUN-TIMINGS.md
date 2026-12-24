# rerun8 phase timings: runs that succeeded

Same phase breakdown as [`P009-RUN-TIMINGS.md`](P009-RUN-TIMINGS.md), computed for all 15
runs of `commits15.csv` issued to `dm-local-repos` on 2026-12-24 (log
`bench-csv/rerun8/rerun-20261224T190349.log`), with averages calculated in Python (script
in the [appendix](#appendix-python-script)). All 15 runs finished `done`, so nothing is
excluded. The Python block's own trace lines are broken down further below.

The runs used the rebuilt `localhost/diffmagic:local` image (`3454bda3b8d6`, built with
`podman build --layers=false` from `diffmagic-gitflow` main `f8fad5b` plus the `Main.java`
`disableHtmlEscaping` change (`b781215`) and the full-log `api_service.py` default
(`419f2e8`), both in PR #51), with `/data` and `/cache` cleared and
`DIFFMAGIC_MAX_PARALLEL_RUNS=1`. Unlike P-009 (Maven
`exec:java`), the new image runs the Java analyzer directly with an AppCDS archive, so the
run's `timings.json` has service steps `materialize`, `provenance`, `java`, `stage`,
`package`; the trace covers the `main()` span inside the `java` step.

## Method

Each trace line has a millisecond timestamp, so each phase is the span between its
markers. The run total is `total_ms` from `timings.json`; the service steps are its
`steps[]` durations. The trace starts at `main: start` and ends at `main: end`, so the
JVM/AppCDS startup before `main()` is inferred as `java − (main: end − main: start)`.

| phase | taken from |
|---|---|
| total | `timings.json` `total_ms` |
| service steps (materialize, provenance, java, stage, package) | `timings.json` `steps[]` |
| init (JVM + AppCDS) | `java − (main: end − main: start)` |
| lhs (enumerate + process) | first `getAllJavaFiles: start` under `Files/lhs` → first `processFiles: end` |
| rhs | first `getAllJavaFiles: start` under `Files/rhs` → next `processFiles: end` |
| assignIDs | sum of every `assignDFSIds: start` → `assignDFSIds: end` pair |
| JSON serialization | last `assignDFSIds: end` → `executeScript: start - Shell`. In the overlay `Main.java` that gap is lines 176-200: final `lhsOutput`/`rhsOutput` fields and the streaming `Gson.toJson` of `lhs.json` and `rhs.json` |
| shell | `executeScript: start - Shell` → `end - Shell` (`difftastic/diffmagic.sh`) |
| novel_components.py | `executeScript: start - Python` → `end - Python` |
| inside novel_components.py | `[Python] [ts] [novel_components.py:line] <name> START/END` pairs, split so nested calls (e.g. `parse_diff_file_novels` inside `filter_novel_edges`) do not double count |
| precompute | `executeScript: start - Python (precompute diffs)` → its end (`precompute_diffs.py`) |
| residual | trace span minus the phases above (unattributed gaps) |

The trace lines come from `outputs/log.txt` inside each run's result zip under
`run-local/data/<run-id>/`; the run ids and commit pairs are in
`bench-csv/rerun8/rerun-20261224T190349.log` and `bench-csv/commits15.csv`. Sanity checks:
the residual is at most 0.03 s on every run, so the trace phases account for the whole
`main()` span, and `total` minus the `java` step equals the four other service steps plus
~0.04 s mean of queue/result overhead.

## Per-run breakdown (done runs, seconds)

`java total` is the `java` step from `timings.json`; the phases after it are inside that
step and sum to it within `residual`.

| # | repo | java total | init | lhs | rhs | assignIDs | JSON 176-200 | shell | novel_components.py | precompute | residual |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `apache/activemq-artemis` | 14.25 | 0.64 | 3.44 | 1.04 | 0.04 | 1.74 | 4.17 | 3.10 | 0.07 | 0.02 |
| 2 | `apache/camel` | 5.72 | 0.42 | 2.19 | 0.68 | 0.01 | 0.69 | 0.76 | 0.89 | 0.06 | 0.02 |
| 3 | `apache/hadoop` | 7.17 | 0.42 | 2.71 | 0.85 | 0.02 | 0.79 | 1.02 | 1.29 | 0.06 | 0.01 |
| 4 | `apache/kafka` | 10.00 | 0.54 | 2.89 | 0.95 | 0.03 | 2.33 | 1.26 | 1.92 | 0.06 | 0.02 |
| 5 | `apache/ozone` | 4.30 | 0.38 | 1.80 | 0.43 | 0.02 | 0.40 | 0.74 | 0.45 | 0.07 | 0.02 |
| 6 | `apache/pinot` | 41.34 | 0.63 | 4.38 | 2.06 | 0.12 | 3.82 | 21.66 | 8.54 | 0.11 | 0.03 |
| 7 | `apache/pulsar` | 16.78 | 0.59 | 2.12 | 0.40 | 0.01 | 0.82 | 12.10 | 0.66 | 0.06 | 0.02 |
| 8 | `apache/solr` | 3.64 | 0.37 | 1.86 | 0.31 | 0.01 | 0.30 | 0.33 | 0.38 | 0.05 | 0.02 |
| 9 | `apache/tomcat` | 2.77 | 0.43 | 1.49 | 0.16 | 0.00 | 0.18 | 0.14 | 0.30 | 0.05 | 0.02 |
| 10 | `jenkinsci/jenkins` | 4.65 | 0.41 | 2.00 | 0.38 | 0.01 | 0.66 | 0.40 | 0.71 | 0.05 | 0.03 |
| 11 | `jline/jline3` | 6.02 | 0.40 | 2.07 | 0.71 | 0.02 | 1.07 | 0.81 | 0.83 | 0.08 | 0.02 |
| 12 | `langchain4j/langchain4j` | 6.72 | 0.49 | 2.10 | 0.56 | 0.02 | 0.67 | 1.67 | 1.13 | 0.06 | 0.02 |
| 13 | `netty/netty` | 5.45 | 0.39 | 1.99 | 0.34 | 0.04 | 0.65 | 1.23 | 0.75 | 0.05 | 0.01 |
| 14 | `netty/netty` | 2.41 | 0.36 | 1.19 | 0.15 | 0.00 | 0.20 | 0.18 | 0.27 | 0.05 | 0.01 |
| 15 | `quarkusio/quarkus` | 10.12 | 0.39 | 3.03 | 1.00 | 0.03 | 1.33 | 2.26 | 2.02 | 0.05 | 0.02 |

### Service steps per run (`timings.json`, seconds)

| # | repo | total | materialize | provenance | java | stage | package |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | `apache/activemq-artemis` | 16.95 | 0.83 | 0.44 | 14.25 | 0.36 | 1.02 |
| 2 | `apache/camel` | 7.24 | 0.69 | 0.33 | 5.72 | 0.16 | 0.29 |
| 3 | `apache/hadoop` | 8.79 | 0.62 | 0.34 | 7.17 | 0.21 | 0.42 |
| 4 | `apache/kafka` | 11.84 | 0.59 | 0.32 | 10.00 | 0.25 | 0.65 |
| 5 | `apache/ozone` | 5.39 | 0.54 | 0.30 | 4.30 | 0.11 | 0.10 |
| 6 | `apache/pinot` | 46.36 | 0.72 | 0.35 | 41.34 | 0.81 | 3.10 |
| 7 | `apache/pulsar` | 18.15 | 0.59 | 0.37 | 16.78 | 0.20 | 0.17 |
| 8 | `apache/solr` | 4.85 | 0.65 | 0.30 | 3.64 | 0.13 | 0.08 |
| 9 | `apache/tomcat` | 3.88 | 0.57 | 0.33 | 2.77 | 0.12 | 0.05 |
| 10 | `jenkinsci/jenkins` | 5.91 | 0.57 | 0.32 | 4.65 | 0.14 | 0.18 |
| 11 | `jline/jline3` | 7.36 | 0.59 | 0.29 | 6.02 | 0.16 | 0.25 |
| 12 | `langchain4j/langchain4j` | 8.21 | 0.61 | 0.32 | 6.72 | 0.18 | 0.35 |
| 13 | `netty/netty` | 6.74 | 0.57 | 0.31 | 5.45 | 0.16 | 0.22 |
| 14 | `netty/netty` | 3.36 | 0.51 | 0.28 | 2.41 | 0.10 | 0.02 |
| 15 | `quarkusio/quarkus` | 11.86 | 0.54 | 0.31 | 10.12 | 0.23 | 0.63 |

## Averages over the 15 done runs (seconds)

Share is of the mean total (11.13 s).

| phase | mean | median | min | max | share of mean total |
|---|---:|---:|---:|---:|---:|
| total | 11.13 | 7.36 | 3.36 | 46.36 | 100.0% |
| materialize | 0.61 | 0.59 | 0.51 | 0.83 | 5.5% |
| provenance | 0.33 | 0.32 | 0.28 | 0.44 | 2.9% |
| java | 9.42 | 6.02 | 2.41 | 41.34 | 84.7% |
| init | 0.46 | 0.42 | 0.36 | 0.64 | 4.1% |
| lhs | 2.35 | 2.10 | 1.19 | 4.38 | 21.1% |
| rhs | 0.67 | 0.56 | 0.15 | 2.06 | 6.0% |
| assignIDs | 0.03 | 0.02 | 0.00 | 0.12 | 0.2% |
| JSON 176-200 | 1.04 | 0.69 | 0.18 | 3.82 | 9.4% |
| shell | 3.25 | 1.02 | 0.14 | 21.66 | 29.2% |
| novel_components.py | 1.55 | 0.83 | 0.27 | 8.54 | 13.9% |
| precompute | 0.06 | 0.06 | 0.05 | 0.11 | 0.6% |
| residual | 0.02 | 0.02 | 0.01 | 0.03 | 0.2% |
| stage | 0.22 | 0.16 | 0.10 | 0.81 | 2.0% |
| package | 0.50 | 0.25 | 0.02 | 3.10 | 4.5% |

## Inside `novel_components.py` (done runs, seconds)

The Python block also logs its own steps (`[Python] [ts] [novel_components.py:line] message`).
`filter_novel_edges` contains nested `parse_diff_file_novels` calls, so each filter call is
split into the nested parse and the rest of the filter. The segments below are
non-overlapping and sum to the `novel_components.py` column above.

| # | repo | novel total | startup | lhs filter | rhs filter | extra parse | unchangeds | untraced | create components | nodes+sinks+teardown |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `apache/activemq-artemis` | 3.10 | 0.22 | 0.73 | 0.68 | 0.18 | 0.10 | 0.60 | 0.22 | 0.36 |
| 2 | `apache/camel` | 0.89 | 0.20 | 0.18 | 0.17 | 0.03 | 0.02 | 0.16 | 0.02 | 0.12 |
| 3 | `apache/hadoop` | 1.29 | 0.18 | 0.27 | 0.25 | 0.08 | 0.05 | 0.15 | 0.15 | 0.16 |
| 4 | `apache/kafka` | 1.92 | 0.19 | 0.46 | 0.50 | 0.15 | 0.09 | 0.32 | 0.02 | 0.19 |
| 5 | `apache/ozone` | 0.45 | 0.18 | 0.04 | 0.06 | 0.01 | 0.01 | 0.03 | 0.05 | 0.06 |
| 6 | `apache/pinot` | 8.54 | 0.30 | 1.77 | 1.72 | 0.32 | 0.19 | 1.99 | 1.10 | 1.14 |
| 7 | `apache/pulsar` | 0.66 | 0.20 | 0.11 | 0.12 | 0.02 | 0.01 | 0.08 | 0.04 | 0.07 |
| 8 | `apache/solr` | 0.38 | 0.18 | 0.05 | 0.05 | 0.02 | 0.01 | 0.02 | 0.01 | 0.04 |
| 9 | `apache/tomcat` | 0.30 | 0.17 | 0.03 | 0.03 | 0.01 | 0.01 | 0.02 | 0.00 | 0.03 |
| 10 | `jenkinsci/jenkins` | 0.71 | 0.19 | 0.13 | 0.14 | 0.04 | 0.02 | 0.08 | 0.01 | 0.09 |
| 11 | `jline/jline3` | 0.83 | 0.20 | 0.17 | 0.15 | 0.04 | 0.03 | 0.09 | 0.06 | 0.08 |
| 12 | `langchain4j/langchain4j` | 1.13 | 0.19 | 0.19 | 0.20 | 0.06 | 0.03 | 0.17 | 0.16 | 0.14 |
| 13 | `netty/netty` | 0.75 | 0.17 | 0.11 | 0.13 | 0.03 | 0.02 | 0.09 | 0.10 | 0.09 |
| 14 | `netty/netty` | 0.27 | 0.19 | 0.01 | 0.01 | 0.01 | 0.00 | 0.01 | 0.01 | 0.03 |
| 15 | `quarkusio/quarkus` | 2.02 | 0.18 | 0.41 | 0.41 | 0.13 | 0.07 | 0.28 | 0.30 | 0.24 |
| **mean** | | **1.55** | **0.20** | **0.31** | **0.31** | **0.08** | **0.04** | **0.27** | **0.15** | **0.19** |

Nested parse detail inside the two filter calls (seconds, mean / max):

| | mean | max |
|---|---:|---:|
| parse_diff_file_novels in lhs filter | 0.08 | 0.36 |
| parse_diff_file_novels in rhs filter | 0.08 | 0.33 |

All traced segments (mean / median / min / max over the 15 done runs):

| segment | mean | median | min | max |
|---|---:|---:|---:|---:|
| `create_diff_components` | 0.15 | 0.05 | 0.00 | 1.10 |
| `create_diff_nodes` | 0.00 | 0.00 | 0.00 | 0.00 |
| `filter_lhs_other` | 0.10 | 0.06 | 0.00 | 0.46 |
| `filter_lhs_parse1` | 0.13 | 0.07 | 0.00 | 0.96 |
| `filter_lhs_parse_work1` | 0.08 | 0.04 | 0.00 | 0.36 |
| `filter_rhs_other` | 0.10 | 0.06 | 0.01 | 0.47 |
| `filter_rhs_parse1` | 0.13 | 0.06 | 0.00 | 0.92 |
| `filter_rhs_parse_work1` | 0.08 | 0.04 | 0.00 | 0.33 |
| `gap_after_create_diff_components` | 0.00 | 0.00 | 0.00 | 0.00 |
| `gap_after_filter_lhs_other` | 0.01 | 0.01 | 0.00 | 0.07 |
| `gap_after_filter_rhs_other` | 0.01 | 0.01 | 0.00 | 0.07 |
| `gap_after_parse_novels_extra` | 0.00 | 0.00 | 0.00 | 0.00 |
| `gap_after_parse_unchangeds` | 0.27 | 0.09 | 0.01 | 1.99 |
| `gap_after_unify_loop` | 0.00 | 0.00 | 0.00 | 0.00 |
| `parse_novels_extra` | 0.08 | 0.04 | 0.01 | 0.32 |
| `parse_unchangeds` | 0.04 | 0.02 | 0.00 | 0.19 |
| `py_startup` | 0.20 | 0.19 | 0.17 | 0.30 |
| `py_teardown` | 0.11 | 0.07 | 0.02 | 0.51 |
| `sinks` | 0.00 | 0.00 | 0.00 | 0.00 |
| `unify_loop` | 0.06 | 0.01 | 0.00 | 0.48 |

## Comparison with rerun7 (same 15 runs, 1 worker)

Rerun7 ran the same `commits15.csv` through the Maven image; rerun8 uses the rebuilt
AppCDS image. Values are means over the 15 done runs (seconds):

| phase | rerun7 | rerun8 | delta | change |
|---|---:|---:|---:|---:|
| total | 15.52 | 11.13 | -4.39 | -28.3% |
| java step | 13.54 | 9.42 | -4.12 | -30.4% |
| traced `main()` span | 10.85 | 8.97 | -1.88 | -17.3% |
| init / JVM startup inside `java` | 2.69 | 0.46 | -2.23 | -82.9% |
| lhs | 2.27 | 2.35 | +0.08 | +3.5% |
| rhs | 0.71 | 0.67 | -0.04 | -5.6% |
| assignIDs | 0.02 | 0.03 | +0.01 | +50% |
| JSON serialization | 1.95 | 1.04 | -0.91 | -46.7% |
| shell (`diffmagic.sh`) | 3.73 | 3.25 | -0.48 | -12.9% |
| novel_components.py | 2.09 | 1.55 | -0.54 | -25.8% |
| precompute | 0.06 | 0.06 | 0.00 | 0% |
| residual | 0.01 | 0.02 | +0.01 | +100% |

- The 4.39 s drop is mostly the `java` step (-4.12 s): JSON, shell and
  `novel_components.py` together save ~1.9 s per run, and replacing Maven startup with
  AppCDS removes ~2.2 s more. Non-Java overhead is 1.98 s in rerun7 vs 1.71 s in rerun8
  (the four service steps plus ~0.04 s).
- Every run got faster; the largest absolute wins are pinot (59.16 -> 46.36, -12.80),
  artemis (26.59 -> 16.95, -9.64), pulsar (21.94 -> 18.15, -3.79) and hadoop
  (13.33 -> 8.79, -4.54). The mean total drops from 15.52 to 11.13 s and the median from
  11.22 to 7.36 s.

## Observations

- **init is flat and small**: the JVM/AppCDS startup before `main()` is 0.46 s mean
  (0.36-0.64) versus 7.37 s mean for Maven startup in P-009. The `java` step dominates the
  total: mean 9.42 s of 11.13 s (84.7%), median 6.02 of 7.36 s.
- **service steps**: materialize 0.61 s mean, provenance 0.33, stage 0.22, package 0.50
  (0.51-0.83, 0.28-0.44, 0.10-0.81, 0.02-3.10); together 1.66 s mean. Pinot is the outlier
  for stage (0.81) and package (3.10).
- **assignIDs is negligible**: at most 0.12 s per run (pinot, 10-18 pairs); median 0.02 s.
- **lhs and rhs track repo size**: lhs 2.35 s mean (1.19-4.38), rhs 0.67 s mean
  (0.15-2.06), nearly unchanged from P-009 (2.50 / 0.79).
- **JSON serialization** (lines 176-200) ranges 0.18-3.82 s, mean 1.04 s (median 0.69),
  worst pinot 3.82 s; down from 2.20 s mean in P-009. The image has `disableHtmlEscaping`
  (upstream `cb42d63`) and streams both files via `FileWriter`.
- **shell (`diffmagic.sh` / difftastic) is the largest variable cost**: mean 3.25 s,
  median 1.02 s, spread 0.14-21.66 s; 21.66 s on pinot (47% of its 46.36 s total) and
  12.10 s on pulsar (67% of its total). Excluding pinot and pulsar it is 0.14-4.17 s.
- **novel_components.py** averages 1.55 s (median 0.83), peaking at 8.54 s on pinot.
  Inside it:
  - interpreter startup before the `__main__` block is a flat ~0.20 s (0.17-0.30) on
    every run, down from 0.63 s mean in P-009;
  - the two `filter_novel_edges` calls (0.31 s mean each) are the biggest traced work on
    large runs (1.77 / 1.72 s on pinot), and about a quarter of each is the nested
    `parse_diff_file_novels` (0.08 s mean each; the parse also runs a third time
    standalone at 0.08 s);
  - `create_diff_components` is 0.15 s mean but 1.10 s on pinot;
  - the largest untraced gap is between `parse_diff_file_unchangeds END` and the sinks
    loop (0.27 s mean, 1.99 s on pinot): node/parent mapping and component finding have
    no trace lines there;
  - `sinks`, `unify_comps loop`, `unmatched_sinks` and `create_diff_nodes` are negligible
    (<= 0.06 s mean; unify_loop 0.48 s max on pinot).
- **precompute_diffs.py** is consistently ~0.06 s (0.05-0.11).
- The trace phases sum to the `java` step (residual <= 0.03 s), and `total` = `java` +
  the four other service steps + ~0.04 s, so nothing significant is hidden between the
  markers.

## Appendix: Python script

The script below produced the tables above; it is saved as
`/workspace/diffmagic/work/bench-csv/rerun8-timings.py`. Run it with
`python3 rerun8-timings.py [data-dir] [rerun15 log]` (defaults:
`/workspace/diffmagic/work/run-local/data` and
`/workspace/diffmagic/work/bench-csv/rerun8/rerun-20261224T190349.log`). It reads each
run's `timings.json` and `*.zip` → `outputs/log.txt`, and prints the per-run values, the
phase averages, and the segment averages inside `novel_components.py`.

```python
#!/usr/bin/env python3
"""Phase timing breakdown for the rerun8 runs (docker serve, AppCDS analyzer, 1 worker)."""
import ast, json, re, sys, zipfile
from datetime import datetime
from pathlib import Path
from statistics import mean, median

DATA = Path(sys.argv[1] if len(sys.argv) > 1 else "/workspace/diffmagic/work/run-local/data")
RLOG = Path(sys.argv[2] if len(sys.argv) > 2 else "/workspace/diffmagic/work/bench-csv/rerun8/rerun-20261224T190349.log")

TS = re.compile(r'^\[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3}) (Main\.java:\d+)\] (.*)$')
PY = re.compile(r'^\[Python\] \[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3})\] \[([^\]]+)\] (.*)$')

def ts(s):
    return datetime.strptime(s, "%Y-%m-%d %H:%M:%S.%f")

runs = []
for line in RLOG.read_text(encoding="utf-8").splitlines():
    m = re.match(r'^\[(\d+)/15\] (\S+) \S+ -> 202 (\{.*\})$', line)
    if m:
        j = ast.literal_eval(m.group(3))
        runs.append({"n": int(m.group(1)), "repo": m.group(2), "id": j["id"],
                     "before": j["before"], "after": j["after"], "events": []})

for r in runs:
    d = DATA / r["id"]
    tj = json.loads((d / "timings.json").read_text())
    r["timings"] = {s["name"]: s["duration_ms"] / 1000.0 for s in tj["steps"]}
    r["total_s"] = tj["total_ms"] / 1000.0
    z = next(d.glob("*.zip"))
    with zipfile.ZipFile(z) as zf:
        log = zf.read("outputs/log.txt").decode("utf-8", "replace")
    for line in log.splitlines():
        m = TS.match(line)
        if m:
            r["events"].append((ts(m.group(1)), "java", m.group(2), m.group(3)))
            continue
        m = PY.match(line)
        if m:
            r["events"].append((ts(m.group(1)), "python", m.group(2), m.group(3)))

def analyse(r):
    ev = r["events"]
    out = {"n": r["n"], "repo": r["repo"], "after": r["after"], "id": r["id"],
           "total_s": r["total_s"], **r["timings"]}
    def first(pred, start=0):
        for i in range(start, len(ev)):
            if pred(ev[i]):
                return i
        return None
    def last(pred):
        for i in range(len(ev) - 1, -1, -1):
            if pred(ev[i]):
                return i
        return None

    i_main_s = first(lambda e: e[3] == "main: start")
    i_main_e = last(lambda e: e[3] == "main: end")
    t_main_s, t_main_e = ev[i_main_s][0], ev[i_main_e][0]
    out["trace_s"] = (t_main_e - t_main_s).total_seconds()
    out["init_s"] = out["java"] - out["trace_s"]

    i_lhs = first(lambda e: e[3].startswith("getAllJavaFiles: start") and "/Files/lhs" in e[3])
    i_pf1 = first(lambda e: e[3].startswith("processFiles: end"), i_lhs or 0)
    out["lhs_s"] = (ev[i_pf1][0] - ev[i_lhs][0]).total_seconds()

    i_rhs = first(lambda e: e[3].startswith("getAllJavaFiles: start") and "/Files/rhs" in e[3], (i_pf1 or 0) + 1)
    i_pf2 = first(lambda e: e[3].startswith("processFiles: end"), (i_rhs or 0) + 1)
    out["rhs_s"] = (ev[i_pf2][0] - ev[i_rhs][0]).total_seconds()

    total, open_t, n_pairs = 0.0, None, 0
    for e in ev:
        if e[3] == "assignDFSIds: start":
            open_t = e[0]
        elif e[3] == "assignDFSIds: end" and open_t is not None:
            total += (e[0] - open_t).total_seconds()
            n_pairs += 1
            open_t = None
    out["assign_s"] = total
    out["assign_pairs"] = n_pairs
    i_assign_e = last(lambda e: e[3] == "assignDFSIds: end")

    i_sh_s = first(lambda e: e[3] == "executeScript: start - Shell")
    i_sh_e = first(lambda e: e[3] == "executeScript: end - Shell")
    out["shell_s"] = (ev[i_sh_e][0] - ev[i_sh_s][0]).total_seconds()
    out["json_s"] = (ev[i_sh_s][0] - ev[i_assign_e][0]).total_seconds()

    i_py_s = first(lambda e: e[3] == "executeScript: start - Python")
    i_py_e = first(lambda e: e[3] == "executeScript: end - Python")
    out["novel_s"] = (ev[i_py_e][0] - ev[i_py_s][0]).total_seconds()

    i_pr_s = first(lambda e: e[3] == "executeScript: start - Python (precompute diffs)")
    i_pr_e = first(lambda e: e[3] == "executeScript: end - Python (precompute diffs)")
    out["precompute_s"] = (ev[i_pr_e][0] - ev[i_pr_s][0]).total_seconds()

    t_py_s, t_py_e = ev[i_py_s][0], ev[i_py_e][0]
    def spans(base):
        res, open_t = [], None
        for e in ev[i_py_s:i_py_e + 1]:
            if e[3].startswith(base + " START"):
                open_t = e[0]
            elif e[3].startswith(base + " END") and open_t is not None:
                res.append((open_t, e[0]))
                open_t = None
        return res
    def secs(a, b):
        return (b - a).total_seconds()

    filters = spans("filter_novel_edges")
    parses = spans("parse_diff_file_novels")
    outer_names = [
        ("parse_unchangeds", "parse_diff_file_unchangeds"),
        ("sinks", "rhs_all_sinks / lhs_all_sinks"),
        ("unify_loop", "unify_comps loop"),
        ("unmatched_sinks", "unmatched_sinks"),
        ("create_diff_components", "create_diff_components"),
        ("create_diff_nodes", "create_diff_nodes"),
    ]
    outer = []
    for label, base in outer_names:
        for a, b in spans(base):
            outer.append((label, a, b))
    for k, (a, b) in enumerate(filters, 1):
        side = "lhs" if k == 1 else "rhs"
        nested = [(pa, pb) for pa, pb in parses if pa >= a and pb <= b]
        used = a
        for j, (pa, pb) in enumerate(nested, 1):
            outer.append((f"filter_{side}_parse{j}", used, pa))
            outer.append((f"filter_{side}_parse_work{j}", pa, pb))
            used = pb
        outer.append((f"filter_{side}_other", used, b))
    for pa, pb in parses:
        if not any(pa >= a and pb <= b for a, b in filters):
            outer.append(("parse_novels_extra", pa, pb))
    outer = [(l, a, b) for l, a, b in outer if b > a]
    outer.sort(key=lambda x: x[1])
    segments = []
    cursor = t_py_s
    for l, a, b in outer:
        if a > cursor:
            if not segments:
                segments.append(("py_startup", cursor, a))
            else:
                segments.append((f"gap_after_{segments[-1][0]}", cursor, a))
        segments.append((l, a, b))
        cursor = max(cursor, b)
    if t_py_e > cursor:
        segments.append(("py_teardown", cursor, t_py_e))
    acc_nov = {}
    for l, a, b in segments:
        acc_nov[l] = acc_nov.get(l, 0.0) + secs(a, b)
    out["novel"] = acc_nov
    acc = sum(out.get(k, 0.0) for k in ("lhs_s", "rhs_s", "assign_s", "json_s", "shell_s", "novel_s", "precompute_s"))
    out["residual_s"] = out["trace_s"] - acc
    return out

res = [analyse(r) for r in runs]

for o in res:
    g = lambda k: o.get(k, float("nan"))
    print(f'{o["n"]:>2} {o["repo"]:<24} total={g("total_s"):6.2f} mat={g("materialize"):5.2f} prov={g("provenance"):5.2f} '
          f'java={g("java"):6.2f} init={g("init_s"):5.2f} lhs={g("lhs_s"):5.2f} rhs={g("rhs_s"):5.2f} '
          f'asg={g("assign_s"):5.2f} json={g("json_s"):5.2f} shell={g("shell_s"):5.2f} novel={g("novel_s"):5.2f} '
          f'pre={g("precompute_s"):4.2f} res={g("residual_s"):5.2f} stage={g("stage"):5.2f} pack={g("package"):5.2f}')

print(f'\n{len(res)} done runs')
keys = ["total_s", "materialize", "provenance", "java", "stage", "package", "init_s", "trace_s",
        "lhs_s", "rhs_s", "assign_s", "json_s", "shell_s", "novel_s", "precompute_s", "residual_s"]
print(f'{"phase":<14} {"mean":>8} {"median":>8} {"min":>8} {"max":>8}')
for k in keys:
    v = [o[k] for o in res if k in o]
    print(f'{k:<14} {mean(v):8.2f} {median(v):8.2f} {min(v):8.2f} {max(v):8.2f}  n={len(v)}')

nkeys = sorted({k for o in res for k in o.get("novel", {})})
print('\ninside novel_components.py (per run, seconds)')
print(f'{"segment":<26} {"mean":>8} {"median":>8} {"min":>8} {"max":>8}')
for k in nkeys:
    v = [o["novel"][k] for o in res if k in o.get("novel", {})]
    print(f'{k:<26} {mean(v):8.2f} {median(v):8.2f} {min(v):8.2f} {max(v):8.2f}  n={len(v)}')
```
