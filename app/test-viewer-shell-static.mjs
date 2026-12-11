import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewer = fs.readFileSync(path.join(here, 'viewer.js'), 'utf8');
const report = fs.readFileSync(path.join(here, 'viewer-report.mjs'), 'utf8');
const viewerCss = fs.readFileSync(path.join(here, 'viewer.css'), 'utf8');
const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  if (!ok) failures.push(name);
};

check(!viewer.includes('Choose a mode to begin'), 'no-placeholder-mode-message', 'shell does not seed a mode placeholder message');
check(viewer.includes('runResumePolling = resumePolling'), 'resume-handler-assigned', 'run mode exports resume polling handler');
check(viewer.includes('if (resumed?.dispatched && runResumePolling)'), 'resume-guard', 'page reload resume requires a wired handler');
const mountRunAt = viewer.indexOf('mountRunMode(modePanels.run);');
const resumeAt = viewer.indexOf('runResumePolling(resumed)');
check(mountRunAt > -1 && resumeAt > mountRunAt, 'resume-after-mount-call', 'resume block runs after mountRunMode is invoked');
check(!viewer.includes('resumePollingCurrent'), 'no-stale-resume-variable', 'legacy resumePollingCurrent wiring removed');
check(viewer.includes('getLoadContext') && viewer.includes('getArtifactSearchSequence'), 'load-context-getters', 'artifact load reads live search context');
check(viewer.includes('artifactSearchSequence'), 'load-search-sequence', 'load mode tracks artifact search generations');
check(viewer.includes('invalidateArtifactSearch'), 'load-search-invalidate', 'load mode invalidates stale artifact context on input changes');
check(viewer.includes('Repository or run changed. Find artifacts again'), 'load-artifact-stale-guard', 'artifact load rejects stale repo/run context');
check(report.includes('componentSourceSequence'), 'report-source-sequence', 'component source panel ignores stale async fetches');
check(report.includes('No AST node metadata was included'), 'report-empty-nodes', 'components without nodes show an explicit empty state');
check(
  viewerCss.includes('.diff-split-scrollport') && viewerCss.includes('overflow-x: auto'),
  'split-diff-hunk-overflow',
  'side-by-side diff scrolls horizontally per hunk scrollport'
);
check(viewerCss.includes('.diff-scrollport'), 'diff-scrollport', 'diff center uses bounded scrollport');
check(
  viewerCss.includes('report-workspace-three.left-collapsed'),
  'collapsible-panels-css',
  'workspace supports collapsed left/right panel columns'
);
check(report.includes('PANEL_STORAGE_KEY') || report.includes('diffmagic-report-panels'), 'collapsible-panels-storage', 'report panels persist in localStorage');
check(report.includes("event.key === '['") && report.includes("event.key === ']'"), 'panel-keyboard-shortcuts', 'bracket keys toggle side panels');
check(report.includes('makeExpandStrip') && viewerCss.includes('panel-expand-strip'), 'panel-edge-rails', 'expand strips and panel header controls are defined');
check(report.includes('toggleFocusOnDiff') && viewerCss.includes('diff-toolbar-sticky'), 'focus-and-sticky-toolbar', 'focus-on-diff and sticky diff toolbar wired');
check(report.includes('diff-file-filter'), 'diff-file-filter-status', 'active file filter shows clearable status line');
check(viewer.includes('mountSetupMode'), 'setup-mode-mounted', 'shell mounts a Setup mode panel');
check(viewer.includes('checkSetup'), 'setup-check-wired', 'setup mode runs the GitHub App setup check');

console.log(`RESULT: ${failures.length ? 'FAIL' : 'PASS'} (${failures.length} failing checks)`);
if (failures.length) process.exitCode = 1;