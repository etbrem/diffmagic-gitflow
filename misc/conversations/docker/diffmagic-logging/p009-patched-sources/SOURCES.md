# P-009 patched sources

These are the two files P-009 targets, with every instrumentation patch applied
(the same state as the code running in the `diffmagic-serve` container).

Container image: `localhost/factory/diffmagic:p009` = `25160038dc91`
(`:local` points at the same image), built with `INSTRUMENTATION=on`, all 9
patches applied (`apply-patches: done (applied=9 skipped=0)`).

## Base versions P-009 is based off

Repository `https://github.com/Bitroix1/diffmagic`, branch `logging`.

P-009 applies to commit `aa35f2546c879a247102c7b7365a818cab32f572`
("naming improvement"; the manifest pin). Its files:

| File | Blob | Lines |
|---|---|---|
| [`Main.java`](https://github.com/Bitroix1/diffmagic/blob/aa35f2546c879a247102c7b7365a818cab32f572/diffmagicmaven/src/main/java/Main.java) | `8dabb6ab84367b374ef1e3bebc8f3cc2e2946f1d` | 435 |
| [`novel_components.py`](https://github.com/Bitroix1/diffmagic/blob/aa35f2546c879a247102c7b7365a818cab32f572/novel_components.py) | `8deee33d15f0d00d0bf6760ada120be25fd2c5c0` | 1071 |

The `logging` branch tip is `221888f3ce01a2cd11d11d8125981285007735d3`
("Add timestamped trace logging to Main and novel_components."), one commit
ahead of `aa35f254`:

| File | Blob | Lines |
|---|---|---|
| [`Main.java`](https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/diffmagicmaven/src/main/java/Main.java) | `2c42643303fc69a4f8b45f02187a221a371b227a` | 479 |
| [`novel_components.py`](https://github.com/Bitroix1/diffmagic/blob/221888f3ce01a2cd11d11d8125981285007735d3/novel_components.py) | `aba9e584c2b8723a10be67dcf8fca0b326454b8b` | 1102 |

## Files

| File | Lines | SHA-256 |
|---|---|---|
| `Main.java` | 842 | `d776de3b87d4fb2115a0ebc83a27ed376e11fe947af7d320aa1ea9260f1b680b` |
| `novel_components.py` | 1199 | `3831f258c5218ef593e258bfa80884cc1b53711dfa2b38055b18bd1bbfd16f09` |

## How each was obtained

`novel_components.py`

- The running container has the source at
  `/opt/diffmagic/Diffmagic/diffmagic/novel_components.py`; its md5 is
  `eed547887040f9614cceb9318e147b13`.
- A fresh patched tree (below) produces md5 `eed547887040f9614cceb9318e147b13`
  as well, so this copy is byte-identical to the container's file.

`Main.java`

- The image keeps only the compiled classes
  (`.../diffmagicmaven/target/classes/Main.class`); the `.java` source is not
  shipped. It was reconstructed by applying the instrumentation overlay to the
  pinned upstream revision, which is exactly what the image build does.
- Upstream pin: `aa35f2546c879a247102c7b7365a818cab32f572`.
- Overlay: `/srv/podman/diffmagic/src/instrumentation/scripts/apply-patches.sh
  --tree java=<clone> --tree difftastic=<clone> --require-ready` (9/9 applied:
  P-001…P-009, including P-002/P-003/P-005/P-006/P-007/P-009 on the Java tree).

This is the source that produced the `Main.class` running in the container,
with P-009 logging at the line numbers seen in the traces (e.g. `Main.java:614`
for the kafka empty-lhs `IndexOutOfBoundsException`).
