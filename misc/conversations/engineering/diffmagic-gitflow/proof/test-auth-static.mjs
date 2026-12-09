// Static checks for the GitHub Pages viewer. Node built-ins only; no installs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const paths = {
  callback: path.join(here, 'auth', 'callback', 'index.html'),
  index: path.join(here, 'auth', 'index.html'),
  config: path.join(here, 'auth', 'auth-config.js'),
  viewer: path.join(here, 'viewer.js'),
  core: path.join(here, 'viewer-core.mjs'),
  artifact: path.join(here, 'viewer-artifact.mjs'),
  github: path.join(here, 'viewer-github.mjs'),
  styles: path.join(here, 'viewer.css')
};
const files = Object.fromEntries(Object.entries(paths).map(([key, file]) => [key, fs.readFileSync(file, 'utf8')]));
const all = Object.values(files).join('\n');
const failures = [];
function check(ok, name, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
}

check(!all.includes('localStorage'), 'no-localStorage', 'user token is not persisted in localStorage');
check(!all.includes('document.cookie'), 'no-cookies', 'no cookie-based token storage');
check(!/sessionStorage\.setItem\s*\(\s*['"](?:[^'"]*token[^'"]*)['"]/.test(all), 'no-token-session-storage', 'only OAuth state and verifier are stored');
check(files.index.includes('code_challenge_method') && files.index.includes('S256'), 'pkce-s256', 'authorization request uses PKCE S256');
check(files.callback.includes('OAuth state mismatch') && files.callback.includes('history.replaceState'), 'oauth-callback-protection', 'state is validated and callback query is removed');
check(files.callback.includes('startViewer(token'), 'token-to-viewer-memory-only', 'token is passed directly to the in-memory viewer');
check(files.callback.includes('https://api.github.com/user'), 'authenticated-user-check', 'callback verifies the exchanged user token');
check(files.artifact.includes('readBodyBounded') && files.artifact.includes('unzip'), 'bounded-zip-validation', 'viewer uses bounded download and guarded ZIP parser');
check(files.artifact.includes('verifyArtifact'), 'manifest-validation', 'viewer validates artifact identity and checksums before projection');
check(files.viewer.includes('textContent') && !files.viewer.includes('innerHTML'), 'safe-rendering', 'artifact-derived values are rendered as text, never HTML');
check(!files.config.includes('FIXTURE_ARTIFACT_ID') && !files.callback.includes('FIXTURE_ARTIFACT_ID'), 'no-fixed-fixture', 'viewer no longer depends on the central-repository fixture');
check(files.github.includes('Authorization: `Bearer ${activeToken}`'), 'user-token-api', 'GitHub requests use the authenticated user token');
check(files.artifact.includes('ref=${encodeURIComponent(sha)}'), 'immutable-source-reads', 'selected source is fetched at an immutable commit SHA');
check(files.viewer.includes('/actions/runs/') && files.viewer.includes('/actions/artifacts/'), 'consumer-artifact-api', 'viewer discovers runs and downloads repository-scoped artifacts');
check(files.viewer.includes('Run Diffmagic') && files.viewer.includes('Install to repo') && files.viewer.includes('Load report'), 'three-modes', 'viewer exposes run, install and load modes');
check(files.viewer.includes('resolveTrackedRun') || fs.readFileSync(path.join(here, 'viewer-run.mjs'), 'utf8').includes('correlateDispatchedRun'), 'dispatch-correlation', 'run mode tracks workflow_dispatch runs without fabricated inputs');
check(fs.readFileSync(path.join(here, 'viewer-run.mjs'), 'utf8').includes('workflow_run_id'), 'dispatch-run-id', 'dispatch path captures workflow_run_id when returned');
check(files.viewer.includes('executeRepositoryInstall'), 'installer-action', 'install mode can apply missing files after explicit confirmation');
check(files.viewer.includes('verifyArtifactOffline') || fs.readFileSync(paths.core, 'utf8').includes('verifyArtifactOffline'), 'local-zip-loader', 'manual ZIP validation path exists');

const siteDir = process.env.PAGES_SITE_DIR;
if (siteDir) {
  const copies = [
    ['index.html', 'index.html'],
    ['auth/index.html', 'auth/index.html'],
    ['auth/auth-config.js', 'auth/auth-config.js'],
    ['auth/callback/index.html', 'auth/callback/index.html'],
    ['viewer.js', 'viewer.js'],
    ['viewer-core.mjs', 'viewer-core.mjs'],
    ['viewer.css', 'viewer.css'],
    ['zip-guard.mjs', 'zip-guard.mjs']
  ];
  for (const [source, deployed] of copies) {
    const sourcePath = path.join(here, source);
    const deployedPath = path.join(siteDir, deployed);
    check(fs.existsSync(deployedPath) && fs.readFileSync(sourcePath, 'utf8') === fs.readFileSync(deployedPath, 'utf8'), `pages-copy-${deployed}`, `source and Pages copy match for ${deployed}`);
  }
}

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;
