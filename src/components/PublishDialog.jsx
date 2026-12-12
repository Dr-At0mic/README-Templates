import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, Image, AlertTriangle } from 'lucide-react';
import Dialog from './Dialog';
import { inspectRepo, publishFiles } from '../lib/github';

// `artworkOnly` commits just the images, for the Sponsors page form: the README is left alone. `repoName` is
// the project repo to write to; without it, files go to the profile repo. `loadedReadmeSha` is the project README
// the editor started from, to catch changes made on GitHub since.
export default function PublishDialog({ open, onClose, onPublished, onReload, token, login, repoName, loadedReadmeSha = '', output, templateName, artworkOnly = false }) {
  const isProject = Boolean(repoName);
  const name = repoName || login;
  const target = `${login}/${name}`;
  const [repo, setRepo] = useState(null);
  const [phase, setPhase] = useState('checking'); // checking | ready | publishing | done | error
  const [step, setStep] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setMessage(artworkOnly ? `Add Sponsors page artwork (${templateName})` : `Update ${isProject ? '' : 'profile '}README (${templateName})`);
    setPhase('checking');
    setError('');
    setResult(null);
    inspectRepo(token, login, name)
      .then((info) => !cancelled && (setRepo(info), setPhase('ready')))
      .catch((err) => !cancelled && (setError(err.message), setPhase('error')));
    return () => {
      cancelled = true;
    };
  }, [open, token, login, name, isProject, templateName, artworkOnly]);

  const files = [
    ...(artworkOnly ? [] : [{ path: output.readmePath || 'README.md', content: output.markdown }]),
    ...Object.entries(output.assets).map(([path, content]) => ({ path, content })),
  ];

  const publish = async () => {
    setPhase('publishing');
    setError('');
    try {
      const res = await publishFiles(token, { login, name, files, message }, setStep);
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
              disabled={!(phase === 'ready' || (phase === 'error' && repo)) || blocked || !message.trim()}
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

          <div>
            <p className="label">Files in this commit</p>
            <ul className="file-list">
              {files.map((f) => (
                <li key={f.path}>
                  {f.path.endsWith('.md') ? <FileText size={14} aria-hidden="true" /> : <Image size={14} aria-hidden="true" />}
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
