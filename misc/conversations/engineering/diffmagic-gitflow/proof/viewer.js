import { LIMITS, readBodyBounded, unzip } from './zip-guard.mjs';
import {
  classifyDiffLine,
  collectComponentLines,
  getDiffFiles,
  projectComponents,
  sha256Hex,
  verifyArtifact
} from './viewer-core.mjs';

const API_DEFAULT = 'https://api.github.com';
const MAX_SOURCE_BYTES = 1024 * 1024;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(label, className, handler) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}

function safeRepo(value) {
  const parts = value.trim().split('/');
  if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_.-]{1,100}$/.test(part))) {
    throw new Error('Enter a repository as OWNER/REPOSITORY.');
  }
  return `${parts[0]}/${parts[1]}`;
}

function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function decodeBase64Utf8(value) {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function mergeRanges(locations) {
  const grouped = new Map();
  for (const loc of locations) {
    if (!loc.file) continue;
    const key = `${loc.file}\0${loc.side}`;
    const list = grouped.get(key) || [];
    list.push([loc.startLine, loc.endLine]);
    grouped.set(key, list);
  }
  const result = [];
  for (const [key, ranges] of grouped) {
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1] + 2) last[1] = Math.max(last[1], range[1]);
      else merged.push([...range]);
    }
    const [file, side] = key.split('\0');
    for (const [start, end] of merged) result.push({ file, side, start, end });
  }
  return result;
}

function makeCodeBlock(title, file, side, source, start, end) {
  const section = el('section', 'source-card');
  const header = el('div', 'source-card-header');
  header.append(el('strong', '', title), el('span', 'muted', `${file} · ${side} · ${start}–${end}`));
  section.append(header);
  const pre = el('pre', 'source-code');
  const lines = source.split(/\r?\n/);
  const from = Math.max(1, start - 3);
  const to = Math.min(lines.length, end + 3);
  for (let n = from; n <= to; n++) {
    const row = el('div', n >= start && n <= end ? 'source-line selected-source-line' : 'source-line');
    row.append(el('span', 'source-line-number', n), el('code', '', lines[n - 1] ?? ''));
    pre.append(row);
  }
  section.append(pre);
  return section;
}

export function startViewer(token, options = {}) {
  const root = options.root || document.getElementById('app');
  const apiBase = options.apiBase || API_DEFAULT;
  if (!root) throw new Error('Viewer root element is missing.');
  if (typeof token !== 'string' || !token) throw new Error('GitHub authorization is missing.');

  let activeToken = token;
  let current = null;
  let selected = 'all';
  const sourceCache = new Map();

  root.replaceChildren();
  const shell = el('div', 'viewer-shell');
  const top = el('header', 'viewer-topbar');
  const brand = el('div', 'viewer-brand');
  brand.append(el('strong', '', 'Diffmagic'), el('span', 'muted', options.userLogin ? `Signed in as @${options.userLogin} · Semantic report viewer` : 'Semantic report viewer'));
  const logout = button('Sign out', 'button secondary', () => {
    activeToken = '';
    current = null;
    sourceCache.clear();
    options.onSignOut?.();
  });
  top.append(brand, logout);

  const form = el('section', 'panel selector-panel');
  form.append(el('h1', '', 'Open a report'));
  form.append(el('p', 'muted', 'Enter a repository and the exact GitHub Actions run ID. The viewer only retrieves artifacts visible to your GitHub account.'));
  const fields = el('div', 'selector-fields');
  const repoLabel = el('label', 'field');
  repoLabel.append(el('span', '', 'Repository'), Object.assign(el('input'), { type: 'text', placeholder: 'OWNER/REPOSITORY', autocomplete: 'off', spellcheck: false, id: 'repo-input' }));