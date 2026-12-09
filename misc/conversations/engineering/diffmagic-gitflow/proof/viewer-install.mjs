import {
  CENTRAL_SLUG,
  CENTRAL_WORKFLOW_SHA,
  CONSUMER_WORKFLOW_FILENAME
} from './viewer-config.mjs';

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
    uses: ${CENTRAL_SLUG}/.github/workflows/run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}
    with:
      source_repository: \${{ github.repository }}
      before: \${{ github.event_name == 'workflow_dispatch' && inputs.before || github.event_name == 'push' && github.event.before || github.event.pull_request.base.sha }}
      after: \${{ github.event_name == 'workflow_dispatch' && inputs.after || github.event_name == 'push' && github.sha || github.event.pull_request.head.sha }}
      artifact_prefix: \${{ github.event_name == 'workflow_dispatch' && format('req-{0}', inputs.request_id) || github.event_name == 'push' && format('push-{0}-a{1}', github.run_number, github.run_attempt) || format('pr-{0}-a{1}', github.event.pull_request.number, github.run_attempt) }}
`;
}

export const INSTALL_ARTIFACTS = [
  {
    path: `.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`,
    label: 'Consumer Diffmagic workflow',
    required: true,
    template: consumerWorkflowTemplate
  }
];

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

export function installationSummary(rows) {
  const counts = { current: 0, missing: 0, conflict: 0 };
  for (const row of rows) counts[row.file.status] = (counts[row.file.status] || 0) + 1;
  return counts;
}

export function canAutoInstall(rows) {
  return rows.every(row => row.file.status === 'missing' || row.file.status === 'current');
}

export function buildInstallPlan(rows) {
  const conflicts = rows.filter(row => row.file.status === 'conflict');
  if (conflicts.length) {
    return { allowed: false, reason: 'conflict', conflicts };
  }
  const missing = rows.filter(row => row.file.status === 'missing');
  if (!missing.length) {
    return { allowed: true, action: 'noop', files: [] };
  }
  return {
    allowed: true,
    action: 'install',
    files: missing.map(row => ({ path: row.path, content: row.content }))
  };
}

export function installBranchName() {
  return `diffmagic/install-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
}