# Report viewer libraries (vendored)

Libraries are pinned under `app/vendor/` and copied into the Docker image (no runtime CDN). Refresh with `scripts/vendor-report-libs.sh`.

## Chosen stack

| Library | Version | License | Vendored size (bytes) | Role |
|---|---:|---|---:|---|
| [highlight.js](https://highlightjs.org/) (`@highlightjs/cdn-assets`) | 11.10.0 | BSD-3-Clause | ~125 KiB `highlight.min.js` + 2.7 KiB `java.min.js` + ~2.6 KiB CSS themes | Syntax highlighting for Java source excerpts and diff code cells |
| *(native)* precomputed diff JSON | — | — | 0 | Side-by-side and unified layouts rendered from `outputs/precomputed_diffs.json` (no diff2html) |

**Total vendored JS/CSS:** ~130 KiB (gzip ~45 KiB in browser).

## Evaluated and not vendored

| Candidate | Why not |
|---|---|
| **Monaco diff editor** | ~5+ MiB min; requires bundler/worker wiring; too heavy for static `app/`. |
| **CodeMirror 6 merge** | Excellent, but modular packages + build step; larger than highlight.js for our read-only viewer. |
| **diff2html** | Best for unified patch text; we already have structured hunks/lines in JSON — would duplicate layout logic. |
| **Prism** | Similar to highlight.js; smaller ecosystem for Java in single-file vendor; highlight.js chosen for breadth + `java.min.js` size. |
| **Shiki** | WASM/oniguruma weight; needs Node build to generate grammars. |
| **jsdiff** | Useful for patch generation, not needed for precomputed line diffs. |

## Decision record

See [DECISIONS.md § D-006](DECISIONS.md#d-006--highlightjs-for-java-first-diff-rendering).