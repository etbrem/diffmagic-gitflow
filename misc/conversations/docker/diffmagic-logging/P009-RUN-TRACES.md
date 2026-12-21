# P-009 run traces: pristine logging image

Verbatim `Main.java` / `novel_components.py` trace lines for the 20 benchmark commits, run on the unmodified logging image with the original pipeline.

## Setup

| | |
|---|---|
| **Source** | mvn.log of each run (Main.java logWithTimestamp + novel_components.py _trace) |
| **Image** | `localhost/factory/diffmagic:local = fbdee5b55f65 (built from Bitroix1/diffmagic 221888f3, unmodified logging source, no P-00x patches, DIFFMAGIC_INSTRUMENTATION not involved)` |
| **Pipeline** | original hardcoded layout - materialize into /opt/diffmagic/Diffmagic/difftastic_for_diffmagic/Files/{lhs,rhs}, then `mvn -B -q exec:java` in Diffmagic/diffmagic/diffmagicmaven (no serve, no queue). |
| **Run order** | run-scripts/pairs.txt (commits.csv order, repo after before). |
| **Logging tip** | [`221888f3ce01a2cd11d11d8125981285007735d3`](https://github.com/Bitroix1/diffmagic/commit/221888f3ce01a2cd11d11d8125981285007735d3) *(Add timestamped trace logging to Main and novel_components.)* |

### P-009 base versions

Repo `Bitroix1/diffmagic`, branch `logging`.

| File | Blob | Lines | Link |
|---|---|---|---|
| `Main.java` | `2c42643303fc69a4f8b45f02187a221a371b227a` | 479 | [view](https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/diffmagicmaven/src/main/java/Main.java) |
| `novel_components.py` | `aba9e584c2b8723a10be67dcf8fca0b326454b8b` | 1102 | [view](https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/novel_components.py) |

## Summary

20 runs, 15 with `status=done`. All runs finished with `mat_rc=0` and `mvn_rc=0`; a non-`done` status means the pipeline produced no usable diff output anyway.

| # | Repo | After | Status | mat (ms) | mvn (ms) | Traces |
|---:|---|---|---|---:|---:|---:|
| [1](#run-1) | `apache/activemq-artemis` | [`18a9d8716b21`](https://github.com/apache/activemq-artemis/commit/18a9d8716b212aaec4707e86d3833bbdfbec14cb) | done | 437 | 27667 | 209 |
| [2](#run-2) | `apache/camel` | [`efd80d5ee2c7`](https://github.com/apache/camel/commit/efd80d5ee2c7461942b71c318a01cf798916a625) | done | 886 | 15425 | 187 |
| [3](#run-3) | `apache/camel` | [`d2d55e2ad750`](https://github.com/apache/camel/commit/d2d55e2ad7502f497f8d4a19968fac957e3e3478) | partial (no diff_components) | 491 | 23906 | 224 |
| [4](#run-4) | `apache/hadoop` | [`baaeebe5e416`](https://github.com/apache/hadoop/commit/baaeebe5e41648fb17792775afee1897b6788a66) | done | 545 | 16425 | 141 |
| [5](#run-5) | `apache/hbase` | [`83349f11935b`](https://github.com/apache/hbase/commit/83349f11935b2f177ec2a84a934a7f6d55e8a340) | partial (no diff_components) | 471 | 25647 | 124 |
| [6](#run-6) | `apache/kafka` | [`31636802a6c3`](https://github.com/apache/kafka/commit/31636802a6c38b6ddfda6edc8252363ba49c3da6) | no output | 546 | 6801 | 8 |
| [7](#run-7) | `apache/kafka` | [`a1c6d68ef9fc`](https://github.com/apache/kafka/commit/a1c6d68ef9fc89df8dc8943afc8ecb4da7959e7e) | done | 367 | 17383 | 121 |
| [8](#run-8) | `apache/maven` | [`07a99131e33d`](https://github.com/apache/maven/commit/07a99131e33d3d377eb3557d5bc7ee9f2855a952) | partial (no diff_components) | 342 | 11370 | 116 |
| [9](#run-9) | `apache/ozone` | [`b389ef486961`](https://github.com/apache/ozone/commit/b389ef486961d08c51ff080e45addad6157596be) | done | 368 | 10589 | 209 |
| [10](#run-10) | `apache/pinot` | [`5e05b9cf062e`](https://github.com/apache/pinot/commit/5e05b9cf062e1ae04aac65bc8f7a594f37709810) | done | 454 | 55488 | 321 |
| [11](#run-11) | `apache/pulsar` | [`d6210341fba5`](https://github.com/apache/pulsar/commit/d6210341fba51b347d0fc2b727092b3597db10ac) | done | 521 | 29921 | 137 |
| [12](#run-12) | `apache/solr` | [`cc8b89afb724`](https://github.com/apache/solr/commit/cc8b89afb72417db4134bbdb3e92a9f523d58af3) | done | 547 | 10676 | 101 |
| [13](#run-13) | `apache/tika` | [`94578a2010df`](https://github.com/apache/tika/commit/94578a2010df0d1be6bf9695c6171ac06aa1e941) | partial (no diff_components) | 522 | 18208 | 124 |
| [14](#run-14) | `apache/tomcat` | [`864e38e234e7`](https://github.com/apache/tomcat/commit/864e38e234e7fa634c4b606ef163504d0a87b47a) | done | 564 | 10744 | 77 |
| [15](#run-15) | `jenkinsci/jenkins` | [`89bf2a1d7a5a`](https://github.com/jenkinsci/jenkins/commit/89bf2a1d7a5a530e9d13804eb314d1cf5b093875) | done | 488 | 12722 | 105 |
| [16](#run-16) | `jline/jline3` | [`e06da6c3980b`](https://github.com/jline/jline3/commit/e06da6c3980b0de70ff864bbc06e6af1ba147497) | done | 389 | 14985 | 161 |
| [17](#run-17) | `langchain4j/langchain4j` | [`9ec2a14a1687`](https://github.com/langchain4j/langchain4j/commit/9ec2a14a1687ffec219661b13970082c7b877771) | done | 408 | 17418 | 153 |
| [18](#run-18) | `netty/netty` | [`bccc62a8c349`](https://github.com/netty/netty/commit/bccc62a8c349119dded45df67f6688c3ae5d33b0) | done | 506 | 12876 | 129 |
| [19](#run-19) | `netty/netty` | [`0c931944ded0`](https://github.com/netty/netty/commit/0c931944ded03e0040d31b01887c84344a1f48fd) | done | 352 | 10699 | 105 |
| [20](#run-20) | `quarkusio/quarkus` | [`9188b9cddc32`](https://github.com/quarkusio/quarkus/commit/9188b9cddc321becee52f93cf20abb32a92a0c94) | done | 559 | 21665 | 153 |

## Runs

<a id="run-1"></a>

### 1/20 · apache/activemq-artemis

**Status: done**

| | |
|---|---|
| before | `434da6819f5a27f984f78b37c5bb37029fe563e1` |
| after | [`18a9d8716b212aaec4707e86d3833bbdfbec14cb`](https://github.com/apache/activemq-artemis/commit/18a9d8716b212aaec4707e86d3833bbdfbec14cb) |
| rc | mat `0` · mvn `0` |
| time | mat 437 ms · mvn 27667 ms |
| trace lines | 209 |

```text
[2026-12-21 22:34:02.444 Main.java:71] main: start
[2026-12-21 22:34:02.448 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:34:02.448 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server
[2026-12-21 22:34:02.448 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src
[2026-12-21 22:34:02.449 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main
[2026-12-21 22:34:02.449 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java
[2026-12-21 22:34:02.449 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org
[2026-12-21 22:34:02.449 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache
[2026-12-21 22:34:02.450 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq
[2026-12-21 22:34:02.450 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis
[2026-12-21 22:34:02.450 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core
[2026-12-21 22:34:02.450 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice
[2026-12-21 22:34:02.451 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl
[2026-12-21 22:34:02.453 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl (2 files)
[2026-12-21 22:34:02.454 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice (2 files)
[2026-12-21 22:34:02.454 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server
[2026-12-21 22:34:02.454 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server (1 files)
[2026-12-21 22:34:02.454 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core (3 files)
[2026-12-21 22:34:02.455 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis (3 files)
[2026-12-21 22:34:02.456 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache/activemq (3 files)
[2026-12-21 22:34:02.456 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org/apache (3 files)
[2026-12-21 22:34:02.456 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java/org (3 files)
[2026-12-21 22:34:02.456 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main/java (3 files)
[2026-12-21 22:34:02.457 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src/main (3 files)
[2026-12-21 22:34:02.457 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server/src (3 files)
[2026-12-21 22:34:02.457 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/artemis-server (3 files)
[2026-12-21 22:34:02.457 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests
[2026-12-21 22:34:02.457 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests
[2026-12-21 22:34:02.458 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src
[2026-12-21 22:34:02.459 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test
[2026-12-21 22:34:02.459 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java
[2026-12-21 22:34:02.460 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org
[2026-12-21 22:34:02.460 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache
[2026-12-21 22:34:02.460 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq
[2026-12-21 22:34:02.461 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 22:34:02.461 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 22:34:02.461 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration
[2026-12-21 22:34:02.462 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client
[2026-12-21 22:34:02.462 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org/apache (1 files)
[2026-12-21 22:34:02.463 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java/org (1 files)
[2026-12-21 22:34:02.464 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test/java (1 files)
[2026-12-21 22:34:02.464 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src/test (1 files)
[2026-12-21 22:34:02.465 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests/src (1 files)
[2026-12-21 22:34:02.465 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/integration-tests (1 files)
[2026-12-21 22:34:02.465 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests
[2026-12-21 22:34:02.465 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src
[2026-12-21 22:34:02.466 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test
[2026-12-21 22:34:02.467 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java
[2026-12-21 22:34:02.467 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org
[2026-12-21 22:34:02.468 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache
[2026-12-21 22:34:02.468 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq
[2026-12-21 22:34:02.468 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 22:34:02.468 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 22:34:02.468 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit
[2026-12-21 22:34:02.469 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core
[2026-12-21 22:34:02.470 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice
[2026-12-21 22:34:02.470 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl
[2026-12-21 22:34:02.470 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl (1 files)
[2026-12-21 22:34:02.471 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice (1 files)
[2026-12-21 22:34:02.471 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core (1 files)
[2026-12-21 22:34:02.472 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit (1 files)
[2026-12-21 22:34:02.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 22:34:02.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 22:34:02.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 22:34:02.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org/apache (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java/org (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test/java (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src/test (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests/src (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests/unit-tests (1 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tests (2 files)
[2026-12-21 22:34:02.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (5 files)
[2026-12-21 22:34:02.481 Main.java:321] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 22:34:05.682 Main.java:425] processFiles: end
[2026-12-21 22:34:05.682 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:34:05.682 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server
[2026-12-21 22:34:05.682 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src
[2026-12-21 22:34:05.683 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main
[2026-12-21 22:34:05.683 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java
[2026-12-21 22:34:05.683 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org
[2026-12-21 22:34:05.683 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache
[2026-12-21 22:34:05.683 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq
[2026-12-21 22:34:05.684 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis
[2026-12-21 22:34:05.684 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core
[2026-12-21 22:34:05.684 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice
[2026-12-21 22:34:05.684 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl
[2026-12-21 22:34:05.684 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl (2 files)
[2026-12-21 22:34:05.684 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice (2 files)
[2026-12-21 22:34:05.685 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server (1 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache/activemq (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org/apache (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java/org (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main/java (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src/main (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server/src (3 files)
[2026-12-21 22:34:05.685 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/artemis-server (3 files)
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java
[2026-12-21 22:34:05.686 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration
[2026-12-21 22:34:05.687 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org/apache (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java/org (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test/java (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src/test (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests/src (1 files)
[2026-12-21 22:34:05.688 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/integration-tests (1 files)
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org
[2026-12-21 22:34:05.689 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache
[2026-12-21 22:34:05.690 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq
[2026-12-21 22:34:05.690 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 22:34:05.690 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 22:34:05.690 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit
[2026-12-21 22:34:05.691 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core
[2026-12-21 22:34:05.691 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice
[2026-12-21 22:34:05.691 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl
[2026-12-21 22:34:05.691 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl (1 files)
[2026-12-21 22:34:05.691 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice (1 files)
[2026-12-21 22:34:05.691 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org/apache (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java/org (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test/java (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src/test (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests/src (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests/unit-tests (1 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tests (2 files)
[2026-12-21 22:34:05.692 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (5 files)
[2026-12-21 22:34:05.692 Main.java:321] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 22:34:06.940 Main.java:425] processFiles: end
[2026-12-21 22:34:06.941 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.947 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.947 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.949 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.949 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.949 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.949 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.950 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.950 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.957 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.957 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.962 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.962 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:06.999 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:06.999 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:07.005 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:07.005 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:07.012 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:07.012 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:07.014 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:14.960 Main.java:223] executeScript: start - Shell
[2026-12-21 22:34:19.227 Main.java:255] executeScript: end - Shell
[2026-12-21 22:34:19.227 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:34:19.831] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:34:19.831] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:20.115] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:20.303] [novel_components.py:39] parse_diff_file_novels END count=801
[Python] [2026-12-21 22:34:20.534] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=801
[Python] [2026-12-21 22:34:20.555] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:20.865] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:21.078] [novel_components.py:39] parse_diff_file_novels END count=801
[Python] [2026-12-21 22:34:21.296] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=12 novel_ids=801
[Python] [2026-12-21 22:34:21.326] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:21.505] [novel_components.py:39] parse_diff_file_novels END count=801
[Python] [2026-12-21 22:34:21.505] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:21.618] [novel_components.py:63] parse_diff_file_unchangeds END count=54596
[Python] [2026-12-21 22:34:22.372] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:34:22.372] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=14 lhs=0
[Python] [2026-12-21 22:34:22.372] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:34:22.456] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:34:22.456] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:34:22.456] [novel_components.py:1094] unmatched_sinks END count=14
[Python] [2026-12-21 22:34:22.456] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:34:22.767] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=12
[Python] [2026-12-21 22:34:22.767] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:34:22.769] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=12
[Python] [2026-12-21 22:34:22.769] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:34:22.769] [novel_components.py:1103] after __main__ body
[2026-12-21 22:34:22.971 Main.java:255] executeScript: end - Python
[2026-12-21 22:34:22.972 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:34:23.038 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:34:23.039 Main.java:177] main: end
```

<a id="run-2"></a>

### 2/20 · apache/camel

**Status: done**

| | |
|---|---|
| before | `5037e9fda37cd6e4fd6cd04360c038132e9f8a59` |
| after | [`efd80d5ee2c7461942b71c318a01cf798916a625`](https://github.com/apache/camel/commit/efd80d5ee2c7461942b71c318a01cf798916a625) |
| rc | mat `0` · mvn `0` |
| time | mat 886 ms · mvn 15425 ms |
| trace lines | 187 |

```text
[2026-12-21 22:34:34.096 Main.java:71] main: start
[2026-12-21 22:34:34.100 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:34:34.102 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components
[2026-12-21 22:34:34.102 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base
[2026-12-21 22:34:34.102 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src
[2026-12-21 22:34:34.103 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main
[2026-12-21 22:34:34.104 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java
[2026-12-21 22:34:34.104 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org
[2026-12-21 22:34:34.105 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache
[2026-12-21 22:34:34.105 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel
[2026-12-21 22:34:34.105 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http
[2026-12-21 22:34:34.105 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http/base
[2026-12-21 22:34:34.107 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http/base (1 files)
[2026-12-21 22:34:34.108 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 22:34:34.108 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:34.108 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org/apache (1 files)
[2026-12-21 22:34:34.108 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java/org (1 files)
[2026-12-21 22:34:34.109 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main/java (1 files)
[2026-12-21 22:34:34.109 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src/main (1 files)
[2026-12-21 22:34:34.110 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base/src (1 files)
[2026-12-21 22:34:34.110 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-base (1 files)
[2026-12-21 22:34:34.111 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common
[2026-12-21 22:34:34.111 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src
[2026-12-21 22:34:34.111 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main
[2026-12-21 22:34:34.112 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java
[2026-12-21 22:34:34.113 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org
[2026-12-21 22:34:34.113 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache
[2026-12-21 22:34:34.113 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel
[2026-12-21 22:34:34.113 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http
[2026-12-21 22:34:34.114 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http/common
[2026-12-21 22:34:34.114 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http/common (1 files)
[2026-12-21 22:34:34.114 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 22:34:34.115 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:34.115 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org/apache (1 files)
[2026-12-21 22:34:34.115 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java/org (1 files)
[2026-12-21 22:34:34.115 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main/java (1 files)
[2026-12-21 22:34:34.115 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src/main (1 files)
[2026-12-21 22:34:34.116 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common/src (1 files)
[2026-12-21 22:34:34.116 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-http-common (1 files)
[2026-12-21 22:34:34.117 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx
[2026-12-21 22:34:34.117 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src
[2026-12-21 22:34:34.117 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main
[2026-12-21 22:34:34.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java
[2026-12-21 22:34:34.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org
[2026-12-21 22:34:34.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache
[2026-12-21 22:34:34.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel
[2026-12-21 22:34:34.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component
[2026-12-21 22:34:34.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform
[2026-12-21 22:34:34.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http
[2026-12-21 22:34:34.120 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx
[2026-12-21 22:34:34.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx (1 files)
[2026-12-21 22:34:34.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http (1 files)
[2026-12-21 22:34:34.121 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform (1 files)
[2026-12-21 22:34:34.121 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component (1 files)
[2026-12-21 22:34:34.121 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java/org (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main/java (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src/main (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx/src (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components/camel-platform-http-vertx (1 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/components (3 files)
[2026-12-21 22:34:34.122 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (3 files)
[2026-12-21 22:34:34.127 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:34:36.401 Main.java:425] processFiles: end
[2026-12-21 22:34:36.401 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:34:36.401 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components
[2026-12-21 22:34:36.402 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base
[2026-12-21 22:34:36.402 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src
[2026-12-21 22:34:36.402 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main
[2026-12-21 22:34:36.402 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java
[2026-12-21 22:34:36.402 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org
[2026-12-21 22:34:36.403 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache
[2026-12-21 22:34:36.403 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel
[2026-12-21 22:34:36.403 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http
[2026-12-21 22:34:36.403 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http/base
[2026-12-21 22:34:36.403 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http/base (1 files)
[2026-12-21 22:34:36.403 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 22:34:36.403 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:36.403 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org/apache (1 files)
[2026-12-21 22:34:36.404 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java/org (1 files)
[2026-12-21 22:34:36.404 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main/java (1 files)
[2026-12-21 22:34:36.404 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/main (1 files)
[2026-12-21 22:34:36.404 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test
[2026-12-21 22:34:36.404 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java
[2026-12-21 22:34:36.404 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org
[2026-12-21 22:34:36.404 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache
[2026-12-21 22:34:36.405 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel
[2026-12-21 22:34:36.405 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http
[2026-12-21 22:34:36.405 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http/base
[2026-12-21 22:34:36.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http/base (1 files)
[2026-12-21 22:34:36.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http (1 files)
[2026-12-21 22:34:36.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel (1 files)
[2026-12-21 22:34:36.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org/apache (1 files)
[2026-12-21 22:34:36.406 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java/org (1 files)
[2026-12-21 22:34:36.406 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test/java (1 files)
[2026-12-21 22:34:36.406 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src/test (1 files)
[2026-12-21 22:34:36.406 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base/src (2 files)
[2026-12-21 22:34:36.406 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-base (2 files)
[2026-12-21 22:34:36.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common
[2026-12-21 22:34:36.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src
[2026-12-21 22:34:36.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main
[2026-12-21 22:34:36.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java
[2026-12-21 22:34:36.407 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org
[2026-12-21 22:34:36.407 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache
[2026-12-21 22:34:36.407 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel
[2026-12-21 22:34:36.407 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http
[2026-12-21 22:34:36.407 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http/common
[2026-12-21 22:34:36.407 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http/common (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org/apache (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java/org (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main/java (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src/main (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common/src (1 files)
[2026-12-21 22:34:36.408 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-http-common (1 files)
[2026-12-21 22:34:36.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx
[2026-12-21 22:34:36.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src
[2026-12-21 22:34:36.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component
[2026-12-21 22:34:36.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform
[2026-12-21 22:34:36.410 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http
[2026-12-21 22:34:36.410 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx
[2026-12-21 22:34:36.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx (1 files)
[2026-12-21 22:34:36.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http (1 files)
[2026-12-21 22:34:36.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform (1 files)
[2026-12-21 22:34:36.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java/org (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main/java (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src/main (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx/src (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components/camel-platform-http-vertx (1 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/components (4 files)
[2026-12-21 22:34:36.411 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (4 files)
[2026-12-21 22:34:36.422 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:34:36.897 Main.java:425] processFiles: end
[2026-12-21 22:34:36.897 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.898 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:36.898 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.899 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:36.899 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.901 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:36.901 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.901 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:36.902 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.903 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:36.903 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:36.905 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:38.235 Main.java:223] executeScript: start - Shell
[2026-12-21 22:34:39.027 Main.java:255] executeScript: end - Shell
[2026-12-21 22:34:39.027 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:34:39.613] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:34:39.614] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:39.690] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:39.723] [novel_components.py:39] parse_diff_file_novels END count=231
[Python] [2026-12-21 22:34:39.782] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=4 novel_ids=231
[Python] [2026-12-21 22:34:39.786] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:39.870] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:39.901] [novel_components.py:39] parse_diff_file_novels END count=231
[Python] [2026-12-21 22:34:39.960] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=3 novel_ids=231
[Python] [2026-12-21 22:34:39.967] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:39.997] [novel_components.py:39] parse_diff_file_novels END count=231
[Python] [2026-12-21 22:34:39.997] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:34:40.015] [novel_components.py:63] parse_diff_file_unchangeds END count=9772
[Python] [2026-12-21 22:34:40.180] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:34:40.181] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=3 lhs=6
[Python] [2026-12-21 22:34:40.181] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:34:40.181] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:34:40.181] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:34:40.181] [novel_components.py:1094] unmatched_sinks END count=9
[Python] [2026-12-21 22:34:40.181] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:34:40.198] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=7
[Python] [2026-12-21 22:34:40.198] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:34:40.199] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=7
[Python] [2026-12-21 22:34:40.199] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:34:40.199] [novel_components.py:1103] after __main__ body
[2026-12-21 22:34:40.271 Main.java:255] executeScript: end - Python
[2026-12-21 22:34:40.272 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:34:40.331 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:34:40.332 Main.java:177] main: end
```

<a id="run-3"></a>

### 3/20 · apache/camel

**Status: partial (no diff_components)**

| | |
|---|---|
| before | `3c1c884d60329473ffaa743d081954169ac372e2` |
| after | [`d2d55e2ad7502f497f8d4a19968fac957e3e3478`](https://github.com/apache/camel/commit/d2d55e2ad7502f497f8d4a19968fac957e3e3478) |
| rc | mat `0` · mvn `0` |
| time | mat 491 ms · mvn 23906 ms |
| trace lines | 224 |

```text
[2026-12-21 22:34:48.019 Main.java:71] main: start
[2026-12-21 22:34:48.023 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:34:48.023 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core
[2026-12-21 22:34:48.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io
[2026-12-21 22:34:48.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src
[2026-12-21 22:34:48.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main
[2026-12-21 22:34:48.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java
[2026-12-21 22:34:48.025 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org
[2026-12-21 22:34:48.025 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache
[2026-12-21 22:34:48.025 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel
[2026-12-21 22:34:48.025 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java
[2026-12-21 22:34:48.026 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java/in
[2026-12-21 22:34:48.026 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java/in (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org/apache (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java/org (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main/java (1 files)
[2026-12-21 22:34:48.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/main (1 files)
[2026-12-21 22:34:48.028 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test
[2026-12-21 22:34:48.028 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java
[2026-12-21 22:34:48.028 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org
[2026-12-21 22:34:48.028 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache
[2026-12-21 22:34:48.029 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel
[2026-12-21 22:34:48.029 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java
[2026-12-21 22:34:48.029 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java/in
[2026-12-21 22:34:48.029 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java/in (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org/apache (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java/org (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test/java (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src/test (1 files)
[2026-12-21 22:34:48.030 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io/src (2 files)
[2026-12-21 22:34:48.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/camel-java-io (2 files)
[2026-12-21 22:34:48.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core (2 files)
[2026-12-21 22:34:48.031 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/design
[2026-12-21 22:34:48.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/design (0 files)
[2026-12-21 22:34:48.031 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl
[2026-12-21 22:34:48.032 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang
[2026-12-21 22:34:48.032 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core
[2026-12-21 22:34:48.032 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src
[2026-12-21 22:34:48.033 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main
[2026-12-21 22:34:48.033 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java
[2026-12-21 22:34:48.033 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org
[2026-12-21 22:34:48.033 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache
[2026-12-21 22:34:48.033 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel
[2026-12-21 22:34:48.034 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl
[2026-12-21 22:34:48.034 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang
[2026-12-21 22:34:48.034 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core
[2026-12-21 22:34:48.034 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 22:34:48.035 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 22:34:48.035 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai (3 files)
[2026-12-21 22:34:48.035 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache (3 files)
[2026-12-21 22:34:48.036 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org (3 files)
[2026-12-21 22:34:48.037 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java (3 files)
[2026-12-21 22:34:48.037 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main (3 files)
[2026-12-21 22:34:48.037 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test
[2026-12-21 22:34:48.037 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java
[2026-12-21 22:34:48.038 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org
[2026-12-21 22:34:48.038 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache
[2026-12-21 22:34:48.038 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel
[2026-12-21 22:34:48.038 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl
[2026-12-21 22:34:48.039 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang
[2026-12-21 22:34:48.039 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core
[2026-12-21 22:34:48.039 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 22:34:48.039 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai (1 files)
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands (1 files)
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core (1 files)
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang (1 files)
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl (1 files)
[2026-12-21 22:34:48.040 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel (1 files)
[2026-12-21 22:34:48.041 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache (1 files)
[2026-12-21 22:34:48.041 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org (1 files)
[2026-12-21 22:34:48.041 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java (1 files)
[2026-12-21 22:34:48.041 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test (1 files)
[2026-12-21 22:34:48.043 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core/src (4 files)
[2026-12-21 22:34:48.043 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang/camel-jbang-core (4 files)
[2026-12-21 22:34:48.043 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl/camel-jbang (4 files)
[2026-12-21 22:34:48.044 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/dsl (4 files)
[2026-12-21 22:34:48.044 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (6 files)
[2026-12-21 22:34:48.047 Main.java:321] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 22:34:51.520 Main.java:425] processFiles: end
[2026-12-21 22:34:51.520 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:34:51.520 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core
[2026-12-21 22:34:51.521 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io
[2026-12-21 22:34:51.525 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src
[2026-12-21 22:34:51.525 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main
[2026-12-21 22:34:51.525 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java
[2026-12-21 22:34:51.525 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org
[2026-12-21 22:34:51.525 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache
[2026-12-21 22:34:51.526 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel
[2026-12-21 22:34:51.526 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java
[2026-12-21 22:34:51.526 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java/in
[2026-12-21 22:34:51.526 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java/in (1 files)
[2026-12-21 22:34:51.526 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java (1 files)
[2026-12-21 22:34:51.526 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel (1 files)
[2026-12-21 22:34:51.526 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org/apache (1 files)
[2026-12-21 22:34:51.526 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java/org (1 files)
[2026-12-21 22:34:51.527 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main/java (1 files)
[2026-12-21 22:34:51.527 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/main (1 files)
[2026-12-21 22:34:51.527 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test
[2026-12-21 22:34:51.531 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java
[2026-12-21 22:34:51.531 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org
[2026-12-21 22:34:51.531 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache
[2026-12-21 22:34:51.531 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel
[2026-12-21 22:34:51.532 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java
[2026-12-21 22:34:51.532 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java/in
[2026-12-21 22:34:51.533 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java/in (1 files)
[2026-12-21 22:34:51.533 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java (1 files)
[2026-12-21 22:34:51.533 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel (1 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org/apache (1 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java/org (1 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test/java (1 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src/test (1 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io/src (2 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/camel-java-io (2 files)
[2026-12-21 22:34:51.535 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core (2 files)
[2026-12-21 22:34:51.536 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/design
[2026-12-21 22:34:51.536 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/design (0 files)
[2026-12-21 22:34:51.536 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl
[2026-12-21 22:34:51.536 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang
[2026-12-21 22:34:51.536 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core
[2026-12-21 22:34:51.537 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src
[2026-12-21 22:34:51.540 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main
[2026-12-21 22:34:51.540 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java
[2026-12-21 22:34:51.540 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org
[2026-12-21 22:34:51.540 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 22:34:51.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai (3 files)
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands (3 files)
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core (3 files)
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang (3 files)
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl (3 files)
[2026-12-21 22:34:51.544 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel (3 files)
[2026-12-21 22:34:51.545 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache (3 files)
[2026-12-21 22:34:51.545 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org (3 files)
[2026-12-21 22:34:51.545 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java (3 files)
[2026-12-21 22:34:51.545 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main (3 files)
[2026-12-21 22:34:51.545 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test
[2026-12-21 22:34:51.545 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java
[2026-12-21 22:34:51.545 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org
[2026-12-21 22:34:51.545 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache
[2026-12-21 22:34:51.546 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel
[2026-12-21 22:34:51.549 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl
[2026-12-21 22:34:51.549 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang
[2026-12-21 22:34:51.549 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core
[2026-12-21 22:34:51.550 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 22:34:51.551 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 22:34:51.551 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai (1 files)
[2026-12-21 22:34:51.551 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands (1 files)
[2026-12-21 22:34:51.552 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core (1 files)
[2026-12-21 22:34:51.552 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang (1 files)
[2026-12-21 22:34:51.552 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test (1 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core/src (4 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang/camel-jbang-core (4 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl/camel-jbang (4 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/dsl (4 files)
[2026-12-21 22:34:51.555 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (6 files)
[2026-12-21 22:34:51.556 Main.java:321] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 22:34:53.891 Main.java:425] processFiles: end
[2026-12-21 22:34:53.895 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.906 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.906 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.914 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.914 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.916 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.916 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.919 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.919 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.923 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.923 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.924 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.924 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.933 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.935 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.946 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.946 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.947 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.947 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.952 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.952 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.952 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:53.952 Main.java:435] assignDFSIds: start
[2026-12-21 22:34:53.953 Main.java:476] assignDFSIds: end
[2026-12-21 22:34:56.996 Main.java:223] executeScript: start - Shell
[2026-12-21 22:35:02.507 Main.java:255] executeScript: end - Shell
[2026-12-21 22:35:02.507 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:35:03.130] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:35:03.130] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:03.406] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:03.537] [novel_components.py:39] parse_diff_file_novels END count=1890
[Python] [2026-12-21 22:35:03.695] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=31 novel_ids=1890
[Python] [2026-12-21 22:35:03.713] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:03.973] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:04.109] [novel_components.py:39] parse_diff_file_novels END count=1890
[Python] [2026-12-21 22:35:04.255] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=12 novel_ids=1890
[Python] [2026-12-21 22:35:04.275] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:04.427] [novel_components.py:39] parse_diff_file_novels END count=1890
[Python] [2026-12-21 22:35:04.428] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:04.508] [novel_components.py:63] parse_diff_file_unchangeds END count=38752
[Python] [2026-12-21 22:35:05.009] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:35:05.009] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=15 lhs=40
[Python] [2026-12-21 22:35:05.009] [novel_components.py:1067] unify_comps loop START
[2026-12-21 22:35:05.165 Main.java:255] executeScript: end - Python
[2026-12-21 22:35:05.165 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:35:05.231 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:35:05.231 Main.java:177] main: end
```

<a id="run-4"></a>

### 4/20 · apache/hadoop

**Status: done**

| | |
|---|---|
| before | `90a3271609155685a1d37a2efbfbf605d3a9af2e` |
| after | [`baaeebe5e41648fb17792775afee1897b6788a66`](https://github.com/apache/hadoop/commit/baaeebe5e41648fb17792775afee1897b6788a66) |
| rc | mat `0` · mvn `0` |
| time | mat 545 ms · mvn 16425 ms |
| trace lines | 141 |

```text
[2026-12-21 22:35:14.830 Main.java:71] main: start
[2026-12-21 22:35:14.834 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:35:14.834 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project
[2026-12-21 22:35:14.835 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common
[2026-12-21 22:35:14.835 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src
[2026-12-21 22:35:14.835 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main
[2026-12-21 22:35:14.835 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java
[2026-12-21 22:35:14.836 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org
[2026-12-21 22:35:14.836 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache
[2026-12-21 22:35:14.836 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop
[2026-12-21 22:35:14.837 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto
[2026-12-21 22:35:14.837 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key
[2026-12-21 22:35:14.837 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 22:35:14.838 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 22:35:14.838 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 22:35:14.838 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 22:35:14.839 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:35:14.839 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache (1 files)
[2026-12-21 22:35:14.839 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org (1 files)
[2026-12-21 22:35:14.839 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main/java (1 files)
[2026-12-21 22:35:14.839 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/main (1 files)
[2026-12-21 22:35:14.839 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test
[2026-12-21 22:35:14.840 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java
[2026-12-21 22:35:14.840 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org
[2026-12-21 22:35:14.840 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache
[2026-12-21 22:35:14.840 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop
[2026-12-21 22:35:14.841 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto
[2026-12-21 22:35:14.841 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key
[2026-12-21 22:35:14.841 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 22:35:14.841 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test/java (1 files)
[2026-12-21 22:35:14.842 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src/test (1 files)
[2026-12-21 22:35:14.843 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common/src (2 files)
[2026-12-21 22:35:14.843 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-common (2 files)
[2026-12-21 22:35:14.843 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms
[2026-12-21 22:35:14.843 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src
[2026-12-21 22:35:14.843 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src/site
[2026-12-21 22:35:14.844 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src/site/markdown
[2026-12-21 22:35:14.844 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src/site/markdown (0 files)
[2026-12-21 22:35:14.844 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src/site (0 files)
[2026-12-21 22:35:14.844 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms/src (0 files)
[2026-12-21 22:35:14.844 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project/hadoop-kms (0 files)
[2026-12-21 22:35:14.844 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-common-project (2 files)
[2026-12-21 22:35:14.845 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:35:14.847 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:35:17.348 Main.java:425] processFiles: end
[2026-12-21 22:35:17.349 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:35:17.351 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project
[2026-12-21 22:35:17.351 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common
[2026-12-21 22:35:17.351 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src
[2026-12-21 22:35:17.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main
[2026-12-21 22:35:17.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java
[2026-12-21 22:35:17.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org
[2026-12-21 22:35:17.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache
[2026-12-21 22:35:17.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop
[2026-12-21 22:35:17.353 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto
[2026-12-21 22:35:17.357 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key
[2026-12-21 22:35:17.357 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 22:35:17.357 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main/java (1 files)
[2026-12-21 22:35:17.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/main (1 files)
[2026-12-21 22:35:17.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test
[2026-12-21 22:35:17.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java
[2026-12-21 22:35:17.359 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org
[2026-12-21 22:35:17.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache
[2026-12-21 22:35:17.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop
[2026-12-21 22:35:17.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto
[2026-12-21 22:35:17.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key
[2026-12-21 22:35:17.362 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org (1 files)
[2026-12-21 22:35:17.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test/java (1 files)
[2026-12-21 22:35:17.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src/test (1 files)
[2026-12-21 22:35:17.365 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common/src (2 files)
[2026-12-21 22:35:17.365 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-common (2 files)
[2026-12-21 22:35:17.365 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms
[2026-12-21 22:35:17.365 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src
[2026-12-21 22:35:17.366 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src/site
[2026-12-21 22:35:17.366 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src/site/markdown
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src/site/markdown (0 files)
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src/site (0 files)
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms/src (0 files)
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project/hadoop-kms (0 files)
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-common-project (2 files)
[2026-12-21 22:35:17.366 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:35:17.366 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:35:18.180 Main.java:425] processFiles: end
[2026-12-21 22:35:18.181 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:18.186 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:18.186 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:18.189 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:18.189 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:18.192 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:18.192 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:18.197 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:19.979 Main.java:223] executeScript: start - Shell
[2026-12-21 22:35:21.121 Main.java:255] executeScript: end - Shell
[2026-12-21 22:35:21.121 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:35:21.727] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:35:21.727] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:21.834] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:21.926] [novel_components.py:39] parse_diff_file_novels END count=861
[Python] [2026-12-21 22:35:22.035] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=1 novel_ids=861
[Python] [2026-12-21 22:35:22.042] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:22.153] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:22.241] [novel_components.py:39] parse_diff_file_novels END count=861
[Python] [2026-12-21 22:35:22.346] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=23 novel_ids=861
[Python] [2026-12-21 22:35:22.356] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:22.445] [novel_components.py:39] parse_diff_file_novels END count=861
[Python] [2026-12-21 22:35:22.445] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:22.493] [novel_components.py:63] parse_diff_file_unchangeds END count=26030
[Python] [2026-12-21 22:35:22.706] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:35:22.706] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=27 lhs=1
[Python] [2026-12-21 22:35:22.706] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:35:22.765] [novel_components.py:1088] unify_comps loop END pairs=1
[Python] [2026-12-21 22:35:22.765] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:35:22.765] [novel_components.py:1094] unmatched_sinks END count=26
[Python] [2026-12-21 22:35:22.765] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 22:35:22.934] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=23
[Python] [2026-12-21 22:35:22.935] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 22:35:22.939] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=23
[Python] [2026-12-21 22:35:22.939] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:35:22.939] [novel_components.py:1103] after __main__ body
[2026-12-21 22:35:23.064 Main.java:255] executeScript: end - Python
[2026-12-21 22:35:23.064 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:35:23.124 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:35:23.125 Main.java:177] main: end
```

<a id="run-5"></a>

### 5/20 · apache/hbase

**Status: partial (no diff_components)**

| | |
|---|---|
| before | `df3191bb3917e2685c9b3cb40b6586d64306293f` |
| after | [`83349f11935b2f177ec2a84a934a7f6d55e8a340`](https://github.com/apache/hbase/commit/83349f11935b2f177ec2a84a934a7f6d55e8a340) |
| rc | mat `0` · mvn `0` |
| time | mat 471 ms · mvn 25647 ms |
| trace lines | 124 |

```text
[2026-12-21 22:35:31.998 Main.java:71] main: start
[2026-12-21 22:35:32.008 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:35:32.008 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server
[2026-12-21 22:35:32.009 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src
[2026-12-21 22:35:32.013 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main
[2026-12-21 22:35:32.013 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java
[2026-12-21 22:35:32.014 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org
[2026-12-21 22:35:32.014 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache
[2026-12-21 22:35:32.014 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop
[2026-12-21 22:35:32.018 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase
[2026-12-21 22:35:32.018 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io
[2026-12-21 22:35:32.019 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 22:35:32.019 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 22:35:32.020 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 22:35:32.022 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 22:35:32.022 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache/hadoop (2 files)
[2026-12-21 22:35:32.022 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org/apache (2 files)
[2026-12-21 22:35:32.022 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java/org (2 files)
[2026-12-21 22:35:32.023 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main/java (2 files)
[2026-12-21 22:35:32.023 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/main (2 files)
[2026-12-21 22:35:32.023 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test
[2026-12-21 22:35:32.023 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java
[2026-12-21 22:35:32.023 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org
[2026-12-21 22:35:32.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache
[2026-12-21 22:35:32.026 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop
[2026-12-21 22:35:32.026 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase
[2026-12-21 22:35:32.026 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io
[2026-12-21 22:35:32.027 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 22:35:32.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 22:35:32.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 22:35:32.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 22:35:32.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache/hadoop (2 files)
[2026-12-21 22:35:32.027 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org/apache (2 files)
[2026-12-21 22:35:32.028 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java/org (2 files)
[2026-12-21 22:35:32.028 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test/java (2 files)
[2026-12-21 22:35:32.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src/test (2 files)
[2026-12-21 22:35:32.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server/src (4 files)
[2026-12-21 22:35:32.031 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hbase-server (4 files)
[2026-12-21 22:35:32.032 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (4 files)
[2026-12-21 22:35:32.040 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:35:37.914 Main.java:425] processFiles: end
[2026-12-21 22:35:37.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:35:37.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server
[2026-12-21 22:35:37.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src
[2026-12-21 22:35:37.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main
[2026-12-21 22:35:37.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java
[2026-12-21 22:35:37.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org
[2026-12-21 22:35:37.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache
[2026-12-21 22:35:37.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop
[2026-12-21 22:35:37.918 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase
[2026-12-21 22:35:37.918 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io
[2026-12-21 22:35:37.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 22:35:37.924 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 22:35:37.924 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 22:35:37.924 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 22:35:37.924 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache/hadoop (2 files)
[2026-12-21 22:35:37.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org/apache (2 files)
[2026-12-21 22:35:37.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java/org (2 files)
[2026-12-21 22:35:37.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main/java (2 files)
[2026-12-21 22:35:37.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/main (2 files)
[2026-12-21 22:35:37.925 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test
[2026-12-21 22:35:37.925 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io
[2026-12-21 22:35:37.928 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 22:35:37.929 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache/hadoop (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org/apache (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java/org (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test/java (2 files)
[2026-12-21 22:35:37.932 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src/test (2 files)
[2026-12-21 22:35:37.933 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server/src (4 files)
[2026-12-21 22:35:37.933 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hbase-server (4 files)
[2026-12-21 22:35:37.933 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (4 files)
[2026-12-21 22:35:37.933 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:35:39.572 Main.java:425] processFiles: end
[2026-12-21 22:35:39.573 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.578 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.578 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.583 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.583 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.586 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.586 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.589 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.589 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.591 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.591 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.593 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.593 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.595 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:39.595 Main.java:435] assignDFSIds: start
[2026-12-21 22:35:39.599 Main.java:476] assignDFSIds: end
[2026-12-21 22:35:43.416 Main.java:223] executeScript: start - Shell
[2026-12-21 22:35:46.436 Main.java:255] executeScript: end - Shell
[2026-12-21 22:35:46.436 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:35:47.358] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:35:47.358] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:47.658] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:47.813] [novel_components.py:39] parse_diff_file_novels END count=1289
[Python] [2026-12-21 22:35:47.984] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=2 novel_ids=1289
[Python] [2026-12-21 22:35:48.001] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:48.250] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:48.414] [novel_components.py:39] parse_diff_file_novels END count=1289
[Python] [2026-12-21 22:35:48.624] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=26 novel_ids=1289
[Python] [2026-12-21 22:35:48.659] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:48.802] [novel_components.py:39] parse_diff_file_novels END count=1289
[Python] [2026-12-21 22:35:48.802] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:35:48.889] [novel_components.py:63] parse_diff_file_unchangeds END count=43276
[Python] [2026-12-21 22:35:49.360] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:35:49.360] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=32 lhs=2
[Python] [2026-12-21 22:35:49.360] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:35:49.581] [novel_components.py:1088] unify_comps loop END pairs=2
[Python] [2026-12-21 22:35:49.581] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:35:49.581] [novel_components.py:1094] unmatched_sinks END count=30
[Python] [2026-12-21 22:35:49.581] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=2
[2026-12-21 22:35:49.737 Main.java:255] executeScript: end - Python
[2026-12-21 22:35:49.737 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:35:49.801 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:35:49.801 Main.java:177] main: end
```

<a id="run-6"></a>

### 6/20 · apache/kafka

**Status: no output**

| | |
|---|---|
| before | `b275302a5d04b960a96714e55e44863044c0e6c8` |
| after | [`31636802a6c38b6ddfda6edc8252363ba49c3da6`](https://github.com/apache/kafka/commit/31636802a6c38b6ddfda6edc8252363ba49c3da6) |
| rc | mat `0` · mvn `0` |
| time | mat 546 ms · mvn 6801 ms |
| trace lines | 8 |

```text
[2026-12-21 22:35:58.037 Main.java:71] main: start
[2026-12-21 22:35:58.043 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:35:58.045 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/checkstyle
[2026-12-21 22:35:58.046 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/checkstyle (0 files)
[2026-12-21 22:35:58.047 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (0 files)
[2026-12-21 22:35:58.053 Main.java:321] processFiles: start (files=0, startUniqueId=1)
[2026-12-21 22:35:58.054 Main.java:425] processFiles: end
[2026-12-21 22:35:58.055 Main.java:177] main: end
```

<a id="run-7"></a>

### 7/20 · apache/kafka

**Status: done**

| | |
|---|---|
| before | `6aea6cc6d87241334edfe2aaaf7e5a3c96a653bc` |
| after | [`a1c6d68ef9fc89df8dc8943afc8ecb4da7959e7e`](https://github.com/apache/kafka/commit/a1c6d68ef9fc89df8dc8943afc8ecb4da7959e7e) |
| rc | mat `0` · mvn `0` |
| time | mat 367 ms · mvn 17383 ms |
| trace lines | 121 |

```text
[2026-12-21 22:36:05.606 Main.java:71] main: start
[2026-12-21 22:36:05.610 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:36:05.612 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients
[2026-12-21 22:36:05.612 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src
[2026-12-21 22:36:05.614 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main
[2026-12-21 22:36:05.614 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java
[2026-12-21 22:36:05.615 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org
[2026-12-21 22:36:05.615 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache
[2026-12-21 22:36:05.615 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka
[2026-12-21 22:36:05.615 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients
[2026-12-21 22:36:05.616 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer
[2026-12-21 22:36:05.617 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 22:36:05.617 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 22:36:05.618 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 22:36:05.618 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka/clients (1 files)
[2026-12-21 22:36:05.618 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache/kafka (1 files)
[2026-12-21 22:36:05.618 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org/apache (1 files)
[2026-12-21 22:36:05.619 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java/org (1 files)
[2026-12-21 22:36:05.619 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main/java (1 files)
[2026-12-21 22:36:05.620 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/main (1 files)
[2026-12-21 22:36:05.620 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test
[2026-12-21 22:36:05.622 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java
[2026-12-21 22:36:05.623 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org
[2026-12-21 22:36:05.623 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache
[2026-12-21 22:36:05.624 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka
[2026-12-21 22:36:05.624 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients
[2026-12-21 22:36:05.624 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer
[2026-12-21 22:36:05.624 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 22:36:05.625 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 22:36:05.625 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka/clients (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache/kafka (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org/apache (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java/org (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test/java (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src/test (1 files)
[2026-12-21 22:36:05.626 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients/src (2 files)
[2026-12-21 22:36:05.627 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/clients (2 files)
[2026-12-21 22:36:05.628 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:36:05.631 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:36:08.386 Main.java:425] processFiles: end
[2026-12-21 22:36:08.386 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org
[2026-12-21 22:36:08.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache
[2026-12-21 22:36:08.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka
[2026-12-21 22:36:08.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients
[2026-12-21 22:36:08.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer
[2026-12-21 22:36:08.389 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka/clients (1 files)
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache/kafka (1 files)
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org/apache (1 files)
[2026-12-21 22:36:08.390 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java/org (1 files)
[2026-12-21 22:36:08.391 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main/java (1 files)
[2026-12-21 22:36:08.391 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/main (1 files)
[2026-12-21 22:36:08.391 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test
[2026-12-21 22:36:08.391 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java
[2026-12-21 22:36:08.391 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org
[2026-12-21 22:36:08.391 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache
[2026-12-21 22:36:08.392 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka
[2026-12-21 22:36:08.394 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients
[2026-12-21 22:36:08.394 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer
[2026-12-21 22:36:08.394 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 22:36:08.394 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 22:36:08.394 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 22:36:08.394 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka/clients (1 files)
[2026-12-21 22:36:08.394 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache/kafka (1 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org/apache (1 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java/org (1 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test/java (1 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src/test (1 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients/src (2 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/clients (2 files)
[2026-12-21 22:36:08.395 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:36:08.395 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:36:09.406 Main.java:425] processFiles: end
[2026-12-21 22:36:09.406 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:09.413 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:09.413 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:09.418 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:09.418 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:09.424 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:09.425 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:09.429 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:11.995 Main.java:223] executeScript: start - Shell
[2026-12-21 22:36:13.521 Main.java:255] executeScript: end - Shell
[2026-12-21 22:36:13.521 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:36:14.147] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:36:14.148] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:14.388] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:14.549] [novel_components.py:39] parse_diff_file_novels END count=236
[Python] [2026-12-21 22:36:14.697] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=1 novel_ids=236
[Python] [2026-12-21 22:36:14.708] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:14.914] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:15.057] [novel_components.py:39] parse_diff_file_novels END count=236
[Python] [2026-12-21 22:36:15.205] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=3 novel_ids=236
[Python] [2026-12-21 22:36:15.218] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:15.380] [novel_components.py:39] parse_diff_file_novels END count=236
[Python] [2026-12-21 22:36:15.381] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:15.462] [novel_components.py:63] parse_diff_file_unchangeds END count=42774
[Python] [2026-12-21 22:36:15.829] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:36:15.829] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=3 lhs=1
[Python] [2026-12-21 22:36:15.829] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:36:15.836] [novel_components.py:1088] unify_comps loop END pairs=1
[Python] [2026-12-21 22:36:15.836] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:36:15.836] [novel_components.py:1094] unmatched_sinks END count=2
[Python] [2026-12-21 22:36:15.836] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 22:36:15.856] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=3
[Python] [2026-12-21 22:36:15.856] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 22:36:15.857] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=3
[Python] [2026-12-21 22:36:15.857] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:36:15.857] [novel_components.py:1103] after __main__ body
[2026-12-21 22:36:16.017 Main.java:255] executeScript: end - Python
[2026-12-21 22:36:16.017 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:36:16.072 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:36:16.072 Main.java:177] main: end
```

<a id="run-8"></a>

### 8/20 · apache/maven

**Status: partial (no diff_components)**

| | |
|---|---|
| before | `2ac60f515b352d5f0561bc08b20502a3749aeec3` |
| after | [`07a99131e33d3d377eb3557d5bc7ee9f2855a952`](https://github.com/apache/maven/commit/07a99131e33d3d377eb3557d5bc7ee9f2855a952) |
| rc | mat `0` · mvn `0` |
| time | mat 342 ms · mvn 11370 ms |
| trace lines | 116 |

```text
[2026-12-21 22:36:23.938 Main.java:71] main: start
[2026-12-21 22:36:23.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:36:23.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl
[2026-12-21 22:36:23.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core
[2026-12-21 22:36:23.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src
[2026-12-21 22:36:23.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main
[2026-12-21 22:36:23.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java
[2026-12-21 22:36:23.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org
[2026-12-21 22:36:23.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache
[2026-12-21 22:36:23.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven
[2026-12-21 22:36:23.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal
[2026-12-21 22:36:23.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation
[2026-12-21 22:36:23.945 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal (1 files)
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache/maven (1 files)
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org/apache (1 files)
[2026-12-21 22:36:23.946 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java/org (1 files)
[2026-12-21 22:36:23.947 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main/java (1 files)
[2026-12-21 22:36:23.947 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/main (1 files)
[2026-12-21 22:36:23.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test
[2026-12-21 22:36:23.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java
[2026-12-21 22:36:23.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org
[2026-12-21 22:36:23.948 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache
[2026-12-21 22:36:23.948 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven
[2026-12-21 22:36:23.948 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal
[2026-12-21 22:36:23.948 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation
[2026-12-21 22:36:23.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal (1 files)
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache/maven (1 files)
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org/apache (1 files)
[2026-12-21 22:36:23.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java/org (1 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test/java (1 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src/test (1 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core/src (2 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl/maven-core (2 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/impl (2 files)
[2026-12-21 22:36:23.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:36:23.953 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:36:25.666 Main.java:425] processFiles: end
[2026-12-21 22:36:25.668 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:36:25.668 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl
[2026-12-21 22:36:25.668 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core
[2026-12-21 22:36:25.668 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven
[2026-12-21 22:36:25.669 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal
[2026-12-21 22:36:25.670 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation
[2026-12-21 22:36:25.670 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl
[2026-12-21 22:36:25.671 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 22:36:25.671 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 22:36:25.671 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal (1 files)
[2026-12-21 22:36:25.672 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache/maven (1 files)
[2026-12-21 22:36:25.672 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org/apache (1 files)
[2026-12-21 22:36:25.672 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java/org (1 files)
[2026-12-21 22:36:25.672 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main/java (1 files)
[2026-12-21 22:36:25.672 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/main (1 files)
[2026-12-21 22:36:25.673 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test
[2026-12-21 22:36:25.673 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java
[2026-12-21 22:36:25.673 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org
[2026-12-21 22:36:25.673 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache
[2026-12-21 22:36:25.673 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven
[2026-12-21 22:36:25.674 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal
[2026-12-21 22:36:25.674 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation
[2026-12-21 22:36:25.675 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl
[2026-12-21 22:36:25.675 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 22:36:25.675 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 22:36:25.675 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal (1 files)
[2026-12-21 22:36:25.675 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache/maven (1 files)
[2026-12-21 22:36:25.675 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org/apache (1 files)
[2026-12-21 22:36:25.676 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java/org (1 files)
[2026-12-21 22:36:25.676 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test/java (1 files)
[2026-12-21 22:36:25.676 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src/test (1 files)
[2026-12-21 22:36:25.676 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core/src (2 files)
[2026-12-21 22:36:25.677 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl/maven-core (2 files)
[2026-12-21 22:36:25.677 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/impl (2 files)
[2026-12-21 22:36:25.677 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:36:25.678 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:36:26.119 Main.java:425] processFiles: end
[2026-12-21 22:36:26.119 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:26.123 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:26.123 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:26.126 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:26.126 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:26.127 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:26.127 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:26.129 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:27.066 Main.java:223] executeScript: start - Shell
[2026-12-21 22:36:27.501 Main.java:255] executeScript: end - Shell
[2026-12-21 22:36:27.501 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:36:28.072] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:36:28.073] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.111] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.148] [novel_components.py:39] parse_diff_file_novels END count=1085
[Python] [2026-12-21 22:36:28.185] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=1085
[Python] [2026-12-21 22:36:28.187] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.234] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.271] [novel_components.py:39] parse_diff_file_novels END count=1085
[Python] [2026-12-21 22:36:28.322] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=20 novel_ids=1085
[Python] [2026-12-21 22:36:28.325] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.361] [novel_components.py:39] parse_diff_file_novels END count=1085
[Python] [2026-12-21 22:36:28.361] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:28.381] [novel_components.py:63] parse_diff_file_unchangeds END count=10498
[Python] [2026-12-21 22:36:28.468] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:36:28.468] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=26 lhs=0
[Python] [2026-12-21 22:36:28.468] [novel_components.py:1067] unify_comps loop START
[2026-12-21 22:36:28.520 Main.java:255] executeScript: end - Python
[2026-12-21 22:36:28.520 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:36:28.572 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:36:28.573 Main.java:177] main: end
```

<a id="run-9"></a>

### 9/20 · apache/ozone

**Status: done**

| | |
|---|---|
| before | `c725436cc89b99794fa157494ae22f752f0e2161` |
| after | [`b389ef486961d08c51ff080e45addad6157596be`](https://github.com/apache/ozone/commit/b389ef486961d08c51ff080e45addad6157596be) |
| rc | mat `0` · mvn `0` |
| time | mat 368 ms · mvn 10589 ms |
| trace lines | 209 |

```text
[2026-12-21 22:36:35.910 Main.java:71] main: start
[2026-12-21 22:36:35.914 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:36:35.914 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds
[2026-12-21 22:36:35.915 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework
[2026-12-21 22:36:35.915 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src
[2026-12-21 22:36:35.915 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main
[2026-12-21 22:36:35.915 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java
[2026-12-21 22:36:35.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org
[2026-12-21 22:36:35.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache
[2026-12-21 22:36:35.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop
[2026-12-21 22:36:35.916 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds
[2026-12-21 22:36:35.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:35.917 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache (1 files)
[2026-12-21 22:36:35.918 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java/org (1 files)
[2026-12-21 22:36:35.919 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main/java (1 files)
[2026-12-21 22:36:35.919 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/main (1 files)
[2026-12-21 22:36:35.919 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test
[2026-12-21 22:36:35.919 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java
[2026-12-21 22:36:35.919 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org
[2026-12-21 22:36:35.920 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache
[2026-12-21 22:36:35.920 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop
[2026-12-21 22:36:35.920 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds
[2026-12-21 22:36:35.920 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:35.921 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 22:36:35.921 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 22:36:35.921 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:35.921 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java/org (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test/java (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src/test (1 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework/src (2 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds/framework (2 files)
[2026-12-21 22:36:35.922 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-hdds (2 files)
[2026-12-21 22:36:35.923 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone
[2026-12-21 22:36:35.923 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin
[2026-12-21 22:36:35.923 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src
[2026-12-21 22:36:35.923 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main
[2026-12-21 22:36:35.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java
[2026-12-21 22:36:35.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org
[2026-12-21 22:36:35.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache
[2026-12-21 22:36:35.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop
[2026-12-21 22:36:35.924 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds
[2026-12-21 22:36:35.925 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:35.925 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 22:36:35.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 22:36:35.925 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main/java (1 files)
[2026-12-21 22:36:35.926 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src/main (1 files)
[2026-12-21 22:36:35.927 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin/src (1 files)
[2026-12-21 22:36:35.927 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/cli-admin (1 files)
[2026-12-21 22:36:35.927 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist
[2026-12-21 22:36:35.927 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src
[2026-12-21 22:36:35.929 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main
[2026-12-21 22:36:35.929 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main/smoketest
[2026-12-21 22:36:35.929 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main/smoketest/admincli
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main/smoketest/admincli (0 files)
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main/smoketest (0 files)
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src/main (0 files)
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist/src (0 files)
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone/dist (0 files)
[2026-12-21 22:36:35.930 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/hadoop-ozone (1 files)
[2026-12-21 22:36:35.931 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (3 files)
[2026-12-21 22:36:35.933 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:36:37.387 Main.java:425] processFiles: end
[2026-12-21 22:36:37.387 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:36:37.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds
[2026-12-21 22:36:37.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework
[2026-12-21 22:36:37.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src
[2026-12-21 22:36:37.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main
[2026-12-21 22:36:37.388 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java
[2026-12-21 22:36:37.389 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org
[2026-12-21 22:36:37.389 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache
[2026-12-21 22:36:37.392 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop
[2026-12-21 22:36:37.392 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds
[2026-12-21 22:36:37.392 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:37.393 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java/org (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main/java (1 files)
[2026-12-21 22:36:37.393 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/main (1 files)
[2026-12-21 22:36:37.394 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test
[2026-12-21 22:36:37.394 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java
[2026-12-21 22:36:37.395 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org
[2026-12-21 22:36:37.395 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache
[2026-12-21 22:36:37.395 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop
[2026-12-21 22:36:37.395 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds
[2026-12-21 22:36:37.396 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:37.396 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 22:36:37.396 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 22:36:37.396 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:37.396 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:37.396 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:37.396 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache (1 files)
[2026-12-21 22:36:37.397 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java/org (1 files)
[2026-12-21 22:36:37.397 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test/java (1 files)
[2026-12-21 22:36:37.397 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src/test (1 files)
[2026-12-21 22:36:37.399 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework/src (2 files)
[2026-12-21 22:36:37.399 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds/framework (2 files)
[2026-12-21 22:36:37.399 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-hdds (2 files)
[2026-12-21 22:36:37.399 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone
[2026-12-21 22:36:37.399 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin
[2026-12-21 22:36:37.399 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src
[2026-12-21 22:36:37.400 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main
[2026-12-21 22:36:37.400 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java
[2026-12-21 22:36:37.400 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org
[2026-12-21 22:36:37.400 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache
[2026-12-21 22:36:37.400 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop
[2026-12-21 22:36:37.401 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds
[2026-12-21 22:36:37.403 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:37.404 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 22:36:37.404 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 22:36:37.404 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main/java (1 files)
[2026-12-21 22:36:37.405 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/main (1 files)
[2026-12-21 22:36:37.405 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test
[2026-12-21 22:36:37.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java
[2026-12-21 22:36:37.406 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org
[2026-12-21 22:36:37.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache
[2026-12-21 22:36:37.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop
[2026-12-21 22:36:37.408 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds
[2026-12-21 22:36:37.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 22:36:37.409 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache (1 files)
[2026-12-21 22:36:37.409 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org (1 files)
[2026-12-21 22:36:37.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test/java (1 files)
[2026-12-21 22:36:37.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src/test (1 files)
[2026-12-21 22:36:37.410 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin/src (2 files)
[2026-12-21 22:36:37.413 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/cli-admin (2 files)
[2026-12-21 22:36:37.413 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist
[2026-12-21 22:36:37.413 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src
[2026-12-21 22:36:37.413 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main
[2026-12-21 22:36:37.414 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main/smoketest
[2026-12-21 22:36:37.414 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main/smoketest/admincli
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main/smoketest/admincli (0 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main/smoketest (0 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src/main (0 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist/src (0 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone/dist (0 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/hadoop-ozone (2 files)
[2026-12-21 22:36:37.414 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (4 files)
[2026-12-21 22:36:37.415 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:36:37.792 Main.java:425] processFiles: end
[2026-12-21 22:36:37.793 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.794 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:37.794 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.796 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:37.796 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.796 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:37.796 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.796 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:37.797 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.797 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:37.797 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:37.798 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:38.326 Main.java:223] executeScript: start - Shell
[2026-12-21 22:36:38.994 Main.java:255] executeScript: end - Shell
[2026-12-21 22:36:38.995 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:36:39.560] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:36:39.561] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.577] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.592] [novel_components.py:39] parse_diff_file_novels END count=758
[Python] [2026-12-21 22:36:39.606] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=1 novel_ids=758
[Python] [2026-12-21 22:36:39.608] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.635] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.649] [novel_components.py:39] parse_diff_file_novels END count=758
[Python] [2026-12-21 22:36:39.675] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=27 novel_ids=758
[Python] [2026-12-21 22:36:39.677] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.690] [novel_components.py:39] parse_diff_file_novels END count=758
[Python] [2026-12-21 22:36:39.691] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:36:39.699] [novel_components.py:63] parse_diff_file_unchangeds END count=3788
[Python] [2026-12-21 22:36:39.743] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:36:39.744] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=30 lhs=2
[Python] [2026-12-21 22:36:39.744] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:36:39.757] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:36:39.757] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:36:39.757] [novel_components.py:1094] unmatched_sinks END count=32
[Python] [2026-12-21 22:36:39.757] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:36:39.819] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=28
[Python] [2026-12-21 22:36:39.819] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:36:39.822] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=28
[Python] [2026-12-21 22:36:39.822] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:36:39.822] [novel_components.py:1103] after __main__ body
[2026-12-21 22:36:39.859 Main.java:255] executeScript: end - Python
[2026-12-21 22:36:39.860 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:36:39.913 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:36:39.914 Main.java:177] main: end
```

<a id="run-10"></a>

### 10/20 · apache/pinot

**Status: done**

| | |
|---|---|
| before | `1f17ab0ede12e2703e4a037837d4c641c4756d11` |
| after | [`5e05b9cf062e1ae04aac65bc8f7a594f37709810`](https://github.com/apache/pinot/commit/5e05b9cf062e1ae04aac65bc8f7a594f37709810) |
| rc | mat `0` · mvn `0` |
| time | mat 454 ms · mvn 55488 ms |
| trace lines | 321 |

```text
[2026-12-21 22:36:47.552 Main.java:71] main: start
[2026-12-21 22:36:47.556 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:36:47.556 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common
[2026-12-21 22:36:47.556 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src
[2026-12-21 22:36:47.557 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main
[2026-12-21 22:36:47.557 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java
[2026-12-21 22:36:47.557 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org
[2026-12-21 22:36:47.558 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache
[2026-12-21 22:36:47.558 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot
[2026-12-21 22:36:47.558 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common
[2026-12-21 22:36:47.558 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils
[2026-12-21 22:36:47.559 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http
[2026-12-21 22:36:47.559 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http (1 files)
[2026-12-21 22:36:47.559 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org/apache (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java/org (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main/java (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src/main (1 files)
[2026-12-21 22:36:47.560 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common/src (1 files)
[2026-12-21 22:36:47.561 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-common (1 files)
[2026-12-21 22:36:47.561 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller
[2026-12-21 22:36:47.561 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src
[2026-12-21 22:36:47.561 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main
[2026-12-21 22:36:47.561 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java
[2026-12-21 22:36:47.562 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org
[2026-12-21 22:36:47.562 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache
[2026-12-21 22:36:47.562 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot
[2026-12-21 22:36:47.563 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller
[2026-12-21 22:36:47.563 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix
[2026-12-21 22:36:47.563 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core
[2026-12-21 22:36:47.563 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core (1 files)
[2026-12-21 22:36:47.564 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix (1 files)
[2026-12-21 22:36:47.564 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller (2 files)
[2026-12-21 22:36:47.564 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache/pinot (2 files)
[2026-12-21 22:36:47.565 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org/apache (2 files)
[2026-12-21 22:36:47.565 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java/org (2 files)
[2026-12-21 22:36:47.565 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main/java (2 files)
[2026-12-21 22:36:47.565 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/main (2 files)
[2026-12-21 22:36:47.565 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test
[2026-12-21 22:36:47.566 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java
[2026-12-21 22:36:47.566 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org
[2026-12-21 22:36:47.566 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache
[2026-12-21 22:36:47.567 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache/pinot
[2026-12-21 22:36:47.567 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache/pinot/controller
[2026-12-21 22:36:47.567 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache/pinot/controller (1 files)
[2026-12-21 22:36:47.567 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache/pinot (1 files)
[2026-12-21 22:36:47.567 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org/apache (1 files)
[2026-12-21 22:36:47.568 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java/org (1 files)
[2026-12-21 22:36:47.568 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test/java (1 files)
[2026-12-21 22:36:47.568 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src/test (1 files)
[2026-12-21 22:36:47.568 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller/src (3 files)
[2026-12-21 22:36:47.569 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-controller (3 files)
[2026-12-21 22:36:47.570 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core
[2026-12-21 22:36:47.570 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src
[2026-12-21 22:36:47.571 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main
[2026-12-21 22:36:47.571 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java
[2026-12-21 22:36:47.571 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org
[2026-12-21 22:36:47.571 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache
[2026-12-21 22:36:47.571 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot
[2026-12-21 22:36:47.572 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core
[2026-12-21 22:36:47.574 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core/common
[2026-12-21 22:36:47.574 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core/common (1 files)
[2026-12-21 22:36:47.574 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core (1 files)
[2026-12-21 22:36:47.575 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:47.575 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org/apache (1 files)
[2026-12-21 22:36:47.575 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java/org (1 files)
[2026-12-21 22:36:47.575 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main/java (1 files)
[2026-12-21 22:36:47.575 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src/main (1 files)
[2026-12-21 22:36:47.576 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core/src (1 files)
[2026-12-21 22:36:47.578 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-core (1 files)
[2026-12-21 22:36:47.578 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion
[2026-12-21 22:36:47.578 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src
[2026-12-21 22:36:47.579 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main
[2026-12-21 22:36:47.579 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java
[2026-12-21 22:36:47.579 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org
[2026-12-21 22:36:47.579 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache
[2026-12-21 22:36:47.579 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache/pinot
[2026-12-21 22:36:47.580 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache/pinot/minion
[2026-12-21 22:36:47.581 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache/pinot/minion (1 files)
[2026-12-21 22:36:47.581 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:47.582 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org/apache (1 files)
[2026-12-21 22:36:47.582 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java/org (1 files)
[2026-12-21 22:36:47.582 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main/java (1 files)
[2026-12-21 22:36:47.582 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/main (1 files)
[2026-12-21 22:36:47.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test
[2026-12-21 22:36:47.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java
[2026-12-21 22:36:47.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org
[2026-12-21 22:36:47.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache
[2026-12-21 22:36:47.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache/pinot
[2026-12-21 22:36:47.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache/pinot/minion
[2026-12-21 22:36:47.586 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache/pinot/minion (1 files)
[2026-12-21 22:36:47.586 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache/pinot (1 files)
[2026-12-21 22:36:47.586 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org/apache (1 files)
[2026-12-21 22:36:47.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java/org (1 files)
[2026-12-21 22:36:47.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test/java (1 files)
[2026-12-21 22:36:47.588 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src/test (1 files)
[2026-12-21 22:36:47.588 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion/src (2 files)
[2026-12-21 22:36:47.589 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-minion (2 files)
[2026-12-21 22:36:47.589 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins
[2026-12-21 22:36:47.589 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks
[2026-12-21 22:36:47.589 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks
[2026-12-21 22:36:47.589 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src
[2026-12-21 22:36:47.590 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main
[2026-12-21 22:36:47.590 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java
[2026-12-21 22:36:47.591 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org
[2026-12-21 22:36:47.592 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache
[2026-12-21 22:36:47.592 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot
[2026-12-21 22:36:47.592 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin
[2026-12-21 22:36:47.592 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion
[2026-12-21 22:36:47.593 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks (2 files)
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion (2 files)
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin (2 files)
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot (2 files)
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache (2 files)
[2026-12-21 22:36:47.595 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org (2 files)
[2026-12-21 22:36:47.596 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java (2 files)
[2026-12-21 22:36:47.596 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main (2 files)
[2026-12-21 22:36:47.596 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src (2 files)
[2026-12-21 22:36:47.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks (2 files)
[2026-12-21 22:36:47.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins/pinot-minion-tasks (2 files)
[2026-12-21 22:36:47.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/pinot-plugins (2 files)
[2026-12-21 22:36:47.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (9 files)
[2026-12-21 22:36:47.603 Main.java:321] processFiles: start (files=9, startUniqueId=1)
[2026-12-21 22:36:51.939 Main.java:425] processFiles: end
[2026-12-21 22:36:51.940 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:36:51.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common
[2026-12-21 22:36:51.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src
[2026-12-21 22:36:51.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main
[2026-12-21 22:36:51.942 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java
[2026-12-21 22:36:51.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org
[2026-12-21 22:36:51.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache
[2026-12-21 22:36:51.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot
[2026-12-21 22:36:51.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common
[2026-12-21 22:36:51.943 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils
[2026-12-21 22:36:51.944 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http
[2026-12-21 22:36:51.944 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http (1 files)
[2026-12-21 22:36:51.944 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org/apache (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java/org (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main/java (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src/main (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common/src (1 files)
[2026-12-21 22:36:51.945 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-common (1 files)
[2026-12-21 22:36:51.945 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller
[2026-12-21 22:36:51.946 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src
[2026-12-21 22:36:51.946 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main
[2026-12-21 22:36:51.946 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java
[2026-12-21 22:36:51.946 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org
[2026-12-21 22:36:51.946 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache
[2026-12-21 22:36:51.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot
[2026-12-21 22:36:51.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller
[2026-12-21 22:36:51.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix
[2026-12-21 22:36:51.947 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core (1 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix (1 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller (2 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache/pinot (2 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org/apache (2 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java/org (2 files)
[2026-12-21 22:36:51.948 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main/java (2 files)
[2026-12-21 22:36:51.949 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/main (2 files)
[2026-12-21 22:36:51.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test
[2026-12-21 22:36:51.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java
[2026-12-21 22:36:51.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org
[2026-12-21 22:36:51.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache
[2026-12-21 22:36:51.949 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache/pinot
[2026-12-21 22:36:51.950 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache/pinot/controller
[2026-12-21 22:36:51.950 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache/pinot/controller (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache/pinot (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org/apache (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java/org (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test/java (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src/test (1 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller/src (3 files)
[2026-12-21 22:36:51.951 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-controller (3 files)
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org
[2026-12-21 22:36:51.952 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache
[2026-12-21 22:36:51.953 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot
[2026-12-21 22:36:51.953 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core
[2026-12-21 22:36:51.953 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core/common
[2026-12-21 22:36:51.953 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core/common (1 files)
[2026-12-21 22:36:51.954 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org/apache (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java/org (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main/java (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src/main (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core/src (1 files)
[2026-12-21 22:36:51.955 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-core (1 files)
[2026-12-21 22:36:51.956 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion
[2026-12-21 22:36:51.956 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src
[2026-12-21 22:36:51.956 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main
[2026-12-21 22:36:51.956 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java
[2026-12-21 22:36:51.956 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org
[2026-12-21 22:36:51.957 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache
[2026-12-21 22:36:51.957 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache/pinot
[2026-12-21 22:36:51.957 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache/pinot/minion
[2026-12-21 22:36:51.957 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache/pinot/minion (1 files)
[2026-12-21 22:36:51.957 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache/pinot (1 files)
[2026-12-21 22:36:51.957 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org/apache (1 files)
[2026-12-21 22:36:51.957 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java/org (1 files)
[2026-12-21 22:36:51.957 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main/java (1 files)
[2026-12-21 22:36:51.958 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/main (1 files)
[2026-12-21 22:36:51.958 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test
[2026-12-21 22:36:51.958 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java
[2026-12-21 22:36:51.958 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org
[2026-12-21 22:36:51.958 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache
[2026-12-21 22:36:51.958 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache/pinot
[2026-12-21 22:36:51.959 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache/pinot/minion
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache/pinot/minion (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache/pinot (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org/apache (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java/org (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test/java (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src/test (1 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion/src (2 files)
[2026-12-21 22:36:51.959 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-minion (2 files)
[2026-12-21 22:36:51.960 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins
[2026-12-21 22:36:51.960 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks
[2026-12-21 22:36:51.960 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks
[2026-12-21 22:36:51.961 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src
[2026-12-21 22:36:51.961 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main
[2026-12-21 22:36:51.961 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java
[2026-12-21 22:36:51.961 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org
[2026-12-21 22:36:51.962 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache
[2026-12-21 22:36:51.962 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot
[2026-12-21 22:36:51.962 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin
[2026-12-21 22:36:51.962 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion
[2026-12-21 22:36:51.962 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks (2 files)
[2026-12-21 22:36:51.963 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins/pinot-minion-tasks (2 files)
[2026-12-21 22:36:51.964 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/pinot-plugins (2 files)
[2026-12-21 22:36:51.964 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (9 files)
[2026-12-21 22:36:51.964 Main.java:321] processFiles: start (files=9, startUniqueId=1)
[2026-12-21 22:36:54.115 Main.java:425] processFiles: end
[2026-12-21 22:36:54.124 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.130 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.131 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.132 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.132 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.138 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.138 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.143 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.143 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.157 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.157 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.171 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.172 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.172 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.172 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.173 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.173 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.174 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.174 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.175 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.175 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.175 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.175 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.175 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.175 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.176 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.176 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.176 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.176 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.178 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.178 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.179 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.179 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.180 Main.java:476] assignDFSIds: end
[2026-12-21 22:36:54.180 Main.java:435] assignDFSIds: start
[2026-12-21 22:36:54.181 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:01.098 Main.java:223] executeScript: start - Shell
[2026-12-21 22:37:26.618 Main.java:255] executeScript: end - Shell
[2026-12-21 22:37:26.619 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:37:27.390] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:37:27.390] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:28.689] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:29.042] [novel_components.py:39] parse_diff_file_novels END count=563
[Python] [2026-12-21 22:37:29.474] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=563
[Python] [2026-12-21 22:37:29.534] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:30.645] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:30.968] [novel_components.py:39] parse_diff_file_novels END count=563
[Python] [2026-12-21 22:37:31.460] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=23 novel_ids=563
[Python] [2026-12-21 22:37:31.525] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:31.852] [novel_components.py:39] parse_diff_file_novels END count=563
[Python] [2026-12-21 22:37:31.852] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:37:32.023] [novel_components.py:63] parse_diff_file_unchangeds END count=96289
[Python] [2026-12-21 22:37:34.344] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:37:34.344] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=37 lhs=0
[Python] [2026-12-21 22:37:34.344] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:37:34.799] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:37:34.799] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:37:34.799] [novel_components.py:1094] unmatched_sinks END count=37
[Python] [2026-12-21 22:37:34.799] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:37:35.661] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=23
[Python] [2026-12-21 22:37:35.662] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:37:35.665] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=23
[Python] [2026-12-21 22:37:35.665] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:37:35.665] [novel_components.py:1103] after __main__ body
[2026-12-21 22:37:36.022 Main.java:255] executeScript: end - Python
[2026-12-21 22:37:36.023 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:37:36.143 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:37:36.144 Main.java:177] main: end
```

<a id="run-11"></a>

### 11/20 · apache/pulsar

**Status: done**

| | |
|---|---|
| before | `89f11e6a099c12316a74b592184238377a76a219` |
| after | [`d6210341fba51b347d0fc2b727092b3597db10ac`](https://github.com/apache/pulsar/commit/d6210341fba51b347d0fc2b727092b3597db10ac) |
| rc | mat `0` · mvn `0` |
| time | mat 521 ms · mvn 29921 ms |
| trace lines | 137 |

```text
[2026-12-21 22:37:46.336 Main.java:71] main: start
[2026-12-21 22:37:46.341 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:37:46.343 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage
[2026-12-21 22:37:46.343 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud
[2026-12-21 22:37:46.344 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src
[2026-12-21 22:37:46.344 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main
[2026-12-21 22:37:46.344 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java
[2026-12-21 22:37:46.344 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org
[2026-12-21 22:37:46.345 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache
[2026-12-21 22:37:46.347 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper
[2026-12-21 22:37:46.347 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger
[2026-12-21 22:37:46.347 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 22:37:46.348 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 22:37:46.348 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 22:37:46.349 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (2 files)
[2026-12-21 22:37:46.349 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud (2 files)
[2026-12-21 22:37:46.349 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload (2 files)
[2026-12-21 22:37:46.350 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger (2 files)
[2026-12-21 22:37:46.350 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper (2 files)
[2026-12-21 22:37:46.350 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache (2 files)
[2026-12-21 22:37:46.351 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java/org (2 files)
[2026-12-21 22:37:46.351 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main/java (2 files)
[2026-12-21 22:37:46.351 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/main (2 files)
[2026-12-21 22:37:46.351 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test
[2026-12-21 22:37:46.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java
[2026-12-21 22:37:46.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org
[2026-12-21 22:37:46.352 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache
[2026-12-21 22:37:46.353 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper
[2026-12-21 22:37:46.353 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger
[2026-12-21 22:37:46.353 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 22:37:46.353 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 22:37:46.354 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 22:37:46.354 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (1 files)
[2026-12-21 22:37:46.354 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud (1 files)
[2026-12-21 22:37:46.354 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload (1 files)
[2026-12-21 22:37:46.355 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger (1 files)
[2026-12-21 22:37:46.355 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper (1 files)
[2026-12-21 22:37:46.356 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache (1 files)
[2026-12-21 22:37:46.356 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java/org (1 files)
[2026-12-21 22:37:46.356 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test/java (1 files)
[2026-12-21 22:37:46.356 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src/test (1 files)
[2026-12-21 22:37:46.357 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud/src (3 files)
[2026-12-21 22:37:46.357 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage/jcloud (3 files)
[2026-12-21 22:37:46.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tiered-storage (3 files)
[2026-12-21 22:37:46.358 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (3 files)
[2026-12-21 22:37:46.362 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:37:48.593 Main.java:425] processFiles: end
[2026-12-21 22:37:48.593 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:37:48.593 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage
[2026-12-21 22:37:48.593 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud
[2026-12-21 22:37:48.594 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src
[2026-12-21 22:37:48.595 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main
[2026-12-21 22:37:48.595 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java
[2026-12-21 22:37:48.595 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org
[2026-12-21 22:37:48.595 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache
[2026-12-21 22:37:48.595 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper
[2026-12-21 22:37:48.596 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger
[2026-12-21 22:37:48.596 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 22:37:48.597 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 22:37:48.597 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 22:37:48.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (2 files)
[2026-12-21 22:37:48.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud (2 files)
[2026-12-21 22:37:48.597 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java/org (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main/java (2 files)
[2026-12-21 22:37:48.598 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/main (2 files)
[2026-12-21 22:37:48.598 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test
[2026-12-21 22:37:48.599 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java
[2026-12-21 22:37:48.601 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org
[2026-12-21 22:37:48.601 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache
[2026-12-21 22:37:48.601 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper
[2026-12-21 22:37:48.601 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger
[2026-12-21 22:37:48.602 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 22:37:48.602 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 22:37:48.602 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 22:37:48.602 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (1 files)
[2026-12-21 22:37:48.602 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud (1 files)
[2026-12-21 22:37:48.602 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload (1 files)
[2026-12-21 22:37:48.602 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger (1 files)
[2026-12-21 22:37:48.602 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper (1 files)
[2026-12-21 22:37:48.603 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache (1 files)
[2026-12-21 22:37:48.603 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java/org (1 files)
[2026-12-21 22:37:48.603 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test/java (1 files)
[2026-12-21 22:37:48.604 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src/test (1 files)
[2026-12-21 22:37:48.605 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud/src (3 files)
[2026-12-21 22:37:48.605 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage/jcloud (3 files)
[2026-12-21 22:37:48.605 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tiered-storage (3 files)
[2026-12-21 22:37:48.605 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (3 files)
[2026-12-21 22:37:48.605 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:37:49.431 Main.java:425] processFiles: end
[2026-12-21 22:37:49.431 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.436 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:49.436 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.438 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:49.438 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.438 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:49.439 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.439 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:49.439 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.440 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:49.440 Main.java:435] assignDFSIds: start
[2026-12-21 22:37:49.441 Main.java:476] assignDFSIds: end
[2026-12-21 22:37:50.677 Main.java:223] executeScript: start - Shell
[2026-12-21 22:38:07.264 Main.java:255] executeScript: end - Shell
[2026-12-21 22:38:07.266 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:38:07.935] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:38:07.935] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:07.980] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:08.003] [novel_components.py:39] parse_diff_file_novels END count=511
[Python] [2026-12-21 22:38:08.036] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=511
[Python] [2026-12-21 22:38:08.038] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:08.092] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:08.116] [novel_components.py:39] parse_diff_file_novels END count=511
[Python] [2026-12-21 22:38:08.166] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=21 novel_ids=511
[Python] [2026-12-21 22:38:08.172] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:08.194] [novel_components.py:39] parse_diff_file_novels END count=511
[Python] [2026-12-21 22:38:08.194] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:08.207] [novel_components.py:63] parse_diff_file_unchangeds END count=6622
[Python] [2026-12-21 22:38:08.306] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:38:08.306] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=30 lhs=0
[Python] [2026-12-21 22:38:08.306] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:38:08.320] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:38:08.320] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:38:08.320] [novel_components.py:1094] unmatched_sinks END count=30
[Python] [2026-12-21 22:38:08.320] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:38:08.359] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=21
[Python] [2026-12-21 22:38:08.359] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:38:08.362] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=21
[Python] [2026-12-21 22:38:08.362] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:38:08.362] [novel_components.py:1103] after __main__ body
[2026-12-21 22:38:08.428 Main.java:255] executeScript: end - Python
[2026-12-21 22:38:08.428 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:38:08.486 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:38:08.486 Main.java:177] main: end
```

<a id="run-12"></a>

### 12/20 · apache/solr

**Status: done**

| | |
|---|---|
| before | `349ae05388ab77d469c2b4f25e884f44b57950ae` |
| after | [`cc8b89afb72417db4134bbdb3e92a9f523d58af3`](https://github.com/apache/solr/commit/cc8b89afb72417db4134bbdb3e92a9f523d58af3) |
| rc | mat `0` · mvn `0` |
| time | mat 547 ms · mvn 10676 ms |
| trace lines | 101 |

```text
[2026-12-21 22:38:16.425 Main.java:71] main: start
[2026-12-21 22:38:16.429 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:38:16.430 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr
[2026-12-21 22:38:16.430 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core
[2026-12-21 22:38:16.431 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src
[2026-12-21 22:38:16.431 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java
[2026-12-21 22:38:16.431 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org
[2026-12-21 22:38:16.431 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache
[2026-12-21 22:38:16.432 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache/solr
[2026-12-21 22:38:16.432 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache/solr/search
[2026-12-21 22:38:16.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache/solr/search (1 files)
[2026-12-21 22:38:16.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache/solr (1 files)
[2026-12-21 22:38:16.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org/apache (1 files)
[2026-12-21 22:38:16.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java/org (1 files)
[2026-12-21 22:38:16.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/java (1 files)
[2026-12-21 22:38:16.434 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test
[2026-12-21 22:38:16.434 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org
[2026-12-21 22:38:16.434 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache
[2026-12-21 22:38:16.434 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache/solr
[2026-12-21 22:38:16.435 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache/solr/search
[2026-12-21 22:38:16.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache/solr/search (1 files)
[2026-12-21 22:38:16.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache/solr (1 files)
[2026-12-21 22:38:16.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org/apache (1 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test/org (1 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src/test (1 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core/src (2 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr/core (2 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/solr (2 files)
[2026-12-21 22:38:16.436 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:38:16.440 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:38:18.014 Main.java:425] processFiles: end
[2026-12-21 22:38:18.016 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:38:18.017 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr
[2026-12-21 22:38:18.017 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core
[2026-12-21 22:38:18.017 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src
[2026-12-21 22:38:18.017 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java
[2026-12-21 22:38:18.017 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org
[2026-12-21 22:38:18.018 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache
[2026-12-21 22:38:18.018 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache/solr
[2026-12-21 22:38:18.018 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache/solr/search
[2026-12-21 22:38:18.018 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache/solr/search (1 files)
[2026-12-21 22:38:18.019 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache/solr (1 files)
[2026-12-21 22:38:18.021 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org/apache (1 files)
[2026-12-21 22:38:18.021 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java/org (1 files)
[2026-12-21 22:38:18.021 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/java (1 files)
[2026-12-21 22:38:18.021 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test
[2026-12-21 22:38:18.022 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org
[2026-12-21 22:38:18.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache
[2026-12-21 22:38:18.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache/solr
[2026-12-21 22:38:18.024 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache/solr/search
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache/solr/search (1 files)
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache/solr (1 files)
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org/apache (1 files)
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test/org (1 files)
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src/test (1 files)
[2026-12-21 22:38:18.025 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core/src (2 files)
[2026-12-21 22:38:18.026 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr/core (2 files)
[2026-12-21 22:38:18.026 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/solr (2 files)
[2026-12-21 22:38:18.028 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:38:18.028 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:38:18.325 Main.java:425] processFiles: end
[2026-12-21 22:38:18.325 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:18.329 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:18.329 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:18.330 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:18.331 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:18.333 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:18.333 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:18.334 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:18.841 Main.java:223] executeScript: start - Shell
[2026-12-21 22:38:19.290 Main.java:255] executeScript: end - Shell
[2026-12-21 22:38:19.290 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:38:19.920] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:38:19.921] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:19.939] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:19.954] [novel_components.py:39] parse_diff_file_novels END count=605
[Python] [2026-12-21 22:38:19.977] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=3 novel_ids=605
[Python] [2026-12-21 22:38:19.979] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:20.002] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:20.018] [novel_components.py:39] parse_diff_file_novels END count=605
[Python] [2026-12-21 22:38:20.040] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=5 novel_ids=605
[Python] [2026-12-21 22:38:20.042] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:20.058] [novel_components.py:39] parse_diff_file_novels END count=605
[Python] [2026-12-21 22:38:20.059] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:20.067] [novel_components.py:63] parse_diff_file_unchangeds END count=4380
[Python] [2026-12-21 22:38:20.105] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:38:20.106] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=5 lhs=4
[Python] [2026-12-21 22:38:20.106] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:38:20.108] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:38:20.108] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:38:20.108] [novel_components.py:1094] unmatched_sinks END count=9
[Python] [2026-12-21 22:38:20.108] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:38:20.118] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=8
[Python] [2026-12-21 22:38:20.119] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:38:20.120] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=8
[Python] [2026-12-21 22:38:20.120] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:38:20.120] [novel_components.py:1103] after __main__ body
[2026-12-21 22:38:20.161 Main.java:255] executeScript: end - Python
[2026-12-21 22:38:20.162 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:38:20.212 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:38:20.213 Main.java:177] main: end
```

<a id="run-13"></a>

### 13/20 · apache/tika

**Status: partial (no diff_components)**

| | |
|---|---|
| before | `6ef8f501b1610fcb36d275332d2337e3113de74d` |
| after | [`94578a2010df0d1be6bf9695c6171ac06aa1e941`](https://github.com/apache/tika/commit/94578a2010df0d1be6bf9695c6171ac06aa1e941) |
| rc | mat `0` · mvn `0` |
| time | mat 522 ms · mvn 18208 ms |
| trace lines | 124 |

```text
[2026-12-21 22:38:28.212 Main.java:71] main: start
[2026-12-21 22:38:28.218 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:38:28.220 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes
[2026-12-21 22:38:28.220 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core
[2026-12-21 22:38:28.220 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src
[2026-12-21 22:38:28.220 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main
[2026-12-21 22:38:28.221 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java
[2026-12-21 22:38:28.221 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org
[2026-12-21 22:38:28.221 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache
[2026-12-21 22:38:28.221 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika
[2026-12-21 22:38:28.222 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes
[2026-12-21 22:38:28.222 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core
[2026-12-21 22:38:28.223 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 22:38:28.223 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes (2 files)
[2026-12-21 22:38:28.223 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main/java (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src/main (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core/src (2 files)
[2026-12-21 22:38:28.224 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-core (2 files)
[2026-12-21 22:38:28.225 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests
[2026-12-21 22:38:28.225 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src
[2026-12-21 22:38:28.225 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test
[2026-12-21 22:38:28.226 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java
[2026-12-21 22:38:28.226 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org
[2026-12-21 22:38:28.226 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache
[2026-12-21 22:38:28.226 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika
[2026-12-21 22:38:28.227 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes
[2026-12-21 22:38:28.227 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core
[2026-12-21 22:38:28.227 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 22:38:28.227 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes (2 files)
[2026-12-21 22:38:28.228 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika (2 files)
[2026-12-21 22:38:28.228 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache (2 files)
[2026-12-21 22:38:28.228 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org (2 files)
[2026-12-21 22:38:28.228 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java (2 files)
[2026-12-21 22:38:28.228 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test (2 files)
[2026-12-21 22:38:28.229 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests/src (2 files)
[2026-12-21 22:38:28.229 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes/tika-pipes-integration-tests (2 files)
[2026-12-21 22:38:28.229 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/tika-pipes (4 files)
[2026-12-21 22:38:28.229 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (4 files)
[2026-12-21 22:38:28.232 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:38:31.147 Main.java:425] processFiles: end
[2026-12-21 22:38:31.147 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:38:31.147 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes
[2026-12-21 22:38:31.148 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core
[2026-12-21 22:38:31.148 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src
[2026-12-21 22:38:31.149 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main
[2026-12-21 22:38:31.149 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java
[2026-12-21 22:38:31.149 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org
[2026-12-21 22:38:31.149 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache
[2026-12-21 22:38:31.150 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika
[2026-12-21 22:38:31.150 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes
[2026-12-21 22:38:31.150 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes (2 files)
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika (2 files)
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache (2 files)
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org (2 files)
[2026-12-21 22:38:31.151 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main/java (2 files)
[2026-12-21 22:38:31.152 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src/main (2 files)
[2026-12-21 22:38:31.152 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core/src (2 files)
[2026-12-21 22:38:31.152 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-core (2 files)
[2026-12-21 22:38:31.152 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests
[2026-12-21 22:38:31.152 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src
[2026-12-21 22:38:31.152 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test
[2026-12-21 22:38:31.152 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java
[2026-12-21 22:38:31.153 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org
[2026-12-21 22:38:31.154 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache
[2026-12-21 22:38:31.154 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika
[2026-12-21 22:38:31.154 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes
[2026-12-21 22:38:31.154 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core
[2026-12-21 22:38:31.154 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 22:38:31.154 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests/src (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes/tika-pipes-integration-tests (2 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/tika-pipes (4 files)
[2026-12-21 22:38:31.155 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (4 files)
[2026-12-21 22:38:31.156 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:38:32.049 Main.java:425] processFiles: end
[2026-12-21 22:38:32.051 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.057 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.057 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.059 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.059 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.061 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.061 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.063 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.063 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.066 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.067 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.071 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.071 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.073 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:32.073 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:32.075 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:34.636 Main.java:223] executeScript: start - Shell
[2026-12-21 22:38:36.870 Main.java:255] executeScript: end - Shell
[2026-12-21 22:38:36.870 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:38:37.614] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:38:37.614] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:37.810] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:37.926] [novel_components.py:39] parse_diff_file_novels END count=750
[Python] [2026-12-21 22:38:38.062] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=750
[Python] [2026-12-21 22:38:38.078] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:38.252] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:38.391] [novel_components.py:39] parse_diff_file_novels END count=750
[Python] [2026-12-21 22:38:38.531] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=14 novel_ids=750
[Python] [2026-12-21 22:38:38.544] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:38.649] [novel_components.py:39] parse_diff_file_novels END count=750
[Python] [2026-12-21 22:38:38.649] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:38.715] [novel_components.py:63] parse_diff_file_unchangeds END count=28318
[Python] [2026-12-21 22:38:39.128] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:38:39.129] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=16 lhs=0
[Python] [2026-12-21 22:38:39.129] [novel_components.py:1067] unify_comps loop START
[2026-12-21 22:38:39.269 Main.java:255] executeScript: end - Python
[2026-12-21 22:38:39.269 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:38:39.342 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:38:39.343 Main.java:177] main: end
```

<a id="run-14"></a>

### 14/20 · apache/tomcat

**Status: done**

| | |
|---|---|
| before | `07696dd27a27c617058393d2da92110f91e2af44` |
| after | [`864e38e234e7fa634c4b606ef163504d0a87b47a`](https://github.com/apache/tomcat/commit/864e38e234e7fa634c4b606ef163504d0a87b47a) |
| rc | mat `0` · mvn `0` |
| time | mat 564 ms · mvn 10744 ms |
| trace lines | 77 |

```text
[2026-12-21 22:38:48.534 Main.java:71] main: start
[2026-12-21 22:38:48.538 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:38:48.538 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java
[2026-12-21 22:38:48.539 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org
[2026-12-21 22:38:48.539 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org/apache
[2026-12-21 22:38:48.539 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org/apache/coyote
[2026-12-21 22:38:48.540 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org/apache/coyote (1 files)
[2026-12-21 22:38:48.540 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org/apache (1 files)
[2026-12-21 22:38:48.540 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java/org (1 files)
[2026-12-21 22:38:48.540 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/java (1 files)
[2026-12-21 22:38:48.540 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/webapps
[2026-12-21 22:38:48.541 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/webapps/docs
[2026-12-21 22:38:48.541 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/webapps/docs (0 files)
[2026-12-21 22:38:48.541 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/webapps (0 files)
[2026-12-21 22:38:48.541 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (1 files)
[2026-12-21 22:38:48.544 Main.java:321] processFiles: start (files=1, startUniqueId=1)
[2026-12-21 22:38:49.808 Main.java:425] processFiles: end
[2026-12-21 22:38:49.808 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:38:49.809 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java
[2026-12-21 22:38:49.809 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org
[2026-12-21 22:38:49.809 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org/apache
[2026-12-21 22:38:49.809 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org/apache/coyote
[2026-12-21 22:38:49.810 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org/apache/coyote (1 files)
[2026-12-21 22:38:49.810 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org/apache (1 files)
[2026-12-21 22:38:49.810 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java/org (1 files)
[2026-12-21 22:38:49.810 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/java (1 files)
[2026-12-21 22:38:49.810 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test
[2026-12-21 22:38:49.810 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org
[2026-12-21 22:38:49.810 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org/apache
[2026-12-21 22:38:49.810 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org/apache/coyote
[2026-12-21 22:38:49.811 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org/apache/coyote (1 files)
[2026-12-21 22:38:49.811 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org/apache (1 files)
[2026-12-21 22:38:49.811 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/org (1 files)
[2026-12-21 22:38:49.811 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test (1 files)
[2026-12-21 22:38:49.811 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/webapps
[2026-12-21 22:38:49.811 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/webapps/docs
[2026-12-21 22:38:49.812 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/webapps/docs (0 files)
[2026-12-21 22:38:49.812 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/webapps (0 files)
[2026-12-21 22:38:49.812 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:38:49.812 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:38:50.077 Main.java:425] processFiles: end
[2026-12-21 22:38:50.077 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:50.079 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:50.079 Main.java:435] assignDFSIds: start
[2026-12-21 22:38:50.081 Main.java:476] assignDFSIds: end
[2026-12-21 22:38:50.557 Main.java:223] executeScript: start - Shell
[2026-12-21 22:38:50.700 Main.java:255] executeScript: end - Shell
[2026-12-21 22:38:50.701 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:38:51.319] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:38:51.319] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.332] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.343] [novel_components.py:39] parse_diff_file_novels END count=181
[Python] [2026-12-21 22:38:51.353] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=181
[Python] [2026-12-21 22:38:51.353] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.368] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.377] [novel_components.py:39] parse_diff_file_novels END count=181
[Python] [2026-12-21 22:38:51.388] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=1 novel_ids=181
[Python] [2026-12-21 22:38:51.391] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.400] [novel_components.py:39] parse_diff_file_novels END count=181
[Python] [2026-12-21 22:38:51.400] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:38:51.406] [novel_components.py:63] parse_diff_file_unchangeds END count=2738
[Python] [2026-12-21 22:38:51.429] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:38:51.429] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=1 lhs=0
[Python] [2026-12-21 22:38:51.429] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:38:51.430] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:38:51.430] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:38:51.430] [novel_components.py:1094] unmatched_sinks END count=1
[Python] [2026-12-21 22:38:51.430] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:38:51.431] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=1
[Python] [2026-12-21 22:38:51.431] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:38:51.432] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=1
[Python] [2026-12-21 22:38:51.432] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:38:51.432] [novel_components.py:1103] after __main__ body
[2026-12-21 22:38:51.463 Main.java:255] executeScript: end - Python
[2026-12-21 22:38:51.463 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:38:51.513 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:38:51.513 Main.java:177] main: end
```

<a id="run-15"></a>

### 15/20 · jenkinsci/jenkins

**Status: done**

| | |
|---|---|
| before | `845e268813f9588ee59a646b79c75a8f524b1f52` |
| after | [`89bf2a1d7a5a530e9d13804eb314d1cf5b093875`](https://github.com/jenkinsci/jenkins/commit/89bf2a1d7a5a530e9d13804eb314d1cf5b093875) |
| rc | mat `0` · mvn `0` |
| time | mat 488 ms · mvn 12722 ms |
| trace lines | 105 |

```text
[2026-12-21 22:38:59.456 Main.java:71] main: start
[2026-12-21 22:38:59.461 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:38:59.463 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core
[2026-12-21 22:38:59.464 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src
[2026-12-21 22:38:59.464 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main
[2026-12-21 22:38:59.466 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java
[2026-12-21 22:38:59.466 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins
[2026-12-21 22:38:59.466 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins/model
[2026-12-21 22:38:59.467 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins/model/dashboard
[2026-12-21 22:38:59.468 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins/model/dashboard (1 files)
[2026-12-21 22:38:59.468 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins/model (1 files)
[2026-12-21 22:38:59.469 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java/jenkins (1 files)
[2026-12-21 22:38:59.469 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main/java (1 files)
[2026-12-21 22:38:59.469 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src/main (1 files)
[2026-12-21 22:38:59.469 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core/src (1 files)
[2026-12-21 22:38:59.470 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/core (1 files)
[2026-12-21 22:38:59.470 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test
[2026-12-21 22:38:59.470 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src
[2026-12-21 22:38:59.470 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test
[2026-12-21 22:38:59.471 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java
[2026-12-21 22:38:59.471 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins
[2026-12-21 22:38:59.473 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins/model
[2026-12-21 22:38:59.473 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins/model/dashboard
[2026-12-21 22:38:59.473 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins/model/dashboard (1 files)
[2026-12-21 22:38:59.473 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins/model (1 files)
[2026-12-21 22:38:59.473 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java/jenkins (1 files)
[2026-12-21 22:38:59.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test/java (1 files)
[2026-12-21 22:38:59.474 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src/test (1 files)
[2026-12-21 22:38:59.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test/src (1 files)
[2026-12-21 22:38:59.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/test (1 files)
[2026-12-21 22:38:59.475 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:38:59.479 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:39:01.582 Main.java:425] processFiles: end
[2026-12-21 22:39:01.582 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:39:01.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core
[2026-12-21 22:39:01.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src
[2026-12-21 22:39:01.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main
[2026-12-21 22:39:01.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java
[2026-12-21 22:39:01.583 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins
[2026-12-21 22:39:01.584 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins/model
[2026-12-21 22:39:01.584 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins/model/dashboard
[2026-12-21 22:39:01.584 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins/model/dashboard (1 files)
[2026-12-21 22:39:01.584 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins/model (1 files)
[2026-12-21 22:39:01.584 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java/jenkins (1 files)
[2026-12-21 22:39:01.584 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main/java (1 files)
[2026-12-21 22:39:01.585 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src/main (1 files)
[2026-12-21 22:39:01.585 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core/src (1 files)
[2026-12-21 22:39:01.585 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/core (1 files)
[2026-12-21 22:39:01.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test
[2026-12-21 22:39:01.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src
[2026-12-21 22:39:01.585 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test
[2026-12-21 22:39:01.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java
[2026-12-21 22:39:01.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins
[2026-12-21 22:39:01.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins/model
[2026-12-21 22:39:01.586 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins/model/dashboard
[2026-12-21 22:39:01.586 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins/model/dashboard (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins/model (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java/jenkins (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test/java (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src/test (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test/src (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/test (1 files)
[2026-12-21 22:39:01.587 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:39:01.587 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:39:02.072 Main.java:425] processFiles: end
[2026-12-21 22:39:02.073 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:02.075 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:02.075 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:02.077 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:02.077 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:02.080 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:02.080 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:02.083 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:03.251 Main.java:223] executeScript: start - Shell
[2026-12-21 22:39:03.726 Main.java:255] executeScript: end - Shell
[2026-12-21 22:39:03.727 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:39:04.341] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:39:04.341] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.404] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.450] [novel_components.py:39] parse_diff_file_novels END count=275
[Python] [2026-12-21 22:39:04.495] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=275
[Python] [2026-12-21 22:39:04.498] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.560] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.614] [novel_components.py:39] parse_diff_file_novels END count=275
[Python] [2026-12-21 22:39:04.674] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=7 novel_ids=275
[Python] [2026-12-21 22:39:04.678] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.733] [novel_components.py:39] parse_diff_file_novels END count=275
[Python] [2026-12-21 22:39:04.733] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:04.760] [novel_components.py:63] parse_diff_file_unchangeds END count=13076
[Python] [2026-12-21 22:39:04.895] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:39:04.896] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=7 lhs=0
[Python] [2026-12-21 22:39:04.897] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:39:04.901] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:39:04.901] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:39:04.902] [novel_components.py:1094] unmatched_sinks END count=7
[Python] [2026-12-21 22:39:04.902] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:39:04.912] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=7
[Python] [2026-12-21 22:39:04.912] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:39:04.913] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=7
[Python] [2026-12-21 22:39:04.913] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:39:04.913] [novel_components.py:1103] after __main__ body
[2026-12-21 22:39:05.025 Main.java:255] executeScript: end - Python
[2026-12-21 22:39:05.026 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:39:05.080 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:39:05.080 Main.java:177] main: end
```

<a id="run-16"></a>

### 16/20 · jline/jline3

**Status: done**

| | |
|---|---|
| before | `3ad1234c90bda60339470174362a60a51edc5b08` |
| after | [`e06da6c3980b0de70ff864bbc06e6af1ba147497`](https://github.com/jline/jline3/commit/e06da6c3980b0de70ff864bbc06e6af1ba147497) |
| rc | mat `0` · mvn `0` |
| time | mat 389 ms · mvn 14985 ms |
| trace lines | 161 |

```text
[2026-12-21 22:39:13.112 Main.java:71] main: start
[2026-12-21 22:39:13.116 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:39:13.117 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal
[2026-12-21 22:39:13.117 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src
[2026-12-21 22:39:13.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main
[2026-12-21 22:39:13.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java
[2026-12-21 22:39:13.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org
[2026-12-21 22:39:13.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline
[2026-12-21 22:39:13.118 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline/terminal
[2026-12-21 22:39:13.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline/terminal/spi
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline/terminal/spi (1 files)
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline/terminal (2 files)
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org/jline (2 files)
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java/org (2 files)
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main/java (2 files)
[2026-12-21 22:39:13.120 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src/main (2 files)
[2026-12-21 22:39:13.121 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal/src (2 files)
[2026-12-21 22:39:13.121 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal (2 files)
[2026-12-21 22:39:13.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm
[2026-12-21 22:39:13.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src
[2026-12-21 22:39:13.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main
[2026-12-21 22:39:13.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java
[2026-12-21 22:39:13.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org
[2026-12-21 22:39:13.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline
[2026-12-21 22:39:13.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal
[2026-12-21 22:39:13.123 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl
[2026-12-21 22:39:13.123 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm
[2026-12-21 22:39:13.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm (1 files)
[2026-12-21 22:39:13.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 22:39:13.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org/jline (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java/org (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main/java (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src/main (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm/src (1 files)
[2026-12-21 22:39:13.124 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-ffm (1 files)
[2026-12-21 22:39:13.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni
[2026-12-21 22:39:13.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src
[2026-12-21 22:39:13.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main
[2026-12-21 22:39:13.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java
[2026-12-21 22:39:13.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org
[2026-12-21 22:39:13.126 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline
[2026-12-21 22:39:13.126 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal
[2026-12-21 22:39:13.126 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl
[2026-12-21 22:39:13.127 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni
[2026-12-21 22:39:13.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni (1 files)
[2026-12-21 22:39:13.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 22:39:13.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline/terminal (1 files)
[2026-12-21 22:39:13.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org/jline (1 files)
[2026-12-21 22:39:13.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java/org (1 files)
[2026-12-21 22:39:13.128 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main/java (1 files)
[2026-12-21 22:39:13.128 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src/main (1 files)
[2026-12-21 22:39:13.128 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni/src (1 files)
[2026-12-21 22:39:13.128 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/terminal-jni (1 files)
[2026-12-21 22:39:13.128 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (4 files)
[2026-12-21 22:39:13.131 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:39:16.738 Main.java:425] processFiles: end
[2026-12-21 22:39:16.738 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:39:16.740 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal
[2026-12-21 22:39:16.744 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src
[2026-12-21 22:39:16.744 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main
[2026-12-21 22:39:16.744 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java
[2026-12-21 22:39:16.745 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org
[2026-12-21 22:39:16.745 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline
[2026-12-21 22:39:16.745 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline/terminal
[2026-12-21 22:39:16.745 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline/terminal/spi
[2026-12-21 22:39:16.745 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline/terminal/spi (1 files)
[2026-12-21 22:39:16.745 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline/terminal (2 files)
[2026-12-21 22:39:16.746 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org/jline (2 files)
[2026-12-21 22:39:16.746 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java/org (2 files)
[2026-12-21 22:39:16.748 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main/java (2 files)
[2026-12-21 22:39:16.748 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src/main (2 files)
[2026-12-21 22:39:16.748 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal/src (2 files)
[2026-12-21 22:39:16.748 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal (2 files)
[2026-12-21 22:39:16.748 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm
[2026-12-21 22:39:16.748 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src
[2026-12-21 22:39:16.749 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main
[2026-12-21 22:39:16.749 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java
[2026-12-21 22:39:16.749 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org
[2026-12-21 22:39:16.749 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline
[2026-12-21 22:39:16.749 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal
[2026-12-21 22:39:16.750 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl
[2026-12-21 22:39:16.752 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm
[2026-12-21 22:39:16.752 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm (1 files)
[2026-12-21 22:39:16.752 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 22:39:16.752 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal (1 files)
[2026-12-21 22:39:16.752 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org/jline (1 files)
[2026-12-21 22:39:16.753 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java/org (1 files)
[2026-12-21 22:39:16.753 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main/java (1 files)
[2026-12-21 22:39:16.753 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src/main (1 files)
[2026-12-21 22:39:16.753 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm/src (1 files)
[2026-12-21 22:39:16.753 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-ffm (1 files)
[2026-12-21 22:39:16.753 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni
[2026-12-21 22:39:16.753 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src
[2026-12-21 22:39:16.753 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main
[2026-12-21 22:39:16.754 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java
[2026-12-21 22:39:16.756 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org
[2026-12-21 22:39:16.756 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline
[2026-12-21 22:39:16.756 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal
[2026-12-21 22:39:16.756 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl
[2026-12-21 22:39:16.756 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni
[2026-12-21 22:39:16.757 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline/terminal (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org/jline (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java/org (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main/java (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src/main (1 files)
[2026-12-21 22:39:16.759 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni/src (1 files)
[2026-12-21 22:39:16.760 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/terminal-jni (1 files)
[2026-12-21 22:39:16.760 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (4 files)
[2026-12-21 22:39:16.760 Main.java:321] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 22:39:17.477 Main.java:425] processFiles: end
[2026-12-21 22:39:17.478 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.478 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.479 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.479 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.479 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.480 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.480 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.481 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.481 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.483 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.483 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.486 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.486 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.486 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:17.487 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:17.487 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:18.564 Main.java:223] executeScript: start - Shell
[2026-12-21 22:39:19.517 Main.java:255] executeScript: end - Shell
[2026-12-21 22:39:19.518 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:39:20.158] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:39:20.158] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.241] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.287] [novel_components.py:39] parse_diff_file_novels END count=330
[Python] [2026-12-21 22:39:20.334] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=6 novel_ids=330
[Python] [2026-12-21 22:39:20.340] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.434] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.507] [novel_components.py:39] parse_diff_file_novels END count=330
[Python] [2026-12-21 22:39:20.563] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=7 novel_ids=330
[Python] [2026-12-21 22:39:20.568] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.612] [novel_components.py:39] parse_diff_file_novels END count=330
[Python] [2026-12-21 22:39:20.612] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:20.636] [novel_components.py:63] parse_diff_file_unchangeds END count=12650
[Python] [2026-12-21 22:39:20.774] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:39:20.775] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=11 lhs=6
[Python] [2026-12-21 22:39:20.775] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:39:20.788] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:39:20.788] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:39:20.788] [novel_components.py:1094] unmatched_sinks END count=17
[Python] [2026-12-21 22:39:20.788] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:39:20.847] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=13
[Python] [2026-12-21 22:39:20.848] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:39:20.849] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=13
[Python] [2026-12-21 22:39:20.849] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:39:20.850] [novel_components.py:1103] after __main__ body
[2026-12-21 22:39:20.908 Main.java:255] executeScript: end - Python
[2026-12-21 22:39:20.909 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:39:20.975 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:39:20.975 Main.java:177] main: end
```

<a id="run-17"></a>

### 17/20 · langchain4j/langchain4j

**Status: done**

| | |
|---|---|
| before | `1b5050bb45ddc9d83cdf2dfbce0d58a7dab3084a` |
| after | [`9ec2a14a1687ffec219661b13970082c7b877771`](https://github.com/langchain4j/langchain4j/commit/9ec2a14a1687ffec219661b13970082c7b877771) |
| rc | mat `0` · mvn `0` |
| time | mat 408 ms · mvn 17418 ms |
| trace lines | 153 |

```text
[2026-12-21 22:39:29.182 Main.java:71] main: start
[2026-12-21 22:39:29.187 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:39:29.190 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j
[2026-12-21 22:39:29.190 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src
[2026-12-21 22:39:29.191 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main
[2026-12-21 22:39:29.191 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java
[2026-12-21 22:39:29.191 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev
[2026-12-21 22:39:29.191 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j
[2026-12-21 22:39:29.191 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service
[2026-12-21 22:39:29.192 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service/tool
[2026-12-21 22:39:29.194 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service/tool (1 files)
[2026-12-21 22:39:29.194 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service (1 files)
[2026-12-21 22:39:29.194 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev/langchain4j (1 files)
[2026-12-21 22:39:29.195 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java/dev (1 files)
[2026-12-21 22:39:29.195 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main/java (1 files)
[2026-12-21 22:39:29.195 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/main (1 files)
[2026-12-21 22:39:29.195 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test
[2026-12-21 22:39:29.195 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java
[2026-12-21 22:39:29.196 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev
[2026-12-21 22:39:29.196 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j
[2026-12-21 22:39:29.196 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service
[2026-12-21 22:39:29.197 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service/tool
[2026-12-21 22:39:29.197 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service/tool (2 files)
[2026-12-21 22:39:29.197 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service (2 files)
[2026-12-21 22:39:29.197 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev/langchain4j (2 files)
[2026-12-21 22:39:29.197 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java/dev (2 files)
[2026-12-21 22:39:29.198 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test/java (2 files)
[2026-12-21 22:39:29.198 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src/test (2 files)
[2026-12-21 22:39:29.198 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j/src (3 files)
[2026-12-21 22:39:29.198 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j (3 files)
[2026-12-21 22:39:29.198 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core
[2026-12-21 22:39:29.200 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src
[2026-12-21 22:39:29.201 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main
[2026-12-21 22:39:29.201 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java
[2026-12-21 22:39:29.201 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev
[2026-12-21 22:39:29.201 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j
[2026-12-21 22:39:29.201 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent
[2026-12-21 22:39:29.202 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool
[2026-12-21 22:39:29.202 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool (1 files)
[2026-12-21 22:39:29.203 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent (1 files)
[2026-12-21 22:39:29.203 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/internal
[2026-12-21 22:39:29.203 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/internal (1 files)
[2026-12-21 22:39:29.204 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j (2 files)
[2026-12-21 22:39:29.204 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java/dev (2 files)
[2026-12-21 22:39:29.204 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main/java (2 files)
[2026-12-21 22:39:29.204 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src/main (2 files)
[2026-12-21 22:39:29.204 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core/src (2 files)
[2026-12-21 22:39:29.205 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/langchain4j-core (2 files)
[2026-12-21 22:39:29.205 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (5 files)
[2026-12-21 22:39:29.209 Main.java:321] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 22:39:31.711 Main.java:425] processFiles: end
[2026-12-21 22:39:31.715 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:39:31.715 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j
[2026-12-21 22:39:31.715 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service
[2026-12-21 22:39:31.716 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service/tool
[2026-12-21 22:39:31.717 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service/tool (1 files)
[2026-12-21 22:39:31.720 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service (1 files)
[2026-12-21 22:39:31.720 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev/langchain4j (1 files)
[2026-12-21 22:39:31.720 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java/dev (1 files)
[2026-12-21 22:39:31.720 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main/java (1 files)
[2026-12-21 22:39:31.720 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/main (1 files)
[2026-12-21 22:39:31.720 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test
[2026-12-21 22:39:31.721 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java
[2026-12-21 22:39:31.721 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev
[2026-12-21 22:39:31.721 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j
[2026-12-21 22:39:31.721 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service
[2026-12-21 22:39:31.721 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service/tool
[2026-12-21 22:39:31.722 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service/tool (2 files)
[2026-12-21 22:39:31.722 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service (2 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev/langchain4j (2 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java/dev (2 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test/java (2 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src/test (2 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j/src (3 files)
[2026-12-21 22:39:31.726 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j (3 files)
[2026-12-21 22:39:31.726 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core
[2026-12-21 22:39:31.726 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src
[2026-12-21 22:39:31.727 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main
[2026-12-21 22:39:31.727 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java
[2026-12-21 22:39:31.727 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev
[2026-12-21 22:39:31.727 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j
[2026-12-21 22:39:31.729 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent
[2026-12-21 22:39:31.729 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool
[2026-12-21 22:39:31.729 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool (1 files)
[2026-12-21 22:39:31.729 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent (1 files)
[2026-12-21 22:39:31.729 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/internal
[2026-12-21 22:39:31.729 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/internal (1 files)
[2026-12-21 22:39:31.730 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j (2 files)
[2026-12-21 22:39:31.730 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java/dev (2 files)
[2026-12-21 22:39:31.730 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main/java (2 files)
[2026-12-21 22:39:31.732 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src/main (2 files)
[2026-12-21 22:39:31.735 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core/src (2 files)
[2026-12-21 22:39:31.735 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/langchain4j-core (2 files)
[2026-12-21 22:39:31.735 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (5 files)
[2026-12-21 22:39:31.735 Main.java:321] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 22:39:32.967 Main.java:425] processFiles: end
[2026-12-21 22:39:32.967 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.972 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.972 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.977 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.978 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.978 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.978 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.981 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.981 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.984 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.984 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.988 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.988 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.990 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.990 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.991 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.991 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.991 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:32.992 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:32.995 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:35.334 Main.java:223] executeScript: start - Shell
[2026-12-21 22:39:37.557 Main.java:255] executeScript: end - Shell
[2026-12-21 22:39:37.558 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:39:38.183] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:39:38.183] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.279] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.335] [novel_components.py:39] parse_diff_file_novels END count=1028
[Python] [2026-12-21 22:39:38.397] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=5 novel_ids=1028
[Python] [2026-12-21 22:39:38.404] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.511] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.567] [novel_components.py:39] parse_diff_file_novels END count=1028
[Python] [2026-12-21 22:39:38.635] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=21 novel_ids=1028
[Python] [2026-12-21 22:39:38.643] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.697] [novel_components.py:39] parse_diff_file_novels END count=1028
[Python] [2026-12-21 22:39:38.697] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:38.726] [novel_components.py:63] parse_diff_file_unchangeds END count=15360
[Python] [2026-12-21 22:39:38.926] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:39:38.926] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=25 lhs=5
[Python] [2026-12-21 22:39:38.926] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:39:38.966] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:39:38.966] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:39:38.966] [novel_components.py:1094] unmatched_sinks END count=30
[Python] [2026-12-21 22:39:38.966] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:39:39.157] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=26
[Python] [2026-12-21 22:39:39.157] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:39:39.160] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=26
[Python] [2026-12-21 22:39:39.161] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:39:39.161] [novel_components.py:1103] after __main__ body
[2026-12-21 22:39:39.258 Main.java:255] executeScript: end - Python
[2026-12-21 22:39:39.258 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:39:39.319 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:39:39.319 Main.java:177] main: end
```

<a id="run-18"></a>

### 18/20 · netty/netty

**Status: done**

| | |
|---|---|
| before | `6b02cd33b27dcf02adc31df32a59b7e4ecdf2697` |
| after | [`bccc62a8c349119dded45df67f6688c3ae5d33b0`](https://github.com/netty/netty/commit/bccc62a8c349119dded45df67f6688c3ae5d33b0) |
| rc | mat `0` · mvn `0` |
| time | mat 506 ms · mvn 12876 ms |
| trace lines | 129 |

```text
[2026-12-21 22:39:47.369 Main.java:71] main: start
[2026-12-21 22:39:47.373 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:39:47.374 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns
[2026-12-21 22:39:47.374 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src
[2026-12-21 22:39:47.374 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main
[2026-12-21 22:39:47.375 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java
[2026-12-21 22:39:47.375 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io
[2026-12-21 22:39:47.375 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty
[2026-12-21 22:39:47.375 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler
[2026-12-21 22:39:47.376 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec
[2026-12-21 22:39:47.376 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec/dns
[2026-12-21 22:39:47.377 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 22:39:47.377 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec (3 files)
[2026-12-21 22:39:47.377 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty/handler (3 files)
[2026-12-21 22:39:47.377 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io/netty (3 files)
[2026-12-21 22:39:47.377 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java/io (3 files)
[2026-12-21 22:39:47.378 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main/java (3 files)
[2026-12-21 22:39:47.378 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/main (3 files)
[2026-12-21 22:39:47.378 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test
[2026-12-21 22:39:47.378 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java
[2026-12-21 22:39:47.379 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io
[2026-12-21 22:39:47.379 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty
[2026-12-21 22:39:47.379 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler
[2026-12-21 22:39:47.380 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec
[2026-12-21 22:39:47.380 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec/dns
[2026-12-21 22:39:47.380 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 22:39:47.380 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty/handler (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io/netty (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java/io (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test/java (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src/test (3 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns/src (6 files)
[2026-12-21 22:39:47.381 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/codec-dns (6 files)
[2026-12-21 22:39:47.382 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (6 files)
[2026-12-21 22:39:47.385 Main.java:321] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 22:39:49.048 Main.java:425] processFiles: end
[2026-12-21 22:39:49.048 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:39:49.048 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns
[2026-12-21 22:39:49.048 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler
[2026-12-21 22:39:49.049 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec
[2026-12-21 22:39:49.050 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec/dns
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty/handler (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io/netty (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java/io (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main/java (3 files)
[2026-12-21 22:39:49.050 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/main (3 files)
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler
[2026-12-21 22:39:49.051 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec
[2026-12-21 22:39:49.052 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec/dns
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec (3 files)
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty/handler (3 files)
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io/netty (3 files)
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java/io (3 files)
[2026-12-21 22:39:49.052 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test/java (3 files)
[2026-12-21 22:39:49.053 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src/test (3 files)
[2026-12-21 22:39:49.053 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns/src (6 files)
[2026-12-21 22:39:49.053 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/codec-dns (6 files)
[2026-12-21 22:39:49.053 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (6 files)
[2026-12-21 22:39:49.053 Main.java:321] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 22:39:49.407 Main.java:425] processFiles: end
[2026-12-21 22:39:49.408 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.409 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.409 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.410 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.410 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.412 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.412 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.414 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.414 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.414 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.415 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.415 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.415 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.416 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.416 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.417 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.417 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.418 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.418 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.419 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.419 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.419 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:49.419 Main.java:435] assignDFSIds: start
[2026-12-21 22:39:49.420 Main.java:476] assignDFSIds: end
[2026-12-21 22:39:50.603 Main.java:223] executeScript: start - Shell
[2026-12-21 22:39:51.990 Main.java:255] executeScript: end - Shell
[2026-12-21 22:39:51.990 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:39:52.579] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:39:52.579] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.638] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.674] [novel_components.py:39] parse_diff_file_novels END count=928
[Python] [2026-12-21 22:39:52.713] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=1 novel_ids=928
[Python] [2026-12-21 22:39:52.717] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.790] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.830] [novel_components.py:39] parse_diff_file_novels END count=928
[Python] [2026-12-21 22:39:52.882] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=31 novel_ids=928
[Python] [2026-12-21 22:39:52.887] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.924] [novel_components.py:39] parse_diff_file_novels END count=928
[Python] [2026-12-21 22:39:52.925] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:39:52.945] [novel_components.py:63] parse_diff_file_unchangeds END count=10506
[Python] [2026-12-21 22:39:53.064] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:39:53.065] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=37 lhs=1
[Python] [2026-12-21 22:39:53.065] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:39:53.097] [novel_components.py:1088] unify_comps loop END pairs=1
[Python] [2026-12-21 22:39:53.097] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:39:53.097] [novel_components.py:1094] unmatched_sinks END count=36
[Python] [2026-12-21 22:39:53.097] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 22:39:53.189] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=31
[Python] [2026-12-21 22:39:53.190] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 22:39:53.194] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=31
[Python] [2026-12-21 22:39:53.194] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:39:53.194] [novel_components.py:1103] after __main__ body
[2026-12-21 22:39:53.237 Main.java:255] executeScript: end - Python
[2026-12-21 22:39:53.238 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:39:53.295 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:39:53.295 Main.java:177] main: end
```

<a id="run-19"></a>

### 19/20 · netty/netty

**Status: done**

| | |
|---|---|
| before | `7ce562782fd11ca2f2907cec7259e48d0928c10c` |
| after | [`0c931944ded03e0040d31b01887c84344a1f48fd`](https://github.com/netty/netty/commit/0c931944ded03e0040d31b01887c84344a1f48fd) |
| rc | mat `0` · mvn `0` |
| time | mat 352 ms · mvn 10699 ms |
| trace lines | 105 |

```text
[2026-12-21 22:40:02.353 Main.java:71] main: start
[2026-12-21 22:40:02.357 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:40:02.357 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler
[2026-12-21 22:40:02.357 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src
[2026-12-21 22:40:02.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main
[2026-12-21 22:40:02.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java
[2026-12-21 22:40:02.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io
[2026-12-21 22:40:02.358 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty
[2026-12-21 22:40:02.359 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty/handler
[2026-12-21 22:40:02.359 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty/handler/ssl
[2026-12-21 22:40:02.360 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty/handler/ssl (1 files)
[2026-12-21 22:40:02.360 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty/handler (1 files)
[2026-12-21 22:40:02.360 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io/netty (1 files)
[2026-12-21 22:40:02.360 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java/io (1 files)
[2026-12-21 22:40:02.360 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main/java (1 files)
[2026-12-21 22:40:02.361 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/main (1 files)
[2026-12-21 22:40:02.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test
[2026-12-21 22:40:02.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java
[2026-12-21 22:40:02.361 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io
[2026-12-21 22:40:02.362 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty
[2026-12-21 22:40:02.362 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty/handler
[2026-12-21 22:40:02.362 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty/handler/ssl
[2026-12-21 22:40:02.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty/handler/ssl (1 files)
[2026-12-21 22:40:02.362 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty/handler (1 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io/netty (1 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java/io (1 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test/java (1 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src/test (1 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler/src (2 files)
[2026-12-21 22:40:02.363 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/handler (2 files)
[2026-12-21 22:40:02.364 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (2 files)
[2026-12-21 22:40:02.366 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:40:03.482 Main.java:425] processFiles: end
[2026-12-21 22:40:03.483 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:40:03.483 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler
[2026-12-21 22:40:03.485 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src
[2026-12-21 22:40:03.485 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main
[2026-12-21 22:40:03.486 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java
[2026-12-21 22:40:03.486 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io
[2026-12-21 22:40:03.486 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty
[2026-12-21 22:40:03.486 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty/handler
[2026-12-21 22:40:03.486 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty/handler/ssl
[2026-12-21 22:40:03.487 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty/handler/ssl (1 files)
[2026-12-21 22:40:03.487 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty/handler (1 files)
[2026-12-21 22:40:03.489 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io/netty (1 files)
[2026-12-21 22:40:03.489 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java/io (1 files)
[2026-12-21 22:40:03.489 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main/java (1 files)
[2026-12-21 22:40:03.489 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/main (1 files)
[2026-12-21 22:40:03.489 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test
[2026-12-21 22:40:03.490 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java
[2026-12-21 22:40:03.490 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io
[2026-12-21 22:40:03.490 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty
[2026-12-21 22:40:03.490 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty/handler
[2026-12-21 22:40:03.490 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty/handler/ssl
[2026-12-21 22:40:03.491 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty/handler/ssl (1 files)
[2026-12-21 22:40:03.492 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty/handler (1 files)
[2026-12-21 22:40:03.492 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io/netty (1 files)
[2026-12-21 22:40:03.492 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java/io (1 files)
[2026-12-21 22:40:03.492 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test/java (1 files)
[2026-12-21 22:40:03.492 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src/test (1 files)
[2026-12-21 22:40:03.493 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler/src (2 files)
[2026-12-21 22:40:03.493 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/handler (2 files)
[2026-12-21 22:40:03.493 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (2 files)
[2026-12-21 22:40:03.493 Main.java:321] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 22:40:03.619 Main.java:425] processFiles: end
[2026-12-21 22:40:03.621 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:03.622 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:03.622 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:03.622 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:03.622 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:03.623 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:03.623 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:03.625 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:03.879 Main.java:223] executeScript: start - Shell
[2026-12-21 22:40:04.062 Main.java:255] executeScript: end - Shell
[2026-12-21 22:40:04.063 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:40:04.669] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:40:04.670] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.674] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.677] [novel_components.py:39] parse_diff_file_novels END count=671
[Python] [2026-12-21 22:40:04.682] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=1 novel_ids=671
[Python] [2026-12-21 22:40:04.683] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.689] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.692] [novel_components.py:39] parse_diff_file_novels END count=671
[Python] [2026-12-21 22:40:04.699] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=8 novel_ids=671
[Python] [2026-12-21 22:40:04.700] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.703] [novel_components.py:39] parse_diff_file_novels END count=671
[Python] [2026-12-21 22:40:04.704] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:04.706] [novel_components.py:63] parse_diff_file_unchangeds END count=676
[Python] [2026-12-21 22:40:04.713] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:40:04.713] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=8 lhs=2
[Python] [2026-12-21 22:40:04.713] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:40:04.715] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:40:04.715] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:40:04.715] [novel_components.py:1094] unmatched_sinks END count=10
[Python] [2026-12-21 22:40:04.715] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:40:04.721] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=9
[Python] [2026-12-21 22:40:04.721] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:40:04.722] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=9
[Python] [2026-12-21 22:40:04.722] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:40:04.722] [novel_components.py:1103] after __main__ body
[2026-12-21 22:40:04.746 Main.java:255] executeScript: end - Python
[2026-12-21 22:40:04.746 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:40:04.809 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:40:04.809 Main.java:177] main: end
```

<a id="run-20"></a>

### 20/20 · quarkusio/quarkus

**Status: done**

| | |
|---|---|
| before | `0416beee3a8432a2817f6d88c33f9210ec66ad79` |
| after | [`9188b9cddc321becee52f93cf20abb32a92a0c94`](https://github.com/quarkusio/quarkus/commit/9188b9cddc321becee52f93cf20abb32a92a0c94) |
| rc | mat `0` · mvn `0` |
| time | mat 559 ms · mvn 21665 ms |
| trace lines | 153 |

```text
[2026-12-21 22:40:12.415 Main.java:71] main: start
[2026-12-21 22:40:12.425 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs
[2026-12-21 22:40:12.425 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects
[2026-12-21 22:40:12.426 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive
[2026-12-21 22:40:12.426 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common
[2026-12-21 22:40:12.427 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor
[2026-12-21 22:40:12.427 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src
[2026-12-21 22:40:12.428 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main
[2026-12-21 22:40:12.428 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java
[2026-12-21 22:40:12.428 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org
[2026-12-21 22:40:12.429 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss
[2026-12-21 22:40:12.429 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy
[2026-12-21 22:40:12.430 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 22:40:12.430 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common
[2026-12-21 22:40:12.430 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor
[2026-12-21 22:40:12.432 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor (1 files)
[2026-12-21 22:40:12.432 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common (1 files)
[2026-12-21 22:40:12.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive (1 files)
[2026-12-21 22:40:12.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy (1 files)
[2026-12-21 22:40:12.433 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss (1 files)
[2026-12-21 22:40:12.434 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org (1 files)
[2026-12-21 22:40:12.434 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java (1 files)
[2026-12-21 22:40:12.434 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main (1 files)
[2026-12-21 22:40:12.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor/src (1 files)
[2026-12-21 22:40:12.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common/processor (1 files)
[2026-12-21 22:40:12.435 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/common (1 files)
[2026-12-21 22:40:12.435 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server
[2026-12-21 22:40:12.436 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime
[2026-12-21 22:40:12.436 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src
[2026-12-21 22:40:12.436 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main
[2026-12-21 22:40:12.437 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java
[2026-12-21 22:40:12.437 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org
[2026-12-21 22:40:12.437 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss
[2026-12-21 22:40:12.437 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy
[2026-12-21 22:40:12.438 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 22:40:12.438 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server
[2026-12-21 22:40:12.438 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core
[2026-12-21 22:40:12.438 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart
[2026-12-21 22:40:12.439 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart (1 files)
[2026-12-21 22:40:12.439 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core (2 files)
[2026-12-21 22:40:12.439 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server (2 files)
[2026-12-21 22:40:12.439 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive (2 files)
[2026-12-21 22:40:12.439 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy (2 files)
[2026-12-21 22:40:12.440 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss (2 files)
[2026-12-21 22:40:12.440 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org (2 files)
[2026-12-21 22:40:12.440 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java (2 files)
[2026-12-21 22:40:12.440 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main (2 files)
[2026-12-21 22:40:12.441 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src (2 files)
[2026-12-21 22:40:12.441 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server/runtime (2 files)
[2026-12-21 22:40:12.441 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive/server (2 files)
[2026-12-21 22:40:12.441 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects/resteasy-reactive (3 files)
[2026-12-21 22:40:12.442 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs/independent-projects (3 files)
[2026-12-21 22:40:12.442 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/lhs (3 files)
[2026-12-21 22:40:12.447 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:40:17.119 Main.java:425] processFiles: end
[2026-12-21 22:40:17.119 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs
[2026-12-21 22:40:17.120 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects
[2026-12-21 22:40:17.120 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive
[2026-12-21 22:40:17.120 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common
[2026-12-21 22:40:17.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor
[2026-12-21 22:40:17.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src
[2026-12-21 22:40:17.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main
[2026-12-21 22:40:17.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java
[2026-12-21 22:40:17.121 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org
[2026-12-21 22:40:17.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss
[2026-12-21 22:40:17.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy
[2026-12-21 22:40:17.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 22:40:17.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common
[2026-12-21 22:40:17.122 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor/src (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common/processor (1 files)
[2026-12-21 22:40:17.123 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/common (1 files)
[2026-12-21 22:40:17.123 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server
[2026-12-21 22:40:17.124 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime
[2026-12-21 22:40:17.124 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src
[2026-12-21 22:40:17.124 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main
[2026-12-21 22:40:17.124 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java
[2026-12-21 22:40:17.124 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org
[2026-12-21 22:40:17.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss
[2026-12-21 22:40:17.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy
[2026-12-21 22:40:17.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 22:40:17.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server
[2026-12-21 22:40:17.125 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core
[2026-12-21 22:40:17.126 Main.java:275] getAllJavaFiles: start - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart (1 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java (2 files)
[2026-12-21 22:40:17.126 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main (2 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src (2 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server/runtime (2 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive/server (2 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects/resteasy-reactive (3 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs/independent-projects (3 files)
[2026-12-21 22:40:17.127 Main.java:307] getAllJavaFiles: end - /opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../difftastic/Files/rhs (3 files)
[2026-12-21 22:40:17.127 Main.java:321] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 22:40:18.354 Main.java:425] processFiles: end
[2026-12-21 22:40:18.355 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.362 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:18.362 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.367 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:18.367 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.369 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:18.369 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.371 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:18.371 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.371 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:18.372 Main.java:435] assignDFSIds: start
[2026-12-21 22:40:18.372 Main.java:476] assignDFSIds: end
[2026-12-21 22:40:21.994 Main.java:223] executeScript: start - Shell
[2026-12-21 22:40:24.623 Main.java:255] executeScript: end - Shell
[2026-12-21 22:40:24.625 Main.java:223] executeScript: start - Python
[Python] [2026-12-21 22:40:25.249] [novel_components.py:990] __main__ block START
[Python] [2026-12-21 22:40:25.249] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:25.457] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:25.600] [novel_components.py:39] parse_diff_file_novels END count=411
[Python] [2026-12-21 22:40:25.726] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/lhs.json' components=0 novel_ids=411
[Python] [2026-12-21 22:40:25.739] [novel_components.py:335] filter_novel_edges START json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:25.920] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:26.045] [novel_components.py:39] parse_diff_file_novels END count=411
[Python] [2026-12-21 22:40:26.176] [novel_components.py:413] filter_novel_edges END json_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/rhs.json' components=14 novel_ids=411
[Python] [2026-12-21 22:40:26.189] [novel_components.py:26] parse_diff_file_novels START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:26.311] [novel_components.py:39] parse_diff_file_novels END count=411
[Python] [2026-12-21 22:40:26.311] [novel_components.py:50] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/result.txt'
[Python] [2026-12-21 22:40:26.379] [novel_components.py:63] parse_diff_file_unchangeds END count=38081
[Python] [2026-12-21 22:40:26.740] [novel_components.py:1062] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 22:40:26.740] [novel_components.py:1065] rhs_all_sinks / lhs_all_sinks END rhs=15 lhs=0
[Python] [2026-12-21 22:40:26.740] [novel_components.py:1067] unify_comps loop START
[Python] [2026-12-21 22:40:26.841] [novel_components.py:1088] unify_comps loop END pairs=0
[Python] [2026-12-21 22:40:26.841] [novel_components.py:1090] unmatched_sinks START
[Python] [2026-12-21 22:40:26.841] [novel_components.py:1094] unmatched_sinks END count=15
[Python] [2026-12-21 22:40:26.842] [novel_components.py:836] create_diff_components START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 22:40:27.179] [novel_components.py:986] create_diff_components END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_components.json' components=14
[Python] [2026-12-21 22:40:27.180] [novel_components.py:572] create_diff_nodes START output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 22:40:27.181] [novel_components.py:653] create_diff_nodes END output_path='/opt/diffmagic/Diffmagic/diffmagic/diffmagicmaven/../../diffmagic/../difftastic/Files/diff_nodes.json' components=14
[Python] [2026-12-21 22:40:27.181] [novel_components.py:1102] __main__ block END
[Python] [2026-12-21 22:40:27.181] [novel_components.py:1103] after __main__ body
[2026-12-21 22:40:27.318 Main.java:255] executeScript: end - Python
[2026-12-21 22:40:27.320 Main.java:223] executeScript: start - Python (precompute diffs)
[2026-12-21 22:40:27.376 Main.java:255] executeScript: end - Python (precompute diffs)
[2026-12-21 22:40:27.378 Main.java:177] main: end
```
