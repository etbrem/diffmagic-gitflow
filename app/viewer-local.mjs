import { buildReportFromLocalZip, parseZipBytes } from './viewer-artifact.mjs';
import { createReportRenderer } from './viewer-report.mjs';
import { button, el } from './viewer-dom.mjs';
import { createLocalServerClient } from './viewer-local-client.mjs';

function repositoryFromManifest(manifest) {
  const fullName = manifest?.input_references?.source_repository || 'local/artifact';
  const slash = fullName.indexOf('/');
  const owner = slash === -1 ? 'local' : fullName.slice(0, slash);
  const name = slash === -1 ? fullName : fullName.slice(slash + 1);
  return { full_name: fullName, owner: { login: owner }, name };
}

export function startLocalViewer(options = {}) {
  const root = options.root || document.getElementById('app');
  if (!root) throw new Error('Viewer root element is missing.');
  const client = options.client || createLocalServerClient(options.apiBase || '');

  let current = null;
  const sourceCache = new Map();

  root.replaceChildren();
  const shell = el('div', 'viewer-shell');
  const top = el('header', 'viewer-topbar');
  const brand = el('div', 'viewer-brand');
  brand.append(el('strong', '', 'Diffmagic'), el('span', 'muted', 'Local reports (Docker)'));
  top.append(brand);

  const message = el('div', 'message');
  message.setAttribute('role', 'status');
  const listPanel = el('section', 'panel');
  const report = el('section', 'report hidden');
  listPanel.append(el('h1', '', 'Local runs'), el('p', 'muted', 'Results under the container /data volume. Refresh to pick up new runs.'));
  const runsList = el('div', 'local-runs-list');
  const refreshButton = button('Refresh runs', 'button secondary', () => refreshRuns().catch(handleError));
  listPanel.append(refreshButton, runsList);
  shell.append(top, listPanel, message, report);
  root.append(shell);

  const reportRenderer = createReportRenderer({
    reportEl: report,
    getContext: () => ({ current }),
    sourceCache,
    client
  });

  function setMessage(text, type = 'info') {
    message.className = `message ${type}`;
    message.textContent = text;
  }

  function handleError(error) {
    setMessage(error?.message || String(error), 'error');
  }

  function showReport(reportData, repository, runMeta) {
    current = { repository, run: runMeta, report: reportData, localRunId: runMeta?.id };
    reportRenderer.resetSelection?.();
    reportRenderer.renderReport();
    report.classList.remove('hidden');
  }

  async function loadRun(run) {
    setMessage(`Loading ${run.artifact_name || run.id}…`, 'info');
    const zipBytes = await client.localBytes(`/api/runs/${encodeURIComponent(run.id)}/artifact.zip`);
    const { entries } = await parseZipBytes(zipBytes);
    let repositoryFullName = run.source_repository;
    if (!repositoryFullName && entries.has('manifest.json')) {
      const manifest = JSON.parse(new TextDecoder().decode(entries.get('manifest.json')));
      repositoryFullName = manifest.input_references?.source_repository;
    }
    const reportData = await buildReportFromLocalZip({
      zipBytes,
      entries,
      repositoryFullName: repositoryFullName || undefined
    });
    const repository = repositoryFromManifest(reportData.manifest);
    showReport(reportData, repository, { id: run.id, artifact_name: run.artifact_name });
    setMessage(`Loaded ${reportData.manifest.artifact_name}.`, 'success');
  }

  async function refreshRuns() {
    refreshButton.disabled = true;
    runsList.replaceChildren(el('p', 'muted', 'Loading…'));
    try {
      const runs = await client.localJson('/api/runs');
      runsList.replaceChildren();
      if (!runs.length) {
        runsList.append(el('p', 'muted', 'No runs yet. Use `diffmagic run … --out /data/<name>` on the host volume.'));
        setMessage('No local runs found.', 'warning');
        return;
      }
      for (const run of runs) {
        const card = el('div', 'panel local-run-card');
        const title = run.artifact_name || run.id;
        const hash = run.identity?.short_hash ? ` · ${run.identity.short_hash}` : '';
        card.append(el('h2', '', title), el('p', 'muted', `Run id: ${run.id}${hash}`));
        const loadButton = button('Open report', 'button primary', () => loadRun(run).catch(handleError));
        card.append(loadButton);
        runsList.append(card);
      }
      setMessage(`Found ${runs.length} run(s).`, 'success');
      if (options.autoRunId) {
        const picked = runs.find(item => item.id === options.autoRunId);
        if (picked) await loadRun(picked);
      }
    } finally {
      refreshButton.disabled = false;
    }
  }

  refreshRuns().catch(handleError);
  return { refreshRuns, loadRun, client };
}