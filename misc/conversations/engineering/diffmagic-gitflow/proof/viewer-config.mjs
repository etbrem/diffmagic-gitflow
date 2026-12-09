/** Public viewer configuration (no secrets). */
export const API_DEFAULT = 'https://api.github.com';

/** Immutable pin for the central reusable workflow (main head at audit time). */
export const CENTRAL_WORKFLOW_SHA = '542e5f204b819a44c5e47e5ba9749fe50f6fde13';
export const CENTRAL_INSTALL_WORKFLOW_SHA = '9d8bc906452b28b39754aa773ea3ad2e9123f47c';

export const CENTRAL_SLUG = 'etbrem/diffmagic-gitflow';
export const REUSABLE_WORKFLOW_PATH = '.github/workflows/run-diffmagic.yml';

/** Consumer workflow file installed by the installer UI. */
export const CONSUMER_WORKFLOW_FILENAME = 'diffmagic.yml';

/**
 * Repositories the viewer may offer when the signed-in user can access them.
 * `emptyBootstrap` marks repos intended for first-time workflow installation only.
 */
export const CONFIGURED_CONSUMER_REPOS = [
  { fullName: 'etbrem/tmptest', notes: 'Populated Java consumer test repository.' },
  { fullName: 'etbrem/tmptest2', notes: 'Initialized Java consumer repository for the manual-dispatch POC.' }
];

export const RUN_SESSION_STORAGE_KEY = 'dm_viewer_run_session_v1';
export const CACHE_SESSION_STORAGE_KEY = 'dm_viewer_cache_session_v1';

export const SHA40 = /^[0-9a-f]{40}$/i;
export const ARTIFACT_PREFIX_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** Matches workflow_dispatch correlation IDs and artifact_prefix suffix. */
export const REQUEST_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,24}$/;

export const MAX_SOURCE_BYTES = 1024 * 1024;