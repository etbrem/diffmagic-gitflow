import assert from 'node:assert/strict';
import { clearAuthSession, loadAuthSession, saveAuthSession } from './session.mjs';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
globalThis.sessionStorage = new MemoryStorage();

const now = 1_000_000;
assert.equal(loadAuthSession(now), null, 'no saved session starts unauthenticated');

saveAuthSession('opaque-test-token', 8 * 60 * 60, now);
assert.deepEqual(
  loadAuthSession(now + 1_000),
  { accessToken: 'opaque-test-token', expiresAt: now + 8 * 60 * 60 * 1_000 },
  'a saved session can be restored after a reload'
);

assert.equal(
  loadAuthSession(now + 8 * 60 * 60 * 1_000 - 30_000),
  null,
  'a session inside the expiry safety window is rejected'
);
assert.equal(loadAuthSession(now + 8 * 60 * 60 * 1_000), null, 'an expired session is rejected');

saveAuthSession('another-test-token', 3_600, now);
sessionStorage.setItem('dm_github_session_v1', '{malformed');
assert.equal(loadAuthSession(now), null, 'malformed session data is cleared');

saveAuthSession('another-test-token', 3_600, now);
clearAuthSession();
assert.equal(loadAuthSession(now), null, 'sign-out clears the saved session');

assert.throws(() => saveAuthSession('', 3_600, now), /valid GitHub access token/);
assert.throws(() => saveAuthSession('opaque-test-token', 30, now), /valid GitHub access token/);

console.log('PASS auth session persistence (7 checks)');
