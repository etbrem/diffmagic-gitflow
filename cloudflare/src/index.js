import { OAuthTransaction, SessionState } from "./durable-objects.js";
import { routeFor, validateQuery, validateBody } from "./github-routes.js";
import {
  base64Url, clearOAuthBindingCookie, clearSessionCookie, jsonResponse,
  noStoreRedirect, oauthBindingCookie, parseCookies, randomToken,
  sha256Hex, sessionCookie, mapPagesPath
} from "./security.js";

const SESSION_COOKIE = "__Host-dm_session";
const OAUTH_COOKIE = "__Host-dm_oauth_bind";
const API_PREFIX = "/api/github";
const GITHUB_API = "https://api.github.com";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_JSON_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_ARTIFACT_BYTES = 50 * 1024 * 1024;

function configError(env) {
  try {
    const app = new URL(env.APP_ORIGIN);
    const pages = new URL(env.PAGES_ORIGIN);
    const redirect = new URL(env.GITHUB_REDIRECT_URI);
    if (app.origin !== env.APP_ORIGIN || pages.origin !== env.PAGES_ORIGIN ||
        pages.protocol !== "https:" || !pages.hostname.toLowerCase().endsWith(".github.io") ||
        (app.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(app.hostname)) ||
        (app.protocol === "https:" && !app.hostname.toLowerCase().endsWith(".workers.dev"))) {
      return "invalid_origin_config";
    }
    if (redirect.origin !== app.origin || redirect.pathname !== "/auth/callback" || redirect.search || redirect.hash) {
      return "invalid_redirect_config";
    }
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.TOKEN_ENCRYPTION_KEY ||
        !env.TOKEN_ENCRYPTION_KEY_VERSION || !env.OAUTH_TRANSACTIONS || !env.SESSIONS) {
      return "missing_worker_config";
    }
    const keyBytes = atob(env.TOKEN_ENCRYPTION_KEY);
    if (Uint8Array.from(keyBytes, c => c.charCodeAt(0)).length !== 32) return "invalid_encryption_key";
    if (Number(env.SESSION_IDLE_SECONDS || 2592000) !== 2592000 ||
        Number(env.SESSION_ABSOLUTE_SECONDS || 15552000) !== 15552000) return "invalid_session_policy";
    const base = String(env.PAGES_BASE_PATH || "");
    if (!/^\/[A-Za-z0-9_.-]{1,100}$/.test(base) || base === "/." || base === "/..") {
      return "invalid_pages_base_path";
    }
    return null;
  } catch {
    return "invalid_worker_config";
  }
}

function cookieValue(request, name) {
  return parseCookies(request.headers.get("Cookie"))[name] || "";
}

function validOpaque(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

function sessionStubFromHandle(handle, env) {
  return env.SESSIONS.getByName(handle);
}

function transactionStubFromHash(hash, env) {
  return env.OAUTH_TRANSACTIONS.getByName(hash);
}

function requireAppOrigin(request, env) {
  return request.headers.get("Origin") === env.APP_ORIGIN;
}

function sameOriginFetch(request, env, allowDirectNavigation = false) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== env.APP_ORIGIN) return false;
  const site = request.headers.get("Sec-Fetch-Site");
  if (!site) return true;
  return site === "same-origin" || (allowDirectNavigation && site === "none");
}

function boundedSignal(request, milliseconds) {
  return AbortSignal.any([request.signal, AbortSignal.timeout(milliseconds)]);
}

async function readJsonBody(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_JSON_BYTES) throw new Error("body_too_large");
  const type = request.headers.get("Content-Type") || "";
  if (!/^application\/json(?:\s*;|$)/i.test(type)) throw new Error("json_required");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) throw new Error("body_too_large");
  let body;
  try { body = JSON.parse(text); } catch { throw new Error("invalid_json"); }
  return { body, text };
}

function safeGitHubHeaders() {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
}

function copyGitHubResponseHeaders(source) {
  const headers = new Headers({
    "Cache-Control": "no-store, max-age=0",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff"
  });
  for (const name of ["content-type", "etag", "retry-after", "x-ratelimit-limit", "x-ratelimit-remaining",
    "x-ratelimit-reset", "x-ratelimit-resource", "x-ratelimit-used", "x-github-request-id"]) {
    const value = source.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

function githubJsonError(status, code) {
  return jsonResponse({ error: code }, status);
}

async function fetchArtifactZip(request, upstreamUrl, accessToken) {
  let githubResponse;
  try {
    githubResponse = await fetch(upstreamUrl, {
      method: "GET",
      redirect: "manual",
      signal: boundedSignal(request, 120000),
      headers: { ...safeGitHubHeaders(), Authorization: "Bearer " + accessToken }
    });
  } catch {
    return jsonResponse({ error: "github_unavailable" }, 502);
  }

  if (githubResponse.status !== 302) {
    const body = await githubResponse.text().catch(() => "");
    return new Response(body.slice(0, 20000), {
      status: githubResponse.status,
      headers: copyGitHubResponseHeaders(githubResponse.headers)
    });
  }

  const location = githubResponse.headers.get("Location");
  if (!location) return jsonResponse({ error: "artifact_redirect_missing" }, 502);

  let storageUrl;
  try {
    storageUrl = new URL(location);
  } catch {
    return jsonResponse({ error: "artifact_redirect_invalid" }, 502);
  }
  if (storageUrl.protocol !== "https:" || storageUrl.username || storageUrl.password ||
      (storageUrl.port && storageUrl.port !== "443") ||
      !storageUrl.hostname.toLowerCase().endsWith(".blob.core.windows.net")) {
    return jsonResponse({ error: "artifact_storage_host_rejected" }, 502);
  }

  let storageResponse;
  try {
    storageResponse = await fetch(storageUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: boundedSignal(request, 120000),
      headers: { Accept: "application/zip" }
    });
  } catch {
    return jsonResponse({ error: "artifact_storage_unavailable" }, 502);
  }
  if (storageResponse.status >= 300 && storageResponse.status < 400) {
    return jsonResponse({ error: "artifact_storage_redirect_rejected" }, 502);
  }
  if (!storageResponse.ok || !storageResponse.body) {
    return jsonResponse({ error: "artifact_download_failed", status: storageResponse.status }, storageResponse.status === 404 ? 404 : 502);
  }
  const contentLength = Number(storageResponse.headers.get("Content-Length") || 0);
  if (contentLength > MAX_ARTIFACT_BYTES) {
    await storageResponse.body.cancel().catch(() => null);
    return jsonResponse({ error: "artifact_too_large" }, 413);
  }

  const reader = storageResponse.body.getReader();
  let total = 0;
  const limited = new ReadableStream({
    async pull(controller) {
      try {
        const item = await reader.read();
        if (item.done) {
          controller.close();
          return;
        }
        total += item.value.byteLength;
        if (total > MAX_ARTIFACT_BYTES) {
          await reader.cancel();
          controller.error(new Error("artifact_too_large"));
          return;
        }
        controller.enqueue(item.value);
      } catch (error) {
        controller.error(error);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason);
    }
  });
  const headers = new Headers({
    "Content-Type": "application/zip",
    "Content-Disposition": "attachment; filename=\"diffmagic-artifact.zip\"",
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff"
  });
  if (contentLength > 0) headers.set("Content-Length", String(contentLength));
  return new Response(limited, { status: 200, headers });
}

async function handleGitHubApi(request, env) {
  if (!sameOriginFetch(request, env)) return jsonResponse({ error: "origin_rejected" }, 403);
  let route;
  let query;
  let body = null;
  let bodyText = "";
  const url = new URL(request.url);
  try {
    route = routeFor(request);
    query = validateQuery(url, route);
    if (route.method !== request.method.toUpperCase()) throw new Error("method_not_allowed");
    if (route.method !== "GET") {
      if (!requireAppOrigin(request, env) || !sameOriginFetch(request, env)) return jsonResponse({ error: "origin_rejected" }, 403);
      const parsed = await readJsonBody(request);
      body = parsed.body;
      bodyText = parsed.text;
      validateBody(route, body);
    }
  } catch (error) {
    const message = String(error && error.message || "");
    const status = message === "body_too_large" ? 413 :
      message === "json_required" ? 415 :
      message === "method_not_allowed" ? 405 : 400;
    return jsonResponse({ error: message || "invalid_request" }, status);
  }

  const handle = cookieValue(request, SESSION_COOKIE);
  if (!validOpaque(handle)) return jsonResponse({ error: "unauthenticated" }, 401, { "Set-Cookie": clearSessionCookie() });
  const sessionId = await sha256Hex(handle);
  const session = sessionStubFromHandle(sessionId, env);

  if (route.method !== "GET") {
    let authorization;
    try {
      authorization = await session.authorizeMutation({
        csrfToken: request.headers.get("X-CSRF-Token") || "",
        now: Date.now()
      });
    } catch {
      return jsonResponse({ error: "session_store_unavailable" }, 503);
    }
    if (!authorization.ok) {
      const status = authorization.reason === "csrf_invalid" ? 403 : 401;
      return jsonResponse({ error: authorization.reason }, status, status === 401 ? { "Set-Cookie": clearSessionCookie() } : {});
    }
  }

  let accessToken;
  try {
    accessToken = await session.getAccessToken(Date.now());
  } catch (error) {
    const message = String(error && error.message || "");
    if (message === "session_expired" || message === "reauth_required") {
      return jsonResponse({ error: "reauth_required" }, 401, { "Set-Cookie": clearSessionCookie() });
    }
    return jsonResponse({ error: "session_store_unavailable" }, 503);
  }

  const upstreamUrl = GITHUB_API + route.upstreamPath + (query ? "?" + query : "");
  const isWrite = route.method !== "GET";
  let idempotencyKey = "";
  let bodyHash = "";
  if (isWrite) {
    idempotencyKey = request.headers.get("Idempotency-Key") || "";
    if (!/^[A-Za-z0-9_-]{20,128}$/.test(idempotencyKey)) return jsonResponse({ error: "idempotency_key_required" }, 400);
    bodyHash = await sha256Hex(route.method + "\n" + route.upstreamPath + "\n" + query + "\n" + bodyText);
    let begin;
    try {
      begin = await session.beginMutation({ key: idempotencyKey, bodyHash, now: Date.now() });
    } catch {
      return jsonResponse({ error: "session_store_unavailable" }, 503);
    }
    if (begin.state === "conflict") return jsonResponse({ error: "idempotency_conflict" }, 409);
    if (begin.state === "pending") return jsonResponse({ error: "mutation_pending", idempotencyKey }, 202);
    if (begin.state === "capacity") return jsonResponse({ error: "idempotency_capacity" }, 503);
    if (begin.state === "expired") return jsonResponse({ error: "reauth_required" }, 401, { "Set-Cookie": clearSessionCookie() });
    if (begin.state === "complete") {
      const saved = begin.result;
      return new Response(saved.bodyText || null, {
        status: saved.status,
        headers: new Headers(saved.headers || {})
      });
    }
  }

  if (route.key === "artifact_zip") {
    let zipResponse = await fetchArtifactZip(request, upstreamUrl, accessToken);
    if (zipResponse.status === 401) {
      try {
        const renewedToken = await session.getAccessToken(Date.now());
        if (renewedToken !== accessToken) zipResponse = await fetchArtifactZip(request, upstreamUrl, renewedToken);
      } catch (error) {
        const message = String(error && error.message || "");
        if (message === "reauth_required" || message === "session_expired") {
          zipResponse = jsonResponse({ error: "reauth_required" }, 401);
        } else {
          return jsonResponse({ error: "session_store_unavailable" }, 503);
        }
      }
    }
    if (zipResponse.status === 401) {
      await session.revoke().catch(() => null);
      return jsonResponse({ error: "reauth_required" }, 401, { "Set-Cookie": clearSessionCookie() });
    }
    return zipResponse;
  }

  const fetchUpstream = token => {
    const headers = { ...safeGitHubHeaders(), Authorization: "Bearer " + token };
    if (isWrite) headers["Content-Type"] = "application/json";
    return fetch(upstreamUrl, {
      method: route.method,
      headers,
      body: isWrite ? bodyText : undefined,
      redirect: "manual",
      signal: boundedSignal(request, 30000)
    });
  };
  let upstream;
  try {
    upstream = await fetchUpstream(accessToken);
    if (upstream.status === 401) {
      const renewedToken = await session.getAccessToken(Date.now());
      if (renewedToken !== accessToken) upstream = await fetchUpstream(renewedToken);
    }
  } catch (error) {
    const message = String(error && error.message || "");
    if (message === "reauth_required" || message === "session_expired") {
      await session.revoke().catch(() => null);
      return jsonResponse({ error: "reauth_required" }, 401, { "Set-Cookie": clearSessionCookie() });
    }
    return jsonResponse({ error: isWrite ? "mutation_outcome_uncertain" : "github_unavailable" }, 503);
  }

  if (upstream.status === 401) {
    await session.revoke().catch(() => null);
    return jsonResponse({ error: "reauth_required" }, 401, { "Set-Cookie": clearSessionCookie() });
  }
  if (upstream.status >= 300 && upstream.status < 400) {
    return jsonResponse({ error: "unexpected_github_redirect" }, 502);
  }
  let responseText = "";
  if (upstream.status !== 204 && upstream.status !== 304) {
    responseText = await upstream.text().catch(() => "");
    if (new TextEncoder().encode(responseText).byteLength > MAX_JSON_RESPONSE_BYTES) {
      return jsonResponse({ error: isWrite ? "mutation_outcome_uncertain" : "github_response_too_large" }, 502);
    }
  }

  const headers = copyGitHubResponseHeaders(upstream.headers);
  if (isWrite) {
    const savedResult = {
      status: upstream.status,
      bodyText: responseText,
      headers: Object.fromEntries(headers.entries())
    };
    const persisted = await session.completeMutation({
      key: idempotencyKey,
      bodyHash,
      result: savedResult,
      now: Date.now()
    }).catch(() => false);
    if (!persisted) return jsonResponse({ error: "mutation_result_not_persisted", idempotencyKey }, 503);
  }
  return new Response(responseText || null, { status: upstream.status, headers });
}

async function handleLogin(request, env) {
  if (request.method !== "GET") return jsonResponse({ error: "method_not_allowed" }, 405);
  if (!sameOriginFetch(request, env, true)) return jsonResponse({ error: "origin_rejected" }, 403);
  const state = randomToken(32);
  const verifier = randomToken(64);
  const challenge = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const currentBinding = cookieValue(request, OAUTH_COOKIE);
  const binding = validOpaque(currentBinding) ? currentBinding : randomToken(32);
  const stateHash = await sha256Hex(state);
  const bindingHash = await sha256Hex(binding);
  const now = Date.now();
  const transaction = transactionStubFromHash(stateHash, env);
  let created;
  try {
    created = await transaction.create({
      stateHash, bindingHash, verifier, now, expiresAt: now + 600000
    });
  } catch {
    return jsonResponse({ error: "oauth_transaction_unavailable" }, 503);
  }
  if (!created) return jsonResponse({ error: "oauth_transaction_collision" }, 503);

  const authorize = new URL(GITHUB_AUTHORIZE_URL);
  authorize.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: env.GITHUB_REDIRECT_URI,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    scope: "offline_access"
  }).toString();
  return noStoreRedirect(authorize.toString(), [oauthBindingCookie(binding)]);
}

async function handleCallback(request, env) {
  if (request.method !== "GET") return jsonResponse({ error: "method_not_allowed" }, 405);
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const oauthError = url.searchParams.get("error") || "";
  const binding = cookieValue(request, OAUTH_COOKIE);
  if (!validOpaque(state) || !validOpaque(binding) || code.length > 2048 || (!oauthError && !code)) {
    return noStoreRedirect("/", [clearOAuthBindingCookie()]);
  }

  const stateHash = await sha256Hex(state);
  const bindingHash = await sha256Hex(binding);
  const transaction = transactionStubFromHash(stateHash, env);
  let consumed;
  try {
    consumed = await transaction.consume({ stateHash, bindingHash, now: Date.now() });
  } catch {
    return noStoreRedirect("/", [clearOAuthBindingCookie()]);
  }
  if (!consumed.ok || oauthError) return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);

  let tokenResponse;
  try {
    tokenResponse = await fetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        code_verifier: consumed.verifier,
        redirect_uri: env.GITHUB_REDIRECT_URI
      }),
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);
  }

  const tokenData = await tokenResponse.json().catch(() => ({}));
  const accessToken = typeof tokenData.access_token === "string" ? tokenData.access_token : "";
  const refreshToken = typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : "";
  const expiresIn = Number(tokenData.expires_in);
  const refreshExpiresIn = Number(tokenData.refresh_token_expires_in);
  if (!tokenResponse.ok || !accessToken || !refreshToken ||
      !Number.isFinite(expiresIn) || expiresIn <= 0 ||
      !Number.isFinite(refreshExpiresIn) || refreshExpiresIn <= 0) {
    return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);
  }

  let userResponse;
  try {
    userResponse = await fetch(GITHUB_API + "/user", {
      headers: { ...safeGitHubHeaders(), Authorization: "Bearer " + accessToken },
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);
  }
  const user = await userResponse.json().catch(() => ({}));
  if (!userResponse.ok || !Number.isSafeInteger(user.id) || user.id <= 0 ||
      typeof user.login !== "string" || !/^[A-Za-z0-9-]{1,39}$/.test(user.login)) {
    return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);
  }

  const now = Date.now();
  const sessionHandle = randomToken(32);
  const sessionId = await sha256Hex(sessionHandle);
  const csrfToken = randomToken(32);
  const refreshTokenExpiresAt = now + refreshExpiresIn * 1000;
  const absoluteExpiresAt = Math.min(now + Number(env.SESSION_ABSOLUTE_SECONDS || 15552000) * 1000, refreshTokenExpiresAt);
  const session = sessionStubFromHandle(sessionId, env);
  let created;
  try {
    created = await session.create({
      sessionId,
      user: { id: user.id, login: user.login },
      tokens: { accessToken, refreshToken },
      now,
      accessTokenExpiresAt: now + expiresIn * 1000,
      refreshTokenExpiresAt,
      absoluteExpiresAt,
      csrfToken
    });
  } catch {
    return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);
  }
  if (!created) return noStoreRedirect("/?auth=failed", [clearOAuthBindingCookie()]);

  const maxAge = Math.floor((absoluteExpiresAt - now) / 1000);
  return noStoreRedirect("/", [sessionCookie(sessionHandle, maxAge), clearOAuthBindingCookie()]);
}

async function handleSession(request, env) {
  if (request.method !== "GET") return jsonResponse({ error: "method_not_allowed" }, 405);
  if (!sameOriginFetch(request, env)) return jsonResponse({ error: "origin_rejected" }, 403);
  const handle = cookieValue(request, SESSION_COOKIE);
  if (!validOpaque(handle)) {
    return jsonResponse({ authenticated: false }, 401, { "Set-Cookie": clearSessionCookie() });
  }
  const sessionId = await sha256Hex(handle);
  try {
    const session = sessionStubFromHandle(sessionId, env);
    const result = await session.getSession(Date.now());
    if (!result.authenticated) {
      return jsonResponse({ authenticated: false }, 401, { "Set-Cookie": clearSessionCookie() });
    }
    return jsonResponse(result, 200);
  } catch {
    return jsonResponse({ error: "session_store_unavailable" }, 503);
  }
}

async function handleLogout(request, env) {
  if (request.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);
  if (!requireAppOrigin(request, env) || !sameOriginFetch(request, env)) {
    return jsonResponse({ error: "origin_rejected" }, 403);
  }
  const handle = cookieValue(request, SESSION_COOKIE);
  if (!validOpaque(handle)) return new Response(null, { status: 204, headers: { "Set-Cookie": clearSessionCookie(), "Cache-Control": "no-store" } });
  const sessionId = await sha256Hex(handle);
  const session = sessionStubFromHandle(sessionId, env);
  let authorization;
  try {
    authorization = await session.authorizeMutation({
      csrfToken: request.headers.get("X-CSRF-Token") || "",
      now: Date.now()
    });
  } catch {
    return jsonResponse({ error: "session_store_unavailable" }, 503);
  }
  if (!authorization.ok && authorization.reason === "csrf_invalid") {
    return jsonResponse({ error: "csrf_invalid" }, 403);
  }
  try {
    await session.revoke();
  } catch {
    return jsonResponse({ error: "session_store_unavailable" }, 503);
  }
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": clearSessionCookie(), "Cache-Control": "no-store", "Pragma": "no-cache" }
  });
}

function staticHeaders(upstreamHeaders, pathname) {
  const headers = new Headers();
  for (const name of ["content-type", "etag", "last-modified", "accept-ranges", "content-range"]) {
    const value = upstreamHeaders.get(name);
    if (value) headers.set(name, value);
  }
  const isHtml = /\.html?$/i.test(pathname) || pathname === "/";
  const isAsset = /\.(?:js|mjs|css|svg|png|jpe?g|gif|webp|ico|woff2?|ttf)$/i.test(pathname);
  headers.set("Cache-Control", isHtml ? "no-cache, max-age=0, must-revalidate" :
    isAsset ? "public, max-age=300" : "no-cache, max-age=0, must-revalidate");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  return headers;
}

async function proxyPages(request, env) {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return jsonResponse({ error: "method_not_allowed" }, 405);
  let path;
  try {
    path = mapPagesPath(url.pathname, env.PAGES_BASE_PATH);
  } catch {
    return jsonResponse({ error: "invalid_static_path" }, 400);
  }

  const basePath = env.PAGES_BASE_PATH;
  const upstreamUrl = new URL(path + url.search, env.PAGES_ORIGIN);
  const requestHeaders = new Headers();
  for (const name of ["accept", "accept-language", "if-none-match", "if-modified-since", "range"]) {
    const value = request.headers.get(name);
    if (value) requestHeaders.set(name, value);
  }

  let upstream;
  try {
    upstream = await fetch(upstreamUrl.toString(), {
      method: request.method,
      headers: requestHeaders,
      redirect: "manual",
      signal: boundedSignal(request, 20000)
    });
  } catch {
    return jsonResponse({ error: "static_origin_unavailable" }, 502);
  }

  const headers = staticHeaders(upstream.headers, url.pathname);
  const location = upstream.headers.get("Location");
  if (location) {
    let target;
    try { target = new URL(location, upstreamUrl); } catch { return jsonResponse({ error: "invalid_origin_redirect" }, 502); }
    const pagesOrigin = new URL(env.PAGES_ORIGIN).origin;
    if (target.origin === pagesOrigin) {
      const prefix = basePath + "/";
      let localPath = "";
      if (target.pathname === basePath) localPath = "/";
      else if (target.pathname.startsWith(prefix)) localPath = target.pathname.slice(basePath.length);
      else return jsonResponse({ error: "pages_redirect_outside_project" }, 502);
      headers.set("Location", env.APP_ORIGIN + localPath + target.search + target.hash);
    } else if (target.hostname.toLowerCase().endsWith(".github.io")) {
      return jsonResponse({ error: "pages_redirect_rejected" }, 502);
    } else {
      headers.set("Location", target.toString());
    }
  }

  // Never expose Pages cookies or forward browser credentials to the static origin.
  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const configurationError = configError(env);
    if (configurationError) return jsonResponse({ error: configurationError }, 503);

    const url = new URL(request.url);
    if (url.origin !== env.APP_ORIGIN) return jsonResponse({ error: "invalid_host" }, 421);

    if (url.pathname === "/auth" || url.pathname === "/auth/") {
      return noStoreRedirect("/auth/login");
    }
    if (url.pathname === "/auth/login") return handleLogin(request, env);
    if (url.pathname === "/auth/callback") return handleCallback(request, env);
    if (url.pathname === "/api/session") return handleSession(request, env);
    if (url.pathname === "/api/logout") return handleLogout(request, env);
    if (url.pathname.startsWith(API_PREFIX + "/")) return handleGitHubApi(request, env);
    if (url.pathname.startsWith("/api/") ||
        (url.pathname.startsWith("/auth/") && url.pathname !== "/auth/bootstrap.mjs")) {
      return jsonResponse({ error: "not_found" }, 404);
    }
    return proxyPages(request, env);
  }
};

export { OAuthTransaction, SessionState };
