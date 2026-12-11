import { el, button } from './viewer-dom.mjs';
import { icon } from './viewer-icons.mjs';

export function splitFilePath(path) {
  const i = path.lastIndexOf('/');
  if (i === -1) return { name: path, dir: '' };
  return { name: path.slice(i + 1), dir: path.slice(0, i + 1) };
}

export function shortSha(sha) {
  return typeof sha === 'string' && sha.length >= 12 ? sha.slice(0, 12) : sha || '';
}

export function fileDiffStats(file) {
  let add = 0;
  let del = 0;
  for (const hunk of file.diff?.hunks || []) {
    for (const line of hunk.lines || []) {
      if (line.type === 'Add') add += 1;
      else if (line.type === 'Delete') del += 1;
    }
  }
  return { add, del };
}

export function iconButton(iconName, { label, className = 'button icon-button', onClick, toggle = false, pressed = false } = {}) {
  const node = button('', className, onClick, toggle ? { toggle: true, pressed } : {});
  node.append(icon(iconName));
  node.setAttribute('aria-label', label);
  node.title = label;
  return node;
}

export function segmentedControl(options, current, onPick) {
  const wrap = el('div', 'segmented-control');
  wrap.setAttribute('role', 'group');
  for (const opt of options) {
    const active = current === opt.id;
    const seg = button(opt.label, `segmented-option${active ? ' active' : ''}`, () => onPick(opt.id));
    seg.type = 'button';
    seg.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (opt.title) seg.title = opt.title;
    wrap.append(seg);
  }
  return wrap;
}

export function statChip(value, label) {
  const chip = el('span', 'stat-chip');
  chip.append(el('strong', '', String(value)), el('span', '', ` ${label}`));
  return chip;
}