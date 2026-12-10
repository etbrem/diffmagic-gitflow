import { encodeRepoPath } from './viewer-github.mjs';
import {
  TARGET_WORKFLOW_PATH,
  classifyInstallation,
  classifyWorkflowFile,
  installBranchName
} from './viewer-install.mjs';

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function getDefaultBranchHead(client, fullName, defaultBranch) {
  const ref = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`);
  return ref.object?.sha || null;
}

export async function repositoryHasHead(client, fullName, defaultBranch) {
  try {
    await getDefaultBranchHead(client, fullName, defaultBranch);
    return true;
  } catch (error) {
    if (String(error.message).includes('not found')) return false;
    throw error;
  }
}

async function refExists(client, fullName, branch) {
  try {
    await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/ref/heads/${encodeURIComponent(branch)}`);
    return true;
  } catch (error) {
    if (String(error.message).includes('not found')) return false;
    throw error;
  }
}

export const INSTALL_BRANCH_CANDIDATE_LIMIT = 8;

export function installBranchCandidateNames(preferredBranch, { seed = Date.now() } = {}) {
  const candidates = [preferredBranch];
  for (let attempt = 1; attempt < INSTALL_BRANCH_CANDIDATE_LIMIT; attempt += 1) {
    candidates.push(`${preferredBranch}-${String(seed + attempt).slice(-6)}`);
  }
  return candidates;
}

export function isReferenceAlreadyExistsError(error) {
  const message = String(error?.message || '').toLowerCase();
  return message.includes('reference already exists') || message.includes('already exists');
}

async function createBranch(client, fullName, branch, baseSha) {
  const response = await client.api(`/repos/${encodeRepoPath(fullName)}/git/refs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha })
  });
  if (response.ok) return;
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  const detail = payload?.message ? String(payload.message) : '';
  if (response.status === 422 && /already exists/i.test(detail)) {
    const error = new Error(`Reference already exists for refs/heads/${branch}`);
    error.referenceAlreadyExists = true;
    throw error;
  }
  const failure = new Error(detail || `Failed to create branch ${branch} (${response.status}).`);
  failure.httpStatus = response.status;
  throw failure;
}

/**
 * Create the first commit and default-branch ref on a repository with no branches.
 * GitHub rejects Contents API writes when no ref exists; use Git Data API instead.
 */
export async function bootstrapEmptyRepository(client, fullName, defaultBranch, files) {
  const slug = encodeRepoPath(fullName);
  const treeEntries = [];
  for (const file of files) {
    const blob = await client.apiJson(`/repos/${slug}/git/blobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: file.content, encoding: 'utf-8' })
    });
    treeEntries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const tree = await client.apiJson(`/repos/${slug}/git/trees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tree: treeEntries })
  });
  const commit = await client.apiJson(`/repos/${slug}/git/commits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Bootstrap Diffmagic consumer workflow',
      tree: tree.sha,
      parents: []
    })
  });
  await client.apiJson(`/repos/${slug}/git/refs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${defaultBranch}`, sha: commit.sha })
  });
  return { commitSha: commit.sha, branch: defaultBranch, files: files.map(file => file.path) };
}

function decodeContents(meta) {
  if (meta.encoding === 'base64' && typeof meta.content === 'string') {
    const bytes = Uint8Array.from(atob(meta.content.replace(/\s+/g, '')), c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return '';
}

export async function fetchBranchFileMeta(client, fullName, branch, path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const ref = encodeURIComponent(branch);
  const meta = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${encodedPath}?ref=${ref}`);
  return { sha: meta.sha, content: decodeContents(meta) };
}

export function planInstallBranchWrites({ planFiles, branchFilesByPath, rows, allowReplace = false }) {
  const writes = [];
  for (const file of planFiles) {
    const branchFile = branchFilesByPath[file.path];
    if (!branchFile) {
      writes.push({ ...file, mode: 'create' });
      continue;
    }
    const comparison = classifyWorkflowFile({
      expectedPath: file.path,
      expectedContent: file.content,
      remoteContent: branchFile.content
    });
    if (comparison.status === 'current') continue;
    if (comparison.status === 'conflict' && !allowReplace) {
      throw new Error(`Install branch already contains a conflicting ${file.path}. Resolve the branch manually before retrying.`);
    }
    writes.push({ ...file, mode: comparison.status === 'conflict' ? 'replace' : 'update', sha: branchFile.sha });
  }
  return writes;
}

async function putFile(client, fullName, { path, content, branch, sha = null }) {
  const body = {
    message: sha ? `Update ${path}` : `Add ${path}`,
    content: utf8ToBase64(content),
    branch
  };
  if (sha) body.sha = sha;
  return client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

async function openPullRequest(client, fullName, { head, base, title, body }) {
  const response = await client.api(`/repos/${encodeRepoPath(fullName)}/pulls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, head, base, body, maintainer_can_modify: true })
  });
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const detail = payload?.message ? String(payload.message) : `HTTP ${response.status}`;
    const error = new Error(`Pull request creation failed: ${detail}`);
    error.httpStatus = response.status;
    throw error;
  }
  return payload;
}

export async function resolveInstallBranch(client, fullName, preferredBranch, baseSha, options = {}) {
  const candidates = installBranchCandidateNames(preferredBranch, options);
  const occupied = [];
  for (const candidate of candidates) {
    if (await refExists(client, fullName, candidate)) {
      occupied.push(candidate);
      continue;
    }
    try {
      await createBranch(client, fullName, candidate, baseSha);
      return {
        branch: candidate,
        created: true,
        branchCollision: occupied[0] || null,
        message: occupied.length
          ? `Install branch ${occupied.join(', ')} already existed; created ${candidate} instead.`
          : null
      };
    } catch (error) {
      if (error.referenceAlreadyExists || isReferenceAlreadyExistsError(error)) {
        occupied.push(candidate);
        continue;
      }
      throw error;
    }
  }
  throw new Error(
    `Could not create an install branch after ${INSTALL_BRANCH_CANDIDATE_LIMIT} attempts. Resolve or delete stale diffmagic/install-* branches and try again.`
  );
}

/**
 * User-initiated install: adds missing files; replacement is permitted only after
 * the caller's explicit confirmation and only on the dedicated install branch.
 */
export async function executeRepositoryInstall(client, fullName, assessment) {
  const plan = assessment.plan;
  if (!plan.allowed) {
    if (plan.message) throw new Error(plan.message);
    if (plan.reason === 'conflict') {
      throw new Error(`Installation blocked: ${plan.conflicts.length} conflicting file(s) must be resolved manually.`);
    }
    throw new Error('Installation is blocked for the current repository state.');
  }
  if (plan.action === 'noop') {
    return { status: 'noop', message: plan.message || 'Nothing to install for the current repository state.' };
  }

  const defaultBranch = assessment.defaultBranch;
  const hasHead = assessment.initialized;

  if (!hasHead) {
    const boot = await bootstrapEmptyRepository(client, fullName, defaultBranch, plan.files);
    return {
      status: 'bootstrapped',
      branch: boot.branch,
      commitSha: boot.commitSha,
      files: boot.files,
      message: `Created the initial commit ${boot.commitSha.slice(0, 7)} directly on ${defaultBranch} with ${plan.files.length} missing file(s) after your confirmation. This bootstrap path does not create a separate feature branch and does not open a pull request (there is no other base branch to target).`
    };
  }

  const baseSha = await getDefaultBranchHead(client, fullName, defaultBranch);
  let installBranch;
  let branchResult;
  const reusablePull = assessment.reusablePull || null;
  if (reusablePull?.head?.ref) {
    installBranch = reusablePull.head.ref;
    branchResult = {
      branch: installBranch,
      created: false,
      reused: true,
      message: `Reusing open install branch ${installBranch}.`
    };
  } else {
    const preferredBranch = installBranchName();
    branchResult = await resolveInstallBranch(client, fullName, preferredBranch, baseSha);
    installBranch = branchResult.branch;
  }
  const branchFilesByPath = {};
  for (const file of plan.files) {
    try {
      branchFilesByPath[file.path] = await fetchBranchFileMeta(client, fullName, installBranch, file.path);
    } catch (error) {
      if (!String(error.message).includes('not found')) throw error;
      branchFilesByPath[file.path] = null;
    }
  }
  const branchWrites = planInstallBranchWrites({
    planFiles: plan.files,
    branchFilesByPath,
    rows: assessment.rows || classifyInstallation({}),
    allowReplace: plan.action === 'replace'
  });
  if (!branchWrites.length) {
    if (reusablePull?.html_url) {
      return {
        status: 'pull-request',
        branch: installBranch,
        base: defaultBranch,
        pullNumber: reusablePull.number,
        pullUrl: reusablePull.html_url,
        files: [],
        reused: true,
        message: `Install branch ${installBranch} already contains the requested file(s). Existing PR: ${reusablePull.html_url}`
      };
    }
    return { status: 'noop', message: `Install branch ${installBranch} already contains the requested file(s).` };
  }

  const partial = [];
  for (const file of branchWrites) {
    try {
      await putFile(client, fullName, {
        path: file.path,
        content: file.content,
        branch: installBranch,
        sha: file.sha || null
      });
      partial.push({ path: file.path, status: 'written', mode: file.mode });
    } catch (error) {
      partial.push({ path: file.path, status: 'failed', error: error.message, mode: file.mode });
    }
  }
  const failed = partial.filter(item => item.status === 'failed');
  if (failed.length) {
    return {
      status: 'partial',
      branch: installBranch,
      base: defaultBranch,
      files: partial,
      branchCollision: branchResult.branchCollision || null,
      message: `Wrote ${partial.length - failed.length}/${branchWrites.length} file(s) on ${installBranch}; ${failed.length} failed. No pull request was opened.`
    };
  }

  if (reusablePull?.html_url) {
    return {
      status: 'pull-request',
      branch: installBranch,
      base: defaultBranch,
      pullNumber: reusablePull.number,
      pullUrl: reusablePull.html_url,
      files: plan.files.map(file => file.path),
      reused: true,
      message: branchResult.message || `Updated existing open install pull request ${reusablePull.html_url}.`
    };
  }

  let pull = null;
  try {
    const replacingExisting = plan.action === 'replace';
    pull = await openPullRequest(client, fullName, {
      head: installBranch,
      base: defaultBranch,
      title: replacingExisting ? 'Update Diffmagic consumer workflow' : 'Add Diffmagic consumer workflow',
      body: replacingExisting
        ? `Replaces the existing ${TARGET_WORKFLOW_PATH} with the recommended Diffmagic consumer workflow after explicit user confirmation. The default branch is unchanged until this pull request is reviewed and merged.`
        : 'Installs the recommended Diffmagic workflow_dispatch caller workflow. Existing files were left unchanged; only missing paths were added on this branch.'
    });
  } catch (error) {
    return {
      status: 'branch-only',
      branch: installBranch,
      base: defaultBranch,
      files: plan.files.map(file => file.path),
      branchCollision: branchResult.branchCollision || null,
      message: branchResult.message || `Branch ${installBranch} was created with missing files, but opening a pull request failed: ${error.message}`
    };
  }

  return {
    status: 'pull-request',
    branch: installBranch,
    base: defaultBranch,
    pullNumber: pull.number,
    pullUrl: pull.html_url,
    files: plan.files.map(file => file.path),
    branchCollision: branchResult.branchCollision || null,
    message: branchResult.message || null
  };
}