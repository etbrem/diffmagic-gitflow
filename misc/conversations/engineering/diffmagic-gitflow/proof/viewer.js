import { API_DEFAULT, CONFIGURED_CONSUMER_REPOS } from './viewer-config.mjs';
import { createGitHubClient, encodeRepoPath, parseRepo } from './viewer-github.mjs';
import { assertDistinctRevisions, resolveRevisionSelector } from './viewer-revision.mjs';
import {
  CENTRAL_PIN_DISPLAY,
  clearRunSession,
  createRequestId,
  DISPATCH_UNCERTAIN_RECOVERY_HINT,
  buildPendingDispatchSession,
  finalizeDispatchSession,
  isExplicitDispatchFailure,
  loadRunSession,
  postConsumerDispatch,
  prepareConsumerDispatch,
  resolveTrackedRun,
  saveRunSession,
  validateRunSession
} from './viewer-run.mjs';
import {
  INSTALL_ARTIFACTS,
  buildInstallPlan,
  canAutoInstall,
  classifyInstallation,
  installationSummary
} from './viewer-install.mjs';
import { executeRepositoryInstall, fetchRemoteInstallFiles } from './viewer-install-apply.mjs';
import {
  buildReportFromGithubArtifact,
  buildReportFromLocalZip,
  downloadArtifactZip,
  parseZipBytes
} from './viewer-artifact.mjs';
import { createReportRenderer } from './viewer-report.mjs';
import { button, el } from './viewer-dom.mjs';

export function startViewer(token, options = {}) {
  const root = options.root || document.getElementById('app');
  if (!root) throw new Error('Viewer root element is missing.');
  if (typeof token !== 'string' || !token) throw new Error('GitHub authorization is missing.');

  const client = createGitHubClient(token, {
    apiBase: options.apiBase || API_DEFAULT,
    onUnauthorized: options.onUnauthorized
  });

  let current = null;
  const sourceCache = new Map();
  let activeMode = 'run';

  root.replaceChildren();
  const shell = el('div', 'viewer-shell');
  const top = el('header', 'viewer-topbar');
  const brand = el('div', 'viewer-brand');
  brand.append(el('strong', '', 'Diffmagic'), el('span', 'muted', options.userLogin ? `Signed in as @${options.userLogin}` : 'Semantic report viewer'));
  const logout = button('Sign out', 'button secondary', () => {
    client.clearToken();
    current = null;
    sourceCache.clear();
    clearRunSession();
    options.onSignOut?.();
  });
  top.append(brand, logout);

  const modeBar = el('nav', 'mode-bar');
  const modePanels = { run: el('div', 'mode-panel'), install: el('div', 'mode-panel hidden'), load: el('div', 'mode-panel hidden') };
  const message = el('div', 'message', 'Choose a mode to begin.');
  message.setAttribute('role', 'status');
  const report = el('section', 'report hidden');

  function setMode(mode) {
    activeMode = mode;
    for (const [key, panel] of Object.entries(modePanels)) {
      panel.classList.toggle('hidden', key !== mode);
    }
    for (const child of modeBar.children) {
      child.classList.toggle('active', child.dataset.mode === mode);
    }
  }

  for (const mode of [
    ['run', 'Run Diffmagic'],
    ['install', 'Install to repo'],
    ['load', 'Load report']
  ]) {
    const tab = button(mode[1], `mode-tab ${mode[0] === 'run' ? 'active' : ''}`, () => setMode(mode[0]));
    tab.dataset.mode = mode[0];
    modeBar.append(tab);
  }

  shell.append(top, modeBar, modePanels.run, modePanels.install, modePanels.load, message, report);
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

  function showReport(reportData, repository, run) {
    current = { repository, run: run || null, report: reportData };
    reportRenderer.resetSelection();
    reportRenderer.renderReport();
  }

  // --- Run Diffmagic ---
  mountRunMode(modePanels.run);
  mountInstallMode(modePanels.install);
  mountLoadMode(modePanels.load);

  const resumed = validateRunSession(loadRunSession());
  if (resumed?.dispatched) {
    setMode('run');
    setMessage('Resuming workflow polling from the previous session…', 'info');
    resumePolling(resumed).catch(error => setMessage(error.message, 'error'));
  }

  function mountRunMode(panel) {
    panel.append(el('h1', '', 'Run Diffmagic'));
    panel.append(el('p', 'muted', `Dispatch uses the repository default branch as workflow ref (not the head commit). A run session is saved before the dispatch POST; refresh/resume correlates or polls that session and never dispatches twice.`));
    const repoSelect = el('select', 'repo-select');
    const baseInput = Object.assign(el('input'), { placeholder: 'Base branch or commit', autocomplete: 'off' });
    const headInput = Object.assign(el('input'), { placeholder: 'Head branch or commit', autocomplete: 'off' });
    const resolvedBox = el('div', 'resolved-box muted');
    const dispatchButton = button('Dispatch workflow', 'button primary', onDispatch);
    const refreshButton = button('Refresh / resume polling', 'button secondary', onRefresh);
    const cancelSessionButton = button('Cancel run session', 'button secondary', () => {
      clearRunSession();
      setMessage('Cleared the in-progress run session. Dispatch is available again.', 'info');
    });
    const fields = el('div', 'selector-fields');
    fields.append(
      labeled('Consumer repository', repoSelect),
      labeled('Base revision', baseInput),
      labeled('Head revision', headInput)
    );
    panel.append(fields, resolvedBox, el('div', 'field-actions', dispatchButton, refreshButton, cancelSessionButton));
    populateRepoSelect(repoSelect);

    async function resolvePair() {
      const fullName = repoSelect.value;
      if (!fullName) throw new Error('Select a consumer repository.');
      const base = await resolveRevisionSelector(client, fullName, baseInput.value, 'Base');
      const head = await resolveRevisionSelector(client, fullName, headInput.value, 'Head');
      assertDistinctRevisions(base, head);
      resolvedBox.textContent = `Base ${base.sha} · ${base.message} | Head ${head.sha} · ${head.message}`;
      return { fullName, base, head };
    }

    async function onDispatch() {
      const active = validateRunSession(loadRunSession());
      if (active?.dispatched) {
        const hint = active.dispatchPending
          ? `Dispatch may already be in flight for request ${active.requestId}. ${DISPATCH_UNCERTAIN_RECOVERY_HINT}`
          : 'A run session is already active. Refresh to resume or cancel the session before dispatching again.';
        setMessage(hint, 'warning');
        return;
      }
      try {
        dispatchButton.disabled = true;
        report.classList.add('hidden');
        const { fullName, base, head } = await resolvePair();
        const requestId = createRequestId();
        setMessage('Preparing workflow dispatch…');
        const prepared = await prepareConsumerDispatch(client, fullName, {
          beforeSha: base.sha,
          afterSha: head.sha,
          requestId
        });
        const pendingSession = buildPendingDispatchSession({
          fullName,
          beforeSha: base.sha,
          afterSha: head.sha,
          requestId,
          workflowId: prepared.workflow.id,
          dispatchRef: prepared.ref,
          dispatchRefSha: prepared.dispatchRefSha
        });
        saveRunSession(pendingSession);
        setMessage('Dispatching consumer workflow…');
        const posted = await postConsumerDispatch(client, fullName, prepared);
        const session = finalizeDispatchSession(pendingSession, posted);
        saveRunSession(session);
        const idNote = session.workflowRunId ? `workflow run ${session.workflowRunId}` : `request ID ${requestId}`;
        setMessage(`Dispatched ${fullName} on ref ${prepared.ref}; tracking ${idNote}.`, 'success');
        await resumePolling(session);
      } catch (error) {
        const pending = validateRunSession(loadRunSession());
        if (pending?.dispatchPending && !isExplicitDispatchFailure(error)) {
          setMessage(
            `Dispatch outcome uncertain (${error.message}). ${DISPATCH_UNCERTAIN_RECOVERY_HINT}`,
            'warning'
          );
        } else if (pending?.dispatchPending && isExplicitDispatchFailure(error)) {
          clearRunSession();
          setMessage(error.message || 'Dispatch failed.', 'error');
        } else {
          setMessage(error.message || 'Dispatch failed.', 'error');
        }
      } finally {
        dispatchButton.disabled = false;
      }
    }

    async function onRefresh() {
      const session = validateRunSession(loadRunSession());
      if (!session) {
        setMessage('No in-progress run session. Dispatch or select revisions first.', 'warning');
        return;
      }
      try {
        refreshButton.disabled = true;
        await resumePolling(session);
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        refreshButton.disabled = false;
      }
    }

    async function resumePolling(session) {
      const { run, method } = await resolveTrackedRun(client, session);
      if (!run) {
        setMessage(`Waiting for workflow_dispatch run diffmagic-req-${session.requestId} on ${session.dispatchRef || 'default branch'}…`, 'info');
        return;
      }
      const nextSession = {
        ...session,
        workflowRunId: session.workflowRunId || run.id,
        correlationMethod: method
      };
      saveRunSession(nextSession);
      if (run.status !== 'completed') {
        setMessage(`Run ${run.id} is ${run.status || 'in progress'}. Refresh to continue polling.`, 'info');
        return;
      }
      if (run.conclusion !== 'success') {
        setMessage(`Run ${run.id} completed with conclusion: ${run.conclusion || 'unknown'}.`, 'warning');
        return;
      }
      setMessage(`Run ${run.id} succeeded. Loading artifacts…`, 'success');
      await loadArtifactsForRun(session.fullName, run, session.requestId);
      clearRunSession();
    }

    async function loadArtifactsForRun(fullName, run, requestId) {
      const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
      const artifactList = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${run.id}/artifacts?per_page=100`);
      const artifacts = (artifactList.artifacts || []).filter(item => item.expired !== true);
      if (!artifacts.length) throw new Error('The workflow run completed but no unexpired artifacts were found.');
      const prefix = `req-${requestId}`.toLowerCase();
      const preferred = artifacts.filter(a => String(a.name || '').toLowerCase().startsWith(prefix));
      if (preferred.length !== 1) {
        throw new Error(preferred.length > 1
          ? 'Multiple artifacts matched the request ID prefix.'
          : `No artifact name starts with ${prefix}. Expected artifact_prefix req-<request_id> in the consumer workflow.`);
      }
      const chosen = preferred[0];
      const metadata = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/artifacts/${chosen.id}`);
      const zipBytes = await downloadArtifactZip(client, repository.owner.login, repository.name, chosen.id);
      const { entries } = await parseZipBytes(zipBytes);
      const reportData = await buildReportFromGithubArtifact({ zipBytes, entries, metadata, repository, run });
      showReport(reportData, repository, run);
      setMessage(`Verified artifact ${metadata.name} from run ${run.id}.`, 'success');
    }

  }

  function mountInstallMode(panel) {
    panel.append(el('h1', '', 'Install to repository'));
    panel.append(el('p', 'muted', 'Analyze classifies current/missing/conflict files. Install creates a branch (or bootstraps an empty repo), adds only missing files, and opens a PR when permitted. Contents write is required.'));
    const repoSelect = el('select', 'repo-select');
    const analyzeButton = button('Analyze installation', 'button primary', analyze);
    const installButton = button('Install missing files', 'button primary', install);
    installButton.disabled = true;
    const results = el('div', 'install-results');
    panel.append(labeled('Repository', repoSelect), el('div', 'field-actions', analyzeButton, installButton), results);
    populateRepoSelect(repoSelect, true);
    let lastRows = null;

    async function install() {
      if (!lastRows) {
        setMessage('Analyze the repository before installing.', 'warning');
        return;
      }
      const plan = buildInstallPlan(lastRows);
      if (!plan.allowed) {
        setMessage('Installation is blocked while conflicting workflows exist.', 'error');
        return;
      }
      if (plan.action === 'noop') {
        setMessage('Nothing to install; tracked files already match the template.', 'info');
        return;
      }
      if (!globalThis.confirm(`Install ${plan.files.length} missing file(s) to ${repoSelect.value}? This writes to GitHub using your account token.`)) {
        return;
      }
      try {
        installButton.disabled = true;
        const result = await executeRepositoryInstall(client, repoSelect.value, lastRows);
        const detail = result.pullUrl ? ` Pull request: ${result.pullUrl}` : (result.message ? ` ${result.message}` : '');
        setMessage(`Install ${result.status}.${detail}`, 'success');
      } catch (error) {
        if (String(error.message).includes('denied')) {
          setMessage('GitHub denied Contents write. Install requires permission to create branches/commits/PRs in this repository.', 'error');
        } else {
          setMessage(error.message, 'error');
        }
      } finally {
        installButton.disabled = !canAutoInstall(lastRows || []);
      }
    }

    async function analyze() {
      try {
        analyzeButton.disabled = true;
        results.replaceChildren();
        const fullName = repoSelect.value;
        if (!fullName) throw new Error('Select a repository.');
        const remoteFiles = await fetchRemoteInstallFiles(client, fullName);
        const rows = classifyInstallation(remoteFiles);
        lastRows = rows;
        installButton.disabled = !canAutoInstall(rows);
        const summary = installationSummary(rows);
        setMessage(`Install analysis for ${fullName}: ${summary.current || 0} current, ${summary.missing || 0} missing, ${summary.conflict || 0} conflicting.`, 'info');
        for (const row of rows) {
          const card = el('section', 'panel install-card');
          card.append(el('h2', '', row.label));
          card.append(el('p', '', `Status: ${row.file.status}`));
          if (row.file.detail) card.append(el('p', 'muted', row.file.detail));
          const pre = el('pre', 'raw-text', row.content);
          card.append(el('h3', '', 'Recommended file'), pre);
          results.append(card);
        }
        const plan = buildInstallPlan(rows);
        const actions = el('div', 'field-actions');
        if (!plan.allowed) {
          actions.append(el('p', 'warning', 'Install is blocked until conflicting workflows are resolved manually.'));
        } else if (plan.action === 'noop') {
          actions.append(el('p', 'muted', 'Install is unnecessary; all tracked files are current.'));
        } else {
          actions.append(el('p', 'muted', `Install will add ${plan.files.length} missing file(s) on a dedicated branch and open a pull request when the API allows it.`));
        }
        results.append(actions);
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        analyzeButton.disabled = false;
      }
    }
  }

  function mountLoadMode(panel) {
    panel.append(el('h1', '', 'Load report'));
    panel.append(el('p', 'muted', 'Open an artifact from GitHub Actions or validate a downloaded artifact ZIP locally.'));
    const repoInput = Object.assign(el('input'), { placeholder: 'OWNER/REPOSITORY', autocomplete: 'off' });
    const runInput = Object.assign(el('input'), { placeholder: 'Workflow run ID', inputMode: 'numeric', autocomplete: 'off' });
    const findButton = button('Find artifacts', 'button primary', findArtifacts);
    const artifactPanel = el('section', 'panel hidden');
    const artifactSelect = el('select', 'artifact-select');
    const loadArtifactButton = button('Load selected artifact', 'button primary', loadArtifact);
    artifactPanel.append(el('h2', '', 'Artifacts'), el('div', 'artifact-actions', artifactSelect, loadArtifactButton));
    const zipInput = Object.assign(el('input'), { type: 'file', accept: '.zip,application/zip' });
    const zipRepoInput = Object.assign(el('input'), { placeholder: 'Optional OWNER/REPO for manifest check', autocomplete: 'off' });
    const loadZipButton = button('Load local ZIP', 'button secondary', loadZip);
    panel.append(
      el('h2', '', 'From GitHub Actions'),
      el('div', 'selector-fields', labeled('Repository', repoInput), labeled('Run ID', runInput)),
      el('div', 'field-actions', findButton),
      artifactPanel,
      el('h2', '', 'From local ZIP'),
      el('div', 'selector-fields', labeled('Artifact ZIP', zipInput), labeled('Repository (optional)', zipRepoInput)),
      el('div', 'field-actions', loadZipButton)
    );

    let loadContext = null;

    async function findArtifacts() {
      try {
        findButton.disabled = true;
        report.classList.add('hidden');
        const fullName = parseRepo(repoInput.value);
        const runId = runInput.value.trim();
        if (!/^\d{1,20}$/.test(runId)) throw new Error('Enter a numeric workflow run ID.');
        const [repository, run, artifactList] = await Promise.all([
          client.apiJson(`/repos/${encodeRepoPath(fullName)}`),
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${encodeURIComponent(runId)}`),
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${encodeURIComponent(runId)}/artifacts?per_page=100`)
        ]);
        const artifacts = (artifactList.artifacts || []).filter(item => item.expired !== true);
        loadContext = { repository, run, artifacts };
        artifactSelect.replaceChildren();
        for (const artifact of artifacts) {
          const option = el('option');
          option.value = String(artifact.id);
          option.textContent = `${artifact.name} · ${artifact.size_in_bytes} bytes`;
          artifactSelect.append(option);
        }
        artifactPanel.classList.toggle('hidden', !artifacts.length);
        setMessage(artifacts.length ? `Found ${artifacts.length} artifact(s).` : 'No unexpired artifacts.', artifacts.length ? 'success' : 'warning');
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        findButton.disabled = false;
      }
    }

    async function loadArtifact() {
      if (!loadContext) return;
      try {
        loadArtifactButton.disabled = true;
        const artifactId = Number(artifactSelect.value);
        const listed = loadContext.artifacts.find(item => Number(item.id) === artifactId);
        const owner = loadContext.repository.owner.login;
        const repoName = loadContext.repository.name;
        const metadata = await client.apiJson(`/repos/${encodeRepoPath(loadContext.repository.full_name)}/actions/artifacts/${artifactId}`);
        if (Number(metadata.workflow_run?.id) !== Number(loadContext.run.id)) throw new Error('Artifact belongs to a different workflow run.');
        const zipBytes = await downloadArtifactZip(client, owner, repoName, artifactId);
        const { entries } = await parseZipBytes(zipBytes);
        const reportData = await buildReportFromGithubArtifact({ zipBytes, entries, metadata, repository: loadContext.repository, run: loadContext.run });
        showReport(reportData, loadContext.repository, loadContext.run);
        setMessage(`Verified artifact ${listed.name}.`, 'success');
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        loadArtifactButton.disabled = false;
      }
    }

    async function loadZip() {
      try {
        loadZipButton.disabled = true;
        report.classList.add('hidden');
        const file = zipInput.files?.[0];
        if (!file) throw new Error('Choose an artifact ZIP file.');
        const zipBytes = new Uint8Array(await file.arrayBuffer());
        const { entries } = await parseZipBytes(zipBytes);
        const repoHint = zipRepoInput.value.trim() ? parseRepo(zipRepoInput.value) : '';
        const repository = repoHint
          ? await client.apiJson(`/repos/${encodeRepoPath(repoHint)}`)
          : { full_name: 'unknown/unknown', owner: { login: 'unknown' }, name: 'unknown' };
        const reportData = await buildReportFromLocalZip({ zipBytes, entries, repositoryFullName: repoHint || null });
        showReport(reportData, repository, null);
        setMessage('Local artifact ZIP validated (manifest checksums).', 'success');
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        loadZipButton.disabled = false;
      }
    }
  }

  async function populateRepoSelect(select, includeAllConfigured = false) {
    select.replaceChildren();
    for (const cfg of CONFIGURED_CONSUMER_REPOS) {
      let accessible = false;
      try {
        await client.apiJson(`/repos/${encodeRepoPath(cfg.fullName)}`);
        accessible = true;
      } catch {
        accessible = false;
      }
      if (!accessible && !includeAllConfigured) continue;
      const option = el('option');
      option.value = cfg.fullName;
      option.textContent = `${cfg.fullName}${accessible ? '' : ' (not accessible)'}`;
      option.disabled = !accessible;
      select.append(option);
    }
    if (!select.children.length) {
      select.append(Object.assign(el('option'), { value: '', textContent: 'No eligible repositories visible' }));
    }
  }

  function labeled(text, control) {
    const label = el('label', 'field');
    label.append(el('span', '', text), control);
    return label;
  }
}