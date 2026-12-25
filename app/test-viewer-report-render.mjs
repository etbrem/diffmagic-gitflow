import assert from 'node:assert/strict';

class FakeText {
  constructor(value) { this.nodeType = 3; this.textContent = value; }
}
class FakeElement {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.children = [];
    this.classList = {
      _tokens: new Set(),
      add(...t) { t.forEach(x => this._tokens.add(x)); },
      remove(...t) { t.forEach(x => this._tokens.delete(x)); },
      toggle(t, on) { on === false ? this.remove(t) : this.add(t); }
    };
    this.listeners = {};
    this.attributes = {};
    this.value = '';
    this.selectionStart = 0;
    this.selectionEnd = 0;
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  append(...children) {
    for (const child of children) {
      this.children.push(typeof child === 'string' ? new FakeText(child) : child);
    }
  }
  replaceChildren() { this.children = []; }
  addEventListener(type, handler) { this.listeners[type] = handler; }
  focus() { document.activeElement = this; }
  blur() { if (document.activeElement === this) document.activeElement = null; }
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  get isConnected() { return true; }
  get textContent() {
    return (this.children || []).map(child => child.textContent ?? '').join('');
  }
  set textContent(value) {
    this.children = [new FakeText(String(value))];
  }
}

class FakeSvg {
  constructor() {
    this.attributes = {};
    this.children = [];
    this.classList = { add() {}, remove() {} };
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  append(...c) { this.children.push(...c); }
}
globalThis.document = {
  activeElement: null,
  createElement: tag => new FakeElement(tag),
  createElementNS(_ns, tag) {
    if (tag === 'svg' || tag === 'path') return new FakeSvg();
    return new FakeElement(tag);
  },
  createTextNode: value => new FakeText(value)
};

const { createReportRenderer } = await import('./viewer-report.mjs');

function collectText(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.textContent ?? '';
  return (node.children || []).map(collectText).join('');
}

function findButtons(root) {
  const out = [];
  const walk = node => {
    if (node?.tagName === 'BUTTON') out.push(node);
    for (const child of node.children || []) walk(child);
  };
  walk(root);
  return out;
}

function findInputs(root) {
  const out = [];
  const walk = node => {
    if (node?.tagName === 'INPUT') out.push(node);
    for (const child of node.children || []) walk(child);
  };
  walk(root);
  return out;
}

const repository = { full_name: 'acme/demo', owner: { login: 'acme' }, name: 'demo' };
const populatedReport = {
  manifest: {
    input_references: {
      source_repository: 'acme/demo',
      before_sha: 'a'.repeat(40),
      after_sha: 'b'.repeat(40),
      statistics: { changed_paths: 1 }
    },
    artifact_name: 'demo-artifact'
  },
  metadata: { name: 'demo-artifact' },
  components: [{
    ref: 'cmp-000001',
    name: 'DemoType.run',
    kind: 'add',
    changeLabel: 'Addition',
    changeCount: 1,
    locations: [{ file: 'src/Demo.java', side: 'after', startLine: 10, endLine: 12 }],
    nodes: [{ kind: 'Addition', type: 'method', position: '10:1-10:8', file: 'src/Demo.java' }]
  }],
  files: [{
    path: 'src/Demo.java',
    diff: {
      hunks: [{
        lines: [{ type: 'add', text: '+void run() {}', newLineNumber: 10, oldLineNumber: null }]
      }]
    }
  }],
  provenance: 'toolchain',
  patch: 'diff --git a/src/Demo.java'
};

const emptyReport = {
  ...populatedReport,
  components: [],
  files: [],
  manifest: {
    ...populatedReport.manifest,
    input_references: { ...populatedReport.manifest.input_references, statistics: { changed_paths: 0 } }
  }
};

let fetchCalls = 0;
let releaseSlowFetch;
const slowFetchGate = new Promise(resolve => { releaseSlowFetch = resolve; });

function makeRenderer(reportData) {
  const reportEl = new FakeElement('section');
  const renderer = createReportRenderer({
    reportEl,
    getContext: () => ({ current: { repository, run: { id: 99 }, report: reportData } }),
    sourceCache: new Map(),
    client: {
      async api(path) {
        fetchCalls += 1;
        if (fetchCalls === 1) {
          await slowFetchGate;
          return {
            ok: true,
            status: 200,
            json: async () => ({ encoding: 'base64', content: Buffer.from('stale source').toString('base64'), size: 12 })
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ encoding: 'base64', content: Buffer.from('fresh source').toString('base64'), size: 12 })
        };
      }
    }
  });
  return { reportEl, renderer };
}

{
  const { reportEl, renderer } = makeRenderer(emptyReport);
  renderer.renderReport();
  const rendered = collectText(reportEl);
  assert.match(rendered, /no semantic components/i, 'zero-component report shows guidance');
  assert.match(rendered, /No changed paths/i, 'zero-file report shows explicit empty state');
  console.log('PASS empty-report-composition');
}

{
  const { reportEl, renderer } = makeRenderer(populatedReport);
  renderer.renderReport();
  const rendered = collectText(reportEl);
  assert.match(rendered, /DemoType\.run/, 'populated report lists semantic component');
  assert.match(rendered, /Additions/, 'component group rendered');
  const miscButton = findButtons(reportEl).find(btn => collectText(btn).includes('Miscellaneous'));
  assert.ok(miscButton, 'misc filter control exists');
  miscButton.listeners.click({ currentTarget: miscButton });
  assert.match(collectText(reportEl), /Miscellaneous \/ unassigned/, 'misc selection updates heading');
  const allButton = findButtons(reportEl).find(btn => collectText(btn).startsWith('Show all changes'));
  allButton.listeners.click({ currentTarget: allButton });
  assert.match(collectText(reportEl), /All changes/, 'all-changes selection updates detail heading');
  const componentButton = findButtons(reportEl).find(btn => collectText(btn).includes('DemoType.run'));
  componentButton.listeners.click({ currentTarget: componentButton });
  const activeChoices = findButtons(reportEl).filter(
    btn => btn.className.includes('component-choice') && btn.className.includes('active')
  );
  assert.equal(activeChoices.length, 1, 'exactly one sidebar choice is active after component selection');
  const allButtonAgain = findButtons(reportEl).find(btn => collectText(btn).startsWith('Show all changes'));
  allButtonAgain.listeners.click({ currentTarget: allButtonAgain });
  const activeAfterAll = findButtons(reportEl).filter(
    btn => btn.className.includes('component-choice') && btn.className.includes('active')
  );
  assert.equal(activeAfterAll.length, 1, 'show all leaves only the all-changes control active');
  assert.ok(collectText(activeAfterAll[0]).startsWith('Show all changes'), 'all-changes control remains the active choice');
  console.log('PASS populated-report-filters');
}

{
  fetchCalls = 0;
  const { reportEl, renderer } = makeRenderer(populatedReport);
  renderer.renderReport();
  const componentButton = findButtons(reportEl).find(btn => collectText(btn).includes('DemoType.run'));
  assert.ok(componentButton, 'component choice rendered');
  componentButton.listeners.click({ currentTarget: componentButton });
  renderer.renderReport();
  const allButtonAfter = findButtons(reportEl).find(btn => collectText(btn).startsWith('Show all changes'));
  allButtonAfter.listeners.click();
  renderer.renderReport();
  releaseSlowFetch();
  await new Promise(resolve => setTimeout(resolve, 20));
  const sourceText = collectText(reportEl);
  assert.equal(sourceText.includes('stale source'), false, 'superseded source fetch does not paint stale text');
  console.log('PASS source-fetch-supersession');
}

{
  const { reportEl, renderer } = makeRenderer(populatedReport);
  renderer.renderReport();
  const findFilter = () =>
    findInputs(reportEl).find(input => String(input.placeholder || '').includes('Filter'));
  const filter = findFilter();
  assert.ok(filter, 'component filter input is rendered');
  filter.focus();
  filter.value = 'Demo';
  filter.setSelectionRange(4, 4);
  filter.listeners.input();
  assert.equal(findFilter(), filter, 'filter input element survives the repaint');
  assert.equal(document.activeElement, filter, 'filter keeps focus after typing');
  assert.equal(filter.selectionStart, 4, 'caret start preserved after typing');
  assert.equal(filter.selectionEnd, 4, 'caret end preserved after typing');
  assert.match(collectText(reportEl), /DemoType\.run/, 'matching component stays listed');
  filter.value = 'zzz';
  filter.setSelectionRange(3, 3);
  filter.listeners.input();
  assert.equal(document.activeElement, filter, 'filter keeps focus when nothing matches');
  assert.doesNotMatch(collectText(reportEl), /DemoType\.run/, 'non-matching component is filtered out');
  filter.value = '';
  filter.setSelectionRange(0, 0);
  filter.listeners.input();
  assert.match(collectText(reportEl), /DemoType\.run/, 'clearing the filter restores all components');
  console.log('PASS component-filter-focus');
}

console.log('PASS test-viewer-report-render.mjs');