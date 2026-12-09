import { LIMITS, readBodyBounded, unzip } from './zip-guard.mjs';
import {
  classifyDiffLine,
  collectComponentLines,
  getDiffFiles,
  projectComponents,
  sha256Hex,
  verifyArtifact
} from './viewer-core.mjs';

const API_DEFAULT = 'https://api.github.com';
const MAX_SOURCE_BYTES = 1024 * 1024;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(label, className, handler) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}

function safeRepo(value) {
  const parts = value.trim().split('/');
  if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_.-]{1,100}$/.test(part))) {
    throw new Error('Enter a repository as OWNER/REPOSITORY.');
  }
  return `${parts[0]}/${parts[1]}`;
}

function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function decodeBase64Utf8(value) {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function mergeRanges(locations) {
  const grouped = new Map();
  for (const loc of locations) {
    if (!loc.file) continue;
    const key = `${loc.file}\0${loc.side}`;
    const list = grouped.get(key) || [];
    list.push([loc.startLine, loc.endLine]);
    grouped.set(key, list);
  }
  const result = [];
  for (const [key, ranges] of grouped) {
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1] + 2) last[1] = Math.max(last[1], range[1]);
      else merged.push([...range]);
    }
    const [file, side] = key.split('\0');
    for (const [start, end] of merged) result.push({ file, side, start, end });
  }
  return result;
}

function makeCodeBlock(title, file, side, source, start, end) {
  const section = el('section', 'source-card');
  const header = el('div', 'source-card-header');
  header.append(el('strong', '', title), el('span', 'muted', `${file} · ${side} · ${start}–${end}`));
  section.append(header);
  const pre = el('pre', 'source-code');
  const lines = source.split(/\r?\n/);
  const from = Math.max(1, start - 3);
  const to = Math.min(lines.length, end + 3);
  for (let n = from; n <= to; n++) {
    const row = el('div', n >= start && n <= end ? 'source-line selected-source-line' : 'source-line');
    row.append(el('span', 'source-line-number', n), el('code', '', lines[n - 1] ?? ''));
    pre.append(row);
  }
  section.append(pre);
  return section;
}

export function startViewer(token, options = {}) {
  const root = options.root || document.getElementById('app');
  const apiBase = options.apiBase || API_DEFAULT;
  if (!root) throw new Error('Viewer root element is missing.');
  if (typeof token !== 'string' || !token) throw new Error('GitHub authorization is missing.');

  let activeToken = token;
  let current = null;
  let selected = 'all';
  const sourceCache = new Map();

  root.replaceChildren();
  const shell = el('div', 'viewer-shell');
  const top = el('header', 'viewer-topbar');
  const brand = el('div', 'viewer-brand');
  brand.append(el('strong', '', 'Diffmagic'), el('span', 'muted', options.userLogin ? `Signed in as @${options.userLogin} · Semantic report viewer` : 'Semantic report viewer'));
  const logout = button('Sign out', 'button secondary', () => {
    activeToken = '';
    current = null;
    sourceCache.clear();
    options.onSignOut?.();
  });
  top.append(brand, logout);

  const form = el('section', 'panel selector-panel');
  form.append(el('h1', '', 'Open a report'));
  form.append(el('p', 'muted', 'Enter a repository and the exact GitHub Actions run ID. The viewer only retrieves artifacts visible to your GitHub account.'));
  const fields = el('div', 'selector-fields');
  const repoLabel = el('label', 'field');
  repoLabel.append(el('span', '', 'Repository'), Object.assign(el('input'), { type: 'text', placeholder: 'OWNER/REPOSITORY', autocomplete: 'off', spellcheck: false, id: 'repo-input' }));  runLabel.append(el('span', '', 'Workflow run ID'), Object.assign(el('input'), { type: 'text', placeholder: 'e.g. 48210573726', inputMode: 'numeric', autocomplete: 'off', id: 'run-input' }));
  fields.append(repoLabel, runLabel);
  const loadRunButton = button('Find artifacts', 'button primary', loadRun);
  const fieldActions = el('div', 'field-actions');
  fieldActions.append(loadRunButton);
  form.append(fields, fieldActions);

  const message = el('div', 'message', 'Signed in. Select a repository and workflow run.');
  message.setAttribute('role', 'status');
  const artifactPanel = el('section', 'panel hidden');
  artifactPanel.append(el('h2', '', 'Artifacts'));
  const artifactSelect = el('select', 'artifact-select');
  const loadArtifactButton = button('Load selected artifact', 'button primary', loadArtifact);
  const artifactActions = el('div', 'artifact-actions');
  artifactActions.append(artifactSelect, loadArtifactButton);
  artifactPanel.append(artifactActions);
  const report = el('section', 'report hidden');
  shell.append(top, form, message, artifactPanel, report);
  root.append(shell);

  function setMessage(text, type = 'info') {
    message.className = `message ${type}`;
    message.textContent = text;
  }

  function ensureToken() {
    if (!activeToken) throw new Error('Your GitHub session has ended. Sign in again.');
  }

  async function api(path, init = {}) {
    ensureToken();
    const response = await fetch(`${apiBase}${path}`, {
      ...init,
      redirect: 'follow',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: `Bearer ${activeToken}`,
        ...(init.headers || {})
      }
    });
    if (response.status === 401) {
      activeToken = '';
      options.onUnauthorized?.();
      throw new Error('GitHub rejected the session (401). Sign in again.');
    }
    return response;
  }

  async function apiJson(path) {
    const response = await api(path);
    let data;
    try { data = await response.json(); }
    catch { throw new Error(`GitHub returned an unreadable response (${response.status}).`); }
    if (!response.ok) {
      if (response.status === 403) throw new Error('GitHub denied access. Confirm that the App is installed on this repository and your account can access it.');
      if (response.status === 404) throw new Error('Repository, run or artifact was not found, or is not accessible with this GitHub authorization.');
      throw new Error(`GitHub API request failed (${response.status}).`);
    }
    return data;
  }

  async function loadRun() {
    try {
      loadRunButton.disabled = true;
      artifactPanel.classList.add('hidden');
      report.classList.add('hidden');
      current = null;
      const fullName = safeRepo(repoLabel.querySelector('input').value);
      const runId = runLabel.querySelector('input').value.trim();
      if (!/^\d{1,20}$/.test(runId)) throw new Error('Enter a numeric workflow run ID.');
      setMessage('Checking repository and workflow-run access…');
      const [repository, run, artifactList] = await Promise.all([
        apiJson(`/repos/${encodeURIComponent(fullName.split('/')[0])}/${encodeURIComponent(fullName.split('/')[1])}`),
        apiJson(`/repos/${encodeURIComponent(fullName.split('/')[0])}/${encodeURIComponent(fullName.split('/')[1])}/actions/runs/${encodeURIComponent(runId)}`),
        apiJson(`/repos/${encodeURIComponent(fullName.split('/')[0])}/${encodeURIComponent(fullName.split('/')[1])}/actions/runs/${encodeURIComponent(runId)}/artifacts?per_page=100`)
      ]);
      if (repository.full_name.toLowerCase() !== fullName.toLowerCase()) throw new Error('GitHub returned a different repository identity.');
      if (Number(run.id) !== Number(runId) || run.repository?.id && Number(run.repository.id) !== Number(repository.id)) throw new Error('Workflow run identity does not match the selected repository.');
      const artifacts = (artifactList.artifacts || []).filter(item => item.expired !== true);
      current = { repository, run, artifacts };
      artifactSelect.replaceChildren();
      for (const artifact of artifacts) {
        const option = el('option');
        option.value = String(artifact.id);
        option.textContent = `${artifact.name} · ${artifact.size_in_bytes} bytes`;
        artifactSelect.append(option);
      }
      artifactPanel.classList.remove('hidden');
      report.classList.add('hidden');
      if (!artifacts.length) {
        setMessage('This workflow run has no unexpired artifacts.', 'warning');
        loadArtifactButton.disabled = true;
      } else {
        loadArtifactButton.disabled = false;
        setMessage(`Found ${artifacts.length} unexpired artifact(s) for ${repository.full_name}, run ${run.id}. Select the intended report artifact.', 'success');
      }
    } catch (error) {
      setMessage(error.message || 'Unable to load workflow run'., 'error');
    } finally {
      loadRunButton.disabled = false;
    }
  }
        setMessage('This workflow run has no unexpired artifacts.', 'warning');
        loadArtifactButton.disabled = true;
      } else {
        loadArtifactButton.disabled = false;
        setMessage(`Found ${artifacts.length} unexpired artifact(s) for ${repository.full_name}, run ${run.id}. Select the intended report artifact.`, 'success');
      }
    } catch (error) {
      setMessage(error.message || 'Unable to load workflow run.', 'error');
    } finally {
      loadRunButton.disabled = false;
    }
  }

  async function loadArtifact() {
    if (!current) return;
    try {
      loadArtifactButton.disabled = true;
      report.classList.add('hidden');
      const artifactId = Number(artifactSelect.value);
      if (!Number.isSafeInteger(artifactId) || artifactId <= 0) throw new Error('Select a valid artifact.');
      const listed = current.artifacts.find(item => Number(item.id) === artifactId);
      if (!listed) throw new Error('Selected artifact is not part of the selected run.');
      setMessage('Retrieving artifact metadata…');
      const owner = current.repository.owner.login;
      const repoName = current.repository.name;
      const metadata = await apiJson(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/actions/artifacts/${artifactId}`);
      if (Number(metadata.id) !== artifactId || metadata.name !== listed.name) throw new Error('Artifact metadata does not match the selected artifact.');
      if (metadata.expired) throw new Error('This artifact has expired.');
      if (Number(metadata.workflow_run?.id) !== Number(current.run.id)) throw new Error('Artifact belongs to a different workflow run.');

      setMessage('Downloading and validating the artifact…');
      const zipResponse = await api(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/actions/artifacts/${artifactId}/zip`);
      if (!zipResponse.ok) throw new Error(`Artifact download failed (${zipResponse.status}).`);
      const zipBytes = await readBodyBounded(zipResponse.body, zipResponse.headers.get('content-length'), LIMITS.maxDownloadBytes);
      const entriesList = await unzip(zipBytes, {
        inflateRawStream: bytes => new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
        limits: LIMITS
      });
      const entries = new Map(entriesList.map(entry => [entry.name, entry.bytes]));
      if (entries.size !== entriesList.length) throw new Error('Artifact contains duplicate file names.');
      const verified = await verifyArtifact({ zipBytes, entries, artifact: metadata, repository: current.repository, run: current.run });
      const files = getDiffFiles(verified.precomputedDiffs);
      const components = projectComponents(verified.components, verified.nodeGroups, files);
      current.report = { ...verified, files, components, allComponentLines: collectComponentLines(components), metadata };
      selected = 'all';
      renderReport();
      setMessage(`Verified ${entriesList.length} artifact files and all ${Object.keys(verified.manifest.file_checksums_sha256).length} manifest checksums.`, 'success');
    } catch (error) {
      report.classList.add('hidden');
      setMessage(error.message || 'Unable to validate the selected artifact.', 'error');
    } finally {
      loadArtifactButton.disabled = false;
    }
  }

  async function fetchSource(path, sha) {
    const key = `${path}@${sha}`;
    if (sourceCache.has(key)) return sourceCache.get(key);
    const owner = current.repository.owner.login;
    const repoName = current.repository.name;
    const response = await api(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents/${encodePath(path)}?ref=${encodeURIComponent(sha)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Unable to retrieve source at immutable revision (${response.status}).`);
    const data = await response.json();
    if (data.encoding !== 'base64' || typeof data.content !== 'string' || data.size > MAX_SOURCE_BYTES) {
      throw new Error('GitHub returned an unsupported or oversized source file.');
    }
    const source = decodeBase64Utf8(data.content);
    sourceCache.set(key, source);
    return source;
  }

  async function renderComponentSource(component, sourcePanel) {
    sourcePanel.replaceChildren();
    const ranges = mergeRanges(component.locations || []);
    if (!ranges.length) {      sourcePanel.append(el('p', 'muted', 'No unambiguous source location was available for this component. The semantic node metadata remains available above.'));
      return;
    }
    const beforeSha = current.report.manifest.input_references.before_sha;
    const afterSha = current.report.manifest.input_references.after_sha;
    for (const range of ranges.slice(0, 20)) {
      const sha = range.side === 'before' ? beforeSha : afterSha;
      try {
        const source = await fetchSource(range.file, sha);
        if (source === null) {
          sourcePanel.append(el('p', 'muted', `${range.file} is absent at the ${range.side} revision.`));
        } else {
          sourcePanel.append(makeCodeBlock(range.side === 'before' ? 'Before' : 'After', range.file, range.side, source, range.start, range.end));
        }
      } catch (error) {
        sourcePanel.append(el('p', 'muted', `Source context unavailable: ${error.message}`));
      }
    }
  }

  function renderDiff(file, mode) {
    const section = el('section', 'diff-file');
    section.append(el('h3', '', file.path));
    const body = el('div', 'diff-body');
    for (const hunk of file.diff.hunks || []) {
      for (const line of hunk.lines || []) {
        const classification = classifyDiffLine(line, mode, current.report.allComponentLines, file.path);
        const rowClass = ['diff-line', `diff-${String(line.type || 'context').toLowerCase()}`, `diff-${classification}`].join(' ');
        const row = el('div', rowClass);
        const oldNo = line.oldLineNumber == null ? '' : line.oldLineNumber;
        const newNo = line.newLineNumber == null ? '' : line.newLineNumber;
        row.append(el('span', 'diff-number', oldNo), el('span', 'diff-number', newNo), el('code', 'diff-text', line.text ?? ''));
        body.append(row);
      }
    }
    section.append(body);
    return section;
  }

  function renderReport() {
    const data = current.report;
    report.replaceChildren();
    report.classList.remove('hidden');
    const header = el('section', 'panel report-header');
    const repoRow = el('div', 'report-title-row');
    repoRow.append(el('h1', '', data.manifest.input_references.source_repository));
    const runLink = el('a', 'button secondary', 'Open workflow run');
    runLink.href = `https://github.com/${current.repository.full_name}/actions/runs/${current.run.id}`;
    runLink.target = '_blank';
    runLink.rel = 'noopener noreferrer';
    repoRow.append(runLink);
    header.append(repoRow);
    header.append(el('p', 'muted', `${current.run.event || 'workflow'} · ${current.run.head_branch || 'branch unavailable'} · run ${current.run.id} · attempt ${current.run.run_attempt || 'unknown'}`));
    header.append(el('p', 'revision-line', `${data.manifest.input_references.before_sha}  →  ${data.manifest.input_references.after_sha}`));
    header.append(el('p', 'muted', `Artifact: ${data.metadata.name} · created ${data.metadata.created_at || 'unknown'} · expires ${data.metadata.expires_at || 'unknown'}`));

    const summary = el('section', 'panel');
    summary.append(el('h2', '', 'Change summary'));
    const stats = el('div', 'summary-stats');
    stats.append(statCard(data.manifest.input_references.statistics.changed_paths, 'Changed paths'));
    stats.append(statCard(data.components.length, 'Semantic components'));
    stats.append(statCard(data.components.reduce((sum, component) => sum + component.changeCount, 0), 'Semantic relationships'));
    summary.append(stats);
    const kinds = el('div', 'kind-counts');
    for (const kind of ['add', 'delete', 'rename', 'modify', 'other']) {
      const count = data.components.filter(component => component.kind === kind).length;
      if (count) kinds.append(el('span', `kind-pill kind-${kind}`, `${CHANGE_LABEL(kind)} · ${count}`));
    }
    summary.append(kinds);

    const workspace = el('section', 'report-workspace');
    const sidebar = el('aside', 'panel component-sidebar');
    sidebar.append(el('h2', '', 'Semantic components'));
    const allButton = button(`Show all changes (${data.files.length} files)`, `component-choice ${selected === 'all' ? 'active' : ''}`, () => { selected = 'all'; renderReport(); });
    sidebar.append(allButton);
    const groups = new Map();
    for (const component of data.components) {
      const list = groups.get(component.kind) || [];
      list.push(component);
      groups.set(component.kind, list);
    }
    for (const [kind, components] of groups) {      const group = el('div', 'component-group');
      group.append(el('h3', '', `${CHANGE_LABEL(kind)} (${components.length})`));
      for (const component of components) {
        group.append(button(component.name, `component-choice ${selected === component.ref ? 'active' : ''}`, () => { selected = component.ref; renderReport(); }));
      }
      sidebar.append(group);
    }
    sidebar.append(button('Miscellaneous / unassigned changes', `component-choice ${selected === 'misc' ? 'active' : ''}`, () => { selected = 'misc'; renderReport(); }));

    const detail = el('div', 'panel component-detail');
    const component = data.components.find(item => item.ref === selected);
    if (component) {
      detail.append(el('h2', '', component.name));
      detail.append(el('p', 'muted', `${component.changeLabel} · ${component.changeCount} semantic relationship(s)`));
      const nodeList = el('ul', 'node-list');
      for (const node of component.nodes) {
        nodeList.append(el('li', '', `${node.kind}: ${node.type}${node.position ? ` · ${node.position}` : ''}${node.file ? ` · ${node.file}` : ''}`));
      }
      if (component.nodes.length) detail.append(nodeList);
      const sourcePanel = el('div', 'source-panel');
      detail.append(el('h3', '', 'Source context'));
      detail.append(sourcePanel);
      renderComponentSource(component, sourcePanel);
    } else if (selected === 'misc') {
      detail.append(el('h2', '', 'Miscellaneous / unassigned changes'));
      detail.append(el('p', 'muted', 'Textual changes that are not covered by the semantic components.'));
    } else {
      detail.append(el('h2', '', 'All changes'));
      detail.append(el('p', 'muted', 'Complete line-level diff from the verified artifact. Select a component to focus its semantic source locations.'));
    }
    const diffHeading = el('h3', '', selected === 'all' ? 'Complete diff' : selected === 'misc' ? 'Unassigned diff lines' : 'File diff and component highlighting');
    detail.append(diffHeading);
    for (const file of data.files) detail.append(renderDiff(file, component || selected));
    workspace.append(sidebar, detail);

    const raw = el('details', 'panel raw-details');
    raw.append(el('summary', '', 'Underlying details'));
    raw.append(el('h3', '', 'Toolchain provenance'));
    raw.append(el('pre', 'raw-text', data.provenance || 'No provenance file.'));
    raw.append(el('h3', '', 'Input patch'));
    raw.append(el('pre', 'raw-text', (data.patch || 'No input patch.').slice(0, 100000)));

    report.append(header, summary, workspace, raw);
  }

  function statCard(value, label) {
    const card = el('div', 'stat-card');
    card.append(el('strong', '', value), el('span', 'muted', label));
    return card;
  }

  function CHANGE_LABEL(kind) {
    return ({ add: 'Additions', delete: 'Deletions', rename: 'Renames', modify: 'Modifications', other: 'Other' })[kind] || 'Other';
  }

  return { loadRun, loadArtifact };
}
