import {
  CENTRAL_SLUG,
  CENTRAL_WORKFLOW_SHA,
  CONSUMER_WORKFLOW_FILENAME
} from './viewer-config.mjs';

export function consumerWorkflowTemplate() {
  return `name: Diffmagic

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
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  diffmagic:
    if: github.event_name == 'workflow_dispatch' || github.event.pull_request.head.repo.full_name == github.repository
    permissions:
      contents: read
    uses: ${CENTRAL_SLUG}/.github/workflows/run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}
    with:
      source_repository: \${{ github.repository }}
      before: \${{ github.event_name == 'workflow_dispatch' && inputs.before || github.event.pull_request.base.sha }}
      after: \${{ github.event_name == 'workflow_dispatch' && inputs.after || github.event.pull_request.head.sha }}
      artifact_prefix: \${{ github.event_name == 'workflow_dispatch' && format('req-{0}', inputs.request_id) || format('pr-{0}-a{1}', github.event.pull_request.number, github.run_attempt) }}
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

/**
 * Whether contents-write installation can proceed without overwriting conflicts.
 */
export function canAutoInstall(rows) {
  return rows.every(row => row.file.status === 'missing' || row.file.status === 'current');
}

export function installBranchName() {
  return `diffmagic/install-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
}