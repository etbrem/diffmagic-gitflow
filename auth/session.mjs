// Tab-scoped GitHub session persistence. Never store refresh tokens here.
const SESSION_KEY = 'dm_github_session_v1';
const EXPIRY_SKEW_MS = 60_000;

export function saveAuthSession(accessToken, expiresInSeconds, nowMs = Date.now()) {
  const lifetime = Number(expiresInSeconds);
  if (typeof accessToken !== 'string' || !accessToken || !Number.isFinite(lifetime) || lifetime <= 60) {
    throw new Error('A valid GitHub access token and expiry are required.');
  }
  const expiresAt = nowMs + lifetime * 1000;
  if (!Number.isFinite(expiresAt)) throw new Error('The GitHub token expiry is invalid.');
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ accessToken, expiresAt }));
}

export function loadAuthSession(nowMs = Date.now()) {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (
      !session ||
      typeof session.accessToken !== 'string' ||
      !session.accessToken ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= nowMs + EXPIRY_SKEW_MS
    ) {
      clearAuthSession();
      return null;
    }
    return { accessToken: session.accessToken, expiresAt: session.expiresAt };
  } catch {
    clearAuthSession();
    return null;
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}
