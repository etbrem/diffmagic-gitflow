# Browser artifact-download proof plan

**Status: VERIFIED for artifact retrieval, redirect, ZIP extraction and immutable Contents reads** from `http://127.0.0.1` and from the real Pages origin `https://etbrem.github.io/diffmagic-gitflow/artifact-proof.html` (headless Chrome 156). Invalid-token (`401`) and deleted-artifact (`404`) negatives passed. The two-authorized-user, unauthorized-user, revocation and one-minute-expiry rows remain `UNPROVEN`/`DEFERRED`. Evidence is recorded in [LIVE_TESTS.md](LIVE_TESTS.md). This is an auth/artifact-access POC, not a finished report viewer.

This proof is deliberately isolated from production workflows and the Diffmagic execution pipeline. It tests only whether a static page served from a Pages-like HTTPS origin can, under a human user's GitHub authorization, list/get/download a private artifact directly from `api.github.com`, follow the download redirect, read and extract the ZIP in browser memory, and fetch source at an immutable commit SHA. **No backend, proxy, relay or report store is allowed to make the proof pass.**

## What this proof does and does not establish

- Establishes, if it passes: browser-side CORS/preflight behavior for the REST endpoints used, redirect-following behavior of `fetch()`, readability of the final storage-host response, in-browser ZIP parsing/inflation, and immutable Contents API reads. It does **not** establish denial for unauthorized users; that test is deferred and requires a second GitHub account.
- Does not establish: the viewer UI, report-projection correctness, Check Run publishing, or the full multi-user/revocation matrix. The exchange Worker, token lifetime handling and self-checkout fix have separate evidence in [GITHUB_PAGES.md](GITHUB_PAGES.md), [CHECK_RUN_PUBLISHER.md](CHECK_RUN_PUBLISHER.md) and [SELF_CHECKOUT_PROPOSAL.md](SELF_CHECKOUT_PROPOSAL.md).

Related documents: [GITHUB_PAGES.md](GITHUB_PAGES.md), [DISTRIBUTION.md](DISTRIBUTION.md), [REPORT_SCHEMA.md](REPORT_SCHEMA.md), [SECURITY.md](SECURITY.md).

## Harness

`proof/artifact-proof.html` is a dependency-free static harness, backed by the shared module `proof/zip-guard.mjs`. Both files are deployed from the `gh-pages` branch (path `/`) and served from the same Pages origin under test (not `file://`, because the origin, CORS behavior and ES module loading matter). It keeps the pasted user token only in a JavaScript variable in memory, calls `https://api.github.com` directly, follows redirects with the browser's default `fetch()` behavior, logs only observable status/headers and a redacted final host, and never sends a request through a proxy.

The harness has a manual-token path and a deployed exchange-only auth flow (see [GITHUB_PAGES.md](GITHUB_PAGES.md)); auth mirrors live in `proof/auth/`. Both were exercised live (manual token and GitHub App user-token sign-in).

### What the harness enforces (exact values)

The ZIP parsing and download limits live in `proof/zip-guard.mjs` (`LIMITS`). They are enforced on **actual** bytes, not only on ZIP header declarations. Evidence/logs record only safe metadata: names, methods, byte counts, integer paths and SHA-256 hashes. Source contents stay in browser memory for comparison only and are never logged or previewed.

| Limit | Value | Enforcement |
|---|---|---|
| Downloaded ZIP size | 50 MiB (52,428,800 bytes) | Reject a `Content-Length` above the limit when present, **and** count actual bytes while reading the response body, aborting when exceeded. |
| ZIP entries | 1,000 | Reject when the end-of-central-directory entry count exceeds it. |
| Entry name length | 1,024 bytes | Enforce `maxNameBytes` on the actual UTF-8 byte length, not the JavaScript string length. |
| Entry name encoding | n/a | Validate raw filename bytes before fatal UTF-8 decoding; reject malformed UTF-8 and NUL bytes. |
| Local vs central filename | exact match | Require the local-header and central-directory filename bytes to match. |
| Actual compressed size per entry | 20 MiB (20,971,520 bytes) | Check the real compressed slice length, not only the declared field. |
| Actual total compressed size | 50 MiB (52,428,800 bytes) | Sum real compressed slice lengths, aborting when exceeded. |
| Actual decompressed size per entry | 20 MiB (20,971,520 bytes) | Count real bytes produced while inflating in chunks and abort when exceeded, even if the declared size is smaller. |
| Actual total decompressed size | 50 MiB (52,428,800 bytes) | Sum real decompressed bytes, capping each inflation stream at the remaining budget and aborting when exceeded. |
| Duplicate entry names | 0 duplicates | Reject the ZIP when any entry name bytes repeat. |
| Unsafe names | n/a | Reject absolute paths, backslash, NUL, `.` and `..` segments, and empty names. |
| ZIP64 | n/a | Reject ZIP64 sentinel sizes/offsets; ZIP64 is unsupported. |
| Compression methods | stored (0), deflate (8) | Reject any other method. |

The parser still rejects an actual decompressed length that disagrees with the declared length, but the limit aborts before that mismatch check can be used to trust a forged small header. The harness does not log the decoded text of any entry or Contents response.

## Prerequisites (current status)

Most of these are now met; the remaining gaps are the multi-user and revocation rows.

1. **Pages origin.** MET: `https://etbrem.github.io/diffmagic-gitflow/`.
2. **Deployed harness.** MET: served from the `gh-pages` branch.
3. **Test repository/artifact source.** The live runs used `etbrem/diffmagic-gitflow` itself plus a harmless fixture run; no separate disposable repository was created.
4. **Harmless artifact.** MET: `proof-harmless` id 16226981850 (363 bytes) from run 48182138723.
5. **Two authorized users.** NOT MET: deliberately deferred; needs a second GitHub account.
6. **One unauthorized user.** NOT MET: deliberately deferred; needs a second GitHub account.
7. **Test GitHub App.** MET: `diffmagic-viewer-poc` (id 6125402), read-only actions/contents/metadata, expiring user tokens on.
8. **Auth exchange.** MET: exchange-only Worker with a scoped Cloudflare Access bypass.
9. **Browser and capture tooling.** MET for headless Chrome 156 (`DecompressionStream('deflate-raw')` available).
10. **Deletion/revocation controls.** PARTIAL: artifact deletion tested (`404`); access revocation not run.
11. **Trusted local copies.** MET: `hello.txt` and source hashes compared against trusted copies.

## Disposable test fixture

In the disposable private test repository, add a minimal workflow that uploads one harmless file. This is an example for the disposable repo only; it is **not** to be added to this repository's `.github/workflows/`.

```yaml
name: proof-artifact
on:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  upload:
    runs-on: ubuntu-latest
    steps:
      - name: Create harmless fixture
        run: |
          printf 'diffmagic browser proof fixture v1\n' > hello.txt
          sha256sum hello.txt > hello.txt.sha256
      - name: Upload harmless artifact
        uses: actions/upload-artifact@v4
        with:
          name: proof-harmless
          path: |
            hello.txt
            hello.txt.sha256
          retention-days: 1
```

Record from the trusted local copy:

- exact `hello.txt` SHA-256 and byte length;
- the workflow run ID and run attempt from the Actions URL;
- the exact artifact name (`proof-harmless`);
- the repository's numeric ID and full name;
- one harmless source file path and a full immutable commit SHA to read via Contents API.

## Execution procedure

1. Confirm the harness is served from the recorded Pages origin and that DevTools shows the page origin, not `file://`.
2. User A: obtain a user token via the approved auth path, or paste a user token manually into the harness. Do not put the token in the URL, storage, console output or HAR. Confirm the token is held only in memory.
3. User A: list artifacts for the exact run ID. Select the exact artifact name; do not select "newest".
4. User A: get artifact metadata. Record ID, name, size, digest, `created_at`, `expires_at`, `expired` and workflow-run identity.
5. User A: download the ZIP through the artifact download endpoint with redirect following. In DevTools, record the initial artifact-download response as a `302` and its redirect target host (query redacted), then record the final response status/type/redirected flag and final host. Confirm via DevTools whether the storage-host request carried an `Authorization` header.
6. User A: extract `hello.txt` in browser memory, compare bytes and SHA-256 with the trusted copy. Confirm the harness enforced the downloaded-size, entry-count, name, compressed-size and actual decompressed-size limits in the table above; the log must show only name/method/byte counts/hashes, never source text.
7. User A: fetch the harmless source file at the full immutable SHA via Contents API, decode base64, and compare bytes/hash with the trusted copy. The log must show only byte length, Git blob SHA and SHA-256, never source text. Repeat with the branch name only as a negative control (must not be used for the proof).
8. User B: repeat steps 2–7 independently. Confirm no shared/cached token or artifact data is reused across users.
9. User C: attempt list, get, download and Contents reads. Confirm denial and that the UI does not display private metadata or a signed URL.
10. Fresh redirect: repeat the ZIP download and confirm a new redirect is obtained. Do not reuse a previous signed URL.
11. One-minute expiry: from DevTools, copy the 302 `Location` for inspection only (never paste it into evidence or logs), wait at least 61 seconds, and request it in a controlled non-JavaScript probe. Confirm it is rejected/expired. The harness itself must not read or reuse `Location`.
12. Artifact deletion: delete the artifact via the test repository UI/API, then repeat list/get/download. Confirm not-found/gone behavior and a clear viewer state.
13. Access revocation: remove User A's repository access or revoke the App grant, then repeat. Confirm denial without metadata disclosure.
14. Token expiry: use an expired or deliberately invalidated token. Confirm `401` and a re-authorization prompt, with no fallback to another credential.
15. Pages hygiene: inspect deployed static assets and any build-time variables. Confirm no token, report JSON, source text, signed URL or private metadata is present.

## Evidence table

Rows are `VERIFIED` where live evidence exists and `UNPROVEN`/`DEFERRED` otherwise. "Falsifies if" describes an observation that would invalidate the corresponding claim. Capture only redacted evidence: no token, no `Authorization` value, no signed URL/query, no source text, no personal identifiers.

| ID | Step / observable | Expected result | Falsifies if | Status |
|---|---|---|---|---|
| P-01 | `OPTIONS` preflight from the Pages origin to `api.github.com` for an authorized request | `2xx` with `Access-Control-Allow-Origin` matching the Pages origin and `Authorization` allowed | Missing/mismatched allow-origin, blocked `Authorization`, or a CORS error | VERIFIED (list/metadata/zip all `200 type=cors`; [LIVE_TESTS](LIVE_TESTS.md)) |
| P-02 | List artifacts for the exact run ID as User A | `200` JSON; exact artifact name present; no CORS error | `403/404`, CORS failure, or no exact-name artifact | VERIFIED (run 48182138723, `proof-harmless`) |
| P-03 | Get artifact metadata as User A | `200` with id, name, `size_in_bytes`, `digest`, `created_at`, `expires_at`, `expired`, workflow-run identity | Missing metadata, wrong run/name, or CORS failure | VERIFIED (id 16226981850) |
| P-04 | Download ZIP with default redirect following as User A | DevTools shows the artifact endpoint returns `302`; the browser follows it; final response is readable (`response.ok`, not `opaque`), `response.redirected` is true, body bytes are a ZIP | No `302`, `TypeError`/CORS failure, `opaqueredirect`, unreadable body, or non-ZIP body | VERIFIED (`redirected=true`, final body readable) |
| P-05 | Final artifact-storage response CORS | Browser accepts and exposes the final response to the Pages origin; final host recorded with query redacted | CORS rejection at the storage host, or body not readable | VERIFIED (Azure blob host readable) |
| P-06 | Authorization on redirected request | DevTools shows the GitHub `Authorization` header is not manually forwarded to the storage host; the temporary URL is treated as a capability | Harness manually adds the token, or token is logged/persisted | VERIFIED (harness never adds the token to the redirected request) |
| P-07 | ZIP parse and extraction in browser memory | Valid local/central directory; expected `hello.txt` extracted; actual download/entry/total/name limits enforced; path traversal and duplicate names rejected; logs contain no source text | Parser failure, unsupported compression, declared-only limit bypass, limit breach, traversal accepted, duplicate accepted, or source text logged | VERIFIED (browser extraction + 27 local `zip-guard` checks) |
| P-08 | Extracted bytes/hash | Extracted `hello.txt` bytes and SHA-256 equal the trusted local copy | Any byte or hash mismatch | VERIFIED (`ca13213d...115e42` matched) |
| P-09 | Contents API at full immutable SHA | `200`; base64 content decodes to the trusted source bytes; Git blob SHA matches | `404/403`, mutable ref used, or byte/hash mismatch | VERIFIED (blob and sha256 matched) |
| P-10 | Contents API branch-name negative control | Branch-name request is not used for the proof; if performed, it is clearly distinguished from the immutable-SHA read | Proof relies on a mutable branch | UNPROVEN (not performed) |
| P-11 | Second authorized user (User B) | Independent token; same successful list/get/download/extract and Contents results | User B cannot complete, or shared/cached credentials are used | UNPROVEN (DEFERRED; needs a second account) |
| P-12 | Unauthorized user (User C) | `403/404` for list/get/download/Contents; no private metadata or signed URL shown | User C sees metadata, downloads, or reads source | UNPROVEN (DEFERRED; needs a second account) |
| P-13 | Fresh redirect after a previous download | A new redirect/download succeeds without reusing a prior signed URL | Reuse of an old URL, or no fresh redirect | UNPROVEN |
| P-14 | One-minute redirect expiry | A copied 302 `Location`, re-requested after ≥61s in a controlled probe, is rejected/expired | The stale URL still serves the artifact | UNPROVEN |
| P-15 | Artifact deletion | List/get/download return not-found/gone; viewer shows deleted state | Deleted artifact still downloads, or metadata leaks | VERIFIED (deleted artifact returns `404`) |
| P-16 | Access revocation | Revoked User A is denied without metadata disclosure | Revoked user still accesses artifact/source | UNPROVEN (DEFERRED) |
| P-17 | Expired/invalid token | `401`; viewer prompts re-authorization; no fallback credential | Request succeeds with an invalid token, or another credential is used | VERIFIED (`401` Bad credentials, CORS-readable) |
| P-18 | Pages asset hygiene | No token, report JSON, source, signed URL or private metadata in deployed assets/build variables | Any such data is present | VERIFIED (`gh-pages` holds only harness, guard, index, `.nojekyll`, `auth/`) |
| P-19 | Browser ZIP support matrix | At least one current browser extracts the artifact with `DecompressionStream`; unsupported browsers fail clearly, not silently | No tested browser can extract, or failure is silent | VERIFIED (headless Chrome 156; other browsers not tested) |
| P-20 | No-proxy constraint | All requests go from the Pages origin to GitHub; no intermediary handles tokens, artifacts or source | Any proxy/relay/backend participates | VERIFIED (direct browser to GitHub; exchange Worker handles only the auth code) |

## Overall pass/fail

The browser retrieval gate passes only if P-01 through P-09, P-11, P-12, P-15, P-16 and P-20 pass, with P-13/P-14/P-17/P-19 recorded. If P-04 or P-05 fails, the direct-browser approach is not proven and no data proxy may be added without a new explicit decision and threat model. Do not weaken CORS, disable browser security, use a public artifact, or move the token into a URL to make the proof pass.

## Evidence capture template

For each row record:

- date/time (UTC), browser name/version, operating system;
- exact Pages origin and the exact API URL pattern (query/IDs may be redacted);
- request method and whether it was a preflight;
- observable response status, `response.type`, `response.redirected`, final host (query redacted);
- only headers the browser exposes;
- byte length and SHA-256 of extracted/extracted-and-compared data;
- a redacted screenshot or HAR excerpt;
- result `PASS`/`FAIL`/`BLOCKED` and the falsifying observation if any.

Never record: the user token, the `Authorization` header value, a signed `Location` URL or its query, source text, personal identifiers or private metadata beyond what the proof requires.

## Local harness checks

These are local Node checks only. They exercise the shared parser/limit module and the static auth pages; they are not a browser test and not a GitHub-side test. Built-ins only; no npm install and no network access were used.

Commands run from `proof/`:

```text
$ node test-zip-guard.mjs
RESULT: PASS (27 checks)

$ PAGES_SITE_DIR=<pages-site checkout> node test-auth-static.mjs
RESULT: PASS (18 checks)
```

The `test-zip-guard.mjs` checks cover the valid ZIP, duplicate names, forged small declared sizes that inflate past the limit, oversized downloads, UTF-8 byte-length names, malformed UTF-8 and NUL rejection, and local/central filename mismatch. The `test-auth-static.mjs` checks verify the deployed static auth files (state/PKCE handling, no token persistence, bounded download use). Test fixtures are built with Node built-ins (custom local/central-directory writer plus `zlib.deflateRawSync`); no external ZIP tool is required.

## Live test status

Live testing has run. Evidence is in [LIVE_TESTS.md](LIVE_TESTS.md).

| Required live test | Status | Notes |
|---|---|---|
| Artifact creation / discoverability / download / browser validation | VERIFIED | real Pages origin, headless Chrome 156; `401`/`404` negatives passed |
| GitHub Pages hosting/access | VERIFIED | `gh-pages` branch live at `https://etbrem.github.io/diffmagic-gitflow/` |
| GitHub App user-token sign-in | VERIFIED | real browser sign-in, artifact and Contents reads matched |
| Two authorized users | UNPROVEN (DEFERRED) | needs a second GitHub account |
| Unauthorized user / access revocation | UNPROVEN (DEFERRED) | needs a second GitHub account |
| Manual install in an arbitrary third-party repo | UNPROVEN | not tested yet |

## Cleanup

After the run: delete the artifact, delete or archive the disposable repository, revoke User A/B grants and tokens, uninstall the test App, remove the Pages deployment, and destroy the local trusted copies and HAR files. Confirm no signed URL or token was saved to disk or telemetry.

## Current conclusion

The browser path is VERIFIED: from the real Pages origin, list/metadata/download returned `200 type=cors`, the download redirected to the Azure blob host and was readable, the ZIP was extracted in memory with a matching `hello.txt` hash, and the Contents API at an immutable SHA matched the blob and sha256. Invalid-token (`401`) and deleted-artifact (`404`) negatives passed. The two-authorized-user, unauthorized-user, revocation and one-minute-expiry rows remain **UNPROVEN/DEFERRED**, and the updated callback/harness browser re-run after the security fixes PASSED (2026-12-09 ~03:00 Israel time; LIVE_TESTS.md Round 5). This is an auth/artifact-access POC, not a finished report viewer.
