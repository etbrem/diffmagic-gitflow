import { classifyDiffLine } from './viewer-core.mjs';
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

export function pairSideBySideLines(hunkLines) {
  const paired = [];
  let pendingDelete = null;
  for (const line of hunkLines) {
    if (line.type === 'Delete') {
      pendingDelete = line;
      continue;
    }
    if (line.type === 'Add' && pendingDelete) {
      paired.push({ left: pendingDelete, right: line });
      pendingDelete = null;
      continue;
    }
    if (pendingDelete) {
      paired.push({ left: pendingDelete, right: null });
      pendingDelete = null;
    }
    if (line.type === 'Add') paired.push({ left: null, right: line });
    else paired.push({ left: line, right: line });
  }
  if (pendingDelete) paired.push({ left: pendingDelete, right: null });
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

function renderUnifiedLines(file, lines, mode, ctx, hljs, language, wrapLines) {
  const fragment = typeof document.createDocumentFragment === 'function'
    ? document.createDocumentFragment()
    : el('div', 'diff-lines-batch');
  for (const line of lines) {
    const classification = classifyDiffLine(line, mode, ctx.allComponentLines, file.path);
    const rowClass = [
      'diff-line',
      `diff-${String(line.type || 'context').toLowerCase()}`,
      `diff-${classification}`
    ].join(' ');
    const row = el('div', rowClass);
    if (row.dataset) row.dataset.file = file.path;
    const oldNo = line.oldLineNumber == null ? '' : line.oldLineNumber;
    const newNo = line.newLineNumber == null ? '' : line.newLineNumber;
    if (ctx.jumpLine && (oldNo === ctx.jumpLine || newNo === ctx.jumpLine)) {
      row.classList.add('diff-jump-target');
      row.id = `line-${file.path.replace(/\//g, '_')}-${ctx.jumpLine}`;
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
    return el('div', 'diff-line diff-empty', '');
  }
  const classification = classifyDiffLine(line, mode, ctx.allComponentLines, file.path);
  const row = el(
    'div',
    ['diff-line', `diff-${String(line.type || 'context').toLowerCase()}`, `diff-${classification}`].join(' ')
  );
  if (row.dataset) row.dataset.file = file.path;
  const num = sideLineNumber(line, side);
  if (ctx.jumpLine && (line.oldLineNumber === ctx.jumpLine || line.newLineNumber === ctx.jumpLine)) {
    row.classList.add('diff-jump-target');
    row.id = `line-${file.path.replace(/\//g, '_')}-${ctx.jumpLine}`;
  }
  row.append(el('span', 'diff-number', num ?? ''), makeDiffCodeCell(line.text ?? '', hljs, language, wrapLines));
  return row;
}

function renderSideBySideLines(file, hunkLines, mode, ctx, hljs, language, wrapLines, hunkMeta) {
  const wrapper = el('div', 'diff-split-hunk');
  const hunkBar = el('button', 'diff-hunk-bar');
  hunkBar.type = 'button';
  hunkBar.append(icon('chevron-down', 'dm-icon hunk-chevron'), el('code', 'diff-hunk-range', hunkMeta));
  const body = el('div', 'diff-body diff-side-by-side');
  for (const pair of pairSideBySideLines(hunkLines)) {
    const row = el('div', 'diff-side-row');
    const leftCell = el('div', 'diff-side-cell diff-side-old');
    const rightCell = el('div', 'diff-side-cell diff-side-new');
    leftCell.append(renderSideLineCell(pair.left, 'left', file, mode, ctx, hljs, language, wrapLines));
    rightCell.append(renderSideLineCell(pair.right, 'right', file, mode, ctx, hljs, language, wrapLines));
    row.append(leftCell, rightCell);
    body.append(row);
  }
  attachSplitScrollSync(body);
  attachHunkCollapse(hunkBar, body);
  wrapper.append(hunkBar, body);
  return wrapper;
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

/** Keep old/new panes horizontally aligned while clipping overflow per cell. */
export function attachSplitScrollSync(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const leftCells = [...root.querySelectorAll('.diff-side-old')];
  const rightCells = [...root.querySelectorAll('.diff-side-new')];
  if (!leftCells.length || leftCells.length !== rightCells.length) return;
  let syncing = false;
  const onScroll = (source, targets) => {
    if (syncing) return;
    syncing = true;
    const x = source.scrollLeft;
    for (const target of targets) {
      if (target !== source) target.scrollLeft = x;
    }
    syncing = false;
  };
  for (let i = 0; i < leftCells.length; i++) {
    const left = leftCells[i];
    const right = rightCells[i];
    left.addEventListener('scroll', () => onScroll(left, [right]), { passive: true });
    right.addEventListener('scroll', () => onScroll(right, [left]), { passive: true });
  }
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
    wrapLines = false
  } = options;
  const language = languageForPath(file.path);
  const { name, dir } = splitFilePath(file.path);
  const { add, del } = fileDiffStats(file);
  const section = el('section', 'diff-file');
  const header = el('div', 'diff-file-header');
  const titleBtn = el('button', 'diff-file-title', '');
  titleBtn.type = 'button';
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
  if (wrapLines) bodyWrap.classList.add('diff-wrap-lines');
  if (!expanded) {
    bodyWrap.classList.add('collapsed');
    header.classList.add('diff-file-collapsed');
    section.append(bodyWrap);
    return section;
  }

  let rendered = 0;
  for (const hunk of file.diff?.hunks || []) {
    const hunkLines = filterRenderableLines(hunk.lines);
    if (!hunkLines.length) continue;
    const slice = hunkLines;
    const limited = rendered + slice.length > lineBudget;
    const visible = limited ? slice.slice(0, Math.max(0, lineBudget - rendered)) : slice;
    rendered += visible.length;
    const hunkMeta = formatHunkRange(hunk, visible);

    if (viewMode === 'split') {
      bodyWrap.append(renderSideBySideLines(file, visible, mode, ctx, hljs, language, wrapLines, hunkMeta));
    } else {
      const block = el('div', 'diff-hunk-block');
      const hunkBar = el('button', 'diff-hunk-bar');
      hunkBar.type = 'button';
      hunkBar.append(icon('chevron-down', 'dm-icon hunk-chevron'), el('code', 'diff-hunk-range', hunkMeta));
      const body = el('div', 'diff-body');
      body.append(renderUnifiedLines(file, visible, mode, ctx, hljs, language, wrapLines));
      attachHunkCollapse(hunkBar, body);
      block.append(hunkBar, body);
      bodyWrap.append(block);
    }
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