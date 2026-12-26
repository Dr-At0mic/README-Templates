// Project READMEs: the data behind templates with `kind: 'repo'`, which describe one repository instead of a
// person. Three layers, strongest first: what the user typed, what the repo's current README says, and
// defaults worked out from the repo's files. Publishing replaces that README, so everything in it is read
// in first, including headings this app has no field for (kept under "More sections").

import { loadPref, savePref } from './storage';

// Order here is the order in the README and in the editor.
export const PROJECT_SECTIONS = [
  { key: 'overview', title: 'Project overview', match: /\b(overview|about|introduction|description|what is)\b/, rows: 5, help: 'What the project is and who it is for.' },
  { key: 'features', title: 'Features', match: /\b(features?|highlights)\b/, rows: 6, help: 'One per line. The artwork shows the first eight; “Name: detail” shows just the name.' },
  { key: 'preview', title: 'Preview', match: /\b(previews?|screenshots?|demos?|gallery)\b/, rows: 4, help: 'Paste image or video links, such as ones you dropped into a GitHub issue.' },
  { key: 'installation', title: 'Installation', match: /\b(install\w*|getting started|set ?up|quick ?start)\b/, rows: 8 },
  { key: 'usage', title: 'Usage', match: /\b(usage|how to use|how to play|examples?|controls)\b/, rows: 5 },
  { key: 'technologies', title: 'Technologies used', match: /\b(tech\w*|stack|built with|tools)\b/, rows: 4 },
  { key: 'structure', title: 'Project structure', match: /\bstructure\b/, rows: 6 },
  { key: 'contributing', title: 'Contributing', match: /\bcontribut\w*\b/, rows: 5 },
  { key: 'license', title: 'License', match: /\blicen[cs]e\b/, rows: 2 },
  { key: 'extra', title: 'More sections', rows: 6, help: 'Anything else, with its own headings. Headings from your current README that have no field above are kept here.' },
];

export const MAX_STEPS = 5;

// ---------------------------------------------------------------------------
// Reading the README that's there now
// ---------------------------------------------------------------------------

// Artwork this app put in the README last time. It's drawn again on every render, so it isn't content.
const OWN_ART = /<p align="center">\s*<picture>(?:(?!<\/picture>)[\s\S])*?assets\/(?:block-party|liftoff)-(?:(?!<\/picture>)[\s\S])*?<\/picture>\s*<\/p>/g;
export const OWN_MARK = '<!-- readme-templates:project -->';

const plain = (s) => s.toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();

// Blank lines and lone rules at either end only made sense between the old sections.
const trimBody = (s) => s.replace(/^(?:\s*\n)+/, '').replace(/(?:\n\s*(?:-{3,}|\*{3,}|_{3,})?\s*)+$/, '').trimEnd();

export function parseReadme(markdown) {
  const source = String(markdown || '').replace(/\r\n?/g, '\n');
  if (!source.trim()) return {};
  const own = source.includes(OWN_MARK);
  const lines = source.replace(OWN_ART, '').split('\n');

  let fence = null;
  const marks = lines.map((line) => {
    const f = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (f) {
      if (!fence) fence = f;
      else if (f[0] === fence[0] && f.length >= fence.length) fence = null;
      return null;
    }
    const h = fence ? null : line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    return h && { level: h[1].length, text: h[2] };
  });

  // The first heading is the title when it's an H1. Sections are normally H2s; some READMEs use H1 for every
  // section, or start at H3.
  const first = marks.findIndex(Boolean);
  const titleAt = first >= 0 && marks[first].level === 1 ? first : -1;
  const rest = marks.filter((m, i) => m && i !== titleAt);
  const tops = rest.filter((m) => m.level === 1).length;
  const level = !rest.length ? 0 : tops > 1 ? 1 : Math.max(2, Math.min(...rest.map((m) => m.level)));

  const found = {};
  const extra = [];
  const add = (key, body) => {
    const text = trimBody(body);
    if (text) found[key] = found[key] ? `${found[key]}\n\n${text}` : text;
  };
  let current = null;
  let buffer = [];
  const flush = () => {
    const body = buffer.join('\n');
    buffer = [];
    if (!current) {
      // Text above the first section. In a README from this app that's only the header.
      if (!own) add('overview', body);
      return;
    }
    const title = plain(current.text);
    if (/^(table of )?contents$/.test(title)) return;
    const section = PROJECT_SECTIONS.find((s) => s.match?.test(title));
    if (section) add(section.key, body);
    else extra.push(`## ${current.text}\n\n${trimBody(body)}`.trimEnd());
  };
  lines.forEach((line, i) => {
    if (line.trim() === OWN_MARK) return;
    if (i === titleAt) return;
    if (marks[i] && marks[i].level <= level) {
      flush();
      current = marks[i];
    } else {
      // Sections are written back as H2s, so what was under an H1 section moves down with it.
      buffer.push(level === 1 && marks[i] ? `#${line.trimStart()}` : line);
    }
  });
  flush();
  if (extra.length) found.extra = extra.join('\n\n');
  return found;
}

/** The names in a Markdown list (or plain lines), for drawing: no markup, no details after a colon or dash. */
export const itemNames = (markdown) => listItems(markdown).map((item) => item.name);

/** The same items with what follows the colon or dash as `detail`. */
export function listItems(markdown) {
  let fenced = false;
  const lines = String(markdown || '')
    .split('\n')
    .filter((l) => {
      if (/^\s*(```|~~~)/.test(l)) {
        fenced = !fenced;
        return false;
      }
      return !fenced && l.trim();
    });
  const bullets = lines.filter((l) => /^ {0,1}([-*+]|\d+[.)])\s+/.test(l));
  const heads = lines.filter((l) => /^#{3,6}\s/.test(l));
  const source = bullets.length ? bullets : heads.length ? heads : lines.filter((l) => !/^\s*[<|!]/.test(l) && (l.trim().length <= 90 || /^.{1,40}:\s/.test(l.trim())));
  return source.map(cleanItem).filter((item) => item.name);
}

function cleanItem(line) {
  const text = line
    .replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6})\s+/, '')
    .replace(/^\[[ xX]\]\s+/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*`~]|__/g, '')
    .replace(/\p{Extended_Pictographic}️?/gu, '')
    .trim();
  const [name, ...detail] = text.split(/:\s|\s[-–—]\s/);
  return { name: name.replace(/[:.]$/, '').trim(), detail: detail.join(', ').trim() };
}

/** The commands in the first fenced code block: no prompts, comments or blank lines. */
export function commandLines(markdown) {
  const block = String(markdown || '').match(/^ {0,3}(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^ {0,3}\1/m)?.[2] || '';
  return block
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\$|>|PS>)\s+/, '').trim())
    .filter((l) => l && !/^(#|\/\/|::)/.test(l));
}

/** Plain lines become a bullet list; anything that's already Markdown is left as written. */
export function asList(markdown) {
  const text = String(markdown || '').trim();
  if (!text || /^\s*([-*+]\s|\d+[.)]\s|#|<|\||!\[|```|>)/m.test(text)) return text;
  return text.split('\n').filter((l) => l.trim()).map((l) => `- ${l.trim()}`).join('\n');
}

// ---------------------------------------------------------------------------
// Defaults from the repo's files
// ---------------------------------------------------------------------------

// Standard commands only, and only when the matching file is there.
const MANIFESTS = [
  { file: /^(rokit|aftman|foreman)\.toml$/, step: 'Tools', detail: 'Install the toolchain', run: (f) => (f === 'rokit.toml' ? 'rokit install' : f === 'aftman.toml' ? 'aftman install' : 'foreman install') },
  { file: /^wally\.toml$/, step: 'Packages', detail: 'Install with Wally', run: () => 'wally install' },
  { file: /^package\.json$/, step: 'Install', detail: 'Get the packages', run: () => 'npm install' },
  { file: /^requirements\.txt$/, step: 'Install', detail: 'Get the packages', run: () => 'pip install -r requirements.txt' },
  { file: /^Cargo\.toml$/, step: 'Build', detail: 'Compile it', run: () => 'cargo build --release' },
  { file: /^go\.mod$/, step: 'Build', detail: 'Compile it', run: () => 'go build ./...' },
  { file: /^default\.project\.json$/, step: 'Sync', detail: 'Serve with Rojo', run: () => 'rojo serve' },
];

function setupCommands(data) {
  const names = data.files.filter((f) => f.type === 'blob').map((f) => f.name);
  return MANIFESTS.flatMap((m) => {
    const hit = names.find((n) => m.file.test(n));
    return hit ? [{ step: m.step, detail: m.detail, command: m.run(hit) }] : [];
  });
}

function fileTree(data) {
  const sorted = [...data.files].sort((a, b) => (a.type === 'tree' ? 0 : 1) - (b.type === 'tree' ? 0 : 1) || a.name.localeCompare(b.name));
  if (!sorted.length) return '';
  const shown = sorted.slice(0, 18);
  const rows = shown.map((f, i) => {
    const last = i === shown.length - 1 && shown.length === sorted.length;
    return `${last ? '└──' : '├──'} ${f.name}${f.type === 'tree' ? '/' : ''}`;
  });
  if (shown.length < sorted.length) rows.push(`└── … ${sorted.length - shown.length} more`);
  return ['```text', `${data.name}/`, ...rows, '```'].join('\n');
}

function licenseText(data) {
  if (!data.license) return '';
  const file = data.files.find((f) => /^(licen[cs]e|copying)(\.\w+)?$/i.test(f.name));
  const name = data.licenseName && data.license !== 'Other' ? data.licenseName : 'terms in the license file';
  return file ? `Released under the [${name}](./${encodeURI(file.name)}).` : `Released under the ${name}.`;
}

function defaults(data) {
  const setup = setupCommands(data);
  return {
    overview: data.description,
    features: '',
    preview: '',
    installation: ['```bash', `git clone ${data.url}.git`, `cd ${data.name}`, ...setup.map((s) => s.command), '```'].join('\n'),
    usage: data.files.some((f) => f.name === 'default.project.json') ? 'Open your place in Roblox Studio, then connect from the Rojo plugin while `rojo serve` is running.' : '',
    technologies: data.languages.slice(0, 6).map((l) => `- ${l.name}`).join('\n'),
    structure: fileTree(data),
    contributing: ['1. Fork the repository.', '2. Create a branch for your change.', '3. Commit and push it.', '4. Open a pull request that says what changed and why.'].join('\n'),
    license: licenseText(data),
    extra: '',
  };
}

// ---------------------------------------------------------------------------
// What the editor and templates use
// ---------------------------------------------------------------------------

const blank = (login, name) => ({
  owner: login,
  name,
  description: '',
  url: `https://github.com/${login}/${name}`,
  homepage: '',
  stars: 0,
  forks: 0,
  license: '',
  licenseName: '',
  languages: [],
  topics: [],
  files: [],
  readme: '',
  readmePath: 'README.md',
  ready: false,
});

/** The selected project with every value settled. `ready` is false until the repo itself has been read. */
export function projectFor(profile) {
  const state = profile.project || {};
  const list = profile.allRepos || profile.repos || [];
  const name = state.repo || list[0]?.name || 'your-project';
  const listed = list.find((r) => r.name === name);
  const measured = state.data?.[name];
  const data =
    measured ||
    { ...blank(profile.login, name), ...(listed ? { description: listed.description, stars: listed.stars, languages: listed.language ? [{ name: listed.language, share: 1 }] : [] } : {}) };
  const edits = state.edits?.[name] || {};
  const base = { ...defaults(data), ...parsedReadme(data) };
  const sections = Object.fromEntries(PROJECT_SECTIONS.map(({ key }) => [key, edits[key] ?? base[key] ?? '']));
  const options = Object.fromEntries(Object.entries(edits).filter(([k]) => !(k in sections)));
  return {
    ...data,
    sections,
    base,
    options,
    edited: Object.keys(edits).filter((k) => k in sections && edits[k] !== base[k]),
    tagline: (options.tagline ?? data.description ?? '').trim(),
    steps: stepsFor(options.steps, data),
    readmeImported: Boolean(data.readme.trim()),
  };
}

// Rendering runs on every keystroke, and the README only changes when the repo is read again.
const parsed = new WeakMap();
function parsedReadme(data) {
  if (!parsed.has(data)) parsed.set(data, parseReadme(data.readme));
  return parsed.get(data);
}

// Install steps for the artwork: the user's lines ("Clone: Get the repo"), or ones from the repo's files.
function stepsFor(own, data) {
  const lines = String(own || '').split(/[;\n]/).map((l) => l.trim()).filter(Boolean);
  if (lines.length) {
    return lines.slice(0, MAX_STEPS).map((l) => {
      const [title, ...detail] = l.split(':');
      return { title: title.trim(), detail: detail.join(':').trim() };
    });
  }
  return [{ title: 'Clone', detail: 'Get the code' }, ...setupCommands(data).map((s) => ({ title: s.step, detail: s.detail }))].slice(0, MAX_STEPS);
}

// ---------------------------------------------------------------------------
// Edits, kept on this device per account and repo
// ---------------------------------------------------------------------------

const PREF = 'projects';

function loadAll() {
  try {
    const data = JSON.parse(loadPref(PREF, '{}'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

/** Adds the project side to a freshly loaded profile. Sample edits aren't kept between launches. */
export function withProject(profile) {
  const saved = profile.source === 'github' ? loadAll()[profile.login.toLowerCase()] : null;
  const known = (profile.allRepos || []).some((r) => r.name === saved?.repo);
  return {
    ...profile,
    project: { data: {}, ...profile.project, repo: known ? saved.repo : profile.allRepos?.[0]?.name || null, edits: saved?.edits && typeof saved.edits === 'object' ? saved.edits : {} },
  };
}

export function saveProject(profile) {
  if (profile.source !== 'github') return;
  savePref(PREF, JSON.stringify({ ...loadAll(), [profile.login.toLowerCase()]: { repo: profile.project.repo, edits: profile.project.edits } }));
}

/** Forget an account's project edits, or everyone's when no login is given. */
export function forgetProjects(login) {
  if (!login) return savePref(PREF, null);
  const { [login.toLowerCase()]: _gone, ...rest } = loadAll();
  return savePref(PREF, Object.keys(rest).length ? JSON.stringify(rest) : null);
}
