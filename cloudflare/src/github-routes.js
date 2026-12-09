const API_PREFIX = "/api/github";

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

export function routeFor(request) {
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

export function validateQuery(url, route) {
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

export function validateBody(route, body) {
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

