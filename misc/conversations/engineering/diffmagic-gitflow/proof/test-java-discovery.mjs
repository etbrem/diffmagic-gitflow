/**
 * Documents Java/JDT pipeline limits (read-only audit). This is not an end-to-end JVM test.
 */
import fs from 'node:fs';
import path from 'node:path';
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

console.log('NOTE: Live non-Kafka commit comparisons are covered by install-diffmagic.yml smoke tests (#31), not arbitrary consumer layouts.');
console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;