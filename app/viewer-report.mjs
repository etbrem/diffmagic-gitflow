import { el, button } from './viewer-dom.mjs';
import { fetchSourceFile } from './viewer-artifact.mjs';
import { fileChangeCounts, isRenderableDiffLine, renderFileDiff } from './viewer-diff-render.mjs';
import { ensureHighlight, highlightCode, languageForPath } from './viewer-highlight.mjs';
import { componentKindIcon, icon } from './viewer-icons.mjs';
import { createPipelineDrawer } from './viewer-pipeline.mjs';
import {
  fileDiffStats,
  iconButton,
  segmentedControl,
  shortSha,
  splitFilePath,
  statChip
} from './viewer-ui.mjs';
import {
  TABLET_LAYOUT_MAX_PX,
  applyMobileDrawerExclusivity,
  effectiveDiffViewMode,
  isNarrowViewport,
  narrowViewportDefaultPanels
} from './viewer-layout.mjs';
import {
  buildDiagnosticsIndex,
  buildOwnershipIndex,
  classifyDiffLine
} from './viewer-semantics.mjs';
import {
  CONTEXT_STEP,
  MAX_CONTEXT_LINES,
  contextGap,
  contextLines,
  contextToggleId,
  detectTextSide
} from './viewer-context.mjs';

export {
  MOBILE_LAYOUT_MAX_PX,
  applyMobileDrawerExclusivity,
  effectiveDiffViewMode,
  isNarrowViewport,
  narrowViewportDefaultPanels
} from './viewer-layout.mjs';

function mergeRanges(locations) {
  const grouped = new Map();
  for (const loc of locations) {
    if (!loc.file) continue;
    const key = `${loc.file}\0${loc.side}`;
    const list = grouped.get(key) || [];
    list.push([loc.startLine, loc.endLine]);
    grouped.set(key, list);
  }
  const result = [];
  for (const [key, ranges] of grouped) {
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1] + 2) last[1] = Math.max(last[1], range[1]);
      else merged.push([...range]);
    }
    const [file, side] = key.split('\0');
    for (const [start, end] of merged) result.push({ file, side, start, end });
  }
  return result;
}

function makeCodeBlock(title, file, side, source, start, end, hljs) {
  const section = el('section', 'source-card');
  const header = el('div', 'source-card-header');
  header.append(el('strong', '', title), el('span', 'muted', `${file} · ${side} · ${start}–${end}`));
  section.append(header);
  const pre = el('pre', 'source-code');
  const lines = source.split(/\r?\n/);
  const from = Math.max(1, start - 3);
  const to = Math.min(lines.length, end + 3);
  const language = languageForPath(file);
  for (let n = from; n <= to; n++) {
    const row = el('div', n >= start && n <= end ? 'source-line selected-source-line' : 'source-line');
    const codeEl = el('code', '');
    const text = lines[n - 1] ?? '';
    if (hljs) codeEl.innerHTML = highlightCode(hljs, text, language);
    else codeEl.textContent = text;
    row.append(el('span', 'source-line-number', n), codeEl);
    pre.append(row);
  }
  section.append(pre);
  return section;
}

function CHANGE_LABEL(kind) {
  return ({ add: 'Additions', delete: 'Deletions', rename: 'Renames', modify: 'Modifications', other: 'Other' })[kind] || 'Other';
}

function statCard(value, label) {
  const card = el('div', 'stat-card');
  card.append(el('strong', '', value), el('span', 'muted', label));
  return card;
}

const PANEL_STORAGE_KEY = 'diffmagic-report-panels-v1';
const TIP_STORAGE_KEY = 'diffmagic-report-tip-v1';

function readPanelPrefs() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PANEL_STORAGE_KEY) : null;
    if (!raw) {
      if (typeof window !== 'undefined' && isNarrowViewport(window.innerWidth)) {
        return narrowViewportDefaultPanels();
      }
      return { left: false, right: false };
    }
    const parsed = JSON.parse(raw);
    return {
      left: parsed?.left === true,
      right: parsed?.right === true
    };
  } catch {
    return { left: false, right: false };
  }
}

function writePanelPrefs(panels) {
  try {
    localStorage?.setItem(PANEL_STORAGE_KEY, JSON.stringify(panels));
  } catch {
    /* ignore quota / private mode */
  }
}

/** panels URL: left / right / none / left,right — which panes stay open (others collapsed). */
export function panelsFromUrlParam(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const v = value.trim().toLowerCase();
  if (v === 'none') return { left: true, right: true };
  const tokens = new Set(v.split(/[,+]/).map(part => part.trim()).filter(Boolean));
  if (tokens.has('both') || (tokens.has('left') && tokens.has('right'))) {
    return { left: false, right: false };
  }
  return {
    left: !tokens.has('left'),
    right: !tokens.has('right')
  };
}

function parseUrlState() {
  if (typeof location === 'undefined') {
    return { component: 'all', file: '', line: null, jumpFile: '', jumpSide: '', view: 'unified', q: '', panels: null };
  }
  const params = new URLSearchParams(location.search);
  return {
    component: params.get('component') || 'all',
    file: params.get('file') || '',
    line: params.get('line') ? Number(params.get('line')) : null,
    jumpFile: params.get('jumpFile') || '',
    jumpSide: params.get('jumpSide') || '',
    view: params.get('view') === 'split' ? 'split' : 'unified',
    q: params.get('q') || '',
    panels: panelsFromUrlParam(params.get('panels') || '')
  };
}

function pushUrlState(state, runId) {
  if (typeof history === 'undefined' || typeof location === 'undefined') return;
  const params = new URLSearchParams(location.search);
  if (runId) params.set('run', runId);
  if (state.component && state.component !== 'all') params.set('component', state.component);
  else params.delete('component');
  if (state.file) params.set('file', state.file);
  else params.delete('file');
  if (state.line) params.set('line', String(state.line));
  else params.delete('line');
  if (state.jumpFile) params.set('jumpFile', state.jumpFile);
  else params.delete('jumpFile');
  if (state.jumpSide) params.set('jumpSide', state.jumpSide);
  else params.delete('jumpSide');
  if (state.view === 'split') params.set('view', 'split');
  else params.delete('view');
  if (state.q) params.set('q', state.q);
  else params.delete('q');
  const next = `${location.pathname}?${params.toString()}${location.hash}`;
  history.replaceState(null, '', next);
}

export function createReportRenderer({ reportEl, getContext, sourceCache, client, siteNav }) {
  let selected = 'all';
  let selectedFile = '';
  let selectedNodeIndex = null;
  let viewMode = 'unified';
  let filterQuery = '';
  /** Raw filter text as typed; filterQuery is its normalized form. */
  let filterText = '';
  /** The filter input is reused across repaints so typing keeps focus. */
  let filterInput = null;
  let jumpLine = null;
  /** File + side of the selected location so the jump lands in the right file. */
  let jumpFile = '';
  let jumpSide = '';
  let collapsedFiles = new Set();
  /** Revealed context per `${file}\0${hunkIndex}\0${direction}`; cleared on selection change. */
  let expandedContext = new Map();
  let contextSelectionKey = null;
  let pendingContextFocus = null;
  let componentSourceSequence = 0;
  let hljs = null;
  let keyboardAttached = false;
  let componentRefs = [];
  let wrapLines = false;
  let panels = readPanelPrefs();
  let focusOnDiff = false;
  /** Snapshot taken when entering focus-on-diff; restored when focus toggles off. */
  let panelSnapshot = null;
  let tipDismissed = false;
  let resizeAttached = false;
  /** When true, next paint scrolls the diff scrollport to `.diff-jump-target` once. */
  let pendingJumpScroll = false;
  const pipelineDrawer =
    client && typeof client.localJson === 'function'
      ? createPipelineDrawer({ client, container: typeof document !== 'undefined' ? document.body : null })
      : null;

  function setShellWide(on) {
    const shells = new Set();
    const closest = reportEl.closest?.('.viewer-shell');
    if (closest) shells.add(closest);
    const appRoot =
      typeof document !== 'undefined' && typeof document.getElementById === 'function'
        ? document.getElementById('app')
        : null;
    if (appRoot) shells.add(appRoot);
    for (const shell of shells) {
      shell.classList.toggle('viewer-shell-wide', Boolean(on));
      shell.classList.toggle('viewer-in-report', Boolean(on));
    }
  }

  function persistPanels() {
    writePanelPrefs(panels);
  }

  function readTipDismissed() {
    try {
      return localStorage?.getItem(TIP_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function dismissTip() {
    tipDismissed = true;
    try {
      localStorage?.setItem(TIP_STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    paintReport();
  }

  function togglePanel(side) {
    if (focusOnDiff) {
      focusOnDiff = false;
      panelSnapshot = null;
    }
    const narrow = typeof window !== 'undefined' && isNarrowViewport(window.innerWidth);
    if (side === 'left') panels.left = !panels.left;
    if (side === 'right') panels.right = !panels.right;
    if (narrow) {
      const leftOpen = !panels.left;
      const rightOpen = !panels.right;
      if (side === 'left' && leftOpen) panels = applyMobileDrawerExclusivity(panels, 'left', true);
      if (side === 'right' && rightOpen) panels = applyMobileDrawerExclusivity(panels, 'right', true);
    }
    persistPanels();
    paintReport();
  }

  function closeMobileDrawers() {
    panels.left = true;
    panels.right = true;
    persistPanels();
    paintReport();
  }

  function markJumpScrollPending() {
    pendingJumpScroll = true;
  }

  function setJumpTarget(location) {
    jumpFile = location?.file || '';
    jumpSide = location?.side || '';
    jumpLine = location?.startLine ?? null;
  }

  function clearJumpTarget() {
    jumpLine = null;
    jumpFile = '';
    jumpSide = '';
  }

  function contextKey(path, hunkIndex, direction) {
    return `${path}\0${hunkIndex}\0${direction}`;
  }

  /** Drop revealed context when the selection changes, and for files no longer in the report. */
  function syncContextState(data) {
    const selectionKey = `${selected}\0${selectedFile}\0${selectedNodeIndex}`;
    if (selectionKey !== contextSelectionKey) {
      contextSelectionKey = selectionKey;
      expandedContext = new Map();
    }
    const known = new Set((data.files || []).map(file => file.path));
    for (const key of [...expandedContext.keys()]) {
      if (!known.has(key.slice(0, key.indexOf('\0')))) expandedContext.delete(key);
    }
  }

  /**
   * Context expansion for one file: only offered when the artifact's file text
   * is proven to belong to one side of the diff (viewer-context.mjs).
   */
  function contextController(file, fileIndex) {
    const side = detectTextSide(file);
    if (!side) return null;
    const stateFor = (hunkIndex, direction) => {
      const gap = contextGap(file, hunkIndex, side, direction);
      const available = gap ? gap.to - gap.from + 1 : 0;
      const requested = expandedContext.get(contextKey(file.path, hunkIndex, direction)) || 0;
      const expanded = Math.min(requested, available, MAX_CONTEXT_LINES);
      return {
        available,
        expanded,
        canShowMore: expanded < Math.min(available, MAX_CONTEXT_LINES),
        lines: expanded > 0 ? contextLines(file, hunkIndex, side, direction, expanded) : []
      };
    };
    return {
      side,
      forHunk(hunkIndex) {
        return { above: stateFor(hunkIndex, 'above'), below: stateFor(hunkIndex, 'below') };
      },
      onToggle(hunkIndex, direction, action) {
        const key = contextKey(file.path, hunkIndex, direction);
        const next = action === 'hide'
          ? 0
          : Math.min((expandedContext.get(key) || 0) + CONTEXT_STEP, MAX_CONTEXT_LINES);
        if (next > 0) expandedContext.set(key, next);
        else expandedContext.delete(key);
        const state = stateFor(hunkIndex, direction);
        // Repainting replaces the control; keep keyboard focus on its successor.
        pendingContextFocus = {
          fileIndex,
          hunkIndex,
          direction,
          action: state.expanded > 0 && !state.canShowMore ? 'hide' : 'more'
        };
        paintReport();
      }
    };
  }

  /** One input element for the lifetime of the renderer: repainting moves it
   *  into the new sidebar instead of replacing it, so the caret survives. */
  function filterInputElement() {
    if (filterInput) return filterInput;
    filterInput = el('input', 'report-search', '');
    filterInput.type = 'search';
    filterInput.placeholder = 'Filter components…';
    filterInput.addEventListener('input', () => {
      filterText = filterInput.value;
      filterQuery = filterText.trim().toLowerCase();
      paintReport();
    });
    return filterInput;
  }

  /** Snapshot focus + caret before a repaint replaces the sidebar subtree. */
  function captureFilterFocus() {
    if (!filterInput || typeof document === 'undefined' || document.activeElement !== filterInput) return null;
    return { start: filterInput.selectionStart, end: filterInput.selectionEnd };
  }

  function restoreFilterFocus(snapshot) {
    if (!snapshot || !filterInput || !filterInput.isConnected) return;
    filterInput.focus?.({ preventScroll: true });
    if (snapshot.start != null && snapshot.end != null && filterInput.setSelectionRange) {
      filterInput.setSelectionRange(snapshot.start, snapshot.end);
    }
  }

  function restoreContextFocus() {
    if (!pendingContextFocus) return;
    const { fileIndex, hunkIndex, direction, action } = pendingContextFocus;
    pendingContextFocus = null;
    const target = reportEl.querySelector?.(`#${contextToggleId(fileIndex, hunkIndex, direction, action)}`);
    target?.focus?.({ preventScroll: true });
  }

  function scrollToPendingJumpTarget() {
    if (!pendingJumpScroll || jumpLine == null) return;
    pendingJumpScroll = false;
    const scrollport = reportEl.querySelector?.('.diff-scrollport');
    const target = reportEl.querySelector?.('.diff-jump-target');
    if (!target) return;
    if (scrollport) {
      const portRect = scrollport.getBoundingClientRect();
      const lineRect = target.getBoundingClientRect();
      const offset = lineRect.top - portRect.top - Math.round(portRect.height * 0.35);
      scrollport.scrollTop += offset;
    } else {
      target.scrollIntoView?.({ block: 'center' });
    }
  }

  function toggleFocusOnDiff() {
    if (!focusOnDiff) {
      panelSnapshot = { left: panels.left, right: panels.right };
      panels.left = true;
      panels.right = true;
      focusOnDiff = true;
    } else if (panelSnapshot) {
      panels.left = panelSnapshot.left;
      panels.right = panelSnapshot.right;
      focusOnDiff = false;
      panelSnapshot = null;
    } else {
      focusOnDiff = false;
    }
    persistPanels();
    paintReport();
  }

  function makeExpandStrip(side) {
    const isLeft = side === 'left';
    return iconButton(isLeft ? 'chevron-right' : 'chevron-left', {
      label: isLeft ? 'Show components. Shortcut: [' : 'Show details. Shortcut: ]',
      className: 'panel-expand-strip',
      onClick: () => togglePanel(side)
    });
  }

  function effectiveViewMode(leftCollapsed, rightCollapsed) {
    const width = typeof window !== 'undefined' ? window.innerWidth : TABLET_LAYOUT_MAX_PX + 1;
    return effectiveDiffViewMode({
      viewMode,
      width,
      leftCollapsed,
      rightCollapsed
    });
  }

  function attachResizeRepaint() {
    if (resizeAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    resizeAttached = true;
    window.addEventListener('resize', () => {
      if (!reportEl.isConnected || reportEl.classList.contains('hidden')) return;
      paintReport();
    });
  }

  function componentChoiceRow(component, active) {
    const primaryFile = component.locations?.[0]?.file || '';
    const { name: fileName } = primaryFile ? splitFilePath(primaryFile) : { name: '' };
    const row = button('', `component-choice ${active ? 'active' : ''}`, () => {
      selected = component.ref;
      selectedNodeIndex = null;
      // Do not set selectedFile: every file stays discoverable, and unrelated
      // changed lines are dimmed by classification instead of being removed.
      selectedFile = '';
      setJumpTarget(component.locations?.[0]);
      if (jumpLine != null) markJumpScrollPending();
      if (typeof window !== 'undefined' && isNarrowViewport(window.innerWidth)) {
        panels.left = true;
        persistPanels();
      }
      paintReport();
    });
    row.title = component.name;
    const top = el('div', 'component-choice-top');
    top.append(
      componentKindIcon(component.kind),
      el('span', `kind-badge kind-${component.kind}`, component.changeLabel?.slice(0, 3) || 'oth'),
      el('span', 'component-name', component.name)
    );
    row.append(top);
    if (fileName) row.append(el('span', 'component-file', fileName));
    return row;
  }

  function syncFromUrl() {
    const url = parseUrlState();
    selected = url.component || 'all';
    selectedFile = url.file || '';
    selectedNodeIndex = null;
    viewMode = url.view;
    filterQuery = url.q;
    filterText = url.q;
    jumpLine = Number.isFinite(url.line) ? url.line : null;
    jumpFile = url.jumpFile || '';
    jumpSide = url.jumpSide || '';
    if (url.panels) panels = { ...url.panels };
    else panels = readPanelPrefs();
    tipDismissed = readTipDismissed();
    focusOnDiff = false;
    panelSnapshot = null;
  }

  function currentState() {
    const { current } = getContext();
    return {
      component: selected,
      file: selectedFile,
      view: viewMode,
      q: filterQuery,
      line: jumpLine,
      jumpFile,
      jumpSide,
      runId: current?.localRunId || current?.run?.id
    };
  }

  function applyUrl() {
    pushUrlState(currentState(), currentState().runId);
  }

  function selectedNodeTarget(component) {
    if (selectedNodeIndex == null) return null;
    return component?.nodeTargets?.[selectedNodeIndex] || null;
  }

  function diagnosticSummary(diagnostics) {
    const reasons = [...new Set((diagnostics || []).map(item => item.reason).filter(Boolean))];
    const files = [...new Set((diagnostics || []).map(item => item.file).filter(Boolean))];
    return `${reasons.length ? reasons.join(', ') : 'no mapped location'}${files.length ? ` in ${files.join(', ')}` : ''}`;
  }

  async function renderComponentSource(component, sourcePanel) {
    const sequence = ++componentSourceSequence;
    const { current } = getContext();
    sourcePanel.replaceChildren();
    const nodeTarget = selectedNodeTarget(component);
    const ranges = mergeRanges(nodeTarget ? nodeTarget.locations || [] : component.locations || []);
    if (!ranges.length) {
      if (nodeTarget) {
        sourcePanel.append(
          el('p', 'muted', `No unambiguous source range for this node (${diagnosticSummary(nodeTarget.diagnostics)}).`)
        );
      } else {
        sourcePanel.append(el('p', 'muted', 'No unambiguous source location was available for this component.'));
      }
      return;
    }
    const beforeSha = current.report.manifest.input_references.before_sha;
    const afterSha = current.report.manifest.input_references.after_sha;
    const uploadSource = current.report.manifest.input_references.source_kind === 'upload';
    for (const range of ranges.slice(0, 20)) {
      if (sequence !== componentSourceSequence) return;
      // Upload runs have no Git revisions: the REST source route uses the side name.
      const sha = uploadSource
        ? (range.side === 'before' ? 'lhs' : 'rhs')
        : (range.side === 'before' ? beforeSha : afterSha);
      try {
        const source = await fetchSourceFile(client, current.repository, range.file, sha, sourceCache, {
          runId: current.localRunId
        });
        if (sequence !== componentSourceSequence) return;
        if (source === null) {
          sourcePanel.append(el('p', 'muted', `${range.file} is absent at the ${range.side} revision.`));
        } else {
          sourcePanel.append(
            makeCodeBlock(
              nodeTarget ? 'Node' : range.side === 'before' ? 'Before' : 'After',
              range.file,
              range.side,
              source,
              range.start,
              range.end,
              hljs
            )
          );
        }
      } catch (error) {
        if (sequence !== componentSourceSequence) return;
        sourcePanel.append(el('p', 'muted', `Source context unavailable: ${error.message}`));
      }
    }
  }

  function miscClassificationSummary(data, ownership, diagnosticsIndex) {
    let misc = 0;
    let claimed = 0;
    let unassigned = 0;
    for (const file of data.files || []) {
      for (const hunk of file.diff?.hunks || []) {
        for (const line of hunk.lines || []) {
          if (!isRenderableDiffLine(line)) continue;
          if (line.type !== 'Add' && line.type !== 'Delete') continue;
          const classification = classifyDiffLine(line, 'misc', ownership, file.path, diagnosticsIndex);
          if (classification === 'misc') misc += 1;
          else if (classification === 'other-component') claimed += 1;
          else if (classification === 'unassigned') unassigned += 1;
        }
      }
    }
    return { misc, claimed, unassigned };
  }

  function analysisHealthBanner(data) {
    const changedPaths = data.manifest.input_references.statistics?.changed_paths ?? 0;
    const components = data.components.length;
    const files = data.files?.length ?? 0;
    const novel = data.resultSummary?.novelCount ?? 0;
    if (components === 0 && (files > 0 || changedPaths > 0)) {
      const banner = el('div', 'message warning');
      banner.append(
        el('strong', '', 'Non-empty diff, empty semantic components'),
        document.createTextNode(
          ` — ${changedPaths} changed path(s) in manifest, ${files} diff file(s), ${novel} Novel marker(s) in result.txt. Open Miscellaneous or inspect result.txt below.`
        )
      );
      return banner;
    }
    if (components === 0 && files === 0 && changedPaths === 0) {
      return el('p', 'muted', 'No changed paths and no semantic components in this artifact.');
    }
    return null;
  }

  function visibleFiles(data) {
    const files = data.files || [];
    // Only an explicit file filter narrows the diff. A selected component keeps
    // every file rendered and dims unrelated lines, so changed lines stay
    // discoverable (All remains the complete unfiltered diff).
    return selectedFile ? files.filter(file => file.path === selectedFile) : files;
  }

  function attachKeyboard() {
    if (keyboardAttached || typeof document?.addEventListener !== 'function') return;
    keyboardAttached = true;
    document.addEventListener('keydown', event => {
      if (!reportEl.isConnected || reportEl.classList.contains('hidden')) return;
      if (event.target.matches('input, textarea')) return;
      if (event.key === 'j' || event.key === 'ArrowDown') {
        event.preventDefault();
        const idx = componentRefs.findIndex(c => c === selected);
        const next = componentRefs[Math.min(componentRefs.length - 1, idx + 1)];
        if (next != null) {
          selected = next;
          selectedNodeIndex = null;
          selectedFile = '';
          clearJumpTarget();
          paintReport();
        }
      }
      if (event.key === 'k' || event.key === 'ArrowUp') {
        event.preventDefault();
        const idx = componentRefs.findIndex(c => c === selected);
        const next = componentRefs[Math.max(0, idx - 1)];
        if (next != null) {
          selected = next;
          selectedNodeIndex = null;
          selectedFile = '';
          clearJumpTarget();
          paintReport();
        }
      }
      if (event.key === 'u') {
        viewMode = viewMode === 'unified' ? 'split' : 'unified';
        paintReport();
      }
      if (event.key === '[') {
        event.preventDefault();
        togglePanel('left');
      }
      if (event.key === ']') {
        event.preventDefault();
        togglePanel('right');
      }
    });
  }

  function paintReport() {
    const { current } = getContext();
    const data = current.report;
    const component = data.components.find(item => item.ref === selected);
    if (!component) selectedNodeIndex = null;
    else if (selectedNodeIndex != null && !component.nodeTargets?.[selectedNodeIndex]) selectedNodeIndex = null;
    syncContextState(data);
    // Reports built before the semantic projection still render: fall back to
    // the component locations and an empty diagnostic index.
    const ownership =
      data.semantic?.ownership ||
      buildOwnershipIndex((data.components || []).flatMap(item => item.locations || []));
    const diagnosticsIndex = data.semantic?.diagnosticsIndex || buildDiagnosticsIndex([]);
    const focusRange = component ? selectedNodeTarget(component)?.locations?.[0] || null : null;
    const leftCollapsed = focusOnDiff || panels.left;
    const rightCollapsed = focusOnDiff || (component ? panels.right : true);
    const showFileFilter = Boolean(selectedFile);
    const renderView = effectiveViewMode(leftCollapsed, rightCollapsed);
    const filterFocus = captureFilterFocus();
    reportEl.replaceChildren();
    reportEl.classList.remove('hidden');
    reportEl.classList.add('report-app');
    attachKeyboard();
    attachResizeRepaint();

    const refs = data.manifest.input_references;
    const uploadSource = refs.source_kind === 'upload';
    const repo = refs.source_repository || (uploadSource ? (refs.source_id || 'upload') : 'local/artifact');
    const beforeSha = refs.before_sha;
    const afterSha = refs.after_sha;
    const range = el('div', 'report-range revision-line');
    if (uploadSource) {
      range.append(
        el('span', 'report-range-mode', 'Uploaded inputs'),
        el('span', '', ' · LHS … RHS'),
        el('span', 'muted', refs.source_id ? ` (${refs.source_id})` : '')
      );
    } else {
      const beforeLink = el('a', '', shortSha(beforeSha));
      beforeLink.href = `https://github.com/${repo}/commit/${beforeSha}`;
      beforeLink.target = '_blank';
      beforeLink.rel = 'noopener noreferrer';
      const afterLink = el('a', '', shortSha(afterSha));
      afterLink.href = `https://github.com/${repo}/commit/${afterSha}`;
      afterLink.target = '_blank';
      afterLink.rel = 'noopener noreferrer';
      range.append(beforeLink, el('span', '', ' … '), afterLink);
    }
    const chips = el('div', 'report-stat-chips');
    chips.append(
      statChip(data.manifest.input_references.statistics?.changed_paths ?? '—', 'files'),
      statChip(data.components.length, 'components'),
      statChip(data.resultSummary?.novelCount ?? '—', 'markers')
    );
    const headerActions = el('div', 'report-header-actions');
    headerActions.append(
      iconButton(leftCollapsed ? 'panel-left' : 'panel-left', {
        label: leftCollapsed ? 'Show components. Shortcut: [' : 'Hide components. Shortcut: [',
        toggle: true,
        pressed: !leftCollapsed,
        onClick: () => togglePanel('left')
      }),
      iconButton('panel-right', {
        label: rightCollapsed ? 'Show details. Shortcut: ]' : 'Hide details. Shortcut: ]',
        toggle: true,
        pressed: !rightCollapsed,
        onClick: () => togglePanel('right')
      }),
      iconButton('link', {
        label: 'Copy report link',
        onClick: () => {
          applyUrl();
          navigator.clipboard?.writeText(location.href);
        }
      })
    );
    const localRunId = getContext?.()?.current?.localRunId;
    if (pipelineDrawer && localRunId) {
      headerActions.append(
        iconButton('rows-2', {
          label: 'Pipeline timings and logs',
          onClick: () => pipelineDrawer.open(localRunId)
        })
      );
    }
    siteNav?.renderReport?.({
      repo,
      rangeEl: range,
      chipsEl: chips,
      actionsEl: headerActions
    });
    const health = analysisHealthBanner(data);

    const sidebarSearch = filterInputElement();
    // While the user types, the field keeps its raw text and caret; a repaint
    // driven by the URL or a reset refreshes it from filterText instead.
    if (typeof document === 'undefined' || document.activeElement !== sidebarSearch) {
      if (sidebarSearch.value !== filterText) sidebarSearch.value = filterText;
    }

    const narrowLayout =
      typeof window !== 'undefined' && isNarrowViewport(window.innerWidth);
    const workspace = el('section', 'report-workspace report-workspace-three');
    if (narrowLayout) workspace.classList.add('report-workspace-mobile');
    if (leftCollapsed) workspace.classList.add('left-collapsed');
    if (rightCollapsed) workspace.classList.add('right-collapsed');
    if (narrowLayout && !leftCollapsed) workspace.classList.add('mobile-drawer-left-open');
    if (narrowLayout && !rightCollapsed) workspace.classList.add('mobile-drawer-right-open');

    function desktopStrip(side, collapsed) {
      const strip = collapsed
        ? makeExpandStrip(side)
        : el('span', `report-panel-${side}-strip report-panel-strip-empty`);
      strip.classList.add(`report-panel-${side}-strip`);
      return strip;
    }
    const leftExpandStrip = narrowLayout ? null : desktopStrip('left', leftCollapsed);
    const rightExpandStrip = narrowLayout ? null : desktopStrip('right', rightCollapsed);

    const sidebar = el('aside', 'component-sidebar report-panel-left');
    const sidebarHead = el('div', 'panel-column-header');
    sidebarHead.append(el('h2', '', 'Components'));
    sidebarHead.append(
      iconButton('chevron-left', {
        label: 'Hide components. Shortcut: [',
        onClick: () => togglePanel('left')
      })
    );
    sidebar.append(sidebarHead, sidebarSearch);

    const counts = fileChangeCounts(data.files);
    componentRefs = ['all'];

    const allButton = button(
      `Show all changes (${data.files.length} files)`,
      `component-choice ${selected === 'all' ? 'active' : ''}`,
      () => {
        selected = 'all';
        selectedNodeIndex = null;
        selectedFile = '';
        clearJumpTarget();
        paintReport();
      }
    );
    sidebar.append(allButton);

    const groups = new Map();
    for (const component of data.components) {
      if (filterQuery && !component.name.toLowerCase().includes(filterQuery)) continue;
      const list = groups.get(component.kind) || [];
      list.push(component);
      groups.set(component.kind, list);
    }
    if (!groups.size && !filterQuery) {
      sidebar.append(
        el('p', 'muted', 'No semantic components — use Show all changes or Miscellaneous.')
      );
    }
    for (const [kind, components] of groups) {
      const group = el('div', 'component-group');
      const heading = el('h3', 'component-group-heading', CHANGE_LABEL(kind));
      heading.append(el('span', 'group-count', String(components.length)));
      group.append(heading);
      for (const component of components) {
        componentRefs.push(component.ref);
        group.append(componentChoiceRow(component, selected === component.ref));
      }
      sidebar.append(group);
    }
    componentRefs.push('misc');
    sidebar.append(
      button(
        'Miscellaneous / unassigned changes',
        `component-choice ${selected === 'misc' ? 'active' : ''}`,
        () => {
          selected = 'misc';
          selectedNodeIndex = null;
          selectedFile = '';
          clearJumpTarget();
          paintReport();
        }
      )
    );

    const fileTree = el('div', 'file-tree');
    fileTree.append(el('h3', '', 'Changed files'));
    const sortedFiles = [...(data.files || [])].sort((a, b) => a.path.localeCompare(b.path));
    for (const file of sortedFiles) {
      const { name, dir } = splitFilePath(file.path);
      const { add, del } = fileDiffStats(file);
      const fileBtn = button('', `component-choice file-tree-item ${
        selectedFile === file.path ? 'active' : ''
      }`, () => {
        selectedFile = file.path;
        selectedNodeIndex = null;
        if (selected !== 'misc') selected = 'all';
        clearJumpTarget();
        paintReport();
      });
      fileBtn.title = file.path;
      const fileRow = el('div', 'file-tree-row');
      fileRow.append(icon('file-code', 'dm-icon'));
      const names = el('div', 'file-tree-names');
      names.append(el('span', 'file-tree-base', name), dir ? el('span', 'file-tree-dir', dir) : '');
      fileRow.append(names);
      const fb = el('span', 'file-tree-badges');
      if (add) fb.append(el('span', 'diff-badge diff-badge-add', `+${add}`));
      if (del) fb.append(el('span', 'diff-badge diff-badge-del', `−${del}`));
      fileRow.append(fb);
      fileBtn.append(fileRow);
      fileTree.append(fileBtn);
    }
    sidebar.append(fileTree);

    const center = el('div', 'diff-center panel-column');
    const mode = component || selected;

    if (component) {
      center.append(el('h2', '', component.name));
      center.append(
        el('p', 'muted', `${component.changeLabel} · ${component.changeCount} semantic relationship(s)`)
      );
    } else if (selected === 'misc') {
      center.append(el('h2', '', 'Miscellaneous / unassigned changes'));
      const summary = miscClassificationSummary(data, ownership, diagnosticsIndex);
      center.append(
        el(
          'p',
          'muted misc-explanation',
          `${summary.misc} changed line(s) are unassigned, ${summary.claimed} are claimed by a component, ${summary.unassigned} cannot be classified because a range could not be mapped.`
        )
      );
    } else {
      center.append(el('h2', '', 'All changes'));
    }

    if (!tipDismissed) {
      const tip = el('div', 'report-tip message');
      tip.append(
        el('span', '', 'Panel edges or [ ] to hide sidebars · u split/unified · j/k components'),
        button('Dismiss', 'button secondary linkish', () => dismissTip())
      );
      center.append(tip);
    }

    const diffToolbar = el('div', 'diff-toolbar-sticky');
    diffToolbar.append(
      segmentedControl(
        [
          { id: 'split', label: 'Split', title: 'Side-by-side diff (u)' },
          { id: 'unified', label: 'Unified', title: 'Unified diff (u)' }
        ],
        renderView,
        id => {
          viewMode = id;
          paintReport();
        }
      ),
      iconButton('wrap-text', {
        label: wrapLines ? 'Disable line wrap' : 'Wrap long lines',
        toggle: true,
        pressed: wrapLines,
        onClick: () => {
          wrapLines = !wrapLines;
          paintReport();
        }
      }),
      iconButton('maximize-2', {
        label: focusOnDiff ? 'Exit focus on diff' : 'Focus on diff — hide side panels',
        toggle: true,
        pressed: focusOnDiff,
        onClick: () => toggleFocusOnDiff()
      })
    );
    center.append(diffToolbar);

    if (showFileFilter) {
      const filterBar = el('div', 'diff-file-filter muted');
      filterBar.append(el('span', '', `Filtered to ${selectedFile} — `));
      filterBar.append(
        button('clear', 'button secondary linkish', () => {
          selectedFile = '';
          clearJumpTarget();
          paintReport();
        })
      );
      center.append(filterBar);
    }

    const diffPanel = el('div', 'diff-panel');
    const filesToRender = visibleFiles(data);
    if (!filesToRender.length) {
      diffPanel.append(el('p', 'muted', 'No diff files match the current selection.'));
    } else {
      const ctx = { ownership, diagnosticsIndex, jumpLine, jumpFile, jumpSide, focusRange };
      for (const file of filesToRender) {
        const fileIndex = (data.files || []).indexOf(file);
        diffPanel.append(
          renderFileDiff(file, {
            mode,
            ctx,
            viewMode: renderView,
            hljs,
            wrapLines,
            fileIndex: fileIndex < 0 ? 0 : fileIndex,
            context: contextController(file, fileIndex < 0 ? 0 : fileIndex),
            expanded: !collapsedFiles.has(file.path),
            onToggleFile: path => {
              if (collapsedFiles.has(path)) collapsedFiles.delete(path);
              else collapsedFiles.add(path);
              paintReport();
            }
          })
        );
      }
    }
    const diffScroll = el('div', 'diff-scrollport');
    diffScroll.append(diffPanel);
    center.append(diffScroll);

    const right = el('aside', 'node-detail-panel report-panel-right');
    const rightHead = el('div', 'panel-column-header');
    rightHead.append(el('h2', '', 'Details'));
    rightHead.append(
      iconButton('chevron-right', {
        label: 'Hide details. Shortcut: ]',
        onClick: () => togglePanel('right')
      })
    );
    right.append(rightHead);
    if (component) {
      const nodes = component.nodes || [];
      const nodeList = el('ul', 'node-list');
      nodes.forEach((node, index) => {
        const target = component.nodeTargets?.[index];
        const active = selectedNodeIndex === index;
        const row = el('li', `node-row ${active ? 'active' : ''}`);
        const jump = button('', `node-jump ${active ? 'active' : ''}`, () => {
          if (selectedNodeIndex === index) {
            selectedNodeIndex = null;
            selectedFile = '';
            clearJumpTarget();
          } else {
            selectedNodeIndex = index;
            const location = target?.locations?.[0];
            if (location) {
              selectedFile = location.file;
              setJumpTarget(location);
            } else if (node.file) {
              selectedFile = node.file;
              const parsed = node.position?.split(':');
              jumpLine = parsed ? Number(parsed[0]) : null;
              jumpFile = node.file;
              jumpSide = '';
            }
            if (jumpLine != null) markJumpScrollPending();
          }
          paintReport();
        });
        jump.title = active ? 'Show component ranges' : 'Show this node range';
        jump.append(el('span', 'node-kind', `${node.kind}: ${node.type}`));
        if (node.position) jump.append(el('span', 'muted', ` · ${node.position}`));
        if (node.file) jump.append(el('span', 'node-file', ` · ${node.file}`));
        if (target && !target.locations?.length && target.diagnostics?.length) {
          jump.append(el('span', 'node-diagnostic', ` · ${diagnosticSummary(target.diagnostics)}`));
        }
        row.append(jump);
        nodeList.append(row);
      });
      if (nodes.length) right.append(nodeList);
      else right.append(el('p', 'muted', 'No AST node metadata was included for this component.'));
      const sourcePanel = el('div', 'source-panel');
      right.append(el('h3', '', 'Source context'));
      right.append(sourcePanel);
      renderComponentSource(component, sourcePanel);
    } else {
      right.append(el('p', 'muted', 'Select a semantic component for node metadata and source excerpts.'));
    }

    center.setAttribute('data-testid', 'diff-center');
    sidebar.setAttribute('data-testid', 'panel-left');
    right.setAttribute('data-testid', 'panel-right');
    if (narrowLayout) {
      workspace.append(center, sidebar, right);
    } else {
      workspace.append(leftExpandStrip, sidebar, center, right, rightExpandStrip);
    }

    const raw = el('details', 'panel raw-details');
    raw.append(el('summary', '', 'Underlying details'));
    if (data.resultSummary?.preview) {
      raw.append(el('h3', '', 'result.txt (preview)'));
      raw.append(el('pre', 'raw-text', data.resultSummary.preview));
    }
    raw.append(el('h3', '', 'Toolchain provenance'));
    raw.append(el('pre', 'raw-text', data.provenance || 'No provenance file.'));
    raw.append(el('h3', '', 'Input patch'));
    raw.append(el('pre', 'raw-text', (data.patch || 'No input patch.').slice(0, 100000)));

    const workspaceWrap = el('div', 'report-workspace-wrap');
    if (health) workspaceWrap.append(health);
    if (narrowLayout && (!leftCollapsed || !rightCollapsed)) {
      const backdrop = button('', 'report-drawer-backdrop');
      backdrop.type = 'button';
      backdrop.setAttribute('aria-label', 'Close side panels');
      backdrop.addEventListener('click', () => closeMobileDrawers());
      workspaceWrap.append(backdrop);
    }
    workspaceWrap.append(workspace);
    reportEl.append(workspaceWrap, raw);
    restoreContextFocus();
    restoreFilterFocus(filterFocus);
    if (narrowLayout) reportEl.classList.add('report-app-mobile');
    else reportEl.classList.remove('report-app-mobile');
    setShellWide(true);
    applyUrl();
    const focusMobileDrawer = () => {
      if (!narrowLayout) return;
      const drawer = !leftCollapsed ? sidebar : !rightCollapsed ? right : null;
      if (!drawer) return;
      // Never steal focus from a control the user is already using (for
      // example the component filter after a repaint).
      if (drawer.contains?.(document.activeElement)) return;
      drawer.setAttribute('tabindex', '-1');
      drawer.focus({ preventScroll: true });
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        scrollToPendingJumpTarget();
        focusMobileDrawer();
      });
    } else {
      scrollToPendingJumpTarget();
      focusMobileDrawer();
    }
  }

  return {
    renderReport: () => {
      syncFromUrl();
      if (jumpLine != null) pendingJumpScroll = true;
      paintReport();
      ensureHighlight()
        .then(lib => {
          hljs = lib;
          paintReport();
        })
        .catch(() => {});
    },
    resetSelection: () => {
      selected = 'all';
      selectedFile = '';
      selectedNodeIndex = null;
      filterQuery = '';
      filterText = '';
      if (filterInput) filterInput.value = '';
      clearJumpTarget();
      collapsedFiles = new Set();
      expandedContext = new Map();
      contextSelectionKey = null;
      pendingContextFocus = null;
      panels = readPanelPrefs();
      focusOnDiff = false;
      panelSnapshot = null;
      tipDismissed = readTipDismissed();
    }
  };
}