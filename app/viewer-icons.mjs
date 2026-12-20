/** Lucide (ISC) stroke icons — minimal vendored subset. See app/LIBRARIES.md */

const PATHS = {
  'chevron-left': 'm15 18-6-6 6-6',
  'chevron-right': 'm9 18 6-6-6-6',
  'chevron-down': 'm6 9 6 6 6-6',
  'chevron-up': 'm18 15-6-6-6 6',
  'panel-left': 'M9 3v18M3 9h6M13 9h7v12h-7',
  'panel-right': 'M15 3v18M21 9h-6M11 9H4v12h7',
  'columns-2': 'M9 3v18M15 3v18M3 3h18v18H3z',
  'rows-2': 'M3 9h18M3 15h18M3 3h18v18H3z',
  'wrap-text': 'M6 17h8M6 12h12M6 7h16M4 7v10',
  'maximize-2': 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
  file: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z',
  'file-code': 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z',
  'refresh-cw': 'M21 12a9 9 0 0 0-9-9M3 12a9 9 0 0 1 9-9M3 12h2M19 12h2',
  box: 'M21 8v13H3V8M12 22V2M3 8l9-5 9 5',
  method: 'M12 3v18M8 7h8M8 17h8',
  class: 'M4 7h16M4 12h10M4 17h16',
  field: 'M7 7h10M7 12h6M7 17h10',
  import: 'M12 3v12M8 11l4 4 4-4M4 21h16',
  misc: 'M12 9v4M12 17h.01'
};

export function icon(name, className = 'dm-icon') {
  const d = PATHS[name] || PATHS.box;
  const svg =
    typeof document !== 'undefined' && document.createElementNS
      ? document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      : { setAttribute() {}, classList: { add() {} }, appendChild() {} };
  if (svg.setAttribute) {
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    for (const token of className.split(/\s+/).filter(Boolean)) svg.classList.add(token);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    if (name === 'link') {
      const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p2.setAttribute('d', 'M14.11 10.89a5 5 0 0 0-7.07 0l-1.72 1.71');
      p2.setAttribute('fill', 'none');
      p2.setAttribute('stroke', 'currentColor');
      p2.setAttribute('stroke-width', '2');
      svg.append(path, p2);
    } else if (name === 'file-code') {
      const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p2.setAttribute('d', 'M10 12h4M10 16h4');
      p2.setAttribute('fill', 'none');
      p2.setAttribute('stroke', 'currentColor');
      p2.setAttribute('stroke-width', '2');
      svg.append(path, p2);
    } else if (name === 'refresh-cw') {
      path.setAttribute('d', 'M21 12a9 9 0 0 0-9-9M3 12a9 9 0 0 1 9-9');
      const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p2.setAttribute('d', 'M8 3 5 6l3 3M16 21l3-3-3-3');
      p2.setAttribute('fill', 'none');
      p2.setAttribute('stroke', 'currentColor');
      p2.setAttribute('stroke-width', '2');
      svg.append(path, p2);
    } else {
      svg.append(path);
    }
  }
  return svg;
}

export function semanticKindIconName(component) {
  const type = String(component?.nodes?.[0]?.type || component?.name || '').toLowerCase();
  if (/import/.test(type)) return 'import';
  if (/method|constructor|function|lambda/.test(type)) return 'method';
  if (/class|interface|enum|record|annotation/.test(type)) return 'class';
  if (/field|variable|parameter|constant|property/.test(type)) return 'field';
  return 'misc';
}

export function componentKindIcon(component) {
  const name = typeof component === 'string' ? 'misc' : semanticKindIconName(component);
  return icon(name === 'misc' ? 'misc' : name);
}