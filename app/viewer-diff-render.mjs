import { classifyDiffLine, lineNumberForSide, lineSide, normalizeSide } from './viewer-semantics.mjs';
import { CONTEXT_STEP, contextRegionId, contextToggleId } from './viewer-context.mjs';
import { el } from './viewer-dom.mjs';
import { highlightCode, languageForPath } from './viewer-highlight.mjs';
import { icon } from './viewer-icons.mjs';
import { fileDiffStats, iconButton, splitFilePath } from './viewer-ui.mjs';

const MAX_LINES_INITIAL = 400;

/** GitHub Desktop / precompute_diffs.py emits a synthetic `Hunk` line plus `header` metadata. */
export function isRenderableDiffLine(line) {
  const type = line?.type;
  return type && type !== 'Hunk' && type !== 'HunkHeader';
}

export function filterRenderableLines(hunkLines) {
  return (hunkLines || []).filter(isRenderableDiffLine);
}

function lineCounts(file) {
  let changed = 0;
  for (const hunk of file.diff?.hunks || []) {
    for (const line of hunk.lines || []) {
      if (line.type === 'Add' || line.type === 'Delete') changed += 1;
    }
  }
  return changed;
}

export function fileChangeCounts(files) {
  const map = new Map();
  for (const file of files || []) map.set(file.path, lineCounts(file));
  return map;
}

/**
 * Pair unified rows for the split view.
 *
 * Delete runs pair with Add runs in order, so no changed line is dropped; a
 * leftover Delete stays on the left. Revealed context rows carry an explicit
 * `contextSide`: only the proven side holds text, the other cell is empty, so
 * both panes keep the same number of rows (stable row correspondence).
 */
export function pairSideBySideLines(hunkLines) {
  const paired = [];
  const pendingDeletes = [];
  const flushDeletes = () => {
    while (pendingDeletes.length) paired.push({ left: pendingDeletes.shift(), right: null });
  };
  for (const line of hunkLines) {
    if (line.type === 'Delete') {
      pendingDeletes.push(line);
      continue;
    }
    if (line.expandedContext && line.contextSide) {
      flushDeletes();
      paired.push(line.contextSide === 'before' ? { left: line, right: null } : { left: null, right: line });
      continue;
    }
    if (line.type === 'Add' && pendingDeletes.length) {
      paired.push({ left: pendingDeletes.shift(), right: line });
      continue;
    }
    flushDeletes();
    if (line.type === 'Add') paired.push({ left: null, right: line });
    else paired.push({ left: line, right: line });
  }
  flushDeletes();
  return paired;
}

/** Line gutter number for split view: old side uses oldLineNumber, new side uses newLineNumber. */
export function sideLineNumber(line, side) {
  if (!line) return null;
  return side === 'left' ? line.oldLineNumber : line.newLineNumber;
}

function makeDiffCodeCell(text, hljs, language, wrapLines) {
  const code = el('code', 'diff-text');
  const inner = el('span', 'diff-text-inner');
  if (hljs && text) {
    inner.innerHTML = highlightCode(hljs, text, language);
  } else {
    inner.textContent = text ?? '';
  }
  code.append(inner);
  if (wrapLines) code.classList.add('diff-text-wrap');
  return code;
}

function focusedByNode(line, ctx, file) {
  const range = ctx?.focusRange;
  if (!range || range.file !== file.path) return false;
  const side = lineSide(line);
  if (!side || side !== range.side) return false;
  const number = lineNumberForSide(line, side);
  return number != null && number >= range.startLine && number <= range.endLine;
}

function diffRowClass(line, mode, ctx, file) {
  const classification = classifyDiffLine(line, mode, ctx.ownership, file.path, ctx.diagnosticsIndex);
  return [
    'diff-line',
    `diff-${String(line.type || 'context').toLowerCase()}`,
    `diff-${classification}`,
    ...(line.expandedContext ? ['diff-expanded-context', `diff-context-${line.contextSide || 'both'}`] : []),
    ...(focusedByNode(line, ctx, file) ? ['diff-node-target'] : [])
  ].join(' ');
}

function matchesJumpTarget(file, line, ctx, paneSide = null) {
  if (!ctx.jumpLine) return false;
  if (ctx.jumpFile && file.path !== ctx.jumpFile) return false;
  const side = normalizeSide(ctx.jumpSide);
  if (paneSide) {
    if (side && side !== paneSide) return false;
    const num = lineNumberForSide(line, side || paneSide);
    return num != null && num === ctx.jumpLine;
  }
  if (side) {
    const num = lineNumberForSide(line, side);
    if (num != null) return num === ctx.jumpLine;
  }
  return line.oldLineNumber === ctx.jumpLine || line.newLineNumber === ctx.jumpLine;
}

function markJumpRow(row, file, ctx) {
  row.classList.add('diff-jump-target');
  const seq = (ctx.jumpIdSeq || 0) + 1;
  ctx.jumpIdSeq = seq;
  const base = `line-${file.path.replace(/\//g, '_')}-${ctx.jumpLine}`;
  row.id = seq === 1 ? base : `${base}-${seq}`;
}

function renderUnifiedLines(file, lines, mode, ctx, hljs, language, wrapLines) {
  const fragment = typeof document.createDocumentFragment === 'function'
    ? document.createDocumentFragment()
    : el('div', 'diff-lines-batch');
  for (const line of lines) {
    const row = el('div', diffRowClass(line, mode, ctx, file));
    if (row.dataset) row.dataset.file = file.path;
    const oldNo = line.oldLineNumber == null ? '' : line.oldLineNumber;
    const newNo = line.newLineNumber == null ? '' : line.newLineNumber;
    if (matchesJumpTarget(file, line, ctx)) {
      markJumpRow(row, file, ctx);
    }
    row.append(
      el('span', 'diff-number', oldNo),
      el('span', 'diff-number', newNo),
      makeDiffCodeCell(line.text ?? '', hljs, language, wrapLines)
    );
    fragment.append(row);
  }
  return fragment;
}

function renderSideLineCell(line, side, file, mode, ctx, hljs, language, wrapLines) {
  if (!line) {
    const empty = el('div', 'diff-line diff-empty', '');
    empty.setAttribute('aria-hidden', 'true');
    return empty;
  }
  const row = el('div', diffRowClass(line, mode, ctx, file));
  if (row.dataset) row.dataset.file = file.path;
  const num = sideLineNumber(line, side);
  if (matchesJumpTarget(file, line, ctx, side === 'left' ? 'before' : 'after')) {
    markJumpRow(row, file, ctx);
  }
  row.append(el('span', 'diff-number', num ?? ''), makeDiffCodeCell(line.text ?? '', hljs, language, wrapLines));
  return row;
}

/**
 * Split body rows. Both panes receive exactly one cell per pair, so vertical
 * alignment is structural and needs no measurement or scroll synchronization.
 *
 * Each segment (revealed context above, hunk rows, revealed context below) is
 * wrapped in the same block in both panes, so no layout changes. A revealed
 * segment gets the same role/label/id boundary as the unified region on the
 * pane that holds its text; the opposite pane's empty cells stay aria-hidden.
 */
function renderSplitScroll(file, segments, mode, ctx, hljs, language, wrapLines) {
  const scrollport = el('div', 'diff-split-scrollport');
  const panes = el('div', 'diff-split-panes');
  const leftPane = el('div', 'diff-side-pane diff-side-old');
  const rightPane = el('div', 'diff-side-pane diff-side-new');
  for (const segment of segments) {
    const leftGroup = el('div', 'diff-split-segment');
    const rightGroup = el('div', 'diff-split-segment');
    if (segment.direction) {
      const side = segment.side || (segment.lines || []).find(line => line?.contextSide)?.contextSide;
      const target = side === 'before' ? leftGroup : rightGroup;
      const empty = side === 'before' ? rightGroup : leftGroup;
      target.classList.add('diff-context-region', `diff-context-region-${segment.direction}`);
      target.id = contextRegionId(segment.fileIndex, segment.hunkIndex, segment.direction);
      target.setAttribute('role', 'group');
      target.setAttribute('aria-label', `Revealed context ${segment.direction} in ${file.path}`);
      empty.classList.add('diff-context-region-empty');
      empty.setAttribute('aria-hidden', 'true');
    }
    for (const pair of pairSideBySideLines(segment.lines)) {
      leftGroup.append(renderSideLineCell(pair.left, 'left', file, mode, ctx, hljs, language, wrapLines));
      rightGroup.append(renderSideLineCell(pair.right, 'right', file, mode, ctx, hljs, language, wrapLines));
    }
    leftPane.append(leftGroup);
    rightPane.append(rightGroup);
  }
  panes.append(leftPane, rightPane);
  scrollport.append(panes);
  return scrollport;
}

export function hunkSideCounts(lines) {
  let oldLen = 0;
  let newLen = 0;
  for (const line of lines || []) {
    if (!isRenderableDiffLine(line)) continue;
    if (line.type === 'Delete') oldLen += 1;
    else if (line.type === 'Add') newLen += 1;
    else {
      oldLen += 1;
      newLen += 1;
    }
  }
  return { oldLen, newLen };
}

function firstLineNumber(lines, side) {
  for (const line of lines || []) {
    if (!isRenderableDiffLine(line)) continue;
    const num = side === 'old' ? line.oldLineNumber : line.newLineNumber;
    if (num != null) return num;
  }
  return 1;
}

export function formatHunkRange(hunk, visibleLines) {
  const header = hunk?.header;
  if (header && header.oldStartLine != null && header.newStartLine != null) {
    const oldCount = header.oldLineCount ?? hunkSideCounts(visibleLines).oldLen;
    const newCount = header.newLineCount ?? hunkSideCounts(visibleLines).newLen;
    return `@@ -${header.oldStartLine},${oldCount} +${header.newStartLine},${newCount} @@`;
  }
  const synthetic = (hunk?.lines || []).find(line => line?.type === 'Hunk');
  if (synthetic?.text?.trim().startsWith('@@')) return synthetic.text.trim();
  const { oldLen, newLen } = hunkSideCounts(visibleLines);
  const os = hunk.oldStart ?? hunk.oldStartLine ?? firstLineNumber(visibleLines, 'old');
  const ns = hunk.newStart ?? hunk.newStartLine ?? firstLineNumber(visibleLines, 'new');
  return `@@ -${os},${oldLen} +${ns},${newLen} @@`;
}

function attachHunkCollapse(hunkBar, body) {
  if (!hunkBar || !body) return;
  hunkBar.setAttribute('aria-expanded', 'true');
  hunkBar.addEventListener('click', () => {
    const collapsed = body.classList.toggle('collapsed');
    hunkBar.classList.toggle('collapsed', collapsed);
    hunkBar.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  });
}

/** Split hunks use a single `.diff-split-scrollport` so both panes scroll together horizontally. */
export function attachSplitScrollSync(root) {
  if (!root || typeof root.querySelector !== 'function') return null;
  return root.querySelector('.diff-split-scrollport');
}

export function hunkBodyId(fileIndex, hunkIndex) {
  return `diff-hunk-body-${fileIndex}-${hunkIndex}`;
}

function contextControl(file, fileIndex, hunkIndex, direction, state, context) {
  if (!state || (state.available <= 0 && state.expanded <= 0)) return null;
  const expanded = state.expanded > 0;
  const remaining = Math.max(0, state.available - state.expanded);
  const controls = el('div', `diff-context-controls diff-context-controls-${direction}`);
  const addControl = action => {
    const label = action === 'more'
      ? `Show ${Math.min(CONTEXT_STEP, expanded ? remaining : state.available)} more lines ${direction}`
      : `Hide revealed context ${direction}`;
    const btn = el('button', `diff-context-toggle diff-context-toggle-${direction}`, '');
    btn.type = 'button';
    btn.id = contextToggleId(fileIndex, hunkIndex, direction, action);
    // Only name the region while it exists: a collapsed control pointing at an
    // absent id is a dangling IDREF that a11y validators reject.
    if (expanded) btn.setAttribute('aria-controls', contextRegionId(fileIndex, hunkIndex, direction));
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.setAttribute('aria-label', `${label} in ${file.path}`);
    btn.title = `${label} in ${file.path}`;
    btn.append(
      icon(direction === 'above' ? 'chevron-up' : 'chevron-down', 'dm-icon context-chevron'),
      el('span', '', label)
    );
    btn.addEventListener('click', () => context.onToggle(hunkIndex, direction, action));
    controls.append(btn);
  };
  // Reversible at every level: while anything is revealed a hide control is
  // offered, and "more" stays available until the cap is reached.
  if (!expanded || state.canShowMore) addControl('more');
  if (expanded) addControl('hide');
  return controls;
}

function unifiedContextRegion(file, fileIndex, hunkIndex, direction, lines, mode, ctx, hljs, language, wrapLines) {
  const region = el('div', `diff-context-region diff-context-region-${direction}`);
  region.id = contextRegionId(fileIndex, hunkIndex, direction);
  region.setAttribute('role', 'group');
  region.setAttribute('aria-label', `Revealed context ${direction} in ${file.path}`);
  region.append(renderUnifiedLines(file, lines, mode, ctx, hljs, language, wrapLines));
  return region;
}

export function renderFileDiff(file, options) {
  const {
    mode,
    ctx,
    viewMode = 'unified',
    hljs = null,
    expanded = true,
    onToggleFile,
    lineBudget = MAX_LINES_INITIAL,
    wrapLines = false,
    fileIndex = 0,
    context = null
  } = options;
  const language = languageForPath(file.path);
  const { name, dir } = splitFilePath(file.path);
  const { add, del } = fileDiffStats(file);
  const section = el('section', 'diff-file');
  const header = el('div', 'diff-file-header');
  const bodyId = `diff-file-body-${fileIndex}`;
  const titleBtn = el('button', 'diff-file-title', '');
  titleBtn.type = 'button';
  titleBtn.setAttribute('aria-controls', bodyId);
  titleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  titleBtn.append(
    icon('chevron-down', 'dm-icon file-chevron'),
    el('span', 'diff-file-name', name),
    dir ? el('span', 'diff-file-dir', dir) : ''
  );
  titleBtn.addEventListener('click', () => onToggleFile?.(file.path));
  const badges = el('span', 'diff-file-badges');
  if (add) badges.append(el('span', 'diff-badge diff-badge-add', `+${add}`));
  if (del) badges.append(el('span', 'diff-badge diff-badge-del', `−${del}`));
  const copyBtn = iconButton('link', {
    label: `Copy path ${file.path}`,
    className: 'button icon-button diff-copy-path',
    onClick: () => navigator.clipboard?.writeText(file.path)
  });
  header.append(titleBtn, badges, copyBtn);
  section.append(header);

  const bodyWrap = el('div', 'diff-body-wrap');
  bodyWrap.id = bodyId;
  if (wrapLines) bodyWrap.classList.add('diff-wrap-lines');
  if (!expanded) {
    bodyWrap.classList.add('collapsed');
    header.classList.add('diff-file-collapsed');
    section.append(bodyWrap);
    return section;
  }

  let rendered = 0;
  const hunks = file.diff?.hunks || [];
  for (let hunkIndex = 0; hunkIndex < hunks.length; hunkIndex += 1) {
    const hunk = hunks[hunkIndex];
    const hunkLines = filterRenderableLines(hunk.lines);
    if (!hunkLines.length) continue;
    const slice = hunkLines;
    const limited = rendered + slice.length > lineBudget;
    const visible = limited ? slice.slice(0, Math.max(0, lineBudget - rendered)) : slice;
    rendered += visible.length;
    const hunkMeta = formatHunkRange(hunk, visible);
    const hunkContext = typeof context?.forHunk === 'function' ? context.forHunk(hunkIndex) : null;
    const above = hunkContext?.above || null;
    const below = hunkContext?.below || null;
    const aboveLines = Array.isArray(above?.lines) ? above.lines : [];
    const belowLines = Array.isArray(below?.lines) ? below.lines : [];
    const hunkBodyDomId = hunkBodyId(fileIndex, hunkIndex);

    const block = el('div', viewMode === 'split' ? 'diff-hunk-block diff-split-hunk' : 'diff-hunk-block');
    const hunkBar = el('button', 'diff-hunk-bar');
    hunkBar.type = 'button';
    hunkBar.setAttribute('aria-controls', hunkBodyDomId);
    hunkBar.setAttribute('aria-label', `Hunk ${hunkMeta} in ${file.path}`);
    hunkBar.append(icon('chevron-down', 'dm-icon hunk-chevron'), el('code', 'diff-hunk-range', hunkMeta));

    const body = el('div', viewMode === 'split' ? 'diff-body diff-side-by-side' : 'diff-body');
    body.id = hunkBodyDomId;
    const aboveControl = contextControl(file, fileIndex, hunkIndex, 'above', above, context);
    if (aboveControl) body.append(aboveControl);
    if (viewMode === 'split') {
      const segments = [];
      if (aboveLines.length) {
        segments.push({ direction: 'above', side: context?.side, fileIndex, hunkIndex, lines: aboveLines });
      }
      segments.push({ lines: visible });
      if (belowLines.length) {
        segments.push({ direction: 'below', side: context?.side, fileIndex, hunkIndex, lines: belowLines });
      }
      body.append(renderSplitScroll(file, segments, mode, ctx, hljs, language, wrapLines));
    } else {
      if (aboveLines.length) body.append(unifiedContextRegion(file, fileIndex, hunkIndex, 'above', aboveLines, mode, ctx, hljs, language, wrapLines));
      body.append(renderUnifiedLines(file, visible, mode, ctx, hljs, language, wrapLines));
      if (belowLines.length) body.append(unifiedContextRegion(file, fileIndex, hunkIndex, 'below', belowLines, mode, ctx, hljs, language, wrapLines));
    }
    const belowControl = contextControl(file, fileIndex, hunkIndex, 'below', below, context);
    if (belowControl) body.append(belowControl);

    attachHunkCollapse(hunkBar, body);
    block.append(hunkBar, body);
    bodyWrap.append(block);
    if (limited) {
      bodyWrap.append(el('p', 'muted', 'Hunk truncated for performance — select fewer files or use search.'));
      break;
    }
  }
  if (!bodyWrap.children.length) {
    bodyWrap.append(el('p', 'muted', 'No diff lines in this file.'));
  }
  section.append(bodyWrap);
  return section;
}
