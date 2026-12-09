import { assertDistinctRevisions } from './viewer-revision.mjs';

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

try {
  assertDistinctRevisions({ sha: 'a'.repeat(40) }, { sha: 'b'.repeat(40) });
  check(true, 'distinct-revisions', 'allows different base/head SHAs');
} catch {
  check(false, 'distinct-revisions', 'unexpected throw');
}

try {
  assertDistinctRevisions({ sha: 'c'.repeat(40) }, { sha: 'c'.repeat(40) });
  check(false, 'same-revision-blocked', 'should reject identical SHAs');
} catch (error) {
  check(String(error.message).includes('same commit'), 'same-revision-blocked', error.message);
}

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;