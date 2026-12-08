# Browser artifact-download proof plan

**Status: UNPROVEN. This plan has not been executed.** No browser environment, disposable test repository, GitHub App, Pages origin or set of test GitHub users was available. Every row in the evidence table is marked `UNPROVEN`. Nothing here is a claim of live validation.

This proof is deliberately isolated from production workflows and the Diffmagic execution pipeline. It tests only whether a static page served from a Pages-like HTTPS origin can, under a human user's GitHub authorization, list/get/download a private artifact directly from `api.github.com`, follow the download redirect, read and extract the ZIP in browser memory, and fetch source at an immutable commit SHA. **No backend, proxy, relay or report store is allowed to make the proof pass.**

## What this proof does and does not establish

- Establishes, if it passes: browser-side CORS/preflight behavior for the REST endpoints used, redirect-following behavior of `fetch()`, readability of the final storage-host response, in-browser ZIP parsing/inflation, immutable Contents API reads, and denial for unauthorized users.
- Does not establish: the GitHub App web-auth exchange Worker, token lifetime handling in production, the viewer UI, report-projection correctness, Check Run publishing, or the reusable-workflow self-checkout fix. Those have separate documents.

Related documents: [GITHUB_PAGES.md](GITHUB_PAGES.md), [DISTRIBUTION.md](DISTRIBUTION.md), [REPORT_SCHEMA.md](REPORT_SCHEMA.md), [SECURITY.md](SECURITY.md).

## Harness

`proof/artifact-proof.html` is a dependency-free static harness, backed by the shared module `proof/zip-guard.mjs`. Both files must be served from the same Pages-like origin under test (not `file://`, because the origin, CORS behavior and ES module loading matter). It keeps the pasted user token only in a JavaScript variable in memory, calls `https://api.github.com` directly, follows redirects with the browser's default `fetch()` behavior, logs only observable status/headers and a redacted final host, and never sends a request through a proxy. It is **not deployed**.

The harness has a manual-token path (implemented) and a placeholder for the exchange-only auth flow (TODO; see [GITHUB_PAGES.md](GITHUB_PAGES.md)). The exchange Worker is not part of this proof.

### What the harness enforces (exact values)

The ZIP parsing and download limits live in `proof/zip-guard.mjs` (`LIMITS`). They are enforced on **actual** bytes, not only on ZIP header declarations. Evidence/logs record only safe metadata: names, methods, byte counts, integer paths and SHA-256 hashes. Source contents stay in browser memory for comparison only and are never logged or previewed.

| Limit | Value | Enforcement |
|---|---|---|
| Downloaded ZIP size | 50 MiB (52,428,800 bytes) | Reject a `Content-Length` above the limit when present, **and** count actual bytes while reading the response body, aborting when exceeded. |
| ZIP entries | 1,000 | Reject when the end-of-central-directory entry count exceeds it. |
| Entry name length | 1,024 bytes | Reject longer names. |
| Actual compressed size per entry | 20 MiB (20,971,520 bytes) | Check the real compressed slice length, not only the declared field. |
| Actual total compressed size | 50 MiB (52,428,800 bytes) | Sum real compressed slice lengths, aborting when exceeded. |
| Actual decompressed size per entry | 20 MiB (20,971,520 bytes) | Count real bytes produced while inflating in chunks and abort when exceeded, even if the declared size is smaller. |
| Actual total decompressed size | 50 MiB (52,428,800 bytes) | Sum real decompressed bytes, capping each inflation stream at the remaining budget and aborting when exceeded. |
| Duplicate entry names | 0 duplicates | Reject the ZIP when any decoded entry name repeats. |
| Unsafe names | n/a | Reject absolute paths, backslash, NUL, `.` and `..` segments, and empty names. |
| ZIP64 | n/a | Reject ZIP64 sentinel sizes/offsets; ZIP64 is unsupported. |
| Compression methods | stored (0), deflate (8) | Reject any other method. |

The parser still rejects an actual decompressed length that disagrees with the declared length, but the limit aborts before that mismatch check can be used to trust a forged small header. The harness does not log the decoded text of any entry or Contents response.

## Exact prerequisites still missing

All of the following are missing in this environment:

1. **Pages origin.** A disposable public repository with GitHub Pages enabled (or an equivalent HTTPS static host that produces a real `Origin` header), and a recorded exact origin such as `https://OWNER.github.io/REPO`. No Pages site was created.
2. **Deployed harness.** `proof/artifact-proof.html` copied/served at that origin. It is not deployed.
3. **Private test repository.** A disposable private repository with Actions enabled and no real source. It must be safe to delete.
4. **Harmless private artifact.** One artifact produced by that repository's Actions run, containing a small fixed text file (for example `hello.txt`) and a fixed SHA-256 recorded from a trusted local copy. The artifact must contain no real source, secrets or personal data.
5. **Two authorized users.** User A and User B, independently authenticated GitHub accounts with read access to the private test repository and with the test GitHub App installed/granted on it. They must not share a token.
6. **One unauthorized user.** User C, an authenticated GitHub account with no access to the private test repository and no usable grant. It must still be able to reach the Pages origin.
7. **Test GitHub App.** A GitHub App configured for user authorization with only `Actions: read`, `Contents: read` and `Metadata: read`, installed on the private test repository. Expiring user tokens should be enabled. App registration and installation are not done.
8. **Optional auth exchange.** If testing the exchange-only flow, a deployed Worker that only exchanges the authorization code, with the App client secret server-side. Not required for the manual-token harness, but required to prove the production auth path.
9. **Browser and capture tooling.** A current Chromium, Firefox or WebKit browser with DevTools. The harness's ZIP inflation uses `DecompressionStream('deflate-raw')`; record whether the browser supports it. Ability to save a redacted HAR, screenshots and console logs.
10. **Deletion/revocation controls.** Ability to delete the artifact, wait past the one-minute redirect expiry, uninstall/revoke the App grant, and remove User A's repository access. These are needed for the negative rows.
11. **Trusted local copies.** A trusted local copy of `hello.txt` and of the harmless source file, plus a local `sha256sum` (and Git blob SHA if desired), to compare against browser-derived bytes.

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

Every row is `UNPROVEN` until executed. "Falsifies if" describes an observation that would invalidate the corresponding claim. Capture only redacted evidence: no token, no `Authorization` value, no signed URL/query, no source text, no personal identifiers.

| ID | Step / observable | Expected result | Falsifies if | Status |
|---|---|---|---|---|
| P-01 | `OPTIONS` preflight from the Pages origin to `api.github.com` for an authorized request | `2xx` with `Access-Control-Allow-Origin` matching the Pages origin and `Authorization` allowed | Missing/mismatched allow-origin, blocked `Authorization`, or a CORS error | UNPROVEN |
| P-02 | List artifacts for the exact run ID as User A | `200` JSON; exact artifact name present; no CORS error | `403/404`, CORS failure, or no exact-name artifact | UNPROVEN |
| P-03 | Get artifact metadata as User A | `200` with id, name, `size_in_bytes`, `digest`, `created_at`, `expires_at`, `expired`, workflow-run identity | Missing metadata, wrong run/name, or CORS failure | UNPROVEN |
| P-04 | Download ZIP with default redirect following as User A | DevTools shows the artifact endpoint returns `302`; the browser follows it; final response is readable (`response.ok`, not `opaque`), `response.redirected` is true, body bytes are a ZIP | No `302`, `TypeError`/CORS failure, `opaqueredirect`, unreadable body, or non-ZIP body | UNPROVEN |
| P-05 | Final artifact-storage response CORS | Browser accepts and exposes the final response to the Pages origin; final host recorded with query redacted | CORS rejection at the storage host, or body not readable | UNPROVEN |
| P-06 | Authorization on redirected request | DevTools shows the GitHub `Authorization` header is not manually forwarded to the storage host; the temporary URL is treated as a capability | Harness manually adds the token, or token is logged/persisted | UNPROVEN |
| P-07 | ZIP parse and extraction in browser memory | Valid local/central directory; expected `hello.txt` extracted; actual download/entry/total/name limits enforced; path traversal and duplicate names rejected; logs contain no source text | Parser failure, unsupported compression, declared-only limit bypass, limit breach, traversal accepted, duplicate accepted, or source text logged | UNPROVEN |
| P-08 | Extracted bytes/hash | Extracted `hello.txt` bytes and SHA-256 equal the trusted local copy | Any byte or hash mismatch | UNPROVEN |
| P-09 | Contents API at full immutable SHA | `200`; base64 content decodes to the trusted source bytes; Git blob SHA matches | `404/403`, mutable ref used, or byte/hash mismatch | UNPROVEN |
| P-10 | Contents API branch-name negative control | Branch-name request is not used for the proof; if performed, it is clearly distinguished from the immutable-SHA read | Proof relies on a mutable branch | UNPROVEN |
| P-11 | Second authorized user (User B) | Independent token; same successful list/get/download/extract and Contents results | User B cannot complete, or shared/cached credentials are used | UNPROVEN |
| P-12 | Unauthorized user (User C) | `403/404` for list/get/download/Contents; no private metadata or signed URL shown | User C sees metadata, downloads, or reads source | UNPROVEN |
| P-13 | Fresh redirect after a previous download | A new redirect/download succeeds without reusing a prior signed URL | Reuse of an old URL, or no fresh redirect | UNPROVEN |
| P-14 | One-minute redirect expiry | A copied 302 `Location`, re-requested after ≥61s in a controlled probe, is rejected/expired | The stale URL still serves the artifact | UNPROVEN |
| P-15 | Artifact deletion | List/get/download return not-found/gone; viewer shows deleted state | Deleted artifact still downloads, or metadata leaks | UNPROVEN |
| P-16 | Access revocation | Revoked User A is denied without metadata disclosure | Revoked user still accesses artifact/source | UNPROVEN |
| P-17 | Expired/invalid token | `401`; viewer prompts re-authorization; no fallback credential | Request succeeds with an invalid token, or another credential is used | UNPROVEN |
| P-18 | Pages asset hygiene | No token, report JSON, source, signed URL or private metadata in deployed assets/build variables | Any such data is present | UNPROVEN |
| P-19 | Browser ZIP support matrix | At least one current browser extracts the artifact with `DecompressionStream`; unsupported browsers fail clearly, not silently | No tested browser can extract, or failure is silent | UNPROVEN |
| P-20 | No-proxy constraint | All requests go from the Pages origin to GitHub; no intermediary handles tokens, artifacts or source | Any proxy/relay/backend participates | UNPROVEN |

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

These are local Node checks only. They exercise the shared parser/limit module; they are not a browser test and not a GitHub-side test. Node 24.22.1, Python 3.13.5 and Git 2.47.3 were on PATH. No npm install and no network access were used.

Commands run from `proof/`:

```text
$ node test-zip-guard.mjs
temp dir: /tmp/diffmagic-zip-40ZvTm
PASS  limits-match-docs  {"maxDownloadBytes":52428800,"maxEntries":1000,"maxNameBytes":1024,"maxEntryCompressedBytes":20971520,"maxTotalCompressedBytes":52428800,"maxEntryUncompressedBytes":20971520,"maxTotalUncompressedBytes":52428800}
PASS  valid-zip-accepted  entries=2 names=hello.txt,dir/notes.txt
PASS  duplicate-entry-rejected  Duplicate ZIP entry name rejected: dup.txt
PASS  forged-size-actual-limit-rejected  Actual decompressed size for bomb.txt exceeds limit of 1024 bytes.
PASS  oversize-download-content-length-rejected  Declared Content-Length 5000 exceeds download limit of 1024 bytes.
PASS  oversize-download-actual-stream-rejected  Downloaded body exceeded limit of 1024 bytes (actual 5000+).
PASS  within-limit-download-accepted  byteLength=500

RESULT: PASS (all checks)

$ node --check zip-guard.mjs && node --check test-zip-guard.mjs && echo "syntax ok"
syntax ok

$ grep -nE "TextDecoder|preview" artifact-proof.html; echo "grep exit: $?"
grep exit: 1
```

The `grep` exit code `1` means no `TextDecoder` or `preview` usage remains in `artifact-proof.html`, so the harness does not decode or log source text. The temp directory `/tmp/diffmagic-zip-*` holds the generated fixtures (`valid.zip`, `duplicate.zip`, `forged-size.zip`, `oversize.bin`, `small.bin`) and may be deleted. Case (a) is accepted; cases (b), (c) and (d) are rejected for duplicate names, actual-decompressed limit and oversized download respectively. The `forged-size-actual-limit-rejected` case uses declared `uncompressedSize = 10` while the real inflated payload is 4,096 bytes against a 1,024-byte test limit; rejection is based on actual bytes produced.

Test fixtures are built with Node built-ins (custom local/central-directory writer plus `zlib.deflateRawSync`) in the temp directory; no external ZIP tool is required. The committed test script is `proof/test-zip-guard.mjs`.

## Live test status

Live GitHub testing is blocked: there is no bot-owned GitHub account or disposable test repository available, and the only credential on this machine belongs to the repo owner's personal account, which must not be used. No repository was created, no workflow was triggered, no Pages site was enabled and no repo settings or visibility were changed.

| Required live test | Status | Blocker |
|---|---|---|
| Manual install in an arbitrary repo | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Reusable workflow invocation + cached-component reuse | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Artifact creation / discoverability / download / browser validation | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| Check Run publication + job-summary fallback (incl. deliberate failure path) | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |
| GitHub Pages hosting/access | UNPROVEN | no bot-owned GitHub account/disposable repo available; owner's personal account must not be used |

## Cleanup

After the run: delete the artifact, delete or archive the disposable repository, revoke User A/B grants and tokens, uninstall the test App, remove the Pages deployment, and destroy the local trusted copies and HAR files. Confirm no signed URL or token was saved to disk or telemetry.

## Current conclusion

No live row was executed. The local Node checks prove the parser/limit module rejects duplicate names, forged small declared sizes that inflate past the limit, and oversized downloads, and that `artifact-proof.html` no longer decodes or logs source text. Direct browser access to private artifacts is plausible up to the redirect boundary based on GitHub's documented REST/CORS and artifact behavior, but the storage-host CORS policy, final ZIP readability, in-browser extraction, expiry, deletion and revocation behavior remain **UNPROVEN**. See the Live test status table for the exact blocker.
