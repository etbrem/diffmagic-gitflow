import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  base64Url,
  clearOAuthBindingCookie,
  clearSessionCookie,
  constantTimeEqual,
  jsonResponse,
  mapPagesPath,
  openSecret,
  oauthBindingCookie,
  parseCookies,
  randomToken,
  sealSecret,
  sessionCookie,
  sha256Hex
} from "../src/security.js";

const env = {
  TOKEN_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  TOKEN_ENCRYPTION_KEY_VERSION: "test-v1"
};

test("random opaque values have 256-bit base64url shape", () => {
  const value = randomToken(32);
  assert.match(value, /^[A-Za-z0-9_-]{43}$/);
});

test("SHA-256 helper returns a stable lowercase digest", async () => {
  const first = await sha256Hex("diffmagic");
  assert.equal(first, await sha256Hex("diffmagic"));
  assert.match(first, /^[0-9a-f]{64}$/);
});

test("AES-GCM envelope round-trips and binds associated data", async () => {
  const envelope = await sealSecret("server-only-token", env, "session:abc:user:7:access");
  assert.equal(await openSecret(envelope, env, "session:abc:user:7:access"), "server-only-token");
  await assert.rejects(openSecret(envelope, env, "session:other:user:7:access"));
});

test("AES-GCM rejects modified ciphertext and unknown key versions", async () => {
  const envelope = await sealSecret("refresh-secret", env, "refresh-context");
  const tampered = { ...envelope, ciphertext: base64Url(new Uint8Array([1, 2, 3, 4])) };
  await assert.rejects(openSecret(tampered, env, "refresh-context"));
  await assert.rejects(openSecret({ ...envelope, version: "retired" }, env, "refresh-context"));
});

test("cookie parsing keeps the first value and handles unrelated cookies", () => {
  assert.deepEqual(
    { ...parseCookies("a=one; __Host-dm_session=opaque; a=two") },
    { a: "one", "__Host-dm_session": "opaque" }
  );
});

test("session cookie is persistent, host-only and HttpOnly", () => {
  const value = sessionCookie("opaque", 15552000);
  assert.match(value, /Path=\//);
  assert.match(value, /Secure/);
  assert.match(value, /HttpOnly/);
  assert.match(value, /SameSite=Lax/);
  assert.match(value, /Max-Age=15552000/);
  assert.doesNotMatch(value, /Domain=/i);
  assert.match(clearSessionCookie(), /Max-Age=0/);
});

test("OAuth browser-binding cookie is short-lived and HttpOnly", () => {
  const value = oauthBindingCookie("opaque");
  assert.match(value, /Max-Age=600/);
  assert.match(value, /HttpOnly/);
  assert.match(value, /Secure/);
  assert.match(clearOAuthBindingCookie(), /Max-Age=0/);
});

test("constant-time comparison rejects unequal values", () => {
  assert.equal(constantTimeEqual("same", "same"), true);
  assert.equal(constantTimeEqual("same", "diff"), false);
  assert.equal(constantTimeEqual("short", "longer"), false);
});

test("JSON API responses are explicitly non-cacheable", async () => {
  const response = jsonResponse({ ok: true });
  assert.equal(response.headers.get("Cache-Control"), "no-store, max-age=0");
  assert.equal(response.headers.get("Pragma"), "no-cache");
  assert.deepEqual(await response.json(), { ok: true });
});


test("Pages proxy maps the project root and nested assets", () => {
  assert.equal(mapPagesPath("/", "/diffmagic-gitflow"), "/diffmagic-gitflow/");
  assert.equal(mapPagesPath("/viewer.js", "/diffmagic-gitflow"), "/diffmagic-gitflow/viewer.js");
  assert.equal(mapPagesPath("/auth/bootstrap.mjs", "/diffmagic-gitflow"), "/diffmagic-gitflow/auth/bootstrap.mjs");
});

test("Pages proxy rejects traversal and encoded path separators", () => {
  assert.throws(() => mapPagesPath("/%2e%2e/secret", "/diffmagic-gitflow"));
  assert.throws(() => mapPagesPath("/%2Fetc/passwd", "/diffmagic-gitflow"));
  assert.throws(() => mapPagesPath("/%5cwindows", "/diffmagic-gitflow"));
  assert.throws(() => mapPagesPath("/safe", "/diffmagic-gitflow/../other"));
  assert.throws(() => mapPagesPath("/", "//untrusted.example"));
});

import { routeFor, validateBody, validateQuery } from "../src/github-routes.js";

function request(path, method = "GET") {
  return new Request("https://viewer.example" + path, { method });
}

test("GitHub route allowlist accepts expected viewer reads", () => {
  assert.equal(routeFor(request("/api/github/user/repos")).key, "user_repos");
  assert.equal(routeFor(request("/api/github/repos/acme/project/actions/runs/123/jobs")).key, "run_jobs");
  assert.equal(routeFor(request("/api/github/user/installations/12345/repositories")).key, "installation_repositories");
});

test("GitHub route allowlist supports encoded branch refs but rejects encoded contents separators", () => {
  const commit = routeFor(request("/api/github/repos/acme/project/commits/feature%2Fbranch"));
  assert.equal(commit.key, "commit");
  assert.equal(commit.upstreamPath.endsWith("/commits/feature%2Fbranch"), true);
  assert.throws(() => routeFor(request("/api/github/repos/acme/project/contents/src%2FMain.java")));
  assert.throws(() => routeFor(request("/api/github/repos/acme/project/contents/%ZZ")));
});

test("GitHub route allowlist rejects arbitrary methods and paths", () => {
  assert.throws(() => routeFor(request("/api/github/anything")));
  assert.throws(() => routeFor(request("/api/github/repos/acme/project", "DELETE")));
  assert.throws(() => routeFor(request("/api/github/repos/acme/project/contents/file.txt", "PUT")));
});

test("GitHub query parameters are constrained and bounded", () => {
  const route = routeFor(request("/api/github/user/repos"));
  assert.equal(validateQuery(new URL("https://viewer.example/api/github/user/repos?per_page=100&page=2"), route), "per_page=100&page=2");
  assert.throws(() => validateQuery(new URL("https://viewer.example/api/github/user/repos?per_page=101"), route));
  assert.throws(() => validateQuery(new URL("https://viewer.example/api/github/user/repos?redirect=https://evil.example"), route));
});

test("Contents reads require immutable SHAs except workflow setup paths", () => {
  const source = routeFor(request("/api/github/repos/acme/project/contents/src/Main.java"));
  assert.throws(() => validateQuery(new URL("https://viewer.example/api/github/repos/acme/project/contents/src/Main.java"), source));
  assert.equal(validateQuery(
    new URL("https://viewer.example/api/github/repos/acme/project/contents/src/Main.java?ref=0123456789abcdef0123456789abcdef01234567"),
    source
  ), "ref=0123456789abcdef0123456789abcdef01234567");
  const workflow = routeFor(request("/api/github/repos/acme/project/contents/.github/workflows/diffmagic.yml"));
  assert.equal(validateQuery(new URL("https://viewer.example/api/github/repos/acme/project/contents/.github/workflows/diffmagic.yml?ref=main"), workflow), "ref=main");
});

test("write bodies are validated against operation-specific shapes", () => {
  const dispatch = routeFor(request("/api/github/repos/acme/project/actions/workflows/123/dispatches", "POST"));
  assert.doesNotThrow(() => validateBody(dispatch, { ref: "main", inputs: { request_id: "abc123" } }));
  assert.throws(() => validateBody(dispatch, { ref: "main", arbitrary_url: "https://evil.example" }));

  const refs = routeFor(request("/api/github/repos/acme/project/git/refs", "POST"));
  assert.doesNotThrow(() => validateBody(refs, { ref: "refs/heads/feature/setup", sha: "0123456789abcdef0123456789abcdef01234567" }));
  assert.throws(() => validateBody(refs, { ref: "refs/tags/v1", sha: "0123456789abcdef0123456789abcdef01234567" }));
});
