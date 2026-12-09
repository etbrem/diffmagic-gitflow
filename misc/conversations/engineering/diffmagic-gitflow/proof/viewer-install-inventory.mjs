import { encodeRepoPath } from './viewer-github.mjs';
import {
  INSTALL_BRANCH_PREFIX,
  INSTALL_POLICY_NOTE,
  INSTALL_PERMISSIONS_NOTE,
  TARGET_WORKFLOW_PATH,
  buildMatureInstallPlan,
  classifyInstallation,
  discoverIntegrations,
  installationSummary
} from './viewer-install.mjs';
async function repositoryHasHead(client, fullName, defaultBranch) {
  try {
    await client.apiJson(`/repos/${encodeRepoPath(fullName)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`);
    return true;
  } catch (error) {
    if (String(error.message).includes('not found')) return false;
    throw error;
  }
}

function decodeContents(meta) {
  if (meta.encoding === 'base64' && typeof meta.content === 'string') {
    const bytes = Uint8Array.from(atob(meta.content.replace(/\s+/g, '')), c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return '';
}

export async function fetchWorkflowFileContent(client, fullName, path) {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const meta = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/contents/${encoded}`);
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
    for (const item of items) {
      if (item.type === 'file' && /\.ya?ml$/i.test(item.name)) {
        inventory.push({ path: item.path, sha: item.sha, size: item.size });
      } else if (item.type === 'dir') {
        await walk(item.path);
      }
    }
  }

  await walk('.github/workflows');
  inventory.sort((a, b) => a.path.localeCompare(b.path));
  return inventory;
}

export async function loadWorkflowContents(client, fullName, inventory) {
  const contentsByPath = {};
  for (const item of inventory) {
    contentsByPath[item.path] = await fetchWorkflowFileContent(client, fullName, item.path);
  }
  return contentsByPath;
}

export async function findOpenInstallPullRequest(client, fullName, defaultBranch) {
  const pulls = await client.apiJson(`/repos/${encodeRepoPath(fullName)}/pulls?state=open&per_page=100`);
  const matches = (pulls || []).filter(pull => {
    const headRef = pull.head?.ref || '';
    return headRef.startsWith(INSTALL_BRANCH_PREFIX) && pull.base?.ref === defaultBranch;
  });
  if (!matches.length) return null;
  if (matches.length === 1) return matches[0];
  return { ambiguous: true, pulls: matches };
}

export async function analyzeRepositoryInstall(client, fullName) {
  const repository = await client.apiJson(`/repos/${encodeRepoPath(fullName)}`);
  const defaultBranch = repository.default_branch || 'main';
  const initialized = await repositoryHasHead(client, fullName, defaultBranch);
  const inventory = initialized ? await listRepositoryWorkflowFiles(client, fullName) : [];
  const workflowContents = initialized ? await loadWorkflowContents(client, fullName, inventory) : {};
  const integrations = discoverIntegrations(workflowContents);
  const reviewRequired = integrations.filter(item => item.status === 'review-required');
  const uncertain = integrations.filter(item => item.status === 'uncertain');
  const remoteTarget = workflowContents[TARGET_WORKFLOW_PATH] ?? null;
  const rows = classifyInstallation({ [TARGET_WORKFLOW_PATH]: remoteTarget });
  const summary = installationSummary(rows);
  const plan = buildMatureInstallPlan({ rows, integrations });
  const existingPull = initialized ? await findOpenInstallPullRequest(client, fullName, defaultBranch) : null;

  return {
    repository,
    defaultBranch,
    initialized,
    inventory,
    workflowContents,
    integrations,
    reviewRequired,
    uncertain,
    rows,
    summary,
    plan,
    existingPull,
    permissionsNote: INSTALL_PERMISSIONS_NOTE,
    policyNote: INSTALL_POLICY_NOTE,
    targetPath: TARGET_WORKFLOW_PATH
  };
}
