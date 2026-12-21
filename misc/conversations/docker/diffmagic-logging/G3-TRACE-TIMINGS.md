# G3 benchmark: P-009 trace timings (20 commits)

Source: P-009 timestamped trace lines (`logWithTimestamp` / `_trace`) from `/srv/podman/diffmagic/data/.jobs/<id>.log`, cross-checked with `timings.json` (server stage timings) and `timings_detail.jsonl` (INSTRUMENTATION events). Instrumented image 25160038dc91 (`DIFFMAGIC_INSTRUMENTATION` on), pins aa35f254/c83b1885.

P-009 trace points: Main.java main start/end, processFiles, assignDFSIds, executeScript, getAllJavaFiles; novel_components.py __main__ block, filter_novel_edges, parse_diff_file_novels/unchangeds, all_sinks, unify_comps loop, unmatched_sinks, create_diff_components, create_diff_nodes.

## P-009 phase timings per run (ms from trace timestamps)

| # | repo | after | id | status | total_ms (timings.json) | main span | processFiles lhs/rhs | assignDFSIds | exec Shell | exec Python | exec precompute | novel __main__ | filter_novel_edges lhs/rhs | create_components | create_nodes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | apache/activemq-artemis | 18a9d8716b | 295710a87cea | done | 28818 | 18196 | 3278/1138 | 32 | 5119 | 3636 | 65 | 2783 | 735/679 | 248 | 1 |
| 2 | apache/camel | efd80d5ee2 | 0ef8852a70e6 | done | 16183 | 6418 | 2147/717 | 13 | 824 | 1270 | 76 | 633 | 176/197 | 21 | 2 |
| 3 | apache/camel | d2d55e2ad7 | fa25bf3571e6 | failed | 18598 | 15195 | 3214/1087 | 23 | 5263 | 2587 | 68 | - | 622/550 | - | - |
| 4 | apache/hadoop | baaeebe5e4 | 167352ad9950 | done | 13582 | 9294 | 2505/1070 | 20 | 1428 | 2135 | 69 | 1342 | 345/353 | 171 | 3 |
| 5 | apache/hbase | 83349f1193 | f7a2dc12fe26 | failed | 16960 | 13302 | 3106/931 | 38 | 2860 | 3026 | 81 | - | 536/576 | - | - |
| 6 | apache/kafka | 31636802a6 | 9129015fdd31 | failed | 3449 | 28 | 4 | 0 | - | - | - | - |  | - | - |
| 7 | apache/kafka | a1c6d68ef9 | 61f24b887238 | done | 17504 | 12397 | 2950/1011 | 49 | 1479 | 2717 | 67 | 1911 | 587/573 | 27 | 1 |
| 8 | apache/maven | 07a99131e3 | b1755451a35c | failed | 7899 | 4632 | 1777/425 | 11 | 460 | 1003 | 70 | - | 105/118 | - | - |
| 9 | apache/ozone | b389ef4869 | 4929ee10b9b2 | done | 8032 | 4802 | 1480/336 | 11 | 882 | 1322 | 56 | 312 | 54/78 | 52 | 8 |
| 10 | apache/pinot | 5e05b9cf06 | d5a139d78930 | done | 59407 | 46883 | 4286/1703 | 52 | 25021 | 8695 | 95 | 7676 | 1869/1836 | 785 | 3 |
| 11 | apache/pulsar | d6210341fb | c40888c6c31c | done | 24776 | 19577 | 3715/1265 | 13 | 11898 | 1079 | 56 | 391 | 96/116 | 35 | 3 |
| 12 | apache/solr | cc8b89afb7 | 11f31b88f993 | done | 6942 | 3351 | 1598/258 | 6 | 291 | 719 | 52 | 172 | 51/49 | 9 | 1 |
| 13 | apache/tika | 94578a2010 | bb8fc9758423 | failed | 12514 | 9168 | 2523/799 | 16 | 1909 | 1777 | 68 | - | 343/354 | - | - |
| 14 | apache/tomcat | 864e38e234 | 1512b1470251 | done | 7248 | 2908 | 1466/177 | 4 | 142 | 719 | 52 | 120 | 34/40 | 3 | 0 |
| 15 | jenkinsci/jenkins | 89bf2a1d7a | 34d5c11caf81 | done | 9314 | 5572 | 2181/576 | 15 | 471 | 1178 | 50 | 584 | 167/166 | 10 | 1 |
| 16 | jline/jline3 | e06da6c398 | fd9a44efe56c | done | 9701 | 5984 | 2090/467 | 10 | 925 | 1161 | 53 | 543 | 147/147 | 58 | 1 |
| 17 | langchain4j/langchain4j | 9ec2a14a16 | 9bb7a6e8e79b | done | 11955 | 7942 | 2566/441 | 13 | 1947 | 1447 | 63 | 852 | 196/217 | 136 | 3 |
| 18 | netty/netty | bccc62a8c3 | a91bcdfc2686 | done | 9732 | 6169 | 1775/466 | 7 | 1417 | 1266 | 59 | 663 | 132/163 | 106 | 4 |
| 19 | netty/netty | 0c931944de | 93c22bc188b9 | done | 5921 | 2879 | 1536/160 | 4 | 196 | 604 | 53 | 49 | 11/16 | 6 | 1 |
| 20 | quarkusio/quarkus | 9188b9cddc | 289f8eec1425 | done | 16941 | 12410 | 3054/1046 | 25 | 2391 | 2512 | 60 | 1833 | 427/455 | 333 | 2 |
## Findings

- 20 runs: 15 done, 5 failed. All failures reproduce on the gate-on image: apache/camel d2d55e2ad7 (fa25bf3571e6), apache/hbase 83349f1193 (f7a2dc12fe26), apache/kafka 31636802a6 (9129015fdd31), apache/maven 07a99131e3 (b1755451a35c), apache/tika 94578a2010 (bb8fc9758423).
- kafka 9129015fdd31 dies in Main.processFiles (empty lhs, Main.java:614) before the Python stage: only 8 Main.java traces, no novel_components.py traces.
- The other 4 failures (camel, hbase, maven, tika) crash inside novel_components.py: filter_novel_edges and parse_diff_file_* complete, __main__ never reaches its END.
- Among the 15 successful runs, novel_components.py __main__ totals 19864.0 ms (create_diff_components 2000.0 ms, create_diff_nodes 34.0 ms, filter_novel_edges 10112.0 ms, parse_diff_file_novels 3509.0 ms).
- create_diff_components is the dominant P-009-traced Python function (pinot 785 ms, quarkus 333 ms, artemis 248 ms); filter_novel_edges (rhs usually a little above lhs) and parse_diff_file_novels dominate the rest.
- Main.java side, executeScript Shell (difftastic) dominates several runs (pinot 25.0 s, pulsar 11.9 s, artemis 5.1 s), while the Python stage is 0.6-8.7 s.
- The trace lines are cheap relative to the stages; the spans account for the run minus queue/materialize/package overhead.


## Per-run detail

### 1. apache/activemq-artemis 18a9d8716b (295710a87cea) - done
- P-009 traces: 209 lines, first 2026-12-21 20:34:04.980000, last 2026-12-21 20:34:23.176000, span 18196.0 ms
- timings.json total 28818 ms; steps: materialize=631, provenance=451, java=25727, stage=516, package=1439
- timings_detail.jsonl: 110 events; top: java.steps x1 18236.6ms, file.diff x6 10118.1ms, stage.child x3 8820.1ms, difft.process x5 4944.6ms, jdt.serialize x2 4787.7ms, jdt.edges x12 2619.1ms, jdt.batch_parse x2 2537.9ms, json.parse x5 2080.0ms
- Main.java: processFiles 5 files 3278.0 ms, 5 files 1138.0 ms; assignDFSIds 10 calls 32.0 ms; Shell 5119.0 ms; Python 3636.0 ms; Python (precompute diffs) 65.0 ms
- novel_components.py: __main__ 2783 ms; filter_novel_edges lhs 735.0, rhs 679.0; parse_diff_file_novels 184, 185, 190; unchangeds 100 ms; all_sinks 0 ms; unify_loop 88 ms; unmatched_sinks 0 ms; create_components 248 ms; create_nodes 1 ms

### 2. apache/camel efd80d5ee2 (0ef8852a70e6) - done
- P-009 traces: 187 lines, first 2026-12-21 20:37:24.917000, last 2026-12-21 20:37:31.335000, span 6418.0 ms
- timings.json total 16183 ms; steps: materialize=1178, provenance=360, java=13873, stage=247, package=466
- timings_detail.jsonl: 71 events; top: java.steps x1 6447.0ms, stage.child x3 2168.2ms, jdt.batch_parse x2 1804.0ms, file.diff x4 1560.8ms, jdt.serialize x2 1267.4ms, jdt.edges x9 1254.6ms, difft.process x2 570.0ms, components.build x2 383.5ms
- Main.java: processFiles 3 files 2147.0 ms, 4 files 717.0 ms; assignDFSIds 6 calls 13.0 ms; Shell 824.0 ms; Python 1270.0 ms; Python (precompute diffs) 76.0 ms
- novel_components.py: __main__ 633 ms; filter_novel_edges lhs 176.0, rhs 197.0; parse_diff_file_novels 33, 38, 35; unchangeds 18 ms; all_sinks 0 ms; unify_loop 1 ms; unmatched_sinks 0 ms; create_components 21 ms; create_nodes 2 ms

### 3. apache/camel d2d55e2ad7 (fa25bf3571e6) - failed
- P-009 traces: 224 lines, first 2026-12-21 20:37:35.538000, last 2026-12-21 20:37:50.733000, span 15195.0 ms
- timings.json total 18598 ms; steps: materialize=496, provenance=370, java=17682, stage=7; NON-OK: {'stage': 'failed'}
- timings_detail.jsonl: 126 events; top: java.steps x1 15234.3ms, file.diff x7 10407.0ms, stage.child x3 7917.6ms, difft.process x6 5078.5ms, jdt.serialize x2 2857.2ms, jdt.edges x14 2445.5ms, jdt.batch_parse x2 2391.4ms, json.parse x6 1913.8ms
- Main.java: processFiles 6 files 3214.0 ms, 6 files 1087.0 ms; assignDFSIds 12 calls 23.0 ms; Shell 5263.0 ms; Python 2587.0 ms; Python (precompute diffs) 68.0 ms
- novel_components.py: __main__ - ms; filter_novel_edges lhs 622.0, rhs 550.0; parse_diff_file_novels 141, 129, 129; unchangeds 76 ms; all_sinks 0 ms; unify_loop - ms; unmatched_sinks - ms; create_components - ms; create_nodes - ms

### 4. apache/hadoop baaeebe5e4 (167352ad9950) - done
- P-009 traces: 141 lines, first 2026-12-21 20:37:54.137000, last 2026-12-21 20:38:03.431000, span 9294.0 ms
- timings.json total 13582 ms; steps: materialize=474, provenance=304, java=11789, stage=275, package=699
- timings_detail.jsonl: 60 events; top: java.steps x1 9357.9ms, stage.child x3 3629.0ms, file.diff x3 2751.3ms, jdt.batch_parse x2 2065.1ms, jdt.serialize x2 1961.1ms, jdt.edges x6 1853.3ms, difft.process x2 1340.9ms, components.build x2 719.1ms
- Main.java: processFiles 2 files 2505.0 ms, 2 files 1070.0 ms; assignDFSIds 4 calls 20.0 ms; Shell 1428.0 ms; Python 2135.0 ms; Python (precompute diffs) 69.0 ms
- novel_components.py: __main__ 1342 ms; filter_novel_edges lhs 345.0, rhs 353.0; parse_diff_file_novels 97, 95, 89; unchangeds 51 ms; all_sinks 0 ms; unify_loop 52 ms; unmatched_sinks 0 ms; create_components 171 ms; create_nodes 3 ms

### 5. apache/hbase 83349f1193 (f7a2dc12fe26) - failed
- P-009 traces: 124 lines, first 2026-12-21 20:38:08.168000, last 2026-12-21 20:38:21.470000, span 13302.0 ms
- timings.json total 16960 ms; steps: materialize=604, provenance=333, java=15968, stage=8; NON-OK: {'stage': 'failed'}
- timings_detail.jsonl: 91 events; top: java.steps x1 13380.1ms, stage.child x3 5965.4ms, file.diff x5 5587.7ms, jdt.serialize x2 3159.0ms, difft.process x4 2714.8ms, jdt.batch_parse x2 2281.2ms, jdt.edges x10 2176.4ms, components.build x2 1164.0ms
- Main.java: processFiles 4 files 3106.0 ms, 4 files 931.0 ms; assignDFSIds 8 calls 38.0 ms; Shell 2860.0 ms; Python 3026.0 ms; Python (precompute diffs) 81.0 ms
- novel_components.py: __main__ - ms; filter_novel_edges lhs 536.0, rhs 576.0; parse_diff_file_novels 150, 154, 153; unchangeds 78 ms; all_sinks 1 ms; unify_loop 208 ms; unmatched_sinks 0 ms; create_components - ms; create_nodes - ms

### 6. apache/kafka 31636802a6 (9129015fdd31) - failed
- P-009 traces: 8 lines, first 2026-12-21 20:38:25.098000, last 2026-12-21 20:38:25.126000, span 28.0 ms
- timings.json total 3449 ms; steps: materialize=646, provenance=351, java=2405, stage=8; NON-OK: {'stage': 'failed'}
- timings_detail.jsonl: 1 events; top: java.steps x1 59.2ms
- Main.java: processFiles 0 files 4.0 ms; assignDFSIds 0 calls 0 ms; 
- novel_components.py: no traces (run failed in Main.java before the Python stage)

### 7. apache/kafka a1c6d68ef9 (61f24b887238) - done
- P-009 traces: 121 lines, first 2026-12-21 20:38:28.438000, last 2026-12-21 20:38:40.835000, span 12397.0 ms
- timings.json total 17504 ms; steps: materialize=414, provenance=323, java=14898, stage=589, package=1228
- timings_detail.jsonl: 59 events; top: java.steps x1 12457.0ms, stage.child x3 4262.8ms, jdt.serialize x2 4029.7ms, file.diff x3 2852.3ms, jdt.batch_parse x2 2247.6ms, jdt.edges x6 2201.3ms, difft.process x2 1388.0ms, components.build x2 1195.6ms
- Main.java: processFiles 2 files 2950.0 ms, 2 files 1011.0 ms; assignDFSIds 4 calls 49.0 ms; Shell 1479.0 ms; Python 2717.0 ms; Python (precompute diffs) 67.0 ms
- novel_components.py: __main__ 1911 ms; filter_novel_edges lhs 587.0, rhs 573.0; parse_diff_file_novels 151, 149, 148; unchangeds 87 ms; all_sinks 0 ms; unify_loop 10 ms; unmatched_sinks 0 ms; create_components 27 ms; create_nodes 1 ms

### 8. apache/maven 07a99131e3 (b1755451a35c) - failed
- P-009 traces: 116 lines, first 2026-12-21 20:38:46.203000, last 2026-12-21 20:38:50.835000, span 4632.0 ms
- timings.json total 7899 ms; steps: materialize=453, provenance=456, java=6932, stage=6; NON-OK: {'stage': 'failed'}
- timings_detail.jsonl: 57 events; top: java.steps x1 4658.1ms, stage.child x3 1534.8ms, jdt.batch_parse x2 1374.3ms, file.diff x3 830.9ms, jdt.edges x6 828.1ms, jdt.serialize x2 789.4ms, difft.process x2 395.3ms, components.build x2 226.9ms
- Main.java: processFiles 2 files 1777.0 ms, 2 files 425.0 ms; assignDFSIds 4 calls 11.0 ms; Shell 460.0 ms; Python 1003.0 ms; Python (precompute diffs) 70.0 ms
- novel_components.py: __main__ - ms; filter_novel_edges lhs 105.0, rhs 118.0; parse_diff_file_novels 34, 35, 33; unchangeds 18 ms; all_sinks 0 ms; unify_loop - ms; unmatched_sinks - ms; create_components - ms; create_nodes - ms

### 9. apache/ozone b389ef4869 (4929ee10b9b2) - done
- P-009 traces: 209 lines, first 2026-12-21 20:38:53.821000, last 2026-12-21 20:38:58.623000, span 4802.0 ms
- timings.json total 8032 ms; steps: materialize=441, provenance=298, java=6930, stage=177, package=144
- timings_detail.jsonl: 80 events; top: java.steps x1 4836.5ms, stage.child x3 2259.0ms, file.diff x4 1645.6ms, jdt.batch_parse x2 1103.5ms, difft.process x3 789.0ms, jdt.serialize x2 630.9ms, jdt.edges x9 534.6ms, match.dijkstra x3 512.9ms
- Main.java: processFiles 3 files 1480.0 ms, 4 files 336.0 ms; assignDFSIds 6 calls 11.0 ms; Shell 882.0 ms; Python 1322.0 ms; Python (precompute diffs) 56.0 ms
- novel_components.py: __main__ 312 ms; filter_novel_edges lhs 54.0, rhs 78.0; parse_diff_file_novels 18, 14, 31; unchangeds 16 ms; all_sinks 2 ms; unify_loop 13 ms; unmatched_sinks 0 ms; create_components 52 ms; create_nodes 8 ms

### 10. apache/pinot 5e05b9cf06 (d5a139d78930) - done
- P-009 traces: 321 lines, first 2026-12-21 20:39:03.980000, last 2026-12-21 20:39:50.863000, span 46883.0 ms
- timings.json total 59407 ms; steps: materialize=618, provenance=522, java=52420, stage=1202, package=4571
- timings_detail.jsonl: 178 events; top: file.diff x10 49613.5ms, java.steps x1 48462.1ms, stage.child x3 33775.9ms, difft.process x9 24326.8ms, json.parse x9 10265.5ms, json.rebuild x9 7851.1ms, jdt.serialize x2 6873.9ms, jdt.edges x20 3937.7ms
- Main.java: processFiles 9 files 4286.0 ms, 9 files 1703.0 ms; assignDFSIds 18 calls 52.0 ms; Shell 25021.0 ms; Python 8695.0 ms; Python (precompute diffs) 95.0 ms
- novel_components.py: __main__ 7676 ms; filter_novel_edges lhs 1869.0, rhs 1836.0; parse_diff_file_novels 329, 354, 322; unchangeds 173 ms; all_sinks 0 ms; unify_loop 368 ms; unmatched_sinks 0 ms; create_components 785 ms; create_nodes 3 ms

### 11. apache/pulsar d6210341fb (c40888c6c31c) - done
- P-009 traces: 137 lines, first 2026-12-21 20:40:03.504000, last 2026-12-21 20:40:23.081000, span 19577.0 ms
- timings.json total 24776 ms; steps: materialize=532, provenance=443, java=23308, stage=176, package=272
- timings_detail.jsonl: 73 events; top: file.diff x4 23697.8ms, java.steps x1 19616.1ms, stage.child x3 13031.9ms, difft.process x3 11804.3ms, match.dijkstra x3 11330.2ms, jdt.batch_parse x2 3294.2ms, jdt.edges x8 2002.2ms, jdt.serialize x2 1385.5ms
- Main.java: processFiles 3 files 3715.0 ms, 3 files 1265.0 ms; assignDFSIds 6 calls 13.0 ms; Shell 11898.0 ms; Python 1079.0 ms; Python (precompute diffs) 56.0 ms
- novel_components.py: __main__ 391 ms; filter_novel_edges lhs 96.0, rhs 116.0; parse_diff_file_novels 24, 22, 21; unchangeds 12 ms; all_sinks 1 ms; unify_loop 12 ms; unmatched_sinks 0 ms; create_components 35 ms; create_nodes 3 ms

### 12. apache/solr cc8b89afb7 (11f31b88f993) - done
- P-009 traces: 101 lines, first 2026-12-21 20:40:27.016000, last 2026-12-21 20:40:30.367000, span 3351.0 ms
- timings.json total 6942 ms; steps: materialize=611, provenance=341, java=5708, stage=138, package=104
- timings_detail.jsonl: 59 events; top: java.steps x1 3378.2ms, jdt.batch_parse x2 1214.5ms, stage.child x3 1062.2ms, file.diff x3 498.7ms, jdt.edges x6 486.4ms, jdt.serialize x2 367.5ms, difft.process x2 234.1ms, components.build x2 103.5ms
- Main.java: processFiles 2 files 1598.0 ms, 2 files 258.0 ms; assignDFSIds 4 calls 6.0 ms; Shell 291.0 ms; Python 719.0 ms; Python (precompute diffs) 52.0 ms
- novel_components.py: __main__ 172 ms; filter_novel_edges lhs 51.0, rhs 49.0; parse_diff_file_novels 16, 15, 15; unchangeds 8 ms; all_sinks 0 ms; unify_loop 2 ms; unmatched_sinks 1 ms; create_components 9 ms; create_nodes 1 ms

### 13. apache/tika 94578a2010 (bb8fc9758423) - failed
- P-009 traces: 124 lines, first 2026-12-21 20:40:36.035000, last 2026-12-21 20:40:45.203000, span 9168.0 ms
- timings.json total 12514 ms; steps: materialize=369, provenance=294, java=11809, stage=7; NON-OK: {'stage': 'failed'}
- timings_detail.jsonl: 92 events; top: java.steps x1 9206.3ms, stage.child x3 3753.2ms, file.diff x5 3752.5ms, jdt.batch_parse x2 1978.5ms, jdt.serialize x2 1960.0ms, difft.process x4 1833.7ms, jdt.edges x10 1567.0ms, json.parse x4 785.0ms
- Main.java: processFiles 4 files 2523.0 ms, 4 files 799.0 ms; assignDFSIds 8 calls 16.0 ms; Shell 1909.0 ms; Python 1777.0 ms; Python (precompute diffs) 68.0 ms
- novel_components.py: __main__ - ms; filter_novel_edges lhs 343.0, rhs 354.0; parse_diff_file_novels 95, 92, 89; unchangeds 51 ms; all_sinks 0 ms; unify_loop - ms; unmatched_sinks - ms; create_components - ms; create_nodes - ms

### 14. apache/tomcat 864e38e234 (1512b1470251) - done
- P-009 traces: 77 lines, first 2026-12-21 20:40:49.434000, last 2026-12-21 20:40:52.342000, span 2908.0 ms
- timings.json total 7248 ms; steps: materialize=1465, provenance=291, java=5201, stage=170, package=82
- timings_detail.jsonl: 46 events; top: java.steps x1 2937.1ms, jdt.batch_parse x2 1001.6ms, stage.child x3 912.1ms, jdt.edges x5 330.1ms, jdt.serialize x2 277.7ms, file.diff x2 204.3ms, difft.process x1 92.7ms, components.build x2 75.1ms
- Main.java: processFiles 1 files 1466.0 ms, 2 files 177.0 ms; assignDFSIds 2 calls 4.0 ms; Shell 142.0 ms; Python 719.0 ms; Python (precompute diffs) 52.0 ms
- novel_components.py: __main__ 120 ms; filter_novel_edges lhs 34.0, rhs 40.0; parse_diff_file_novels 10, 10, 11; unchangeds 6 ms; all_sinks 0 ms; unify_loop 0 ms; unmatched_sinks 0 ms; create_components 3 ms; create_nodes 0 ms

### 15. jenkinsci/jenkins 89bf2a1d7a (34d5c11caf81) - done
- P-009 traces: 105 lines, first 2026-12-21 20:40:57.970000, last 2026-12-21 20:41:03.542000, span 5572.0 ms
- timings.json total 9314 ms; steps: materialize=660, provenance=303, java=7838, stage=179, package=295
- timings_detail.jsonl: 59 events; top: java.steps x1 5608.2ms, stage.child x3 1699.6ms, jdt.batch_parse x2 1667.6ms, jdt.edges x6 1130.1ms, jdt.serialize x2 998.0ms, file.diff x3 879.8ms, difft.process x2 417.7ms, components.build x2 343.3ms
- Main.java: processFiles 2 files 2181.0 ms, 2 files 576.0 ms; assignDFSIds 4 calls 15.0 ms; Shell 471.0 ms; Python 1178.0 ms; Python (precompute diffs) 50.0 ms
- novel_components.py: __main__ 584 ms; filter_novel_edges lhs 167.0, rhs 166.0; parse_diff_file_novels 52, 45, 45; unchangeds 25 ms; all_sinks 0 ms; unify_loop 5 ms; unmatched_sinks 0 ms; create_components 10 ms; create_nodes 1 ms

### 16. jline/jline3 e06da6c398 (fd9a44efe56c) - done
- P-009 traces: 161 lines, first 2026-12-21 20:41:09.284000, last 2026-12-21 20:41:15.268000, span 5984.0 ms
- timings.json total 9701 ms; steps: materialize=441, provenance=307, java=8361, stage=195, package=354
- timings_detail.jsonl: 93 events; top: java.steps x1 6011.2ms, stage.child x3 2138.4ms, file.diff x5 1773.6ms, jdt.batch_parse x2 1459.9ms, jdt.serialize x2 1187.9ms, jdt.edges x10 1119.1ms, difft.process x4 853.7ms, json.parse x4 359.1ms
- Main.java: processFiles 4 files 2090.0 ms, 4 files 467.0 ms; assignDFSIds 8 calls 10.0 ms; Shell 925.0 ms; Python 1161.0 ms; Python (precompute diffs) 53.0 ms
- novel_components.py: __main__ 543 ms; filter_novel_edges lhs 147.0, rhs 147.0; parse_diff_file_novels 41, 41, 43; unchangeds 23 ms; all_sinks 1 ms; unify_loop 12 ms; unmatched_sinks 0 ms; create_components 58 ms; create_nodes 1 ms

### 17. langchain4j/langchain4j 9ec2a14a16 (9bb7a6e8e79b) - done
- P-009 traces: 153 lines, first 2026-12-21 20:41:21.212000, last 2026-12-21 20:41:29.154000, span 7942.0 ms
- timings.json total 11955 ms; steps: materialize=483, provenance=338, java=10337, stage=247, package=503
- timings_detail.jsonl: 110 events; top: java.steps x1 7972.6ms, file.diff x6 3815.8ms, stage.child x3 3457.1ms, difft.process x5 1850.6ms, jdt.batch_parse x2 1771.9ms, jdt.serialize x2 1335.9ms, jdt.edges x12 1215.9ms, json.parse x5 641.7ms
- Main.java: processFiles 5 files 2566.0 ms, 5 files 441.0 ms; assignDFSIds 10 calls 13.0 ms; Shell 1947.0 ms; Python 1447.0 ms; Python (precompute diffs) 63.0 ms
- novel_components.py: __main__ 852 ms; filter_novel_edges lhs 196.0, rhs 217.0; parse_diff_file_novels 52, 52, 50; unchangeds 26 ms; all_sinks 1 ms; unify_loop 30 ms; unmatched_sinks 0 ms; create_components 136 ms; create_nodes 3 ms

### 18. netty/netty bccc62a8c3 (a91bcdfc2686) - done
- P-009 traces: 129 lines, first 2026-12-21 20:41:35.004000, last 2026-12-21 20:41:41.173000, span 6169.0 ms
- timings.json total 9732 ms; steps: materialize=529, provenance=288, java=8322, stage=194, package=357
- timings_detail.jsonl: 127 events; top: java.steps x1 6197.1ms, file.diff x7 2742.8ms, stage.child x3 2741.1ms, jdt.batch_parse x2 1385.6ms, difft.process x6 1315.9ms, jdt.serialize x2 1102.6ms, jdt.edges x14 808.5ms, json.parse x6 495.8ms
- Main.java: processFiles 6 files 1775.0 ms, 6 files 466.0 ms; assignDFSIds 12 calls 7.0 ms; Shell 1417.0 ms; Python 1266.0 ms; Python (precompute diffs) 59.0 ms
- novel_components.py: __main__ 663 ms; filter_novel_edges lhs 132.0, rhs 163.0; parse_diff_file_novels 37, 36, 37; unchangeds 34 ms; all_sinks 0 ms; unify_loop 38 ms; unmatched_sinks 0 ms; create_components 106 ms; create_nodes 4 ms

### 19. netty/netty 0c931944de (93c22bc188b9) - done
- P-009 traces: 105 lines, first 2026-12-21 20:41:46.749000, last 2026-12-21 20:41:49.628000, span 2879.0 ms
- timings.json total 5921 ms; steps: materialize=346, provenance=334, java=5048, stage=117, package=34
- timings_detail.jsonl: 59 events; top: java.steps x1 2892.4ms, jdt.batch_parse x2 1159.1ms, stage.child x3 851.3ms, file.diff x3 317.2ms, jdt.serialize x2 272.5ms, jdt.edges x6 259.8ms, difft.process x2 141.9ms, match.dijkstra x2 85.0ms
- Main.java: processFiles 2 files 1536.0 ms, 2 files 160.0 ms; assignDFSIds 4 calls 4.0 ms; Shell 196.0 ms; Python 604.0 ms; Python (precompute diffs) 53.0 ms
- novel_components.py: __main__ 49 ms; filter_novel_edges lhs 11.0, rhs 16.0; parse_diff_file_novels 3, 3, 3; unchangeds 2 ms; all_sinks 1 ms; unify_loop 1 ms; unmatched_sinks 0 ms; create_components 6 ms; create_nodes 1 ms

### 20. quarkusio/quarkus 9188b9cddc (289f8eec1425) - done
- P-009 traces: 153 lines, first 2026-12-21 20:41:55.070000, last 2026-12-21 20:42:07.480000, span 12410.0 ms
- timings.json total 16941 ms; steps: materialize=553, provenance=318, java=14748, stage=340, package=943
- timings_detail.jsonl: 76 events; top: java.steps x1 12440.5ms, stage.child x3 4962.2ms, file.diff x4 4711.7ms, jdt.serialize x2 3250.0ms, jdt.edges x8 2371.6ms, difft.process x3 2298.2ms, jdt.batch_parse x2 2272.1ms, components.build x2 908.0ms
- Main.java: processFiles 3 files 3054.0 ms, 3 files 1046.0 ms; assignDFSIds 6 calls 25.0 ms; Shell 2391.0 ms; Python 2512.0 ms; Python (precompute diffs) 60.0 ms
- novel_components.py: __main__ 1833 ms; filter_novel_edges lhs 427.0, rhs 455.0; parse_diff_file_novels 124, 119, 120; unchangeds 68 ms; all_sinks 1 ms; unify_loop 84 ms; unmatched_sinks 0 ms; create_components 333 ms; create_nodes 2 ms

