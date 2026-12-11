import { el, button } from './viewer-dom.mjs';
import { iconButton, shortSha } from './viewer-ui.mjs';

/** Human labels for the Docker run pipeline steps (see docker/entrypoint.sh). */
export const PIPELINE_STEP_LABELS = {
  materialize: 'Fetch and materialize commits',
  provenance: 'Collect toolchain provenance',
  java: 'Difftastic precompute and Java analysis',
  stage: 'Stage artifact and checksums',
  package: 'Package artifact (directory + zip)'
};

export const PIPELINE_LOG_LABELS = {
  run: 'Run log',
  output: 'Diffmagic log'
};

export function formatDuration(ms) {
  if (ms === null || ms === undefined || ms === '') return '—';
  const value = Number(ms);
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value < 1000) return `${Math.round(value)}ms`;
  const seconds = value / 1000;
  if (seconds < 10) return `${seconds.toFixed(1)}s`;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const restSeconds = Math.round(seconds - minutes * 60);
  if (minutes < 60) return `${minutes}m ${String(restSeconds).padStart(2, '0')}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** Normalize `/api/runs/<id>/pipeline` steps into display rows with bar shares. */
export function pipelineRows(payload) {
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  const rows = steps.map((step, index) => {
    const name = typeof step?.name === 'string' && step.name ? step.name : `step-${index + 1}`;
    const raw = Number(step?.duration_ms);
    const durationMs = Number.isFinite(raw) && raw >= 0 ? raw : null;
    return {
      name,
      label: PIPELINE_STEP_LABELS[name] || name,
      status: step?.status === 'failed' ? 'failed' : 'ok',
      durationMs
    };
  });
  const longest = rows.reduce((max, row) => Math.max(max, row.durationMs || 0), 0);
  return rows.map(row => ({
    ...row,
    durationLabel: row.durationMs == null ? '—' : formatDuration(row.durationMs),
    share: longest > 0 && row.durationMs != null ? Math.max(0.02, row.durationMs / longest) : 0
  }));
}

export function pipelineTotalMs(payload) {
  const total = Number(payload?.total_ms);
  if (Number.isFinite(total) && total >= 0) return total;
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  const summed = steps.reduce((acc, step) => acc + (Number(step?.duration_ms) || 0), 0);
  return summed > 0 ? summed : null;
}

export function pipelineLogTabs(payload) {
  const logs = payload?.logs && typeof payload.logs === 'object' ? payload.logs : {};
  return Object.keys(logs)
    .filter(key => logs[key] && typeof logs[key].text === 'string')
    .map(key => ({ key, label: PIPELINE_LOG_LABELS[key] || key }));
}

/**
 * Slide-over panel that shows per-step pipeline timings and the run logs for
 * one local Docker run. Returns `{ element, open, close, isOpen }`.
 */
export function createPipelineDrawer({ client, container } = {}) {
  if (!client || typeof client.localJson !== 'function') return null;
  const host = container || (typeof document !== 'undefined' ? document.body : null);
  if (!host) return null;

  const state = { runId: null, payload: null, activeLog: null, loading: false, error: null, token: 0 };

  const overlay = el('div', 'pipeline-overlay hidden');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Pipeline timings and logs');
  const backdrop = el('div', 'pipeline-backdrop');
  const drawer = el('aside', 'pipeline-drawer');

  const title = el('h2', 'pipeline-title', 'Pipeline');
  const subtitle = el('p', 'pipeline-subtitle muted', '');
  const heading = el('div', 'pipeline-heading');
  heading.append(title, subtitle);

  const refreshButton = iconButton('refresh-cw', {
    label: 'Reload timings and logs',
    onClick: () => load({ force: true })
  });
  const closeButton = iconButton('chevron-right', {
    label: 'Close pipeline panel',
    onClick: () => close()
  });
  const head = el('header', 'pipeline-head');
  head.append(heading, refreshButton, closeButton);

  const status = el('p', 'pipeline-status muted', '');
  const stepsList = el('ol', 'pipeline-steps');
  const logsWrap = el('div', 'pipeline-logs hidden');
  const tabsBar = el('div', 'pipeline-log-tabs');
  const tabs = el('div', 'pipeline-log-tablist');
  tabs.setAttribute('role', 'tablist');
  const logMeta = el('span', 'pipeline-log-meta muted', '');
  tabsBar.append(tabs, logMeta);
  const logPre = el('pre', 'pipeline-log');
  logPre.setAttribute('tabindex', '0');
  logsWrap.append(tabsBar, logPre);

  const body = el('div', 'pipeline-body');
  body.append(status, stepsList, logsWrap);
  drawer.append(head, body);
  overlay.append(backdrop, drawer);

  backdrop.addEventListener('click', () => close());
  overlay.addEventListener('keydown', event => {
    if (event?.key === 'Escape') close();
  });
  host.append?.(overlay);

  function isOpen() {
    return overlay.classList.contains('pipeline-open');
  }

  function open(runId) {
    state.runId = runId;
    overlay.classList.remove('hidden');
    overlay.classList.add('pipeline-open');
    if (typeof document !== 'undefined') {
      document.body?.classList?.add?.('pipeline-open');
      document.addEventListener('keydown', onDocumentKeydown);
    }
    load({ force: true }).catch(() => {});
    closeButton.focus?.();
  }

  function close() {
    overlay.classList.add('hidden');
    overlay.classList.remove('pipeline-open');
    if (typeof document !== 'undefined') {
      document.body?.classList?.remove?.('pipeline-open');
      document.removeEventListener('keydown', onDocumentKeydown);
    }
  }

  function onDocumentKeydown(event) {
    if (event?.key === 'Escape') close();
  }

  async function load({ force = false } = {}) {
    if (!state.runId) return;
    if (!force && state.payload) return;
    const token = ++state.token;
    state.loading = true;
    state.error = null;
    refreshButton.disabled = true;
    renderStatus();
    try {
      const payload = await client.localJson(`/api/runs/${encodeURIComponent(state.runId)}/pipeline`);
      if (token !== state.token) return;
      state.payload = payload;
      const available = pipelineLogTabs(payload);
      state.activeLog = available.some(tab => tab.key === state.activeLog) ? state.activeLog : available[0]?.key || null;
    } catch (error) {
      if (token !== state.token) return;
      state.payload = null;
      state.error = error?.message || String(error);
    } finally {
      if (token === state.token) {
        state.loading = false;
        refreshButton.disabled = false;
        render();
      }
    }
  }

  function renderStatus() {
    if (state.loading) {
      status.textContent = 'Loading timings and logs…';
      status.className = 'pipeline-status muted';
      return;
    }
    if (state.error) {
      status.textContent = `Could not load pipeline data: ${state.error}`;
      status.className = 'pipeline-status message error';
      return;
    }
    const payload = state.payload;
    if (!payload) {
      status.textContent = '';
      status.className = 'pipeline-status muted';
      return;
    }
    const total = pipelineTotalMs(payload);
    const parts = [];
    if (payload.status) parts.push(`Status: ${payload.status}`);
    if (total != null) parts.push(`Total: ${formatDuration(total)}`);
    if (payload.error) parts.push(`Error: ${payload.error}`);
    status.textContent = parts.join(' · ');
    status.className = 'pipeline-status muted';
    subtitle.textContent = [payload.source_repository, [payload.before, payload.after].filter(Boolean).map(shortSha).join(' … ')]
      .filter(Boolean)
      .join(' · ');
  }

  function emptyRow(text) {
    return el('li', 'pipeline-empty muted', text);
  }

  function renderSteps() {
    stepsList.replaceChildren();
    const rows = pipelineRows(state.payload);
    if (!rows.length) {
      stepsList.append(
        emptyRow(
          'No step timings recorded for this run. Runs created before step timings were added only keep their logs.'
        )
      );
      return;
    }
    for (const row of rows) {
      const item = el('li', `pipeline-step pipeline-step-${row.status}`);
      const bar = el('span', 'pipeline-step-bar');
      const fill = el('span', 'pipeline-step-fill');
      fill.style.width = `${Math.round(row.share * 100)}%`;
      bar.append(fill);
      const label = el('span', 'pipeline-step-label');
      label.append(
        el('span', 'pipeline-step-name', row.label),
        el('span', 'pipeline-step-code', row.name)
      );
      item.append(
        label,
        bar,
        el('span', 'pipeline-step-duration', row.durationLabel),
        el('span', `pipeline-step-status pipeline-step-status-${row.status}`, row.status)
      );
      stepsList.append(item);
    }
  }

  function renderLogs() {
    const available = pipelineLogTabs(state.payload);
    tabs.replaceChildren();
    if (!available.length) {
      logsWrap.classList.add('hidden');
      logPre.textContent = '';
      return;
    }
    logsWrap.classList.remove('hidden');
    if (!state.activeLog || !available.some(tab => tab.key === state.activeLog)) {
      state.activeLog = available[0].key;
    }
    for (const tab of available) {
      const active = tab.key === state.activeLog;
      const tabButton = button(tab.label, `pipeline-log-tab${active ? ' is-active' : ''}`, () => {
        state.activeLog = tab.key;
        renderLogs();
      });
      tabButton.setAttribute('role', 'tab');
      tabButton.setAttribute('aria-selected', active ? 'true' : 'false');
      tabs.append(tabButton);
    }
    const entry = state.payload.logs[state.activeLog] || {};
    const text = typeof entry.text === 'string' ? entry.text : '';
    logPre.textContent = text || 'No log output captured.';
    logPre.scrollTop = logPre.scrollHeight;
    const meta = [];
    if (entry.truncated) {
      meta.push(`last ${Math.round((entry.returned_bytes || 0) / 1024)} KB of ${Math.round((entry.bytes || 0) / 1024)} KB`);
    } else if (Number.isFinite(Number(entry.bytes))) {
      meta.push(`${Math.round(Number(entry.bytes) / 1024)} KB`);
    }
    logMeta.textContent = meta.join(' · ');
  }

  function render() {
    renderStatus();
    renderSteps();
    if (state.payload) renderLogs();
    else logsWrap.classList.add('hidden');
  }

  render();

  return {
    element: overlay,
    open,
    close,
    isOpen,
    reload: () => load({ force: true })
  };
}
