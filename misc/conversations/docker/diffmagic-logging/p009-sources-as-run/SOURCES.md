# Sources as run - pristine logging image

Image `fbdee5b55f65` (`localhost/factory/diffmagic:local` at run time) was built from
`Bitroix1/diffmagic` logging branch tip
[`221888f3`](https://github.com/Bitroix1/diffmagic/commit/221888f3ce01a2cd11d11d8125981285007735d3)
("Add timestamped trace logging to Main and novel_components"), with **no** P-00x
instrumentation patches. This pipeline (original hardcoded layout + `mvn exec:java`)
does not read `DIFFMAGIC_INSTRUMENTATION`.

| file | blob (git) | lines | md5 | link |
|---|---|---|---|---|
| `Main.java` | `2c42643303fc69a4f8b45f02187a221a371b227a` | 479 | `6311e15465c93858f8f897e3477b731e` | https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/diffmagicmaven/src/main/java/Main.java |
| `novel_components.py` | `aba9e584c2b8723a10be67dcf8fca0b326454b8b` | 1102 | `a0824b5cce0639329eea13cefd942765` | https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/novel_components.py |
| `precompute_diffs.py` | `03997ed7f471d32469a6927b3c109259605d1f83` | 386 | `33aabf4ba0810597baf27d039786d871` | https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/precompute_diffs.py |

The `novel_components.py` md5 read back from inside the running container is
`a0824b5cce0639329eea13cefd942765` (identical to the file here). `Main.class` in the image
was compiled from the `Main.java` above.

Caveat: the pins `aa35f254` (java) / `c83b1885` (difftastic) belong to the instrumented
workspace, **not** to this run. The image's own labels say `java.sha=221888f3`; the
`/usr/local/bin/diffmagic` wrapper only *defaults* `JAVA_SHA=aa35f254` for the cosmetic
`version` string - `Main.class` never reads it.
