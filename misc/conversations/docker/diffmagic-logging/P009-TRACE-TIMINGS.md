# P-009 trace timings - pristine logging image, original pipeline

20 commits from `bench-csv/commits.csv`, run one by one in image `fbdee5b55f65`
(Bitroix1/diffmagic `221888f3`, unmodified logging source, no instrumentation patches).
Each run materializes the changed files into the original hardcoded
`Diffmagic/difftastic_for_diffmagic/Files/{lhs,rhs}` and executes the original
`mvn -B -q exec:java` Main. `mat_ms` / `mvn_ms` are wall-clock (date +%s%3N) around
materialize and Maven; the other columns are spans between P-009 trace timestamps.

| # | repository | after | status | mat_ms | mvn_ms | trace span | processFiles | assignDFSIds | exec Shell | exec Python | exec precompute | novel __main__ | filter_novel lhs/rhs | parse_novels | create_components | create_nodes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | apache/activemq-artemis | 18a9d8716b21 | done | 437 | 27667 | 20595 | 4449 | 73 | 4267 | 3744 | 66 | 2938 | 703/741 | 580 | 311 | 2 |
| 2 | apache/camel | efd80d5ee2c7 | done | 886 | 15425 | 6236 | 2749 | 7 | 792 | 1244 | 59 | 586 | 168/174 | 94 | 17 | 1 |
| 3 | apache/camel | d2d55e2ad750 | partial (no diff_components) | 491 | 23906 | 17212 | 5808 | 56 | 5511 | 2658 | 66 | - | 565/542 | 419 | 0 | 0 |
| 4 | apache/hadoop | baaeebe5e416 | done | 545 | 16425 | 8295 | 3315 | 16 | 1142 | 1943 | 60 | 1212 | 308/304 | 269 | 169 | 4 |
| 5 | apache/hbase | 83349f11935b | partial (no diff_components) | 471 | 25647 | 17803 | 7513 | 26 | 3020 | 3301 | 64 | - | 626/623 | 462 | 0 | 0 |
| 6 | apache/kafka | 31636802a6c3 | no output | 546 | 6801 | 18 | 1 | 0 | 0 | 0 | 0 | - | 0/0 | 0 | 0 | 0 |
| 7 | apache/kafka | a1c6d68ef9fc | done | 367 | 17383 | 10466 | 3766 | 22 | 1526 | 2496 | 55 | 1710 | 549/497 | 466 | 20 | 1 |
| 8 | apache/maven | 07a99131e33d | partial (no diff_components) | 342 | 11370 | 4635 | 2154 | 10 | 435 | 1019 | 52 | - | 112/135 | 110 | 0 | 0 |
| 9 | apache/ozone | b389ef486961 | done | 368 | 10589 | 4004 | 1831 | 4 | 668 | 864 | 53 | 262 | 45/67 | 42 | 62 | 3 |
| 10 | apache/pinot | 5e05b9cf062e | done | 454 | 55488 | 48592 | 6487 | 55 | 25520 | 9403 | 120 | 8275 | 2084/1926 | 1003 | 862 | 3 |
| 11 | apache/pulsar | d6210341fba5 | done | 521 | 29921 | 22150 | 3057 | 9 | 16587 | 1162 | 58 | 427 | 101/128 | 69 | 39 | 3 |
| 12 | apache/solr | cc8b89afb724 | done | 547 | 10676 | 3788 | 1871 | 8 | 449 | 871 | 50 | 200 | 56/61 | 47 | 10 | 1 |
| 13 | apache/tika | 94578a2010df | partial (no diff_components) | 522 | 18208 | 11131 | 3808 | 23 | 2234 | 2399 | 73 | - | 448/453 | 360 | 0 | 0 |
| 14 | apache/tomcat | 864e38e234e7 | done | 564 | 10744 | 2979 | 1529 | 4 | 143 | 762 | 50 | 113 | 34/35 | 29 | 1 | 1 |
| 15 | jenkinsci/jenkins | 89bf2a1d7a5a | done | 488 | 12722 | 5624 | 2588 | 10 | 475 | 1298 | 54 | 572 | 154/176 | 155 | 10 | 1 |
| 16 | jline/jline3 | e06da6c3980b | done | 389 | 14985 | 7863 | 4324 | 7 | 953 | 1390 | 66 | 691 | 176/223 | 163 | 59 | 1 |
| 17 | langchain4j/langchain4j | 9ec2a14a1687 | done | 408 | 17418 | 10137 | 3734 | 26 | 2223 | 1700 | 61 | 978 | 214/231 | 166 | 191 | 3 |
| 18 | netty/netty | bccc62a8c349 | done | 506 | 12876 | 5926 | 2017 | 11 | 1387 | 1247 | 57 | 615 | 134/165 | 113 | 92 | 4 |
| 19 | netty/netty | 0c931944ded0 | done | 352 | 10699 | 2456 | 1242 | 4 | 183 | 683 | 63 | 53 | 12/16 | 9 | 6 | 1 |
| 20 | quarkusio/quarkus | 9188b9cddc32 | done | 559 | 21665 | 14963 | 5899 | 16 | 2629 | 2693 | 56 | 1932 | 477/437 | 390 | 337 | 1 |

## Per-run detail

### 1. apache/activemq-artemis 18a9d8716b21 - done
- P-009 traces: 209 lines, first 2026-12-21 22:34:02.444, last 2026-12-21 22:34:23.039, span 20595 ms
- materialize 437 ms (rc 0); maven 27667 ms (rc 0)
- lhs java files 5, rhs java files 5; result.txt 2091652 sha256=9a9edd7fa93043189b3b6396cb9c68bc94e4ba21656834a87dba8afa679ea6ae; log.txt 4729255 sha256=c05e4dca8427db8de872681ccddd06c0008b45a7c337eeb1ca2023de7e672626
- spans (ms): processFiles=4449, exec Shell=4267, exec Python=3744, __main__ block=2938, filter_novel_edges rhs=741, filter_novel_edges lhs=703, parse_diff_file_novels=580, create_diff_components=311, parse_diff_file_unchangeds=113, unify_comps loop=84, assignDFSIds=73, exec Python (precompute diffs)=66, create_diff_nodes=2

### 2. apache/camel efd80d5ee2c7 - done
- P-009 traces: 187 lines, first 2026-12-21 22:34:34.096, last 2026-12-21 22:34:40.332, span 6236 ms
- materialize 886 ms (rc 0); maven 15425 ms (rc 0)
- lhs java files 3, rhs java files 4; result.txt 373284 sha256=2d5e55c2b73a17a049a1f217c1183a489874ccb2d04d2271f5773c51d55bafcc; log.txt 1707817 sha256=821d95773d572550fbd5f5d4ad47ffb11b7cfe3963970ea0c001ff558f732d69
- spans (ms): processFiles=2749, exec Python=1244, exec Shell=792, __main__ block=586, filter_novel_edges rhs=174, filter_novel_edges lhs=168, parse_diff_file_novels=94, exec Python (precompute diffs)=59, parse_diff_file_unchangeds=18, create_diff_components=17, assignDFSIds=7, rhs_all_sinks / lhs_all_sinks=1, create_diff_nodes=1

### 3. apache/camel d2d55e2ad750 - partial (no diff_components)
- P-009 traces: 224 lines, first 2026-12-21 22:34:48.019, last 2026-12-21 22:35:05.231, span 17212 ms
- materialize 491 ms (rc 0); maven 23906 ms (rc 0)
- lhs java files 6, rhs java files 6; result.txt 1509722 sha256=55e17399e4a9194255e963c0bd22a2ecfa76b0faf3a0c3052bc78fab22025d2e; log.txt 4472826 sha256=5950890e0c1b00a78525dda9105ae165e99841d2a515892357bd87a08295bdf7
- spans (ms): processFiles=5808, exec Shell=5511, exec Python=2658, filter_novel_edges lhs=565, filter_novel_edges rhs=542, parse_diff_file_novels=419, parse_diff_file_unchangeds=80, exec Python (precompute diffs)=66, assignDFSIds=56
  - `Found IOException in a local import`
  - `Processing SimpleName: 'formatSchemaErrors' at position 18795`
  - `Found Error in a local import`
  - `Found Error in a local import`
  - `[Python] TypeError: string indices must be integers`

### 4. apache/hadoop baaeebe5e416 - done
- P-009 traces: 141 lines, first 2026-12-21 22:35:14.830, last 2026-12-21 22:35:23.125, span 8295 ms
- materialize 545 ms (rc 0); maven 16425 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 1006537 sha256=75610d0ffe793a0d031eb8b5b3e1b555953cfdda73ecf35f290b2627f1266e4e; log.txt 2783524 sha256=4eccdd19b90e459bfe40911792b7c035521f2bbc0d04eee8fb158486f6f7005d
- spans (ms): processFiles=3315, exec Python=1943, __main__ block=1212, exec Shell=1142, filter_novel_edges lhs=308, filter_novel_edges rhs=304, parse_diff_file_novels=269, create_diff_components=169, exec Python (precompute diffs)=60, unify_comps loop=59, parse_diff_file_unchangeds=48, assignDFSIds=16, create_diff_nodes=4

### 5. apache/hbase 83349f11935b - partial (no diff_components)
- P-009 traces: 124 lines, first 2026-12-21 22:35:31.998, last 2026-12-21 22:35:49.801, span 17803 ms
- materialize 471 ms (rc 0); maven 25647 ms (rc 0)
- lhs java files 4, rhs java files 4; result.txt 1670241 sha256=1d3e823b4d056d55e1bcde789792142166a7e6f387df9e26c0a8fed1491d32cb; log.txt 4405820 sha256=dbf467220bc0850d3fbc94d208a49d44ba6741aaffbc1f1233f790c1a3b400bc
- spans (ms): processFiles=7513, exec Python=3301, exec Shell=3020, filter_novel_edges lhs=626, filter_novel_edges rhs=623, parse_diff_file_novels=462, unify_comps loop=221, parse_diff_file_unchangeds=87, exec Python (precompute diffs)=64, assignDFSIds=26
  - `[Python] AssertionError: QualifiedName`

### 6. apache/kafka 31636802a6c3 - no output
- P-009 traces: 8 lines, first 2026-12-21 22:35:58.037, last 2026-12-21 22:35:58.055, span 18 ms
- materialize 546 ms (rc 0); maven 6801 ms (rc 0)
- lhs java files 0, rhs java files 3; result.txt missing; log.txt 1769 sha256=91419abfe55a6608ba5cc07737daa9dc2cf5ca4636ba4d9a7b503000cc6bb43a
- spans (ms): processFiles=1
  - `java.lang.IndexOutOfBoundsException: Index 0 out of bounds for length 0`

### 7. apache/kafka a1c6d68ef9fc - done
- P-009 traces: 121 lines, first 2026-12-21 22:36:05.606, last 2026-12-21 22:36:16.072, span 10466 ms
- materialize 367 ms (rc 0); maven 17383 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 1632261 sha256=9470f57b611d75f753903e6adf0f5e4621b38f7e8ec4f9a899c381a9ebf0f97c; log.txt 5606774 sha256=cf8186542dbda6b0af31526b95af9a6e45107ae4d123dc0e618b9f1749c45d4d
- spans (ms): processFiles=3766, exec Python=2496, __main__ block=1710, exec Shell=1526, filter_novel_edges lhs=549, filter_novel_edges rhs=497, parse_diff_file_novels=466, parse_diff_file_unchangeds=81, exec Python (precompute diffs)=55, assignDFSIds=22, create_diff_components=20, unify_comps loop=7, create_diff_nodes=1

### 8. apache/maven 07a99131e33d - partial (no diff_components)
- P-009 traces: 116 lines, first 2026-12-21 22:36:23.938, last 2026-12-21 22:36:28.573, span 4635 ms
- materialize 342 ms (rc 0); maven 11370 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 419706 sha256=1e108dc12badbd4ae8b4f457f148bf81647336b414e72ded58590b27db19b6b8; log.txt 1130137 sha256=e2ce8dec1c979a6d150215734f213d8fdf77b996ca78f150a12ea46174968701
- spans (ms): processFiles=2154, exec Python=1019, exec Shell=435, filter_novel_edges rhs=135, filter_novel_edges lhs=112, parse_diff_file_novels=110, exec Python (precompute diffs)=52, parse_diff_file_unchangeds=20, assignDFSIds=10
  - `Found ModelBuilderException in a local import`
  - `Found MavenException in an error binding Recovered#typeBindingLorg/apache/maven/api;0`
  - `Found MavenException in an error binding Recovered#typeBindingLMavenException;0`
  - `Found MavenException in an error binding Recovered#typeBindingLMavenException;0`
  - `[Python] TypeError: string indices must be integers`

### 9. apache/ozone b389ef486961 - done
- P-009 traces: 209 lines, first 2026-12-21 22:36:35.910, last 2026-12-21 22:36:39.914, span 4004 ms
- materialize 368 ms (rc 0); maven 10589 ms (rc 0)
- lhs java files 3, rhs java files 4; result.txt 158407 sha256=3b3e205d37989892e40f19e6613031a006cfc16d053dbc10160bdb155ee06c34; log.txt 456431 sha256=5fbd55549873c3e812f56e2eb467fb99de154c315e40599d42a49a7fcafec5b3
- spans (ms): processFiles=1831, exec Python=864, exec Shell=668, __main__ block=262, filter_novel_edges rhs=67, create_diff_components=62, exec Python (precompute diffs)=53, filter_novel_edges lhs=45, parse_diff_file_novels=42, unify_comps loop=13, parse_diff_file_unchangeds=8, assignDFSIds=4, create_diff_nodes=3, rhs_all_sinks / lhs_all_sinks=1

### 10. apache/pinot 5e05b9cf062e - done
- P-009 traces: 321 lines, first 2026-12-21 22:36:47.552, last 2026-12-21 22:37:36.144, span 48592 ms
- materialize 454 ms (rc 0); maven 55488 ms (rc 0)
- lhs java files 9, rhs java files 9; result.txt 3675244 sha256=91b3bb1364202e7bc690c5681a565e00044c24e32c5672521419da711bb22ef5; log.txt 10630982 sha256=859caabdd227c91e951353b2ef92f677c72f193b7e36028e7cd76bdaff05dae5
- spans (ms): exec Shell=25520, exec Python=9403, __main__ block=8275, processFiles=6487, filter_novel_edges lhs=2084, filter_novel_edges rhs=1926, parse_diff_file_novels=1003, create_diff_components=862, unify_comps loop=455, parse_diff_file_unchangeds=171, exec Python (precompute diffs)=120, assignDFSIds=55, create_diff_nodes=3

### 11. apache/pulsar d6210341fba5 - done
- P-009 traces: 137 lines, first 2026-12-21 22:37:46.336, last 2026-12-21 22:38:08.486, span 22150 ms
- materialize 521 ms (rc 0); maven 29921 ms (rc 0)
- lhs java files 3, rhs java files 3; result.txt 261709 sha256=05120d752e2828bf3c3b67d0f301b8e3de8e0e2b3f96651960b63d5fbcbf8147; log.txt 1123328 sha256=c648724756b9313e4ba1e375c3d31546e1e9206d2bda2afbaf9618137fa9c7f0
- spans (ms): exec Shell=16587, processFiles=3057, exec Python=1162, __main__ block=427, filter_novel_edges rhs=128, filter_novel_edges lhs=101, parse_diff_file_novels=69, exec Python (precompute diffs)=58, create_diff_components=39, unify_comps loop=14, parse_diff_file_unchangeds=13, assignDFSIds=9, create_diff_nodes=3

### 12. apache/solr cc8b89afb724 - done
- P-009 traces: 101 lines, first 2026-12-21 22:38:16.425, last 2026-12-21 22:38:20.213, span 3788 ms
- materialize 547 ms (rc 0); maven 10676 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 177942 sha256=4c5a820c04ea35bc4222a4b059dd8007fff2812ee7103b0871d0eb299d5de51c; log.txt 410812 sha256=dc5a51b98cdf01702264461a7598059a6ab465cac41d14886aa817d2b738a8d2
- spans (ms): processFiles=1871, exec Python=871, exec Shell=449, __main__ block=200, filter_novel_edges rhs=61, filter_novel_edges lhs=56, exec Python (precompute diffs)=50, parse_diff_file_novels=47, create_diff_components=10, assignDFSIds=8, parse_diff_file_unchangeds=8, unify_comps loop=2, rhs_all_sinks / lhs_all_sinks=1, create_diff_nodes=1

### 13. apache/tika 94578a2010df - partial (no diff_components)
- P-009 traces: 124 lines, first 2026-12-21 22:38:28.212, last 2026-12-21 22:38:39.343, span 11131 ms
- materialize 522 ms (rc 0); maven 18208 ms (rc 0)
- lhs java files 4, rhs java files 4; result.txt 1091410 sha256=343fa66534c6283928968c1a6ac82c424170a1c6b21dd0f30619aa2865caa409; log.txt 2789269 sha256=9e74799881f004b08a0adb165faa095b7f51587805b298cca20f416498f7318a
- spans (ms): processFiles=3808, exec Python=2399, exec Shell=2234, filter_novel_edges rhs=453, filter_novel_edges lhs=448, parse_diff_file_novels=360, exec Python (precompute diffs)=73, parse_diff_file_unchangeds=66, assignDFSIds=23, rhs_all_sinks / lhs_all_sinks=1
  - `Found IOException in a local import`
  - `Found IOException in a local import`
  - `Found IOException in a local import`
  - `Found IOException in a local import`
  - `[Python] TypeError: string indices must be integers`

### 14. apache/tomcat 864e38e234e7 - done
- P-009 traces: 77 lines, first 2026-12-21 22:38:48.534, last 2026-12-21 22:38:51.513, span 2979 ms
- materialize 564 ms (rc 0); maven 10744 ms (rc 0)
- lhs java files 1, rhs java files 2; result.txt 107671 sha256=b11fd793afeddbd6b09b503f78df6d8a61ddcd35c8a366e828ac4b3de0cfc752; log.txt 327040 sha256=66cb7c6b407ebc5efcd55677aff36dd52a41cb6ac43089ebe38c4fedf2b670b9
- spans (ms): processFiles=1529, exec Python=762, exec Shell=143, __main__ block=113, exec Python (precompute diffs)=50, filter_novel_edges rhs=35, filter_novel_edges lhs=34, parse_diff_file_novels=29, parse_diff_file_unchangeds=6, assignDFSIds=4, unify_comps loop=1, create_diff_components=1, create_diff_nodes=1

### 15. jenkinsci/jenkins 89bf2a1d7a5a - done
- P-009 traces: 105 lines, first 2026-12-21 22:38:59.456, last 2026-12-21 22:39:05.080, span 5624 ms
- materialize 488 ms (rc 0); maven 12722 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 502848 sha256=d8b1e598f861775fa21080d6aabaf061a686dd2806578861c4d06f147718bcd5; log.txt 1200791 sha256=45fc24f8de5b664fcea95a0b910711499b4fe230795bd76cd9fdef9ac3e06d97
- spans (ms): processFiles=2588, exec Python=1298, __main__ block=572, exec Shell=475, filter_novel_edges rhs=176, parse_diff_file_novels=155, filter_novel_edges lhs=154, exec Python (precompute diffs)=54, parse_diff_file_unchangeds=27, assignDFSIds=10, create_diff_components=10, unify_comps loop=4, rhs_all_sinks / lhs_all_sinks=1, unmatched_sinks=1, create_diff_nodes=1

### 16. jline/jline3 e06da6c3980b - done
- P-009 traces: 161 lines, first 2026-12-21 22:39:13.112, last 2026-12-21 22:39:20.975, span 7863 ms
- materialize 389 ms (rc 0); maven 14985 ms (rc 0)
- lhs java files 4, rhs java files 4; result.txt 487907 sha256=85aebc83adcf529c7649c38672fbf13cb1d3e809234839d009d33bca55d55130; log.txt 1377653 sha256=8c2007845165aea95a762a7c10cd99d63de9d08110afcf04f5a287f218dc9aa7
- spans (ms): processFiles=4324, exec Python=1390, exec Shell=953, __main__ block=691, filter_novel_edges rhs=223, filter_novel_edges lhs=176, parse_diff_file_novels=163, exec Python (precompute diffs)=66, create_diff_components=59, parse_diff_file_unchangeds=24, unify_comps loop=13, assignDFSIds=7, rhs_all_sinks / lhs_all_sinks=1, create_diff_nodes=1

### 17. langchain4j/langchain4j 9ec2a14a1687 - done
- P-009 traces: 153 lines, first 2026-12-21 22:39:29.182, last 2026-12-21 22:39:39.319, span 10137 ms
- materialize 408 ms (rc 0); maven 17418 ms (rc 0)
- lhs java files 5, rhs java files 5; result.txt 603977 sha256=9841d18ed98d1d3ff0433eac7f85c6ee75f78443980c643d2edf1ad9bcbb1bb5; log.txt 1698331 sha256=2c6293e57f7eac0d2473335afe73810c916d0d12eafb1ebd5538b7322faadb50
- spans (ms): processFiles=3734, exec Shell=2223, exec Python=1700, __main__ block=978, filter_novel_edges rhs=231, filter_novel_edges lhs=214, create_diff_components=191, parse_diff_file_novels=166, exec Python (precompute diffs)=61, unify_comps loop=40, parse_diff_file_unchangeds=29, assignDFSIds=26, create_diff_nodes=3

### 18. netty/netty bccc62a8c349 - done
- P-009 traces: 129 lines, first 2026-12-21 22:39:47.369, last 2026-12-21 22:39:53.295, span 5926 ms
- materialize 506 ms (rc 0); maven 12876 ms (rc 0)
- lhs java files 6, rhs java files 6; result.txt 417421 sha256=c9eabbd5f5d190401de8e9e0e698bd6e51366ebe8302f9792b140917ab3656e5; log.txt 942803 sha256=891a7558cae02a3e93f27ecc178395b9c18e36e5d214635b5617c44f59c5eb06
- spans (ms): processFiles=2017, exec Shell=1387, exec Python=1247, __main__ block=615, filter_novel_edges rhs=165, filter_novel_edges lhs=134, parse_diff_file_novels=113, create_diff_components=92, exec Python (precompute diffs)=57, unify_comps loop=32, parse_diff_file_unchangeds=20, assignDFSIds=11, create_diff_nodes=4, rhs_all_sinks / lhs_all_sinks=1

### 19. netty/netty 0c931944ded0 - done
- P-009 traces: 105 lines, first 2026-12-21 22:40:02.353, last 2026-12-21 22:40:04.809, span 2456 ms
- materialize 352 ms (rc 0); maven 10699 ms (rc 0)
- lhs java files 2, rhs java files 2; result.txt 38389 sha256=1eb6a9e5e6fecc6196795dc154e5b2dc01bb72d3718756d0c3e25edec0175ebf; log.txt 99824 sha256=0dde03bf3c033dd24a781bd1cda66147143b607279734563f97ff104259711f2
- spans (ms): processFiles=1242, exec Python=683, exec Shell=183, exec Python (precompute diffs)=63, __main__ block=53, filter_novel_edges rhs=16, filter_novel_edges lhs=12, parse_diff_file_novels=9, create_diff_components=6, assignDFSIds=4, parse_diff_file_unchangeds=2, unify_comps loop=2, create_diff_nodes=1

### 20. quarkusio/quarkus 9188b9cddc32 - done
- P-009 traces: 153 lines, first 2026-12-21 22:40:12.415, last 2026-12-21 22:40:27.378, span 14963 ms
- materialize 559 ms (rc 0); maven 21665 ms (rc 0)
- lhs java files 3, rhs java files 3; result.txt 1456703 sha256=236ccd0223d22761940df48707c9fefbd377be1b2f1ed1d40e9dbfd5167856b0; log.txt 4625905 sha256=18f63560c00836d0822260cad5697e3d80f43275e1c45380ccf6b8a18b0d5345
- spans (ms): processFiles=5899, exec Python=2693, exec Shell=2629, __main__ block=1932, filter_novel_edges lhs=477, filter_novel_edges rhs=437, parse_diff_file_novels=390, create_diff_components=337, unify_comps loop=101, parse_diff_file_unchangeds=68, exec Python (precompute diffs)=56, assignDFSIds=16, create_diff_nodes=1

