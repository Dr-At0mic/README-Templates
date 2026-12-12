import { useState } from 'react';
import { Check, Copy, ImageUp, Upload } from 'lucide-react';
import AboutDialog from './AboutDialog';
import AccountMenu from './AccountMenu';
import UpdateButton from './UpdateButton';
import WindowControls from './WindowControls';
import { hasCustomFrame, startWindowDrag, toggleMaximizeWindow } from '../lib/appWindow';

// lucide no longer ships brand marks, so the GitHub mark is inlined.
function GithubMark({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

// In the desktop app the top bar is the title bar: press on empty space to move the window,
// double-click to maximize or restore it.
function onTitleBarMouseDown(event) {
  if (!hasCustomFrame() || event.button !== 0) return;
  if (event.target.closest('button, a, input, select, textarea, [role="menu"]')) return;
  event.preventDefault();
  (event.detail === 2 ? toggleMaximizeWindow : startWindowDrag)();
}

export default function TopBar({ connected, canPublish, loading, accountMenu, onAddAccount, onPublish, form, copyText }) {
  const hasAccounts = accountMenu.accounts.length > 0;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked; the Markdown tab is still selectable */
    }
  };
  return (
    <header className={`topbar${hasCustomFrame() ? ' topbar-titlebar' : ''}`} onMouseDown={onTitleBarMouseDown}>
      <div className="brand">
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
          <path
            d="M3 21h6l2.5-8 3.5 13 3.5-17 3 12h7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <span className="brand-name">README Templates</span>
      </div>

      <div className="topbar-actions">
        <AboutDialog />
        <UpdateButton />
        <AccountMenu {...accountMenu} loading={loading} />
        {!hasAccounts && (
          <button type="button" className="button" onClick={onAddAccount}>
            <GithubMark /> Connect GitHub
          </button>
        )}
        {form === 'sponsors' ? (
          <>
            <button
              type="button"
              className="button"
              onClick={onPublish}
              disabled={!connected || loading}
              title={connected ? 'Commit only the images to your profile repo. Your README is not changed' : 'Connect a GitHub account to upload artwork'}
            >
              <ImageUp size={15} aria-hidden="true" /> Upload artwork
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={copy}
              disabled={!connected || loading}
              title={connected ? 'Copy the text for your Sponsors dashboard' : 'Connect a GitHub account first: sample data has no images online to link to'}
            >
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy for Sponsors'}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="button button-primary"
            onClick={onPublish}
            disabled={!canPublish || loading}
            title={
              !connected
                ? 'Connect a GitHub account to publish'
                : !canPublish
                  ? 'Waiting for the repo to be read'
                  : `Commit README and artwork to ${form === 'project' ? 'this repo' : 'your profile repo'}`
            }
          >
            <Upload size={15} aria-hidden="true" /> Publish
          </button>
        )}
        <WindowControls />
      </div>
    </header>
  );
}
