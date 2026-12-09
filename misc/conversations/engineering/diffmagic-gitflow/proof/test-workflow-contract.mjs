import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const reusable = fs.readFileSync(path.join(root, '.github/workflows/run-diffmagic.yml'), 'utf8');
const template = fs.readFileSync(path.join(root, 'templates/consumer-diffmagic.yml'), 'utf8');
const installer = fs.readFileSync(path.join(root, 'misc/conversations/engineering/diffmagic-gitflow/proof/viewer-install.mjs'), 'utf8');

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

for (const input of ['before', 'after', 'source_repository']) {
  check(reusable.includes(`${input}:`), `reusable-input-${input}`, 'reusable workflow declares input');
}
check(template.includes('inputs.before') && template.includes('inputs.after'), 'caller-pass-shas', 'consumer caller passes explicit SHAs');
check(template.includes('artifact_prefix'), 'caller-artifact-prefix', 'consumer caller sets artifact_prefix');
check(!template.includes('kafka'), 'caller-no-kafka', 'consumer template has no Kafka-specific filters');
check((template.match(/^  workflow_dispatch:/gm) || []).length === 1, 'caller-manual-dispatch-only', 'consumer template has one workflow_dispatch trigger');
check(!/^  (push|pull_request):/m.test(template), 'caller-no-automatic-triggers', 'consumer template has no push or pull_request trigger');
check(!installer.includes('  push:') && !installer.includes('  pull_request:'), 'installer-manual-only', 'installer-generated workflow has no automatic triggers');
check(template.includes('diffmagic-req-'), 'caller-run-name', 'consumer template exposes dispatch run-name marker');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;