import { classifyDiffLine } from './viewer-core.mjs';
import { button, el } from './viewer-dom.mjs';
import { fetchSourceFile } from './viewer-artifact.mjs';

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

function CHANGE_LABEL(kind) {
  return ({ add: 'Additions', delete: 'Deletions', rename: 'Renames', modify: 'Modifications', other: 'Other' })[kind] || 'Other';
}

function statCard(value, label) {
  const card = el('div', 'stat-card');
  card.append(el('strong', '', value), el('span', 'muted', label));
  return card;
}

export function createReportRenderer({ reportEl, getContext, sourceCache, client }) {
  let selected = 'all';
  let componentSourceSequence = 0;

  async function renderComponentSource(component, sourcePanel) {
    const sequence = ++componentSourceSequence;
    const { current } = getContext();
    sourcePanel.replaceChildren();
    const ranges = mergeRanges(component.locations || []);
    if (!ranges.length) {
      sourcePanel.append(el('p', 'muted', 'No unambiguous source location was available for this component.'));
      return;
    }
    const beforeSha = current.report.manifest.input_references.before_sha;
    const afterSha = current.report.manifest.input_references.after_sha;
    for (const range of ranges.slice(0, 20)) {
      if (sequence !== componentSourceSequence) return;
      const sha = range.side === 'before' ? beforeSha : afterSha;
      try {
        const sourceRepository = current.report.manifest.input_references.source_repository;
        let source = await fetchSourceFile(client, current.repository, range.file, sha, sourceCache);
        if (source === null && sourceRepository?.toLowerCase() !== current.repository.full_name?.toLowerCase()) {
          source = await fetchSourceFile(client, sourceRepository, range.file, sha, sourceCache);
        }
        if (sequence !== componentSourceSequence) return;
        if (source === null) {
          sourcePanel.append(el('p', 'muted', `${range.file} is absent at the ${range.side} revision.`));
        } else {
          sourcePanel.append(makeCodeBlock(range.side === 'before' ? 'Before' : 'After', range.file, range.side, source, range.start, range.end));
        }
      } catch (error) {
        if (sequence !== componentSourceSequence) return;
        sourcePanel.append(el('p', 'muted', `Source context unavailable: ${error.message}`));
      }
    }
  }

  function renderDiff(file, mode) {
    const { current } = getContext();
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
    const { current } = getContext();
    const data = current.report;
    reportEl.replaceChildren();
    reportEl.classList.remove('hidden');
    const header = el('section', 'panel report-header');
    const repoRow = el('div', 'report-title-row');
    repoRow.append(el('h1', '', data.manifest.input_references.source_repository));
    if (current.run?.id) {
      const runLink = el('a', 'button secondary', `Open run ${current.run.id}`);
      runLink.href = `https://github.com/${current.repository.full_name}/actions/runs/${current.run.id}`;
      runLink.target = '_blank';
      runLink.rel = 'noopener noreferrer';
      repoRow.append(runLink);
    }
    header.append(repoRow);
    if (current.run?.id) {
      header.append(el('p', 'muted', `${current.run.event || 'workflow'} · ${current.run.head_branch || 'branch unavailable'} · run ${current.run.id} · attempt ${current.run.run_attempt || 'unknown'}`));
    } else {
      header.append(el('p', 'muted', 'Loaded from a local artifact ZIP (no workflow run metadata).'));
    }
    header.append(el('p', 'revision-line', `Before: ${data.manifest.input_references.before_sha}  →  After: ${data.manifest.input_references.after_sha}`));
    header.append(el('p', 'muted', `Artifact: ${data.metadata?.name || data.manifest.artifact_name}`));

    const summary = el('section', 'panel');
    summary.append(el('h2', '', 'Change summary'));
    const stats = el('div', 'summary-stats');
    stats.append(statCard(data.manifest.input_references.statistics?.changed_paths ?? '—', 'Changed paths'));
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
    if (!groups.size) sidebar.append(el('p', 'muted', 'This report contains no semantic components. Use Show all changes to inspect the textual diff.'));
    for (const [kind, components] of groups) {
      const group = el('div', 'component-group');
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
      const nodes = component.nodes || [];
      const nodeList = el('ul', 'node-list');
      for (const node of nodes) {
        nodeList.append(el('li', '', `${node.kind}: ${node.type}${node.position ? ` · ${node.position}` : ''}${node.file ? ` · ${node.file}` : ''}`));
      }
      if (nodes.length) detail.append(nodeList);
      else detail.append(el('p', 'muted', 'No AST node metadata was included for this component.'));
      const sourcePanel = el('div', 'source-panel');
      detail.append(el('h3', '', 'Source context'));
      detail.append(sourcePanel);
      renderComponentSource(component, sourcePanel);
    } else if (selected === 'misc') {
      detail.append(el('h2', '', 'Miscellaneous / unassigned changes'));
      detail.append(el('p', 'muted', 'Textual changes that are not covered by the semantic components.'));
    } else {
      detail.append(el('h2', '', 'All changes'));
      detail.append(el('p', 'muted', 'Complete line-level diff from the verified artifact.'));
    }
    const diffHeading = el('h3', '', selected === 'all' ? 'Complete diff' : selected === 'misc' ? 'Unassigned diff lines' : 'File diff and component highlighting');
    detail.append(diffHeading);
    if (!data.files?.length) {
      detail.append(el('p', 'muted', 'No changed paths or textual diff files were included in this artifact.'));
    } else {
      for (const file of data.files) detail.append(renderDiff(file, component || selected));
    }
    workspace.append(sidebar, detail);

    const raw = el('details', 'panel raw-details');
    raw.append(el('summary', '', 'Underlying details'));
    raw.append(el('h3', '', 'Toolchain provenance'));
    raw.append(el('pre', 'raw-text', data.provenance || 'No provenance file.'));
    raw.append(el('h3', '', 'Input patch'));
    raw.append(el('pre', 'raw-text', (data.patch || 'No input patch.').slice(0, 100000)));

    reportEl.append(header, summary, workspace, raw);
  }

  return {
    renderReport,
    resetSelection: () => { selected = 'all'; }
  };
}