# P-009 phase timings: runs that succeeded

Same phase breakdown as the reference analysis of run 1, computed for every run in
[`P009-RUN-TRACES.md`](P009-RUN-TRACES.md) whose status is `done` (15 of 20), with
averages calculated in Python (script in the [appendix](#appendix-python-script)).
The Python block's own trace lines are broken down further below.

## Method

Each trace line has a millisecond timestamp, so each phase is the span between its
markers. The `mvn` wall time in the run summary is the whole Maven process; the trace
starts at `main: start` and ends at `main: end`, so the part before `main()` (JVM +
Maven startup) is inferred as `mvn − (main: end − main: start)`.

| phase | taken from |
|---|---|
| mvn total | `time` row of the run: `mvn N ms` |
| init (maven/java) | `mvn total − (main: end − main: start)` |
| lhs (enumerate + process) | first `getAllJavaFiles: start` under `Files/lhs` → first `processFiles: end` |
| rhs | first `getAllJavaFiles: start` under `Files/rhs` → next `processFiles: end` |
| assignIDs | sum of every `assignDFSIds: start` → `assignDFSIds: end` pair |
| JSON serialization | last `assignDFSIds: end` → `executeScript: start - Shell`. In `Main.java` (221888f3) that gap is exactly lines 135-158: `Gson.toJson` of `lhs.json` and `rhs.json` |
| shell | `executeScript: start - Shell` → `end - Shell` (`difftastic/diffmagic.sh`) |
| novel_components.py | `executeScript: start - Python` → `end - Python` |
| inside novel_components.py | `[Python] [ts] [novel_components.py:line] <name> START/END` pairs, split so nested calls (e.g. `parse_diff_file_novels` inside `filter_novel_edges`) do not double count |
| precompute | `executeScript: start - Python (precompute diffs)` → its end (`precompute_diffs.py`) |
| residual | trace span minus the phases above (unattributed gaps) |

Sanity checks: the parsed trace-line count equals the declared `trace lines` value for
all 20 runs, and the residual is at most 0.02 s, so the phases account for the whole
`main()` span. Excluded: the four `partial (no diff_components)` runs (3, 5, 8, 13) and run 6
(`no output`, only 8 trace lines, no rhs/shell/python).

### Run 1 as a check of the reference breakdown

| phase | reference (rounded) | computed |
|---|---:|---:|
| mvn total | 28 | 27.67 |
| maven/java init | 7 | 7.07 |
| lhs enumerate + process | 3 | 3.23 |
| rhs | 1 | 1.26 |
| assignIDs | 0.something | 0.07 |
| JSON serialization (135-158) | 8 | 7.95 |
| shell script | 4 | 4.27 |
| novel_components.py | 3 | 3.74 |
| ├ startup (before `__main__`) | | 0.60 |
| ├ filter_novel_edges lhs | | 0.70 |
| ├ filter_novel_edges rhs | | 0.74 |
| ├ parse_diff_file_novels (extra) | | 0.18 |
| ├ parse_diff_file_unchangeds | | 0.11 |
| ├ untraced after unchangeds | | 0.75 |
| ├ create_diff_components | | 0.31 |
| └ teardown + other gaps | | 0.34 |

## Per-run breakdown (done runs, seconds)

| # | repo | mvn total | init | lhs | rhs | assignIDs | JSON 135-158 | shell | novel_components.py | precompute | residual |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `apache/activemq-artemis` | 27.67 | 7.07 | 3.23 | 1.26 | 0.07 | 7.95 | 4.27 | 3.74 | 0.07 | 0.01 |
| 2 | `apache/camel` | 15.43 | 9.19 | 2.30 | 0.50 | 0.01 | 1.33 | 0.79 | 1.24 | 0.06 | 0.01 |
| 4 | `apache/hadoop` | 16.43 | 8.13 | 2.51 | 0.83 | 0.02 | 1.78 | 1.14 | 1.94 | 0.06 | 0.01 |
| 7 | `apache/kafka` | 17.38 | 6.92 | 2.78 | 1.02 | 0.02 | 2.57 | 1.53 | 2.50 | 0.06 | 0.00 |
| 9 | `apache/ozone` | 10.59 | 6.59 | 1.47 | 0.41 | 0.00 | 0.53 | 0.67 | 0.86 | 0.05 | 0.01 |
| 10 | `apache/pinot` | 55.49 | 6.90 | 4.38 | 2.17 | 0.06 | 6.92 | 25.52 | 9.40 | 0.12 | 0.02 |
| 11 | `apache/pulsar` | 29.92 | 7.77 | 2.25 | 0.84 | 0.01 | 1.24 | 16.59 | 1.16 | 0.06 | 0.01 |
| 12 | `apache/solr` | 10.68 | 6.89 | 1.58 | 0.31 | 0.01 | 0.51 | 0.45 | 0.87 | 0.05 | 0.01 |
| 14 | `apache/tomcat` | 10.74 | 7.76 | 1.27 | 0.27 | 0.00 | 0.48 | 0.14 | 0.76 | 0.05 | 0.00 |
| 15 | `jenkinsci/jenkins` | 12.72 | 7.10 | 2.12 | 0.49 | 0.01 | 1.17 | 0.47 | 1.30 | 0.05 | 0.01 |
| 16 | `jline/jline3` | 14.98 | 7.12 | 3.62 | 0.74 | 0.01 | 1.08 | 0.95 | 1.39 | 0.07 | 0.01 |
| 17 | `langchain4j/langchain4j` | 17.42 | 7.28 | 2.52 | 1.25 | 0.03 | 2.34 | 2.22 | 1.70 | 0.06 | 0.01 |
| 18 | `netty/netty` | 12.88 | 6.95 | 1.68 | 0.36 | 0.01 | 1.18 | 1.39 | 1.25 | 0.06 | 0.01 |
| 19 | `netty/netty` | 10.70 | 8.24 | 1.12 | 0.14 | 0.00 | 0.25 | 0.18 | 0.68 | 0.06 | 0.01 |
| 20 | `quarkusio/quarkus` | 21.66 | 6.70 | 4.69 | 1.24 | 0.02 | 3.62 | 2.63 | 2.69 | 0.06 | 0.02 |

## Averages over the 15 done runs (seconds)

| phase | mean | median | min | max | share of mean mvn |
|---|---:|---:|---:|---:|---:|
| mvn total | 18.98 | 15.43 | 10.59 | 55.49 | 100.0% |
| init | 7.37 | 7.10 | 6.59 | 9.19 | 38.9% |
| lhs | 2.50 | 2.30 | 1.12 | 4.69 | 13.2% |
| rhs | 0.79 | 0.74 | 0.14 | 2.17 | 4.1% |
| assignIDs | 0.02 | 0.01 | 0.00 | 0.07 | 0.1% |
| JSON 135-158 | 2.20 | 1.24 | 0.25 | 7.95 | 11.6% |
| shell | 3.93 | 1.14 | 0.14 | 25.52 | 20.7% |
| novel_components.py | 2.10 | 1.30 | 0.68 | 9.40 | 11.1% |
| precompute | 0.06 | 0.06 | 0.05 | 0.12 | 0.3% |
| residual | 0.01 | 0.01 | 0.00 | 0.02 | 0.0% |

## Inside `novel_components.py` (done runs, seconds)

The Python block also logs its own steps (`[Python] [ts] [novel_components.py:line] message`).
`filter_novel_edges` contains nested `parse_diff_file_novels` calls, so each filter call is
split into the nested parse and the rest of the filter. The segments below are
non-overlapping and sum to the `novel_components.py` column above.

| # | repo | novel total | startup | lhs filter | rhs filter | extra parse | unchangeds | untraced | create components | nodes+sinks+teardown |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `apache/activemq-artemis` | 3.74 | 0.60 | 0.70 | 0.74 | 0.18 | 0.11 | 0.75 | 0.31 | 0.34 |
| 2 | `apache/camel` | 1.24 | 0.59 | 0.17 | 0.17 | 0.03 | 0.02 | 0.17 | 0.02 | 0.08 |
| 4 | `apache/hadoop` | 1.94 | 0.61 | 0.31 | 0.30 | 0.09 | 0.05 | 0.21 | 0.17 | 0.21 |
| 7 | `apache/kafka` | 2.50 | 0.63 | 0.55 | 0.50 | 0.16 | 0.08 | 0.37 | 0.02 | 0.19 |
| 9 | `apache/ozone` | 0.86 | 0.57 | 0.04 | 0.07 | 0.01 | 0.01 | 0.04 | 0.06 | 0.06 |
| 10 | `apache/pinot` | 9.40 | 0.77 | 2.08 | 1.93 | 0.33 | 0.17 | 2.32 | 0.86 | 0.94 |
| 11 | `apache/pulsar` | 1.16 | 0.67 | 0.10 | 0.13 | 0.02 | 0.01 | 0.10 | 0.04 | 0.09 |
| 12 | `apache/solr` | 0.87 | 0.63 | 0.06 | 0.06 | 0.02 | 0.01 | 0.04 | 0.01 | 0.05 |
| 14 | `apache/tomcat` | 0.76 | 0.62 | 0.03 | 0.03 | 0.01 | 0.01 | 0.02 | 0.00 | 0.04 |
| 15 | `jenkinsci/jenkins` | 1.30 | 0.61 | 0.15 | 0.18 | 0.06 | 0.03 | 0.14 | 0.01 | 0.13 |
| 16 | `jline/jline3` | 1.39 | 0.64 | 0.18 | 0.22 | 0.04 | 0.02 | 0.14 | 0.06 | 0.09 |
| 17 | `langchain4j/langchain4j` | 1.70 | 0.62 | 0.21 | 0.23 | 0.05 | 0.03 | 0.20 | 0.19 | 0.16 |
| 18 | `netty/netty` | 1.25 | 0.59 | 0.13 | 0.16 | 0.04 | 0.02 | 0.12 | 0.09 | 0.09 |
| 19 | `netty/netty` | 0.68 | 0.61 | 0.01 | 0.02 | 0.00 | 0.00 | 0.01 | 0.01 | 0.03 |
| 20 | `quarkusio/quarkus` | 2.69 | 0.62 | 0.48 | 0.44 | 0.12 | 0.07 | 0.36 | 0.34 | 0.27 |
| **mean** | | **2.10** | **0.63** | **0.35** | **0.35** | **0.08** | **0.04** | **0.33** | **0.15** | **0.18** |

Nested parse detail inside the two filter calls (seconds, mean / max):

| | mean | max |
|---|---:|---:|
| parse_diff_file_novels in lhs filter | 0.08 | 0.35 |
| parse_diff_file_novels in rhs filter | 0.08 | 0.32 |

All traced segments (mean / median / min / max over the 15 done runs):

| segment | mean | median | min | max |
|---|---:|---:|---:|---:|
| `create_diff_components` | 0.15 | 0.06 | 0.00 | 0.86 |
| `create_diff_nodes` | 0.00 | 0.00 | 0.00 | 0.00 |
| `filter_lhs_other` | 0.09 | 0.05 | 0.01 | 0.43 |
| `filter_lhs_parse1` | 0.17 | 0.08 | 0.00 | 1.30 |
| `filter_lhs_parse_work1` | 0.08 | 0.05 | 0.00 | 0.35 |
| `filter_rhs_other` | 0.10 | 0.06 | 0.01 | 0.49 |
| `filter_rhs_parse1` | 0.16 | 0.08 | 0.01 | 1.11 |
| `filter_rhs_parse_work1` | 0.08 | 0.05 | 0.00 | 0.32 |
| `gap_after_create_diff_components` | 0.00 | 0.00 | 0.00 | 0.00 |
| `gap_after_filter_lhs_other` | 0.01 | 0.01 | 0.00 | 0.06 |
| `gap_after_filter_rhs_other` | 0.01 | 0.01 | 0.00 | 0.07 |
| `gap_after_parse_novels_extra` | 0.00 | 0.00 | 0.00 | 0.00 |
| `gap_after_parse_unchangeds` | 0.33 | 0.14 | 0.01 | 2.32 |
| `gap_after_sinks` | 0.00 | 0.00 | 0.00 | 0.00 |
| `gap_after_unify_loop` | 0.00 | 0.00 | 0.00 | 0.00 |
| `parse_novels_extra` | 0.08 | 0.04 | 0.00 | 0.33 |
| `parse_unchangeds` | 0.04 | 0.02 | 0.00 | 0.17 |
| `py_startup` | 0.63 | 0.62 | 0.57 | 0.77 |
| `py_teardown` | 0.10 | 0.07 | 0.02 | 0.36 |
| `sinks` | 0.00 | 0.00 | 0.00 | 0.00 |
| `unify_loop` | 0.06 | 0.01 | 0.00 | 0.46 |
| `unmatched_sinks` | 0.00 | 0.00 | 0.00 | 0.00 |

## Observations

- **init is the most stable cost**: 6.6-9.2 s (mean 7.4 s) regardless of repo size, since
  it is JVM + Maven startup. For small runs it dominates: run 14 spends 7.76 s of its
  10.74 s there, run 9 6.59 s of 10.59 s.
- **assignIDs is negligible**: at most 0.07 s per run (10-18 pairs on the largest runs).
- **JSON serialization** (lines 135-158) ranges 0.25-7.95 s and tracks the size of
  `lhs.json`/`rhs.json` (worst: activemq-artemis 7.95 s).
- **shell (`diffmagic.sh` / difftastic) is the largest variable cost**: mean 3.93 s but
  25.52 s on pinot (46% of that run) and 16.59 s on pulsar (55%). It also has the
  widest spread (0.14-25.52 s).
- **novel_components.py** averages 2.10 s (median 1.30), peaking at 9.40 s on pinot.
  Inside it:
  - interpreter startup before the `__main__` block is a flat ~0.63 s (0.57-0.77) on
    every run, the largest single segment on small runs;
  - the two `filter_novel_edges` calls (0.35 s mean each) are the biggest traced
    work on large runs (2.08 / 1.93 s on pinot), and about a quarter of each is the
    nested `parse_diff_file_novels` (0.08 s mean each; the parse runs three times, the
    third standalone at 0.08 s);
  - `create_diff_components` is 0.15 s mean but 0.86 s on pinot;
  - the largest untraced gap is between `parse_diff_file_unchangeds END` and the
    sinks loop (0.33 s mean, 2.32 s on pinot): node/parent mapping and component
    finding have no trace lines there;
  - `sinks`, `unify_comps loop`, `unmatched_sinks` and `create_diff_nodes` are all
    negligible (<= 0.06 s mean).
- **precompute_diffs.py** is consistently ~0.06 s.
- The phase means sum to the mvn mean (residual ~0.01 s), so nothing significant is
  hidden between the markers.

## Appendix: Python script

The script below produced the tables above; save it as `P009-RUN-TIMINGS.py` and run
`python3 P009-RUN-TIMINGS.py [path/to/P009-RUN-TRACES.md]` (default: `P009-RUN-TRACES.md`
in the current directory). It prints the per-run table, the phase averages, and the
segment averages inside `novel_components.py`.

```python
#!/usr/bin/env python3
"""Phase timing breakdown for the P-009 run traces."""
import re, sys
from datetime import datetime
from statistics import mean, median

PATH = sys.argv[1] if len(sys.argv) > 1 else "P009-RUN-TRACES.md"

TS = re.compile(r'^\[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3}) (Main\.java:\d+)\] (.*)$')
PY = re.compile(r'^\[Python\] \[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3})\] \[([^\]]+)\] (.*)$')

def ts(s):
    return datetime.strptime(s, "%Y-%m-%d %H:%M:%S.%f")

runs = []
cur = None
in_trace = False
for line in open(PATH, encoding="utf-8"):
    line = line.rstrip("\n")
    m = re.match(r'^### (\d+)/20 · (\S+)$', line)
    if m:
        cur = {"n": int(m.group(1)), "repo": m.group(2), "status": None,
               "mat_ms": None, "mvn_ms": None, "events": []}
        runs.append(cur)
        in_trace = False
        continue
    if cur is None:
        continue
    m = re.match(r'^\*\*Status: (.*)\*\*$', line)
    if m:
        cur["status"] = m.group(1)
        continue
    m = re.match(r'^\| time \| mat (\d+) ms · mvn (\d+) ms \|$', line)
    if m:
        cur["mat_ms"], cur["mvn_ms"] = int(m.group(1)), int(m.group(2))
        continue
    if line == "`" * 3 + "text":
        in_trace = True
        continue
    if in_trace and line == "`" * 3:
        in_trace = False
        continue
    if not in_trace:
        continue
    m = TS.match(line)
    if m:
        cur["events"].append((ts(m.group(1)), "java", m.group(2), m.group(3)))
        continue
    m = PY.match(line)
    if m:
        cur["events"].append((ts(m.group(1)), "python", m.group(2), m.group(3)))
        continue

def analyse(r):
    ev = r["events"]
    out = {"n": r["n"], "repo": r["repo"], "status": r["status"]}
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
    if i_main_s is None or i_main_e is None:
        out["error"] = "no main start/end"
        return out
    t_main_s, t_main_e = ev[i_main_s][0], ev[i_main_e][0]
    out["trace_s"] = (t_main_e - t_main_s).total_seconds()
    out["mvn_s"] = r["mvn_ms"] / 1000.0
    out["init_s"] = out["mvn_s"] - out["trace_s"]

    # LHS: from first lhs getAllJavaFiles start to first processFiles end
    i_lhs = first(lambda e: e[3].startswith("getAllJavaFiles: start") and "/Files/lhs" in e[3])
    i_pf1 = first(lambda e: e[3].startswith("processFiles: end"), i_lhs or 0)
    if i_lhs is not None and i_pf1 is not None:
        out["lhs_s"] = (ev[i_pf1][0] - ev[i_lhs][0]).total_seconds()

    # RHS: first rhs getAllJavaFiles start after lhs end, to next processFiles end
    i_rhs = first(lambda e: e[3].startswith("getAllJavaFiles: start") and "/Files/rhs" in e[3], (i_pf1 or 0) + 1)
    i_pf2 = first(lambda e: e[3].startswith("processFiles: end"), (i_rhs or 0) + 1)
    if i_rhs is not None and i_pf2 is not None:
        out["rhs_s"] = (ev[i_pf2][0] - ev[i_rhs][0]).total_seconds()

    # assign ids: sum of start->end pairs
    a, total, open_t = 0.0, 0.0, None
    n_pairs = 0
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

    # Shell
    i_sh_s = first(lambda e: e[3] == "executeScript: start - Shell")
    i_sh_e = first(lambda e: e[3] == "executeScript: end - Shell")
    if i_sh_s is not None and i_sh_e is not None:
        out["shell_s"] = (ev[i_sh_e][0] - ev[i_sh_s][0]).total_seconds()
    if i_sh_s is not None and i_assign_e is not None:
        out["json_s"] = (ev[i_sh_s][0] - ev[i_assign_e][0]).total_seconds()

    # Python (novel_components)
    i_py_s = first(lambda e: e[3] == "executeScript: start - Python")
    i_py_e = first(lambda e: e[3] == "executeScript: end - Python")
    if i_py_s is not None and i_py_e is not None:
        out["novel_s"] = (ev[i_py_e][0] - ev[i_py_s][0]).total_seconds()

    # Python (precompute diffs)
    i_pr_s = first(lambda e: e[3] == "executeScript: start - Python (precompute diffs)")
    i_pr_e = first(lambda e: e[3] == "executeScript: end - Python (precompute diffs)")
    if i_pr_s is not None and i_pr_e is not None:
        out["precompute_s"] = (ev[i_pr_e][0] - ev[i_pr_s][0]).total_seconds()


    # ---- novel_components.py internals ----
    i_py_s = first(lambda e: e[3] == "executeScript: start - Python")
    i_py_e = first(lambda e: e[3] == "executeScript: end - Python")
    if i_py_s is None or i_py_e is None:
        out["residual_s"] = out["trace_s"] - sum(out.get(k, 0.0) for k in ("lhs_s", "rhs_s", "assign_s", "json_s", "shell_s", "precompute_s"))
        return out
    t_py_s, t_py_e = ev[i_py_s][0], ev[i_py_e][0]

    def spans(base):
        """All start->end pairs whose message starts with base, in order."""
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

    # split each filter span into nested parse + the rest
    rest_of_filters = []
    for k, (a, b) in enumerate(filters, 1):
        nested = [(pa, pb) for pa, pb in parses if pa >= a and pb <= b]
        used = a
        for j, (pa, pb) in enumerate(nested, 1):
            outer.append((f"filter_{'lhs' if k == 1 else 'rhs'}_parse{j}", used, pa))
            outer.append((f"filter_{'lhs' if k == 1 else 'rhs'}_parse_work{j}", pa, pb))
            used = pb
        outer.append((f"filter_{'lhs' if k == 1 else 'rhs'}_other", used, b))
    # standalone parse calls (not inside any filter)
    for pa, pb in parses:
        if not any(pa >= a and pb <= b for a, b in filters):
            outer.append(("parse_novels_extra", pa, pb))

    outer = [(l, a, b) for l, a, b in outer if b > a]
    outer.sort(key=lambda x: x[1])

    # non-overlapping timeline, gaps -> novel_other; head/tail vs the exec span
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

    # residual = trace span - accounted phases
    acc = sum(out.get(k, 0.0) for k in ("lhs_s", "rhs_s", "assign_s", "json_s", "shell_s", "novel_s", "precompute_s"))
    out["residual_s"] = out["trace_s"] - acc
    return out

res = [analyse(r) for r in runs]
for o in res:
    if "error" in o:
        print(o)
        continue
    g = lambda k: o.get(k, float("nan"))
    print(f'{o["n"]:>2} {o["repo"]:<24} {o["status"]:<28} mvn={g("mvn_s"):7.2f} init={g("init_s"):6.2f} '
          f'lhs={g("lhs_s"):6.2f} rhs={g("rhs_s"):5.2f} assign={g("assign_s"):5.2f} json={g("json_s"):6.2f} '
          f'shell={g("shell_s"):5.2f} novel={g("novel_s"):5.2f} pre={g("precompute_s"):4.2f} '
          f'res={g("residual_s"):5.2f} pairs={o.get("assign_pairs")}')
    nv = o.get("novel", {})
    if nv:
        print("     novel: " + " ".join(f"{k}={v:.2f}" for k, v in sorted(nv.items(), key=lambda kv: -kv[1])))

done = [o for o in res if o.get("status") == "done" and "error" not in o]
print(f'\ndone runs: {len(done)}')
keys = ["mvn_s", "init_s", "trace_s", "lhs_s", "rhs_s", "assign_s", "json_s", "shell_s", "novel_s", "precompute_s", "residual_s"]
print(f'{"phase":<14} {"mean":>8} {"median":>8} {"min":>8} {"max":>8}')
for k in keys:
    v = [o[k] for o in done if k in o]
    print(f'{k:<14} {mean(v):8.2f} {median(v):8.2f} {min(v):8.2f} {max(v):8.2f}  n={len(v)}')

nkeys = sorted({k for o in done for k in o.get("novel", {})})
print(f'\ninside novel_components.py (per done run, seconds)')
print(f'{"segment":<26} {"mean":>8} {"median":>8} {"min":>8} {"max":>8}')
for k in nkeys:
    v = [o["novel"][k] for o in done if k in o.get("novel", {})]
    print(f'{k:<26} {mean(v):8.2f} {median(v):8.2f} {min(v):8.2f} {max(v):8.2f}  n={len(v)}')
```
