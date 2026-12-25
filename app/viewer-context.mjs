/**
 * Browser-safe context expansion for Diffmagic diff hunks.
 *
 * Pure helpers: no DOM, no network, no Electron/ReactVirtualized assumptions.
 * The artifact's `precomputed_diffs.json` carries the full text of one side of
 * each changed file (`file.diff.text`). This module proves which side that text
 * belongs to by aligning it with the hunk lines, then exposes the unchanged
 * lines directly around a hunk. If the side cannot be proven, nothing is
 * offered: guessing would print changed lines as context.
 */

export const CONTEXT_STEP = 20;
/** Per hunk/direction cap so a control cannot build an unbounded DOM. */
export const MAX_CONTEXT_LINES = 200;

const HUNK_META_TYPES = new Set(['Hunk', 'HunkHeader']);
/** Do not scan an unbounded number of hunk lines just to detect the side. */
const MAX_PROBES = 400;

/**
 * Split lines cached per file object. The report re-renders often and each
 * hunk/direction asks for the same text, so splitting is done once and redone
 * only when the underlying text string actually changes.
 */
const textLinesCache = new WeakMap();

/** Full text of the artifact's file snapshot, split into lines, or null. */
export function textLines(file) {
  const text = file?.diff?.text;
  if (typeof text !== 'string' || !text.length) return null;
  const cached = textLinesCache.get(file);
  if (cached && cached.text === text) return cached.lines;
  const lines = text.split(/\r?\n/);
  // Newline-terminated text ends with a delimiter, not an extra empty line.
  // Keeping that phantom element would make the last line number look valid
  // and let a context control offer a non-existent line past EOF.
  if (text.endsWith('\n') && lines.length > 0) lines.pop();
  textLinesCache.set(file, { text, lines });
  return lines;
}

function lineContent(line) {
  const text = typeof line?.text === 'string' ? line.text : '';
  // Real producer rows keep the unified-diff marker as the first character;
  // hand-built fixtures sometimes omit it. Accept either form.
  return text.length ? [text, text.slice(1)] : [text];
}

function matchesAt(lines, number, line) {
  if (!Number.isSafeInteger(number) || number < 1 || number > lines.length) return null;
  const actual = lines[number - 1];
  return lineContent(line).some(candidate => candidate === actual);
}

/**
 * Which side (`before`/`after`) of the diff does `file.diff.text` represent?
 *
 * Returns `before`, `after`, or `null`. Evidence comes from rows whose text
 * must exist at a known line on exactly one side (Add rows on the new side,
 * Delete rows on the old side, Context rows after the sides diverge). A side is
 * accepted only with at least two independent matching probes or a mismatch
 * against the opposite side (a single coincidental match is not proof), and no
 * mismatch of its own; contradictory evidence yields `null`.
 */
export function detectTextSide(file) {
  const lines = textLines(file);
  if (!lines) return null;
  let before = 0;
  let after = 0;
  let beforeMiss = 0;
  let afterMiss = 0;
  let probes = 0;
  const probe = (side, number, line) => {
    const hit = matchesAt(lines, number, line);
    if (hit === null) return;
    if (side === 'before') {
      if (hit) before += 1;
      else beforeMiss += 1;
    } else if (hit) {
      after += 1;
    } else {
      afterMiss += 1;
    }
  };
  for (const hunk of file?.diff?.hunks || []) {
    for (const line of hunk?.lines || []) {
      if (!line || HUNK_META_TYPES.has(line.type)) continue;
      if (probes >= MAX_PROBES) break;
      probes += 1;
      if (line.type === 'Add') {
        probe('after', line.newLineNumber, line);
      } else if (line.type === 'Delete') {
        probe('before', line.oldLineNumber, line);
      } else if (line.type === 'Context') {
        if (!Number.isSafeInteger(line.oldLineNumber) || !Number.isSafeInteger(line.newLineNumber)) continue;
        // While both sides still agree the probe cannot distinguish them.
        if (line.oldLineNumber === line.newLineNumber) continue;
        const oldHit = matchesAt(lines, line.oldLineNumber, line);
        const newHit = matchesAt(lines, line.newLineNumber, line);
        if (oldHit === null || newHit === null) continue;
        if (oldHit && newHit) {
          // Repetitive text can match both numberings; that row proves nothing
          // either way, so ignore it instead of discarding all other evidence.
        } else if (oldHit) {
          before += 1;
        } else if (newHit) {
          after += 1;
        } else {
          beforeMiss += 1;
          afterMiss += 1;
        }
      }
    }
    if (probes >= MAX_PROBES) break;
  }
  const afterClean = after > 0 && afterMiss === 0;
  const beforeClean = before > 0 && beforeMiss === 0;
  const afterProven = afterClean && !beforeClean && (after >= 2 || beforeMiss > 0);
  const beforeProven = beforeClean && !afterClean && (before >= 2 || afterMiss > 0);
  if (afterProven) return 'after';
  if (beforeProven) return 'before';
  return null;
}

/**
 * First/last line number of a hunk on one side, from its rendered rows, with
 * the header as a fallback when the hunk has no row on that side.
 */
export function hunkExtent(hunk, side) {
  let start = null;
  let end = null;
  for (const line of hunk?.lines || []) {
    if (!line || HUNK_META_TYPES.has(line.type)) continue;
    const number = side === 'before' ? line.oldLineNumber : line.newLineNumber;
    if (!Number.isSafeInteger(number)) continue;
    if (start === null) start = number;
    end = number;
  }
  if (start !== null) return { start, end };
  const header = hunk?.header;
  const headerStart = side === 'before' ? header?.oldStartLine : header?.newStartLine;
  const headerCount = side === 'before' ? header?.oldLineCount : header?.newLineCount;
  if (!Number.isSafeInteger(headerStart)) return null;
  if (Number.isSafeInteger(headerCount) && headerCount === 0) {
    // Zero-line-count side (pure insertion/deletion): the hunk sits between
    // line `headerStart` and `headerStart + 1`, so it occupies the empty
    // interval below. Expressing that as start = end + 1 lets a neighbouring
    // gap include the unchanged line before the insertion point.
    return { start: headerStart + 1, end: headerStart };
  }
  const count = Number.isSafeInteger(headerCount) && headerCount > 0 ? headerCount : 1;
  return { start: headerStart, end: headerStart + count - 1 };
}

/** Changed line numbers on one side across every hunk (Add → new, Delete → old). */
function changedLineNumbers(hunks, side) {
  const numbers = new Set();
  for (const hunk of hunks || []) {
    for (const line of hunk?.lines || []) {
      if (!line || HUNK_META_TYPES.has(line.type)) continue;
      const number = side === 'before'
        ? (line.type === 'Delete' ? line.oldLineNumber : null)
        : (line.type === 'Add' ? line.newLineNumber : null);
      if (Number.isSafeInteger(number)) numbers.add(number);
    }
  }
  return numbers;
}

/**
 * Largest contiguous run in `[lower,upper]` that avoids `excluded`, preferring
 * the run nearest the hunk (the end for `above`, the start for `below`).
 */
function nearestSafeRun(lower, upper, excluded, direction) {
  if (!excluded.size) return { from: lower, to: upper };
  const runs = [];
  let start = null;
  for (let number = lower; number <= upper; number += 1) {
    if (excluded.has(number)) {
      if (start !== null) {
        runs.push({ from: start, to: number - 1 });
        start = null;
      }
    } else if (start === null) {
      start = number;
    }
  }
  if (start !== null) runs.push({ from: start, to: upper });
  if (!runs.length) return null;
  return direction === 'above' ? runs[runs.length - 1] : runs[0];
}

/**
 * Unchanged line interval available in one direction around a hunk.
 *
 * Clamped to the file and to the neighbouring hunks, then independently
 * trimmed around every changed line on the proven side (a truncated hunk may
 * under-bound its extent). Returns `{from,to}` (inclusive), or null when the
 * side extent is unknown or no safe line remains.
 */
export function contextGap(file, hunkIndex, side, direction) {
  const lines = textLines(file);
  const hunks = file?.diff?.hunks;
  if (!lines || !Array.isArray(hunks) || !hunks[hunkIndex]) return null;
  const extent = hunkExtent(hunks[hunkIndex], side);
  if (!extent) return null;
  const excluded = changedLineNumbers(hunks, side);
  if (direction === 'above') {
    const upper = Math.min(extent.start - 1, lines.length);
    const previous = hunks[hunkIndex - 1];
    const previousExtent = previous ? hunkExtent(previous, side) : null;
    // Without the previous hunk's extent we cannot prove the gap is unchanged.
    if (previous && !previousExtent) return null;
    const lower = previousExtent ? previousExtent.end + 1 : 1;
    return upper >= lower ? nearestSafeRun(lower, upper, excluded, 'above') : null;
  }
  const lower = Math.max(extent.end + 1, 1);
  const next = hunks[hunkIndex + 1];
  const nextExtent = next ? hunkExtent(next, side) : null;
  if (next && !nextExtent) return null;
  const upper = nextExtent ? Math.min(nextExtent.start - 1, lines.length) : lines.length;
  return upper >= lower ? nearestSafeRun(lower, upper, excluded, 'below') : null;
}

/** How many unchanged lines exist in each direction around a hunk. */
export function contextAvailability(file, hunkIndex, side) {
  const count = direction => {
    const gap = contextGap(file, hunkIndex, side, direction);
    return gap ? gap.to - gap.from + 1 : 0;
  };
  return { above: count('above'), below: count('below') };
}

/**
 * At most `count` unchanged lines in one direction, as Context rows carrying
 * the proven side's line number (the other side stays blank, because the
 * artifact only ships one side's text).
 */
export function contextLines(file, hunkIndex, side, direction, count) {
  const lines = textLines(file);
  const gap = contextGap(file, hunkIndex, side, direction);
  if (!lines || !gap || !Number.isSafeInteger(count) || count <= 0) return [];
  const limit = Math.min(count, MAX_CONTEXT_LINES);
  const from = direction === 'above' ? Math.max(gap.from, gap.to - limit + 1) : gap.from;
  const to = direction === 'above' ? gap.to : Math.min(gap.to, gap.from + limit - 1);
  const rows = [];
  for (let number = from; number <= to; number += 1) {
    rows.push({
      type: 'Context',
      text: lines[number - 1],
      oldLineNumber: side === 'before' ? number : null,
      newLineNumber: side === 'after' ? number : null,
      contextSide: side,
      expandedContext: true
    });
  }
  return rows;
}

/** Stable DOM id for one expand/collapse control (also used for focus restore). */
export function contextToggleId(fileIndex, hunkIndex, direction, action) {
  return `diff-context-toggle-${fileIndex}-${hunkIndex}-${direction}-${action}`;
}

/** Stable DOM id for the revealed-context region a control expands. */
export function contextRegionId(fileIndex, hunkIndex, direction) {
  return `diff-context-region-${fileIndex}-${hunkIndex}-${direction}`;
}
