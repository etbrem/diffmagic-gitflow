import { API_DEFAULT } from './viewer-config.mjs?v=22d84a0417aa8adf1b68e976587194b430af2d80';
import { createGitHubClient, encodeRepoPath, parseRepo } from './viewer-github.mjs';
import { assertDistinctRevisions, resolveRevisionSelector } from './viewer-revision.mjs';
import {
  CENTRAL_PIN_DISPLAY,
  clearRunSession,
  clearCacheSession,
  createRequestId,
  DISPATCH_UNCERTAIN_RECOVERY_HINT,
  buildPendingDispatchSession,
  buildPendingCacheSession,
  finalizeDispatchSession,
  isExplicitDispatchFailure,
  loadRunSession,
  loadCacheSession,
  postConsumerDispatch,
  prepareConsumerDispatch,
  prepareConsumerCacheDispatch,
  waitForTrackedRun,
  waitForRunCompletion,
  saveRunSession,
  saveCacheSession,
  validateRunSession,
  validateCacheSession
} from './viewer-run.mjs?v=ebe8fb2843f552f2aaa783fe383e54e87fbb293a';
import {
  INSTALL_POLICY_NOTE,
  INSTALL_PERMISSIONS_NOTE,
  TARGET_WORKFLOW_PATH,
  canOfferInstall,
  consumerWorkflowTemplate,
  formatPreflightSummary
} from './viewer-install.mjs?v=7836bf5a5733747a36023e559995d8bb1b7e07e1';
import { executeRepositoryInstall } from './viewer-install-apply.mjs';
import { analyzeRepositoryInstall } from './viewer-install-inventory.mjs';
import {
  buildReportFromGithubArtifact,
  buildReportFromLocalZip,
  downloadArtifactZip,
  parseZipBytes
} from './viewer-artifact.mjs?v=1b4e240f2dfda03a812517f337c93985d917fa93';
import { createReportRenderer } from './viewer-report.mjs?v=96f0618435fb545b3c58f31ddfdcc106c27d76df';
import { isArtifactSearchCurrent, loadGithubArtifactFromContext } from './viewer-load-flow.mjs';
import { checkSetup, explainInstallError, isGithubHttpsUrl, INSTALL_NEW_URL } from './viewer-setup.mjs';
import { button, el } from './viewer-dom.mjs';
import { createAutocomplete } from './viewer-autocomplete.mjs';

export function startViewer(token, options = {}) {
  const root = options.root || document.getElementById('app');
  if (!root) throw new Error('Viewer root element is missing.');
  if (typeof token !== 'string' || (!token && options.bff !== true)) throw new Error('GitHub authorization is missing.');

  const client = createGitHubClient(token || '', {
    apiBase: options.apiBase || API_DEFAULT,
    bff: options.bff === true,
    csrfToken: options.csrfToken || '',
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
  const modePanels = { run: el('div', 'mode-panel'), setup: el('div', 'mode-panel hidden') };
  const message = el('div', 'message');
  message.setAttribute('role', 'status');
  const report = el('section', 'report hidden');

  function setMode(mode) {
    activeMode = mode;
    for (const [key, panel] of Object.entries(modePanels)) {
      panel.classList.toggle('hidden', key !== mode);
    }
    for (const child of modeBar.children) {
      const active = child.dataset.mode === mode;
      child.classList.toggle('active', active);
      child.setAttribute('aria-pressed', String(active));
    }
    if (mode === 'run') refreshRevisionSuggestionsForMode?.();
  }

  for (const mode of [['run', 'Run Diffmagic'], ['setup', 'Setup']]) {
    const tab = button(mode[1], `mode-tab ${mode[0] === 'run' ? 'active' : ''}`, () => setMode(mode[0]));
    tab.dataset.mode = mode[0];
    tab.setAttribute('aria-pressed', String(mode[0] === 'run'));
    modeBar.append(tab);
  }

  shell.append(top, modeBar, modePanels.run, modePanels.setup, message, report);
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
  let runResumePolling = null;
  let runTrackingController = null;
  let loadArtifactsForRunFromUnifiedView = null;
  let refreshRevisionSuggestionsForMode = null;
  let refreshRunSuggestionsForRepository = null;

  const runModeControls = mountRunMode(modePanels.run);
  mountLoadMode(modePanels.run, runModeControls);
  mountInstallMode(modePanels.setup);

  const resumed = validateRunSession(loadRunSession());
  if (resumed?.dispatched && runResumePolling) {
    setMode('run');
    setMessage('Resuming workflow polling from the previous session…', 'info');
    runResumePolling(resumed).catch(error => setMessage(error.message, 'error'));
  }

  function mountRunMode(panel) {
    panel.append(el('h1', '', 'Run Diffmagic'));
    panel.append(el('p', 'muted', `Dispatch uses the repository default branch as workflow ref (not the head commit). A run session is saved before the dispatch POST; refresh/resume correlates or polls that session and never dispatches twice.`));
    const repoSelect = el('select', 'repo-select');
    const baseInput = Object.assign(el('input'), { placeholder: 'Before branch or commit', autocomplete: 'off' });
    const headInput = Object.assign(el('input'), { placeholder: 'After branch or commit', autocomplete: 'off' });
    const runInput = Object.assign(el('input'), { placeholder: 'Workflow run ID (or blank to search by revisions)', inputMode: 'numeric', autocomplete: 'off' });
    let revisionSuggestions = [];
    let suggestionsForRepo = '';
    let revisionRequest = 0;
    const baseAutocomplete = createAutocomplete(baseInput, { getSuggestions: () => revisionSuggestions });
    const headAutocomplete = createAutocomplete(headInput, { getSuggestions: () => revisionSuggestions });
    async function refreshRevisionSuggestions(fullName) {
      if (!fullName) return;
      const request = ++revisionRequest;
      baseAutocomplete.setState('loading'); headAutocomplete.setState('loading');
      try {
        const [branches, commits] = await Promise.all([
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/branches?per_page=100`),
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/commits?per_page=100`)
        ]);
        if (!Array.isArray(branches) || !Array.isArray(commits)) throw new Error('GitHub returned an unexpected branches/commits response.');
        if (request !== revisionRequest || repoSelect.value !== fullName) return;
        revisionSuggestions = [
          ...branches.filter(x => typeof x?.name === 'string').map(x => ({value:x.name,label:`branch · ${x.name}`})),
          ...commits.filter(x => typeof x?.sha === 'string').map(x => ({value:x.sha,label:`commit · ${x.sha.slice(0,12)} · ${(x.commit?.message||'').split(/\r?\n/)[0].slice(0,70)}`}))
        ];
        revisionSuggestions = [...new Map(revisionSuggestions.map(x=>[x.value,x])).values()];
        suggestionsForRepo=fullName;
        const state=revisionSuggestions.length?'ready':'empty';
        baseAutocomplete.setState(state); headAutocomplete.setState(state);
        baseAutocomplete.refresh(); headAutocomplete.refresh();
      } catch(error) {
        if(request===revisionRequest){suggestionsForRepo='';baseAutocomplete.setState('error',error.message);headAutocomplete.setState('error',error.message);}
        throw error;
      }
    }
    refreshRevisionSuggestionsForMode=()=>{if(repoSelect.value)refreshRevisionSuggestions(repoSelect.value).catch(e=>setMessage(`Could not load branch/commit suggestions: ${e.message}`,'error'));};
    repoSelect.addEventListener('change',()=>{suggestionsForRepo='';revisionSuggestions=[];refreshRevisionSuggestions(repoSelect.value).catch(e=>setMessage(`Could not load branch/commit suggestions: ${e.message}`,'error'));});
    const resolvedBox = el('div', 'resolved-box muted');
    const dispatchButton = button('Dispatch workflow', 'button primary', onDispatch);
    const refreshButton = button('Refresh', 'button secondary', onRefresh);
    const cancelSessionButton = button('Cancel', 'button secondary', () => {
      runTrackingController?.abort();
      runTrackingController = null;
      clearRunSession();
      setMessage('Cancelled run tracking and cleared the saved run session. The GitHub workflow itself is not cancelled.', 'info');
    });
    const fields = el('div', 'selector-fields');
    fields.append(
      labeled('Consumer repository', repoSelect),
      labeled('Before revision', baseAutocomplete.element),
      labeled('After revision', headAutocomplete.element),
      labeled('Run ID', runInput)
    );
    const actionRowPrimary = el('div', 'field-actions run-primary-actions');
    const actionRowSecondary = el('div', 'field-actions run-secondary-actions');
    actionRowPrimary.append(dispatchButton);
    actionRowSecondary.append(cancelSessionButton, refreshButton);
    panel.append(fields, resolvedBox, actionRowPrimary, actionRowSecondary);
    populateRepoSelect(repoSelect).then(() => {
      const savedSession = validateRunSession(loadRunSession());
      if (savedSession?.fullName && [...repoSelect.options].some(option => option.value === savedSession.fullName)) {
        repoSelect.value = savedSession.fullName;
      }
      refreshRevisionSuggestions(repoSelect.value);
      refreshRunSuggestionsForRepository?.();
    }).catch(e => setMessage(`Could not load branch/commit suggestions: ${e.message}`,'error'));

    async function resolvePair() {
      const fullName = repoSelect.value;
      if (!fullName) throw new Error('Select a consumer repository.');
      if (suggestionsForRepo !== fullName) await refreshRevisionSuggestions(fullName);
      baseInput.value = completeUniqueSuggestion(baseInput.value, revisionSuggestions);
      headInput.value = completeUniqueSuggestion(headInput.value, revisionSuggestions);
      const base = await resolveRevisionSelector(client, fullName, baseInput.value, 'Before');
      const head = await resolveRevisionSelector(client, fullName, headInput.value, 'After');
      assertDistinctRevisions(base, head);
      resolvedBox.textContent = `Before ${base.sha} · ${base.message} | After ${head.sha} · ${head.message}`;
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
        cancelSessionButton.disabled = true;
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
        if (session.workflowRunId) runInput.value = String(session.workflowRunId);
        saveRunSession(session);
        const idNote = session.workflowRunId ? `workflow run ${session.workflowRunId}` : `request ID ${requestId}`;
        setMessage(`Dispatched ${fullName} on ref ${prepared.ref}; tracking ${idNote}.`, 'success');
        cancelSessionButton.disabled = false;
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
        cancelSessionButton.disabled = false;
      }
    }

    async function onRefresh() {
      const session = validateRunSession(loadRunSession());
      if (!session) {
        setMessage('No in-progress run session. Dispatch or select revisions first.', 'warning');
        return;
      }
      // Update the UI synchronously; do not leave the button disabled while
      // GitHub's run lookup is pending. A later click replaces this refresh.
      setMessage('Refreshing workflow status…', 'info');
      resumePolling(session, { isRefresh: true }).catch(error => {
        setMessage(`Could not refresh workflow status: ${error.message}`, 'error');
      });
    }

    async function handleCompletedRun(session, run) {
      if (run.conclusion !== 'success') {
        setMessage(`Run ${run.id} completed with conclusion: ${run.conclusion || 'unknown'}.`, 'warning');
        return;
      }
      setMessage(`Run ${run.id} succeeded. Loading artifacts…`, 'success');
      try {
        if (!loadArtifactsForRunFromUnifiedView) throw new Error('Report loading is not initialized.');
        await loadArtifactsForRunFromUnifiedView(session.fullName, run, session.requestId);
        clearRunSession();
      } catch (error) {
        runInput.value = String(run.id);
        setMessage(`Run ${run.id} succeeded, but automatic report loading failed: ${error.message} Use Load Report to retry artifact lookup.`, 'warning');
      }
    }

    async function resumePolling(session, { isRefresh = false } = {}) {
      runTrackingController?.abort();
      const controller = new AbortController();
      runTrackingController = controller;
      let statusTrackingStarted = false;
      try {
        if (session.workflowRunId) {
          runInput.value = String(session.workflowRunId);
          const savedUrl = session.workflowRunUrl || `https://github.com/${encodeURIComponent(session.fullName.split('/')[0])}/${encodeURIComponent(session.fullName.split('/')[1])}/actions/runs/${session.workflowRunId}`;
          saveRunSession({ ...session, workflowRunUrl: savedUrl });
          if (!isRefresh) setMessage(`GitHub accepted workflow run ${session.workflowRunId}; waiting for run details to become available…`, 'info');
        }
        const { run, method } = await waitForTrackedRun(client, session, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const runUrl = run.html_url || session.workflowRunUrl || `https://github.com/${encodeURIComponent(session.fullName.split('/')[0])}/${encodeURIComponent(session.fullName.split('/')[1])}/actions/runs/${run.id}`;
        const nextSession = {
          ...session,
          workflowRunId: session.workflowRunId || run.id,
          workflowRunUrl: runUrl,
          workflowRunIdSource: session.workflowRunId ? session.workflowRunIdSource : 'run-list',
          correlationMethod: method
        };
        saveRunSession(nextSession);
        runInput.value = String(run.id);

        if (run.status === 'completed') {
          await handleCompletedRun(nextSession, run);
          return;
        }
        setMessage(`Run ${run.id} is ${run.status || 'in progress'}. Its ID and URL are saved; tracking completion automatically…`, 'info');
        statusTrackingStarted = true;
        waitForRunCompletion(client, nextSession, run, {
          signal: controller.signal,
          onUpdate: latest => {
            runInput.value = String(latest.id);
            setMessage(`Run ${latest.id} is ${latest.status || 'in progress'}; tracking completion…`, 'info');
          }
        }).then(finalRun => handleCompletedRun(nextSession, finalRun)).catch(error => {
          if (!controller.signal.aborted) setMessage(error.message, 'warning');
        }).finally(() => {
          if (runTrackingController === controller) runTrackingController = null;
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error.code === 'RUN_DISCOVERY_TIMEOUT') {
            saveRunSession({ ...session, correlationStartedAt: new Date().toISOString() });
            setMessage(`${error.message} The saved request is retained; refresh or reopen to retry discovery.`, 'warning');
          } else {
            setMessage(error.message, 'error');
          }
        }
      } finally {
        if (!statusTrackingStarted && runTrackingController === controller) runTrackingController = null;
      }
    }

    runResumePolling = resumePolling;


    return { repoSelect, runInput, actionRowPrimary, beforeInput: baseInput, afterInput: headInput };
  }

  function mountInstallMode(panel) {
    panel.append(el('h1', '', 'Setup'));
    panel.append(el('p', 'muted', 'Install the Diffmagic GitHub App, install the comparison workflow in a repository, and prepare its runtime image. Select the repository once; all checks and actions below use it.'));
    const repoSelect = el('select', 'repo-select');
    const analyzeButton = button('Check workflow', 'button secondary', analyze);
    const installButton = button('Install workflow', 'button primary', install);
    const cacheButton = button('Prepare Image', 'button primary', buildCache);
    const refreshCacheButton = button('Refresh', 'button secondary', refreshCacheStatus);
    const appInstallLink = el('a', 'button primary', 'Install app');
    appInstallLink.href = INSTALL_NEW_URL;
    appInstallLink.target = '_blank';
    appInstallLink.rel = 'noopener noreferrer';
    const appCheckButton = button('Check installation', 'button secondary', runAppCheck);
    const appResults = el('div', 'setup-results');
    installButton.disabled = false;

    const results = el('div', 'install-results');
    const cacheResults = el('div', 'install-results');
    async function runAppCheck() {
      const fullName = repoSelect.value;
      if (!fullName) {
        setMessage('Select a repository before checking app installation and permissions.', 'warning');
        return;
      }
      try {
        appCheckButton.disabled = true;
        appResults.replaceChildren(el('p', 'muted', 'Checking GitHub App installation and permissions…'));
        const result = await checkSetup(client, fullName || null);
        appResults.replaceChildren();
        if (result.ok) {
          appResults.append(el('p', 'setup-success', `GitHub App is installed with the required permissions and access to ${fullName}.`));
        } else {
          for (const problem of result.problems) {
            const card = el('div', 'panel setup-problem');
            card.append(el('p', '', problem.message));
            if (problem.code === 'permissions' && problem.missing?.length) {
              card.append(el('p', 'muted', `Missing: ${problem.missing.map(item => `${item.name} (${item.required})`).join(', ')}`));
            }
            for (const item of problem.links || [{ url: problem.url, text: problem.linkText }]) {
              if (isGithubHttpsUrl(item.url)) {
                const link = el('a', 'button secondary', item.text || 'Open GitHub settings');
                link.href = item.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
                card.append(link);
              }
            }
            appResults.append(card);
          }
        }
        appResults.append(el('p', 'muted', result.tokenHint));
        setMessage(result.ok ? `GitHub App setup is ready for ${fullName}.` : 'GitHub App setup needs attention.', result.ok ? 'success' : 'warning');
      } catch (error) {
        appResults.replaceChildren(el('p', 'warning', error.message));
        setMessage(error.message, 'error');
      } finally {
        appCheckButton.disabled = false;
      }
    }

    panel.append(
      labeled('Repository', repoSelect),
      el('section', 'panel setup-action', el('h2', '', 'GitHub App'), el('p', 'muted', 'Install the app on your GitHub account and grant access to the selected repository.'), el('div', 'field-actions', appInstallLink, appCheckButton), appResults),
      el('section', 'panel setup-action', el('h2', '', 'Workflow'), el('p', 'muted', 'Check the selected repository, then install or update the workflow through a reviewable pull request.'), el('div', 'field-actions', installButton, analyzeButton), results),
      el('section', 'panel setup-action', el('h2', '', 'Prepare Image'), el('p', 'muted', 'Build or refresh the runtime image and caches required by the comparison pipeline.'), el('div', 'field-actions', cacheButton, refreshCacheButton), cacheResults)
    );
    populateRepoSelect(repoSelect, true).then(() => {
      installButton.disabled = false;
      if (repoSelect.value) runAppCheck();
    }).catch(error => setMessage(`Could not load repositories: ${error.message}`, 'error'));
    let lastAssessment = null;
    let analysisSequence = 0;
    let cacheDispatchInFlight = false;

    function setupBlockMessage(setup) {
      return `${setup.problems.map(problem => problem.message).join(' ')} Resolve the GitHub App setup in the section above, then re-check.`;
    }

    repoSelect.addEventListener('change', () => {
      analysisSequence += 1;
      lastAssessment = null;
      installButton.disabled = false;

      results.replaceChildren();
      cacheResults.replaceChildren();
      appResults.replaceChildren();
      setMessage('Repository changed. Re-check the app, workflow, and image preparation for the selected repository.', 'info');
    });

    async function install() {
      const refreshed = await analyze();
      if (!refreshed) return;
      const assessment = refreshed;
      const installRepo = repoSelect.value;
      const plan = assessment.plan;
      if (!plan.allowed) {
        setMessage(plan.message || 'Installation is blocked by the current repository state.', 'error');
        return;
      }
      if (plan.action === 'reinstall') {
        const alreadyInstalled = [
          ...formatPreflightSummary(assessment),
          '',
          `The Diffmagic consumer workflow is already installed on the default branch and exactly matches the recommended template.`,
          `No file needs to be replaced. Continue to verify the installation state?`
        ];
        if (!globalThis.confirm(alreadyInstalled.join('\n'))) return;
        setMessage(`The Diffmagic workflow is already installed and current in ${installRepo}; no repository changes are necessary.`, 'success');
        return;
      }
      try {
        const setup = await checkSetup(client, installRepo);
        if (!setup.ok) {
          setMessage(setupBlockMessage(setup), 'error');
          return;
        }
      } catch (error) {
        setMessage(error.message, 'error');
        return;
      }
      const confirmLines = [
        ...formatPreflightSummary(lastAssessment),
        '',
        INSTALL_PERMISSIONS_NOTE,
        INSTALL_POLICY_NOTE,
        '',
        assessment.initialized
          ? (plan.action === 'replace'
            ? `The workflow already exists but differs from the recommended template. Replace it on a dedicated branch for ${repoSelect.value} and open a pull request for review?`
            : `Proceed to install ${plan.files.length} missing file(s) on a dedicated branch for ${repoSelect.value}?`)
          : `Proceed to bootstrap ${plan.files.length} missing file(s) directly on the empty repository default branch (${repoSelect.value})? No pull request will be created.`
      ];
      if (!globalThis.confirm(confirmLines.join('\n'))) return;
      try {
        installButton.disabled = true;
        analyzeButton.disabled = true;
        repoSelect.disabled = true;
        const result = await executeRepositoryInstall(client, installRepo, assessment);
        const detail = result.pullUrl ? ` Pull request: ${result.pullUrl}` : (result.message ? ` ${result.message}` : '');
        const outcomeType = ['partial', 'branch-only'].includes(result.status) ? 'warning' : 'success';
        setMessage(`Install ${result.status}.${detail}`, outcomeType);
      } catch (error) {
        if (String(error.message).includes('denied') || error.httpStatus === 403) {
          setMessage(`${explainInstallError(error)} The installer cannot bypass repository rules; confirm your token can create branches, commits, and PRs.`, 'error');
        } else if (error.httpStatus === 422) {
          setMessage(`${explainInstallError(error)} Repository policy or branch protection may require review before merge; the installer only opens a PR.`, 'error');
        } else {
          setMessage(explainInstallError(error), 'error');
        }
      } finally {
        repoSelect.disabled = false;
        analyzeButton.disabled = false;
        installButton.disabled = !canOfferInstall(lastAssessment?.plan);
      }
    }

    async function buildCache() {
      const fullName = repoSelect.value;
      if (!fullName) {
        setMessage('Select a repository before preparing its image.', 'warning');
        return;
      }
      const assessment = await analyze();
      if (!assessment) return;
      const workflowStatus = assessment.rows?.[0]?.file?.status || 'unknown';
      if (workflowStatus !== 'current') {
        setMessage(`The comparison workflow is not current in ${fullName} (status: ${workflowStatus}). Install or update the workflow before preparing the image.`, 'warning');
        return;
      }

      const previous = validateCacheSession(loadCacheSession());
      let alreadyPrepared = previous?.fullName === fullName && previous.status === 'completed' && previous.conclusion === 'success';
      if (!alreadyPrepared) alreadyPrepared = await refreshLatestCacheStatus(fullName);
      const confirmationLines = [
        alreadyPrepared
          ? `The runtime image/cache preparation previously succeeded for ${fullName}. Build it again to refresh the prepared image and caches?`
          : `Prepare the Diffmagic runtime image and caches for ${fullName}?`,
        '',
        'This will dispatch the repository\'s Diffmagic cache-preparation workflow. It builds or refreshes the runtime cache; it does not run a comparison.',
        `Consumer workflow status: ${workflowStatus}.`,
        previous?.fullName === fullName && previous.status !== 'completed'
          ? 'A previous cache build is still pending or running. Confirming will dispatch another refresh.'
          : ''
      ].filter(Boolean);
      if (!globalThis.confirm(confirmationLines.join('\n'))) {
        setMessage(`Cache refresh cancelled for ${fullName}; no workflow was dispatched.`, 'info');
        return;
      }
      if (cacheDispatchInFlight) {
        setMessage(`A cache refresh dispatch is already being submitted for ${fullName}. No second dispatch was sent.`, 'warning');
        return;
      }

      cacheDispatchInFlight = true;
      try {
        refreshCacheButton.disabled = true;
        const requestId = createRequestId();
        setMessage(`Preparing cache-only workflow dispatch for ${fullName}…`);
        const prepared = await prepareConsumerCacheDispatch(client, fullName, { requestId });
        const pending = buildPendingCacheSession({
          fullName,
          requestId,
          workflowId: prepared.workflow.id,
          dispatchRef: prepared.ref,
          dispatchRefSha: prepared.dispatchRefSha
        });
        saveCacheSession(pending);
        setMessage(`Dispatching cache-only build for ${fullName}…`);
        const posted = await postConsumerDispatch(client, fullName, prepared);
        const session = finalizeDispatchSession(pending, posted);
        saveCacheSession(session);
        cacheDispatchInFlight = false;
        refreshCacheButton.disabled = false;
        setMessage(`Cache-preparation workflow dispatched for ${fullName}; tracking request ${requestId}.`, 'success');
        await refreshCacheStatus();
      } catch (error) {
        const pending = validateCacheSession(loadCacheSession());
        if (pending?.dispatchPending && !isExplicitDispatchFailure(error)) {
          setMessage(`Cache dispatch outcome uncertain (${error.message}). Use Refresh cache status before retrying.`, 'warning');
          refreshCacheButton.disabled = false;
        } else if (pending?.dispatchPending && isExplicitDispatchFailure(error)) {
          clearCacheSession();
          setMessage(error.message || 'Cache build dispatch failed.', 'error');
        } else {
          setMessage(error.message || 'Cache build dispatch failed.', 'error');
        }
      } finally {
        cacheDispatchInFlight = false;
        const trackedCacheSession = validateCacheSession(loadCacheSession());
        void trackedCacheSession;
      }
    }

    async function refreshLatestCacheStatus(fullName) {
      try {
        setMessage('Checking the latest cache-preparation run…', 'info');
        refreshCacheButton.disabled = true;
        const slug = encodeRepoPath(fullName);
        const workflowList = await client.apiJson(`/repos/${slug}/actions/workflows?per_page=100`);
        const workflow = (workflowList.workflows || []).find(item => item.path === TARGET_WORKFLOW_PATH);
        if (!workflow) {
          cacheResults.replaceChildren(el('p', 'warning', 'The Diffmagic consumer workflow is not installed in this repository.'));
          setMessage('Install the workflow before checking image preparation.', 'warning');
          return;
        }
        const runList = await client.apiJson(`/repos/${slug}/actions/workflows/${workflow.id}/runs?event=workflow_dispatch&per_page=100`);
        const runs = (runList.workflow_runs || []).filter(run =>
          String(run.display_title || run.name || '').includes('diffmagic-req-')
        );
        for (const run of runs.slice(0, 20)) {
          const jobsPayload = await client.apiJson(`/repos/${slug}/actions/runs/${run.id}/jobs?per_page=100`);
          const cacheJob = (jobsPayload.jobs || []).find(job =>
            /build-consumer-cache/i.test(String(job.name || ''))
          );
          if (!cacheJob) continue;
          cacheResults.replaceChildren();
          const completed = run.status === 'completed';
          const succeeded = completed && run.conclusion === 'success' && cacheJob.conclusion === 'success';
          const detail = `Latest image preparation: run ${run.id} · ${run.status || 'unknown'} · ${run.conclusion || 'pending'}; cache job ${cacheJob.status || 'unknown'} · ${cacheJob.conclusion || 'pending'}.`;
          cacheResults.append(el('p', succeeded ? 'setup-success' : (completed ? 'warning' : 'muted'), detail));
          if (run.html_url && isGithubHttpsUrl(run.html_url)) {
            const link = el('a', 'button secondary', 'Open Actions run');
            link.href = run.html_url; link.target = '_blank'; link.rel = 'noopener noreferrer';
            cacheResults.append(link);
          }
          setMessage(
            succeeded ? `Image preparation succeeded for ${fullName}.` :
              (completed ? `Latest image preparation did not succeed for ${fullName}.` : `Image preparation is ${run.status || 'in progress'} for ${fullName}.`),
            succeeded ? 'success' : (completed ? 'warning' : 'info')
          );
          return succeeded;
        }
        cacheResults.replaceChildren(el('p', 'muted', 'No cache-preparation run was found in the latest 100 workflow-dispatch runs.'));
        setMessage('No previous image-preparation run was found. Use Prepare Image to start one.', 'warning');
        return false;
      } catch (error) {
        cacheResults.replaceChildren(el('p', 'warning', error.message));
        setMessage(`Could not check image preparation status: ${error.message}`, 'error');
        return false;
      } finally {
        refreshCacheButton.disabled = false;
      }
    }

    async function refreshCacheStatus() {
      const session = validateCacheSession(loadCacheSession());
      if (!repoSelect.value) {
        setMessage('Select a repository before refreshing image preparation status.', 'warning');
        return;
      }
      if (!session) {
        await refreshLatestCacheStatus(repoSelect.value);
        return;
      }
      if (session.fullName !== repoSelect.value) {
        setMessage(`The tracked cache build belongs to ${session.fullName}. Select that repository to refresh its status.`, 'warning');
        return;
      }
      try {
        setMessage('Refreshing image preparation status…', 'info');
        refreshCacheButton.disabled = true;
        const { run, method } = await resolveTrackedRun(client, session);
        cacheResults.replaceChildren();
        if (!run) {
          cacheResults.append(el('p', 'muted', `Waiting for cache build diffmagic-req-${session.requestId} to appear in GitHub Actions…`));
          setMessage('Cache build dispatch accepted; waiting for GitHub Actions run details.', 'info');
          return;
        }
        const updated = {
          ...session,
          workflowRunId: session.workflowRunId || run.id,
          correlationMethod: method,
          status: run.status || 'unknown',
          conclusion: run.conclusion || null
        };
        saveCacheSession(updated);
        const detail = run.status === 'completed'
          ? `Cache build run ${run.id} completed: ${run.conclusion || 'unknown'}.`
          : `Cache build run ${run.id} is ${run.status || 'in progress'}.`;
        cacheResults.append(el('p', run.status === 'completed' && run.conclusion !== 'success' ? 'warning' : 'muted', detail));
        const runUrl = run.html_url || `https://github.com/${encodeURIComponent(session.fullName.split('/')[0])}/${encodeURIComponent(session.fullName.split('/')[1])}/actions/runs/${run.id}`;
        if (/^https:\/\/github\.com\//.test(runUrl)) {
          const link = el('a', 'button secondary', 'Open Actions run');
          link.href = runUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          cacheResults.append(link);
        }
        if (run.status === 'completed' && run.conclusion === 'success') {
          setMessage(`Diffmagic cache build succeeded in ${session.fullName}. The comparison workflow can now restore these cache entries.`, 'success');

        } else if (run.status === 'completed') {
          setMessage(`Diffmagic cache build finished with conclusion: ${run.conclusion || 'unknown'}.`, 'warning');

        } else {
          setMessage(detail, 'info');
        }
      } catch (error) {
        setMessage(error.message || 'Could not refresh cache build status.', 'error');
      } finally {
        refreshCacheButton.disabled = false;
      }
    }

    async function analyze() {
      const sequence = ++analysisSequence;
      const fullName = repoSelect.value;
      try {
        analyzeButton.disabled = true;
        lastAssessment = null;
        installButton.disabled = true;
        results.replaceChildren();
        if (!fullName) throw new Error('Select a repository.');
        const setup = await checkSetup(client, fullName);
        if (sequence !== analysisSequence || repoSelect.value !== fullName) return;
        if (!setup.ok) {
          setMessage(setupBlockMessage(setup), 'error');
          return;
        }
        const assessment = await analyzeRepositoryInstall(client, fullName);
        if (sequence !== analysisSequence || repoSelect.value !== fullName) return;
        lastAssessment = assessment;
        installButton.disabled = !canOfferInstall(assessment.plan);
        const target = assessment.rows[0];
        setMessage(
          `Install analysis for ${fullName}: target ${target.file.status}; ${assessment.inventory.length} workflow file(s) inventoried.`,
          'info'
        );

        const preflight = el('section', 'panel install-card');
        preflight.append(el('h2', '', 'Preflight'));
        for (const line of formatPreflightSummary(assessment)) {
          preflight.append(el('p', '', line));
        }
        preflight.append(el('p', 'muted', INSTALL_PERMISSIONS_NOTE));
        preflight.append(el('p', 'muted', INSTALL_POLICY_NOTE));
        results.append(preflight);

        const inventoryCard = el('section', 'panel install-card');
        inventoryCard.append(el('h2', '', 'Workflow inventory'));
        if (!assessment.inventory.length) {
          inventoryCard.append(el('p', 'muted', 'No workflow files were listed under .github/workflows/.'));
        } else {
          const list = el('ul', 'inventory-list');
          for (const item of assessment.inventory) {
            list.append(el('li', '', item.path));
          }
          inventoryCard.append(list);
        }
        results.append(inventoryCard);

        const targetCard = el('section', 'panel install-card');
        targetCard.append(el('h2', '', target.label));
        targetCard.append(el('p', '', `Target path: ${TARGET_WORKFLOW_PATH}`));
        targetCard.append(el('p', '', `Status: ${target.file.status}`));
        if (target.file.detail) targetCard.append(el('p', 'muted', target.file.detail));
        targetCard.append(el('h3', '', 'Recommended file'), el('pre', 'raw-text', target.content));
        results.append(targetCard);

        const actions = el('div', 'field-actions');
        const plan = assessment.plan;
        if (!plan.allowed) {
          actions.append(el('p', 'warning', plan.message || 'Install is blocked until the repository state is resolved manually.'));
        } else if (plan.action === 'reinstall') {
          actions.append(el('p', 'muted', 'The workflow is already installed and matches the recommended template. Select Install workflow to confirm the current installation; no repository change will be made.'));
        } else if (plan.action === 'replace') {
          actions.append(el('p', 'warning', 'A workflow already exists at the installation path but differs from the template. Install workflow will ask before replacing it on a dedicated branch and opening a pull request.'));
        } else if (assessment.initialized) {
          actions.append(el('p', 'muted', `Install will add ${plan.files.length} missing file(s) on a dedicated branch from ${assessment.defaultBranch} HEAD and open or reuse a pull request. The default branch is not written directly.`));
        } else {
          actions.append(el('p', 'muted', 'Install will bootstrap the empty repository default branch after confirmation.'));
        }
        if (assessment.reusablePull?.html_url) {
          actions.append(el('p', 'muted', `Reusable install PR on this repository: ${assessment.reusablePull.html_url}`));
        } else if (assessment.existingPull?.ambiguous) {
          actions.append(el('p', 'warning', 'Multiple or incomplete open install PR matches were detected; a new install branch may be created.'));
        }
        if (assessment.pullListingNote) {
          actions.append(el('p', 'warning', assessment.pullListingNote));
        }
        results.append(actions);
        return assessment;
      } catch (error) {
        if (sequence === analysisSequence) setMessage(error.message, 'error');
        return null;
      } finally {
        if (sequence === analysisSequence) {
          analyzeButton.disabled = false;
          installButton.disabled = !canOfferInstall(lastAssessment?.plan);
        }
      }
    }
  }

  function mountLoadMode(panel, shared) {
    const { repoSelect: repoInput, runInput, actionRowPrimary, beforeInput, afterInput } = shared;
    refreshRunSuggestionsForRepository = () => {
      if (repoInput.value) refreshRunSuggestions(repoInput.value).catch(error => setMessage(`Could not load workflow run suggestions: ${error.message}`, 'error'));
    };
    panel.append(el('p', 'muted', 'Load a report from the selected repository using its Run ID, or leave Run ID blank to search recent runs by the Before and After revisions. Local ZIP loading is available below.'));
    let knownRuns = [];
    let runsForRepo = '';
    let runRequest = 0;
    const runField = runInput.parentElement;
    const runFieldNextSibling = runInput.nextSibling;
    const runAutocomplete = createAutocomplete(runInput, { getSuggestions: () => knownRuns });
    // createAutocomplete moves the input into its wrapper; keep the Open
    // action beside that wrapper inside the original label.
    runField.insertBefore(runAutocomplete.element, runFieldNextSibling);
    const openRunButton = button('Open', 'button secondary run-open-button', openSelectedRun);
    const runControl = el('div', 'run-id-control');
    runField.insertBefore(runControl, runAutocomplete.element);
    runControl.append(runAutocomplete.element, openRunButton);

    function openSelectedRun() {
      const fullName = repoInput.value.trim();
      const runId = runInput.value.trim();
      if (!fullName || !/^\d{1,20}$/.test(runId)) {
        setMessage('Select a repository and enter a numeric workflow run ID.', 'warning');
        return;
      }
      const [owner, name] = fullName.split('/');
      window.open(`https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions/runs/${encodeURIComponent(runId)}`, '_blank', 'noopener,noreferrer');
    }
    async function refreshRunSuggestions(fullName) {
      if (!fullName) return;
      const request=++runRequest;
      runAutocomplete.setState('loading');
      try {
        const result=await client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs?per_page=100`);
        if(!Array.isArray(result.workflow_runs))throw new Error('GitHub returned an unexpected workflow-runs response.');
        if(request!==runRequest||repoInput.value!==fullName)return;
        knownRuns=result.workflow_runs.filter(x=>x&&x.id!==undefined).map(x=>({value:String(x.id),label:`#${x.id} · ${x.name||x.display_title||'Workflow'} · ${x.status||''} · ${x.created_at||''}`}));
        runsForRepo=fullName;
        runAutocomplete.setState(knownRuns.length?'ready':'empty');runAutocomplete.refresh();
      } catch(error) {
        if(request===runRequest){runsForRepo='';runAutocomplete.setState('error',error.message);}
        throw error;
      }
    }
    const findButton = button('Load Report', 'button primary', findArtifacts);
    actionRowPrimary.append(findButton);
    const artifactPanel = el('section', 'panel hidden');
    const artifactSelect = el('select', 'artifact-select');
    const loadArtifactButton = button('Load selected artifact', 'button primary', loadArtifact);
    artifactPanel.append(el('h2', '', 'Artifacts'), el('div', 'artifact-actions', artifactSelect, loadArtifactButton));
    const zipInput = Object.assign(el('input'), { type: 'file', accept: '.zip,application/zip' });
    zipInput.className = 'hidden';
    zipInput.setAttribute('aria-label', 'Artifact ZIP file');
    const loadZipButton = button('Load from ZIP', 'button secondary', () => { zipInput.value = ''; zipInput.click(); });
    zipInput.addEventListener('change', () => {
      if (zipInput.files?.[0]) loadZip();
    });
    const matchingRunsPanel = el('section', 'panel hidden');
    const matchingRunsSelect = el('select', 'artifact-select');
    const useMatchingRunButton = button('Use selected run', 'button secondary', useMatchingRun);
    matchingRunsPanel.append(el('h2', '', 'Matching recent runs'), el('p', 'muted', 'Select the run whose metadata contains both commit hashes.'), el('div', 'artifact-actions', matchingRunsSelect, useMatchingRunButton));
    panel.append(
      artifactPanel,
      matchingRunsPanel,
      el('h2', '', 'From local ZIP'),
      zipInput,
      el('div', 'field-actions zip-load-actions', loadZipButton)
    );

    let loadContext = null;
    let artifactSearchSequence = 0;
    loadArtifactsForRunFromUnifiedView = async (fullName, run, requestId) => {
      repoInput.value = fullName;
      runInput.value = String(run.id);
      invalidateArtifactSearch();
      const sequence = ++artifactSearchSequence;
      const [repository, artifactList] = await Promise.all([
        client.apiJson(`/repos/${encodeRepoPath(fullName)}`),
        client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${run.id}/artifacts?per_page=100`)
      ]);
      if (sequence !== artifactSearchSequence) return;
      const artifacts = (artifactList.artifacts || []).filter(item => item.expired !== true);
      const prefix = `req-${requestId}`.toLowerCase();
      const preferred = artifacts.filter(item => String(item.name || '').toLowerCase().startsWith(prefix));
      if (preferred.length !== 1) {
        throw new Error(preferred.length > 1
          ? 'Multiple artifacts matched the request ID prefix.'
          : `No artifact name starts with ${prefix}. Expected artifact_prefix req-<request_id> in the consumer workflow.`);
      }
      const ctx = { repository, run, artifacts, sequence };
      loadContext = ctx;
      artifactSelect.replaceChildren();
      for (const artifact of artifacts) {
        const option = el('option');
        option.value = String(artifact.id);
        option.textContent = `${artifact.name} · ${artifact.size_in_bytes} bytes`;
        artifactSelect.append(option);
      }
      artifactSelect.value = String(preferred[0].id);
      matchingRunsPanel.classList.add('hidden');
      artifactPanel.classList.remove('hidden');
      await loadArtifact({ throwOnError: true });
    };
    repoInput.addEventListener('change', () => {
      invalidateArtifactSearch();
      runsForRepo = '';
      knownRuns = [];
      refreshRunSuggestions(repoInput.value).catch(e => setMessage(`Could not load workflow run suggestions: ${e.message}`,'error'));
    });

    function invalidateArtifactSearch() {
      artifactSearchSequence += 1;
      loadContext = null;
      artifactSelect.replaceChildren();
      artifactPanel.classList.add('hidden');
      matchingRunsPanel.classList.add('hidden');
      loadArtifactButton.disabled = true;
    }

    runInput.addEventListener('input', invalidateArtifactSearch);

    async function findArtifacts() {
      const sequence = ++artifactSearchSequence;
      const requestedRepo = repoInput.value.trim();
      let requestedRunId = runInput.value.trim();
      try {
        findButton.disabled = true;
        report.classList.add('hidden');
        loadContext = null;
        artifactSelect.replaceChildren();
        artifactPanel.classList.add('hidden');
        matchingRunsPanel.classList.add('hidden');
        loadArtifactButton.disabled = true;
        const fullName = parseRepo(requestedRepo);
        let runId = requestedRunId;
        if (!runId) {
          const [beforeRevision, afterRevision] = await Promise.all([
            resolveRevisionSelector(client, fullName, beforeInput.value, 'Before'),
            resolveRevisionSelector(client, fullName, afterInput.value, 'After')
          ]);
          assertDistinctRevisions(beforeRevision, afterRevision);
          const beforeSha = beforeRevision.sha.toLowerCase();
          const afterSha = afterRevision.sha.toLowerCase();
          if (sequence !== artifactSearchSequence || repoInput.value.trim() !== requestedRepo) return;
          const recent = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs?event=workflow_dispatch&per_page=100`);
          if (sequence !== artifactSearchSequence || repoInput.value.trim() !== requestedRepo) return;
          const matches = (recent.workflow_runs || []).filter(item => {
            const title = `${item.display_title || ''} ${item.name || ''}`.toLowerCase();
            return title.includes(beforeSha) && title.includes(afterSha);
          });
          if (!matches.length) {
            setMessage('No matching recent workflow run was found. Hash search checks the latest 100 workflow-dispatch runs and requires both hashes in run metadata; older runs without hashes are not searchable.', 'warning');
            return;
          }
          if (matches.length > 1) {
            matchingRunsSelect.replaceChildren();
            for (const match of matches) {
              const option = el('option');
              option.value = String(match.id);
              option.textContent = `#${match.id} · ${match.display_title || match.name || 'Workflow'} · ${match.status || ''} · ${match.created_at || ''}`;
              matchingRunsSelect.append(option);
            }
            matchingRunsPanel.classList.remove('hidden');
            setMessage(`Found ${matches.length} recent runs matching both commit hashes. Select the intended run.`, 'info');
            return;
          }
          runId = String(matches[0].id);
          runInput.value = runId;
        } else {
          runInput.value = completeUniqueSuggestion(runId, knownRuns);
          runId = runInput.value.trim();
        }
        requestedRunId = runId;
        if (!/^\d{1,20}$/.test(runId)) throw new Error('Enter a numeric workflow run ID.');
        const [repository, run, artifactList] = await Promise.all([
          client.apiJson(`/repos/${encodeRepoPath(fullName)}`),
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${encodeURIComponent(runId)}`),
          client.apiJson(`/repos/${encodeRepoPath(fullName)}/actions/runs/${encodeURIComponent(runId)}/artifacts?per_page=100`)
        ]);
        if (sequence !== artifactSearchSequence) return;
        if (repoInput.value.trim() !== requestedRepo || runInput.value.trim() !== requestedRunId) return;
        const artifacts = (artifactList.artifacts || []).filter(item => item.expired !== true);
        loadContext = { repository, run, artifacts, sequence };
        artifactSelect.replaceChildren();
        for (const artifact of artifacts) {
          const option = el('option');
          option.value = String(artifact.id);
          option.textContent = `${artifact.name} · ${artifact.size_in_bytes} bytes`;
          artifactSelect.append(option);
        }
        matchingRunsPanel.classList.add('hidden');
        artifactPanel.classList.toggle('hidden', !artifacts.length);
        loadArtifactButton.disabled = !artifacts.length;
        setMessage(artifacts.length ? `Found ${artifacts.length} artifact(s).` : 'No unexpired artifacts.', artifacts.length ? 'success' : 'warning');
      } catch (error) {
        if (sequence !== artifactSearchSequence) return;
        if (repoInput.value.trim() !== requestedRepo || runInput.value.trim() !== requestedRunId) return;
        setMessage(error.message, 'error');
      } finally {
        if (sequence === artifactSearchSequence) findButton.disabled = false;
      }
    }

    async function useMatchingRun() {
      const selected = matchingRunsSelect.value;
      if (!/^\d{1,20}$/.test(selected)) return;
      runInput.value = selected;
      invalidateArtifactSearch();
      await findArtifacts();
    }

    async function loadArtifact({ throwOnError = false } = {}) {
      if (!loadContext) {
        const error = new Error('Find artifacts for a workflow run before loading one.');
        setMessage(error.message, 'warning');
        if (throwOnError) throw error;
        return;
      }
      const ctx = loadContext;
      try {
        loadArtifactButton.disabled = true;
        const fullName = parseRepo(repoInput.value);
        const runId = runInput.value.trim();
        if (!/^\d{1,20}$/.test(runId)) throw new Error('Enter a numeric workflow run ID.');
        if (loadContext !== ctx || ctx.sequence !== artifactSearchSequence) {
          throw new Error('Repository or run changed. Find artifacts again before loading.');
        }
        if (ctx.repository.full_name !== fullName || String(ctx.run.id) !== runId) {
          throw new Error('Repository or run changed. Find artifacts again before loading.');
        }
        const artifactId = Number(artifactSelect.value);
        const loaded = await loadGithubArtifactFromContext({
          client,
          ctx,
          artifactId,
          getLoadContext: () => loadContext,
          getArtifactSearchSequence: () => artifactSearchSequence,
          buildReportFromGithubArtifact,
          downloadArtifactZip,
          parseZipBytes
        });
        if (loaded.outcome === 'stale') {
          if (throwOnError) throw new Error('Automatic report loading was superseded by a repository or Run ID change.');
          return;
        }
        showReport(loaded.reportData, ctx.repository, ctx.run);
        setMessage(`Verified artifact ${loaded.listed.name}.`, 'success');
      } catch (error) {
        if (!isArtifactSearchCurrent({ loadContext, ctx, artifactSearchSequence })) {
          if (throwOnError) throw error;
          return;
        }
        setMessage(error.message, 'error');
        if (throwOnError) throw error;
      } finally {
        if (isArtifactSearchCurrent({ loadContext, ctx, artifactSearchSequence })) {
          loadArtifactButton.disabled = false;
        }
      }
    }

    async function loadZip() {
      try {
        loadZipButton.disabled = true;
        report.classList.add('hidden');
        const file = zipInput.files?.[0];
        if (!file) throw new Error('Choose an artifact ZIP file.');
        if (file.size > 50 * 1024 * 1024) throw new Error('Artifact ZIP exceeds the 50 MiB download limit.');
        const zipBytes = new Uint8Array(await file.arrayBuffer());
        const { entries } = await parseZipBytes(zipBytes);
        const fullName = parseRepo(repoInput.value);
        const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
        const reportData = await buildReportFromLocalZip({ zipBytes, entries, repositoryFullName: fullName });
        showReport(reportData, repository, null);
        setMessage('Local artifact ZIP validated (manifest checksums).', 'success');
      } catch (error) {
        setMessage(error.message, 'error');
      } finally {
        loadZipButton.disabled = false;
      }
    }
  }


  async function populateRepoSelect(select, includeAllConfigured = false, includeEmpty = false) {
    select.replaceChildren();
    if (includeEmpty) select.append(Object.assign(el('option'), { value: '', textContent: 'No repository check' }));
    const loading = Object.assign(el('option'), { value: '', textContent: 'Loading repositories…' });
    loading.disabled = true;
    select.append(loading);
    try {
      const repositories = [];
      for (let page = 1; page <= 5; page += 1) {
        const batch = await client.apiJson(`/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member&page=${page}`);
        if (!Array.isArray(batch)) throw new Error('GitHub returned an unexpected repository list.');
        repositories.push(...batch);
        if (batch.length < 100) break;
      }
      select.replaceChildren();
      if (includeEmpty) select.append(Object.assign(el('option'), { value: '', textContent: 'No repository check' }));
      const unique = [...new Map(repositories
        .filter(repo => typeof repo?.full_name === 'string' && repo.permissions?.pull !== false)
        .map(repo => [repo.full_name.toLowerCase(), repo])).values()];
      unique.sort((a, b) => a.full_name.localeCompare(b.full_name));
      for (const repository of unique) {
        const option = el('option');
        option.value = repository.full_name;
        option.textContent = repository.full_name;
        select.append(option);
      }
      if (!select.children.length || (includeEmpty && select.children.length === 1)) {
        select.append(Object.assign(el('option'), { value: '', textContent: 'No accessible repositories found' }));
      }
    } catch (error) {
      select.replaceChildren(Object.assign(el('option'), { value: '', textContent: 'Could not load repositories' }));
      select.title = error.message;
      throw error;
    }
  }

  function completeUniqueSuggestion(value, suggestions) {
    const raw = String(value || '').trim();
    if (!raw) return raw;
    const exact = suggestions.find(item => item.value.toLowerCase() === raw.toLowerCase());
    if (exact) return exact.value;
    const matches = suggestions.filter(item => item.value.toLowerCase().startsWith(raw.toLowerCase()));
    return matches.length === 1 ? matches[0].value : raw;
  }

  function labeled(text, control) {
    const label = el('label', 'field');
    label.append(el('span', '', text), control);
    return label;
  }
}