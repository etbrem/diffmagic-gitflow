export function isArtifactSearchCurrent({ loadContext, ctx, artifactSearchSequence }) {
  return loadContext === ctx && ctx?.sequence === artifactSearchSequence;
}

/**
 * Load and verify a GitHub Actions artifact for a pinned search context.
 * Returns { outcome: 'stale' } when the user invalidated the search mid-flight.
 */
export async function loadGithubArtifactFromContext({
  client,
  ctx,
  artifactId,
  getLoadContext,
  getArtifactSearchSequence,
  buildReportFromGithubArtifact,
  downloadArtifactZip,
  parseZipBytes
}) {
  const stale = () => !isArtifactSearchCurrent({
    loadContext: getLoadContext(),
    ctx,
    artifactSearchSequence: getArtifactSearchSequence()
  });
  if (stale()) return { outcome: 'stale' };

  const listed = ctx.artifacts.find(item => Number(item.id) === artifactId);
  if (!listed) throw new Error('Select an artifact from the current workflow run.');

  const owner = ctx.repository.owner.login;
  const repoName = ctx.repository.name;
  const metadata = await client.apiJson(`/repos/${ctx.repository.full_name}/actions/artifacts/${artifactId}`);
  if (stale()) return { outcome: 'stale' };
  if (Number(metadata.workflow_run?.id) !== Number(ctx.run.id)) {
    throw new Error('Artifact belongs to a different workflow run.');
  }

  const zipBytes = await downloadArtifactZip(client, owner, repoName, artifactId);
  if (stale()) return { outcome: 'stale' };
  const { entries } = await parseZipBytes(zipBytes);
  if (stale()) return { outcome: 'stale' };
  const reportData = await buildReportFromGithubArtifact({
    zipBytes,
    entries,
    metadata,
    repository: ctx.repository,
    run: ctx.run
  });
  if (stale()) return { outcome: 'stale' };

  return { outcome: 'ok', reportData, listed, metadata };
}