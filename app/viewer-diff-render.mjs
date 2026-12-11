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

function renderSideBySideLines(file, hunkLines, mode, ctx, hljs, language) {
  const body = el('div', 'diff-body diff-side-by-side');
  const leftCol = el('div', 'diff-side-col');
  const rightCol = el('div', 'diff-side-col');
  body.append(leftCol, rightCol);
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

  for (const pair of paired) {
    const leftRow = el('div', 'diff-side-row');
    const rightRow = el('div', 'diff-side-row');
    for (const [side, line] of [['left', pair.left], ['right', pair.right]]) {
      const target = side === 'left' ? leftRow : rightRow;
      if (!line) {
        target.append(el('div', 'diff-line diff-empty', ''));
        continue;
      }
      const classification = classifyDiffLine(line, mode, ctx.allComponentLines, file.path);
      const row = el(
        'div',
        ['diff-line', `diff-${String(line.type || 'context').toLowerCase()}`, `diff-${classification}`].join(' ')
      );
      const num = line.type === 'Delete' ? line.oldLineNumber : line.newLineNumber;
      row.append(el('span', 'diff-number', num ?? ''), makeDiffCodeCell(line.text ?? '', hljs, language));
      target.append(row);
    }
    leftCol.append(leftRow);
    rightCol.append(rightRow);
  }
  return body;
}

export function renderFileDiff(file, options) {
  const {
    mode,
    ctx,
    viewMode = 'unified',
    hljs = null,
    expanded = true,
    onToggleFile,
    lineBudget = MAX_LINES_INITIAL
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