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

async function createBranch(client, fullName, branch, baseSha) {
  await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/refs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha })
  });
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
  const installBranch = installBranchName();

  if (!hasHead) {
    for (const file of plan.files) {
      await putFile(client, fullName, { path: file.path, content: file.content, branch: defaultBranch });
    }
    return {
      status: 'bootstrapped',
      branch: defaultBranch,
      files: plan.files.map(file => file.path),
      message: `Created initial commit on ${defaultBranch} with ${plan.files.length} file(s). Open a PR manually if the repository policy requires one.`
    };
  }

  const baseSha = await getDefaultBranchHead(client, fullName, defaultBranch);
  await createBranch(client, fullName, installBranch, baseSha);
  for (const file of plan.files) {
    await putFile(client, fullName, { path: file.path, content: file.content, branch: installBranch });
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
      message: `Branch ${installBranch} was created with missing files, but opening a pull request failed: ${error.message}`
    };
  }

  return {
    status: 'pull-request',
    branch: installBranch,
    base: defaultBranch,
    pullNumber: pull.number,
    pullUrl: pull.html_url,
    files: plan.files.map(file => file.path)
  };
}