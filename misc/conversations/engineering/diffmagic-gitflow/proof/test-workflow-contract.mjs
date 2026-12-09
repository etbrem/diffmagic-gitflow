import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { consumerWorkflowTemplate } from './viewer-install.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const reusable = fs.readFileSync(path.join(root, '.github/workflows/run-diffmagic.yml'), 'utf8');
const installerWorkflow = fs.readFileSync(path.join(root, '.github/workflows/install-diffmagic.yml'), 'utf8');
const template = fs.readFileSync(path.join(root, 'templates/consumer-diffmagic.yml'), 'utf8');
const installer = fs.readFileSync(path.join(root, 'misc/conversations/engineering/diffmagic-gitflow/proof/viewer-install.mjs'), 'utf8');

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

for (const input of ['before', 'after', 'source_repository']) {
  check(reusable.includes(`${input}:`), `reusable-input-${input}`, 'comparison workflow declares input');
}
check(template.includes('inputs.before') && template.includes('inputs.after'), 'caller-pass-shas', 'consumer caller passes explicit SHAs');
check(template.includes('artifact_prefix'), 'caller-artifact-prefix', 'consumer caller sets artifact_prefix');
check(!template.toLowerCase().includes('kafka'), 'caller-no-kafka', 'consumer template has no Kafka-specific filters');
check((template.match(/^  workflow_dispatch:/gm) || []).length === 1, 'caller-manual-dispatch-only', 'consumer template has one workflow_dispatch trigger');
check(!/^  (push|pull_request):/m.test(template), 'caller-no-automatic-triggers', 'consumer template has no push or pull_request trigger');
check(template.includes('options:\n          - cache\n          - compare'), 'caller-cache-and-compare-modes', 'manual workflow supports cache-only and compare modes');
check(template.includes('prepare-cache:') && template.includes('cache_only: true'), 'caller-calls-cache-builder', 'consumer workflow calls reusable cache builder in cache-only mode');
check(template.includes("if: inputs.mode == 'cache'"), 'cache-mode-only-builder', 'cache builder runs only for explicit cache mode');
check(!template.includes('needs: prepare-cache'), 'comparison-uses-existing-cache', 'comparison does not wait for cache preparation');
check(template.includes("if: inputs.mode == 'compare'"), 'cache-only-skips-comparison', 'cache-only dispatch skips comparison job');
check(template.includes('install-diffmagic.yml@037541ec2b7495456ab2928480786ceacbec46a4'), 'caller-pins-cache-builder', 'cache builder is pinned to immutable full SHA');
check(template.includes('run-diffmagic.yml@e9dc4d8ac22ac07f058dc03d4ef2ca3a5cd0c5d2'), 'caller-pins-comparison', 'comparison workflow is pinned to immutable full SHA');
check(!installer.includes('  push:') && !installer.includes('  pull_request:'), 'installer-manual-only', 'installed consumer workflow has no automatic triggers');
check(template.includes('diffmagic-req-'), 'caller-run-name', 'consumer template exposes dispatch correlation marker');
check(template.trimEnd() === consumerWorkflowTemplate().trimEnd(), 'template-parity', 'standalone YAML and embedded installer template are identical');

check(installerWorkflow.includes('workflow_call:'), 'builder-workflow-call', 'install-diffmagic exposes reusable workflow trigger');
check(installerWorkflow.includes('cache_only:') && installerWorkflow.includes('if: inputs.cache_only == true'), 'builder-cache-only-job', 'reusable invocation runs cache-only job');
check(installerWorkflow.includes('if: inputs.cache_only != true'), 'builder-validation-preserved', 'normal install validation path remains available');
check(installerWorkflow.includes(".diffmagic-central/pom.xml"), 'builder-central-pom', 'cache key hashes the pinned central POM');
check(installerWorkflow.includes('cache-dependency-path: .diffmagic-central/pom.xml') && reusable.includes('cache-dependency-path: .diffmagic-central/pom.xml'), 'maven-dependency-cache-parity', 'builder and runner restore Maven dependencies from the same central POM cache key');

const cacheJob = installerWorkflow.split('  build-consumer-cache:')[1]?.split('  build-and-smoke-test:')[0] || '';
const cacheKeys = [...cacheJob.matchAll(/^\s+key: (.+)$/gm)].map(match => match[1].trim());
const runKeys = [...reusable.matchAll(/^\s+key: (.+)$/gm)].map(match => match[1].trim());
check(cacheKeys.length === 2 && runKeys.length === 2, 'cache-key-count', 'both workflows define the two compiled-product caches');
check(JSON.stringify(cacheKeys) === JSON.stringify(runKeys), 'cache-key-parity', 'cache builder and comparison use exactly the same cache keys');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;
