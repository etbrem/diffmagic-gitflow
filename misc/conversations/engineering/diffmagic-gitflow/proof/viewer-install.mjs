import {
  CENTRAL_SLUG,
  CENTRAL_WORKFLOW_SHA,
  CONSUMER_WORKFLOW_FILENAME,
  REUSABLE_WORKFLOW_PATH
} from './viewer-config.mjs';

export const TARGET_WORKFLOW_PATH = `.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`;
export const INSTALL_BRANCH_PREFIX = 'diffmagic/install-';

export function consumerWorkflowTemplate() {
  return `name: Diffmagic

run-name: >-
  \${{ github.event_name == 'workflow_dispatch'
      && format('diffmagic-req-{0}', inputs.request_id)
      || github.event_name == 'pull_request'
        && format('Diffmagic PR #{0}', github.event.pull_request.number)
        || format('Diffmagic push {0}', github.sha) }}

on:
  workflow_dispatch:
    inputs:
      before:
        description: Full 40-character commit SHA for the before side
        required: true
        type: string
      after:
        description: Full 40-character commit SHA for the after side
        required: true
        type: string
      request_id:
        description: Correlation ID from the Diffmagic viewer
        required: true
        type: string
  push:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  diffmagic:
    if: >-
      github.event_name == 'workflow_dispatch'
      || (github.event_name == 'push' && github.event.before != '0000000000000000000000000000000000000000')
      || (github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository)
    permissions:
      contents: read
    uses: ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@${CENTRAL_WORKFLOW_SHA}
    with:
      source_repository: \${{ github.repository }}
      before: \${{ github.event_name == 'workflow_dispatch' && inputs.before || github.event_name == 'push' && github.event.before || github.event.pull_request.base.sha }}
      after: \${{ github.event_name == 'workflow_dispatch' && inputs.after || github.event_name == 'push' && github.sha || github.event.pull_request.head.sha }}
      artifact_prefix: \${{ github.event_name == 'workflow_dispatch' && format('req-{0}', inputs.request_id) || github.event_name == 'push' && format('push-{0}-a{1}', github.run_number, github.run_attempt) || format('pr-{0}-a{1}', github.event.pull_request.number, github.run_attempt) }}
`;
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
  'Install requires GitHub Contents write permission to read workflow files, create a branch, commit missing files, and open a pull request. Repository branch rulesets, required reviews, status checks, and Actions policy still govern whether the PR can merge or call the central reusable workflow.';

export const INSTALL_POLICY_NOTE =
  `The consumer workflow calls ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@${CENTRAL_WORKFLOW_SHA}. Organization or repository Actions policy may block reusable workflows from private or outside repositories even when the PR merges successfully.`;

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

export function buildMatureInstallPlan({ rows, integrations = [] }) {
  const conflicts = rows.filter(row => row.file.status === 'conflict');
  if (conflicts.length) {
    return { allowed: false, reason: 'conflict', conflicts, files: [] };
  }

  const confirmed = integrations.filter(item => item.status === 'confirmed');
  const reviewRequired = integrations.filter(item => item.status === 'review-required');
  const uncertain = integrations.filter(item => item.status === 'uncertain');
  const missing = rows.filter(row => row.file.status === 'missing');
  const current = rows.filter(row => row.file.status === 'current');

  if (confirmed.length) {
    const confirmedAtTarget = confirmed.some(item => item.path === TARGET_WORKFLOW_PATH);
    if (confirmedAtTarget && current.length && !missing.length) {
      return {
        allowed: true,
        action: 'noop',
        reason: 'already-integrated',
        files: [],
        integrations: confirmed,
        reviewRequired,
        uncertain
      };
    }
    return {
      allowed: false,
      reason: 'already-integrated',
      files: [],
      integrations: confirmed,
      reviewRequired,
      uncertain,
      message: `An existing Diffmagic integration was detected at ${confirmed.map(item => item.path).join(', ')}. Inspect that workflow before adding a second caller.`
    };
  }

  if (!missing.length) {
    return {
      allowed: true,
      action: 'noop',
      reason: 'current',
      files: [],
      integrations: confirmed,
      reviewRequired,
      uncertain
    };
  }

  return {
    allowed: true,
    action: 'install',
    reason: 'missing-target',
    files: missing.map(row => ({ path: row.path, content: row.content })),
    integrations: confirmed,
    reviewRequired,
    uncertain
  };
}

/** @deprecated use buildMatureInstallPlan */
export function buildInstallPlan(rows, options = {}) {
  return buildMatureInstallPlan({ rows, integrations: options.integrations || [] });
}

export function canAutoInstall(rows, options = {}) {
  const plan = buildMatureInstallPlan({ rows, integrations: options.integrations || [] });
  return plan.allowed && plan.action === 'install';
}

export function canOfferInstall(plan) {
  return plan.allowed && plan.action === 'install';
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
  if (assessment.integrations.length) {
    lines.push(`Detected Diffmagic integration(s): ${assessment.integrations.map(item => `${item.path} (${item.status})`).join(', ')}`);
  } else {
    lines.push('Detected Diffmagic integrations: none confirmed');
  }
  if (assessment.reviewRequired.length) {
    lines.push(`Review candidates: ${assessment.reviewRequired.map(item => item.path).join(', ')}`);
  }
  if (assessment.uncertain.length) {
    lines.push(`Uncertain candidates: ${assessment.uncertain.map(item => item.path).join(', ')}`);
  }
  if (assessment.existingPull?.html_url) {
    lines.push(`Open install PR: ${assessment.existingPull.html_url}`);
  }
  return lines;
}