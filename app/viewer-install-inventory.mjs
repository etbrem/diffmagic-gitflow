import { encodeRepoPath } from './viewer-github.mjs';
import {
  INSTALL_BRANCH_PREFIX,
  INSTALL_POLICY_NOTE,
  INSTALL_PERMISSIONS_NOTE,
  TARGET_WORKFLOW_PATH,
  buildMatureInstallPlan,
  classifyInstallation,
  installationSummary
} from './viewer-install.mjs';
import { repositoryHasHead } from './viewer-install-apply.mjs';

function decodeContents(meta) {
  if (meta.encoding === 'base64' && typeof meta.content === 'string') {
    const bytes = Uint8Array.from(atob(meta.content.replace(/\s+/g, '')), c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return '';
}

export async function fetchWorkflowFileContent(client, fullName, path, ref = '') {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const suffix = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  const meta = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${encoded}${suffix}`);
  return decodeContents(meta);
}

export async function listRepositoryWorkflowFiles(client, fullName) {
  const slug = encodeRepoPath(fullName);
  const inventory = [];

  async function walk(relativePath) {
    const encoded = relativePath.split('/').map(encodeURIComponent).join('/');
    let entries;
    try {
      entries = await client.apiJson(`/repos/${slug}/contents/${encoded}`);
    } catch (error) {
      if (String(error.message).includes('not found')) return;
      throw error;
    }
    const items = Array.isArray(entries) ? entries : [entries];
    if (items.length >= 1000) {
      throw new Error(`Workflow inventory for ${relativePath} may be incomplete (GitHub Contents API 1,000 entry cap).`);
    }
    for (const item of items) {
      if (item.type === 'file' && /\.ya?ml$/i.test(item.name)) {
        inventory.push({ path: item.path, sha: item.sha, size: item.size });
      } else if (item.type === 'dir') {
        await walk(item.path);
      }
    }
  }

  await walk('.github/workflows');
  return inventory.sort((a, b) => a.path.localeCompare(b.path));
}

export async function loadWorkflowContents(client, fullName, inventory) {
  const contentsByPath = {};
  for (const item of inventory) {
    contentsByPath[item.path] = await fetchWorkflowFileContent(client, fullName, item.path);
  }
  return contentsByPath;
}

export function isSameRepositoryPullHead(pull, fullName) {
  return pull?.head?.repo?.full_name === fullName;
}

export function isInstallPullCandidate(pull, fullName, defaultBranch) {
  if (!isSameRepositoryPullHead(pull, fullName)) return false;
  return (pull.head?.ref || '').startsWith(INSTALL_BRANCH_PREFIX) && pull.base?.ref === defaultBranch;
}

export async function findOpenInstallPullRequest(client, fullName, defaultBranch) {
  const slug = encodeRepoPath(fullName);
  const matches = [];
  let incomplete = false;
  for (let page = 1; page <= 2; page += 1) {
    const pulls = await client.apiJson(`/repos/${slug}/pulls?state=open&per_page=100&page=${page}`);
    if (!pulls.length) break;
    for (const pull of pulls) {
      if (isInstallPullCandidate(pull, fullName, defaultBranch)) matches.push(pull);
    }
    if (pulls.length < 100) return finalizePullMatches(matches, false);
    if (page === 2) incomplete = true;
  }
  return finalizePullMatches(matches, incomplete);
}

function finalizePullMatches(matches, incomplete) {
  if (!matches.length) return incomplete ? { ambiguous: true, incomplete: true, pulls: [] } : null;
  if (matches.length === 1) return { ...matches[0], incomplete };
  return { ambiguous: true, incomplete, pulls: matches };
}

export function selectReusableInstallPull(existingPull, fullName) {
  if (!existingPull || existingPull.ambiguous) return null;
  return isSameRepositoryPullHead(existingPull, fullName) ? existingPull : null;
}

export async function analyzeRepositoryInstall(client, fullName) {
  const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
  const defaultBranch = repository.default_branch || 'main';
  const initialized = await repositoryHasHead(client, fullName, defaultBranch);
  const inventory = initialized ? await listRepositoryWorkflowFiles(client, fullName) : [];
  const workflowContents = initialized ? await loadWorkflowContents(client, fullName, inventory) : {};
  const remoteTarget = workflowContents[TARGET_WORKFLOW_PATH] ?? null;
  const rows = classifyInstallation({ [TARGET_WORKFLOW_PATH]: remoteTarget });
  const summary = installationSummary(rows);
  const plan = buildMatureInstallPlan({ rows });
  const existingPull = initialized ? await findOpenInstallPullRequest(client, fullName, defaultBranch) : null;
  const reusablePull = selectReusableInstallPull(existingPull, fullName);
  const pullListingNote = existingPull?.incomplete
    ? 'Open PR listing stopped after 200 results; an existing install PR may have been missed.'
    : null;

  return {
    repository,
    defaultBranch,
    initialized,
    inventory,
    workflowContents,
    rows,
    summary,
    plan,
    existingPull,
    reusablePull,
    pullListingNote,
    permissionsNote: INSTALL_PERMISSIONS_NOTE,
    policyNote: INSTALL_POLICY_NOTE,
    targetPath: TARGET_WORKFLOW_PATH
  };
}