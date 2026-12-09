import assert from 'node:assert/strict';

class FakeText {
  constructor(value) { this.nodeType = 3; this.textContent = value; }
}

class FakeElement {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.tagNameLower = tag.toLowerCase();
    this.className = '';
    this.id = '';
    this.children = [];
    this.value = '';
    this.disabled = false;
    this.listeners = {};
    this.dataset = {};
    const element = this;
    this.classList = {
      _tokens: new Set(),
      sync() { element.className = [...this._tokens].join(' ').trim(); },
      add(...tokens) { tokens.forEach(token => this._tokens.add(token)); this.sync(); },
      remove(...tokens) { tokens.forEach(token => this._tokens.delete(token)); this.sync(); },
      toggle(token, force) {
        if (force === false) this.remove(token);
        else if (force === true) this.add(token);
        else if (this._tokens.has(token)) this.remove(token);
        else this.add(token);
      }
    };
  }
  append(...children) {
    for (const child of children) {
      this.children.push(typeof child === 'string' ? new FakeText(child) : child);
    }
  }
  replaceChildren() {
    this.children = [];
  }
  addEventListener(type, handler) {
    this.listeners[type] = handler;
  }
  setAttribute() {}
  set textContent(value) {
    this.children = [new FakeText(String(value))];
  }
  get textContent() {
    return this.children.map(child => child.textContent ?? '').join('');
  }
}

function collectText(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.textContent ?? '';
  return (node.children || []).map(collectText).join('');
}

const root = new FakeElement('div');
root.id = 'app';

globalThis.document = {
  createElement: tag => new FakeElement(tag),
  createTextNode: value => new FakeText(value),
  getElementById: id => (id === 'app' ? root : null)
};
globalThis.confirm = () => false;
globalThis.fetch = async url => ({
  ok: true,
  status: 200,
  headers: { get: () => null },
  json: async () => {
    const match = String(url).match(/repos\/([^/]+)%2F([^/?]+)/) || String(url).match(/repos\/([^/]+)\/([^/?]+)/);
    const fullName = match ? `${decodeURIComponent(match[1])}/${decodeURIComponent(match[2])}` : 'etbrem/tmptest';
    return {
      full_name: fullName,
      default_branch: 'main',
      id: 1,
      owner: { login: fullName.split('/')[0] },
      name: fullName.split('/')[1]
    };
  }
});

const { startViewer } = await import('./viewer.js');

startViewer('compose-token', { root, userLogin: 'auditor' });

function walk(node, visit) {
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

function findAll(node, predicate) {
  const matches = [];
  walk(node, candidate => {
    if (predicate(candidate)) matches.push(candidate);
  });
  return matches;
}

const tabs = findAll(root, node => node.tagName === 'BUTTON' && String(node.className || '').includes('mode-tab'));
assert.equal(tabs.length, 3, 'shell exposes three mode tabs');

const panels = findAll(root, node => String(node.className || '').includes('mode-panel'));
assert.ok(panels.length >= 3, 'shell renders mode panels');

const loadTab = tabs.find(tab => collectText(tab).includes('Load report'));
loadTab.listeners.click();
const visiblePanels = panels.filter(panel => !String(panel.className || '').includes('hidden'));
assert.equal(visiblePanels.length, 1, 'only one mode panel visible after tab change');
assert.match(collectText(visiblePanels[0]), /Load report/, 'load panel content is active');

const installTab = tabs.find(tab => collectText(tab).includes('Install'));
installTab.listeners.click();
const installPanel = panels.find(panel => collectText(panel).includes('Install to repository'));
const repoSelects = findAll(installPanel, node => String(node.className || '').includes('repo-select'));
assert.ok(repoSelects.length >= 1, 'install panel includes repository selector');
repoSelects[0].value = 'etbrem/tmptest2';
repoSelects[0].listeners.change();

const status = findAll(root, node => String(node.className || '').includes('message'))[0];
assert.match(collectText(status), /Analyze again/, 'install repository change invalidates prior analysis');

const runTab = tabs.find(tab => collectText(tab).includes('Run Diffmagic'));
runTab.listeners.click();
const runPanel = panels.find(panel => collectText(panel).includes('Dispatch workflow'));
assert.ok(runPanel, 'run panel contains dispatch controls');
const dispatchButtons = findAll(runPanel, node => node.tagName === 'BUTTON' && collectText(node).includes('Dispatch workflow'));
assert.equal(dispatchButtons[0].disabled, false, 'dispatch control starts enabled without active session');

console.log('PASS test-viewer-shell-compose.mjs');