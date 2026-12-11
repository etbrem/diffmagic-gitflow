/** Lazy-load vendored highlight.js (no CDN). */
let loadPromise;

export function highlightThemeHref() {
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches;
  return dark
    ? 'vendor/highlight.js/github-dark.min.css'
    : 'vendor/highlight.js/github.min.css';
}

export function ensureHighlightTheme() {
  const href = highlightThemeHref();
  let link = document.querySelector('link[data-dm-hljs-theme]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'stylesheet';
    link.dataset.dmHljsTheme = '1';
    document.head.append(link);
  }
  if (link.getAttribute('href') !== href) link.setAttribute('href', href);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-src="${src}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      if (existing.dataset.loaded === '1') resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.dataset.src = src;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.append(script);
  });
}

export async function ensureHighlight() {
  if (globalThis.hljs) return globalThis.hljs;
  loadPromise ??= (async () => {
    await loadScript('vendor/highlight.js/highlight.min.js');
    await loadScript('vendor/highlight.js/java.min.js');
    ensureHighlightTheme();
    return globalThis.hljs;
  })();
  return loadPromise;
}

export function languageForPath(path) {
  if (typeof path !== 'string') return 'plaintext';
  if (path.endsWith('.java')) return 'java';
  return 'plaintext';
}

export function highlightCode(hljs, code, language) {
  if (!hljs || !code) return code;
  try {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code, { language }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return code.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }
}