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
    this.listeners = {};
  }
  append(child) {
    this.children.push(typeof child === 'string' ? new FakeText(child) : child);
  }
  appendChild(child) { this.children.push(child); return child; }
  addEventListener(type, handler) { this.listeners[type] = handler; }
  set textContent(value) { this.children = [new FakeText(String(value))]; }
  get textContent() { return this.children.map(child => child.textContent ?? '').join(''); }
}
globalThis.document = {
  createElement: tag => new FakeElement(tag),
  createTextNode: value => new FakeText(value)
};

const { el, button } = await import('./viewer-dom.mjs');

const textOnly = el('p', 'copy', 'Plain text');
assert.equal(textOnly.textContent, 'Plain text', 'text-only arguments remain text');
assert.equal(textOnly.children.length, 1);

const first = new FakeElement('button');
const second = new FakeElement('select');
const third = new FakeElement('span');
const composed = el('div', 'actions', first, second, third);
assert.deepEqual(composed.children, [first, second, third], 'all DOM children are appended as nodes in order');
assert.equal(composed.textContent, '', 'DOM nodes are never stringified as text');
assert.equal(composed.textContent.includes('[object HTMLButtonElement]'), false);
assert.equal(composed.textContent.includes('[object HTMLSelectElement]'), false);

const mixed = el('div', 'mixed', 'before ', first, ' middle ', second, ' after');
assert.equal(mixed.children.length, 5, 'mixed text and node children are preserved');
assert.equal(mixed.children[0].textContent, 'before ');
assert.equal(mixed.children[1], first);
assert.equal(mixed.children[2].textContent, ' middle ');
assert.equal(mixed.children[3], second);
assert.equal(mixed.children[4].textContent, ' after');

const action = button('Run', 'button primary', () => {});
assert.equal(action.textContent, 'Run');
assert.equal(action.type, 'button');
assert.equal(typeof action.listeners.click, 'function');

assert.throws(() => el('div', '', { currentTarget: first }), /expected text or a DOM Node/);
console.log('PASS test-viewer-dom.mjs');
