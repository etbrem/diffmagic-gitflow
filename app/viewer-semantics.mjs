/**
 * Browser-safe semantic range mapping for Diffmagic reports.
 *
 * Pure helpers: no DOM, no artifact parsing, no Electron/ReactVirtualized
 * assumptions. `viewer-core.mjs` validates and projects the artifact; this
 * module turns the projected change/node records into explicit before/after
 * ranges, ownership intervals and explainable classifications.
 *
 * Nothing here guesses. A position that cannot be mapped produces a
 * diagnostic entry instead of being dropped, and a changed line that cannot be
 * proven unassigned is not reported as Miscellaneous.
 */

export const SIDE_BEFORE = 'before';
export const SIDE_AFTER = 'after';

/** Diagnostic reason codes. */
export const DIAGNOSTIC = Object.freeze({
  MISSING_FILE: 'missing-file',
  UNSAFE_PATH: 'unsafe-path',
  UNRESOLVED_FILE: 'unresolved-file',
  AMBIGUOUS_FILE: 'ambiguous-file',
  MALFORMED_POSITION: 'malformed-position',
  UNKNOWN_SIDE: 'unknown-side',
  UNKNOWN_CHANGE_KIND: 'unknown-change-kind',
  AMBIGUOUS_SIDE: 'ambiguous-side'
});

const POSITION = /^(\d+):(\d+)-(?:([0-9]+):)?(\d+)$/;
const MAX_POSITION_CHARS = 80;
const MAX_PATH_CHARS = 1024;
/** Renderer compatibility cap when expanding ranges into line sets. */
const MAX_EXPANDED_LINES = 2000;

/** Repository-relative path: no absolute paths, backslashes, NULs, dot segments. */
export function safeRelativePath(value) {
  if (typeof value !== 'string' || !value || value.length > MAX_PATH_CHARS) return false;
  if (value.startsWith('/') || value.includes('\\') || value.includes('\0')) return false;
  return !value.split('/').some(part => !part || part === '.' || part === '..');
}

/** Canonical side name (`before`/`after`), accepting common producer aliases. */
export function normalizeSide(side) {
  if (side === SIDE_BEFORE || side === 'lhs' || side === 'old') return SIDE_BEFORE;
  if (side === SIDE_AFTER || side === 'rhs' || side === 'new') return SIDE_AFTER;
  return null;
}

/**
 * Parse `startLine:startColumn-endLine:endColumn` (end line optional, as in
 * `12:4-14:5` or `12:19-26`). Returns null for malformed, reversed or
 * non-positive input; callers turn that into a diagnostic.
 */
export function parsePosition(value) {
  const match = typeof value === 'string' && value.length <= MAX_POSITION_CHARS ? POSITION.exec(value) : null;
  if (!match) return null;
  const startLine = Number(match[1]);
  const startColumn = Number(match[2]);
  const endLine = match[3] ? Number(match[3]) : Number(match[1]);
  const endColumn = Number(match[4]);
  if (![startLine, startColumn, endLine, endColumn].every(Number.isSafeInteger)) return null;
  if (startLine < 1 || endLine < startLine || startColumn < 0 || endColumn < 0) return null;
  if (endLine === startLine && endColumn <= startColumn) return null;
  return { startLine, startColumn, endLine, endColumn };
}

function diagnosticKey(diagnostic) {
  return `${diagnostic.reason}\0${diagnostic.file || ''}\0${diagnostic.position || ''}\0${diagnostic.side || ''}`;
}

function rangeKey(range) {
  return `${range.side}\0${range.file}\0${range.startLine}:${range.startColumn}-${range.endLine}:${range.endColumn}`;
}

function diffFilePaths(files) {
  const paths = [];
  const seen = new Set();
  for (const file of Array.isArray(files) ? files : []) {
    const path = typeof file === 'string' ? file : file?.path;
    // The diff table comes from verified artifacts (getDiffFiles already applies
    // safeRelativePath). Unsafe entries are dropped defensively, and duplicate
    // paths are collapsed so they cannot masquerade as an ambiguous match.
    if (!safeRelativePath(path) || seen.has(path)) continue;
    seen.add(path);
    paths.push(path);
  }
  return paths;
}

function renamePairs(renames) {
  const pairs = [];
  if (renames instanceof Map) {
    for (const [from, to] of renames) pairs.push({ from, to });
  } else if (Array.isArray(renames)) {
    for (const item of renames) pairs.push({ from: item?.from, to: item?.to });
  } else if (renames && typeof renames === 'object') {
    for (const [from, to] of Object.entries(renames)) pairs.push({ from, to });
  }
  return pairs.filter(pair => safeRelativePath(pair.from) && safeRelativePath(pair.to));
}

/**
 * Map a producer reference through caller-supplied old→new rename pairs.
 * Exact old path, or a unique path suffix that contains a directory separator;
 * a bare basename never selects a rename. Ambiguity is reported, not guessed.
 */
function renameTarget(reference, renames) {
  const pairs = renamePairs(renames);
  if (!pairs.length) return { target: null, ambiguous: false, candidates: [] };
  const exact = pairs.filter(pair => pair.from === reference);
  if (exact.length === 1) return { target: exact[0].to, ambiguous: false, candidates: [] };
  if (exact.length > 1) return { target: null, ambiguous: true, candidates: exact.map(pair => pair.to) };
  if (reference.includes('/')) {
    const suffix = pairs.filter(pair => pair.from.endsWith('/' + reference));
    if (suffix.length === 1) return { target: suffix[0].to, ambiguous: false, candidates: [] };
    if (suffix.length > 1) return { target: null, ambiguous: true, candidates: suffix.map(pair => pair.to) };
  }
  return { target: null, ambiguous: false, candidates: [] };
}

/**
 * Resolve a producer file reference against the diff file table.
 *
 * Returns `{ path, diagnostic }`: exactly one of them is non-null. Matching is
 * exact path first, then a unique `/`-suffix (producers often emit only a file
 * name); multiple suffix matches yield an `ambiguous-file` diagnostic with the
 * matching diff-table `candidates` rather than an arbitrary choice.
 * `options.renames` maps pre-change paths to the post-change paths the diff
 * table is keyed by.
 */
export function resolveDiffFile(reference, files, options = {}) {
  const paths = diffFilePaths(files);
  if (typeof reference !== 'string' || !reference) {
    return {
      path: null,
      diagnostic: { reason: DIAGNOSTIC.MISSING_FILE, file: typeof reference === 'string' ? reference : '', position: null, side: null }
    };
  }
  if (!safeRelativePath(reference)) {
    return { path: null, diagnostic: { reason: DIAGNOSTIC.UNSAFE_PATH, file: reference, position: null, side: null } };
  }
  const renamed = renameTarget(reference, options?.renames);
  if (renamed.ambiguous) {
    const candidates = [...new Set(renamed.candidates)].filter(candidate => paths.includes(candidate));
    return {
      path: null,
      diagnostic: { reason: DIAGNOSTIC.AMBIGUOUS_FILE, file: reference, position: null, side: null, ...(candidates.length ? { candidates } : {}) }
    };
  }
  const target = renamed.target || reference;
  if (paths.includes(target)) return { path: target, diagnostic: null };
  const suffix = paths.filter(path => path.endsWith('/' + target));
  if (suffix.length === 1) return { path: suffix[0], diagnostic: null };
  if (suffix.length > 1) {
    return {
      path: null,
      diagnostic: { reason: DIAGNOSTIC.AMBIGUOUS_FILE, file: reference, position: null, side: null, candidates: suffix }
    };
  }
  return { path: null, diagnostic: { reason: DIAGNOSTIC.UNRESOLVED_FILE, file: reference, position: null, side: null } };
}

/**
 * Normalize one reference into `{ side, file, startLine, startColumn,
 * endLine, endColumn }` with validated bounds.
 *
 * Returns `{ range, diagnostics }`; `range` is null exactly when a diagnostic
 * explains why. Column data is preserved (it is not collapsed to line-only).
 */
export function normalizeRange(input = {}) {
  const diagnostics = [];
  const rawFile = input?.file;
  const rawPosition = input?.position;
  const file = typeof rawFile === 'string' ? rawFile : '';
  const position = typeof rawPosition === 'string' ? rawPosition : null;
  const side = normalizeSide(input?.side);
  if (!side) diagnostics.push({ reason: DIAGNOSTIC.UNKNOWN_SIDE, file, position, side: null });
  if (!safeRelativePath(rawFile)) diagnostics.push({ reason: DIAGNOSTIC.UNSAFE_PATH, file, position, side });
  const parsed = parsePosition(rawPosition);
  if (!parsed) diagnostics.push({ reason: DIAGNOSTIC.MALFORMED_POSITION, file, position, side });
  if (diagnostics.length) return { range: null, diagnostics };
  return { range: { side, file, ...parsed }, diagnostics: [] };
}

/**
 * Project semantic changes and nodes into normalized locations plus
 * diagnostics. Never silently drops an input.
 *
 * `changes` are JDT change records (`kind`, `from`/`to` endpoints with `file`
 * and `position`); `nodes` are per-component node records (`kind`, `file`,
 * `position`). Addition/Removal endpoints share one side; Modification change
 * `from` is the old side and `to` the new side. A Modification *node* carries a
 * single position and no endpoint pair, so its side is unknown: it yields an
 * `ambiguous-side` diagnostic instead of a guessed range.
 */
export function projectSemanticLocations(changes, nodes, files, options = {}) {
  const locations = [];
  const diagnostics = [];
  const seenRanges = new Set();
  const seenDiagnostics = new Set();

  const addRange = range => {
    const key = rangeKey(range);
    if (seenRanges.has(key)) return;
    seenRanges.add(key);
    locations.push(range);
  };
  const addDiagnostic = diagnostic => {
    const key = diagnosticKey(diagnostic);
    if (seenDiagnostics.has(key)) return;
    seenDiagnostics.add(key);
    diagnostics.push(diagnostic);
  };
  const mapEndpoint = (side, fileReference, position) => {
    const normalizedPosition = typeof position === 'string' ? position : null;
    if (typeof fileReference !== 'string' || !fileReference) {
      addDiagnostic({ reason: DIAGNOSTIC.MISSING_FILE, file: typeof fileReference === 'string' ? fileReference : '', position: normalizedPosition, side });
      return;
    }
    const resolved = resolveDiffFile(fileReference, files, options);
    if (resolved.diagnostic) {
      addDiagnostic({ ...resolved.diagnostic, position: normalizedPosition, side });
      return;
    }
    const normalized = normalizeRange({ side, file: resolved.path, position });
    for (const diagnostic of normalized.diagnostics) addDiagnostic(diagnostic);
    if (normalized.range) addRange(normalized.range);
  };

  for (const change of Array.isArray(changes) ? changes : []) {
    const kind = change?.kind;
    if (kind === 'Addition' || kind === 'Removal') {
      const side = kind === 'Addition' ? SIDE_AFTER : SIDE_BEFORE;
      // Addition: `to` is the added (declaring) node, `from` is a usage edge;
      // Removal: `from` is the removed node. Map the declaring endpoint first so
      // locations[0] is the component's primary location.
      if (kind === 'Addition') {
        mapEndpoint(side, change?.to?.file, change?.to?.position);
        mapEndpoint(side, change?.from?.file, change?.from?.position);
      } else {
        mapEndpoint(side, change?.from?.file, change?.from?.position);
        mapEndpoint(side, change?.to?.file, change?.to?.position);
      }
    } else if (kind === 'Modification') {
      mapEndpoint(SIDE_BEFORE, change?.from?.file, change?.from?.position);
      mapEndpoint(SIDE_AFTER, change?.to?.file, change?.to?.position);
    } else {
      const endpoints = [change?.from, change?.to].filter(Boolean);
      if (!endpoints.length) addDiagnostic({ reason: DIAGNOSTIC.UNKNOWN_CHANGE_KIND, file: '', position: null, side: null });
      for (const endpoint of endpoints) {
        addDiagnostic({
          reason: DIAGNOSTIC.UNKNOWN_CHANGE_KIND,
          file: typeof endpoint?.file === 'string' ? endpoint.file : '',
          position: typeof endpoint?.position === 'string' ? endpoint.position : null,
          side: null
        });
      }
    }
  }

  for (const node of Array.isArray(nodes) ? nodes : []) {
    const kind = node?.kind;
    const fileReference = node?.file;
    const position = typeof node?.position === 'string' ? node.position : null;
    if (kind === 'Addition' || kind === 'Removal') {
      mapEndpoint(kind === 'Addition' ? SIDE_AFTER : SIDE_BEFORE, fileReference, position);
    } else if (kind === 'Modification') {
      // One position, no from/to pair: the side cannot be known.
      const resolved = resolveDiffFile(fileReference, files, options);
      if (resolved.diagnostic) addDiagnostic({ ...resolved.diagnostic, position, side: null });
      addDiagnostic({ reason: DIAGNOSTIC.AMBIGUOUS_SIDE, file: resolved.path || (typeof fileReference === 'string' ? fileReference : ''), position, side: null });
    } else {
      const resolved = resolveDiffFile(fileReference, files, options);
      if (resolved.diagnostic) addDiagnostic({ ...resolved.diagnostic, position, side: null });
      addDiagnostic({ reason: DIAGNOSTIC.UNKNOWN_CHANGE_KIND, file: resolved.path || (typeof fileReference === 'string' ? fileReference : ''), position, side: null });
    }
  }

  return { locations, diagnostics };
}

/**
 * Project a set of raw components (each with `changes`) and their node groups
 * into per-component locations/diagnostics plus the aggregate lists.
 *
 * `components` are the raw artifact records in artifact order; `nodeGroups`
 * are the raw `diff_nodes.json` groups. The returned `projections[i]` belongs
 * to `components[i]`. Nothing is dropped: every unmappable reference appears
 * in `projections[i].diagnostics` and in the aggregate `diagnostics`.
 */
export function projectComponentSet(components, nodeGroups, files, options = {}) {
  const groups = new Map();
  for (const group of Array.isArray(nodeGroups) ? nodeGroups : []) {
    if (group?.component_id != null) groups.set(group.component_id, group);
  }
  const projections = [];
  const locations = [];
  const diagnostics = [];
  for (const component of Array.isArray(components) ? components : []) {
    const nodes = Array.isArray(groups.get(component?.component_id)?.nodes)
      ? groups.get(component.component_id).nodes
      : [];
    const projection = projectSemanticLocations(component?.changes, nodes, files, options);
    projections.push(projection);
    locations.push(...projection.locations);
    diagnostics.push(...projection.diagnostics);
  }
  return { projections, locations, diagnostics };
}

/** Ownership bucket key for one file and side. */
export function ownershipKey(file, side) {
  return `${file}\0${side}`;
}

/**
 * Merge line intervals per file/side. Only overlapping or contiguous ranges
 * join, so lookups are exact: a gap between intervals is never claimed.
 */
export function buildOwnershipIndex(locations) {
  const grouped = new Map();
  for (const location of Array.isArray(locations) ? locations : []) {
    const side = normalizeSide(location?.side);
    if (!location?.file || !side) continue;
    if (!Number.isSafeInteger(location.startLine) || !Number.isSafeInteger(location.endLine)) continue;
    const key = ownershipKey(location.file, side);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push([location.startLine, Math.max(location.startLine, location.endLine)]);
  }
  const index = new Map();
  for (const [key, ranges] of grouped) {
    ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    for (const [start, end] of ranges) {
      const last = merged[merged.length - 1];
      if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
    }
    index.set(key, merged);
  }
  return index;
}

/** Binary search of merged intervals; a line in a gap is not claimed. */
export function rangeContainsLine(intervals, line) {
  if (!Array.isArray(intervals) || !intervals.length || !Number.isSafeInteger(line)) return false;
  let low = 0;
  let high = intervals.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const [start, end] = intervals[middle];
    if (line < start) high = middle - 1;
    else if (line > end) low = middle + 1;
    else return true;
  }
  return false;
}

const componentOwnership = new WeakMap();

/** Cached ownership index for a projected component (or a locations array). */
export function ownershipFor(component) {
  const locations = Array.isArray(component) ? component : component?.locations;
  if (!Array.isArray(locations)) return null;
  let index = componentOwnership.get(locations);
  if (!index) {
    index = buildOwnershipIndex(locations);
    componentOwnership.set(locations, index);
  }
  return index;
}

/**
 * Index mapping diagnostics by file/side for classification.
 * A diagnostic without a known side is registered for both sides of its file
 * (`file\0*`), because it cannot prove either side unassigned.
 */
export function buildDiagnosticsIndex(diagnostics) {
  const index = new Map();
  const register = (key, diagnostic) => {
    if (!index.has(key)) index.set(key, []);
    const entries = index.get(key);
    if (!entries.includes(diagnostic)) entries.push(diagnostic);
  };
  for (const diagnostic of Array.isArray(diagnostics) ? diagnostics : []) {
    if (typeof diagnostic?.file === 'string' && diagnostic.file) {
      const side = normalizeSide(diagnostic.side);
      register(side ? ownershipKey(diagnostic.file, side) : `${diagnostic.file}\0*`, diagnostic);
    }
    // A file reference that did not resolve cannot be keyed by its raw text, but
    // its candidate diff-table paths can: every candidate is potentially affected.
    for (const candidate of Array.isArray(diagnostic?.candidates) ? diagnostic.candidates : []) {
      if (typeof candidate !== 'string' || !candidate) continue;
      register(`${candidate}\0*`, diagnostic);
    }
  }
  return index;
}

/** Diagnostics that may affect one file/side, including side-unknown ones. */
export function diagnosticsFor(index, file, side) {
  if (!index || typeof file !== 'string' || !file) return [];
  const normalizedSide = normalizeSide(side);
  return [
    ...(normalizedSide ? index.get(ownershipKey(file, normalizedSide)) || [] : []),
    ...(index.get(`${file}\0*`) || [])
  ];
}

/** The explicit side a diff row belongs to, or null for context rows. */
export function lineSide(line) {
  if (line?.type === 'Delete') return SIDE_BEFORE;
  if (line?.type === 'Add') return SIDE_AFTER;
  return null;
}

/** The row's line number on one side, or null when the row has none. */
export function lineNumberForSide(line, side) {
  const normalizedSide = normalizeSide(side);
  if (!line || !normalizedSide) return null;
  const number = normalizedSide === SIDE_BEFORE ? line.oldLineNumber : line.newLineNumber;
  return Number.isSafeInteger(number) ? number : null;
}

/**
 * Classify one diff row for the active selection.
 *
 * `selected` is `'all'`, `'misc'` or a projected component. `ownership` is the
 * index of every component's claimed lines; `diagnosticsIndex` is
 * `buildDiagnosticsIndex(projection.diagnostics)`.
 *
 * `misc` requires positive evidence: the row has a side and line number and no
 * component claims it. If mapping diagnostics exist for that file/side, an
 * unclaimed row is `unassigned` instead, since absence of a claim is not proof
 * that nothing was dropped.
 */
export function classifyDiffLine(line, selected, ownership, file, diagnosticsIndex = null) {
  const side = lineSide(line);
  if (!side) return 'context';
  const number = lineNumberForSide(line, side);
  if (number == null) return 'unassigned';
  if (selected === 'all') return 'all';
  const key = ownershipKey(file, side);
  if (selected === 'misc') {
    if (rangeContainsLine(ownership?.get(key), number)) return 'other-component';
    if (diagnosticsFor(diagnosticsIndex, file, side).length) return 'unassigned';
    return 'misc';
  }
  return rangeContainsLine(ownershipFor(selected)?.get(key), number) ? 'selected' : 'other-component';
}

/** Expanded claimed-line sets (renderer compatibility with the existing map). */
export function collectComponentLines(components) {
  const map = new Map();
  for (const component of Array.isArray(components) ? components : []) {
    for (const location of component?.locations || []) {
      const side = normalizeSide(location.side);
      if (!location.file || !side) continue;
      const key = ownershipKey(location.file, side);
      if (!map.has(key)) map.set(key, new Set());
      const lines = map.get(key);
      const end = Math.min(location.endLine, location.startLine + MAX_EXPANDED_LINES);
      for (let line = location.startLine; line <= end; line += 1) lines.add(line);
    }
  }
  return map;
}
