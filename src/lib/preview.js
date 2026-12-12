// Turns template output into preview HTML. Relative asset paths are swapped for data URIs,
// and <picture> elements are resolved against the preview's theme toggle rather than the OS
// setting, so both GitHub themes can be checked without changing system preferences.

import { marked } from 'marked';
import DOMPurify from 'dompurify';

const toDataUri = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// A changed comment makes a new image URL, which restarts the SVG's CSS animations (used by Replay).
const withNonce = (assets, nonce) =>
  nonce ? Object.fromEntries(Object.entries(assets).map(([k, v]) => [k, `${v}<!-- replay ${nonce} -->`])) : assets;

function resolvePictures(markdown, assets, theme) {
  return markdown.replace(/<picture>([\s\S]*?)<\/picture>/g, (block, inner) => {
    const dark = inner.match(/media="\(prefers-color-scheme: dark\)"\s+srcset="\.\/([^"]+)"/)?.[1];
    const light = inner.match(/<img[^>]*src="\.\/([^"]+)"/)?.[1];
    const alt = inner.match(/alt="([^"]*)"/)?.[1] ?? '';
    const path = theme === 'dark' && dark ? dark : light;
    // Not our artwork: a picture that was already in a project's README.
    if (!assets[path]) return block;
    const src = toDataUri(assets[path]);
    return `<img alt="${alt}" src="${src}" width="100%">`;
  });
}

function resolveRelative(markdown, assets) {
  return markdown.replace(/\.\/(assets\/[^\s")]+)/g, (match, path) => (assets[path] ? toDataUri(assets[path]) : match));
}

// Images kept in the repo, by relative path, are loaded from GitHub. `repoBase` is the repo's raw file address.
function resolveRepoImages(html, repoBase) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const img of doc.querySelectorAll('img[src]')) {
    const src = img.getAttribute('src');
    if (src && !/^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(src)) img.setAttribute('src', new URL(src.replace(/^\//, ''), repoBase).href);
  }
  for (const source of doc.querySelectorAll('source[srcset]')) {
    const src = source.getAttribute('srcset').trim();
    if (!/[\s,]/.test(src) && !/^([a-z][a-z\d+.-]*:|\/\/)/i.test(src)) source.setAttribute('srcset', new URL(src.replace(/^\//, ''), repoBase).href);
  }
  return doc.body.innerHTML;
}

export function renderPreview({ markdown: raw, assets: rawAssets, assetBase }, theme, nonce = 0, repoBase = '') {
  const assets = withNonce(rawAssets, nonce);
  // Sponsors page output links its images by full URL, which may not be uploaded yet: preview the local copy.
  const markdown = assetBase ? raw.split(`${assetBase}assets/`).join('./assets/') : raw;
  const resolved = resolveRelative(resolvePictures(markdown, assets, theme), assets);
  const html = marked.parse(resolved, { gfm: true });
  const safe = DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
  return repoBase ? resolveRepoImages(safe, repoBase) : safe;
}
