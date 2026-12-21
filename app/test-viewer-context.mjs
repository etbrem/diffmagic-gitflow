import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTEXT_STEP,
  MAX_CONTEXT_LINES,
  contextAvailability,
  contextGap,
  contextLines,
  contextRegionId,
  contextToggleId,
  detectTextSide,
  hunkExtent,
  textLines
} from './viewer-context.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerCss = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');

// ---------------------------------------------------------------- fake DOM

class FakeText {
  constructor(value) { this.nodeType = 3; this.textContent = value; }
}

class FakeElement {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.dataset = {};
    this.id = '';
    this.scrollTop = 0;
    const owner = this;
    this.classList = {
      _tokens() { return new Set(String(owner.className || '').split(/\s+/).filter(Boolean)); },
      _write(tokens) { owner.className = [...tokens].join(' '); },
      add(...names) { const tokens = this._tokens(); names.forEach(name => tokens.add(name)); this._write(tokens); },
      remove(...names) { const tokens = this._tokens(); names.forEach(name => tokens.delete(name)); this._write(tokens); },
      contains(name) { return this._tokens().has(name); },
      toggle(name, on) {
        const tokens = this._tokens();
        const next = on === undefined ? !tokens.has(name) : Boolean(on);
        if (next) tokens.add(name); else tokens.delete(name);
        this._write(tokens);
        return next;
      }
    };
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  append(...children) {
    for (const child of children) {
      this.children.push(typeof child === 'string' ? new FakeText(child) : child);
    }
  }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  addEventListener(type, handler) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }
  click() { for (const handler of this.listeners.click || []) handler({ currentTarget: this }); }
  blur() {}
  focus() { globalThis.__lastFocused = this; }
  matches() { return false; }
  closest() { return null; }
  getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100 }; }
  scrollIntoView() {}
  querySelector(selector) {
    const match = node => {
      if (selector.startsWith('.')) return String(node.className || '').split(/\s+/).includes(selector.slice(1));
      if (selector.startsWith('#')) return node.id === selector.slice(1);
      return node.tagName?.toLowerCase() === selector.toLowerCase();
    };
    const walk = node => {
      for (const child of node.children || []) {
        if (child?.nodeType === 1 && match(child)) return child;
        const found = walk(child);
        if (found) return found;
      }
      return null;
    };
    return walk(this);
  }
  querySelectorAll(selector) {
    const out = [];
    const match = node => {
      if (selector.startsWith('.')) return String(node.className || '').split(/\s+/).includes(selector.slice(1));
      return false;
    };
    const walk = node => {
      for (const child of node.children || []) {
        if (child?.nodeType === 1 && match(child)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  get isConnected() { return true; }
  get textContent() { return (this.children || []).map(child => child.textContent ?? '').join(''); }
  set textContent(value) { this.children = [new FakeText(String(value))]; }
}

class FakeSvg {
  constructor() { this.attributes = {}; this.children = []; this.classList = { add() {}, remove() {} }; }
  setAttribute(name, value) { this.attributes[name] = value; }
  append(...children) { this.children.push(...children); }
}

globalThis.document = {
  createElement: tag => new FakeElement(tag),
  createElementNS(_ns, tag) {
    if (tag === 'svg' || tag === 'path') return new FakeSvg();
    return new FakeElement(tag);
  },
  createTextNode: value => new FakeText(value),
  addEventListener() {},
  getElementById() { return null; }
};

const { createReportRenderer } = await import('./viewer-report.mjs');
const { pairSideBySideLines } = await import('./viewer-diff-render.mjs');

// ---------------------------------------------------------------- fixtures

const AFTER = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
AFTER[9] = 'ctx10';
AFTER[10] = 'new11';
AFTER[11] = 'ctx12';
const BEFORE = [...AFTER];
BEFORE[10] = 'old11';

function hunk({ oldStart = 10, newStart = 10 } = {}) {
  return {
    header: { oldStartLine: oldStart, oldLineCount: 3, newStartLine: newStart, newLineCount: 3 },
    lines: [
      { type: 'Hunk', text: '@@ -10,3 +10,3 @@', oldLineNumber: null, newLineNumber: null },
      { type: 'Context', text: ' ctx10', oldLineNumber: 10, newLineNumber: 10 },
      { type: 'Delete', text: '-old11', oldLineNumber: 11, newLineNumber: null },
      { type: 'Add', text: '+new11', oldLineNumber: null, newLineNumber: 11 },
      { type: 'Context', text: ' ctx12', oldLineNumber: 12, newLineNumber: 12 }
    ]
  };
}

function diffFile(text, hunks = [hunk()]) {
  return { path: 'src/A.java', status: 'Modified', diff: { text: text.join('\n'), hunks } };
}

let checks = 0;
function pass(name) { checks += 1; console.log(`PASS ${name}`); }

// ------------------------------------------------------------- pure mapping

{
  assert.equal(detectTextSide(diffFile(AFTER)), 'after', 'text matching the new side is detected');
  assert.equal(detectTextSide(diffFile(BEFORE)), 'before', 'text matching the old side is detected');
  assert.equal(detectTextSide(diffFile(['unrelated'])), null, 'mismatched text is not trusted');
  assert.equal(detectTextSide({ path: 'x', diff: { hunks: [hunk()] } }), null, 'missing text yields no side');
  assert.equal(detectTextSide({ path: 'x', diff: { text: '', hunks: [hunk()] } }), null, 'empty text yields no side');
  pass('text-side-detection');
}

{
  const file = diffFile(AFTER);
  assert.deepEqual(contextGap(file, 0, 'after', 'above'), { from: 1, to: 9 });
  assert.deepEqual(contextGap(file, 0, 'after', 'below'), { from: 13, to: 30 });
  assert.deepEqual(contextAvailability(file, 0, 'after'), { above: 9, below: 18 });

  const rows = contextLines(file, 0, 'after', 'above', 4);
  assert.equal(rows.length, 4, 'count is honored');
  assert.deepEqual(rows.map(row => row.newLineNumber), [6, 7, 8, 9], 'nearest lines are revealed, ascending');
  assert.deepEqual(rows.map(row => row.oldLineNumber), [null, null, null, null], 'proven-side-only rows leave the other side blank');
  assert.ok(rows.every(row => row.type === 'Context' && row.contextSide === 'after' && row.expandedContext));

  const beforeRows = contextLines(diffFile(BEFORE), 0, 'before', 'below', 3);
  assert.deepEqual(beforeRows.map(row => row.oldLineNumber), [13, 14, 15]);
  assert.deepEqual(beforeRows.map(row => row.newLineNumber), [null, null, null]);

  assert.equal(contextLines(file, 0, 'after', 'above', 0).length, 0, 'zero count reveals nothing');
  assert.equal(contextLines(file, 99, 'after', 'above', 3).length, 0, 'unknown hunk reveals nothing');

  // Per-region cap keeps the DOM bounded.
  const capped = contextLines(file, 0, 'after', 'below', MAX_CONTEXT_LINES);
  assert.equal(capped.length, 18, 'clamped to the available gap');

  // Neighbouring hunks bound the gap: no changed line can be revealed as context.
  const second = {
    header: { oldStartLine: 20, oldLineCount: 3, newStartLine: 20, newLineCount: 3 },
    lines: [
      { type: 'Context', text: ' ctx20', oldLineNumber: 20, newLineNumber: 20 },
      { type: 'Delete', text: '-old21', oldLineNumber: 21, newLineNumber: null },
      { type: 'Add', text: '+new21', oldLineNumber: null, newLineNumber: 21 },
      { type: 'Context', text: ' ctx22', oldLineNumber: 22, newLineNumber: 22 }
    ]
  };
  const twoHunks = diffFile(AFTER, [hunk(), second]);
  assert.deepEqual(contextGap(twoHunks, 1, 'after', 'above'), { from: 13, to: 19 }, 'gap stops at the previous hunk');
  assert.deepEqual(contextGap(twoHunks, 0, 'after', 'below'), { from: 13, to: 19 }, 'gap stops at the next hunk');
  pass('gap-bounds-and-context-lines');
}

{
  const file = diffFile(AFTER);
  const first = textLines(file);
  const second = textLines(file);
  assert.equal(first, second, 'repeated calls reuse the split lines');
  file.diff.text = 'changed';
  const third = textLines(file);
  assert.notEqual(third, first, 'changed text is re-read instead of cached');
  assert.deepEqual(third, ['changed']);
  assert.equal(textLines({ path: 'x', diff: { hunks: [] } }), null, 'missing text yields null');
  pass('text-lines-cache');
}

{
  const repetitiveText = ['x', 'dup', 'dup', 'dup', 'y'];
  const repetitiveHunk = {
    header: { oldStartLine: 2, oldLineCount: 1, newStartLine: 3, newLineCount: 1 },
    lines: [{ type: 'Context', text: ' dup', oldLineNumber: 2, newLineNumber: 3 }]
  };
  assert.equal(
    detectTextSide(diffFile(repetitiveText, [repetitiveHunk])),
    null,
    'a row matching both numberings is ambiguous, so no side is accepted'
  );
  pass('repetitive-side-detection-is-ambiguous');
}

{
  // Real-artifact shape: many Add rows proving the new side plus one repeated
  // `}` context row matching both numberings. The ambiguous row is neutral.
  const text = Array.from({ length: 24 }, (_, i) => `line ${i + 1}`);
  text[4] = '}';
  text[5] = '}';
  text[9] = 'added10';
  text[10] = 'added11';
  const shapedHunk = {
    header: { oldStartLine: 4, oldLineCount: 5, newStartLine: 5, newLineCount: 7 },
    lines: [
      { type: 'Context', text: ' }', oldLineNumber: 5, newLineNumber: 6 },
      { type: 'Add', text: '+added10', oldLineNumber: null, newLineNumber: 10 },
      { type: 'Add', text: '+added11', oldLineNumber: null, newLineNumber: 11 }
    ]
  };
  assert.equal(
    detectTextSide(diffFile(text, [shapedHunk])),
    'after',
    'an ambiguous context row does not veto decisive Add evidence'
  );
  const ambiguousOnlyPlusOne = {
    header: { oldStartLine: 4, oldLineCount: 4, newStartLine: 5, newLineCount: 5 },
    lines: [
      { type: 'Context', text: ' }', oldLineNumber: 5, newLineNumber: 6 },
      { type: 'Add', text: '+added10', oldLineNumber: null, newLineNumber: 10 }
    ]
  };
  assert.equal(
    detectTextSide(diffFile(text, [ambiguousOnlyPlusOne])),
    null,
    'an ambiguous row adds no evidence, so a single unopposed probe is still refused'
  );

  const singleAdd = {
    header: { oldStartLine: 2, oldLineCount: 0, newStartLine: 2, newLineCount: 1 },
    lines: [{ type: 'Add', text: '+b', oldLineNumber: null, newLineNumber: 2 }]
  };
  assert.equal(
    detectTextSide(diffFile(['a', 'b', 'c'], [singleAdd])),
    null,
    'one unopposed probe can coincide by accident and is refused'
  );
  const corroborated = {
    header: { oldStartLine: 2, oldLineCount: 1, newStartLine: 2, newLineCount: 1 },
    lines: [
      { type: 'Delete', text: '-zzz', oldLineNumber: 2, newLineNumber: null },
      { type: 'Add', text: '+b', oldLineNumber: null, newLineNumber: 2 }
    ]
  };
  assert.equal(
    detectTextSide(diffFile(['a', 'b', 'c'], [corroborated])),
    'after',
    'a single match is accepted when the opposite side mismatches'
  );
  pass('corroborated-side-detection');
}

{
  const terminated = { path: 'src/A.java', status: 'Modified', diff: { text: `${AFTER.join('\n')}\n`, hunks: [hunk()] } };
  assert.equal(textLines(terminated).length, AFTER.length, 'trailing newline does not add a phantom line');
  assert.deepEqual(contextGap(terminated, 0, 'after', 'below'), { from: 13, to: 30 }, 'gap ends at the real last line');
  const rows = contextLines(terminated, 0, 'after', 'below', MAX_CONTEXT_LINES);
  assert.equal(rows.length, 18);
  assert.ok(rows.every(row => row.newLineNumber <= AFTER.length), 'no line past EOF is ever offered');
  assert.deepEqual(textLines({ path: 'x', diff: { text: '\n' } }), [''], 'a single newline is one blank line');
  pass('trailing-newline-gap');
}

{
  // A neighbouring pure insertion has zero old-side lines: the unchanged line
  // before the insertion point must stay available as context.
  const beforeText = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`);
  const modify = {
    header: { oldStartLine: 4, oldLineCount: 3, newStartLine: 4, newLineCount: 3 },
    lines: [
      { type: 'Context', text: ' line 4', oldLineNumber: 4, newLineNumber: 4 },
      { type: 'Delete', text: '-line 5', oldLineNumber: 5, newLineNumber: null },
      { type: 'Add', text: '+new5', oldLineNumber: null, newLineNumber: 5 },
      { type: 'Context', text: ' line 6', oldLineNumber: 6, newLineNumber: 6 }
    ]
  };
  const insertion = {
    header: { oldStartLine: 10, oldLineCount: 0, newStartLine: 11, newLineCount: 1 },
    lines: [{ type: 'Add', text: '+inserted', oldLineNumber: null, newLineNumber: 11 }]
  };
  const file = diffFile(beforeText, [modify, insertion]);
  assert.equal(detectTextSide(file), 'before');
  assert.deepEqual(hunkExtent(insertion, 'before'), { start: 11, end: 10 }, 'zero-line-count extent is empty at the insertion point');
  assert.deepEqual(contextGap(file, 0, 'before', 'below'), { from: 7, to: 10 }, 'gap reaches the line before the pure insertion');
  assert.deepEqual(contextGap(file, 1, 'before', 'above'), { from: 7, to: 10 }, 'pure insertion gap above includes its anchor line');
  assert.deepEqual(contextGap(file, 1, 'before', 'below'), { from: 11, to: 20 }, 'pure insertion gap below starts after its anchor line');
  const rows = contextLines(file, 0, 'before', 'below', 10);
  assert.deepEqual(rows.map(row => row.oldLineNumber), [7, 8, 9, 10]);
  assert.ok(rows.every(row => row.oldLineNumber !== 5), 'changed line from the first hunk is never revealed');
  pass('zero-line-count-neighbour');
}

{
  // A truncated hunk whose extent starts after a changed line it still contains.
  const truncated = {
    header: { oldStartLine: 15, oldLineCount: 2, newStartLine: 20, newLineCount: 2 },
    lines: [
      { type: 'Context', text: ' ctx20', oldLineNumber: 20, newLineNumber: 20 },
      { type: 'Delete', text: '-old15', oldLineNumber: 15, newLineNumber: null }
    ]
  };
  const file = diffFile(BEFORE, [hunk(), truncated]);
  assert.deepEqual(
    contextGap(file, 0, 'before', 'below'),
    { from: 13, to: 14 },
    'the later hunk changed line 15 is excluded from the gap'
  );
  const rows = contextLines(file, 0, 'before', 'below', MAX_CONTEXT_LINES);
  assert.deepEqual(rows.map(row => row.oldLineNumber), [13, 14], 'only safe lines are revealed');
  assert.ok(rows.every(row => row.oldLineNumber !== 15), 'a changed line is never revealed as context');
  pass('truncated-hunk-changed-lines-excluded');
}

{
  const lines = [
    { type: 'Context', text: 'ctx', oldLineNumber: 4, newLineNumber: 4 },
    { type: 'Context', text: 'revealed', oldLineNumber: null, newLineNumber: 5, contextSide: 'after', expandedContext: true },
    { type: 'Context', text: 'revealed-old', oldLineNumber: 6, newLineNumber: null, contextSide: 'before', expandedContext: true }
  ];
  const paired = pairSideBySideLines(lines);
  assert.equal(paired.length, 3);
  assert.equal(paired[0].left, paired[0].right, 'ordinary context pairs with itself');
  assert.equal(paired[1].left, null, 'after-side context has no old cell');
  assert.equal(paired[1].right.contextSide, 'after');
  assert.equal(paired[2].right, null, 'before-side context has no new cell');
  assert.equal(paired[2].left.contextSide, 'before');

  const deleteRun = pairSideBySideLines([
    { type: 'Delete', text: 'd1', oldLineNumber: 1 },
    { type: 'Delete', text: 'd2', oldLineNumber: 2 },
    { type: 'Add', text: 'a1', newLineNumber: 1 }
  ]);
  assert.equal(deleteRun.length, 2);
  assert.equal(deleteRun[0].left.text, 'd1');
  assert.equal(deleteRun[0].right.text, 'a1');
  assert.equal(deleteRun[1].left.text, 'd2', 'no deleted line is dropped when pairing');
  assert.equal(deleteRun[1].right, null);
  pass('split-pairing-keeps-every-row');
}

// ----------------------------------------------------------- renderer state

const repository = { full_name: 'acme/demo', owner: { login: 'acme' }, name: 'demo' };

function setUrl(search = '') {
  globalThis.location = { search, pathname: '/viewer', hash: '' };
  globalThis.history = { replaceState() {} };
}

function makeReport({ text = AFTER, hunks = [hunk()], withNode = false } = {}) {
  const locations = [
    { side: 'before', file: 'src/A.java', startLine: 11, startColumn: 1, endLine: 11, endColumn: 4 },
    { side: 'after', file: 'src/A.java', startLine: 11, startColumn: 1, endLine: 11, endColumn: 4 }
  ];
  return {
    manifest: {
      artifact_name: 'demo-artifact',
      input_references: {
        source_repository: 'acme/demo',
        before_sha: 'a'.repeat(40),
        after_sha: 'b'.repeat(40),
        statistics: { changed_paths: 1 }
      }
    },
    metadata: { name: 'demo-artifact' },
    components: [
      {
        ref: 'cmp-000001', name: 'Alpha component', kind: 'modify', changeLabel: 'Modification', changeCount: 2,
        locations, diagnostics: [],
        nodes: withNode ? [{ kind: 'Method', type: 'added', position: '11:1', file: 'src/A.java' }] : [],
        nodeTargets: withNode ? [{ locations: [locations[1]], diagnostics: [] }] : []
      },
      {
        ref: 'cmp-000002', name: 'Beta component', kind: 'add', changeLabel: 'Addition', changeCount: 1,
        locations: [], diagnostics: [], nodes: [], nodeTargets: []
      }
    ],
    files: [{ path: 'src/A.java', status: 'Modified', diff: { text: text.join('\n'), hunks } }],
    semantic: { locations, diagnostics: [], ownership: new Map(), diagnosticsIndex: new Map() },
    provenance: 'toolchain',
    patch: 'diff --git a/src/A.java b/src/A.java'
  };
}

function makeRenderer(reportData = makeReport()) {
  const reportEl = new FakeElement('section');
  const renderer = createReportRenderer({
    reportEl,
    getContext: () => ({ current: { repository, run: { id: 7 }, report: reportData } }),
    sourceCache: new Map(),
    client: { async api() { return { ok: true, status: 404, json: async () => ({}) }; } }
  });
  return { reportEl, renderer };
}

function walk(root, visit) {
  visit(root);
  for (const child of root.children || []) if (child?.nodeType === 1) walk(child, visit);
}
function nodesWithClass(root, token) {
  const out = [];
  walk(root, node => {
    if (node?.nodeType === 1 && String(node.className || '').split(/\s+/).includes(token)) out.push(node);
  });
  return out;
}
function buttons(root) {
  const out = [];
  walk(root, node => { if (node?.tagName === 'BUTTON') out.push(node); });
  return out;
}
function buttonByText(root, text) {
  return buttons(root).find(node => node.textContent.includes(text));
}
function changedRows(root) {
  return nodesWithClass(root, 'diff-line').filter(node =>
    String(node.className).includes('diff-add') || String(node.className).includes('diff-delete'));
}

{
  setUrl('');
  globalThis.__lastFocused = null;
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();

  const before = changedRows(reportEl).length;
  assert.ok(before > 0, 'fixture renders changed rows');
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'nothing is revealed initially');

  const toggle = buttonByText(reportEl, 'more lines above');
  assert.ok(toggle, 'above context control exists when the gap is non-empty');
  assert.equal(toggle.tagName, 'BUTTON', 'context control is a native button (keyboard operable)');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  const aboveRegionId = contextRegionId(0, 0, 'above');
  assert.ok(!toggle.getAttribute('aria-controls'), 'collapsed control names no region: no dangling IDREF');
  assert.match(toggle.getAttribute('aria-label'), /in src\/A\.java/, 'accessible name includes the file');

  toggle.click();
  assert.equal(changedRows(reportEl).length, before, 'revealing context loses no changed lines');
  const revealed = nodesWithClass(reportEl, 'diff-expanded-context');
  assert.equal(revealed.length, CONTEXT_STEP > 9 ? 9 : CONTEXT_STEP, 'all available above lines are revealed');
  assert.ok(revealed.every(row => row.classList.contains('diff-context')), 'revealed rows are classified as context');
  assert.equal(nodesWithClass(reportEl, 'diff-selected').length, 0, 'revealed context is never treated as changed');
  const region = nodesWithClass(reportEl, 'diff-context-region-above')[0];
  assert.ok(region, 'revealed context is wrapped in a labelled region');
  assert.equal(region.id, aboveRegionId, 'region carries the id the control points at');
  assert.equal(region.getAttribute('role'), 'group');
  assert.equal(region.getAttribute('aria-label'), 'Revealed context above in src/A.java');
  const hunkBody = nodesWithClass(reportEl, 'diff-body')[0];
  assert.equal(hunkBody.id, 'diff-hunk-body-0-0', 'hunk bar keeps its own body target');
  const expandedToggle = buttonByText(reportEl, 'Hide revealed context above');
  assert.ok(expandedToggle, 'control becomes reversible');
  assert.equal(expandedToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(expandedToggle.getAttribute('aria-controls'), aboveRegionId);
  assert.equal(globalThis.__lastFocused?.id, expandedToggle.id, 'keyboard focus follows the repainted control');

  expandedToggle.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'hide removes the revealed rows');
  const restoredMore = buttonByText(reportEl, 'more lines above');
  assert.ok(restoredMore, 'control returns to the expand state');
  assert.equal(restoredMore.getAttribute('aria-expanded'), 'false');
  assert.ok(!restoredMore.getAttribute('aria-controls'), 'restored control drops the reference with the region');
  assert.equal(globalThis.__lastFocused?.id, restoredMore.id, 'keyboard focus returns to the expand control after hide');
  pass('expand-collapse-and-changed-lines');
}

{
  // A gap larger than one step so a partial expansion can be collapsed.
  const big = Array.from({ length: 80 }, (_, i) => `line ${i + 1}`);
  big[50] = 'new51';
  const bigHunk = {
    header: { oldStartLine: 50, oldLineCount: 3, newStartLine: 50, newLineCount: 3 },
    lines: [
      { type: 'Context', text: ' line 50', oldLineNumber: 50, newLineNumber: 50 },
      { type: 'Delete', text: '-old51', oldLineNumber: 51, newLineNumber: null },
      { type: 'Add', text: '+new51', oldLineNumber: null, newLineNumber: 51 },
      { type: 'Context', text: ' line 52', oldLineNumber: 52, newLineNumber: 52 }
    ]
  };
  setUrl('');
  const { reportEl, renderer } = makeRenderer(makeReport({ text: big, hunks: [bigHunk] }));
  renderer.renderReport();
  buttonByText(reportEl, 'more lines above').click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, CONTEXT_STEP, 'one step is revealed');

  const partialMore = buttonByText(reportEl, 'more lines above');
  const partialHide = buttonByText(reportEl, 'Hide revealed context above');
  assert.ok(partialMore, 'more stays available while partially expanded');
  assert.ok(partialHide, 'hide is offered at a partial expansion');
  assert.notEqual(partialMore.id, partialHide.id, 'each action keeps a unique id');
  assert.equal(partialMore.getAttribute('aria-expanded'), 'true');
  assert.equal(partialHide.getAttribute('aria-expanded'), 'true');

  partialHide.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'hide is reversible from a partial expansion');
  assert.ok(buttonByText(reportEl, 'more lines above'), 'control returns to the expand state');
  pass('partial-expansion-is-reversible');
}

{
  // Gap larger than MAX_CONTEXT_LINES: the renderer must stop at the cap.
  const capText = Array.from({ length: 300 }, (_, i) => `line ${i + 1}`);
  capText[250] = 'new251';
  const capHunk = {
    header: { oldStartLine: 250, oldLineCount: 3, newStartLine: 250, newLineCount: 3 },
    lines: [
      { type: 'Context', text: ' line 250', oldLineNumber: 250, newLineNumber: 250 },
      { type: 'Delete', text: '-old251', oldLineNumber: 251, newLineNumber: null },
      { type: 'Add', text: '+new251', oldLineNumber: null, newLineNumber: 251 },
      { type: 'Context', text: ' line 252', oldLineNumber: 252, newLineNumber: 252 }
    ]
  };
  setUrl('');
  globalThis.__lastFocused = null;
  const { reportEl, renderer } = makeRenderer(makeReport({ text: capText, hunks: [capHunk] }));
  renderer.renderReport();
  let clicks = 0;
  while (buttonByText(reportEl, 'more lines above') && clicks < 30) {
    buttonByText(reportEl, 'more lines above').click();
    clicks += 1;
  }
  assert.equal(clicks, Math.ceil(MAX_CONTEXT_LINES / CONTEXT_STEP), 'expansion stops at the renderer cap');
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, MAX_CONTEXT_LINES, 'never more than MAX_CONTEXT_LINES rows');
  assert.equal(buttonByText(reportEl, 'more lines above'), undefined, 'more disappears at the cap');
  const hideAtCap = buttonByText(reportEl, 'Hide revealed context above');
  assert.ok(hideAtCap, 'hide stays available at the cap');
  assert.equal(hideAtCap.getAttribute('aria-expanded'), 'true');
  assert.equal(globalThis.__lastFocused?.id, hideAtCap.id, 'focus lands on hide when expansion reaches the cap');
  assert.equal(changedRows(reportEl).length, 2, 'cap never affects changed rows');
  hideAtCap.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'hide is reversible from the cap');
  const afterCapHide = buttonByText(reportEl, 'more lines above');
  assert.ok(afterCapHide);
  assert.equal(globalThis.__lastFocused?.id, afterCapHide.id, 'focus returns to more after hiding from the cap');
  pass('max-context-lines-cap-and-focus');
}

{
  // Zero-context single-probe file: side is unproven, so no control is offered.
  setUrl('');
  const singleProbeHunk = {
    header: { oldStartLine: 2, oldLineCount: 0, newStartLine: 2, newLineCount: 1 },
    lines: [{ type: 'Add', text: '+b', oldLineNumber: null, newLineNumber: 2 }]
  };
  const { reportEl, renderer } = makeRenderer(makeReport({ text: ['a', 'b', 'c'], hunks: [singleProbeHunk] }));
  renderer.renderReport();
  assert.equal(buttons(reportEl).filter(node => /more lines|Hide revealed context/.test(node.textContent)).length, 0, 'unproven side renders no context control');
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0);
  pass('zero-context-single-probe-render');
}

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();

  const fileTitle = nodesWithClass(reportEl, 'diff-file-title')[0];
  assert.equal(fileTitle.getAttribute('aria-expanded'), 'true', 'file toggle exposes its expanded state');
  fileTitle.click();
  const collapsedTitle = nodesWithClass(reportEl, 'diff-file-title')[0];
  assert.equal(collapsedTitle.getAttribute('aria-expanded'), 'false', 'file toggle updates its state');
  assert.equal(nodesWithClass(reportEl, 'diff-body-wrap').some(node => node.classList.contains('collapsed')), true, 'file collapse still works');
  collapsedTitle.click();

  const hunkBar = buttons(reportEl).find(node => String(node.className).includes('diff-hunk-bar'));
  assert.equal(hunkBar.getAttribute('aria-expanded'), 'true');
  assert.match(hunkBar.getAttribute('aria-label'), /^Hunk @@ -10,3 \+10,3 @@ in src\/A\.java$/);
  hunkBar.click();
  assert.equal(hunkBar.getAttribute('aria-expanded'), 'false', 'hunk collapse exposes its state');
  assert.equal(nodesWithClass(reportEl, 'diff-body').some(node => node.classList.contains('collapsed')), true, 'hunk collapse still works');
  pass('accessible-states-and-collapse');
}

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'more lines above').click();
  assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0);

  buttonByText(reportEl, 'Beta component').click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'selection change clears revealed context');

  buttonByText(reportEl, 'Alpha component').click();
  buttonByText(reportEl, 'more lines above').click();
  assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0);
  buttonByText(reportEl, 'Show all changes').click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'All clears revealed context');
  pass('stale-context-cleanup');
}

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer(makeReport({ withNode: true }));
  renderer.renderReport();
  buttonByText(reportEl, 'more lines above').click();
  assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0);
  const fileTreeItem = nodesWithClass(reportEl, 'file-tree-item')[0];
  assert.ok(fileTreeItem, 'file-tree item renders');
  fileTreeItem.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'file-tree selection clears revealed context');

  buttonByText(reportEl, 'more lines above').click();
  assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0);
  buttonByText(reportEl, 'Alpha component').click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'component selection clears revealed context');
  buttonByText(reportEl, 'more lines above').click();
  assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0);
  const nodeJump = nodesWithClass(reportEl, 'node-jump')[0];
  assert.ok(nodeJump, 'node selection control renders for a selected component');
  nodeJump.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'node selection clears revealed context');
  pass('stale-cleanup-file-tree-and-node');
}

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'more lines above').click();
  const revealedBeforeCollapse = nodesWithClass(reportEl, 'diff-expanded-context').length;
  assert.ok(revealedBeforeCollapse > 0);
  const hunkBar = buttons(reportEl).find(node => String(node.className).includes('diff-hunk-bar'));
  hunkBar.click();
  assert.equal(hunkBar.getAttribute('aria-expanded'), 'false');
  const hunkBody = nodesWithClass(reportEl, 'diff-body')[0];
  assert.ok(hunkBody.classList.contains('collapsed'), 'hunk collapse hides the expanded body');
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, revealedBeforeCollapse, 'revealed rows survive a hunk collapse');
  hunkBar.click();
  assert.equal(hunkBar.getAttribute('aria-expanded'), 'true');
  assert.ok(!hunkBody.classList.contains('collapsed'));
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, revealedBeforeCollapse, 're-expanding keeps the revealed context');
  pass('hunk-collapse-while-expanded');
}

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'Split').click();
  const panes = [nodesWithClass(reportEl, 'diff-side-old')[0], nodesWithClass(reportEl, 'diff-side-new')[0]];
  assert.ok(panes[0] && panes[1], 'split panes render');

  const aboveToggle = buttonByText(reportEl, 'more lines above');
  assert.ok(aboveToggle, 'context control exists in split mode too');
  aboveToggle.click();

  const left = nodesWithClass(reportEl, 'diff-side-old')[0];
  const right = nodesWithClass(reportEl, 'diff-side-new')[0];
  const leftRows = nodesWithClass(left, 'diff-line');
  const rightRows = nodesWithClass(right, 'diff-line');
  assert.equal(leftRows.length, rightRows.length, 'split panes keep stable row correspondence');
  assert.equal(nodesWithClass(left, 'diff-split-segment').length, nodesWithClass(right, 'diff-split-segment').length, 'both panes carry the same segments');
  const rightExpanded = rightRows.findIndex(child => String(child.className).includes('diff-expanded-context'));
  assert.ok(rightExpanded >= 0, 'after-side context appears on the new pane');
  assert.ok(String(leftRows[rightExpanded].className).includes('diff-empty'), 'old pane holds an empty cell at the same row');

  const splitRegion = nodesWithClass(reportEl, 'diff-context-region-above')[0];
  assert.ok(splitRegion, 'split revealed rows have a labelled region boundary');
  assert.equal(splitRegion.id, contextRegionId(0, 0, 'above'), 'split region carries the control target id');
  assert.equal(splitRegion.getAttribute('role'), 'group');
  assert.equal(splitRegion.getAttribute('aria-label'), 'Revealed context above in src/A.java');
  const expandedAbove = buttonByText(reportEl, 'Hide revealed context above');
  assert.equal(expandedAbove.getAttribute('aria-controls'), splitRegion.id);
  assert.equal(expandedAbove.getAttribute('aria-expanded'), 'true', 'split control exposes the expanded state');

  const unifiedToggle = expandedAbove;
  assert.equal(unifiedToggle.getAttribute('aria-expanded'), 'true', 'split hide control exposes the same state as unified');
  unifiedToggle.click();
  assert.equal(nodesWithClass(reportEl, 'diff-expanded-context').length, 0, 'split hide removes the revealed rows');
  assert.equal(nodesWithClass(reportEl, 'diff-context-region-above').length, 0, 'split hide removes the region boundary too');
  const splitMore = buttonByText(reportEl, 'more lines above');
  assert.equal(splitMore.getAttribute('aria-expanded'), 'false');
  assert.ok(!splitMore.getAttribute('aria-controls'), 'split control drops the reference with the region');
  pass('split-consistency-and-row-correspondence');
}

{
  setUrl('');
  globalThis.window = { innerWidth: 390, addEventListener() {} };
  try {
    const { reportEl, renderer } = makeRenderer();
    renderer.renderReport();
    assert.ok(nodesWithClass(reportEl, 'report-workspace-mobile').length === 1, 'narrow layout is active');
    const toggle = buttonByText(reportEl, 'more lines above');
    assert.ok(toggle, 'context control remains available on a narrow viewport');
    toggle.click();
    assert.ok(nodesWithClass(reportEl, 'diff-expanded-context').length > 0, 'context expansion works on a narrow viewport');
  } finally {
    delete globalThis.window;
  }
  assert.match(viewerCss, /@media \(max-width: 768px\) \{[\s\S]*\.diff-context-toggle\s*\{[\s\S]*?min-height:\s*44px/, 'narrow CSS keeps context controls tappable');
  pass('narrow-viewport');
}

console.log(`PASS test-viewer-context.mjs (${checks} named checks)`);
