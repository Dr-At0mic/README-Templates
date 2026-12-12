import { useState } from 'react';
import { ChevronRight, Info } from 'lucide-react';
import { PROJECT_SECTIONS, projectFor } from '../lib/project';

// The sidebar for project templates: which repo, the README's sections, and the template's own options.
// Edits belong to the selected repo, so switching repos never mixes two projects' text.
export default function ProjectPanel({ template, profile, connected, status, onRetry, onConnect, onSelectRepo, onEdit }) {
  const [open, setOpen] = useState('features');
  const repos = profile.allRepos || profile.repos;
  const project = projectFor(profile);
  const busy = connected && !project.ready;

  if (!repos.length) {
    return (
      <section className="editor-section">
        <h2 className="section-title">Repository</h2>
        <p className="field-help">No public repositories found. Project READMEs are for your own public, non-fork repos.</p>
      </section>
    );
  }

  return (
    <>
      {!connected && (
        <div className="notice">
          <Info size={15} aria-hidden="true" />
          <p>
            Showing a sample project.{' '}
            <button type="button" className="link-button" onClick={onConnect}>
              Connect GitHub
            </button>{' '}
            to use your own repos.
          </p>
        </div>
      )}

      <section className="editor-section">
        <h2 className="section-title">Repository</h2>
        <div className="field">
          <label htmlFor="project-repo">Write the README for</label>
          <select id="project-repo" value={project.name} onChange={(e) => onSelectRepo(e.target.value)}>
            {repos.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
          <div className="field-help" role="status">
            {busy && status.error ? (
              <span className="field-error">
                <span>
                  Couldn't read this repo: {status.error}{' '}
                  <button type="button" className="link-button" onClick={onRetry}>
                    Try again
                  </button>
                </span>
              </span>
            ) : busy ? (
              'Reading the repo…'
            ) : project.readmeImported ? (
              connected ? 'Filled in from its current README, which publishing replaces. Your edits are saved on this device.' : 'Filled in from its README.'
            ) : connected ? (
              "It has no README.md yet, so this starts from the repo's files. Your edits are saved on this device."
            ) : (
              'Sample project.'
            )}
          </div>
        </div>
      </section>

      {!busy && (
        <>
          <section className="editor-section">
            <h2 className="section-title">Sections</h2>
            <p className="field-help">Markdown works. Empty sections are left out of the README.</p>
            <ul className="section-list">
              {PROJECT_SECTIONS.map(({ key, title, rows, help }) => {
                const value = project.sections[key];
                const edited = project.edited.includes(key);
                const expanded = open === key;
                return (
                  <li key={key}>
                    <button type="button" className="section-toggle" aria-expanded={expanded} aria-controls={`section-${key}`} onClick={() => setOpen(expanded ? null : key)}>
                      <ChevronRight size={14} aria-hidden="true" />
                      <span>{title}</span>
                      <span className="section-state">{!value.trim() ? 'Left out' : edited ? 'Edited' : ''}</span>
                    </button>
                    {expanded && (
                      <div className="field section-body" id={`section-${key}`}>
                        <textarea rows={rows} aria-label={title} value={value} onChange={(e) => onEdit(key, e.target.value)} spellCheck={key !== 'structure'} />
                        {(help || edited) && (
                          <p className="field-help">
                            {help}
                            {edited && (
                              <>
                                {help && ' '}
                                <button type="button" className="link-button" onClick={() => onEdit(key, undefined)}>
                                  Undo my edits
                                </button>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="editor-section">
            <h2 className="section-title">{template.name} options</h2>
            {template.fields.map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={`pf-${f.key}`}>{f.label}</label>
                {f.options ? (
                  <select id={`pf-${f.key}`} value={project.options[f.key] || f.options[0].value} onChange={(e) => onEdit(f.key, e.target.value)}>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`pf-${f.key}`}
                    value={project.options[f.key] || ''}
                    onChange={(e) => onEdit(f.key, e.target.value || undefined)}
                    placeholder={f.placeholder?.(project)}
                    maxLength={f.maxLength}
                  />
                )}
                {f.help && <p className="field-help">{f.help}</p>}
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
