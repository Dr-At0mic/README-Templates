import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, Image, AlertTriangle, RefreshCw } from 'lucide-react';
import Dialog from './Dialog';
import { inspectRepo, listFiles, publishFiles } from '../lib/github';
import { CONFIG_PATH, WORKFLOW_PATH } from '../lib/autorefresh';

const WORKFLOW_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=public_repo,read:user,workflow&description=README%20Templates';

// `artworkOnly` commits just the images, for the Sponsors page form: the README is left alone. `repoName` is
// the project repo to write to; without it, files go to the profile repo. `loadedReadmeSha` is the project README
// the editor started from, to catch changes made on GitHub since. `autoRefresh` returns the files that keep a
// profile README up to date; without it the choice isn't offered.
export default function PublishDialog({ open, onClose, onPublished, onReload, token, login, repoName, loadedReadmeSha = '', output, templateName, artworkOnly = false, autoRefresh }) {
  const isProject = Boolean(repoName);
  const name = repoName || login;
  const target = `${login}/${name}`;
  const [repo, setRepo] = useState(null);
  const [phase, setPhase] = useState('checking'); // checking | ready | publishing | done | error
  const [step, setStep] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const [daily, setDaily] = useState(false);
  const [refreshes, setRefreshes] = useState({ config: false, workflow: false }); // what the repo has already
  const [refreshFiles, setRefreshFiles] = useState([]);
  const offersRefresh = Boolean(autoRefresh);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setMessage(artworkOnly ? `Add Sponsors page artwork (${templateName})` : `Update ${isProject ? '' : 'profile '}README (${templateName})`);
    setPhase('checking');
    setError('');
    setResult(null);
    const inspect = async () => {
      const info = await inspectRepo(token, login, name);
      let has = { config: false, workflow: false };
      if (offersRefresh && info.exists && !info.isPrivate) {
        // An empty repo has no files to list, which GitHub reports as an error.
        const paths = await listFiles(token, login, name).catch(() => new Map());
        has = { config: paths.has(CONFIG_PATH), workflow: paths.has(WORKFLOW_PATH) };
      }
      if (cancelled) return;
      setRefreshes(has);
      setDaily(has.config && has.workflow);
      setRepo(info);
      setPhase('ready');
    };
    inspect()
      .catch((err) => !cancelled && (setError(err.message), setPhase('error')));
    return () => {
      cancelled = true;
    };
  }, [open, token, login, name, isProject, templateName, artworkOnly, offersRefresh]);

  // Drawn when the choice is made, because it depends on the README about to be published.
  useEffect(() => {
    if (!open || !daily || !autoRefresh) return setRefreshFiles([]);
    let cancelled = false;
    autoRefresh().then((next) => !cancelled && setRefreshFiles(next));
    return () => {
      cancelled = true;
    };
    // `autoRefresh` is a new function on every render; what it reads only changes together with `output`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, daily, output]);

  const files = [
    ...(artworkOnly ? [] : [{ path: output.readmePath || 'README.md', content: output.markdown }]),
    ...Object.entries(output.assets).map(([path, content]) => ({ path, content })),
  ];

  if (daily) files.push(...refreshFiles);
  // Turning it off removes both files. Without the settings file a leftover workflow does nothing.
  const removals = !offersRefresh || daily ? [] : [refreshes.config && CONFIG_PATH, refreshes.workflow && WORKFLOW_PATH].filter(Boolean);
  const workflowsBlocked = repo?.canWriteWorkflows === false;
  const waiting = daily && !refreshFiles.length;

  const publish = async () => {
    setPhase('publishing');
    setError('');
    const send = (skipWorkflow) =>
      publishFiles(
        token,
        { login, name, message, files: [...files, ...removals.filter((path) => !(skipWorkflow && path === WORKFLOW_PATH)).map((path) => ({ path, content: null }))] },
        setStep
      );
    // GitHub answers 403 or 404 when a key may write files but not workflows.
    const refused = (err) => err.status === 403 || err.status === 404;
    try {
      const res = await send(workflowsBlocked).catch((err) => {
        if (refused(err) && removals.includes(WORKFLOW_PATH) && !workflowsBlocked) return send(true);
        if (refused(err) && daily) throw new Error('GitHub refused the commit. This key may not be allowed to add workflows: give it the Workflows permission, or turn off daily refresh and publish again.');
        throw err;
      });
      setResult(res);
      await onPublished?.(output.markdown);
      setPhase('done');
    } catch (err) {
      setError(err.message);
      setPhase('error');
    }
  };

  const problem = !repo
    ? ''
    : !repo.exists
      ? isProject && `${target} wasn't found, or this key can't reach it.`
      : repo.isPrivate
        ? isProject
          ? `${target} is private. This app only writes to public repos.`
          : `${target} is private. Profile READMEs only appear from a public repo — make it public on GitHub first.`
        : repo.isArchived && `${target} is archived, so it can't be changed.`;
  const blocked = Boolean(problem);
  const changedSince = isProject && repo?.hasReadme && repo.readmeName === output.readmePath && repo.readmeSha !== loadedReadmeSha;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={520}
      title={artworkOnly ? (phase === 'done' ? 'Artwork uploaded' : 'Upload artwork') : phase === 'done' ? 'Published' : 'Publish to GitHub'}
      description={
        phase === 'done' ? null : (
          <>
            {artworkOnly ? 'Your Sponsors page loads its images from' : 'Commits to'} <code>{target}</code>
            {artworkOnly ? '. This commits only the images.' : isProject ? '.' : ' — the repo GitHub shows on your profile.'}
          </>
        )
      }
      footer={
        phase === 'done' ? (
          <>
            <button type="button" className="button" onClick={onClose}>
              Close
            </button>
            {!artworkOnly && (
              <a className="button button-primary" href={result.viewUrl} target="_blank" rel="noreferrer">
                {isProject ? 'View repo' : 'View profile'} <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="button button-accent"
              onClick={publish}
              disabled={!(phase === 'ready' || (phase === 'error' && repo)) || blocked || waiting || !message.trim()}
            >
              {phase === 'publishing' ? step || 'Publishing…' : artworkOnly ? 'Upload artwork' : 'Publish'}
            </button>
          </>
        )
      }
    >
      {phase === 'done' ? (
        <div className="stack">
          <p className="success-line">
            <CheckCircle2 size={16} aria-hidden="true" /> {files.length} files committed to{' '}
            <code>{target}</code>.
          </p>
          <p className="note">
            {artworkOnly ? 'Next, use Copy for Sponsors and paste into your dashboard.' : 'GitHub can take a minute to refresh the page.'}{' '}
            {result.commitUrl && (
              <a href={result.commitUrl} target="_blank" rel="noreferrer">
                View commit
              </a>
            )}
          </p>
        </div>
      ) : (
        <div className="stack">
          <div className="status-box" aria-live="polite">
            {phase === 'checking' && <span className="muted">Checking {target}…</span>}
            {repo && !repo.exists && !blocked && (
              <span>
                Repo doesn’t exist yet — it will be <strong>created as public</strong>
                {artworkOnly ? ', with GitHub’s default README showing on your profile.' : '.'}
              </span>
            )}
            {repo?.exists && !blocked && (
              <span>
                {artworkOnly ? (
                  <>
                    Adds images on <code>{repo.defaultBranch}</code>. <strong>Your README.md isn’t changed.</strong>
                  </>
                ) : repo.hasReadme && (!isProject || repo.readmeName === output.readmePath) ? (
                  <>
                    <strong>Replaces the existing {output.readmePath || 'README.md'}</strong> on <code>{repo.defaultBranch}</code>. The old version
                    stays in git history.
                  </>
                ) : (
                  <>
                    Repo found — adds README.md on <code>{repo.defaultBranch}</code>.
                    {isProject && repo.hasReadme && <> Your {repo.readmeName} stays as it is.</>}
                  </>
                )}
              </span>
            )}
            {blocked && (
              <span className="field-error">
                <AlertTriangle size={14} aria-hidden="true" /> {problem}
              </span>
            )}
            {changedSince && !blocked && (
              <span className="field-error">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>
                  The README changed on GitHub after it was loaded here. Publishing now replaces those changes.{' '}
                  <button type="button" className="link-button" onClick={onReload}>
                    Load the new version
                  </button>
                </span>
              </span>
            )}
          </div>

          {offersRefresh && !blocked && repo && (
            <div className="field">
              <label className={`checkbox${workflowsBlocked && !daily ? ' is-disabled' : ''}`}>
                <input
                  type="checkbox"
                  checked={daily}
                  disabled={phase === 'publishing' || (workflowsBlocked && !daily)}
                  onChange={(e) => setDaily(e.target.checked)}
                  aria-describedby="refresh-help"
                />
                <span>Refresh it every day</span>
              </label>
              <p id="refresh-help" className="field-help">
                {workflowsBlocked ? (
                  <>
                    This key can’t add workflows.{' '}
                    <a href={WORKFLOW_TOKEN_URL} target="_blank" rel="noreferrer">
                      Create one with the workflow scope <ExternalLink size={12} aria-hidden="true" />
                    </a>{' '}
                    and add this account again with it.
                  </>
                ) : removals.length ? (
                  'Publishing now turns daily refresh off and removes its files.'
                ) : (
                  'Adds a GitHub workflow that redraws the README from your public activity, using GitHub’s own token, never this key. If you edit the README by hand, only the artwork keeps updating.'
                )}
              </p>
            </div>
          )}

          <div>
            <p className="label">Files in this commit</p>
            <ul className="file-list">
              {files.map((f) => (
                <li key={f.path}>
                  {f.path.endsWith('.svg') ? <Image size={14} aria-hidden="true" /> : f.path.startsWith('.github/') ? <RefreshCw size={14} aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
                  <code>{f.path}</code>
                  <span className="muted">{(new Blob([f.content]).size / 1024).toFixed(1)} KB</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="field">
            <label htmlFor="commit-message">Commit message</label>
            <input id="commit-message" value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>

          {error && <p className="field-error">{error}</p>}
        </div>
      )}
    </Dialog>
  );
}
