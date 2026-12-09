import { OAuthTransaction, SessionState } from "./durable-objects.js";
import {
  base64Url, clearOAuthBindingCookie, clearSessionCookie, jsonResponse,
  noStoreRedirect, oauthBindingCookie, parseCookies, randomToken,
  sha256Hex, sessionCookie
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
    if (app.origin !== env.APP_ORIGIN || pages.origin !== env.PAGES_ORIGIN || pages.protocol !== "https:" ||
        (app.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(app.hostname))) return "invalid_origin_config";
    if (redirect.origin !== app.origin || redirect.pathname !== "/auth/callback" || redirect.search || redirect.hash) {
      return "invalid_redirect_config";
    }
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.TOKEN_ENCRYPTION_KEY ||
        !env.OAUTH_TRANSACTIONS || !env.SESSIONS) return "missing_worker_config";
    const base = String(env.PAGES_BASE_PATH || "");
    if (!base.startsWith("/") || base.endsWith("/") || base.includes("..") || base.includes("?") || base.includes("#")) {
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

function rejectCrossSiteFetch(request) {
  const site = request.headers.get("Sec-Fetch-Site");
  return site === "cross-site";
}

function safeRef(value) {
  const ref = String(value || "");
  return ref.length > 0 && ref.length <= 255 &&
    /^[A-Za-z0-9._/-]+$/.test(ref) &&
    !ref.startsWith("/") && !ref.endsWith("/") &&
    !ref.includes("..") && !ref.includes("//") &&
    !ref.includes("@{") && !ref.endsWith(".") &&
    !ref.split("/").some(part => !part || part.startsWith(".") || part.endsWith(".lock"));
}

function validSha(value) {
  return /^[0-9a-f]{40}$/i.test(String(value || ""));
}

function decodeSegment(raw, allowSlash = false) {
  let value;
  try {
    value = decodeURIComponent(raw);
  } catch {
    throw new Error("invalid_path_encoding");
  }
  if (!value || value === "." || value === ".." || value.includes("\\") ||
      value.includes("\0") || /[\u0000-\u001f\u007f]/.test(value) ||
      (!allowSlash && value.includes("/"))) throw new Error("invalid_path_segment");
  return value;
}

function validRepoPart(value) {
  return /^[A-Za-z0-9_.-]{1,100}$/.test(value);
}

function validWorkflowPath(path) {
  return path === ".github/workflows" || path.startsWith(".github/workflows/");
}

function validContentsPath(path) {
  const parts = path.split("/");
  return parts.length > 0 && parts.every(part =>
    part && part !== "." && part !== ".." && !part.includes("\\") &&
    !/[\u0000-\u001f\u007f]/.test(part)
  );
}

function routeFor(request) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(API_PREFIX + "/")) throw new Error("route_not_found");
  const raw = url.pathname.slice(API_PREFIX.length).split("/").slice(1);
  if (raw.some(part => !part)) throw new Error("invalid_path");
  const method = request.method.toUpperCase();

  if (raw.length === 1 && decodeSegment(raw[0]) === "user" && method === "GET") {
    return { key: "user", method, upstreamPath: "/user", query: [""] };
  }
  if (raw[0] === "user") {
    if (raw.length === 2 && decodeSegment(raw[1]) === "repos" && method === "GET") {
      return { key: "user_repos", method, upstreamPath: "/user/repos", query: ["per_page", "page", "sort", "affiliation"] };
    }
    if (raw.length === 2 && decodeSegment(raw[1]) === "installations" && method === "GET") {
      return { key: "user_installations", method, upstreamPath: "/user/installations", query: ["per_page", "page"] };
    }
    if (raw.length === 4 && decodeSegment(raw[1]) === "installations" &&
        /^\d{1,18}$/.test(decodeSegment(raw[2])) &&
        decodeSegment(raw[3]) === "repositories" && method === "GET") {
      return {
        key: "installation_repositories", method,
        upstreamPath: "/user/installations/" + decodeSegment(raw[2]) + "/repositories",
        query: ["per_page", "page"]
      };
    }
    throw new Error("route_not_allowed");
  }

  if (raw[0] !== "repos" || raw.length < 3) throw new Error("route_not_allowed");
  const owner = decodeSegment(raw[1]);
  const repo = decodeSegment(raw[2]);
  if (!validRepoPart(owner) || !validRepoPart(repo)) throw new Error("invalid_repository");
  const prefix = "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);
  const sub = raw.slice(3).map(part => part);
  const simple = sub.map(part => decodeSegment(part, true));

  if (sub.length === 0 && method === "GET") return { key: "repo", method, upstreamPath: prefix, query: [] };
  if (sub.length === 1 && simple[0] === "branches" && method === "GET") {
    return { key: "branches", method, upstreamPath: prefix + "/branches", query: ["per_page", "page"] };
  }
  if (sub.length === 1 && simple[0] === "commits" && method === "GET") {
    return { key: "commits", method, upstreamPath: prefix + "/commits", query: ["per_page", "page"] };
  }
  if (sub.length === 2 && simple[0] === "commits" && method === "GET") {
    const ref = decodeSegment(sub[1], true);
    if (!safeRef(ref)) throw new Error("invalid_ref");
    return { key: "commit", method, upstreamPath: prefix + "/commits/" + encodeURIComponent(ref), query: [] };
  }
  if (sub.length === 1 && simple[0] === "pulls" && (method === "GET" || method === "POST")) {
    return { key: method === "GET" ? "pulls" : "create_pull", method, upstreamPath: prefix + "/pulls", query: method === "GET" ? ["state", "per_page", "page"] : [] };
  }
  if (sub[0] === "contents" && sub.length >= 2) {
    const pathParts = sub.slice(1).map(part => decodeSegment(part));
    const path = pathParts.join("/");
    if (!validContentsPath(path)) throw new Error("invalid_contents_path");
    if (method === "GET") {
      return {
        key: "contents_read", method, contentPath: path,
        upstreamPath: prefix + "/contents/" + pathParts.map(encodeURIComponent).join("/"),
        query: ["ref"]
      };
    }
    if (method === "PUT" && validWorkflowPath(path) && /\.(ya?ml)$/i.test(path)) {
      return {
        key: "contents_write", method, contentPath: path,
        upstreamPath: prefix + "/contents/" + pathParts.map(encodeURIComponent).join("/"),
        query: []
      };
    }
    throw new Error("method_not_allowed");
  }

  if (sub.length === 4 && simple[0] === "git" && simple[1] === "ref" && simple[2] === "heads" && method === "GET") {
    const branch = decodeSegment(sub[3], true);
    if (!safeRef(branch)) throw new Error("invalid_ref");
    return { key: "git_ref", method, upstreamPath: prefix + "/git/ref/heads/" + encodeURIComponent(branch), query: [] };
  }
  if (sub.length === 2 && simple[0] === "git" && ["refs", "blobs", "trees", "commits"].includes(simple[1]) && method === "POST") {
    return { key: "git_" + simple[1], method, upstreamPath: prefix + "/git/" + simple[1], query: [] };
  }

  if (sub[0] === "actions") {
    if (sub.length === 2 && simple[1] === "workflows" && method === "GET") {
      return { key: "workflows", method, upstreamPath: prefix + "/actions/workflows", query: ["per_page", "page"] };
    }
    if (sub.length === 4 && simple[1] === "workflows" && /^\d{1,18}$/.test(simple[2]) &&
        simple[3] === "runs" && method === "GET") {
      return {
        key: "workflow_runs", method,
        upstreamPath: prefix + "/actions/workflows/" + simple[2] + "/runs",
        query: ["event", "per_page", "page", "created"]
      };
    }
    if (sub.length === 4 && simple[1] === "workflows" && /^\d{1,18}$/.test(simple[2]) &&
        simple[3] === "dispatches" && method === "POST") {
      return {
        key: "dispatch", method,
        upstreamPath: prefix + "/actions/workflows/" + simple[2] + "/dispatches",
        query: []
      };
    }
    if (sub.length === 2 && simple[1] === "runs" && method === "GET") {
      return { key: "runs", method, upstreamPath: prefix + "/actions/runs", query: ["event", "per_page", "page", "created"] };
    }
    if (sub.length >= 3 && simple[1] === "runs" && /^\d{1,18}$/.test(simple[2])) {
      const runId = simple[2];
      if (sub.length === 3 && method === "GET") {
        return { key: "run", method, upstreamPath: prefix + "/actions/runs/" + runId, query: [] };
      }
      if (sub.length === 4 && simple[3] === "jobs" && method === "GET") {
        return { key: "run_jobs", method, upstreamPath: prefix + "/actions/runs/" + runId + "/jobs", query: ["per_page", "page"] };
      }
      if (sub.length === 4 && simple[3] === "artifacts" && method === "GET") {
        return { key: "run_artifacts", method, upstreamPath: prefix + "/actions/runs/" + runId + "/artifacts", query: ["per_page", "page"] };
      }
    }
    if (sub.length === 3 && simple[1] === "artifacts" && /^\d{1,18}$/.test(simple[2]) && method === "GET") {
      return { key: "artifact", method, upstreamPath: prefix + "/actions/artifacts/" + simple[2], query: [] };
    }
    if (sub.length === 4 && simple[1] === "artifacts" && /^\d{1,18}$/.test(simple[2]) &&
        simple[3] === "zip" && method === "GET") {
      return { key: "artifact_zip", method, upstreamPath: prefix + "/actions/artifacts/" + simple[2] + "/zip", query: [] };
    }
  }

  throw new Error("route_not_allowed");
}

function validateQuery(url, route) {
  const params = new URLSearchParams();
  for (const [key, value] of url.searchParams.entries()) {
    if (!route.query.includes(key) || params.has(key)) throw new Error("invalid_query");
    if (key === "per_page" && (!/^\d{1,3}$/.test(value) || Number(value) < 1 || Number(value) > 100)) throw new Error("invalid_query");
    if (key === "page" && (!/^\d{1,3}$/.test(value) || Number(value) < 1 || Number(value) > 20)) throw new Error("invalid_query");
    if (key === "sort" && value !== "updated") throw new Error("invalid_query");
    if (key === "affiliation" && value !== "owner,collaborator,organization_member") throw new Error("invalid_query");
    if (key === "event" && value !== "workflow_dispatch") throw new Error("invalid_query");
    if (key === "state" && value !== "open") throw new Error("invalid_query");
    if (key === "created" && !/^>=[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$/.test(value)) throw new Error("invalid_query");
    if (key === "ref" && !(validSha(value) || safeRef(value))) throw new Error("invalid_query");
    params.append(key, value);
  }
  if (route.key === "contents_read") {
    const ref = params.get("ref");
    if (ref && !validSha(ref) && !validWorkflowPath(route.contentPath)) throw new Error("branch_ref_only_for_workflow_setup");
    if (!ref && !validWorkflowPath(route.contentPath)) throw new Error("immutable_sha_required");
  }
  return params.toString();
}

function objectWithOnlyKeys(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value).every(key => allowed.includes(key));
}

function validTreePath(path) {
  return typeof path === "string" && validContentsPath(path) && validWorkflowPath(path);
}

function validateBody(route, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_json_body");
  if (route.key === "dispatch") {
    if (!objectWithOnlyKeys(body, ["ref", "inputs"]) || !safeRef(body.ref)) throw new Error("invalid_dispatch_body");
    if (body.inputs !== undefined) {
      if (!body.inputs || typeof body.inputs !== "object" || Array.isArray(body.inputs) ||
          Object.keys(body.inputs).length > 20) throw new Error("invalid_dispatch_inputs");
      for (const [key, value] of Object.entries(body.inputs)) {
        if (!/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(key) || typeof value !== "string" || value.length > 512) {
          throw new Error("invalid_dispatch_inputs");
        }
      }
    }
    return;
  }
  if (route.key === "git_refs") {
    if (!objectWithOnlyKeys(body, ["ref", "sha"]) ||
        typeof body.ref !== "string" || !body.ref.startsWith("refs/heads/") ||
        !safeRef(body.ref.slice("refs/heads/".length)) || !validSha(body.sha)) throw new Error("invalid_git_ref_body");
    return;
  }
  if (route.key === "git_blobs") {
    if (!objectWithOnlyKeys(body, ["content", "encoding"]) ||
        typeof body.content !== "string" || body.content.length > 1400000 ||
        !["utf-8", "base64"].includes(body.encoding)) throw new Error("invalid_git_blob_body");
    return;
  }
  if (route.key === "git_trees") {
    if (!objectWithOnlyKeys(body, ["base_tree", "tree"]) ||
        (body.base_tree !== undefined && !validSha(body.base_tree)) ||
        !Array.isArray(body.tree) || body.tree.length > 100) throw new Error("invalid_git_tree_body");
    for (const entry of body.tree) {
      if (!objectWithOnlyKeys(entry, ["path", "mode", "type", "sha"]) ||
          !validTreePath(entry.path) || !["100644", "100755"].includes(entry.mode) ||
          entry.type !== "blob" || !validSha(entry.sha)) throw new Error("invalid_git_tree_entry");
    }
    return;
  }
  if (route.key === "git_commits") {
    if (!objectWithOnlyKeys(body, ["message", "tree", "parents"]) ||
        typeof body.message !== "string" || body.message.length > 2000 ||
        !validSha(body.tree) || !Array.isArray(body.parents) || body.parents.length > 10 ||
        !body.parents.every(validSha)) throw new Error("invalid_git_commit_body");
    return;
  }
  if (route.key === "contents_write") {
    if (!objectWithOnlyKeys(body, ["message", "content", "branch", "sha"]) ||
        typeof body.message !== "string" || body.message.length > 2000 ||
        typeof body.content !== "string" || body.content.length > 1400000 ||
        !safeRef(body.branch) || (body.sha !== undefined && !validSha(body.sha))) {
      throw new Error("invalid_contents_write_body");
    }
    return;
  }
  if (route.key === "create_pull") {
    if (!objectWithOnlyKeys(body, ["title", "head", "base", "body", "maintainer_can_modify"]) ||
        typeof body.title !== "string" || !body.title.trim() || body.title.length > 250 ||
        typeof body.head !== "string" || !safeRef(body.head) ||
        typeof body.base !== "string" || !safeRef(body.base) ||
        (body.body !== undefined && (typeof body.body !== "string" || body.body.length > 20000)) ||
        (body.maintainer_can_modify !== undefined && typeof body.maintainer_can_modify !== "boolean")) {
      throw new Error("invalid_pull_request_body");
    }
    return;
  }
  throw new Error("write_route_not_supported");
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
      signal: request.signal,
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
      signal: request.signal,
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
      if (!requireAppOrigin(request, env) || rejectCrossSiteFetch(request)) return jsonResponse({ error: "origin_rejected" }, 403);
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
    return fetchArtifactZip(request, upstreamUrl, accessToken);
  }

  let upstream;
  try {
    const headers = { ...safeGitHubHeaders(), Authorization: "Bearer " + accessToken };
    if (isWrite) headers["Content-Type"] = "application/json";
    upstream = await fetch(upstreamUrl, {
      method: route.method,
      headers,
      body: isWrite ? bodyText : undefined,
      redirect: "manual",
      signal: request.signal
    });
  } catch {
    return jsonResponse({ error: isWrite ? "mutation_outcome_uncertain" : "github_unavailable" }, 503);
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
      })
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
      headers: { ...safeGitHubHeaders(), Authorization: "Bearer " + accessToken }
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
  if (!requireAppOrigin(request, env) || rejectCrossSiteFetch(request)) {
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

function staticPathIsSafe(pathname) {
  return pathname.split("/").every((part, index) => {
    if (!part) return true;
    try {
      const value = decodeURIComponent(part);
      return value !== "." && value !== ".." && !value.includes("/") && !value.includes("\\") &&
        !value.includes("\0") && !/[\u0000-\u001f\u007f]/.test(value);
    } catch {
      return false;
    }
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
  if (!staticPathIsSafe(url.pathname)) return jsonResponse({ error: "invalid_static_path" }, 400);

  const basePath = env.PAGES_BASE_PATH;
  const path = url.pathname === "/" ? basePath + "/" : basePath + url.pathname;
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
      signal: request.signal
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
