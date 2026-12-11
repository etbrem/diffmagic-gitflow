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
  listPanel.append(
    el('h1', '', 'Local runs'),
    el('p', 'muted', 'Results under the container /data volume, or start a new public-repo run below.')
  );
  const runForm = el('form', 'panel local-run-form');
  runForm.addEventListener('submit', event => {
    event.preventDefault();
    submitRun().catch(handleError);
  });
  const repoInput = el('input', '', '');
  repoInput.type = 'text';
  repoInput.required = true;
  repoInput.placeholder = 'https://github.com/apache/kafka or apache/kafka';
  repoInput.name = 'repo_url';
  const beforeInput = el('input', '', '');
  beforeInput.type = 'text';
  beforeInput.placeholder = 'before commit SHA (optional if after given)';
  beforeInput.name = 'before';
  const afterInput = el('input', '', '');
  afterInput.type = 'text';
  afterInput.placeholder = 'after commit SHA (optional if before given)';
  afterInput.name = 'after';
  const commitInput = el('input', '', '');
  commitInput.type = 'text';
  commitInput.placeholder = 'single commit SHA or github.com/…/commit/…';
  commitInput.name = 'commit';
  const resolveHint = el(
    'p',
    'muted',
    'Leave one side empty to compare against parent (after) or next commit on default branch (before). Paste a GitHub compare URL into Repository.'
  );
  const submitButton = button('Start run', 'button primary', () => {});
  submitButton.type = 'submit';
  const formDisabled = el('p', 'muted hidden', 'Remote runs are disabled on this server (read-only serve).');
  const field = (labelText, input) => {
    const wrap = el('div', 'field');
    wrap.append(el('label', '', labelText), input);
    return wrap;
  };
  runForm.append(
    el('h2', '', 'New run'),
    field('Repository', repoInput),
    field('Before SHA', beforeInput),
    field('After SHA', afterInput),
    field('Single commit (optional)', commitInput),
    resolveHint,
    submitButton,
    formDisabled
  );
  const runProgress = el('pre', 'local-run-log hidden');
  runProgress.setAttribute('aria-live', 'polite');
  const runsList = el('div', 'local-runs-list');
  const refreshButton = button('Refresh runs', 'button secondary', () => refreshRuns().catch(handleError));
  listPanel.append(runForm, runProgress, refreshButton, runsList);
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
    current = {
      repository,
      run: runMeta,
      runMeta,
      report: reportData,
      localRunId: runMeta?.id
    };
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
    showReport(reportData, repository, {
      id: run.id,
      artifact_name: run.artifact_name,
      sha_resolution: run.sha_resolution,
      before: run.before,
      after: run.after
    });
    setMessage(`Loaded ${reportData.manifest.artifact_name}.`, 'success');
  }

  let pollTimer = null;

  function setRunFormEnabled(enabled, reason) {
    repoInput.disabled = !enabled;
    beforeInput.disabled = !enabled;
    afterInput.disabled = !enabled;
    commitInput.disabled = !enabled;
    submitButton.disabled = !enabled;
    if (!enabled && reason) {
      formDisabled.textContent = reason;
      formDisabled.classList.remove('hidden');
    } else {
      formDisabled.classList.add('hidden');
    }
  }

  async function submitRun() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    submitButton.disabled = true;
    runProgress.classList.remove('hidden');
    runProgress.textContent = 'Queueing run…';
    try {
      const body = {
        repo_url: repoInput.value.trim(),
        before: beforeInput.value.trim(),
        after: afterInput.value.trim()
      };
      if (commitInput.value.trim()) body.commit = commitInput.value.trim();
      const payload = await client.postRun(body);
      if (payload.sha_resolution?.notes?.length) {
        setMessage(payload.sha_resolution.notes.join(' '), 'warning');
      }
      const runId = payload.id;
      setMessage(`Run ${runId} ${payload.status}.`, 'info');
      await pollUntilDone(runId);
    } finally {
      submitButton.disabled = false;
    }
  }

  async function pollUntilDone(runId) {
    return new Promise((resolve, reject) => {
      const tick = async () => {
        try {
          const status = await client.fetchRunStatus(runId);
          const tail = status.log_tail ? `\n${status.log_tail}` : '';
          runProgress.textContent = `Status: ${status.status}${tail}`;
          if (status.status === 'resolving') {
            setMessage(`Run ${runId} is resolving the commit range (git)…`, 'info');
          }
          if (status.status === 'done') {
            clearInterval(pollTimer);
            pollTimer = null;
            setMessage(`Run ${runId} finished.`, 'success');
            await refreshRuns();
            await loadRun({
              id: runId,
              artifact_name: status.artifact_name || runId,
              source_repository: status.source_repository,
              sha_resolution: status.sha_resolution
            });
            resolve();
            return;
          }
          if (status.status === 'failed') {
            clearInterval(pollTimer);
            pollTimer = null;
            throw new Error(status.error || `Run ${runId} failed`);
          }
        } catch (error) {
          clearInterval(pollTimer);
          pollTimer = null;
          reject(error);
        }
      };
      pollTimer = setInterval(() => {
        tick().catch(reject);
      }, 2000);
      tick().catch(reject);
    });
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
        const statusText = run.status && run.status !== 'done' ? ` · ${run.status}` : '';
        card.append(el('h2', '', title), el('p', 'muted', `Run id: ${run.id}${hash}${statusText}`));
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

  client
    .localJson('/api/config')
    .then(config => {
      if (config.allow_post_runs === false) {
        setRunFormEnabled(false, 'Remote runs are disabled on this server (read-only serve).');
      }
    })
    .catch(() => {});

  refreshRuns().catch(handleError);
  return { refreshRuns, loadRun, client, submitRun };
}