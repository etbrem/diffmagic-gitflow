import { classifyDiffLine } from './viewer-core.mjs';
import { el } from './viewer-dom.mjs';
import { highlightCode, languageForPath } from './viewer-highlight.mjs';

const MAX_LINES_INITIAL = 400;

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

function makeDiffCodeCell(text, hljs, language) {
  const code = el('code', 'diff-text');
  if (hljs && text) {
    code.innerHTML = highlightCode(hljs, text, language);
  } else {
    code.textContent = text ?? '';
  }
  return code;
}

function renderUnifiedLines(file, lines, mode, ctx, hljs, language) {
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
      makeDiffCodeCell(line.text ?? '', hljs, language)
    );
    fragment.append(row);
  }
  return fragment;
}

function renderSideLineCell(line, file, mode, ctx, hljs, language) {
  if (!line) {
    return el('div', 'diff-line diff-empty', '');
  }
  const classification = classifyDiffLine(line, mode, ctx.allComponentLines, file.path);
  const row = el(
    'div',
    ['diff-line', `diff-${String(line.type || 'context').toLowerCase()}`, `diff-${classification}`].join(' ')
  );
  if (row.dataset) row.dataset.file = file.path;
  const num = line.type === 'Delete' ? line.oldLineNumber : line.newLineNumber;
  if (
    ctx.jumpLine &&
    (line.oldLineNumber === ctx.jumpLine || line.newLineNumber === ctx.jumpLine)
  ) {
    row.classList.add('diff-jump-target');
    row.id = `line-${file.path.replace(/\//g, '_')}-${ctx.jumpLine}`;
  }
  row.append(el('span', 'diff-number', num ?? ''), makeDiffCodeCell(line.text ?? '', hljs, language));
  return row;
}

function renderSideBySideLines(file, hunkLines, mode, ctx, hljs, language) {
  const body = el('div', 'diff-body diff-side-by-side');
  for (const pair of pairSideBySideLines(hunkLines)) {
    const row = el('div', 'diff-side-row');
    const leftCell = el('div', 'diff-side-cell diff-side-old');
    const rightCell = el('div', 'diff-side-cell diff-side-new');
    leftCell.append(renderSideLineCell(pair.left, file, mode, ctx, hljs, language));
    rightCell.append(renderSideLineCell(pair.right, file, mode, ctx, hljs, language));
    row.append(leftCell, rightCell);
    body.append(row);
  }
  attachSplitScrollSync(body);
  return body;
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
  const section = el('section', 'diff-file');
  const header = el('div', 'diff-file-header');
  const titleBtn = el('button', 'diff-file-title', file.path);
  titleBtn.type = 'button';
  titleBtn.addEventListener('click', () => onToggleFile?.(file.path));
  const counts = lineCounts(file);
  header.append(titleBtn, el('span', 'muted', `${counts} changed line(s)`));
  section.append(header);

  const bodyWrap = el('div', 'diff-body-wrap');
  if (wrapLines) bodyWrap.classList.add('diff-wrap-lines');
  if (!expanded) {
    bodyWrap.classList.add('collapsed');
    section.append(bodyWrap);
    return section;
  }

  let rendered = 0;
  for (const hunk of file.diff?.hunks || []) {
    const hunkLines = hunk.lines || [];
    if (!hunkLines.length) continue;
    const details = el('details', 'diff-hunk');
    details.open = true;
    const oldRange = hunk.oldStart != null ? `@ ${hunk.oldStart}` : '';
    const newRange = hunk.newStart != null ? `@ ${hunk.newStart}` : '';
    details.append(el('summary', '', `Hunk ${oldRange} → ${newRange}`));
    const slice = hunkLines;
    const limited = rendered + slice.length > lineBudget;
    const visible = limited ? slice.slice(0, Math.max(0, lineBudget - rendered)) : slice;
    rendered += visible.length;

    if (viewMode === 'split') {
      details.append(renderSideBySideLines(file, visible, mode, ctx, hljs, language));
    } else {
      const body = el('div', 'diff-body');
      body.append(renderUnifiedLines(file, visible, mode, ctx, hljs, language));
      details.append(body);
    }
    if (limited) {
      details.append(el('p', 'muted', 'Hunk truncated for performance — select fewer files or use search.'));
      bodyWrap.append(details);
      break;
    }
    bodyWrap.append(details);
  }
  if (!bodyWrap.children.length) {
    bodyWrap.append(el('p', 'muted', 'No diff lines in this file.'));
  }
  section.append(bodyWrap);
  return section;
}