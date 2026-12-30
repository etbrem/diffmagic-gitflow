# P-009 verbatim trace lines per G3 benchmark run

- **Source:** /srv/podman/diffmagic/data/.jobs/<run-id>.log (P-009 timestamped Main.java / novel_components.py lines)
- **Run order:** /tmp/g3-ids.txt (rerun3-p009 log, 20 commits)
- **Image:** localhost/factory/diffmagic:p009 = 25160038dc91, INSTRUMENTATION=on, all 9 patches applied

## P-009 base versions

Repo Bitroix1/diffmagic, branch logging.

> **!!! NOTE: INCORRECT LINE NUMBERS !!!**

P-009 logging patch is based off logging branch tip [`221888f3`](https://github.com/Bitroix1/diffmagic/commit/221888f3ce01a2cd11d11d8125981285007735d3) ("Add timestamped trace logging to Main and novel_components.").

| file | blob | lines | link |
|---|---|---|---|
| `Main.java` | `2c42643303fc69a4f8b45f02187a221a371b227a` | 479 | https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/diffmagicmaven/src/main/java/Main.java |
| `novel_components.py` | `aba9e584c2b8723a10be67dcf8fca0b326454b8b` | 1102 | https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/novel_components.py |

## Run index

| # | repository | before (parent) | after (commit) | run id | http | status | trace lines |
|---|---|---|---|---|---|---|---|
| 1/20 | apache/activemq-artemis | `434da6819f5a27f984f78b37c5bb37029fe563e1` | `18a9d8716b212aaec4707e86d3833bbdfbec14cb` | `295710a87cea` | 200 | done | 209 |
| 2/20 | apache/camel | `5037e9fda37cd6e4fd6cd04360c038132e9f8a59` | `efd80d5ee2c7461942b71c318a01cf798916a625` | `0ef8852a70e6` | 202 | done | 187 |
| 3/20 | apache/camel | `3c1c884d60329473ffaa743d081954169ac372e2` | `d2d55e2ad7502f497f8d4a19968fac957e3e3478` | `fa25bf3571e6` | 202 | failed | 224 |
| 4/20 | apache/hadoop | `90a3271609155685a1d37a2efbfbf605d3a9af2e` | `baaeebe5e41648fb17792775afee1897b6788a66` | `167352ad9950` | 202 | done | 141 |
| 5/20 | apache/hbase | `df3191bb3917e2685c9b3cb40b6586d64306293f` | `83349f11935b2f177ec2a84a934a7f6d55e8a340` | `f7a2dc12fe26` | 202 | failed | 124 |
| 6/20 | apache/kafka | `b275302a5d04b960a96714e55e44863044c0e6c8` | `31636802a6c38b6ddfda6edc8252363ba49c3da6` | `9129015fdd31` | 202 | failed | 8 |
| 7/20 | apache/kafka | `6aea6cc6d87241334edfe2aaaf7e5a3c96a653bc` | `a1c6d68ef9fc89df8dc8943afc8ecb4da7959e7e` | `61f24b887238` | 202 | done | 121 |
| 8/20 | apache/maven | `2ac60f515b352d5f0561bc08b20502a3749aeec3` | `07a99131e33d3d377eb3557d5bc7ee9f2855a952` | `b1755451a35c` | 202 | failed | 116 |
| 9/20 | apache/ozone | `c725436cc89b99794fa157494ae22f752f0e2161` | `b389ef486961d08c51ff080e45addad6157596be` | `4929ee10b9b2` | 202 | done | 209 |
| 10/20 | apache/pinot | `1f17ab0ede12e2703e4a037837d4c641c4756d11` | `5e05b9cf062e1ae04aac65bc8f7a594f37709810` | `d5a139d78930` | 202 | done | 321 |
| 11/20 | apache/pulsar | `89f11e6a099c12316a74b592184238377a76a219` | `d6210341fba51b347d0fc2b727092b3597db10ac` | `c40888c6c31c` | 202 | done | 137 |
| 12/20 | apache/solr | `349ae05388ab77d469c2b4f25e884f44b57950ae` | `cc8b89afb72417db4134bbdb3e92a9f523d58af3` | `11f31b88f993` | 202 | done | 101 |
| 13/20 | apache/tika | `6ef8f501b1610fcb36d275332d2337e3113de74d` | `94578a2010df0d1be6bf9695c6171ac06aa1e941` | `bb8fc9758423` | 202 | failed | 124 |
| 14/20 | apache/tomcat | `07696dd27a27c617058393d2da92110f91e2af44` | `864e38e234e7fa634c4b606ef163504d0a87b47a` | `1512b1470251` | 202 | done | 77 |
| 15/20 | jenkinsci/jenkins | `845e268813f9588ee59a646b79c75a8f524b1f52` | `89bf2a1d7a5a530e9d13804eb314d1cf5b093875` | `34d5c11caf81` | 202 | done | 105 |
| 16/20 | jline/jline3 | `3ad1234c90bda60339470174362a60a51edc5b08` | `e06da6c3980b0de70ff864bbc06e6af1ba147497` | `fd9a44efe56c` | 202 | done | 161 |
| 17/20 | langchain4j/langchain4j | `1b5050bb45ddc9d83cdf2dfbce0d58a7dab3084a` | `9ec2a14a1687ffec219661b13970082c7b877771` | `9bb7a6e8e79b` | 202 | done | 153 |
| 18/20 | netty/netty | `6b02cd33b27dcf02adc31df32a59b7e4ecdf2697` | `bccc62a8c349119dded45df67f6688c3ae5d33b0` | `a91bcdfc2686` | 202 | done | 129 |
| 19/20 | netty/netty | `7ce562782fd11ca2f2907cec7259e48d0928c10c` | `0c931944ded03e0040d31b01887c84344a1f48fd` | `93c22bc188b9` | 202 | done | 105 |
| 20/20 | quarkusio/quarkus | `0416beee3a8432a2817f6d88c33f9210ec66ad79` | `9188b9cddc321becee52f93cf20abb32a92a0c94` | `289f8eec1425` | 202 | done | 153 |

before = parent commit, after = benchmarked commit (hashes from `/workspace/diffmagic/work/bench-csv/commits.csv`).

## [1/20] apache/activemq-artemis 18a9d8716b

`run=295710a87cea` · http=200 · status=done · trace lines=209

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:34:04.980 Main.java:291] main: start
[2026-12-21 20:34:04.987 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs
[2026-12-21 20:34:04.987 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server
[2026-12-21 20:34:04.988 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src
[2026-12-21 20:34:04.988 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main
[2026-12-21 20:34:04.988 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java
[2026-12-21 20:34:04.988 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org
[2026-12-21 20:34:04.989 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache
[2026-12-21 20:34:04.989 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq
[2026-12-21 20:34:04.989 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis
[2026-12-21 20:34:04.989 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core
[2026-12-21 20:34:04.990 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice
[2026-12-21 20:34:04.990 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl
[2026-12-21 20:34:04.991 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl (2 files)
[2026-12-21 20:34:04.991 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice (2 files)
[2026-12-21 20:34:04.991 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server
[2026-12-21 20:34:04.992 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server (1 files)
[2026-12-21 20:34:04.992 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis/core (3 files)
[2026-12-21 20:34:04.992 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq/artemis (3 files)
[2026-12-21 20:34:04.992 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache/activemq (3 files)
[2026-12-21 20:34:04.992 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org/apache (3 files)
[2026-12-21 20:34:04.993 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java/org (3 files)
[2026-12-21 20:34:04.993 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main/java (3 files)
[2026-12-21 20:34:04.993 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src/main (3 files)
[2026-12-21 20:34:04.993 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server/src (3 files)
[2026-12-21 20:34:04.993 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/artemis-server (3 files)
[2026-12-21 20:34:04.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests
[2026-12-21 20:34:04.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests
[2026-12-21 20:34:04.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src
[2026-12-21 20:34:04.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test
[2026-12-21 20:34:04.995 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java
[2026-12-21 20:34:04.995 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org
[2026-12-21 20:34:04.995 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache
[2026-12-21 20:34:04.995 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq
[2026-12-21 20:34:04.996 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 20:34:04.996 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 20:34:04.996 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration
[2026-12-21 20:34:04.996 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client
[2026-12-21 20:34:04.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client (1 files)
[2026-12-21 20:34:04.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration (1 files)
[2026-12-21 20:34:04.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 20:34:04.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 20:34:04.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org/apache (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java/org (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test/java (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src/test (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests/src (1 files)
[2026-12-21 20:34:04.998 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/integration-tests (1 files)
[2026-12-21 20:34:04.999 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests
[2026-12-21 20:34:04.999 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src
[2026-12-21 20:34:04.999 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test
[2026-12-21 20:34:04.999 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java
[2026-12-21 20:34:05.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org
[2026-12-21 20:34:05.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache
[2026-12-21 20:34:05.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq
[2026-12-21 20:34:05.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 20:34:05.001 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 20:34:05.001 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit
[2026-12-21 20:34:05.001 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core
[2026-12-21 20:34:05.001 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice
[2026-12-21 20:34:05.002 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl
[2026-12-21 20:34:05.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl (1 files)
[2026-12-21 20:34:05.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice (1 files)
[2026-12-21 20:34:05.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core (1 files)
[2026-12-21 20:34:05.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org/apache (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java/org (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test/java (1 files)
[2026-12-21 20:34:05.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src/test (1 files)
[2026-12-21 20:34:05.004 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests/src (1 files)
[2026-12-21 20:34:05.004 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests/unit-tests (1 files)
[2026-12-21 20:34:05.004 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs/tests (2 files)
[2026-12-21 20:34:05.004 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/lhs (5 files)
[2026-12-21 20:34:05.009 Main.java:603] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 20:34:08.287 Main.java:788] processFiles: end
[2026-12-21 20:34:08.287 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs
[2026-12-21 20:34:08.289 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server
[2026-12-21 20:34:08.289 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src
[2026-12-21 20:34:08.289 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main
[2026-12-21 20:34:08.289 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java
[2026-12-21 20:34:08.289 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org
[2026-12-21 20:34:08.290 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache
[2026-12-21 20:34:08.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq
[2026-12-21 20:34:08.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis
[2026-12-21 20:34:08.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core
[2026-12-21 20:34:08.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice
[2026-12-21 20:34:08.293 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl
[2026-12-21 20:34:08.294 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice/impl (2 files)
[2026-12-21 20:34:08.294 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/postoffice (2 files)
[2026-12-21 20:34:08.294 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server
[2026-12-21 20:34:08.294 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core/server (1 files)
[2026-12-21 20:34:08.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis/core (3 files)
[2026-12-21 20:34:08.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq/artemis (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache/activemq (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org/apache (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java/org (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main/java (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src/main (3 files)
[2026-12-21 20:34:08.297 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server/src (3 files)
[2026-12-21 20:34:08.298 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/artemis-server (3 files)
[2026-12-21 20:34:08.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests
[2026-12-21 20:34:08.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests
[2026-12-21 20:34:08.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src
[2026-12-21 20:34:08.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test
[2026-12-21 20:34:08.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java
[2026-12-21 20:34:08.299 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org
[2026-12-21 20:34:08.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache
[2026-12-21 20:34:08.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq
[2026-12-21 20:34:08.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 20:34:08.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 20:34:08.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration
[2026-12-21 20:34:08.302 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client
[2026-12-21 20:34:08.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration/client (1 files)
[2026-12-21 20:34:08.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests/integration (1 files)
[2026-12-21 20:34:08.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 20:34:08.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 20:34:08.303 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 20:34:08.303 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org/apache (1 files)
[2026-12-21 20:34:08.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java/org (1 files)
[2026-12-21 20:34:08.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test/java (1 files)
[2026-12-21 20:34:08.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src/test (1 files)
[2026-12-21 20:34:08.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests/src (1 files)
[2026-12-21 20:34:08.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/integration-tests (1 files)
[2026-12-21 20:34:08.305 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests
[2026-12-21 20:34:08.306 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src
[2026-12-21 20:34:08.306 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test
[2026-12-21 20:34:08.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java
[2026-12-21 20:34:08.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org
[2026-12-21 20:34:08.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache
[2026-12-21 20:34:08.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq
[2026-12-21 20:34:08.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis
[2026-12-21 20:34:08.308 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests
[2026-12-21 20:34:08.309 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit
[2026-12-21 20:34:08.309 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core
[2026-12-21 20:34:08.309 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice
[2026-12-21 20:34:08.309 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl
[2026-12-21 20:34:08.309 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice/impl (1 files)
[2026-12-21 20:34:08.309 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core/postoffice (1 files)
[2026-12-21 20:34:08.310 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit/core (1 files)
[2026-12-21 20:34:08.310 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests/unit (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis/tests (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq/artemis (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache/activemq (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org/apache (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java/org (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test/java (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src/test (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests/src (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests/unit-tests (1 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs/tests (2 files)
[2026-12-21 20:34:08.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.PGDIdK/Files/rhs (5 files)
[2026-12-21 20:34:08.312 Main.java:603] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 20:34:09.450 Main.java:788] processFiles: end
[2026-12-21 20:34:09.451 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.453 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.454 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.455 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.456 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.457 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.457 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.457 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.457 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.465 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.465 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.472 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.472 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.476 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.476 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.481 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.481 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.483 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:09.483 Main.java:798] assignDFSIds: start
[2026-12-21 20:34:09.485 Main.java:839] assignDFSIds: end
[2026-12-21 20:34:14.354 Main.java:490] executeScript: start - Shell
[2026-12-21 20:34:19.473 Main.java:536] executeScript: end - Shell
[2026-12-21 20:34:19.474 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:34:20.137] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:34:20.137] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.PGDIdK/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:20.459] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:20.643] [novel_components.py:116] parse_diff_file_novels END count=801
[Python] [2026-12-21 20:34:20.872] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.PGDIdK/Files/lhs.json' components=0 novel_ids=801
[Python] [2026-12-21 20:34:20.890] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.PGDIdK/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:21.182] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:21.367] [novel_components.py:116] parse_diff_file_novels END count=801
[Python] [2026-12-21 20:34:21.569] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.PGDIdK/Files/rhs.json' components=12 novel_ids=801
[Python] [2026-12-21 20:34:21.591] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:21.781] [novel_components.py:116] parse_diff_file_novels END count=801
[Python] [2026-12-21 20:34:21.781] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.PGDIdK/Files/result.txt'
[Python] [2026-12-21 20:34:21.881] [novel_components.py:140] parse_diff_file_unchangeds END count=54596
[Python] [2026-12-21 20:34:22.581] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:34:22.581] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=14 lhs=0
[Python] [2026-12-21 20:34:22.581] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:34:22.669] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:34:22.670] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:34:22.670] [novel_components.py:1185] unmatched_sinks END count=14
[Python] [2026-12-21 20:34:22.670] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.PGDIdK/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:34:22.918] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.PGDIdK/Files/diff_components.json' components=12
[Python] [2026-12-21 20:34:22.919] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.PGDIdK/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:34:22.920] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.PGDIdK/Files/diff_nodes.json' components=12
[Python] [2026-12-21 20:34:22.920] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:34:22.920] [novel_components.py:1199] after __main__ body
[2026-12-21 20:34:23.110 Main.java:536] executeScript: end - Python
[2026-12-21 20:34:23.111 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:34:23.176 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:34:23.176 Main.java:436] main: end

====================================================================================================
```

## [2/20] apache/camel efd80d5ee2

`run=0ef8852a70e6` · http=202 · status=done · trace lines=187

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:37:24.917 Main.java:291] main: start
[2026-12-21 20:37:24.927 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs
[2026-12-21 20:37:24.928 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components
[2026-12-21 20:37:24.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base
[2026-12-21 20:37:24.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src
[2026-12-21 20:37:24.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main
[2026-12-21 20:37:24.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java
[2026-12-21 20:37:24.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org
[2026-12-21 20:37:24.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache
[2026-12-21 20:37:24.931 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel
[2026-12-21 20:37:24.933 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http
[2026-12-21 20:37:24.933 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http/base
[2026-12-21 20:37:24.934 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http/base (1 files)
[2026-12-21 20:37:24.934 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 20:37:24.934 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:24.934 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org/apache (1 files)
[2026-12-21 20:37:24.935 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java/org (1 files)
[2026-12-21 20:37:24.935 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main/java (1 files)
[2026-12-21 20:37:24.935 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src/main (1 files)
[2026-12-21 20:37:24.935 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base/src (1 files)
[2026-12-21 20:37:24.936 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-base (1 files)
[2026-12-21 20:37:24.936 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common
[2026-12-21 20:37:24.936 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src
[2026-12-21 20:37:24.937 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main
[2026-12-21 20:37:24.937 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java
[2026-12-21 20:37:24.937 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org
[2026-12-21 20:37:24.937 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache
[2026-12-21 20:37:24.938 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel
[2026-12-21 20:37:24.938 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http
[2026-12-21 20:37:24.938 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http/common
[2026-12-21 20:37:24.939 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http/common (1 files)
[2026-12-21 20:37:24.939 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 20:37:24.939 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:24.939 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org/apache (1 files)
[2026-12-21 20:37:24.941 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java/org (1 files)
[2026-12-21 20:37:24.942 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main/java (1 files)
[2026-12-21 20:37:24.942 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src/main (1 files)
[2026-12-21 20:37:24.942 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common/src (1 files)
[2026-12-21 20:37:24.942 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-http-common (1 files)
[2026-12-21 20:37:24.943 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx
[2026-12-21 20:37:24.943 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src
[2026-12-21 20:37:24.944 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main
[2026-12-21 20:37:24.944 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java
[2026-12-21 20:37:24.944 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org
[2026-12-21 20:37:24.944 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache
[2026-12-21 20:37:24.945 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel
[2026-12-21 20:37:24.945 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component
[2026-12-21 20:37:24.945 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform
[2026-12-21 20:37:24.945 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http
[2026-12-21 20:37:24.946 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx
[2026-12-21 20:37:24.946 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx (1 files)
[2026-12-21 20:37:24.946 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http (1 files)
[2026-12-21 20:37:24.946 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform (1 files)
[2026-12-21 20:37:24.947 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component (1 files)
[2026-12-21 20:37:24.947 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org/apache (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java/org (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main/java (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src/main (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx/src (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components/camel-platform-http-vertx (1 files)
[2026-12-21 20:37:24.948 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs/components (3 files)
[2026-12-21 20:37:24.949 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/lhs (3 files)
[2026-12-21 20:37:24.956 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:37:27.103 Main.java:788] processFiles: end
[2026-12-21 20:37:27.103 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs
[2026-12-21 20:37:27.104 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components
[2026-12-21 20:37:27.104 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base
[2026-12-21 20:37:27.104 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src
[2026-12-21 20:37:27.104 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main
[2026-12-21 20:37:27.105 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java
[2026-12-21 20:37:27.105 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org
[2026-12-21 20:37:27.105 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache
[2026-12-21 20:37:27.105 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel
[2026-12-21 20:37:27.105 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http
[2026-12-21 20:37:27.106 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http/base
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http/base (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org/apache (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java/org (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main/java (1 files)
[2026-12-21 20:37:27.106 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/main (1 files)
[2026-12-21 20:37:27.106 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test
[2026-12-21 20:37:27.107 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java
[2026-12-21 20:37:27.107 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org
[2026-12-21 20:37:27.107 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache
[2026-12-21 20:37:27.107 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel
[2026-12-21 20:37:27.107 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http
[2026-12-21 20:37:27.108 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http/base
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http/base (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel/http (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache/camel (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org/apache (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java/org (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test/java (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src/test (1 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base/src (2 files)
[2026-12-21 20:37:27.108 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-base (2 files)
[2026-12-21 20:37:27.109 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common
[2026-12-21 20:37:27.109 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src
[2026-12-21 20:37:27.109 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main
[2026-12-21 20:37:27.109 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java
[2026-12-21 20:37:27.109 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org
[2026-12-21 20:37:27.110 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache
[2026-12-21 20:37:27.110 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel
[2026-12-21 20:37:27.110 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http
[2026-12-21 20:37:27.110 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http/common
[2026-12-21 20:37:27.110 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http/common (1 files)
[2026-12-21 20:37:27.110 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel/http (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org/apache (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java/org (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main/java (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src/main (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common/src (1 files)
[2026-12-21 20:37:27.111 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-http-common (1 files)
[2026-12-21 20:37:27.111 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx
[2026-12-21 20:37:27.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src
[2026-12-21 20:37:27.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main
[2026-12-21 20:37:27.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java
[2026-12-21 20:37:27.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org
[2026-12-21 20:37:27.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache
[2026-12-21 20:37:27.113 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel
[2026-12-21 20:37:27.113 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component
[2026-12-21 20:37:27.113 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform
[2026-12-21 20:37:27.113 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http
[2026-12-21 20:37:27.114 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http/vertx (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform/http (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component/platform (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel/component (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org/apache (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java/org (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main/java (1 files)
[2026-12-21 20:37:27.114 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src/main (1 files)
[2026-12-21 20:37:27.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx/src (1 files)
[2026-12-21 20:37:27.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components/camel-platform-http-vertx (1 files)
[2026-12-21 20:37:27.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs/components (4 files)
[2026-12-21 20:37:27.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.e1Ac1i/Files/rhs (4 files)
[2026-12-21 20:37:27.115 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:37:27.832 Main.java:788] processFiles: end
[2026-12-21 20:37:27.833 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.835 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:27.835 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.836 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:27.836 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.840 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:27.840 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.842 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:27.842 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.843 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:27.843 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:27.846 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:29.165 Main.java:490] executeScript: start - Shell
[2026-12-21 20:37:29.989 Main.java:536] executeScript: end - Shell
[2026-12-21 20:37:29.989 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:37:30.537] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:37:30.537] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.617] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.650] [novel_components.py:116] parse_diff_file_novels END count=231
[Python] [2026-12-21 20:37:30.713] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/lhs.json' components=4 novel_ids=231
[Python] [2026-12-21 20:37:30.717] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.806] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.844] [novel_components.py:116] parse_diff_file_novels END count=231
[Python] [2026-12-21 20:37:30.914] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/rhs.json' components=3 novel_ids=231
[Python] [2026-12-21 20:37:30.921] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.956] [novel_components.py:116] parse_diff_file_novels END count=231
[Python] [2026-12-21 20:37:30.957] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/result.txt'
[Python] [2026-12-21 20:37:30.975] [novel_components.py:140] parse_diff_file_unchangeds END count=9772
[Python] [2026-12-21 20:37:31.145] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:37:31.145] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=3 lhs=6
[Python] [2026-12-21 20:37:31.145] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:37:31.146] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:37:31.146] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:37:31.146] [novel_components.py:1185] unmatched_sinks END count=9
[Python] [2026-12-21 20:37:31.146] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:37:31.167] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/diff_components.json' components=7
[Python] [2026-12-21 20:37:31.168] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:37:31.170] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.e1Ac1i/Files/diff_nodes.json' components=7
[Python] [2026-12-21 20:37:31.170] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:37:31.170] [novel_components.py:1199] after __main__ body
[2026-12-21 20:37:31.259 Main.java:536] executeScript: end - Python
[2026-12-21 20:37:31.259 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:37:31.335 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:37:31.335 Main.java:436] main: end

====================================================================================================
```

## [3/20] apache/camel d2d55e2ad7

`run=fa25bf3571e6` · http=202 · status=failed · trace lines=224

- outputs/log.txt: not produced (run failed)

```text
[2026-12-21 20:37:35.538 Main.java:291] main: start
[2026-12-21 20:37:35.545 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs
[2026-12-21 20:37:35.546 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core
[2026-12-21 20:37:35.546 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io
[2026-12-21 20:37:35.546 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src
[2026-12-21 20:37:35.547 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main
[2026-12-21 20:37:35.547 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java
[2026-12-21 20:37:35.547 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org
[2026-12-21 20:37:35.548 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache
[2026-12-21 20:37:35.548 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel
[2026-12-21 20:37:35.548 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java
[2026-12-21 20:37:35.549 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java/in
[2026-12-21 20:37:35.549 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java/in (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel/java (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org/apache (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java/org (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main/java (1 files)
[2026-12-21 20:37:35.550 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/main (1 files)
[2026-12-21 20:37:35.551 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test
[2026-12-21 20:37:35.551 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java
[2026-12-21 20:37:35.551 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org
[2026-12-21 20:37:35.551 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache
[2026-12-21 20:37:35.552 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel
[2026-12-21 20:37:35.552 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java
[2026-12-21 20:37:35.552 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java/in
[2026-12-21 20:37:35.552 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java/in (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel/java (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache/camel (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org/apache (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java/org (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test/java (1 files)
[2026-12-21 20:37:35.553 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src/test (1 files)
[2026-12-21 20:37:35.554 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io/src (2 files)
[2026-12-21 20:37:35.554 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core/camel-java-io (2 files)
[2026-12-21 20:37:35.554 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/core (2 files)
[2026-12-21 20:37:35.554 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/design
[2026-12-21 20:37:35.554 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/design (0 files)
[2026-12-21 20:37:35.554 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl
[2026-12-21 20:37:35.555 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang
[2026-12-21 20:37:35.555 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core
[2026-12-21 20:37:35.555 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src
[2026-12-21 20:37:35.555 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main
[2026-12-21 20:37:35.556 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java
[2026-12-21 20:37:35.556 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org
[2026-12-21 20:37:35.556 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache
[2026-12-21 20:37:35.556 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel
[2026-12-21 20:37:35.557 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl
[2026-12-21 20:37:35.557 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang
[2026-12-21 20:37:35.557 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core
[2026-12-21 20:37:35.557 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 20:37:35.558 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 20:37:35.558 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai (3 files)
[2026-12-21 20:37:35.558 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands (3 files)
[2026-12-21 20:37:35.558 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org (3 files)
[2026-12-21 20:37:35.559 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main/java (3 files)
[2026-12-21 20:37:35.560 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/main (3 files)
[2026-12-21 20:37:35.560 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test
[2026-12-21 20:37:35.560 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java
[2026-12-21 20:37:35.560 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org
[2026-12-21 20:37:35.561 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache
[2026-12-21 20:37:35.561 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel
[2026-12-21 20:37:35.561 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl
[2026-12-21 20:37:35.561 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang
[2026-12-21 20:37:35.562 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core
[2026-12-21 20:37:35.562 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 20:37:35.562 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 20:37:35.562 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai (1 files)
[2026-12-21 20:37:35.562 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands (1 files)
[2026-12-21 20:37:35.563 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core (1 files)
[2026-12-21 20:37:35.563 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang (1 files)
[2026-12-21 20:37:35.563 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl (1 files)
[2026-12-21 20:37:35.563 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel (1 files)
[2026-12-21 20:37:35.563 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache (1 files)
[2026-12-21 20:37:35.564 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org (1 files)
[2026-12-21 20:37:35.564 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test/java (1 files)
[2026-12-21 20:37:35.564 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src/test (1 files)
[2026-12-21 20:37:35.564 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core/src (4 files)
[2026-12-21 20:37:35.565 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang/camel-jbang-core (4 files)
[2026-12-21 20:37:35.565 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl/camel-jbang (4 files)
[2026-12-21 20:37:35.565 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs/dsl (4 files)
[2026-12-21 20:37:35.565 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/lhs (6 files)
[2026-12-21 20:37:35.568 Main.java:603] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 20:37:38.782 Main.java:788] processFiles: end
[2026-12-21 20:37:38.782 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs
[2026-12-21 20:37:38.782 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core
[2026-12-21 20:37:38.783 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io
[2026-12-21 20:37:38.783 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src
[2026-12-21 20:37:38.783 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main
[2026-12-21 20:37:38.784 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java
[2026-12-21 20:37:38.784 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org
[2026-12-21 20:37:38.784 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache
[2026-12-21 20:37:38.785 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel
[2026-12-21 20:37:38.785 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java
[2026-12-21 20:37:38.785 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java/in
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java/in (1 files)
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel/java (1 files)
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache/camel (1 files)
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org/apache (1 files)
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java/org (1 files)
[2026-12-21 20:37:38.785 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main/java (1 files)
[2026-12-21 20:37:38.786 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/main (1 files)
[2026-12-21 20:37:38.788 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test
[2026-12-21 20:37:38.788 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java
[2026-12-21 20:37:38.788 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org
[2026-12-21 20:37:38.788 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache
[2026-12-21 20:37:38.788 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel
[2026-12-21 20:37:38.789 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java
[2026-12-21 20:37:38.789 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java/in
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java/in (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel/java (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache/camel (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org/apache (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java/org (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test/java (1 files)
[2026-12-21 20:37:38.789 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src/test (1 files)
[2026-12-21 20:37:38.790 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io/src (2 files)
[2026-12-21 20:37:38.790 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core/camel-java-io (2 files)
[2026-12-21 20:37:38.790 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/core (2 files)
[2026-12-21 20:37:38.791 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/design
[2026-12-21 20:37:38.791 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/design (0 files)
[2026-12-21 20:37:38.792 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl
[2026-12-21 20:37:38.793 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang
[2026-12-21 20:37:38.793 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core
[2026-12-21 20:37:38.793 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src
[2026-12-21 20:37:38.793 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main
[2026-12-21 20:37:38.793 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java
[2026-12-21 20:37:38.794 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org
[2026-12-21 20:37:38.794 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache
[2026-12-21 20:37:38.795 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel
[2026-12-21 20:37:38.795 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl
[2026-12-21 20:37:38.796 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang
[2026-12-21 20:37:38.796 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core
[2026-12-21 20:37:38.796 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 20:37:38.796 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 20:37:38.796 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands/ai (3 files)
[2026-12-21 20:37:38.796 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core/commands (3 files)
[2026-12-21 20:37:38.796 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang/core (3 files)
[2026-12-21 20:37:38.796 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl/jbang (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel/dsl (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache/camel (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org/apache (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java/org (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main/java (3 files)
[2026-12-21 20:37:38.797 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/main (3 files)
[2026-12-21 20:37:38.797 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test
[2026-12-21 20:37:38.797 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java
[2026-12-21 20:37:38.797 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org
[2026-12-21 20:37:38.797 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache
[2026-12-21 20:37:38.798 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel
[2026-12-21 20:37:38.798 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl
[2026-12-21 20:37:38.798 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang
[2026-12-21 20:37:38.798 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core
[2026-12-21 20:37:38.799 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands
[2026-12-21 20:37:38.799 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai
[2026-12-21 20:37:38.799 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands/ai (1 files)
[2026-12-21 20:37:38.799 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core/commands (1 files)
[2026-12-21 20:37:38.799 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang/core (1 files)
[2026-12-21 20:37:38.799 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl/jbang (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel/dsl (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache/camel (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org/apache (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java/org (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test/java (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src/test (1 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core/src (4 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang/camel-jbang-core (4 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl/camel-jbang (4 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs/dsl (4 files)
[2026-12-21 20:37:38.800 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.APcASm/Files/rhs (6 files)
[2026-12-21 20:37:38.800 Main.java:603] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 20:37:39.887 Main.java:788] processFiles: end
[2026-12-21 20:37:39.892 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.897 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.897 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.900 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.900 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.902 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.902 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.903 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.904 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.904 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.904 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.905 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.905 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.910 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.911 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.914 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.915 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.916 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.916 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.917 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.917 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.918 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:39.918 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:39.918 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:42.814 Main.java:490] executeScript: start - Shell
[2026-12-21 20:37:48.077 Main.java:536] executeScript: end - Shell
[2026-12-21 20:37:48.077 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:37:48.626] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:37:48.627] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.APcASm/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:48.938] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:49.079] [novel_components.py:116] parse_diff_file_novels END count=1890
[Python] [2026-12-21 20:37:49.249] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.APcASm/Files/lhs.json' components=31 novel_ids=1890
[Python] [2026-12-21 20:37:49.272] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.APcASm/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:49.539] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:49.668] [novel_components.py:116] parse_diff_file_novels END count=1890
[Python] [2026-12-21 20:37:49.822] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.APcASm/Files/rhs.json' components=12 novel_ids=1890
[Python] [2026-12-21 20:37:49.841] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:49.970] [novel_components.py:116] parse_diff_file_novels END count=1890
[Python] [2026-12-21 20:37:49.970] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.APcASm/Files/result.txt'
[Python] [2026-12-21 20:37:50.046] [novel_components.py:140] parse_diff_file_unchangeds END count=38752
[Python] [2026-12-21 20:37:50.528] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:37:50.528] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=15 lhs=40
[Python] [2026-12-21 20:37:50.528] [novel_components.py:1159] unify_comps loop START
[2026-12-21 20:37:50.664 Main.java:536] executeScript: end - Python
[2026-12-21 20:37:50.665 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:37:50.733 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:37:50.733 Main.java:436] main: end

====================================================================================================
```

## [4/20] apache/hadoop baaeebe5e4

`run=167352ad9950` · http=202 · status=done · trace lines=141

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:37:54.137 Main.java:291] main: start
[2026-12-21 20:37:54.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs
[2026-12-21 20:37:54.149 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project
[2026-12-21 20:37:54.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common
[2026-12-21 20:37:54.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src
[2026-12-21 20:37:54.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main
[2026-12-21 20:37:54.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java
[2026-12-21 20:37:54.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org
[2026-12-21 20:37:54.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache
[2026-12-21 20:37:54.153 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop
[2026-12-21 20:37:54.155 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto
[2026-12-21 20:37:54.155 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key
[2026-12-21 20:37:54.155 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 20:37:54.156 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 20:37:54.157 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 20:37:54.158 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 20:37:54.158 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:37:54.160 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org/apache (1 files)
[2026-12-21 20:37:54.160 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java/org (1 files)
[2026-12-21 20:37:54.160 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main/java (1 files)
[2026-12-21 20:37:54.160 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/main (1 files)
[2026-12-21 20:37:54.161 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test
[2026-12-21 20:37:54.161 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java
[2026-12-21 20:37:54.161 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org
[2026-12-21 20:37:54.161 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache
[2026-12-21 20:37:54.162 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop
[2026-12-21 20:37:54.162 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto
[2026-12-21 20:37:54.162 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key
[2026-12-21 20:37:54.162 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org/apache (1 files)
[2026-12-21 20:37:54.163 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java/org (1 files)
[2026-12-21 20:37:54.164 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test/java (1 files)
[2026-12-21 20:37:54.164 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src/test (1 files)
[2026-12-21 20:37:54.164 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common/src (2 files)
[2026-12-21 20:37:54.164 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-common (2 files)
[2026-12-21 20:37:54.164 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms
[2026-12-21 20:37:54.165 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src
[2026-12-21 20:37:54.165 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src/site
[2026-12-21 20:37:54.165 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src/site/markdown
[2026-12-21 20:37:54.165 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src/site/markdown (0 files)
[2026-12-21 20:37:54.166 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src/site (0 files)
[2026-12-21 20:37:54.166 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms/src (0 files)
[2026-12-21 20:37:54.166 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project/hadoop-kms (0 files)
[2026-12-21 20:37:54.166 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs/hadoop-common-project (2 files)
[2026-12-21 20:37:54.166 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/lhs (2 files)
[2026-12-21 20:37:54.171 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:37:56.676 Main.java:788] processFiles: end
[2026-12-21 20:37:56.676 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs
[2026-12-21 20:37:56.676 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project
[2026-12-21 20:37:56.677 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common
[2026-12-21 20:37:56.677 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src
[2026-12-21 20:37:56.679 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main
[2026-12-21 20:37:56.679 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java
[2026-12-21 20:37:56.679 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org
[2026-12-21 20:37:56.679 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache
[2026-12-21 20:37:56.679 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop
[2026-12-21 20:37:56.680 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto
[2026-12-21 20:37:56.680 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key
[2026-12-21 20:37:56.680 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 20:37:56.680 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 20:37:56.681 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 20:37:56.681 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 20:37:56.681 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:37:56.683 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org/apache (1 files)
[2026-12-21 20:37:56.683 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java/org (1 files)
[2026-12-21 20:37:56.683 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main/java (1 files)
[2026-12-21 20:37:56.683 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/main (1 files)
[2026-12-21 20:37:56.683 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test
[2026-12-21 20:37:56.683 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key
[2026-12-21 20:37:56.684 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key/kms (1 files)
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto/key (1 files)
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop/crypto (1 files)
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org/apache (1 files)
[2026-12-21 20:37:56.685 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java/org (1 files)
[2026-12-21 20:37:56.686 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test/java (1 files)
[2026-12-21 20:37:56.687 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src/test (1 files)
[2026-12-21 20:37:56.687 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common/src (2 files)
[2026-12-21 20:37:56.687 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-common (2 files)
[2026-12-21 20:37:56.688 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms
[2026-12-21 20:37:56.688 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src
[2026-12-21 20:37:56.688 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src/site
[2026-12-21 20:37:56.688 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src/site/markdown
[2026-12-21 20:37:56.688 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src/site/markdown (0 files)
[2026-12-21 20:37:56.689 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src/site (0 files)
[2026-12-21 20:37:56.689 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms/src (0 files)
[2026-12-21 20:37:56.689 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project/hadoop-kms (0 files)
[2026-12-21 20:37:56.690 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs/hadoop-common-project (2 files)
[2026-12-21 20:37:56.690 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.aQOpxy/Files/rhs (2 files)
[2026-12-21 20:37:56.690 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:37:57.760 Main.java:788] processFiles: end
[2026-12-21 20:37:57.760 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:57.768 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:57.769 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:57.773 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:57.773 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:57.778 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:57.778 Main.java:798] assignDFSIds: start
[2026-12-21 20:37:57.781 Main.java:839] assignDFSIds: end
[2026-12-21 20:37:59.796 Main.java:490] executeScript: start - Shell
[2026-12-21 20:38:01.224 Main.java:536] executeScript: end - Shell
[2026-12-21 20:38:01.224 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:38:01.908] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:38:01.908] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.aQOpxy/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.033] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.130] [novel_components.py:116] parse_diff_file_novels END count=861
[Python] [2026-12-21 20:38:02.253] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.aQOpxy/Files/lhs.json' components=1 novel_ids=861
[Python] [2026-12-21 20:38:02.261] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.aQOpxy/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.396] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.491] [novel_components.py:116] parse_diff_file_novels END count=861
[Python] [2026-12-21 20:38:02.614] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.aQOpxy/Files/rhs.json' components=23 novel_ids=861
[Python] [2026-12-21 20:38:02.628] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.717] [novel_components.py:116] parse_diff_file_novels END count=861
[Python] [2026-12-21 20:38:02.717] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.aQOpxy/Files/result.txt'
[Python] [2026-12-21 20:38:02.768] [novel_components.py:140] parse_diff_file_unchangeds END count=26029
[Python] [2026-12-21 20:38:03.023] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:38:03.023] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=27 lhs=1
[Python] [2026-12-21 20:38:03.023] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:38:03.075] [novel_components.py:1180] unify_comps loop END pairs=1
[Python] [2026-12-21 20:38:03.075] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:38:03.075] [novel_components.py:1185] unmatched_sinks END count=26
[Python] [2026-12-21 20:38:03.075] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.aQOpxy/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 20:38:03.246] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.aQOpxy/Files/diff_components.json' components=23
[Python] [2026-12-21 20:38:03.246] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.aQOpxy/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 20:38:03.249] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.aQOpxy/Files/diff_nodes.json' components=23
[Python] [2026-12-21 20:38:03.250] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:38:03.250] [novel_components.py:1199] after __main__ body
[2026-12-21 20:38:03.359 Main.java:536] executeScript: end - Python
[2026-12-21 20:38:03.362 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:38:03.431 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:38:03.431 Main.java:436] main: end

====================================================================================================
```

## [5/20] apache/hbase 83349f1193

`run=f7a2dc12fe26` · http=202 · status=failed · trace lines=124

- outputs/log.txt: not produced (run failed)

```text
[2026-12-21 20:38:08.168 Main.java:291] main: start
[2026-12-21 20:38:08.178 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs
[2026-12-21 20:38:08.179 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server
[2026-12-21 20:38:08.180 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src
[2026-12-21 20:38:08.181 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main
[2026-12-21 20:38:08.181 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java
[2026-12-21 20:38:08.181 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org
[2026-12-21 20:38:08.181 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache
[2026-12-21 20:38:08.184 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop
[2026-12-21 20:38:08.184 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase
[2026-12-21 20:38:08.184 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io
[2026-12-21 20:38:08.184 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 20:38:08.185 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 20:38:08.185 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 20:38:08.186 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 20:38:08.187 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache/hadoop (2 files)
[2026-12-21 20:38:08.187 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org/apache (2 files)
[2026-12-21 20:38:08.187 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java/org (2 files)
[2026-12-21 20:38:08.187 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main/java (2 files)
[2026-12-21 20:38:08.188 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/main (2 files)
[2026-12-21 20:38:08.188 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test
[2026-12-21 20:38:08.188 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java
[2026-12-21 20:38:08.189 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org
[2026-12-21 20:38:08.189 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache
[2026-12-21 20:38:08.190 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop
[2026-12-21 20:38:08.190 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase
[2026-12-21 20:38:08.193 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io
[2026-12-21 20:38:08.193 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 20:38:08.196 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 20:38:08.196 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 20:38:08.196 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 20:38:08.196 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache/hadoop (2 files)
[2026-12-21 20:38:08.197 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org/apache (2 files)
[2026-12-21 20:38:08.197 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java/org (2 files)
[2026-12-21 20:38:08.197 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test/java (2 files)
[2026-12-21 20:38:08.197 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src/test (2 files)
[2026-12-21 20:38:08.197 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server/src (4 files)
[2026-12-21 20:38:08.199 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs/hbase-server (4 files)
[2026-12-21 20:38:08.199 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/lhs (4 files)
[2026-12-21 20:38:08.204 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:38:11.310 Main.java:788] processFiles: end
[2026-12-21 20:38:11.311 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs
[2026-12-21 20:38:11.312 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server
[2026-12-21 20:38:11.312 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src
[2026-12-21 20:38:11.312 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main
[2026-12-21 20:38:11.313 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java
[2026-12-21 20:38:11.313 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org
[2026-12-21 20:38:11.313 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache
[2026-12-21 20:38:11.313 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop
[2026-12-21 20:38:11.316 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase
[2026-12-21 20:38:11.316 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io
[2026-12-21 20:38:11.316 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 20:38:11.316 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache/hadoop (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org/apache (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java/org (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main/java (2 files)
[2026-12-21 20:38:11.317 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/main (2 files)
[2026-12-21 20:38:11.317 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test
[2026-12-21 20:38:11.317 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io
[2026-12-21 20:38:11.318 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io/hfile (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase/io (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop/hbase (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache/hadoop (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org/apache (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java/org (2 files)
[2026-12-21 20:38:11.321 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test/java (2 files)
[2026-12-21 20:38:11.322 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src/test (2 files)
[2026-12-21 20:38:11.322 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server/src (4 files)
[2026-12-21 20:38:11.322 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs/hbase-server (4 files)
[2026-12-21 20:38:11.322 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.6Ec6uH/Files/rhs (4 files)
[2026-12-21 20:38:11.322 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:38:12.253 Main.java:788] processFiles: end
[2026-12-21 20:38:12.265 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.273 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.273 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.276 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.276 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.280 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.280 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.283 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.283 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.289 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.289 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.295 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.295 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.298 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:12.298 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:12.303 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:15.501 Main.java:490] executeScript: start - Shell
[2026-12-21 20:38:18.361 Main.java:536] executeScript: end - Shell
[2026-12-21 20:38:18.362 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:38:19.146] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:38:19.146] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:19.377] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:19.527] [novel_components.py:116] parse_diff_file_novels END count=1289
[Python] [2026-12-21 20:38:19.682] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/lhs.json' components=2 novel_ids=1289
[Python] [2026-12-21 20:38:19.697] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:19.931] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:20.085] [novel_components.py:116] parse_diff_file_novels END count=1289
[Python] [2026-12-21 20:38:20.273] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/rhs.json' components=26 novel_ids=1289
[Python] [2026-12-21 20:38:20.311] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:20.464] [novel_components.py:116] parse_diff_file_novels END count=1289
[Python] [2026-12-21 20:38:20.464] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/result.txt'
[Python] [2026-12-21 20:38:20.542] [novel_components.py:140] parse_diff_file_unchangeds END count=43275
[Python] [2026-12-21 20:38:21.022] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:38:21.023] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=32 lhs=2
[Python] [2026-12-21 20:38:21.023] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:38:21.231] [novel_components.py:1180] unify_comps loop END pairs=2
[Python] [2026-12-21 20:38:21.231] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:38:21.231] [novel_components.py:1185] unmatched_sinks END count=30
[Python] [2026-12-21 20:38:21.231] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.6Ec6uH/Files/diff_components.json' unify_comps=2
[2026-12-21 20:38:21.388 Main.java:536] executeScript: end - Python
[2026-12-21 20:38:21.389 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:38:21.470 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:38:21.470 Main.java:436] main: end

====================================================================================================
```

## [6/20] apache/kafka 31636802a6

`run=9129015fdd31` · http=202 · status=failed · trace lines=8

- outputs/log.txt: not produced (run failed)

```text
[2026-12-21 20:38:25.098 Main.java:291] main: start
[2026-12-21 20:38:25.111 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.Qm4CCi/Files/lhs
[2026-12-21 20:38:25.112 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.Qm4CCi/Files/lhs/checkstyle
[2026-12-21 20:38:25.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.Qm4CCi/Files/lhs/checkstyle (0 files)
[2026-12-21 20:38:25.115 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.Qm4CCi/Files/lhs (0 files)
[2026-12-21 20:38:25.121 Main.java:603] processFiles: start (files=0, startUniqueId=1)
[2026-12-21 20:38:25.125 Main.java:788] processFiles: end
[2026-12-21 20:38:25.126 Main.java:436] main: end

====================================================================================================
```

## [7/20] apache/kafka a1c6d68ef9

`run=61f24b887238` · http=202 · status=done · trace lines=121

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:38:28.438 Main.java:291] main: start
[2026-12-21 20:38:28.448 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs
[2026-12-21 20:38:28.449 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients
[2026-12-21 20:38:28.451 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src
[2026-12-21 20:38:28.451 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main
[2026-12-21 20:38:28.452 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java
[2026-12-21 20:38:28.452 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org
[2026-12-21 20:38:28.452 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache
[2026-12-21 20:38:28.452 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka
[2026-12-21 20:38:28.454 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients
[2026-12-21 20:38:28.454 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer
[2026-12-21 20:38:28.455 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 20:38:28.456 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 20:38:28.456 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 20:38:28.457 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka/clients (1 files)
[2026-12-21 20:38:28.457 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache/kafka (1 files)
[2026-12-21 20:38:28.457 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org/apache (1 files)
[2026-12-21 20:38:28.457 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java/org (1 files)
[2026-12-21 20:38:28.457 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main/java (1 files)
[2026-12-21 20:38:28.458 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/main (1 files)
[2026-12-21 20:38:28.458 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test
[2026-12-21 20:38:28.461 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java
[2026-12-21 20:38:28.461 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org
[2026-12-21 20:38:28.461 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache
[2026-12-21 20:38:28.462 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka
[2026-12-21 20:38:28.462 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients
[2026-12-21 20:38:28.462 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer
[2026-12-21 20:38:28.462 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 20:38:28.463 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 20:38:28.464 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 20:38:28.464 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka/clients (1 files)
[2026-12-21 20:38:28.464 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache/kafka (1 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org/apache (1 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java/org (1 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test/java (1 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src/test (1 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients/src (2 files)
[2026-12-21 20:38:28.465 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs/clients (2 files)
[2026-12-21 20:38:28.466 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/lhs (2 files)
[2026-12-21 20:38:28.471 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:38:31.421 Main.java:788] processFiles: end
[2026-12-21 20:38:31.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs
[2026-12-21 20:38:31.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients
[2026-12-21 20:38:31.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src
[2026-12-21 20:38:31.422 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main
[2026-12-21 20:38:31.423 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java
[2026-12-21 20:38:31.423 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org
[2026-12-21 20:38:31.424 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache
[2026-12-21 20:38:31.424 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka
[2026-12-21 20:38:31.424 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients
[2026-12-21 20:38:31.425 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer
[2026-12-21 20:38:31.425 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka/clients (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache/kafka (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org/apache (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java/org (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main/java (1 files)
[2026-12-21 20:38:31.426 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/main (1 files)
[2026-12-21 20:38:31.426 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test
[2026-12-21 20:38:31.427 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java
[2026-12-21 20:38:31.428 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org
[2026-12-21 20:38:31.429 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache
[2026-12-21 20:38:31.429 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka
[2026-12-21 20:38:31.429 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients
[2026-12-21 20:38:31.430 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer
[2026-12-21 20:38:31.431 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer/internals (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients/consumer (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka/clients (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache/kafka (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org/apache (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java/org (1 files)
[2026-12-21 20:38:31.431 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test/java (1 files)
[2026-12-21 20:38:31.432 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src/test (1 files)
[2026-12-21 20:38:31.432 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients/src (2 files)
[2026-12-21 20:38:31.432 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs/clients (2 files)
[2026-12-21 20:38:31.432 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.4SlSFR/Files/rhs (2 files)
[2026-12-21 20:38:31.432 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:38:32.443 Main.java:788] processFiles: end
[2026-12-21 20:38:32.443 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:32.450 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:32.451 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:32.454 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:32.455 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:32.486 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:32.486 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:32.494 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:36.570 Main.java:490] executeScript: start - Shell
[2026-12-21 20:38:38.049 Main.java:536] executeScript: end - Shell
[2026-12-21 20:38:38.050 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:38:38.606] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:38:38.607] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.4SlSFR/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:38.877] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:39.028] [novel_components.py:116] parse_diff_file_novels END count=236
[Python] [2026-12-21 20:38:39.194] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.4SlSFR/Files/lhs.json' components=1 novel_ids=236
[Python] [2026-12-21 20:38:39.211] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.4SlSFR/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:39.469] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:39.618] [novel_components.py:116] parse_diff_file_novels END count=236
[Python] [2026-12-21 20:38:39.784] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.4SlSFR/Files/rhs.json' components=3 novel_ids=236
[Python] [2026-12-21 20:38:39.803] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:39.951] [novel_components.py:116] parse_diff_file_novels END count=236
[Python] [2026-12-21 20:38:39.952] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.4SlSFR/Files/result.txt'
[Python] [2026-12-21 20:38:40.039] [novel_components.py:140] parse_diff_file_unchangeds END count=42774
[Python] [2026-12-21 20:38:40.479] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:38:40.479] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=3 lhs=1
[Python] [2026-12-21 20:38:40.479] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:38:40.489] [novel_components.py:1180] unify_comps loop END pairs=1
[Python] [2026-12-21 20:38:40.489] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:38:40.489] [novel_components.py:1185] unmatched_sinks END count=2
[Python] [2026-12-21 20:38:40.489] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.4SlSFR/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 20:38:40.516] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.4SlSFR/Files/diff_components.json' components=3
[Python] [2026-12-21 20:38:40.516] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.4SlSFR/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 20:38:40.517] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.4SlSFR/Files/diff_nodes.json' components=3
[Python] [2026-12-21 20:38:40.517] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:38:40.517] [novel_components.py:1199] after __main__ body
[2026-12-21 20:38:40.767 Main.java:536] executeScript: end - Python
[2026-12-21 20:38:40.768 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:38:40.835 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:38:40.835 Main.java:436] main: end

====================================================================================================
```

## [8/20] apache/maven 07a99131e3

`run=b1755451a35c` · http=202 · status=failed · trace lines=116

- outputs/log.txt: not produced (run failed)

```text
[2026-12-21 20:38:46.203 Main.java:291] main: start
[2026-12-21 20:38:46.213 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs
[2026-12-21 20:38:46.214 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl
[2026-12-21 20:38:46.215 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core
[2026-12-21 20:38:46.215 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src
[2026-12-21 20:38:46.215 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main
[2026-12-21 20:38:46.216 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java
[2026-12-21 20:38:46.216 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org
[2026-12-21 20:38:46.216 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache
[2026-12-21 20:38:46.217 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven
[2026-12-21 20:38:46.219 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal
[2026-12-21 20:38:46.219 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation
[2026-12-21 20:38:46.220 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl
[2026-12-21 20:38:46.221 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 20:38:46.221 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 20:38:46.221 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven/internal (1 files)
[2026-12-21 20:38:46.222 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache/maven (1 files)
[2026-12-21 20:38:46.222 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org/apache (1 files)
[2026-12-21 20:38:46.222 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java/org (1 files)
[2026-12-21 20:38:46.222 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main/java (1 files)
[2026-12-21 20:38:46.222 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/main (1 files)
[2026-12-21 20:38:46.223 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test
[2026-12-21 20:38:46.223 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java
[2026-12-21 20:38:46.223 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org
[2026-12-21 20:38:46.223 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache
[2026-12-21 20:38:46.224 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven
[2026-12-21 20:38:46.224 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal
[2026-12-21 20:38:46.224 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation
[2026-12-21 20:38:46.225 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl
[2026-12-21 20:38:46.225 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 20:38:46.225 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 20:38:46.225 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven/internal (1 files)
[2026-12-21 20:38:46.225 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache/maven (1 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org/apache (1 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java/org (1 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test/java (1 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src/test (1 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core/src (2 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl/maven-core (2 files)
[2026-12-21 20:38:46.226 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs/impl (2 files)
[2026-12-21 20:38:46.227 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/lhs (2 files)
[2026-12-21 20:38:46.229 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:38:48.006 Main.java:788] processFiles: end
[2026-12-21 20:38:48.006 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs
[2026-12-21 20:38:48.007 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl
[2026-12-21 20:38:48.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core
[2026-12-21 20:38:48.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src
[2026-12-21 20:38:48.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main
[2026-12-21 20:38:48.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java
[2026-12-21 20:38:48.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org
[2026-12-21 20:38:48.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache
[2026-12-21 20:38:48.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven
[2026-12-21 20:38:48.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal
[2026-12-21 20:38:48.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation
[2026-12-21 20:38:48.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven/internal (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache/maven (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org/apache (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java/org (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main/java (1 files)
[2026-12-21 20:38:48.011 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/main (1 files)
[2026-12-21 20:38:48.012 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test
[2026-12-21 20:38:48.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java
[2026-12-21 20:38:48.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org
[2026-12-21 20:38:48.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache
[2026-12-21 20:38:48.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven
[2026-12-21 20:38:48.018 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal
[2026-12-21 20:38:48.019 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation
[2026-12-21 20:38:48.019 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl
[2026-12-21 20:38:48.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation/impl (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal/transformation (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven/internal (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache/maven (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org/apache (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java/org (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test/java (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src/test (1 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core/src (2 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl/maven-core (2 files)
[2026-12-21 20:38:48.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs/impl (2 files)
[2026-12-21 20:38:48.021 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.J44vO4/Files/rhs (2 files)
[2026-12-21 20:38:48.021 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:38:48.446 Main.java:788] processFiles: end
[2026-12-21 20:38:48.446 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:48.450 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:48.450 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:48.455 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:48.455 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:48.456 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:48.456 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:48.457 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:49.298 Main.java:490] executeScript: start - Shell
[2026-12-21 20:38:49.758 Main.java:536] executeScript: end - Shell
[2026-12-21 20:38:49.761 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:38:50.351] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:38:50.351] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.J44vO4/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.386] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.420] [novel_components.py:116] parse_diff_file_novels END count=1085
[Python] [2026-12-21 20:38:50.456] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.J44vO4/Files/lhs.json' components=0 novel_ids=1085
[Python] [2026-12-21 20:38:50.458] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.J44vO4/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.500] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.535] [novel_components.py:116] parse_diff_file_novels END count=1085
[Python] [2026-12-21 20:38:50.576] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.J44vO4/Files/rhs.json' components=20 novel_ids=1085
[Python] [2026-12-21 20:38:50.578] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.611] [novel_components.py:116] parse_diff_file_novels END count=1085
[Python] [2026-12-21 20:38:50.612] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.J44vO4/Files/result.txt'
[Python] [2026-12-21 20:38:50.630] [novel_components.py:140] parse_diff_file_unchangeds END count=10498
[Python] [2026-12-21 20:38:50.718] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:38:50.718] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=26 lhs=0
[Python] [2026-12-21 20:38:50.718] [novel_components.py:1159] unify_comps loop START
[2026-12-21 20:38:50.764 Main.java:536] executeScript: end - Python
[2026-12-21 20:38:50.765 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:38:50.835 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:38:50.835 Main.java:436] main: end

====================================================================================================
```

## [9/20] apache/ozone b389ef4869

`run=4929ee10b9b2` · http=202 · status=done · trace lines=209

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:38:53.821 Main.java:291] main: start
[2026-12-21 20:38:53.827 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs
[2026-12-21 20:38:53.828 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds
[2026-12-21 20:38:53.828 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework
[2026-12-21 20:38:53.828 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src
[2026-12-21 20:38:53.828 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main
[2026-12-21 20:38:53.829 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java
[2026-12-21 20:38:53.829 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org
[2026-12-21 20:38:53.829 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache
[2026-12-21 20:38:53.829 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop
[2026-12-21 20:38:53.830 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds
[2026-12-21 20:38:53.830 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:53.830 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 20:38:53.831 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 20:38:53.831 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:53.831 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:53.832 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:53.832 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org/apache (1 files)
[2026-12-21 20:38:53.832 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java/org (1 files)
[2026-12-21 20:38:53.832 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main/java (1 files)
[2026-12-21 20:38:53.832 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/main (1 files)
[2026-12-21 20:38:53.833 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test
[2026-12-21 20:38:53.833 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java
[2026-12-21 20:38:53.833 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org
[2026-12-21 20:38:53.834 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache
[2026-12-21 20:38:53.834 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop
[2026-12-21 20:38:53.834 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds
[2026-12-21 20:38:53.834 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:53.835 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 20:38:53.835 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org/apache (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java/org (1 files)
[2026-12-21 20:38:53.836 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test/java (1 files)
[2026-12-21 20:38:53.837 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src/test (1 files)
[2026-12-21 20:38:53.837 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework/src (2 files)
[2026-12-21 20:38:53.837 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds/framework (2 files)
[2026-12-21 20:38:53.837 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-hdds (2 files)
[2026-12-21 20:38:53.837 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone
[2026-12-21 20:38:53.837 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin
[2026-12-21 20:38:53.838 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src
[2026-12-21 20:38:53.838 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main
[2026-12-21 20:38:53.838 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java
[2026-12-21 20:38:53.838 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org
[2026-12-21 20:38:53.839 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache
[2026-12-21 20:38:53.839 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop
[2026-12-21 20:38:53.839 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds
[2026-12-21 20:38:53.839 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:53.839 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 20:38:53.840 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 20:38:53.840 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:53.840 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:53.840 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:53.840 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org/apache (1 files)
[2026-12-21 20:38:53.841 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java/org (1 files)
[2026-12-21 20:38:53.841 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main/java (1 files)
[2026-12-21 20:38:53.841 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src/main (1 files)
[2026-12-21 20:38:53.841 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin/src (1 files)
[2026-12-21 20:38:53.841 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/cli-admin (1 files)
[2026-12-21 20:38:53.842 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist
[2026-12-21 20:38:53.842 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src
[2026-12-21 20:38:53.842 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main
[2026-12-21 20:38:53.842 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main/smoketest
[2026-12-21 20:38:53.843 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main/smoketest/admincli
[2026-12-21 20:38:53.843 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main/smoketest/admincli (0 files)
[2026-12-21 20:38:53.843 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main/smoketest (0 files)
[2026-12-21 20:38:53.843 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src/main (0 files)
[2026-12-21 20:38:53.843 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist/src (0 files)
[2026-12-21 20:38:53.844 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone/dist (0 files)
[2026-12-21 20:38:53.844 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs/hadoop-ozone (1 files)
[2026-12-21 20:38:53.844 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/lhs (3 files)
[2026-12-21 20:38:53.847 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:38:55.327 Main.java:788] processFiles: end
[2026-12-21 20:38:55.327 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs
[2026-12-21 20:38:55.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds
[2026-12-21 20:38:55.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework
[2026-12-21 20:38:55.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src
[2026-12-21 20:38:55.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main
[2026-12-21 20:38:55.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java
[2026-12-21 20:38:55.329 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org
[2026-12-21 20:38:55.329 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache
[2026-12-21 20:38:55.329 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop
[2026-12-21 20:38:55.329 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds
[2026-12-21 20:38:55.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:55.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 20:38:55.330 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 20:38:55.330 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:55.330 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:55.330 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:55.330 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org/apache (1 files)
[2026-12-21 20:38:55.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java/org (1 files)
[2026-12-21 20:38:55.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main/java (1 files)
[2026-12-21 20:38:55.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/main (1 files)
[2026-12-21 20:38:55.331 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test
[2026-12-21 20:38:55.331 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java
[2026-12-21 20:38:55.331 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org
[2026-12-21 20:38:55.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache
[2026-12-21 20:38:55.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop
[2026-12-21 20:38:55.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds
[2026-12-21 20:38:55.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:55.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm/ha (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org/apache (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java/org (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test/java (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src/test (1 files)
[2026-12-21 20:38:55.333 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework/src (2 files)
[2026-12-21 20:38:55.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds/framework (2 files)
[2026-12-21 20:38:55.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-hdds (2 files)
[2026-12-21 20:38:55.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone
[2026-12-21 20:38:55.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin
[2026-12-21 20:38:55.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src
[2026-12-21 20:38:55.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main
[2026-12-21 20:38:55.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java
[2026-12-21 20:38:55.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org
[2026-12-21 20:38:55.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache
[2026-12-21 20:38:55.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop
[2026-12-21 20:38:55.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds
[2026-12-21 20:38:55.336 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:55.336 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 20:38:55.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 20:38:55.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:55.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:55.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:55.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org/apache (1 files)
[2026-12-21 20:38:55.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java/org (1 files)
[2026-12-21 20:38:55.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main/java (1 files)
[2026-12-21 20:38:55.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/main (1 files)
[2026-12-21 20:38:55.337 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test
[2026-12-21 20:38:55.337 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java
[2026-12-21 20:38:55.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org
[2026-12-21 20:38:55.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache
[2026-12-21 20:38:55.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop
[2026-12-21 20:38:55.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds
[2026-12-21 20:38:55.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm
[2026-12-21 20:38:55.339 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm/cli
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm/cli (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds/scm (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop/hdds (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache/hadoop (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org/apache (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java/org (1 files)
[2026-12-21 20:38:55.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test/java (1 files)
[2026-12-21 20:38:55.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src/test (1 files)
[2026-12-21 20:38:55.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin/src (2 files)
[2026-12-21 20:38:55.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/cli-admin (2 files)
[2026-12-21 20:38:55.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist
[2026-12-21 20:38:55.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src
[2026-12-21 20:38:55.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main
[2026-12-21 20:38:55.341 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main/smoketest
[2026-12-21 20:38:55.341 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main/smoketest/admincli
[2026-12-21 20:38:55.341 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main/smoketest/admincli (0 files)
[2026-12-21 20:38:55.341 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main/smoketest (0 files)
[2026-12-21 20:38:55.341 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src/main (0 files)
[2026-12-21 20:38:55.341 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist/src (0 files)
[2026-12-21 20:38:55.341 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone/dist (0 files)
[2026-12-21 20:38:55.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs/hadoop-ozone (2 files)
[2026-12-21 20:38:55.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2w2TV9/Files/rhs (4 files)
[2026-12-21 20:38:55.342 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:38:55.678 Main.java:788] processFiles: end
[2026-12-21 20:38:55.678 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.681 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:55.681 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.685 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:55.685 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.685 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:55.687 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.688 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:55.688 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.689 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:55.689 Main.java:798] assignDFSIds: start
[2026-12-21 20:38:55.691 Main.java:839] assignDFSIds: end
[2026-12-21 20:38:56.360 Main.java:490] executeScript: start - Shell
[2026-12-21 20:38:57.242 Main.java:536] executeScript: end - Shell
[2026-12-21 20:38:57.242 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:38:58.212] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:38:58.212] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.2w2TV9/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.231] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.249] [novel_components.py:116] parse_diff_file_novels END count=758
[Python] [2026-12-21 20:38:58.266] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.2w2TV9/Files/lhs.json' components=1 novel_ids=758
[Python] [2026-12-21 20:38:58.270] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.2w2TV9/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.297] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.311] [novel_components.py:116] parse_diff_file_novels END count=758
[Python] [2026-12-21 20:38:58.348] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.2w2TV9/Files/rhs.json' components=27 novel_ids=758
[Python] [2026-12-21 20:38:58.351] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.382] [novel_components.py:116] parse_diff_file_novels END count=758
[Python] [2026-12-21 20:38:58.383] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.2w2TV9/Files/result.txt'
[Python] [2026-12-21 20:38:58.399] [novel_components.py:140] parse_diff_file_unchangeds END count=3788
[Python] [2026-12-21 20:38:58.447] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:38:58.449] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=30 lhs=2
[Python] [2026-12-21 20:38:58.449] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:38:58.462] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:38:58.463] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:38:58.463] [novel_components.py:1185] unmatched_sinks END count=32
[Python] [2026-12-21 20:38:58.463] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.2w2TV9/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:38:58.515] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.2w2TV9/Files/diff_components.json' components=28
[Python] [2026-12-21 20:38:58.516] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.2w2TV9/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:38:58.524] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.2w2TV9/Files/diff_nodes.json' components=28
[Python] [2026-12-21 20:38:58.524] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:38:58.526] [novel_components.py:1199] after __main__ body
[2026-12-21 20:38:58.564 Main.java:536] executeScript: end - Python
[2026-12-21 20:38:58.567 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:38:58.623 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:38:58.623 Main.java:436] main: end

====================================================================================================
```

## [10/20] apache/pinot 5e05b9cf06

`run=d5a139d78930` · http=202 · status=done · trace lines=321

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:39:03.980 Main.java:291] main: start
[2026-12-21 20:39:03.987 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs
[2026-12-21 20:39:03.988 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common
[2026-12-21 20:39:03.991 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src
[2026-12-21 20:39:03.991 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main
[2026-12-21 20:39:03.991 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java
[2026-12-21 20:39:03.992 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org
[2026-12-21 20:39:03.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache
[2026-12-21 20:39:03.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot
[2026-12-21 20:39:03.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common
[2026-12-21 20:39:03.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils
[2026-12-21 20:39:03.994 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http
[2026-12-21 20:39:03.995 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http (1 files)
[2026-12-21 20:39:03.995 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common/utils (1 files)
[2026-12-21 20:39:03.996 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot/common (1 files)
[2026-12-21 20:39:03.996 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:03.996 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org/apache (1 files)
[2026-12-21 20:39:03.996 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java/org (1 files)
[2026-12-21 20:39:03.996 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main/java (1 files)
[2026-12-21 20:39:03.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src/main (1 files)
[2026-12-21 20:39:03.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common/src (1 files)
[2026-12-21 20:39:03.997 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-common (1 files)
[2026-12-21 20:39:03.997 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller
[2026-12-21 20:39:03.998 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src
[2026-12-21 20:39:03.998 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main
[2026-12-21 20:39:03.998 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java
[2026-12-21 20:39:03.998 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org
[2026-12-21 20:39:03.999 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache
[2026-12-21 20:39:04.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot
[2026-12-21 20:39:04.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller
[2026-12-21 20:39:04.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix
[2026-12-21 20:39:04.000 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core
[2026-12-21 20:39:04.001 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core (1 files)
[2026-12-21 20:39:04.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix (1 files)
[2026-12-21 20:39:04.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot/controller (2 files)
[2026-12-21 20:39:04.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache/pinot (2 files)
[2026-12-21 20:39:04.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org/apache (2 files)
[2026-12-21 20:39:04.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java/org (2 files)
[2026-12-21 20:39:04.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main/java (2 files)
[2026-12-21 20:39:04.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/main (2 files)
[2026-12-21 20:39:04.003 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test
[2026-12-21 20:39:04.003 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java
[2026-12-21 20:39:04.004 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org
[2026-12-21 20:39:04.004 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache
[2026-12-21 20:39:04.004 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache/pinot
[2026-12-21 20:39:04.004 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache/pinot/controller
[2026-12-21 20:39:04.005 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache/pinot/controller (1 files)
[2026-12-21 20:39:04.005 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache/pinot (1 files)
[2026-12-21 20:39:04.006 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org/apache (1 files)
[2026-12-21 20:39:04.006 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java/org (1 files)
[2026-12-21 20:39:04.006 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test/java (1 files)
[2026-12-21 20:39:04.007 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src/test (1 files)
[2026-12-21 20:39:04.007 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller/src (3 files)
[2026-12-21 20:39:04.007 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-controller (3 files)
[2026-12-21 20:39:04.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core
[2026-12-21 20:39:04.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src
[2026-12-21 20:39:04.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main
[2026-12-21 20:39:04.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java
[2026-12-21 20:39:04.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org
[2026-12-21 20:39:04.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache
[2026-12-21 20:39:04.010 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot
[2026-12-21 20:39:04.011 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core
[2026-12-21 20:39:04.011 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core/common
[2026-12-21 20:39:04.012 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core/common (1 files)
[2026-12-21 20:39:04.013 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot/core (1 files)
[2026-12-21 20:39:04.013 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:04.013 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org/apache (1 files)
[2026-12-21 20:39:04.013 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java/org (1 files)
[2026-12-21 20:39:04.013 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main/java (1 files)
[2026-12-21 20:39:04.014 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src/main (1 files)
[2026-12-21 20:39:04.014 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core/src (1 files)
[2026-12-21 20:39:04.014 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-core (1 files)
[2026-12-21 20:39:04.014 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion
[2026-12-21 20:39:04.014 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src
[2026-12-21 20:39:04.014 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main
[2026-12-21 20:39:04.015 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java
[2026-12-21 20:39:04.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org
[2026-12-21 20:39:04.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache
[2026-12-21 20:39:04.018 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache/pinot
[2026-12-21 20:39:04.018 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache/pinot/minion
[2026-12-21 20:39:04.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache/pinot/minion (1 files)
[2026-12-21 20:39:04.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:04.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org/apache (1 files)
[2026-12-21 20:39:04.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java/org (1 files)
[2026-12-21 20:39:04.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main/java (1 files)
[2026-12-21 20:39:04.020 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/main (1 files)
[2026-12-21 20:39:04.020 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test
[2026-12-21 20:39:04.021 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java
[2026-12-21 20:39:04.022 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org
[2026-12-21 20:39:04.022 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache
[2026-12-21 20:39:04.023 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache/pinot
[2026-12-21 20:39:04.023 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache/pinot/minion
[2026-12-21 20:39:04.023 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache/pinot/minion (1 files)
[2026-12-21 20:39:04.024 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache/pinot (1 files)
[2026-12-21 20:39:04.024 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org/apache (1 files)
[2026-12-21 20:39:04.025 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java/org (1 files)
[2026-12-21 20:39:04.025 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test/java (1 files)
[2026-12-21 20:39:04.025 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src/test (1 files)
[2026-12-21 20:39:04.025 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion/src (2 files)
[2026-12-21 20:39:04.025 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-minion (2 files)
[2026-12-21 20:39:04.026 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins
[2026-12-21 20:39:04.026 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks
[2026-12-21 20:39:04.026 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks
[2026-12-21 20:39:04.026 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src
[2026-12-21 20:39:04.026 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main
[2026-12-21 20:39:04.027 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java
[2026-12-21 20:39:04.028 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org
[2026-12-21 20:39:04.028 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache
[2026-12-21 20:39:04.029 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot
[2026-12-21 20:39:04.029 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin
[2026-12-21 20:39:04.029 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion
[2026-12-21 20:39:04.030 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks
[2026-12-21 20:39:04.030 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks (2 files)
[2026-12-21 20:39:04.030 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion (2 files)
[2026-12-21 20:39:04.031 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin (2 files)
[2026-12-21 20:39:04.031 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot (2 files)
[2026-12-21 20:39:04.031 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache (2 files)
[2026-12-21 20:39:04.031 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org (2 files)
[2026-12-21 20:39:04.032 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java (2 files)
[2026-12-21 20:39:04.032 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main (2 files)
[2026-12-21 20:39:04.032 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src (2 files)
[2026-12-21 20:39:04.032 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks (2 files)
[2026-12-21 20:39:04.032 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins/pinot-minion-tasks (2 files)
[2026-12-21 20:39:04.033 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs/pinot-plugins (2 files)
[2026-12-21 20:39:04.033 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/lhs (9 files)
[2026-12-21 20:39:04.041 Main.java:603] processFiles: start (files=9, startUniqueId=1)
[2026-12-21 20:39:08.327 Main.java:788] processFiles: end
[2026-12-21 20:39:08.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs
[2026-12-21 20:39:08.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common
[2026-12-21 20:39:08.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src
[2026-12-21 20:39:08.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main
[2026-12-21 20:39:08.328 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java
[2026-12-21 20:39:08.329 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org
[2026-12-21 20:39:08.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache
[2026-12-21 20:39:08.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot
[2026-12-21 20:39:08.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common
[2026-12-21 20:39:08.330 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils
[2026-12-21 20:39:08.331 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils/http (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common/utils (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot/common (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org/apache (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java/org (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main/java (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src/main (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common/src (1 files)
[2026-12-21 20:39:08.331 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-common (1 files)
[2026-12-21 20:39:08.331 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller
[2026-12-21 20:39:08.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src
[2026-12-21 20:39:08.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main
[2026-12-21 20:39:08.332 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java
[2026-12-21 20:39:08.333 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org
[2026-12-21 20:39:08.333 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache
[2026-12-21 20:39:08.333 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot
[2026-12-21 20:39:08.333 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller
[2026-12-21 20:39:08.333 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix
[2026-12-21 20:39:08.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix/core (1 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller/helix (1 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot/controller (2 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache/pinot (2 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org/apache (2 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java/org (2 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main/java (2 files)
[2026-12-21 20:39:08.334 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/main (2 files)
[2026-12-21 20:39:08.334 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test
[2026-12-21 20:39:08.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java
[2026-12-21 20:39:08.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org
[2026-12-21 20:39:08.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache
[2026-12-21 20:39:08.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache/pinot
[2026-12-21 20:39:08.335 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache/pinot/controller
[2026-12-21 20:39:08.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache/pinot/controller (1 files)
[2026-12-21 20:39:08.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache/pinot (1 files)
[2026-12-21 20:39:08.336 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org/apache (1 files)
[2026-12-21 20:39:08.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java/org (1 files)
[2026-12-21 20:39:08.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test/java (1 files)
[2026-12-21 20:39:08.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src/test (1 files)
[2026-12-21 20:39:08.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller/src (3 files)
[2026-12-21 20:39:08.337 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-controller (3 files)
[2026-12-21 20:39:08.337 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core
[2026-12-21 20:39:08.337 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core
[2026-12-21 20:39:08.338 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core/common
[2026-12-21 20:39:08.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core/common (1 files)
[2026-12-21 20:39:08.339 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot/core (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org/apache (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java/org (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main/java (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src/main (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core/src (1 files)
[2026-12-21 20:39:08.340 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-core (1 files)
[2026-12-21 20:39:08.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion
[2026-12-21 20:39:08.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src
[2026-12-21 20:39:08.340 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main
[2026-12-21 20:39:08.341 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java
[2026-12-21 20:39:08.342 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org
[2026-12-21 20:39:08.342 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache
[2026-12-21 20:39:08.342 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache/pinot
[2026-12-21 20:39:08.342 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache/pinot/minion
[2026-12-21 20:39:08.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache/pinot/minion (1 files)
[2026-12-21 20:39:08.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache/pinot (1 files)
[2026-12-21 20:39:08.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org/apache (1 files)
[2026-12-21 20:39:08.342 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java/org (1 files)
[2026-12-21 20:39:08.343 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main/java (1 files)
[2026-12-21 20:39:08.343 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/main (1 files)
[2026-12-21 20:39:08.343 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test
[2026-12-21 20:39:08.343 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java
[2026-12-21 20:39:08.343 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org
[2026-12-21 20:39:08.344 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache
[2026-12-21 20:39:08.344 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache/pinot
[2026-12-21 20:39:08.344 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache/pinot/minion
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache/pinot/minion (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache/pinot (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org/apache (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java/org (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test/java (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src/test (1 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion/src (2 files)
[2026-12-21 20:39:08.345 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-minion (2 files)
[2026-12-21 20:39:08.345 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins
[2026-12-21 20:39:08.345 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks
[2026-12-21 20:39:08.345 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks
[2026-12-21 20:39:08.346 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src
[2026-12-21 20:39:08.346 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main
[2026-12-21 20:39:08.346 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java
[2026-12-21 20:39:08.346 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org
[2026-12-21 20:39:08.346 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache
[2026-12-21 20:39:08.347 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot
[2026-12-21 20:39:08.347 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin
[2026-12-21 20:39:08.347 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion
[2026-12-21 20:39:08.348 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion/tasks (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin/minion (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot/plugin (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache/pinot (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org/apache (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java/org (2 files)
[2026-12-21 20:39:08.348 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main/java (2 files)
[2026-12-21 20:39:08.349 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src/main (2 files)
[2026-12-21 20:39:08.349 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks/src (2 files)
[2026-12-21 20:39:08.349 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks/pinot-minion-builtin-tasks (2 files)
[2026-12-21 20:39:08.349 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins/pinot-minion-tasks (2 files)
[2026-12-21 20:39:08.350 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs/pinot-plugins (2 files)
[2026-12-21 20:39:08.350 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.S8hOpW/Files/rhs (9 files)
[2026-12-21 20:39:08.350 Main.java:603] processFiles: start (files=9, startUniqueId=1)
[2026-12-21 20:39:10.053 Main.java:788] processFiles: end
[2026-12-21 20:39:10.067 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.072 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.072 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.075 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.075 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.079 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.079 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.084 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.084 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.098 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.098 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.112 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.112 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.113 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.113 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.114 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.114 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.114 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.115 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.115 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.115 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.116 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.116 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.116 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.116 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.116 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.117 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.117 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.117 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.118 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.119 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.120 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.120 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.121 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:10.121 Main.java:798] assignDFSIds: start
[2026-12-21 20:39:10.122 Main.java:839] assignDFSIds: end
[2026-12-21 20:39:17.031 Main.java:490] executeScript: start - Shell
[2026-12-21 20:39:42.052 Main.java:536] executeScript: end - Shell
[2026-12-21 20:39:42.068 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:39:42.806] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:39:42.807] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.S8hOpW/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:43.882] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:44.211] [novel_components.py:116] parse_diff_file_novels END count=563
[Python] [2026-12-21 20:39:44.676] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.S8hOpW/Files/lhs.json' components=0 novel_ids=563
[Python] [2026-12-21 20:39:44.733] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.S8hOpW/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:45.741] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:46.095] [novel_components.py:116] parse_diff_file_novels END count=563
[Python] [2026-12-21 20:39:46.569] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.S8hOpW/Files/rhs.json' components=23 novel_ids=563
[Python] [2026-12-21 20:39:46.627] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:46.949] [novel_components.py:116] parse_diff_file_novels END count=563
[Python] [2026-12-21 20:39:46.950] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.S8hOpW/Files/result.txt'
[Python] [2026-12-21 20:39:47.123] [novel_components.py:140] parse_diff_file_unchangeds END count=96287
[Python] [2026-12-21 20:39:49.325] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:39:49.325] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=37 lhs=0
[Python] [2026-12-21 20:39:49.325] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:39:49.693] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:39:49.693] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:39:49.693] [novel_components.py:1185] unmatched_sinks END count=37
[Python] [2026-12-21 20:39:49.693] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.S8hOpW/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:39:50.478] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.S8hOpW/Files/diff_components.json' components=23
[Python] [2026-12-21 20:39:50.479] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.S8hOpW/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:39:50.482] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.S8hOpW/Files/diff_nodes.json' components=23
[Python] [2026-12-21 20:39:50.482] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:39:50.482] [novel_components.py:1199] after __main__ body
[2026-12-21 20:39:50.763 Main.java:536] executeScript: end - Python
[2026-12-21 20:39:50.765 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:39:50.860 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:39:50.863 Main.java:436] main: end

====================================================================================================
```

## [11/20] apache/pulsar d6210341fb

`run=c40888c6c31c` · http=202 · status=done · trace lines=137

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:40:03.504 Main.java:291] main: start
[2026-12-21 20:40:03.510 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs
[2026-12-21 20:40:03.514 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage
[2026-12-21 20:40:03.515 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud
[2026-12-21 20:40:03.515 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src
[2026-12-21 20:40:03.515 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main
[2026-12-21 20:40:03.516 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java
[2026-12-21 20:40:03.516 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org
[2026-12-21 20:40:03.516 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache
[2026-12-21 20:40:03.516 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper
[2026-12-21 20:40:03.517 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger
[2026-12-21 20:40:03.517 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 20:40:03.517 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 20:40:03.517 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 20:40:03.518 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (2 files)
[2026-12-21 20:40:03.518 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud (2 files)
[2026-12-21 20:40:03.518 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org/apache (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java/org (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main/java (2 files)
[2026-12-21 20:40:03.519 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/main (2 files)
[2026-12-21 20:40:03.520 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test
[2026-12-21 20:40:03.520 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java
[2026-12-21 20:40:03.520 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org
[2026-12-21 20:40:03.520 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache
[2026-12-21 20:40:03.521 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper
[2026-12-21 20:40:03.521 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger
[2026-12-21 20:40:03.521 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 20:40:03.522 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 20:40:03.522 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 20:40:03.522 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (1 files)
[2026-12-21 20:40:03.522 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org/apache (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java/org (1 files)
[2026-12-21 20:40:03.523 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test/java (1 files)
[2026-12-21 20:40:03.524 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src/test (1 files)
[2026-12-21 20:40:03.524 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud/src (3 files)
[2026-12-21 20:40:03.524 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage/jcloud (3 files)
[2026-12-21 20:40:03.524 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs/tiered-storage (3 files)
[2026-12-21 20:40:03.524 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/lhs (3 files)
[2026-12-21 20:40:03.527 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:40:07.242 Main.java:788] processFiles: end
[2026-12-21 20:40:07.242 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs
[2026-12-21 20:40:07.242 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage
[2026-12-21 20:40:07.242 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache
[2026-12-21 20:40:07.243 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper
[2026-12-21 20:40:07.244 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger
[2026-12-21 20:40:07.244 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 20:40:07.244 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 20:40:07.245 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload/jcloud (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger/offload (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper/mledger (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache/bookkeeper (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org/apache (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java/org (2 files)
[2026-12-21 20:40:07.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main/java (2 files)
[2026-12-21 20:40:07.246 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/main (2 files)
[2026-12-21 20:40:07.246 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test
[2026-12-21 20:40:07.246 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java
[2026-12-21 20:40:07.246 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org
[2026-12-21 20:40:07.246 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache
[2026-12-21 20:40:07.246 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper
[2026-12-21 20:40:07.247 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger
[2026-12-21 20:40:07.247 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload
[2026-12-21 20:40:07.247 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud
[2026-12-21 20:40:07.247 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl
[2026-12-21 20:40:07.247 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud/impl (1 files)
[2026-12-21 20:40:07.247 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload/jcloud (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger/offload (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper/mledger (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache/bookkeeper (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org/apache (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java/org (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test/java (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src/test (1 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud/src (3 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage/jcloud (3 files)
[2026-12-21 20:40:07.248 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs/tiered-storage (3 files)
[2026-12-21 20:40:07.249 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.QBVDNr/Files/rhs (3 files)
[2026-12-21 20:40:07.249 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:40:08.514 Main.java:788] processFiles: end
[2026-12-21 20:40:08.514 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.519 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:08.521 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.522 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:08.523 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.525 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:08.525 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.525 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:08.525 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.526 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:08.526 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:08.530 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:10.045 Main.java:490] executeScript: start - Shell
[2026-12-21 20:40:21.943 Main.java:536] executeScript: end - Shell
[2026-12-21 20:40:21.945 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:40:22.582] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:40:22.582] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.QBVDNr/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.621] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.645] [novel_components.py:116] parse_diff_file_novels END count=511
[Python] [2026-12-21 20:40:22.678] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.QBVDNr/Files/lhs.json' components=0 novel_ids=511
[Python] [2026-12-21 20:40:22.680] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.QBVDNr/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.732] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.754] [novel_components.py:116] parse_diff_file_novels END count=511
[Python] [2026-12-21 20:40:22.796] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.QBVDNr/Files/rhs.json' components=21 novel_ids=511
[Python] [2026-12-21 20:40:22.801] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.822] [novel_components.py:116] parse_diff_file_novels END count=511
[Python] [2026-12-21 20:40:22.823] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.QBVDNr/Files/result.txt'
[Python] [2026-12-21 20:40:22.835] [novel_components.py:140] parse_diff_file_unchangeds END count=6622
[Python] [2026-12-21 20:40:22.922] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:40:22.923] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=30 lhs=0
[Python] [2026-12-21 20:40:22.923] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:40:22.935] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:40:22.935] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:40:22.935] [novel_components.py:1185] unmatched_sinks END count=30
[Python] [2026-12-21 20:40:22.935] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.QBVDNr/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:40:22.970] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.QBVDNr/Files/diff_components.json' components=21
[Python] [2026-12-21 20:40:22.970] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.QBVDNr/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:40:22.973] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.QBVDNr/Files/diff_nodes.json' components=21
[Python] [2026-12-21 20:40:22.973] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:40:22.973] [novel_components.py:1199] after __main__ body
[2026-12-21 20:40:23.024 Main.java:536] executeScript: end - Python
[2026-12-21 20:40:23.025 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:40:23.081 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:40:23.081 Main.java:436] main: end

====================================================================================================
```

## [12/20] apache/solr cc8b89afb7

`run=11f31b88f993` · http=202 · status=done · trace lines=101

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:40:27.016 Main.java:291] main: start
[2026-12-21 20:40:27.022 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs
[2026-12-21 20:40:27.023 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr
[2026-12-21 20:40:27.023 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core
[2026-12-21 20:40:27.023 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src
[2026-12-21 20:40:27.024 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java
[2026-12-21 20:40:27.024 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org
[2026-12-21 20:40:27.024 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache
[2026-12-21 20:40:27.024 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache/solr
[2026-12-21 20:40:27.025 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache/solr/search
[2026-12-21 20:40:27.026 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache/solr/search (1 files)
[2026-12-21 20:40:27.026 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache/solr (1 files)
[2026-12-21 20:40:27.026 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org/apache (1 files)
[2026-12-21 20:40:27.026 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java/org (1 files)
[2026-12-21 20:40:27.026 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/java (1 files)
[2026-12-21 20:40:27.027 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test
[2026-12-21 20:40:27.027 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org
[2026-12-21 20:40:27.027 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache
[2026-12-21 20:40:27.027 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache/solr
[2026-12-21 20:40:27.028 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache/solr/search
[2026-12-21 20:40:27.028 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache/solr/search (1 files)
[2026-12-21 20:40:27.028 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache/solr (1 files)
[2026-12-21 20:40:27.028 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org/apache (1 files)
[2026-12-21 20:40:27.028 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test/org (1 files)
[2026-12-21 20:40:27.029 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src/test (1 files)
[2026-12-21 20:40:27.029 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core/src (2 files)
[2026-12-21 20:40:27.029 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr/core (2 files)
[2026-12-21 20:40:27.029 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs/solr (2 files)
[2026-12-21 20:40:27.029 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/lhs (2 files)
[2026-12-21 20:40:27.032 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:40:28.630 Main.java:788] processFiles: end
[2026-12-21 20:40:28.630 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs
[2026-12-21 20:40:28.630 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr
[2026-12-21 20:40:28.630 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core
[2026-12-21 20:40:28.630 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src
[2026-12-21 20:40:28.630 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java
[2026-12-21 20:40:28.631 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org
[2026-12-21 20:40:28.631 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache
[2026-12-21 20:40:28.631 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache/solr
[2026-12-21 20:40:28.631 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache/solr/search
[2026-12-21 20:40:28.631 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache/solr/search (1 files)
[2026-12-21 20:40:28.632 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache/solr (1 files)
[2026-12-21 20:40:28.632 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org/apache (1 files)
[2026-12-21 20:40:28.632 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java/org (1 files)
[2026-12-21 20:40:28.632 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/java (1 files)
[2026-12-21 20:40:28.632 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test
[2026-12-21 20:40:28.632 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org
[2026-12-21 20:40:28.632 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache
[2026-12-21 20:40:28.632 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache/solr
[2026-12-21 20:40:28.633 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache/solr/search
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache/solr/search (1 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache/solr (1 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org/apache (1 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test/org (1 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src/test (1 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core/src (2 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr/core (2 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs/solr (2 files)
[2026-12-21 20:40:28.633 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.2NPAoX/Files/rhs (2 files)
[2026-12-21 20:40:28.634 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:40:28.892 Main.java:788] processFiles: end
[2026-12-21 20:40:28.892 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:28.894 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:28.894 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:28.895 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:28.895 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:28.896 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:28.896 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:28.898 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:29.303 Main.java:490] executeScript: start - Shell
[2026-12-21 20:40:29.594 Main.java:536] executeScript: end - Shell
[2026-12-21 20:40:29.595 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:40:30.108] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:40:30.108] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.2NPAoX/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.125] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.141] [novel_components.py:116] parse_diff_file_novels END count=605
[Python] [2026-12-21 20:40:30.159] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.2NPAoX/Files/lhs.json' components=3 novel_ids=605
[Python] [2026-12-21 20:40:30.161] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.2NPAoX/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.178] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.193] [novel_components.py:116] parse_diff_file_novels END count=605
[Python] [2026-12-21 20:40:30.210] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.2NPAoX/Files/rhs.json' components=5 novel_ids=605
[Python] [2026-12-21 20:40:30.212] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.227] [novel_components.py:116] parse_diff_file_novels END count=605
[Python] [2026-12-21 20:40:30.227] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.2NPAoX/Files/result.txt'
[Python] [2026-12-21 20:40:30.235] [novel_components.py:140] parse_diff_file_unchangeds END count=4380
[Python] [2026-12-21 20:40:30.266] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:40:30.266] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=5 lhs=4
[Python] [2026-12-21 20:40:30.266] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:40:30.268] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:40:30.268] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:40:30.269] [novel_components.py:1185] unmatched_sinks END count=9
[Python] [2026-12-21 20:40:30.269] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.2NPAoX/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:40:30.278] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.2NPAoX/Files/diff_components.json' components=8
[Python] [2026-12-21 20:40:30.279] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.2NPAoX/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:40:30.280] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.2NPAoX/Files/diff_nodes.json' components=8
[Python] [2026-12-21 20:40:30.280] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:40:30.280] [novel_components.py:1199] after __main__ body
[2026-12-21 20:40:30.314 Main.java:536] executeScript: end - Python
[2026-12-21 20:40:30.315 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:40:30.367 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:40:30.367 Main.java:436] main: end

====================================================================================================
```

## [13/20] apache/tika 94578a2010

`run=bb8fc9758423` · http=202 · status=failed · trace lines=124

- outputs/log.txt: not produced (run failed)

```text
[2026-12-21 20:40:36.035 Main.java:291] main: start
[2026-12-21 20:40:36.046 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs
[2026-12-21 20:40:36.047 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes
[2026-12-21 20:40:36.049 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core
[2026-12-21 20:40:36.050 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src
[2026-12-21 20:40:36.050 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main
[2026-12-21 20:40:36.050 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java
[2026-12-21 20:40:36.050 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org
[2026-12-21 20:40:36.051 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache
[2026-12-21 20:40:36.053 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika
[2026-12-21 20:40:36.053 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes
[2026-12-21 20:40:36.053 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core
[2026-12-21 20:40:36.054 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 20:40:36.055 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes (2 files)
[2026-12-21 20:40:36.055 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika (2 files)
[2026-12-21 20:40:36.056 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org/apache (2 files)
[2026-12-21 20:40:36.056 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java/org (2 files)
[2026-12-21 20:40:36.056 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main/java (2 files)
[2026-12-21 20:40:36.056 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src/main (2 files)
[2026-12-21 20:40:36.057 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core/src (2 files)
[2026-12-21 20:40:36.057 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-core (2 files)
[2026-12-21 20:40:36.057 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests
[2026-12-21 20:40:36.057 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src
[2026-12-21 20:40:36.058 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test
[2026-12-21 20:40:36.058 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java
[2026-12-21 20:40:36.058 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org
[2026-12-21 20:40:36.058 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache
[2026-12-21 20:40:36.059 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika
[2026-12-21 20:40:36.059 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes
[2026-12-21 20:40:36.060 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core
[2026-12-21 20:40:36.060 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 20:40:36.060 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes (2 files)
[2026-12-21 20:40:36.061 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika (2 files)
[2026-12-21 20:40:36.062 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache (2 files)
[2026-12-21 20:40:36.062 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org (2 files)
[2026-12-21 20:40:36.062 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test/java (2 files)
[2026-12-21 20:40:36.062 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src/test (2 files)
[2026-12-21 20:40:36.063 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests/src (2 files)
[2026-12-21 20:40:36.063 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes/tika-pipes-integration-tests (2 files)
[2026-12-21 20:40:36.063 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs/tika-pipes (4 files)
[2026-12-21 20:40:36.063 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/lhs (4 files)
[2026-12-21 20:40:36.069 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:40:38.592 Main.java:788] processFiles: end
[2026-12-21 20:40:38.592 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs
[2026-12-21 20:40:38.592 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes
[2026-12-21 20:40:38.593 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core
[2026-12-21 20:40:38.595 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src
[2026-12-21 20:40:38.595 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main
[2026-12-21 20:40:38.595 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java
[2026-12-21 20:40:38.596 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org
[2026-12-21 20:40:38.596 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache
[2026-12-21 20:40:38.596 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika
[2026-12-21 20:40:38.597 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes
[2026-12-21 20:40:38.597 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika/pipes (2 files)
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache/tika (2 files)
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org/apache (2 files)
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java/org (2 files)
[2026-12-21 20:40:38.597 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main/java (2 files)
[2026-12-21 20:40:38.598 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src/main (2 files)
[2026-12-21 20:40:38.598 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core/src (2 files)
[2026-12-21 20:40:38.598 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-core (2 files)
[2026-12-21 20:40:38.599 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests
[2026-12-21 20:40:38.599 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika
[2026-12-21 20:40:38.600 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes
[2026-12-21 20:40:38.601 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes/core (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika/pipes (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache/tika (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org/apache (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java/org (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test/java (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src/test (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests/src (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes/tika-pipes-integration-tests (2 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs/tika-pipes (4 files)
[2026-12-21 20:40:38.603 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ruyUe0/Files/rhs (4 files)
[2026-12-21 20:40:38.604 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:40:39.403 Main.java:788] processFiles: end
[2026-12-21 20:40:39.432 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.437 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.437 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.440 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.440 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.441 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.441 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.442 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.442 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.444 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.444 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.446 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.447 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.448 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:39.448 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:39.449 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:41.446 Main.java:490] executeScript: start - Shell
[2026-12-21 20:40:43.355 Main.java:536] executeScript: end - Shell
[2026-12-21 20:40:43.358 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:40:43.887] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:40:43.887] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.ruyUe0/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.037] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.132] [novel_components.py:116] parse_diff_file_novels END count=750
[Python] [2026-12-21 20:40:44.230] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.ruyUe0/Files/lhs.json' components=0 novel_ids=750
[Python] [2026-12-21 20:40:44.240] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.ruyUe0/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.380] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.472] [novel_components.py:116] parse_diff_file_novels END count=750
[Python] [2026-12-21 20:40:44.594] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.ruyUe0/Files/rhs.json' components=14 novel_ids=750
[Python] [2026-12-21 20:40:44.604] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.693] [novel_components.py:116] parse_diff_file_novels END count=750
[Python] [2026-12-21 20:40:44.693] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.ruyUe0/Files/result.txt'
[Python] [2026-12-21 20:40:44.744] [novel_components.py:140] parse_diff_file_unchangeds END count=28318
[Python] [2026-12-21 20:40:45.026] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:40:45.026] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=16 lhs=0
[Python] [2026-12-21 20:40:45.026] [novel_components.py:1159] unify_comps loop START
[2026-12-21 20:40:45.135 Main.java:536] executeScript: end - Python
[2026-12-21 20:40:45.135 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:40:45.203 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:40:45.203 Main.java:436] main: end

====================================================================================================
```

## [14/20] apache/tomcat 864e38e234

`run=1512b1470251` · http=202 · status=done · trace lines=77

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:40:49.434 Main.java:291] main: start
[2026-12-21 20:40:49.445 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs
[2026-12-21 20:40:49.446 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java
[2026-12-21 20:40:49.448 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org
[2026-12-21 20:40:49.448 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org/apache
[2026-12-21 20:40:49.449 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org/apache/coyote
[2026-12-21 20:40:49.450 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org/apache/coyote (1 files)
[2026-12-21 20:40:49.452 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org/apache (1 files)
[2026-12-21 20:40:49.452 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java/org (1 files)
[2026-12-21 20:40:49.452 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/java (1 files)
[2026-12-21 20:40:49.452 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/webapps
[2026-12-21 20:40:49.453 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/webapps/docs
[2026-12-21 20:40:49.453 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/webapps/docs (0 files)
[2026-12-21 20:40:49.453 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs/webapps (0 files)
[2026-12-21 20:40:49.453 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/lhs (1 files)
[2026-12-21 20:40:49.461 Main.java:603] processFiles: start (files=1, startUniqueId=1)
[2026-12-21 20:40:50.927 Main.java:788] processFiles: end
[2026-12-21 20:40:50.927 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs
[2026-12-21 20:40:50.927 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java
[2026-12-21 20:40:50.927 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org
[2026-12-21 20:40:50.928 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org/apache
[2026-12-21 20:40:50.928 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org/apache/coyote
[2026-12-21 20:40:50.928 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org/apache/coyote (1 files)
[2026-12-21 20:40:50.928 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org/apache (1 files)
[2026-12-21 20:40:50.928 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java/org (1 files)
[2026-12-21 20:40:50.928 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/java (1 files)
[2026-12-21 20:40:50.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test
[2026-12-21 20:40:50.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org
[2026-12-21 20:40:50.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org/apache
[2026-12-21 20:40:50.929 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org/apache/coyote
[2026-12-21 20:40:50.929 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org/apache/coyote (1 files)
[2026-12-21 20:40:50.930 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org/apache (1 files)
[2026-12-21 20:40:50.930 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test/org (1 files)
[2026-12-21 20:40:50.930 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/test (1 files)
[2026-12-21 20:40:50.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/webapps
[2026-12-21 20:40:50.930 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/webapps/docs
[2026-12-21 20:40:50.930 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/webapps/docs (0 files)
[2026-12-21 20:40:50.930 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs/webapps (0 files)
[2026-12-21 20:40:50.931 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.EQlNpV/Files/rhs (2 files)
[2026-12-21 20:40:50.931 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:40:51.108 Main.java:788] processFiles: end
[2026-12-21 20:40:51.108 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:51.110 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:51.110 Main.java:798] assignDFSIds: start
[2026-12-21 20:40:51.112 Main.java:839] assignDFSIds: end
[2026-12-21 20:40:51.429 Main.java:490] executeScript: start - Shell
[2026-12-21 20:40:51.571 Main.java:536] executeScript: end - Shell
[2026-12-21 20:40:51.571 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:40:52.141] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:40:52.141] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.EQlNpV/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.154] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.164] [novel_components.py:116] parse_diff_file_novels END count=181
[Python] [2026-12-21 20:40:52.175] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.EQlNpV/Files/lhs.json' components=0 novel_ids=181
[Python] [2026-12-21 20:40:52.176] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.EQlNpV/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.191] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.201] [novel_components.py:116] parse_diff_file_novels END count=181
[Python] [2026-12-21 20:40:52.216] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.EQlNpV/Files/rhs.json' components=1 novel_ids=181
[Python] [2026-12-21 20:40:52.217] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.228] [novel_components.py:116] parse_diff_file_novels END count=181
[Python] [2026-12-21 20:40:52.228] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.EQlNpV/Files/result.txt'
[Python] [2026-12-21 20:40:52.234] [novel_components.py:140] parse_diff_file_unchangeds END count=2738
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=1 lhs=0
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:40:52.257] [novel_components.py:1185] unmatched_sinks END count=1
[Python] [2026-12-21 20:40:52.257] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.EQlNpV/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:40:52.260] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.EQlNpV/Files/diff_components.json' components=1
[Python] [2026-12-21 20:40:52.260] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.EQlNpV/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:40:52.260] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.EQlNpV/Files/diff_nodes.json' components=1
[Python] [2026-12-21 20:40:52.261] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:40:52.261] [novel_components.py:1199] after __main__ body
[2026-12-21 20:40:52.290 Main.java:536] executeScript: end - Python
[2026-12-21 20:40:52.290 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:40:52.342 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:40:52.342 Main.java:436] main: end

====================================================================================================
```

## [15/20] jenkinsci/jenkins 89bf2a1d7a

`run=34d5c11caf81` · http=202 · status=done · trace lines=105

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:40:57.970 Main.java:291] main: start
[2026-12-21 20:40:57.990 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs
[2026-12-21 20:40:57.992 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core
[2026-12-21 20:40:57.992 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src
[2026-12-21 20:40:57.992 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main
[2026-12-21 20:40:57.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java
[2026-12-21 20:40:57.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins
[2026-12-21 20:40:57.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins/model
[2026-12-21 20:40:57.993 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins/model/dashboard
[2026-12-21 20:40:57.999 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins/model/dashboard (1 files)
[2026-12-21 20:40:57.999 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins/model (1 files)
[2026-12-21 20:40:57.999 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java/jenkins (1 files)
[2026-12-21 20:40:58.000 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main/java (1 files)
[2026-12-21 20:40:58.002 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src/main (1 files)
[2026-12-21 20:40:58.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core/src (1 files)
[2026-12-21 20:40:58.003 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/core (1 files)
[2026-12-21 20:40:58.003 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test
[2026-12-21 20:40:58.003 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src
[2026-12-21 20:40:58.003 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test
[2026-12-21 20:40:58.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java
[2026-12-21 20:40:58.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins
[2026-12-21 20:40:58.008 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins/model
[2026-12-21 20:40:58.009 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins/model/dashboard
[2026-12-21 20:40:58.009 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins/model/dashboard (1 files)
[2026-12-21 20:40:58.009 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins/model (1 files)
[2026-12-21 20:40:58.009 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java/jenkins (1 files)
[2026-12-21 20:40:58.010 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test/java (1 files)
[2026-12-21 20:40:58.015 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src/test (1 files)
[2026-12-21 20:40:58.015 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test/src (1 files)
[2026-12-21 20:40:58.015 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs/test (1 files)
[2026-12-21 20:40:58.016 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/lhs (2 files)
[2026-12-21 20:40:58.020 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:41:00.201 Main.java:788] processFiles: end
[2026-12-21 20:41:00.202 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs
[2026-12-21 20:41:00.202 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core
[2026-12-21 20:41:00.202 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src
[2026-12-21 20:41:00.203 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main
[2026-12-21 20:41:00.203 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java
[2026-12-21 20:41:00.203 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins
[2026-12-21 20:41:00.204 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins/model
[2026-12-21 20:41:00.204 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins/model/dashboard
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins/model/dashboard (1 files)
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins/model (1 files)
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java/jenkins (1 files)
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main/java (1 files)
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src/main (1 files)
[2026-12-21 20:41:00.204 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core/src (1 files)
[2026-12-21 20:41:00.205 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/core (1 files)
[2026-12-21 20:41:00.205 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test
[2026-12-21 20:41:00.205 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src
[2026-12-21 20:41:00.205 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test
[2026-12-21 20:41:00.206 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java
[2026-12-21 20:41:00.206 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins
[2026-12-21 20:41:00.206 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins/model
[2026-12-21 20:41:00.207 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins/model/dashboard
[2026-12-21 20:41:00.207 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins/model/dashboard (1 files)
[2026-12-21 20:41:00.207 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins/model (1 files)
[2026-12-21 20:41:00.207 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java/jenkins (1 files)
[2026-12-21 20:41:00.207 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test/java (1 files)
[2026-12-21 20:41:00.208 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src/test (1 files)
[2026-12-21 20:41:00.208 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test/src (1 files)
[2026-12-21 20:41:00.208 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs/test (1 files)
[2026-12-21 20:41:00.208 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.nmG8Em/Files/rhs (2 files)
[2026-12-21 20:41:00.209 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:41:00.785 Main.java:788] processFiles: end
[2026-12-21 20:41:00.786 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:00.789 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:00.789 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:00.792 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:00.792 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:00.796 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:00.796 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:00.801 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:01.841 Main.java:490] executeScript: start - Shell
[2026-12-21 20:41:02.312 Main.java:536] executeScript: end - Shell
[2026-12-21 20:41:02.313 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:41:02.854] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:41:02.854] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.nmG8Em/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:02.911] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:02.963] [novel_components.py:116] parse_diff_file_novels END count=275
[Python] [2026-12-21 20:41:03.021] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.nmG8Em/Files/lhs.json' components=0 novel_ids=275
[Python] [2026-12-21 20:41:03.024] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.nmG8Em/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:03.091] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:03.136] [novel_components.py:116] parse_diff_file_novels END count=275
[Python] [2026-12-21 20:41:03.190] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.nmG8Em/Files/rhs.json' components=7 novel_ids=275
[Python] [2026-12-21 20:41:03.198] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:03.243] [novel_components.py:116] parse_diff_file_novels END count=275
[Python] [2026-12-21 20:41:03.244] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.nmG8Em/Files/result.txt'
[Python] [2026-12-21 20:41:03.269] [novel_components.py:140] parse_diff_file_unchangeds END count=13076
[Python] [2026-12-21 20:41:03.419] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:41:03.419] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=7 lhs=0
[Python] [2026-12-21 20:41:03.419] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:41:03.424] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:41:03.424] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:41:03.424] [novel_components.py:1185] unmatched_sinks END count=7
[Python] [2026-12-21 20:41:03.424] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.nmG8Em/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:41:03.434] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.nmG8Em/Files/diff_components.json' components=7
[Python] [2026-12-21 20:41:03.436] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.nmG8Em/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:41:03.437] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.nmG8Em/Files/diff_nodes.json' components=7
[Python] [2026-12-21 20:41:03.438] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:41:03.438] [novel_components.py:1199] after __main__ body
[2026-12-21 20:41:03.491 Main.java:536] executeScript: end - Python
[2026-12-21 20:41:03.492 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:41:03.542 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:41:03.542 Main.java:436] main: end

====================================================================================================
```

## [16/20] jline/jline3 e06da6c398

`run=fd9a44efe56c` · http=202 · status=done · trace lines=161

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:41:09.284 Main.java:291] main: start
[2026-12-21 20:41:09.291 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs
[2026-12-21 20:41:09.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal
[2026-12-21 20:41:09.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src
[2026-12-21 20:41:09.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main
[2026-12-21 20:41:09.292 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java
[2026-12-21 20:41:09.293 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org
[2026-12-21 20:41:09.293 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline
[2026-12-21 20:41:09.293 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline/terminal
[2026-12-21 20:41:09.293 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline/terminal/spi
[2026-12-21 20:41:09.294 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline/terminal/spi (1 files)
[2026-12-21 20:41:09.294 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline/terminal (2 files)
[2026-12-21 20:41:09.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org/jline (2 files)
[2026-12-21 20:41:09.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java/org (2 files)
[2026-12-21 20:41:09.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main/java (2 files)
[2026-12-21 20:41:09.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src/main (2 files)
[2026-12-21 20:41:09.295 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal/src (2 files)
[2026-12-21 20:41:09.296 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal (2 files)
[2026-12-21 20:41:09.296 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm
[2026-12-21 20:41:09.296 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src
[2026-12-21 20:41:09.296 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main
[2026-12-21 20:41:09.297 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java
[2026-12-21 20:41:09.297 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org
[2026-12-21 20:41:09.297 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline
[2026-12-21 20:41:09.297 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal
[2026-12-21 20:41:09.298 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl
[2026-12-21 20:41:09.299 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm
[2026-12-21 20:41:09.299 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm (1 files)
[2026-12-21 20:41:09.300 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 20:41:09.300 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline/terminal (1 files)
[2026-12-21 20:41:09.300 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org/jline (1 files)
[2026-12-21 20:41:09.300 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java/org (1 files)
[2026-12-21 20:41:09.301 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main/java (1 files)
[2026-12-21 20:41:09.301 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src/main (1 files)
[2026-12-21 20:41:09.301 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm/src (1 files)
[2026-12-21 20:41:09.301 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-ffm (1 files)
[2026-12-21 20:41:09.302 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni
[2026-12-21 20:41:09.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src
[2026-12-21 20:41:09.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main
[2026-12-21 20:41:09.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java
[2026-12-21 20:41:09.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org
[2026-12-21 20:41:09.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline
[2026-12-21 20:41:09.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal
[2026-12-21 20:41:09.305 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl
[2026-12-21 20:41:09.307 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni
[2026-12-21 20:41:09.307 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni (1 files)
[2026-12-21 20:41:09.307 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 20:41:09.308 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline/terminal (1 files)
[2026-12-21 20:41:09.308 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org/jline (1 files)
[2026-12-21 20:41:09.308 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java/org (1 files)
[2026-12-21 20:41:09.308 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main/java (1 files)
[2026-12-21 20:41:09.308 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src/main (1 files)
[2026-12-21 20:41:09.309 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni/src (1 files)
[2026-12-21 20:41:09.309 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs/terminal-jni (1 files)
[2026-12-21 20:41:09.311 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/lhs (4 files)
[2026-12-21 20:41:09.318 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:41:11.408 Main.java:788] processFiles: end
[2026-12-21 20:41:11.409 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs
[2026-12-21 20:41:11.409 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal
[2026-12-21 20:41:11.409 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src
[2026-12-21 20:41:11.409 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main
[2026-12-21 20:41:11.410 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java
[2026-12-21 20:41:11.410 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org
[2026-12-21 20:41:11.412 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline
[2026-12-21 20:41:11.412 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline/terminal
[2026-12-21 20:41:11.412 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline/terminal/spi
[2026-12-21 20:41:11.412 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline/terminal/spi (1 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline/terminal (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org/jline (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java/org (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main/java (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src/main (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal/src (2 files)
[2026-12-21 20:41:11.413 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal (2 files)
[2026-12-21 20:41:11.413 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm
[2026-12-21 20:41:11.414 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src
[2026-12-21 20:41:11.414 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main
[2026-12-21 20:41:11.416 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java
[2026-12-21 20:41:11.416 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org
[2026-12-21 20:41:11.416 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline
[2026-12-21 20:41:11.417 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal
[2026-12-21 20:41:11.417 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl
[2026-12-21 20:41:11.417 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm
[2026-12-21 20:41:11.417 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl/ffm (1 files)
[2026-12-21 20:41:11.417 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 20:41:11.417 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline/terminal (1 files)
[2026-12-21 20:41:11.417 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org/jline (1 files)
[2026-12-21 20:41:11.417 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java/org (1 files)
[2026-12-21 20:41:11.418 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main/java (1 files)
[2026-12-21 20:41:11.418 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src/main (1 files)
[2026-12-21 20:41:11.420 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm/src (1 files)
[2026-12-21 20:41:11.420 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-ffm (1 files)
[2026-12-21 20:41:11.420 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni
[2026-12-21 20:41:11.420 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src
[2026-12-21 20:41:11.420 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl
[2026-12-21 20:41:11.421 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni
[2026-12-21 20:41:11.422 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl/jni (1 files)
[2026-12-21 20:41:11.424 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal/impl (1 files)
[2026-12-21 20:41:11.424 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline/terminal (1 files)
[2026-12-21 20:41:11.424 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org/jline (1 files)
[2026-12-21 20:41:11.424 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java/org (1 files)
[2026-12-21 20:41:11.424 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main/java (1 files)
[2026-12-21 20:41:11.425 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src/main (1 files)
[2026-12-21 20:41:11.425 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni/src (1 files)
[2026-12-21 20:41:11.425 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs/terminal-jni (1 files)
[2026-12-21 20:41:11.425 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.yqiN4A/Files/rhs (4 files)
[2026-12-21 20:41:11.425 Main.java:603] processFiles: start (files=4, startUniqueId=1)
[2026-12-21 20:41:11.892 Main.java:788] processFiles: end
[2026-12-21 20:41:11.893 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.893 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.893 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.894 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.894 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.895 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.895 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.897 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.897 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.901 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.901 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.903 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.903 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.903 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:11.904 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:11.904 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:13.129 Main.java:490] executeScript: start - Shell
[2026-12-21 20:41:14.054 Main.java:536] executeScript: end - Shell
[2026-12-21 20:41:14.054 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:41:14.622] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:41:14.622] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.yqiN4A/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.685] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.726] [novel_components.py:116] parse_diff_file_novels END count=330
[Python] [2026-12-21 20:41:14.769] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.yqiN4A/Files/lhs.json' components=6 novel_ids=330
[Python] [2026-12-21 20:41:14.773] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.yqiN4A/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.834] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.875] [novel_components.py:116] parse_diff_file_novels END count=330
[Python] [2026-12-21 20:41:14.920] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.yqiN4A/Files/rhs.json' components=7 novel_ids=330
[Python] [2026-12-21 20:41:14.925] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.968] [novel_components.py:116] parse_diff_file_novels END count=330
[Python] [2026-12-21 20:41:14.968] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.yqiN4A/Files/result.txt'
[Python] [2026-12-21 20:41:14.991] [novel_components.py:140] parse_diff_file_unchangeds END count=12650
[Python] [2026-12-21 20:41:15.092] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:41:15.093] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=11 lhs=6
[Python] [2026-12-21 20:41:15.093] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:41:15.105] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:41:15.105] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:41:15.105] [novel_components.py:1185] unmatched_sinks END count=17
[Python] [2026-12-21 20:41:15.105] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.yqiN4A/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:41:15.163] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.yqiN4A/Files/diff_components.json' components=13
[Python] [2026-12-21 20:41:15.163] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.yqiN4A/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:41:15.164] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.yqiN4A/Files/diff_nodes.json' components=13
[Python] [2026-12-21 20:41:15.165] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:41:15.165] [novel_components.py:1199] after __main__ body
[2026-12-21 20:41:15.215 Main.java:536] executeScript: end - Python
[2026-12-21 20:41:15.215 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:41:15.268 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:41:15.268 Main.java:436] main: end

====================================================================================================
```

## [17/20] langchain4j/langchain4j 9ec2a14a16

`run=9bb7a6e8e79b` · http=202 · status=done · trace lines=153

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:41:21.212 Main.java:291] main: start
[2026-12-21 20:41:21.223 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs
[2026-12-21 20:41:21.224 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j
[2026-12-21 20:41:21.226 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src
[2026-12-21 20:41:21.226 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main
[2026-12-21 20:41:21.227 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java
[2026-12-21 20:41:21.227 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev
[2026-12-21 20:41:21.227 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j
[2026-12-21 20:41:21.227 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service
[2026-12-21 20:41:21.228 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service/tool
[2026-12-21 20:41:21.230 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service/tool (1 files)
[2026-12-21 20:41:21.230 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j/service (1 files)
[2026-12-21 20:41:21.231 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev/langchain4j (1 files)
[2026-12-21 20:41:21.231 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java/dev (1 files)
[2026-12-21 20:41:21.231 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main/java (1 files)
[2026-12-21 20:41:21.231 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/main (1 files)
[2026-12-21 20:41:21.231 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test
[2026-12-21 20:41:21.232 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java
[2026-12-21 20:41:21.233 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev
[2026-12-21 20:41:21.233 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j
[2026-12-21 20:41:21.234 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service
[2026-12-21 20:41:21.234 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service/tool
[2026-12-21 20:41:21.235 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service/tool (2 files)
[2026-12-21 20:41:21.235 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j/service (2 files)
[2026-12-21 20:41:21.235 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev/langchain4j (2 files)
[2026-12-21 20:41:21.236 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java/dev (2 files)
[2026-12-21 20:41:21.236 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test/java (2 files)
[2026-12-21 20:41:21.237 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src/test (2 files)
[2026-12-21 20:41:21.237 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j/src (3 files)
[2026-12-21 20:41:21.237 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j (3 files)
[2026-12-21 20:41:21.238 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core
[2026-12-21 20:41:21.238 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src
[2026-12-21 20:41:21.238 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main
[2026-12-21 20:41:21.239 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java
[2026-12-21 20:41:21.239 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev
[2026-12-21 20:41:21.239 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j
[2026-12-21 20:41:21.239 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent
[2026-12-21 20:41:21.240 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool
[2026-12-21 20:41:21.240 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool (1 files)
[2026-12-21 20:41:21.241 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/agent (1 files)
[2026-12-21 20:41:21.241 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/internal
[2026-12-21 20:41:21.241 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j/internal (1 files)
[2026-12-21 20:41:21.242 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev/langchain4j (2 files)
[2026-12-21 20:41:21.244 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java/dev (2 files)
[2026-12-21 20:41:21.244 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main/java (2 files)
[2026-12-21 20:41:21.244 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src/main (2 files)
[2026-12-21 20:41:21.244 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core/src (2 files)
[2026-12-21 20:41:21.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs/langchain4j-core (2 files)
[2026-12-21 20:41:21.245 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/lhs (5 files)
[2026-12-21 20:41:21.251 Main.java:603] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 20:41:23.817 Main.java:788] processFiles: end
[2026-12-21 20:41:23.817 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs
[2026-12-21 20:41:23.818 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j
[2026-12-21 20:41:23.818 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src
[2026-12-21 20:41:23.818 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main
[2026-12-21 20:41:23.818 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java
[2026-12-21 20:41:23.818 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev
[2026-12-21 20:41:23.819 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j
[2026-12-21 20:41:23.819 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service
[2026-12-21 20:41:23.819 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service/tool
[2026-12-21 20:41:23.819 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service/tool (1 files)
[2026-12-21 20:41:23.819 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j/service (1 files)
[2026-12-21 20:41:23.819 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev/langchain4j (1 files)
[2026-12-21 20:41:23.819 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java/dev (1 files)
[2026-12-21 20:41:23.820 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main/java (1 files)
[2026-12-21 20:41:23.820 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/main (1 files)
[2026-12-21 20:41:23.820 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test
[2026-12-21 20:41:23.820 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java
[2026-12-21 20:41:23.820 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev
[2026-12-21 20:41:23.820 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j
[2026-12-21 20:41:23.821 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service
[2026-12-21 20:41:23.821 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service/tool
[2026-12-21 20:41:23.821 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service/tool (2 files)
[2026-12-21 20:41:23.821 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j/service (2 files)
[2026-12-21 20:41:23.821 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev/langchain4j (2 files)
[2026-12-21 20:41:23.821 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java/dev (2 files)
[2026-12-21 20:41:23.821 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test/java (2 files)
[2026-12-21 20:41:23.822 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src/test (2 files)
[2026-12-21 20:41:23.822 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j/src (3 files)
[2026-12-21 20:41:23.822 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j (3 files)
[2026-12-21 20:41:23.822 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core
[2026-12-21 20:41:23.822 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src
[2026-12-21 20:41:23.822 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main
[2026-12-21 20:41:23.823 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java
[2026-12-21 20:41:23.823 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev
[2026-12-21 20:41:23.823 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j
[2026-12-21 20:41:23.823 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent
[2026-12-21 20:41:23.823 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent/tool (1 files)
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/agent (1 files)
[2026-12-21 20:41:23.824 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/internal
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j/internal (1 files)
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev/langchain4j (2 files)
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java/dev (2 files)
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main/java (2 files)
[2026-12-21 20:41:23.824 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src/main (2 files)
[2026-12-21 20:41:23.825 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core/src (2 files)
[2026-12-21 20:41:23.825 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs/langchain4j-core (2 files)
[2026-12-21 20:41:23.825 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.XZa3Pl/Files/rhs (5 files)
[2026-12-21 20:41:23.825 Main.java:603] processFiles: start (files=5, startUniqueId=1)
[2026-12-21 20:41:24.266 Main.java:788] processFiles: end
[2026-12-21 20:41:24.267 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.268 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.268 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.269 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.269 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.270 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.270 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.270 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.270 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.275 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.275 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.279 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.280 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.280 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.282 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.282 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.283 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.283 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:24.283 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:24.284 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:25.695 Main.java:490] executeScript: start - Shell
[2026-12-21 20:41:27.642 Main.java:536] executeScript: end - Shell
[2026-12-21 20:41:27.643 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:41:28.178] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:41:28.178] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.265] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.317] [novel_components.py:116] parse_diff_file_novels END count=1028
[Python] [2026-12-21 20:41:28.374] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/lhs.json' components=5 novel_ids=1028
[Python] [2026-12-21 20:41:28.380] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.478] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.530] [novel_components.py:116] parse_diff_file_novels END count=1028
[Python] [2026-12-21 20:41:28.597] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/rhs.json' components=21 novel_ids=1028
[Python] [2026-12-21 20:41:28.604] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.654] [novel_components.py:116] parse_diff_file_novels END count=1028
[Python] [2026-12-21 20:41:28.655] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/result.txt'
[Python] [2026-12-21 20:41:28.681] [novel_components.py:140] parse_diff_file_unchangeds END count=15360
[Python] [2026-12-21 20:41:28.859] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:41:28.860] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=25 lhs=5
[Python] [2026-12-21 20:41:28.860] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:41:28.890] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:41:28.890] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:41:28.890] [novel_components.py:1185] unmatched_sinks END count=30
[Python] [2026-12-21 20:41:28.891] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:41:29.027] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/diff_components.json' components=26
[Python] [2026-12-21 20:41:29.027] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:41:29.030] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.XZa3Pl/Files/diff_nodes.json' components=26
[Python] [2026-12-21 20:41:29.030] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:41:29.030] [novel_components.py:1199] after __main__ body
[2026-12-21 20:41:29.090 Main.java:536] executeScript: end - Python
[2026-12-21 20:41:29.090 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:41:29.153 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:41:29.154 Main.java:436] main: end

====================================================================================================
```

## [18/20] netty/netty bccc62a8c3

`run=a91bcdfc2686` · http=202 · status=done · trace lines=129

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:41:35.004 Main.java:291] main: start
[2026-12-21 20:41:35.013 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs
[2026-12-21 20:41:35.014 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns
[2026-12-21 20:41:35.015 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src
[2026-12-21 20:41:35.015 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main
[2026-12-21 20:41:35.015 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java
[2026-12-21 20:41:35.016 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io
[2026-12-21 20:41:35.016 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty
[2026-12-21 20:41:35.016 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler
[2026-12-21 20:41:35.016 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec
[2026-12-21 20:41:35.017 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec/dns
[2026-12-21 20:41:35.018 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 20:41:35.018 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler/codec (3 files)
[2026-12-21 20:41:35.018 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty/handler (3 files)
[2026-12-21 20:41:35.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io/netty (3 files)
[2026-12-21 20:41:35.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java/io (3 files)
[2026-12-21 20:41:35.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main/java (3 files)
[2026-12-21 20:41:35.019 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/main (3 files)
[2026-12-21 20:41:35.019 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test
[2026-12-21 20:41:35.020 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java
[2026-12-21 20:41:35.020 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io
[2026-12-21 20:41:35.020 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty
[2026-12-21 20:41:35.020 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler
[2026-12-21 20:41:35.021 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec
[2026-12-21 20:41:35.021 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec/dns
[2026-12-21 20:41:35.021 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 20:41:35.021 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler/codec (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty/handler (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io/netty (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java/io (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test/java (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src/test (3 files)
[2026-12-21 20:41:35.022 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns/src (6 files)
[2026-12-21 20:41:35.023 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs/codec-dns (6 files)
[2026-12-21 20:41:35.023 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/lhs (6 files)
[2026-12-21 20:41:35.029 Main.java:603] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 20:41:36.804 Main.java:788] processFiles: end
[2026-12-21 20:41:36.805 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs
[2026-12-21 20:41:36.805 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns
[2026-12-21 20:41:36.805 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src
[2026-12-21 20:41:36.806 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main
[2026-12-21 20:41:36.806 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java
[2026-12-21 20:41:36.806 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io
[2026-12-21 20:41:36.806 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty
[2026-12-21 20:41:36.806 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler
[2026-12-21 20:41:36.807 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec
[2026-12-21 20:41:36.808 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec/dns
[2026-12-21 20:41:36.808 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 20:41:36.808 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler/codec (3 files)
[2026-12-21 20:41:36.808 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty/handler (3 files)
[2026-12-21 20:41:36.808 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io/netty (3 files)
[2026-12-21 20:41:36.810 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java/io (3 files)
[2026-12-21 20:41:36.810 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main/java (3 files)
[2026-12-21 20:41:36.810 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/main (3 files)
[2026-12-21 20:41:36.811 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test
[2026-12-21 20:41:36.811 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java
[2026-12-21 20:41:36.811 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io
[2026-12-21 20:41:36.811 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty
[2026-12-21 20:41:36.812 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler
[2026-12-21 20:41:36.812 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec
[2026-12-21 20:41:36.812 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec/dns
[2026-12-21 20:41:36.812 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec/dns (3 files)
[2026-12-21 20:41:36.812 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler/codec (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty/handler (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io/netty (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java/io (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test/java (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src/test (3 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns/src (6 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs/codec-dns (6 files)
[2026-12-21 20:41:36.813 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.t1uV1L/Files/rhs (6 files)
[2026-12-21 20:41:36.813 Main.java:603] processFiles: start (files=6, startUniqueId=1)
[2026-12-21 20:41:37.279 Main.java:788] processFiles: end
[2026-12-21 20:41:37.279 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.280 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.281 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.282 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.282 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.283 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.283 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.284 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.284 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.285 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.285 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.285 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.285 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.285 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.285 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.286 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.286 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.286 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.287 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.287 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.287 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.288 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:37.288 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:37.288 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:38.430 Main.java:490] executeScript: start - Shell
[2026-12-21 20:41:39.847 Main.java:536] executeScript: end - Shell
[2026-12-21 20:41:39.848 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:41:40.402] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:41:40.402] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.t1uV1L/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.459] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.496] [novel_components.py:116] parse_diff_file_novels END count=928
[Python] [2026-12-21 20:41:40.534] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.t1uV1L/Files/lhs.json' components=1 novel_ids=928
[Python] [2026-12-21 20:41:40.538] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.t1uV1L/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.610] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.646] [novel_components.py:116] parse_diff_file_novels END count=928
[Python] [2026-12-21 20:41:40.701] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.t1uV1L/Files/rhs.json' components=31 novel_ids=928
[Python] [2026-12-21 20:41:40.711] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.748] [novel_components.py:116] parse_diff_file_novels END count=928
[Python] [2026-12-21 20:41:40.748] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.t1uV1L/Files/result.txt'
[Python] [2026-12-21 20:41:40.782] [novel_components.py:140] parse_diff_file_unchangeds END count=10506
[Python] [2026-12-21 20:41:40.916] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:41:40.916] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=37 lhs=1
[Python] [2026-12-21 20:41:40.916] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:41:40.954] [novel_components.py:1180] unify_comps loop END pairs=1
[Python] [2026-12-21 20:41:40.954] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:41:40.954] [novel_components.py:1185] unmatched_sinks END count=36
[Python] [2026-12-21 20:41:40.954] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.t1uV1L/Files/diff_components.json' unify_comps=1
[Python] [2026-12-21 20:41:41.060] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.t1uV1L/Files/diff_components.json' components=31
[Python] [2026-12-21 20:41:41.061] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.t1uV1L/Files/diff_nodes.json' unify_comps=1
[Python] [2026-12-21 20:41:41.065] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.t1uV1L/Files/diff_nodes.json' components=31
[Python] [2026-12-21 20:41:41.065] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:41:41.065] [novel_components.py:1199] after __main__ body
[2026-12-21 20:41:41.114 Main.java:536] executeScript: end - Python
[2026-12-21 20:41:41.114 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:41:41.173 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:41:41.173 Main.java:436] main: end

====================================================================================================
```

## [19/20] netty/netty 0c931944de

`run=93c22bc188b9` · http=202 · status=done · trace lines=105

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:41:46.749 Main.java:291] main: start
[2026-12-21 20:41:46.754 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs
[2026-12-21 20:41:46.755 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler
[2026-12-21 20:41:46.755 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src
[2026-12-21 20:41:46.755 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main
[2026-12-21 20:41:46.756 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java
[2026-12-21 20:41:46.756 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io
[2026-12-21 20:41:46.756 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty
[2026-12-21 20:41:46.756 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty/handler
[2026-12-21 20:41:46.757 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty/handler/ssl
[2026-12-21 20:41:46.757 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty/handler/ssl (1 files)
[2026-12-21 20:41:46.758 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty/handler (1 files)
[2026-12-21 20:41:46.758 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io/netty (1 files)
[2026-12-21 20:41:46.758 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java/io (1 files)
[2026-12-21 20:41:46.758 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main/java (1 files)
[2026-12-21 20:41:46.758 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/main (1 files)
[2026-12-21 20:41:46.758 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test
[2026-12-21 20:41:46.759 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java
[2026-12-21 20:41:46.759 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io
[2026-12-21 20:41:46.759 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty
[2026-12-21 20:41:46.759 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty/handler
[2026-12-21 20:41:46.760 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty/handler/ssl
[2026-12-21 20:41:46.760 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty/handler/ssl (1 files)
[2026-12-21 20:41:46.760 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty/handler (1 files)
[2026-12-21 20:41:46.760 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io/netty (1 files)
[2026-12-21 20:41:46.760 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java/io (1 files)
[2026-12-21 20:41:46.761 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test/java (1 files)
[2026-12-21 20:41:46.761 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src/test (1 files)
[2026-12-21 20:41:46.761 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler/src (2 files)
[2026-12-21 20:41:46.761 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs/handler (2 files)
[2026-12-21 20:41:46.761 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/lhs (2 files)
[2026-12-21 20:41:46.764 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:41:48.300 Main.java:788] processFiles: end
[2026-12-21 20:41:48.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs
[2026-12-21 20:41:48.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler
[2026-12-21 20:41:48.300 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src
[2026-12-21 20:41:48.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main
[2026-12-21 20:41:48.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java
[2026-12-21 20:41:48.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io
[2026-12-21 20:41:48.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty
[2026-12-21 20:41:48.301 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty/handler
[2026-12-21 20:41:48.302 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty/handler/ssl
[2026-12-21 20:41:48.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty/handler/ssl (1 files)
[2026-12-21 20:41:48.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty/handler (1 files)
[2026-12-21 20:41:48.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io/netty (1 files)
[2026-12-21 20:41:48.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java/io (1 files)
[2026-12-21 20:41:48.302 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main/java (1 files)
[2026-12-21 20:41:48.303 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/main (1 files)
[2026-12-21 20:41:48.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test
[2026-12-21 20:41:48.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java
[2026-12-21 20:41:48.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io
[2026-12-21 20:41:48.303 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty
[2026-12-21 20:41:48.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty/handler
[2026-12-21 20:41:48.304 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty/handler/ssl
[2026-12-21 20:41:48.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty/handler/ssl (1 files)
[2026-12-21 20:41:48.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty/handler (1 files)
[2026-12-21 20:41:48.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io/netty (1 files)
[2026-12-21 20:41:48.304 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java/io (1 files)
[2026-12-21 20:41:48.305 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test/java (1 files)
[2026-12-21 20:41:48.305 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src/test (1 files)
[2026-12-21 20:41:48.305 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler/src (2 files)
[2026-12-21 20:41:48.305 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs/handler (2 files)
[2026-12-21 20:41:48.305 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.uf4iJ7/Files/rhs (2 files)
[2026-12-21 20:41:48.305 Main.java:603] processFiles: start (files=2, startUniqueId=1)
[2026-12-21 20:41:48.465 Main.java:788] processFiles: end
[2026-12-21 20:41:48.465 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:48.467 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:48.467 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:48.468 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:48.468 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:48.468 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:48.468 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:48.469 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:48.774 Main.java:490] executeScript: start - Shell
[2026-12-21 20:41:48.970 Main.java:536] executeScript: end - Shell
[2026-12-21 20:41:48.971 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:41:49.500] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:41:49.500] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.504] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.507] [novel_components.py:116] parse_diff_file_novels END count=671
[Python] [2026-12-21 20:41:49.511] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/lhs.json' components=1 novel_ids=671
[Python] [2026-12-21 20:41:49.511] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.517] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.520] [novel_components.py:116] parse_diff_file_novels END count=671
[Python] [2026-12-21 20:41:49.527] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/rhs.json' components=8 novel_ids=671
[Python] [2026-12-21 20:41:49.527] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.530] [novel_components.py:116] parse_diff_file_novels END count=671
[Python] [2026-12-21 20:41:49.530] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/result.txt'
[Python] [2026-12-21 20:41:49.532] [novel_components.py:140] parse_diff_file_unchangeds END count=676
[Python] [2026-12-21 20:41:49.540] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:41:49.541] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=8 lhs=2
[Python] [2026-12-21 20:41:49.541] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:41:49.542] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:41:49.542] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:41:49.542] [novel_components.py:1185] unmatched_sinks END count=10
[Python] [2026-12-21 20:41:49.542] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:41:49.548] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/diff_components.json' components=9
[Python] [2026-12-21 20:41:49.548] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:41:49.549] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.uf4iJ7/Files/diff_nodes.json' components=9
[Python] [2026-12-21 20:41:49.549] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:41:49.549] [novel_components.py:1199] after __main__ body
[2026-12-21 20:41:49.575 Main.java:536] executeScript: end - Python
[2026-12-21 20:41:49.575 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:41:49.628 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:41:49.628 Main.java:436] main: end

====================================================================================================
```

## [20/20] quarkusio/quarkus 9188b9cddc

`run=289f8eec1425` · http=202 · status=done · trace lines=153

- outputs/log.txt trace lines: identical to .jobs log

```text
[2026-12-21 20:41:55.070 Main.java:291] main: start
[2026-12-21 20:41:55.076 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs
[2026-12-21 20:41:55.077 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects
[2026-12-21 20:41:55.077 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive
[2026-12-21 20:41:55.077 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common
[2026-12-21 20:41:55.078 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor
[2026-12-21 20:41:55.078 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src
[2026-12-21 20:41:55.078 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main
[2026-12-21 20:41:55.078 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java
[2026-12-21 20:41:55.079 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org
[2026-12-21 20:41:55.079 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss
[2026-12-21 20:41:55.079 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy
[2026-12-21 20:41:55.079 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 20:41:55.080 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common
[2026-12-21 20:41:55.080 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor
[2026-12-21 20:41:55.081 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor (1 files)
[2026-12-21 20:41:55.081 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common (1 files)
[2026-12-21 20:41:55.081 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive (1 files)
[2026-12-21 20:41:55.081 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy (1 files)
[2026-12-21 20:41:55.082 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss (1 files)
[2026-12-21 20:41:55.082 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org (1 files)
[2026-12-21 20:41:55.082 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main/java (1 files)
[2026-12-21 20:41:55.082 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src/main (1 files)
[2026-12-21 20:41:55.082 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor/src (1 files)
[2026-12-21 20:41:55.083 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common/processor (1 files)
[2026-12-21 20:41:55.083 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/common (1 files)
[2026-12-21 20:41:55.083 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server
[2026-12-21 20:41:55.083 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime
[2026-12-21 20:41:55.083 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src
[2026-12-21 20:41:55.084 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main
[2026-12-21 20:41:55.084 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java
[2026-12-21 20:41:55.084 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org
[2026-12-21 20:41:55.085 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss
[2026-12-21 20:41:55.085 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy
[2026-12-21 20:41:55.085 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 20:41:55.085 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server
[2026-12-21 20:41:55.086 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core
[2026-12-21 20:41:55.086 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart
[2026-12-21 20:41:55.086 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart (1 files)
[2026-12-21 20:41:55.086 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org (2 files)
[2026-12-21 20:41:55.087 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main/java (2 files)
[2026-12-21 20:41:55.088 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src/main (2 files)
[2026-12-21 20:41:55.088 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime/src (2 files)
[2026-12-21 20:41:55.088 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server/runtime (2 files)
[2026-12-21 20:41:55.088 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive/server (2 files)
[2026-12-21 20:41:55.088 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects/resteasy-reactive (3 files)
[2026-12-21 20:41:55.089 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs/independent-projects (3 files)
[2026-12-21 20:41:55.089 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/lhs (3 files)
[2026-12-21 20:41:55.092 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:41:58.146 Main.java:788] processFiles: end
[2026-12-21 20:41:58.146 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs
[2026-12-21 20:41:58.146 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects
[2026-12-21 20:41:58.146 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive
[2026-12-21 20:41:58.147 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common
[2026-12-21 20:41:58.147 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor
[2026-12-21 20:41:58.147 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src
[2026-12-21 20:41:58.147 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main
[2026-12-21 20:41:58.147 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java
[2026-12-21 20:41:58.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org
[2026-12-21 20:41:58.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss
[2026-12-21 20:41:58.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy
[2026-12-21 20:41:58.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 20:41:58.148 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common
[2026-12-21 20:41:58.149 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common/processor (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive/common (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy/reactive (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss/resteasy (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org/jboss (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java/org (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main/java (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src/main (1 files)
[2026-12-21 20:41:58.149 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor/src (1 files)
[2026-12-21 20:41:58.150 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common/processor (1 files)
[2026-12-21 20:41:58.150 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/common (1 files)
[2026-12-21 20:41:58.150 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server
[2026-12-21 20:41:58.150 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime
[2026-12-21 20:41:58.150 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src
[2026-12-21 20:41:58.150 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main
[2026-12-21 20:41:58.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java
[2026-12-21 20:41:58.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org
[2026-12-21 20:41:58.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss
[2026-12-21 20:41:58.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy
[2026-12-21 20:41:58.151 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive
[2026-12-21 20:41:58.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server
[2026-12-21 20:41:58.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core
[2026-12-21 20:41:58.152 Main.java:556] getAllJavaFiles: start - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart
[2026-12-21 20:41:58.152 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core/multipart (1 files)
[2026-12-21 20:41:58.152 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server/core (2 files)
[2026-12-21 20:41:58.152 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive/server (2 files)
[2026-12-21 20:41:58.152 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy/reactive (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss/resteasy (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org/jboss (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java/org (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main/java (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src/main (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime/src (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server/runtime (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive/server (2 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects/resteasy-reactive (3 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs/independent-projects (3 files)
[2026-12-21 20:41:58.153 Main.java:588] getAllJavaFiles: end - /opt/diffmagic/workspace/run.ErL0ys/Files/rhs (3 files)
[2026-12-21 20:41:58.153 Main.java:603] processFiles: start (files=3, startUniqueId=1)
[2026-12-21 20:41:59.199 Main.java:788] processFiles: end
[2026-12-21 20:41:59.201 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.212 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:59.212 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.219 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:59.219 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.221 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:59.221 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.224 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:59.224 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.225 Main.java:839] assignDFSIds: end
[2026-12-21 20:41:59.225 Main.java:798] assignDFSIds: start
[2026-12-21 20:41:59.226 Main.java:839] assignDFSIds: end
[2026-12-21 20:42:02.514 Main.java:490] executeScript: start - Shell
[2026-12-21 20:42:04.905 Main.java:536] executeScript: end - Shell
[2026-12-21 20:42:04.907 Main.java:490] executeScript: start - Python
[Python] [2026-12-21 20:42:05.443] [novel_components.py:1067] __main__ block START
[Python] [2026-12-21 20:42:05.443] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.ErL0ys/Files/lhs.json' diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:05.617] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:05.741] [novel_components.py:116] parse_diff_file_novels END count=411
[Python] [2026-12-21 20:42:05.870] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.ErL0ys/Files/lhs.json' components=0 novel_ids=411
[Python] [2026-12-21 20:42:05.882] [novel_components.py:412] filter_novel_edges START json_path='/opt/diffmagic/workspace/run.ErL0ys/Files/rhs.json' diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:06.084] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:06.203] [novel_components.py:116] parse_diff_file_novels END count=411
[Python] [2026-12-21 20:42:06.337] [novel_components.py:490] filter_novel_edges END json_path='/opt/diffmagic/workspace/run.ErL0ys/Files/rhs.json' components=14 novel_ids=411
[Python] [2026-12-21 20:42:06.351] [novel_components.py:103] parse_diff_file_novels START diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:06.471] [novel_components.py:116] parse_diff_file_novels END count=411
[Python] [2026-12-21 20:42:06.472] [novel_components.py:127] parse_diff_file_unchangeds START diff_path='/opt/diffmagic/workspace/run.ErL0ys/Files/result.txt'
[Python] [2026-12-21 20:42:06.540] [novel_components.py:140] parse_diff_file_unchangeds END count=38081
[Python] [2026-12-21 20:42:06.855] [novel_components.py:1155] rhs_all_sinks / lhs_all_sinks START
[Python] [2026-12-21 20:42:06.856] [novel_components.py:1158] rhs_all_sinks / lhs_all_sinks END rhs=15 lhs=0
[Python] [2026-12-21 20:42:06.856] [novel_components.py:1159] unify_comps loop START
[Python] [2026-12-21 20:42:06.940] [novel_components.py:1180] unify_comps loop END pairs=0
[Python] [2026-12-21 20:42:06.940] [novel_components.py:1181] unmatched_sinks START
[Python] [2026-12-21 20:42:06.940] [novel_components.py:1185] unmatched_sinks END count=15
[Python] [2026-12-21 20:42:06.941] [novel_components.py:913] create_diff_components START output_path='/opt/diffmagic/workspace/run.ErL0ys/Files/diff_components.json' unify_comps=0
[Python] [2026-12-21 20:42:07.274] [novel_components.py:1063] create_diff_components END output_path='/opt/diffmagic/workspace/run.ErL0ys/Files/diff_components.json' components=14
[Python] [2026-12-21 20:42:07.274] [novel_components.py:649] create_diff_nodes START output_path='/opt/diffmagic/workspace/run.ErL0ys/Files/diff_nodes.json' unify_comps=0
[Python] [2026-12-21 20:42:07.276] [novel_components.py:730] create_diff_nodes END output_path='/opt/diffmagic/workspace/run.ErL0ys/Files/diff_nodes.json' components=14
[Python] [2026-12-21 20:42:07.276] [novel_components.py:1198] __main__ block END
[Python] [2026-12-21 20:42:07.276] [novel_components.py:1199] after __main__ body
[2026-12-21 20:42:07.419 Main.java:536] executeScript: end - Python
[2026-12-21 20:42:07.419 Main.java:490] executeScript: start - Python (precompute diffs)
[2026-12-21 20:42:07.479 Main.java:536] executeScript: end - Python (precompute diffs)
[2026-12-21 20:42:07.480 Main.java:436] main: end
```
