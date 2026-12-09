import { encodeRepoPath } from './viewer-github.mjs';
import { INSTALL_ARTIFACTS, buildInstallPlan, installBranchName } from './viewer-install.mjs';

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function fetchRemoteInstallFiles(client, fullName) {
  const remoteFiles = {};
  for (const path of INSTALL_ARTIFACTS.map(item => item.path)) {
    try {
      const meta = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`);
      if (meta.encoding === 'base64' && typeof meta.content === 'string') {
        const bytes = Uint8Array.from(atob(meta.content.replace(/\s+/g, '')), c => c.charCodeAt(0));
        remoteFiles[path] = new TextDecoder().decode(bytes);
      }
    } catch (error) {
      if (!String(error.message).includes('not found')) throw error;
    }
  }
  return remoteFiles;
}

async function getDefaultBranchHead(client, fullName, defaultBranch) {
  const ref = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`);
  return ref.object?.sha || null;
}

async function repositoryHasHead(client, fullName, defaultBranch) {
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

async function createBranch(client, fullName, branch, baseSha) {
  await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/refs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha })
  });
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

async function putFile(client, fullName, { path, content, branch }) {
  return client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `Add ${path}`,
      content: utf8ToBase64(content),
      branch
    })
  });
}

async function openPullRequest(client, fullName, { head, base, title, body }) {
  return client.apiJson(`/repos/${encodeRepoPath(fullName)}/pulls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, head, base, body, maintainer_can_modify: true })
  });
}

export async function resolveInstallBranch(client, fullName, preferredBranch, baseSha) {
  if (!(await refExists(client, fullName, preferredBranch))) {
    await createBranch(client, fullName, preferredBranch, baseSha);
    return { branch: preferredBranch, created: true };
  }
  const suffix = String(Date.now()).slice(-6);
  const alt = `${preferredBranch}-${suffix}`;
  await createBranch(client, fullName, alt, baseSha);
  return {
    branch: alt,
    created: true,
    branchCollision: preferredBranch,
    message: `Install branch ${preferredBranch} already exists; used ${alt} instead.`
  };
}

/**
 * User-initiated install: missing files only, never overwrites conflicts or current files.
 */
export async function executeRepositoryInstall(client, fullName, rows) {
  const plan = buildInstallPlan(rows);
  if (!plan.allowed) {
    throw new Error(`Installation blocked: ${plan.conflicts.length} conflicting file(s) must be resolved manually.`);
  }
  if (plan.action === 'noop') {
    return { status: 'noop', message: 'All tracked files already match the recommended template.' };
  }

  const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
  const defaultBranch = repository.default_branch || 'main';
  const hasHead = await repositoryHasHead(client, fullName, defaultBranch);

  if (!hasHead) {
    const boot = await bootstrapEmptyRepository(client, fullName, defaultBranch, plan.files);
    return {
      status: 'bootstrapped',
      branch: boot.branch,
      commitSha: boot.commitSha,
      files: boot.files,
      message: `Created initial commit ${boot.commitSha.slice(0, 7)} on ${defaultBranch} with ${plan.files.length} file(s). A pull request is not possible until a base branch exists; open one manually from the new branch if your policy requires review.`
    };
  }

  const baseSha = await getDefaultBranchHead(client, fullName, defaultBranch);
  const preferredBranch = installBranchName();
  const branchResult = await resolveInstallBranch(client, fullName, preferredBranch, baseSha);
  const installBranch = branchResult.branch;
  const partial = [];
  for (const file of plan.files) {
    try {
      await putFile(client, fullName, { path: file.path, content: file.content, branch: installBranch });
      partial.push({ path: file.path, status: 'written' });
    } catch (error) {
      partial.push({ path: file.path, status: 'failed', error: error.message });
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
      message: `Wrote ${partial.length - failed.length}/${plan.files.length} file(s) on ${installBranch}; ${failed.length} failed.`
    };
  }

  let pull = null;
  try {
    pull = await openPullRequest(client, fullName, {
      head: installBranch,
      base: defaultBranch,
      title: 'Add Diffmagic consumer workflow',
      body: 'Installs the recommended Diffmagic workflow_dispatch + push + pull_request caller workflow. Current files were left unchanged; only missing paths were added on this branch.'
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