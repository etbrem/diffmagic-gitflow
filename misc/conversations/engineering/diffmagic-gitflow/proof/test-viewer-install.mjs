import { buildMatureInstallPlan, canAutoInstall, classifyInstallation, consumerWorkflowTemplate } from './viewer-install.mjs';
import { CENTRAL_WORKFLOW_SHA, CONSUMER_WORKFLOW_FILENAME } from './viewer-config.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

const template = consumerWorkflowTemplate();
const target = `.github/workflows/${CONSUMER_WORKFLOW_FILENAME}`;

check(template.includes(`run-diffmagic.yml@${CENTRAL_WORKFLOW_SHA}`), 'template-pin', 'consumer template pins reusable workflow SHA');

const missing = classifyInstallation({});
check(missing[0].file.status === 'missing', 'classify-missing', 'detects missing workflow');
check(buildMatureInstallPlan({ rows: missing }).action === 'install', 'plan-missing-install', 'missing target can install');

const current = classifyInstallation({ [target]: template });
check(current[0].file.status === 'current', 'classify-current', 'detects matching workflow');
check(buildMatureInstallPlan({ rows: current }).action === 'noop', 'plan-current-noop', 'current target is noop');

const conflict = classifyInstallation({ [target]: 'different: true\n' });
check(!buildMatureInstallPlan({ rows: conflict }).allowed, 'plan-conflict-blocked', 'conflict blocks install');
check(!canAutoInstall(conflict), 'block-conflict', 'auto install blocked on conflict');
check(canAutoInstall(missing), 'allow-missing', 'auto install allowed when missing');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;