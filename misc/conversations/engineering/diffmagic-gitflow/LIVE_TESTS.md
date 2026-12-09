# Live GitHub tests for PR #4 docs (executed 2026-12-09, Asia/Jerusalem; UTC timestamps below)

Tests were run (Round 1; the repo was private then and is public now) against etbrem/diffmagic-gitflow with a classic PAT of a collaborator account (Untimely3078, repo+workflow scopes), from test branch test/live-check (commit fcdaaef, based on PR #4 head c066e66) and disposable draft PR #5 (base gitflow/issue-comment-bootstrap so PR #2's Actions caches were readable). No merge, no force-push, nothing pushed to main. Test branch and PR #5 are closed/deleted after the run; evidence stays in Actions runs, check runs and artifacts.

## Results

| Test | Result | Evidence |
| --- | --- | --- |
| 1. PR #2 issue-comment workflow (diffmagic-issue-comment.yml) triggers on an issue comment | BLOCKED (cannot work until the workflow file is on the default branch) | Issue #6 got comment "/diffmagic before=000..0 after=111..1" (comment https://github.com/etbrem/diffmagic-gitflow/issues/6#issuecomment-7534052621); after >60 s no workflow run with event issue_comment existed (API run count for event=issue_comment = 0). main has no .github/workflows directory, GitHub runs issue_comment workflows only from the default branch. Not a defect of the workflow itself; the end-to-end test needs the workflow on main (merge decision for I B). Closest live evidence: the reusable run-diffmagic.yml called via workflow_call succeeded (run 48182184477, jobs "diffmagic / execute" success; earlier PR #2 runs e.g. 48146617863 also success). |
| 2. Reusable run-diffmagic.yml via workflow_call produces an artifact | PASS | run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48182184477 (attempt 1 and attempt 2 both success), artifact pr-5-a2-f7874c544ec8fefc, 1215286 bytes, kafka example from Bitroix1/change_viewer@e726e9a. |
| 3. Artifact upload + download through the REST API | PASS | harmless fixture run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48182138723, artifact proof-harmless id 16226981850, 363 bytes, digest sha256:2b60cf9ff7d50c669809c58a959ca6edfea151bb9d190b5055fb0f2856d7787f; downloaded zip sha256 equals the API digest. |
| 4. zip-guard.mjs on real artifact ZIPs (Node 24) | PASS | proof-harmless.zip (2 entries) and the real Diffmagic artifact from run 48182184477 attempt 1 (10 entries, 16,517,047 bytes uncompressed, e.g. outputs/lhs.json 7,319,524 bytes) both parsed; extracted hello.txt sha256 ca13213d811e387f8d72c9d34ef2f97ae21bd26cf6c3bdae9f550717c9115e42 matches local sha256sum. Also test-zip-guard.mjs: all checks PASS. |
| 5. Browser harness proof/artifact-proof.html: CORS + redirect + in-browser ZIP read | PASS with caveat | Headless Chrome 156 (puppeteer-core driving the unmodified harness), page served from http://127.0.0.1 (secure context; NOT a Pages https origin). api.github.com list artifacts, artifact metadata, and /zip all returned 200 type=cors; /zip redirected (redirected=true) to a productionresultssa6.blob.core.windows.net URL that the browser could read; DecompressionStream available; extracted hello.txt sha256 matched; Contents API at immutable SHA fcdaaef for pom.xml returned git blob sha 794c2902d626c2710677746ad2185b9ea375bfe7 matching API and sha256 matched local file. Token held only in memory; log scanned, token absent. |
| 6. Browser negative: invalid token | PASS | 401 "Bad credentials" on list, metadata and zip, readable by the page (CORS ok on error responses). |
| 7. Browser negative: artifact deleted | PASS | artifact 16227432777 (attempt-1 artifact) returns 404 for metadata and zip after the workflow was rerun (see finding A). |
| 8. Check Run publisher (CHECK_RUN_PUBLISHER.md example, copied into test workflow live-check-publisher.yml with local reusable call, viewer URL placeholder https://viewer.invalid/diffmagic/) creates one Check Run with exact external_id | PASS | check run 147888469130 "Diffmagic report", app github-actions, conclusion neutral, external_id diffmagic:48182184477:1, head SHA fcdaaef; job permissions only actions:read + checks:write; job summary step ran before the Checks call. |
| 9. Same-attempt idempotency: publish step executed twice in one attempt | PASS | first step "Created Check Run 147888469130", second step "Updated existing Check Run 147888469130"; exactly one check run for that external_id. |
| 10. Workflow rerun gives a distinct attempt/external_id/check run | PASS | rerun attempt 2 created check run 147889856810 with external_id diffmagic:48182184477:2 and artifact pr-5-a2-...; attempt-1 check run 147888469130 still exists. (Note: check-runs list needs filter=all to show both.) |
| 11. Fork-PR skip, deliberate Checks API failure (no checks:write), expired-artifact handling, publish with real viewer URL | UNPROVEN (not run) |  |
| 12. Real GitHub Pages hosting of the harness | BLOCKED | Pages API returns 404 for the repo; repo is private and the test account has push but not admin, so Pages cannot be enabled by it. Needs I B (and a plan/visibility that supports private Pages). |
| 13. GitHub App user-token / exchange Worker auth path, access denial for a user without repo access | UNPROVEN (classic PAT of a collaborator used instead) |  |
| 14. Self-checkout fix in run-diffmagic.yml | NOT TESTED (needs I B approval to edit it) |  |

## Findings that change the docs

A. A whole-workflow rerun deleted the previous attempt's artifact. After rerun, artifact 16227432777 (attempt 1, pr-5-a1-f7874c544ec8fefc) returns 404, and listing run artifacts shows only the attempt-2 artifact. So the attempt-1 Check Run (147888469130) keeps a details_url whose artifact no longer exists. CHECK_RUN_PUBLISHER.md and BROWSER_PROOF.md should say that a viewer must handle "artifact gone" for older attempts, and that older-attempt check runs go stale on rerun (should be updated to a neutral "superseded" state or marked) - a design decision, not implemented.

B. Check Run "details_url" in the published Check Run was the viewer URL placeholder; the Check Run page URL is https://github.com/etbrem/diffmagic-gitflow/runs/147888469130.

C. issue_comment cannot be tested before the workflow is on main.

D. Same-attempt idempotency cannot be triggered by a GitHub rerun (any rerun increments run_attempt), so it was tested by running the publish step twice in one job.

## Cleanup

issue #6 closed; PR #5 closed and branch test/live-check deleted (the commit remains reachable via refs/pull/5/head); local scripts live under /workspace/diffmagic/live-tests (not in repo).

## Round 2 (2026-12-09, after I B's decisions)

| Test | Result | Evidence |
| --- | --- | --- |
| Merge PR #2 into main (normal merge, branch kept) | DONE | Merge commit bded165; PR #2 was clean/mergeable, last code-relevant runs green (install validation 48148415560, cache-backed execution 48146617863). PR #4 retargeted to main (15 changed files). |
| CI on main after the merge | FAIL (pre-existing test fragility) | Run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48186083310: the slash-ref smoke test in install-diffmagic.yml compares the resolved revision with GITHUB_SHA, which only holds on pushes to that branch. The job stops before caching, so main has no Actions caches. |
| issue_comment workflow now triggers from main | PASS (trigger, parsing) | Issue #7 comment https://github.com/etbrem/diffmagic-gitflow/issues/7#issuecomment-7534539714 started run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48186348974: validate-command success, dispatch-run started. |
| issue_comment end-to-end (artifact + comment-back + Check Run) | BLOCKED | dispatch-run failed closed with "Customized Difftastic cache miss" because main has no caches (see row above). Needs the CI fix (PR #10) merged, then install-diffmagic.yml run on main to seed caches, then the comment re-posted. Not done; no merge beyond PR #2 was authorized. No Check Run is published by this workflow today (the publisher is a separate design). |
| Self-checkout fix (Option A) implemented in run-diffmagic.yml | DONE, not merged | Draft PR #9 (branch fix/self-checkout-central, commit bb77976). Test-run-workflow-cache.py extended with identity-gate tests (passes locally). |
| Self-checkout positive: pinned call `etbrem/diffmagic-gitflow/.github/workflows/run-diffmagic.yml@bb77976` from a caller branch with DECOY materialize.py, staging script and pom.xml | PASS | Run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48188695034, job positive-pinned-call: log "Central support: etbrem/diffmagic-gitflow@bb77976ac01abd92626ff76400f6daca413a97cc"; both caches hit (the key uses the central pom hash, so the decoy pom was ignored); no "DECOY" string anywhere in the logs; artifact sc-positive-f7874c544ec8fefc produced. |
| Self-checkout negative: pin to a commit whose tree lacks the support files while the caller branch has copies | PASS (fails closed) | Same run, job negative-pin-without-support-files: failed at "Verify central support files"; remaining steps skipped; the caller's copies were not used. |
| Identity gate contract test on a runner | PASS | Same run, job gate-contract-test. Empty/malformed job.workflow_* cannot be forced on GitHub.com, so the gate is covered by this contract test only. |
| Slash-ref smoke fix | PARTIAL PASS | Draft PR #10 (branch fix/install-smoke-main-safe). Run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48189063243: "Test GitHub input materialization", cache-contract test and "Smoke-test directory URL with a slash-containing branch ref" all succeeded on a non-matching commit; the long build was cancelled to save runner time. |
| Enable GitHub Pages | BLOCKED by plan | POST /repos/etbrem/diffmagic-gitflow/pages (etbrem login, this call only) returned HTTP 422 "Your current plan does not support GitHub Pages for this repository." Visibility unchanged. Browser proof from a real Pages origin therefore not run. |
| GitHub App | PREPARED, not created | Manifest and notes in /workspace/diffmagic/live-tests (github-app-manifest.json, github-app-notes.md); recommended owner etbrem. |

Cleanup round 2: issue #7 closed; test PR #8 closed and branches test/live-sc, test/live-sc-neg deleted. Kept open as drafts for I B: PR #9 and PR #10. PR #4 and PR #2's branch (gitflow/issue-comment-bootstrap, still needed by the slash-ref smoke test) are kept.

## Round 3 (2026-12-09)

| Step | Result | Evidence |
| --- | --- | --- |
| Merge PR #10 (slash-ref smoke fix) and PR #9 (self-checkout fix) into main | DONE | PR #10 merge commit e8495d3; PR #9 merge commit 3894158. PR #4 not merged. |
| Seed main caches via the install push run | DONE | https://github.com/etbrem/diffmagic-gitflow/actions/runs/48189683184 succeeded on main; main now has the Difftastic and Maven compiled-output caches. |
| issue_comment end-to-end on main | PASS | Test issue #11 (closed) comment `/diffmagic lhs=... rhs=...` -> run https://github.com/etbrem/diffmagic-gitflow/actions/runs/48190662130: validate-command, dispatch-run (with the self-checkout fix, cache hit) and post-result all success; artifact diffmagic-f7874c544ec8fefc (1,215,089 bytes); the workflow commented back "Diffmagic completed successfully and uploaded its result artifact." No Check Run is produced by this workflow (publisher is a separate design, proven in round 1). |
| Pre-publication secret scan, all branches and PR refs (229 commits) | PASS | No gitleaks/trufflehog on the box; regex scan of the full patch history for ghp_/gho_/github_pat_, AKIA/ASIA, private-key blocks, Slack/OpenAI/Google key shapes, key=value secrets, and file names (.env, .pem, .key, id_rsa, credentials) found nothing. Non-secret exposure: commit author email of the Untimely3078 commits and a few local paths (/home/et/...) in docs. |
| issue_comment authorization gate | PASS | validate-command rejects unless comment.author_association is OWNER, MEMBER or COLLABORATOR, and only open issues (not PRs); outsiders' comments fail validation before any run job. |
| Make the repository public | DONE | etbrem login, visibility change only. |
| Enable GitHub Pages | DONE | Source: branch gh-pages, path /, containing only artifact-proof.html, zip-guard.mjs, index.html, .nojekyll (the rest of the repo is not published). URL https://etbrem.github.io/diffmagic-gitflow/ . |
| Browser proof from the real Pages HTTPS origin | PASS | Headless Chrome 156 on https://etbrem.github.io/diffmagic-gitflow/artifact-proof.html (secure context): list/metadata/zip all 200 type=cors, zip redirected to the Azure blob host and was readable, extracted hello.txt sha256 ca13213d... matched, Contents API at SHA 3894158 for pom.xml matched blob sha and sha256. Still a classic PAT, not a GitHub App user token. |
| GitHub App creation, no-access-user denial, fork-PR/failed-publish Check Run cases | STILL UNPROVEN | App needs a browser; manifest prepared in /workspace/diffmagic/live-tests. |

Cleanup: test issue #11 closed. Hung T3 job diffmagic-live-selfcheckout could not be stopped through acc-bg (stop is a no-op, status stays "running"); it shows $0 and 0 tokens, so it has not burned anything.

## History rewrite note (2026-12-09)

`main` was rewritten once to replace an author email on 3 merge commits (no tree changes). The old SHAs above are kept as written because they are the evidence from the runs at the time. Mapping old to new:

| Old merge SHA | New merge SHA | PR |
| --- | --- | --- |
| bded165 | 466329c | PR #2 |
| e8495d3 | d5076a0 | PR #10 |
| 3894158 | 421cb0a | PR #9 |

`main` head is now `421cb0a`. `refs/pull/*` still contain the old objects, so old run URLs and references above remain reachable.

## Round 4: GitHub App user-token sign-in (2026-12-09)

| Item | Result | Evidence |
| --- | --- | --- |
| GitHub App `diffmagic-viewer-poc` (owned by Untimely3078; read-only actions, contents, metadata) | INSTALLED | Installation 190671240 on account etbrem, selected repositories (reported by I B). |
| Exchange-only Worker | DEPLOYED | https://diffmagic-exchange-poc.etbrem3.workers.dev : accepts only POST {code, code_verifier} from https://etbrem.github.io, fixed redirect_uri, returns only token/expiry/refresh fields. Cloudflare Access bypass app "diffmagic-exchange-poc bypass" (id 96eadefc-eefb-42e0-80a7-c42c406690b9) is scoped to this one hostname; other Worker hostnames remain behind Access. |
| Sign-in pages | LIVE | https://etbrem.github.io/diffmagic-gitflow/auth/ and https://etbrem.github.io/diffmagic-gitflow/auth/callback (gh-pages commit 1bcb201); state + PKCE S256 in sessionStorage. |
| Browser sign-in as Untimely3078 | PASS (browser run by I B / parent) | state ok; token exchange ok, user token expires in 8 h and a refresh token is issued (15724800 s), so expiring user tokens are confirmed on; /user = Untimely3078; /user/installations has 1 installation (190671240); artifact metadata 200; zip 200 via redirect; zip-guard extracted hello.txt, sha256 ca13213d...5e42 matches; Contents API 200, sha256 62315cba...9798 matches; session cleared afterwards. |

Still unproven:
- Access-denied case for a user without access to the repository (needs a second GitHub account).
- Check Run publisher: fork-PR skip and deliberate publish failure.

## Round 5: security fixes and documentation reconciliation (2026-12-09)

The repository is now public (made public in Round 3 after a full-history secret scan and an `author_association` gate check). PR #2, PR #9 and PR #10 are merged into `main`; PR #4 is open as a draft with its base retargeted to `main` (no longer based on PR #2). `main` head is `421cb0a`.

Code changes in this round (implemented and locally tested; browser re-verification after deploy recorded below):

- `proof/zip-guard.mjs`: `maxNameBytes` is enforced on actual UTF-8 bytes; raw filename bytes are validated before fatal UTF-8 decoding (malformed UTF-8 rejected); NUL bytes rejected; local-header and central-directory filename bytes must match; `readBodyBounded` handles stream errors and cancels oversized bodies.
- The auth callback no longer persists the access token (memory only; only OAuth state and the PKCE verifier stay in `sessionStorage`) and downloads the artifact via `readBodyBounded`/`LIMITS` instead of `arrayBuffer()`.
- Mirrors of the auth files live in `proof/auth/`.

Local test commands and results (built-ins only, no network):

```text
$ cd proof && node test-zip-guard.mjs
RESULT: PASS (27 checks)

$ PAGES_SITE_DIR=<pages-site checkout> node test-auth-static.mjs
RESULT: PASS (18 checks)
```

Deployment: the callback fix was pushed normally (no force) to `gh-pages` as commit `6168831` (`zip-guard.mjs`, `auth/index.html`, `auth/callback/index.html`; Worker, Access, GitHub App and secrets untouched). After the Pages build, `curl` confirmed the deployed `zip-guard.mjs`, `auth/index.html`, `auth/auth-config.js` and `auth/callback/index.html` are byte-identical to the repo mirrors. A headless Chrome load of `https://etbrem.github.io/diffmagic-gitflow/auth/callback/` (no code/state) ran the updated module without import or page errors, logged "missing code/state or no sign-in in progress" and left `sessionStorage` empty. Browser re-verification of the updated callback PASSED (2026-12-09 ~03:00 Israel time, reported by I B): signed in as Untimely3078 via `/auth/` after the gh-pages `6168831` deploy (authorize screen skipped because the app was already authorized); state ok; token exchange ok (8 h user token plus refresh token); `/user` ok; `/user/installations` ok (190671240); artifact metadata ok; zip 200; zip-guard `hello.txt` sha256 `ca13213d…5e42` matches; Contents API sha256 `62315cba…9798` matches; DevTools `sessionStorage` had no keys at all (no `dm_token`); Clear session worked.

Deferred tests (not run; do not claim them):

- Access-denied for a user without repository access (needs a second GitHub account; deliberately not run).
- Fork-PR skip of the publisher.
- Deliberate Check Run publication failure (no `checks:write`).
- Expired-artifact handling in the publisher.
- Check Run with a real viewer URL.
- Production report viewer.
- REPORT_SCHEMA projection mapper.
