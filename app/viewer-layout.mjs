/** Max viewport width (px) for stacked / drawer mobile report layout. */
export const MOBILE_LAYOUT_MAX_PX = 768;

/** Tablet-ish breakpoint where side-by-side panels tighten before mobile drawers. */
export const TABLET_LAYOUT_MAX_PX = 1100;

export function isNarrowViewport(width) {
  return Number(width) < MOBILE_LAYOUT_MAX_PX;
}

/** Panel prefs when nothing is stored yet on a narrow viewport (both collapsed). */
export function narrowViewportDefaultPanels() {
  return { left: true, right: true };
}

/**
 * @param {{ viewMode: 'split'|'unified', width: number, leftCollapsed: boolean, rightCollapsed: boolean }} opts
 */
export function effectiveDiffViewMode(opts) {
  const { viewMode, width, leftCollapsed, rightCollapsed } = opts;
  if (viewMode !== 'split') return 'unified';
  if (
    width < TABLET_LAYOUT_MAX_PX &&
    !leftCollapsed &&
    !rightCollapsed &&
    !isNarrowViewport(width)
  ) {
    return 'unified';
  }
  return 'split';
}

/** When opening one mobile drawer, collapse the opposite side. */
export function applyMobileDrawerExclusivity(panels, side, nowOpen) {
  if (!nowOpen) return panels;
  const next = { ...panels };
  if (side === 'left') next.right = true;
  if (side === 'right') next.left = true;
  return next;
}