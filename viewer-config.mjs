/** Public viewer configuration. GitHub access is mediated by the same-origin BFF. */
export const API_DEFAULT = '/api/github';

/** Immutable pin for the central reusable workflow (main head at audit time). */
export const CENTRAL_WORKFLOW_SHA = 'e9dc4d8ac22ac07f058dc03d4ef2ca3a5cd0c5d2';
export const CENTRAL_INSTALL_WORKFLOW_SHA = '037541ec2b7495456ab2928480786ceacbec46a4';

export const CENTRAL_SLUG = 'etbrem/diffmagic-gitflow';
export const REUSABLE_WORKFLOW_PATH = '.github/workflows/run-diffmagic.yml';
export const CONSUMER_WORKFLOW_FILENAME = 'diffmagic.yml';

export const CONFIGURED_CONSUMER_REPOS = [
  { fullName: 'etbrem/tmptest', notes: 'Populated Java consumer test repository.' },
  { fullName: 'etbrem/tmptest2', notes: 'Initialized Java consumer repository for the manual-dispatch POC.' }
];

export const RUN_SESSION_STORAGE_KEY = 'dm_viewer_run_session_v1';
export const CACHE_SESSION_STORAGE_KEY = 'dm_viewer_cache_session_v1';
export const SHA40 = /^[0-9a-f]{40}$/i;
export const ARTIFACT_PREFIX_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
export const REQUEST_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,24}$/;
export const MAX_SOURCE_BYTES = 1024 * 1024;
