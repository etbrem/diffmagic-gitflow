import { button, el } from './viewer-dom.mjs';

/**
 * Persistent site navigation for the local Docker viewer (home + report).
 */
export function createSiteNav({ onHome }) {
  const nav = el('header', 'viewer-site-nav');
  nav.setAttribute('role', 'banner');

  function homeCrumb(active) {
    const crumb = button('Local runs', `viewer-nav-crumb ${active ? 'is-current' : ''}`, () => {
      onHome?.();
    });
    crumb.type = 'button';
    return crumb;
  }

  function renderHome() {
    nav.replaceChildren();
    const inner = el('div', 'viewer-site-nav-inner');
    const brand = el('a', 'viewer-nav-brand', 'Diffmagic');
    brand.href = '/viewer.html';
    brand.addEventListener('click', event => {
      event.preventDefault();
      onHome?.();
    });
    inner.append(brand, el('span', 'viewer-nav-sep', '/'), homeCrumb(true));
    nav.append(inner);
  }

  /**
   * @param {{ repo: string, rangeEl: Node, chipsEl: Node, actionsEl: Node }} ctx
   */
  function renderReport(ctx) {
    nav.replaceChildren();
    const inner = el('div', 'viewer-site-nav-inner');
    const brand = el('a', 'viewer-nav-brand', 'Diffmagic');
    brand.href = '/viewer.html';
    brand.addEventListener('click', event => {
      event.preventDefault();
      onHome?.();
    });
    const trail = el('div', 'viewer-nav-trail');
    trail.append(brand, el('span', 'viewer-nav-sep', '/'), homeCrumb(false));
    trail.append(el('span', 'viewer-nav-sep', '/'), el('span', 'viewer-nav-repo', ctx.repo));
    inner.append(trail);
    if (ctx.rangeEl) inner.append(ctx.rangeEl);
    if (ctx.chipsEl) inner.append(ctx.chipsEl);
    const actions = el('div', 'viewer-nav-actions');
    if (ctx.actionsEl) actions.append(ctx.actionsEl);
    inner.append(actions);
    nav.append(inner);
  }

  renderHome();
  return { nav, renderHome, renderReport };
}