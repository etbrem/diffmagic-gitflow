import { startViewer } from '../viewer.js';

const root = document.getElementById('app');

function renderMessage(title, detail, actionLabel, actionHref) {
  root.replaceChildren();
  const heading = document.createElement('h1');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = detail;
  root.append(heading, paragraph);
  if (actionLabel && actionHref) {
    const link = document.createElement('a');
    link.href = actionHref;
    link.textContent = actionLabel;
    root.append(link);
  }
}

async function signOut(csrfToken) {
  try {
    const response = await fetch('/api/logout', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'X-CSRF-Token': csrfToken }
    });
    if (!response.ok && response.status !== 401) {
      renderMessage('Sign out was not confirmed', 'The server did not confirm local session revocation. Reload and retry sign out.', 'Reload viewer', '/');
      return;
    }
    location.assign('/');
  } catch {
    renderMessage('Unable to contact the sign-out service', 'Your session may still be active. Check your connection, reload, and retry sign out.', 'Reload viewer', '/');
  }
}

async function main() {
  if (location.hostname.endsWith('.github.io')) {
    renderMessage(
      'Use the Worker-hosted viewer',
      'GitHub Pages is the static origin. Authentication and the API are available only through the Cloudflare Worker hostname.',
      null,
      null
    );
    return;
  }

  let response;
  try {
    response = await fetch('/api/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
  } catch {
    renderMessage('Unable to reach the viewer service', 'Check your connection and retry.', 'Retry', '/');
    return;
  }

  if (response.status === 401) {
    const reason = new URLSearchParams(location.search).get('auth');
    const detail = reason === 'failed'
      ? 'GitHub sign-in could not be completed. Start a new sign-in attempt.'
      : reason === 'expired'
        ? 'Your session expired or GitHub authorization needs to be renewed. Sign in again.'
        : 'Sign in with GitHub to inspect workflow artifacts and manage repository setup.';
    renderMessage('Diffmagic report viewer', detail, 'Sign in with GitHub', '/auth/login');
    return;
  }
  if (!response.ok) {
    renderMessage('Viewer service unavailable', 'The session service returned an error (' + response.status + '). Retry in a moment.', 'Retry', '/');
    return;
  }

  const session = await response.json();
  if (!session.authenticated || !session.user || typeof session.csrfToken !== 'string') {
    renderMessage('Diffmagic report viewer', 'Sign in with GitHub to continue.', 'Sign in with GitHub', '/auth/login');
    return;
  }

  startViewer(null, {
    root,
    bff: true,
    csrfToken: session.csrfToken,
    userLogin: typeof session.user.login === 'string' ? session.user.login : '',
    onSignOut: () => signOut(session.csrfToken),
    onUnauthorized: () => location.assign('/?auth=expired')
  });
}

main().catch(error => {
  renderMessage('Unable to open Diffmagic', error && error.message ? error.message : 'Unexpected viewer error.', 'Retry', '/');
});
