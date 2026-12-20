import assert from 'node:assert/strict';
import {
  buildDiagnosticsIndex,
  buildOwnershipIndex
} from './viewer-semantics.mjs';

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
  replaceChildren(...children) {
    this.children = [];
    this.append(...children);
  }
  addEventListener(type, handler) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(handler);
  }
  click() { for (const handler of this.listeners.click || []) handler({ currentTarget: this }); }
  blur() {}
  focus() {}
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
  createTextNode: value => new FakeText(value)
};

const { createReportRenderer } = await import('./viewer-report.mjs');

// ---------------------------------------------------------------- fixtures

const SOURCE = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].join('\n');

const alphaLocations = [
  { side: 'before', file: 'src/A.java', startLine: 3, startColumn: 1, endLine: 4, endColumn: 2 },
  { side: 'after', file: 'src/A.java', startLine: 5, startColumn: 1, endLine: 6, endColumn: 2 },
  { side: 'after', file: 'src/B.java', startLine: 6, startColumn: 1, endLine: 6, endColumn: 2 }
];
const betaLocations = [
  { side: 'after', file: 'src/A.java', startLine: 6, startColumn: 1, endLine: 6, endColumn: 2 },
  { side: 'before', file: 'src/B.java', startLine: 7, startColumn: 1, endLine: 8, endColumn: 2 }
];
const diagnostics = [
  { reason: 'malformed-position', file: 'src/A.java', side: 'after', position: '0:1-2' }
];

const fileA = {
  path: 'src/A.java',
  diff: {
    hunks: [{
      lines: [
        { type: 'Delete', text: 'old3', oldLineNumber: 3, newLineNumber: null },
        { type: 'Add', text: 'new5', oldLineNumber: null, newLineNumber: 5 },
        { type: 'Add', text: 'new6', oldLineNumber: null, newLineNumber: 6 },
        { type: 'Context', text: 'ctx4', oldLineNumber: 4, newLineNumber: 4 },
        { type: 'Add', text: 'new20', oldLineNumber: null, newLineNumber: 20 },
        { type: 'Add', text: 'new50', oldLineNumber: null, newLineNumber: 50 }
      ]
    }]
  }
};
const fileB = {
  path: 'src/B.java',
  diff: {
    hunks: [{
      lines: [
        { type: 'Add', text: 'b6', oldLineNumber: null, newLineNumber: 6 },
        { type: 'Delete', text: 'b7', oldLineNumber: 7, newLineNumber: null },
        { type: 'Add', text: 'b50', oldLineNumber: null, newLineNumber: 50 }
      ]
    }]
  }
};

function makeReport() {
  const components = [
    {
      ref: 'cmp-000001',
      name: 'Alpha component',
      kind: 'modify',
      changeLabel: 'Modification',
      changeCount: 2,
      locations: alphaLocations.map(location => ({ ...location })),
      diagnostics: [],
      nodes: [
        { kind: 'Addition', type: 'method', file: 'src/A.java', position: '5:1-5:8' },
        { kind: 'Modification', type: 'type', file: 'src/A.java', position: '9:1-9:4' }
      ],
      nodeTargets: [
        {
          kind: 'Addition', type: 'method', file: 'src/A.java', position: '5:1-5:8',
          locations: [{ side: 'after', file: 'src/A.java', startLine: 5, startColumn: 1, endLine: 5, endColumn: 8 }],
          diagnostics: []
        },
        {
          kind: 'Modification', type: 'type', file: 'src/A.java', position: '9:1-9:4',
          locations: [],
          diagnostics: [{ reason: 'ambiguous-side', file: 'src/A.java', position: '9:1-9:4', side: null }]
        }
      ]
    },
    {
      ref: 'cmp-000002',
      name: 'Beta component',
      kind: 'add',
      changeLabel: 'Addition',
      changeCount: 1,
      locations: betaLocations.map(location => ({ ...location })),
      diagnostics: [],
      nodes: [],
      nodeTargets: []
    }
  ];
  const allLocations = [...alphaLocations, ...betaLocations];
  return {
    manifest: {
      artifact_name: 'demo-artifact',
      input_references: {
        source_repository: 'acme/demo',
        before_sha: 'a'.repeat(40),
        after_sha: 'b'.repeat(40),
        statistics: { changed_paths: 2 }
      }
    },
    metadata: { name: 'demo-artifact' },
    components,
    files: [fileA, fileB],
    allComponentLines: new Map(),
    semantic: {
      locations: allLocations,
      diagnostics,
      ownership: buildOwnershipIndex(allLocations),
      diagnosticsIndex: buildDiagnosticsIndex(diagnostics)
    },
    provenance: 'toolchain',
    patch: 'diff --git a/src/A.java b/src/A.java'
  };
}

const repository = { full_name: 'acme/demo', owner: { login: 'acme' }, name: 'demo' };

function setUrl(search = '') {
  const writes = [];
  globalThis.location = { search, pathname: '/viewer', hash: '' };
  globalThis.history = {
    replaceState(_state, _title, url) { writes.push(url); }
  };
  return writes;
}

function makeRenderer(reportData = makeReport()) {
  const reportEl = new FakeElement('section');
  const renderer = createReportRenderer({
    reportEl,
    getContext: () => ({ current: { repository, run: { id: 7 }, report: reportData } }),
    sourceCache: new Map(),
    client: {
      async api() {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            encoding: 'base64',
            content: Buffer.from(SOURCE).toString('base64'),
            size: SOURCE.length
          })
        };
      }
    }
  });
  return { reportEl, renderer };
}

// ----------------------------------------------------------------- helpers

function walk(root, visit) {
  visit(root);
  for (const child of root.children || []) {
    if (child?.nodeType === 1) walk(child, visit);
  }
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

function rowByText(root, text) {
  return nodesWithClass(root, 'diff-line').find(node => node.textContent.includes(text));
}

function classToken(node, prefix) {
  return [...String(node.className || '').split(/\s+/)].find(token => token.startsWith(prefix)) || '';
}

function renderedRows(root) {
  return nodesWithClass(root, 'diff-line').filter(node => !String(node.className).includes('diff-empty'));
}

let checks = 0;

// -------------------------------------------------------------- component switch

{
  const writes = setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();

  const alpha = buttonByText(reportEl, 'Alpha component');
  assert.ok(alpha, 'Alpha component is listed');
  alpha.click();
  assert.equal(rowByText(reportEl, 'new5')?.classList.contains('diff-selected'), true, 'Alpha range is highlighted');
  assert.equal(rowByText(reportEl, 'old3')?.classList.contains('diff-selected'), true, 'before-side range is highlighted');
  assert.equal(nodesWithClass(reportEl, 'diff-file').length, 2, 'component selection keeps every file rendered');

  const beta = buttonByText(reportEl, 'Beta component');
  beta.click();
  assert.equal(rowByText(reportEl, 'new5')?.classList.contains('diff-selected'), false, 'old component highlight is gone');
  assert.equal(rowByText(reportEl, 'new5')?.classList.contains('diff-other-component'), true, 'unrelated line is dimmed, not removed');
  assert.equal(rowByText(reportEl, 'b7')?.classList.contains('diff-selected'), true, 'Beta before-side line is highlighted');
  assert.ok(writes.some(url => url.includes('component=cmp-000002')), 'deep-link state follows the selection');
  buttonByText(reportEl, 'Show all changes').click();
  const allRows = renderedRows(reportEl);
  assert.ok(allRows.every(row => row.classList.contains('diff-all') || row.classList.contains('diff-context')), 'All after a component is the complete unfiltered diff');
  assert.equal(nodesWithClass(reportEl, 'diff-file').length, 2, 'All keeps every file');
  console.log('PASS component-switching-and-stale-cleanup');
  checks += 1;
}

// --------------------------------------------------------------- overlap ranges

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'Alpha component').click();
  assert.equal(rowByText(reportEl, 'new6')?.classList.contains('diff-selected'), true, 'overlap line belongs to Alpha');
  buttonByText(reportEl, 'Beta component').click();
  assert.equal(rowByText(reportEl, 'new6')?.classList.contains('diff-selected'), true, 'overlap line belongs to Beta too');
  buttonByText(reportEl, 'Miscellaneous').click();
  assert.equal(rowByText(reportEl, 'new6')?.classList.contains('diff-other-component'), true, 'overlap is not Miscellaneous');
  checks += 1;
  console.log('PASS overlap-ranges');
}

// ------------------------------------------------------- All / Miscellaneous invariants

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'Show all changes').click();
  const allRows = renderedRows(reportEl);
  assert.ok(allRows.length >= 7, 'All renders every changed row');
  assert.ok(allRows.every(row => row.classList.contains('diff-all') || row.classList.contains('diff-context')), 'All has no semantic filter');
  assert.equal(nodesWithClass(reportEl, 'diff-misc').length, 0, 'All never marks Miscellaneous');

  buttonByText(reportEl, 'Miscellaneous').click();
  assert.match(reportEl.textContent, /changed line\(s\) are unassigned/, 'Miscellaneous explains its classification');
  const misc = rowByText(reportEl, 'b50');
  const unassigned = rowByText(reportEl, 'new20');
  assert.equal(misc?.classList.contains('diff-misc'), true, 'unclaimed line is Miscellaneous');
  assert.equal(unassigned?.classList.contains('diff-unassigned'), true, 'diagnosed line is unassigned, not Miscellaneous');
  assert.equal(unassigned?.classList.contains('diff-misc'), false, 'unassigned is visually distinct from Miscellaneous');
  assert.equal(nodesWithClass(reportEl, 'diff-selected').length, 0, 'Miscellaneous never highlights a component');
  checks += 1;
  console.log('PASS all-miscellaneous-invariants');
}

// ------------------------------------------------ added/deleted sides, unified/split

{
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'Alpha component').click();
  const unified = new Map(renderedRows(reportEl).map(row => [row.textContent.replace(/^\d+/, ''), classToken(row, 'diff-')]));
  const splitButton = buttonByText(reportEl, 'Split');
  assert.ok(splitButton, 'split control exists');
  splitButton.click();
  const splitRows = renderedRows(reportEl);
  assert.ok(splitRows.some(row => row.classList.contains('diff-delete')), 'split renders the old side');
  assert.ok(splitRows.some(row => row.classList.contains('diff-add')), 'split renders the new side');
  for (const row of splitRows) {
    const key = row.textContent.replace(/^\d+/, '');
    if (!unified.has(key)) continue;
    assert.equal(classToken(row, 'diff-'), unified.get(key), `unified/split classification agrees for ${key}`);
  }
  const deleteRow = rowByText(reportEl, 'old3');
  const addRow = rowByText(reportEl, 'new5');
  assert.equal(deleteRow?.classList.contains('diff-selected'), true, 'split old side uses the before range');
  assert.equal(addRow?.classList.contains('diff-selected'), true, 'split new side uses the after range');
  checks += 1;
  console.log('PASS added-deleted-sides-and-split-consistency');
}

// -------------------------------------------------------------- node navigation

await (async () => {
  setUrl('');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  buttonByText(reportEl, 'Alpha component').click();
  const nodeButton = buttonByText(reportEl, 'Addition: method');
  assert.ok(nodeButton, 'node row is actionable');
  nodeButton.click();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(nodesWithClass(reportEl, 'node-row').some(row => row.classList.contains('active')), true, 'node is active');
  assert.match(reportEl.textContent, /Filtered to src\/A\.java/, 'node navigation applies a reversible file filter');
  assert.ok(reportEl.querySelector('.diff-jump-target'), 'node navigation marks the jump target');
  assert.ok(nodesWithClass(reportEl, 'diff-node-target').length > 0, 'node range is emphasized in the diff');
  assert.match(reportEl.textContent, /Node/, 'source panel switches to the node');
  assert.match(reportEl.textContent, /five/, 'node source excerpt is loaded');

  const modification = buttonByText(reportEl, 'Modification: type');
  assert.ok(modification, 'ambiguous node is listed');
  modification.click();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.match(reportEl.textContent, /No unambiguous source range for this node \(ambiguous-side/, 'ambiguous node explains itself instead of guessing');
  assert.equal(nodesWithClass(reportEl, 'diff-node-target').length, 0, 'ambiguous node leaves no stale emphasis');

  buttonByText(reportEl, 'Beta component').click();
  assert.equal(nodesWithClass(reportEl, 'diff-node-target').length, 0, 'switching component clears node emphasis');
  assert.equal(nodesWithClass(reportEl, 'node-row').some(row => row.classList.contains('active')), false, 'switching component clears node selection');
  checks += 1;
  console.log('PASS node-navigation-and-cleanup');
})();

// --------------------------------------------------------------- deep link state

{
  const writes = setUrl('?component=cmp-000001&file=src%2FA.java&line=5&view=split');
  const { reportEl, renderer } = makeRenderer();
  renderer.renderReport();
  const active = nodesWithClass(reportEl, 'component-choice').filter(node => node.classList.contains('active'));
  assert.ok(active.some(node => node.textContent.includes('Alpha component')), 'deep link selects the component');
  assert.match(reportEl.textContent, /Filtered to src\/A\.java/, 'deep link keeps the file filter');
  assert.ok(reportEl.querySelector('.diff-jump-target'), 'deep link keeps the line target');
  const params = new URLSearchParams(writes[writes.length - 1].split('?')[1]);
  assert.equal(params.get('component'), 'cmp-000001');
  assert.equal(params.get('file'), 'src/A.java');
  assert.equal(params.get('line'), '5');
  assert.equal(params.get('view'), 'split');
  checks += 1;
  console.log('PASS deep-link-state');
}

console.log(`PASS test-viewer-component-navigation.mjs (${checks} named checks)`);
