import { useMemo, useState } from 'react';
import { Check, Copy, Download, Moon, PanelLeftClose, PanelLeftOpen, RotateCcw, Sun } from 'lucide-react';
import { renderPreview } from '../lib/preview';
import { download } from '../lib/download';

export default function PreviewPanel({ output, login, repo, animated, sidebarOpen, onToggleSidebar, form, canCopy }) {
  const sponsors = form === 'sponsors';
  const fileName = sponsors ? 'sponsors-intro.md' : 'README.md';
  const [view, setView] = useState('preview');
  const [theme, setTheme] = useState('dark');
  const [copied, setCopied] = useState(false);
  const [replay, setReplay] = useState(0);

  // Project READMEs can hold images from the repo itself, which only exist on GitHub.
  const repoBase = repo ? `https://raw.githubusercontent.com/${login}/${repo}/HEAD/` : '';
  const html = useMemo(() => renderPreview(output, theme, replay, repoBase), [output, theme, replay, repoBase]);

  // Links to a heading scroll the preview. Followed normally they'd change the app's own address.
  const onArticleClick = (e) => {
    const target = e.target.closest('a[href^="#"]');
    if (!target) return;
    e.preventDefault();
    const slug = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const id = decodeURIComponent(target.getAttribute('href').slice(1));
    const heading = [...e.currentTarget.querySelectorAll('h1, h2, h3, h4, h5, h6')].find((h) => slug(h.textContent) === id);
    heading?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked; the Markdown tab is still selectable */
    }
  };

  return (
    <section className="preview" aria-label="README preview">
      <div className="preview-toolbar">
        <div className="toolbar-start">
        <button
          type="button"
          className="icon-button"
          onClick={onToggleSidebar}
          aria-controls="editor-panel"
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          title={`${sidebarOpen ? 'Collapse' : 'Expand'} sidebar (Ctrl+B)`}
        >
          {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
        <div className="segmented" role="tablist" aria-label="View">
          {['preview', 'markdown'].map((v) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
              {v === 'preview' ? 'Preview' : 'Markdown'}
            </button>
          ))}
        </div>
        </div>

        <div className="toolbar-actions">
          {view === 'preview' && animated && (
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setReplay((n) => n + 1)}
              title="Restart the animations"
            >
              <RotateCcw size={14} aria-hidden="true" /> Replay
            </button>
          )}
          {view === 'preview' && (
            <button
              type="button"
              className="icon-button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Preview in GitHub ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`GitHub ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}
          <button type="button" className="button button-ghost" onClick={copy} disabled={!canCopy}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => download(fileName, output.markdown, 'text/markdown')}
            disabled={!canCopy}
          >
            <Download size={14} aria-hidden="true" /> {fileName}
          </button>
        </div>
      </div>

      <div className="preview-scroll">
        {view === 'preview' ? (
          <div className={`gh-frame gh-${theme}`}>
            <div className="gh-frame-header">
              <span className="mono">
                {sponsors ? (
                  `github.com/sponsors/${login}`
                ) : (
                  <>
                    {repo ? `${login} / ${repo}` : login} / README<span className="muted">.md</span>
                  </>
                )}
              </span>
            </div>
            <article className="gh-markdown" onClick={onArticleClick} dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        ) : (
          <div className="code-view">
            <pre>
              <code>{output.markdown}</code>
            </pre>
            <div className="asset-list">
              <p className="label">{sponsors ? 'Artwork — upload to your profile repo' : 'Artwork — commit next to README.md'}</p>
              <ul>
                {Object.entries(output.assets).map(([path, svg]) => (
                  <li key={path}>
                    <code>{path}</code>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => download(path.split('/').pop(), svg, 'image/svg+xml')}
                    >
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
