import { buildReportFromLocalZip, parseZipBytes } from './viewer-artifact.mjs';
import { createReportRenderer } from './viewer-report.mjs';
import { button, el } from './viewer-dom.mjs';
import { createLocalServerClient } from './viewer-local-client.mjs';
import { icon } from './viewer-icons.mjs';
import { iconButton, shortSha } from './viewer-ui.mjs';
import { createSiteNav } from './viewer-nav.mjs';

function repositoryFromManifest(manifest) {
  const fullName = manifest?.input_references?.source_repository || 'local/artifact';
  const slash = fullName.indexOf('/');
  const owner = slash === -1 ? 'local' : fullName.slice(0, slash);
  const name = slash === -1 ? fullName : fullName.slice(slash + 1);
  return { full_name: fullName, owner: { login: owner }, name };
}

function showToast(text, type = 'info') {
  if (typeof document === 'undefined') return;
  let toast = document.querySelector('.viewer-toast');
  if (!toast) {
    toast = el('div', 'viewer-toast');
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.textContent = text;
  toast.className = `viewer-toast viewer-toast-${type} show`;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
}

export function startLocalViewer(options = {}) {
  const root = options.root || document.getElementById('app');
  if (!root) throw new Error('Viewer root element is missing.');
  const client = options.client || createLocalServerClient(options.apiBase || '');

  const RUNS_PAGE_SIZE = 10;
  let current = null;
  let runsOffset = 0;
  let runsTotal = 0;
  const sourceCache = new Map();

  root.replaceChildren();

  function goHome() {
    report.classList.add('hidden');
    report.classList.remove('report-app', 'report-app-mobile');
    listPanel.classList.remove('hidden');
    shell.classList.remove('viewer-shell-wide', 'viewer-in-report');
    root.classList.remove('viewer-in-report');
    document.body?.classList?.remove('viewer-in-report');
    current = null;
    siteNav.renderHome();
    if (typeof history !== 'undefined' && typeof location !== 'undefined') {
      const params = new URLSearchParams(location.search);
      params.delete('run');
      params.delete('component');
      params.delete('file');
      params.delete('line');
      params.delete('view');
      params.delete('q');
      const q = params.toString();
      history.replaceState(null, '', `${location.pathname}${q ? `?${q}` : ''}`);
    }
    setMessage('', 'info');
  }

  const siteNav = createSiteNav({ onHome: goHome });
  const shell = el('div', 'viewer-shell viewer-home');
  const message = el('div', 'message');
  message.setAttribute('role', 'status');
  const listPanel = el('section', 'home-panel');
  const report = el('section', 'report hidden');
  listPanel.append(el('h1', '', 'Local runs'));

  const runForm = el('form', 'home-run-card');
  runForm.addEventListener('submit', event => {
    event.preventDefault();
    submitRun().catch(handleError);
  });
  const repoField = el('label', 'field home-repo-field');
  const repoInput = el('input', '', '');
  repoInput.type = 'text';
  repoInput.required = true;
  repoInput.placeholder = 'https://github.com/apache/kafka or apache/kafka';
  repoInput.name = 'repo_url';
  repoField.append(el('span', 'field-label', 'Repository'), repoInput);
  const beforeInput = el('input', '', '');
  beforeInput.type = 'text';
  beforeInput.placeholder = 'before SHA';
  beforeInput.name = 'before';
  const afterInput = el('input', '', '');
  afterInput.type = 'text';
  afterInput.placeholder = 'after SHA';
  afterInput.name = 'after';
  const commitInput = el('input', '', '');
  commitInput.type = 'text';
  commitInput.placeholder = 'single commit (optional)';
  commitInput.name = 'commit';
  const resolveHint = el(
    'p',
    'muted home-run-hint',
    'Leave one side empty for parent/next on default branch, or paste a GitHub compare URL.'
  );
  const submitButton = button('Start run', 'button primary', () => {});
  submitButton.type = 'submit';
  const formDisabled = el('p', 'muted hidden', 'Remote runs are disabled on this server (read-only serve).');
  const shaRow = el('div', 'home-sha-row');
  shaRow.append(
    el('label', 'field-label', 'Before'),
    beforeInput,
    el('label', 'field-label', 'After'),
    afterInput,
    el('label', 'field-label', 'Single'),
    commitInput
  );
  const formActions = el('div', 'home-form-actions');
  formActions.append(submitButton);
  runForm.append(
    el('h2', '', 'New run'),
    repoField,
    shaRow,
    resolveHint,
    formActions,
    formDisabled
  );
  const runProgress = el('pre', 'local-run-log hidden');
  runProgress.setAttribute('aria-live', 'polite');

  const runsHeader = el('div', 'runs-table-header');
  runsHeader.append(el('h2', '', 'Runs'));
  const refreshButton = iconButton('refresh-cw', {
    label: 'Refresh runs',
    onClick: () => refreshRuns().catch(handleError)
  });
  runsHeader.append(refreshButton);
  const runsTableWrap = el('div', 'runs-table-wrap');
  const runsList = el('table', 'runs-table');
  const runsHead = el('thead', '');
  const headRow = el('tr', '');
  for (const label of ['Repository', 'Range', 'Status', 'Run id', 'Artifact', '']) {
    headRow.append(el('th', '', label));
  }
  runsHead.append(headRow);
  const runsBody = el('tbody', '');
  runsList.append(runsHead, runsBody);
  runsTableWrap.append(runsList);

  const runsPager = el('div', 'runs-pager');
  const prevPageButton = button('Previous', 'button secondary runs-pager-prev', () => {
    goToRunsPage(runsOffset - RUNS_PAGE_SIZE);
  });
  prevPageButton.type = 'button';
  const pageLabel = el('span', 'muted runs-pager-label', '');
  const nextPageButton = button('Next', 'button secondary runs-pager-next', () => {
    goToRunsPage(runsOffset + RUNS_PAGE_SIZE);
  });
  nextPageButton.type = 'button';
  runsPager.append(prevPageButton, pageLabel, nextPageButton);

  listPanel.append(runForm, runProgress, runsHeader, runsTableWrap, runsPager);
  shell.append(siteNav.nav, listPanel, message, report);
  root.append(shell);

  const reportRenderer = createReportRenderer({
    reportEl: report,
    getContext: () => ({ current }),
    sourceCache,
    client,
    siteNav
  });

  function setMessage(text, type = 'info') {
    if (type === 'success' && text) {
      showToast(text);
      message.className = 'message';
      message.textContent = '';
      return;
    }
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
    listPanel.classList.add('hidden');
    shell.classList.add('viewer-shell-wide', 'viewer-in-report');
    root.classList.add('viewer-in-report');
    root.classList.remove('viewer-shell');
    document.body?.classList?.add('viewer-in-report');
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
            await refreshRuns(0);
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

  function statusPill(status) {
    const pill = el('span', `run-status run-status-${status || 'unknown'}`, status || 'unknown');
    return pill;
  }

  function runBeforeAfter(run) {
    const refs = run.sha_resolution || {};
    const before = run.before || refs.before || refs.before_sha || '';
    const after = run.after || refs.after || refs.after_sha || '';
    return { before, after };
  }

  function formatRunRange(run) {
    const { before, after } = runBeforeAfter(run);
    const left = shortSha(before);
    const right = shortSha(after);
    if (!left && !right) return '—';
    return `${left || '?'}…${right || '?'}`;
  }

  function formatFreed(bytes) {
    const value = Number(bytes) || 0;
    if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
    if (value >= 1024) return `${(value / 1024).toFixed(0)} KB`;
    return `${value} B`;
  }

  async function deleteRun(run) {
    const label = run.artifact_name || run.id;
    if (typeof confirm !== 'function') {
      setMessage('Run deletion needs browser confirmation.', 'error');
      return;
    }
    if (!confirm(`Delete run ${label} (${run.id}) and its artifacts? This cannot be undone.`)) {
      return;
    }
    setMessage(`Deleting ${label}…`, 'info');
    try {
      const result = await client.deleteRun(run.id);
      await refreshRuns();
      setMessage(`Deleted ${run.id} (${formatFreed(result?.freed_bytes)} freed).`, 'success');
    } catch (error) {
      handleError(error);
    }
  }

  function goToRunsPage(offset) {
    refreshRuns(Math.max(0, offset)).catch(handleError);
  }

  function updatePager(pageCount) {
    const totalPages = Math.max(1, pageCount);
    const pageNumber = Math.floor(runsOffset / RUNS_PAGE_SIZE) + 1;
    pageLabel.textContent = `Page ${pageNumber} of ${totalPages} (${runsTotal} run${runsTotal === 1 ? '' : 's'})`;
    prevPageButton.disabled = runsOffset <= 0;
    nextPageButton.disabled = runsOffset + RUNS_PAGE_SIZE >= runsTotal;
  }

  async function refreshRuns(offset = runsOffset) {
    runsOffset = Math.max(0, offset);
    refreshButton.disabled = true;
    runsBody.replaceChildren();
    const loadingRow = el('tr', '');
    const loadingCell = el('td', 'muted', 'Loading…');
    loadingCell.colSpan = 6;
    loadingRow.append(loadingCell);
    runsBody.append(loadingRow);
    try {
      const page = await client.localRunsPage(`/api/runs?limit=${RUNS_PAGE_SIZE}&offset=${runsOffset}`);
      const runs = page.runs;
      runsTotal = page.total;
      if (!runs.length && runsTotal > 0 && runsOffset > 0) {
        runsOffset = Math.max(0, (Math.ceil(runsTotal / RUNS_PAGE_SIZE) - 1) * RUNS_PAGE_SIZE);
        return await refreshRuns(runsOffset);
      }
      runsBody.replaceChildren();
      updatePager(Math.ceil(runsTotal / RUNS_PAGE_SIZE));
      if (!runs.length) {
        const row = el('tr', '');
        const cell = el('td', 'muted', runsTotal ? 'No runs on this page.' : 'No runs yet.');
        cell.colSpan = 6;
        row.append(cell);
        runsBody.append(row);
        setMessage(runsTotal ? 'No runs on this page.' : 'No local runs found.', 'warning');
        return;
      }
      for (const run of runs) {
        const row = el('tr', 'runs-row');
        const repo = run.source_repository || run.source_id || (run.source_kind === 'upload' ? 'upload' : '—');
        const rangeText = formatRunRange(run);
        const openRun = () => loadRun(run).catch(handleError);
        const repoCell = el('td', '');
        const repoBtn = button(repo, 'button linkish runs-open', openRun);
        repoBtn.type = 'button';
        repoCell.append(repoBtn);
        const rangeCell = el('td', 'revision-line');
        const rangeBtn = button(rangeText, 'button linkish runs-open', openRun);
        rangeBtn.type = 'button';
        rangeCell.append(rangeBtn);
        const openBtn = button('Open', 'button secondary runs-open-action', openRun);
        repoCell.dataset.label = 'Repository';
        rangeCell.dataset.label = 'Range';
        const statusCell = el('td', '');
        statusCell.dataset.label = 'Status';
        statusCell.append(statusPill(run.status || 'done'));
        const idCell = el('td', 'muted');
        idCell.dataset.label = 'Run id';
        idCell.textContent = run.id;
        const artifactCell = el('td', 'muted');
        artifactCell.dataset.label = 'Artifact';
        artifactCell.textContent = run.artifact_name || '—';
        const actionCell = el('td', 'runs-row-action');
        actionCell.dataset.label = 'Actions';
        actionCell.append(openBtn);
        if (run.status === 'done' || run.status === 'failed') {
          const deleteBtn = button('Delete', 'button secondary runs-delete-action', () => {
            deleteRun(run).catch(handleError);
          });
          deleteBtn.type = 'button';
          deleteBtn.setAttribute('aria-label', `Delete run ${run.id}`);
          actionCell.append(deleteBtn);
        }
        row.append(repoCell, rangeCell, statusCell, idCell, artifactCell, actionCell);
        runsBody.append(row);
      }
      setMessage(`Showing ${runs.length} of ${runsTotal} run(s).`, 'success');
      if (options.autoRunId) {
        const picked = runs.find(item => item.id === options.autoRunId);
        if (picked) {
          await loadRun(picked);
        } else {
          const status = await client.fetchRunStatus(options.autoRunId).catch(() => null);
          if (status && status.id) await loadRun(status);
        }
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
