import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const read = name => fs.readFileSync(path.join(here, name), 'utf8');

let failed = 0;
function check(ok, name, detail) {
  if (!ok) {
    failed += 1;
    console.error('FAIL', name, detail);
  } else {
    console.log('PASS', name, detail);
  }
}

const localClient = read('viewer-local-client.mjs');
const localViewer = read('viewer-local.mjs');
const viewerHtml = read('viewer.html');
const indexHtml = read('index.html');
const serve = fs.readFileSync(path.join(here, '../docker/serve.py'), 'utf8');
const artifact = read('viewer-artifact.mjs');

check(localClient.includes('probeLocalServer'), 'probe-local', 'local server probe');
check(localClient.includes('/api/config'), 'config-endpoint', 'probes /api/config');
check(localViewer.includes('startLocalViewer'), 'start-local', 'local viewer bootstrap');
check(localViewer.includes('/api/runs'), 'local-runs-list', 'loads runs from local API');
check(viewerHtml.includes('startLocalViewer'), 'viewer-html', 'viewer entry uses local mode');
check(indexHtml.includes('probeLocalServer'), 'index-redirect', 'index probes and redirects locally');
check(!indexHtml.includes('auth/'), 'index-no-github-sign-in', 'index page does not link to GitHub sign-in');
check(serve.includes('_redirect("/viewer.html"'), 'serve-viewer-redirect', 'serve redirects site root to viewer.html');
check(serve.includes('/auth"') || serve.includes("/auth/"), 'serve-auth-bypass', 'serve redirects legacy auth URLs to viewer');
check(serve.includes('/api/config'), 'serve-config', 'serve exposes /api/config');
check(serve.includes('do_POST'), 'serve-post', 'serve accepts POST /api/runs');
check(serve.includes('RunQueue'), 'serve-queue', 'serve wires run queue');
check(localClient.includes('postRun'), 'client-post', 'local client can POST runs');
check(localViewer.includes('submitRun'), 'local-submit', 'local viewer has run form');
check(localViewer.includes('createSiteNav'), 'site-nav', 'local viewer mounts persistent site navigation');
check(localViewer.includes('dataset.label'), 'local-runs-mobile-labels', 'run rows expose labels for narrow layouts');
check(serve.includes('discover_runs'), 'serve-rescan', 'serve rescans data each request');
check(artifact.includes('fetchLocalSource'), 'artifact-local-source', 'artifact fetch supports local server');

if (failed) {
  console.error(`RESULT: FAIL (${failed} failing checks)`);
  process.exit(1);
}
console.log('RESULT: PASS (0 failing checks)');