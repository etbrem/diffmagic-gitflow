import {
  buildMatureInstallPlan,
  canAutoInstall,
  classifyInstallation,
  consumerWorkflowTemplate,
  formatPreflightSummary
} from './viewer-install.mjs';
import { CENTRAL_INSTALL_WORKFLOW_SHA, CENTRAL_WORKFLOW_SHA, CONSUMER_WORKFLOW_FILENAME } from './viewer-config.mjs';
import { planInstallBranchWrites } from './viewer-install-apply.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const template = consumerWorkflowTemplate();
const target = `.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`;

check(template.includes(`run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}`), 'template-pin', 'consumer template pins comparison workflow SHA');
check(template.includes(`install-diffmagic.yml@${CENTRAL_INSTALL_WORKFLOW_SHA}`), 'template-cache-pin', 'consumer template pins cache builder workflow SHA');
check(template.includes("if: inputs.mode == 'cache'"), 'cache-mode-is-explicit', 'cache preparation runs only in cache mode');
check(!template.includes('needs: prepare-cache'), 'compare-does-not-require-cache-job', 'comparison does not depend on a cache-preparation job');
check(template.includes("if: inputs.mode == 'compare'"), 'compare-mode-gated', 'comparison runs only in compare mode');

const missing = classifyInstallation({});
check(missing[0].file.status === 'missing', 'classify-missing', 'detects missing workflow');
check(buildMatureInstallPlan({ rows: missing }).action === 'install', 'plan-missing-install', 'missing target can install');

const current = classifyInstallation({ [target]: template });
check(current[0].file.status === 'current', 'classify-current', 'detects matching workflow');
const currentPlan = buildMatureInstallPlan({ rows: current });
check(currentPlan.action === 'reinstall', 'plan-current-reinstall', 'already-current target remains explicitly installable');
check(currentPlan.allowed && currentPlan.reason === 'already-current', 'plan-current-confirmable', 'already-installed workflow can enter confirmation path');
check(canAutoInstall(current), 'allow-current-install-action', 'current installation is not disabled by install eligibility');


const conflict = classifyInstallation({ [target]: 'different: true\n' });
const conflictPlan = buildMatureInstallPlan({ rows: conflict });
check(conflictPlan.allowed && conflictPlan.action === 'replace', 'plan-conflict-confirmed-replace', 'existing differing workflow is replaceable only through the confirmation path');
check(canAutoInstall(conflict), 'allow-confirmed-replace', 'existing differing workflow remains install-eligible for explicit confirmation');
const replaceWrites = planInstallBranchWrites({
  planFiles: conflictPlan.files,
  branchFilesByPath: { [target]: { sha: 'f'.repeat(40), content: 'different: true\\n' } },
  rows: conflict,
  allowReplace: true
});
check(replaceWrites.length === 1 && replaceWrites[0].mode === 'replace', 'replace-existing-file-on-branch', 'confirmed replacement updates the existing file on the install branch');
let blockedReplace = false;
try {
  planInstallBranchWrites({
    planFiles: conflictPlan.files,
    branchFilesByPath: { [target]: { sha: 'f'.repeat(40), content: 'different: true\\n' } },
    rows: conflict
  });
} catch {
  blockedReplace = true;
}
check(blockedReplace, 'replacement-requires-explicit-allowance', 'branch conflict remains blocked unless replacement was confirmed');
check(canAutoInstall(missing), 'allow-missing', 'auto install allowed when missing');

const listingWarning = 'Open PR listing stopped after 200 results; an existing install PR may have been missed.';
const preflightLines = formatPreflightSummary({
  defaultBranch: 'main',
  initialized: true,
  rows: missing,
  inventory: ['.github/workflows/ci.yml'],
  pullListingNote: listingWarning,
  reusablePull: null
});
check(preflightLines.includes(listingWarning), 'pull-listing-preflight', 'formatPreflightSummary surfaces pullListingNote');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;