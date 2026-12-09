import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const evidence = fs.readFileSync(path.join(root, 'misc/conversations/engineering/diffmagic-gitflow/EVIDENCE.md'), 'utf8');
const runWorkflow = fs.readFileSync(path.join(root, '.github/workflows/run-diffmagic.yml'), 'utf8');

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

check(evidence.includes('processFiles()') && evidence.includes('empty Java side fails'), 'java-empty-side', 'EVIDENCE documents empty-side Java failure');
check(evidence.includes('does not process RHS-only additions'), 'difft-rhs-only', 'EVIDENCE documents Difftastic RHS-only gap');
check(evidence.includes('materializer') && evidence.includes('does not establish'), 'staging-not-semantics', 'recursive staging alone is not claimed as full Java support');
check(runWorkflow.includes('find "$FILES/lhs"') && runWorkflow.includes('find "$FILES/rhs"'), 'generic-staging-listing', 'reusable workflow lists staged files without Kafka path filters');

const materialize = spawnSync('python3', [path.join(root, '.github/scripts/test-materialize.py')], { encoding: 'utf8' });
check(materialize.status === 0, 'materialize-unit-suite', 'materialize.py offline tests cover nested Java paths, additions, deletions, and empty diffs');
if (materialize.status !== 0) console.log(materialize.stdout || materialize.stderr);

console.log('NOTE: JVM/JDT/Difftastic end-to-end semantics for arbitrary layouts are not exercised in this Node harness; see EVIDENCE.md and install-diffmagic live smoke tests.');
console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;