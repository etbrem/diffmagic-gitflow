import {
  CENTRAL_SLUG,
  CENTRAL_INSTALL_WORKFLOW_SHA,
  CENTRAL_WORKFLOW_SHA,
  CONSUMER_WORKFLOW_FILENAME,
  REUSABLE_WORKFLOW_PATH
} from './viewer-config.mjs?v=22d84a0417aa8adf1b68e976587194b430af2d80';

export const TARGET_WORKFLOW_PATH = `.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`;
export const INSTALL_BRANCH_PREFIX = 'diffmagic/install-';

export function consumerWorkflowTemplate() {
  return `# Consumer workflow installed by the Diffmagic viewer.
# Both reusable workflows are pinned to immutable full commit SHAs.
name: Diffmagic

run-name: diffmagic-req-\${{ inputs.request_id }}-before-\${{ inputs.before || 'none' }}-after-\${{ inputs.after || 'none' }}

on:
  workflow_dispatch:
    inputs:
      mode:
        description: Prepare the repository cache, or compare commits using the existing cache
        required: true
        type: choice
        options:
          - cache
          - compare
        default: compare
      before:
        description: Full 40-character commit SHA for the before side (compare mode)
        required: false
        type: string
      after:
        description: Full 40-character commit SHA for the after side (compare mode)
        required: false
        type: string
      request_id:
        description: Correlation ID from the Diffmagic viewer (do not set manually)
        required: true
        type: string

permissions:
  contents: read

jobs:
  prepare-cache:
    if: inputs.mode == 'cache'
    permissions:
      contents: read
    uses: etbrem/diffmagic-gitflow/.github/workflows/install-diffmagic.yml@${CENTRAL_INSTALL_WORKFLOW_SHA}
    with:
      cache_only: true

  diffmagic:
    if: inputs.mode == 'compare'
    permissions:
      contents: read
    uses: etbrem/diffmagic-gitflow/.github/workflows/run-diffmagic.yml@e9dc4d8ac22ac07f058dc03d4ef2ca3a5cd0c5d2
    with:
      source_repository: \${{ github.repository }}
      before: \${{ inputs.before }}
      after: \${{ inputs.after }}
      artifact_prefix: \${{ format('req-{0}', inputs.request_id) }}
`
}

export const INSTALL_ARTIFACTS = [
  {
    path: TARGET_WORKFLOW_PATH,
    label: 'Consumer Diffmagic workflow',
    required: true,
    template: consumerWorkflowTemplate
  }
];

export const INSTALL_PERMISSIONS_NOTE =
  'Install requires Contents read to list workflow files, Contents write to create branches/commits/update files, and Pull requests write (or equivalent) to open a pull request. Repository rulesets and Actions policy still govern merge and reusable-workflow use.';

export const INSTALL_POLICY_NOTE =
  `The consumer workflow exposes cache preparation as an explicit mode through the pinned builder ${CENTRAL_SLUG}/.github/workflows/install-diffmagic.yml@${CENTRAL_INSTALL_WORKFLOW_SHA}. Compare mode runs the pinned comparison workflow ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@${CENTRAL_WORKFLOW_SHA} against caches already prepared for this repository; it does not run the cache builder. Organization or repository Actions policy may block reusable workflows from private or outside repositories even when the PR merges successfully.`;

const CENTRAL_USES_PREFIX = `${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@`;

function normalizeNewlines(text) {
  return String(text || '').replace(/\r\n/g, '\n').trimEnd() + '\n';
}

export function classifyWorkflowFile({ expectedPath, expectedContent, remoteContent }) {
  if (remoteContent == null) return { status: 'missing', path: expectedPath };
  const a = normalizeNewlines(expectedContent);
  const b = normalizeNewlines(remoteContent);
  if (a === b) return { status: 'current', path: expectedPath };
  return { status: 'conflict', path: expectedPath, detail: 'Remote workflow differs from the recommended template. The installer will not overwrite it automatically.' };
}

export function classifyWorkflowIntegration(path, content) {
  const text = String(content || '');
  if (!text.trim()) return { path, status: 'none' };

  const pinnedNeedle = `${CENTRAL_USES_PREFIX}${CENTRAL_WORKFLOW_SHA}`;
  if (text.includes(pinnedNeedle)) {
    return {
      path,
      status: 'confirmed',
      detail: 'References the pinned central Diffmagic reusable workflow.'
    };
  }

  const usesMatch = text.match(new RegExp(`uses:\\s*${CENTRAL_SLUG.replace('/', '\\/')}/${REUSABLE_WORKFLOW_PATH.replace(/\./g, '\\.')}@([^\\s#'"]+)`, 'i'));
  if (usesMatch) {
    return {
      path,
      status: 'review-required',
      ref: usesMatch[1],
      detail: `References the central reusable workflow at @${usesMatch[1]} (not the recommended pin ${CENTRAL_WORKFLOW_SHA.slice(0, 7)}).`
    };
  }

  if (/\bdiffmagic\b/i.test(text) || /\bdiffmagic\b/i.test(path)) {
    return {
      path,
      status: 'uncertain',
      detail: 'Mentions Diffmagic or uses a similar name without a confirmed central reusable-workflow uses: reference.'
    };
  }

  return { path, status: 'none' };
}

export function classifyInstallation(remoteFilesByPath) {
  return INSTALL_ARTIFACTS.map(item => {
    const content = item.template();
    const remote = remoteFilesByPath[item.path];
    const file = classifyWorkflowFile({
      expectedPath: item.path,
      expectedContent: content,
      remoteContent: remote
    });
    return { ...item, content, file };
  });
}

export function discoverIntegrations(workflowFilesByPath) {
  const integrations = [];
  for (const [path, content] of Object.entries(workflowFilesByPath)) {
    const hit = classifyWorkflowIntegration(path, content);
    if (hit.status !== 'none') integrations.push(hit);
  }
  return integrations.sort((a, b) => a.path.localeCompare(b.path));
}

export function installationSummary(rows) {
  const counts = { current: 0, missing: 0, conflict: 0 };
  for (const row of rows) counts[row.file.status] = (counts[row.file.status] || 0) + 1;
  return counts;
}

export function buildMatureInstallPlan({ rows }) {
  const conflicts = rows.filter(row => row.file.status === 'conflict');
  if (conflicts.length) {
    return {
      allowed: true,
      action: 'replace',
      reason: 'existing-workflow-differs',
      conflicts,
      files: conflicts.map(row => ({ path: row.path, content: row.content })),
      message: `Target workflow ${TARGET_WORKFLOW_PATH} already exists but differs from the recommended template. Explicit confirmation is required before replacing it on an install branch.`
    };
  }

  const missing = rows.filter(row => row.file.status === 'missing');
  if (!missing.length) {
    return {
      allowed: true,
      action: 'reinstall',
      reason: 'already-current',
      files: [],
      message: `Target workflow ${TARGET_WORKFLOW_PATH} is already installed and matches the recommended template.`
    };
  }

  return {
    allowed: true,
    action: 'install',
    reason: 'missing-target',
    files: missing.map(row => ({ path: row.path, content: row.content }))
  };
}

/** @deprecated use buildMatureInstallPlan */
export function buildInstallPlan(rows) {
  return buildMatureInstallPlan({ rows });
}

export function canAutoInstall(rows) {
  const plan = buildMatureInstallPlan({ rows });
  return plan.allowed && ['install', 'reinstall', 'replace'].includes(plan.action);
}

export function canOfferInstall(plan) {
  return plan.allowed && ['install', 'reinstall', 'replace'].includes(plan.action);
}

export function installBranchName() {
  return `${INSTALL_BRANCH_PREFIX}${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
}

export function formatPreflightSummary(assessment) {
  const lines = [];
  lines.push(`Default branch: ${assessment.defaultBranch}`);
  lines.push(`Repository initialized: ${assessment.initialized ? 'yes' : 'no (empty bootstrap path only)'}`);
  const targetStatus = assessment.rows?.[0]?.file?.status || 'unknown';
  lines.push(`Target ${TARGET_WORKFLOW_PATH}: ${targetStatus}`);
  if (targetStatus === 'conflict') lines.push('Target conflicts with the recommended template.');
  lines.push(`Workflow inventory: ${assessment.inventory.length} file(s) under .github/workflows/`);
  if (assessment.pullListingNote) lines.push(assessment.pullListingNote);
  if (assessment.reusablePull?.html_url) {
    lines.push(`Reusable install PR on this repository: ${assessment.reusablePull.html_url}`);
  }
  return lines;
}