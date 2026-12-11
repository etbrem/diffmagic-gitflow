export function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.append(document.createTextNode(String(child)));
      continue;
    }
    if (typeof child === 'object' && typeof child.nodeType === 'number') {
      node.append(child);
      continue;
    }
    throw new TypeError(`Unsupported child for <${tag}>: expected text or a DOM Node.`);
  }
  return node;
}

export function button(label, className, handler, { toggle = false, pressed = false } = {}) {
  const node = el('button', className, label);
  node.type = 'button';
  if (toggle) {
    node.classList.add('button-toggle');
    node.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  }
  if (typeof handler === 'function') {
    node.addEventListener('click', event => {
      handler(event);
      if (!toggle) event?.currentTarget?.blur?.();
    });
  }
  return node;
}
