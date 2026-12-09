// Static checks for the proof auth pages. Node built-ins only, no installs.
// Run: node test-auth-static.mjs
// Optional: PAGES_SITE_DIR=/path/to/pages-site to compare deployed copies.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const paths = {
  callback: path.join(here, "auth", "callback", "index.html"),
  index: path.join(here, "auth", "index.html"),
  config: path.join(here, "auth", "auth-config.js")
};
const texts = {
  callback: fs.readFileSync(paths.callback, "utf8"),
  index: fs.readFileSync(paths.index, "utf8"),
  config: fs.readFileSync(paths.config, "utf8")
};
const all = Object.values(texts).join("\n");

const failures = [];
function report(ok, name, detail) {
  if (!ok) failures.push(name + ": " + detail);
  console.log((ok ? "PASS" : "FAIL") + "  " + name + "  " + detail);
}

// Remove string literals so message text mentioning "token" is not mistaken for
// the token variable being passed somewhere.
function stripStrings(source) {
  return source.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');
}
const strippedAll = stripStrings(all);
const strippedCallback = stripStrings(texts.callback);

report(!all.includes("dm_token"), "no-dm_token", "no sessionStorage token key");
report(!all.includes("localStorage"), "no-localStorage", "no localStorage use");
report(!all.includes("document.cookie"), "no-document-cookie", "no cookie use");
report(!all.includes("arrayBuffer("), "no-arraybuffer", "download is bounded before buffering");

report(texts.callback.includes("readBodyBounded("), "callback-uses-readBodyBounded", "present");
report(texts.callback.includes("LIMITS.maxDownloadBytes"), "callback-uses-maxDownloadBytes", "present");
report(texts.callback.includes("limits: LIMITS"), "callback-passes-limits", "present");

const keys = [];
const setItem = /sessionStorage\.setItem\s*\(\s*(["'])([^"']*)\1/g;
let m;
while ((m = setItem.exec(all)) !== null) keys.push(m[2]);
const allowedKeys = new Set(["dm_oauth_state", "dm_oauth_verifier"]);
const badKeys = keys.filter((k) => !allowedKeys.has(k));
report(keys.length > 0 && badKeys.length === 0, "sessionStorage-only-oauth-keys", "keys=" + keys.join(","));

report(!/sessionStorage[^\n;]*\btoken\b/.test(strippedAll), "token-not-in-sessionStorage", "no token variable stored");
report(!/console\.[A-Za-z]+\([^;\n]*\btoken\b/.test(strippedAll), "token-not-in-console", "no token variable logged");
report(!/\blog\([^;\n]*\btoken\b/.test(strippedCallback), "token-not-in-log", "no token variable passed to log()");

report(texts.callback.includes("state mismatch"), "callback-state-check", "state mismatch check present");
report(texts.index.includes("code_challenge_method") && texts.index.includes("S256"), "pkce-s256", "code_challenge_method S256 present");
report(texts.callback.includes("history.replaceState"), "callback-url-cleanup", "history.replaceState present");

const siteDir = process.env.PAGES_SITE_DIR;
if (siteDir) {
  const pairs = [
    ["zip-guard.mjs", path.join(here, "zip-guard.mjs"), path.join(siteDir, "zip-guard.mjs")],
    ["auth/index.html", paths.index, path.join(siteDir, "auth", "index.html")],
    ["auth/auth-config.js", paths.config, path.join(siteDir, "auth", "auth-config.js")],
    ["auth/callback/index.html", paths.callback, path.join(siteDir, "auth", "callback", "index.html")]
  ];
  for (const [name, proofPath, sitePath] of pairs) {
    let ok = false;
    let detail = "missing copy";
    try {
      ok = fs.readFileSync(proofPath).equals(fs.readFileSync(sitePath));
      detail = ok ? "byte-identical" : "differs";
    } catch (err) {
      detail = "compare failed: " + (err && err.message ? err.message : String(err));
    }
    report(ok, "pages-site-" + name, detail);
  }
} else {
  console.log("SKIP  pages-site-compare  PAGES_SITE_DIR not set");
}

console.log("");
if (failures.length) {
  console.log("RESULT: FAIL (" + failures.length + " failing check(s))");
  for (const f of failures) console.log(" - " + f);
  process.exitCode = 1;
} else {
  console.log("RESULT: PASS (all checks)");
}
