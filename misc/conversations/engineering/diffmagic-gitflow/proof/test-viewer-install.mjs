import {
  buildMatureInstallPlan,
  canAutoInstall,
  classifyInstallation,
  classifyWorkflowIntegration,
  consumerWorkflowTemplate,
  discoverIntegrations
} from './viewer-install.mjs';
import { CENTRAL_SLUG, CENTRAL_WORKFLOW_SHA, CONSUMER_WORKFLOW_FILENAME, REUSABLE_WORKFLOW_PATH } from './viewer-config.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const template = consumerWorkflowTemplate();
check(template.includes(`run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}`), 'template-pin', 'consumer template pins reusable workflow SHA');
check(template.includes('workflow_dispatch') && template.includes('request_id'), 'template-dispatch', 'template exposes workflow_dispatch inputs');
check(!template.includes('src/**/*.java'), 'no-java-path-filter', 'template does not use tmptest-style Java path filters');
check(template.includes('\n  push:\n'), 'generic-push-trigger', 'template includes unpinned push trigger');
check(template.includes('diffmagic-req-'), 'run-name-marker', 'template sets diffmagic-req run title for dispatch correlation');

const missing = classifyInstallation({});
check(missing[0].file.status === 'missing', 'classify-missing', 'detects missing workflow');

const current = classifyInstallation({ [`.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`]: template });
check(current[0].file.status === 'current', 'classify-current', 'detects matching workflow');

const conflict = classifyInstallation({ [`.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`]: 'different: true\n' });
check(conflict[0].file.status === 'conflict', 'classify-conflict', 'detects conflicting workflow');
check(!canAutoInstall(conflict), 'block-conflict', 'auto install blocked on conflict');
check(canAutoInstall(missing), 'allow-missing', 'auto install allowed when only missing/current');

const centralUses = `uses: ${CENTRAL_SLUG}/${REUSABLE_WORKFLOW_PATH}@${CENTRAL_WORKFLOW_SHA}`;
check(classifyWorkflowIntegration('.github/workflows/custom.yml', `jobs:\n  x:\n    ${centralUses}\n`).status === 'confirmed', 'integration-confirmed', 'confirmed central reusable reference');
check(classifyWorkflowIntegration('.github/workflows/diffmagic-ish.yml', 'name: diffmagic-ish\n').status === 'uncertain', 'integration-uncertain', 'uncertain without uses reference');

const customOnly = discoverIntegrations({
  '.github/workflows/custom.yml': `jobs:\n  x:\n    ${centralUses}\n`
});
const blocked = buildMatureInstallPlan({ rows: missing, integrations: customOnly });
check(!blocked.allowed, 'mature-block-custom-integration', blocked.message || 'blocked');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;