// Liftoff — the README itself, for project repositories (`kind: 'repo'`). A launch page: what it is, how to
// install it and how to use it come first, then the features and the rest. Every fact in the art is repeated
// as Markdown under normal headings.

import { OWN_MARK, PROJECT_SECTIONS, asList, commandLines, listItems, projectFor } from '../../lib/project';
import { html, picture } from '../common';
import { heroAlt, heroSvg, orbitSvg, payloadAlt, payloadSvg, planAlt, planSvg } from './art';

const DEFAULT_SIGNOFF = 'Now go build something.';
const ORDER = ['overview', 'installation', 'usage', 'features', 'preview', 'technologies', 'structure', 'contributing', 'license'];
const file = (slot, theme) => `assets/liftoff-${slot}-${theme}.svg`;

const firstCommand = (project) => commandLines(project.sections.installation)[0] || `git clone ${project.url}.git`;

function options(project) {
  const o = project.options;
  return {
    command: o.command?.trim() || firstCommand(project),
    worksWith: String(o.worksWith || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6),
    signoff: o.signoff?.trim() || DEFAULT_SIGNOFF,
  };
}

const anchor = (title) => title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

export function render(profile) {
  const project = projectFor(profile);
  const o = options(project);
  const assets = {};
  const panel = (slot, draw, alt) => {
    for (const theme of ['dark', 'light']) assets[file(slot, theme)] = draw(theme);
    return picture(file(slot, 'dark'), file(slot, 'light'), alt);
  };
  const text = (key) => project.sections[key].trim();
  const shown = ORDER.map((key) => PROJECT_SECTIONS.find((s) => s.key === key)).filter((s) => text(s.key));

  const out = [OWN_MARK, panel('hero', (t) => heroSvg(project, t, o), heroAlt(project, o)), ''];
  out.push(`<p align="center"><b>${html(project.name)}</b>${project.tagline ? ` · ${html(project.tagline)}` : ''}${/^https?:\/\//i.test(project.homepage) ? `<br><a href="${html(project.homepage)}">${html(project.homepage.replace(/^https?:\/\/|\/$/gi, ''))}</a>` : ''}${o.worksWith.length ? `<br>Works with ${html(o.worksWith.join(', '))}` : ''}</p>`, '');
  // The command from the picture, as text that can be copied. The fence outgrows any backticks inside.
  const fence = '`'.repeat(Math.max(3, ...(o.command.match(/`+/g) || []).map((m) => m.length + 1)));
  out.push(`${fence}bash`, o.command, fence, '');
  if (shown.length > 2) out.push(`<p align="center">${shown.map((s) => `<a href="#${anchor(s.title)}">${s.title}</a>`).join(' · ')}</p>`, '');

  for (const { key, title } of shown) {
    out.push(`## ${title}`, '');
    if (key === 'features') {
      const items = listItems(text(key));
      if (items.length) out.push(panel('payload', (t) => payloadSvg(project, items, t), payloadAlt(items)), '');
      out.push(asList(text(key)), '');
    } else if (key === 'installation') {
      out.push(panel('plan', (t) => planSvg(project, t), planAlt(project)), '', text(key), '');
    } else {
      out.push(key === 'technologies' ? asList(text(key)) : text(key), '');
    }
  }
  if (text('extra')) out.push(text('extra'), '');
  out.push(panel('orbit', (t) => orbitSvg(project, t, o), o.signoff));

  return { markdown: `${out.join('\n')}\n`, assets, readmePath: project.readmePath };
}

export const liftoff = {
  id: 'liftoff',
  kind: 'repo',
  name: 'Liftoff',
  tagline: 'A launch page for a tool, library or agent: a rocket trail over still water, your real install commands as a flight plan, and features as the payload.',
  animated: true,
  tags: ['Project README', 'Animated', 'Launch', 'CLI', 'AI tools'],
  hero: (profile, theme) => {
    const project = projectFor(profile);
    return heroSvg(project, theme, options(project));
  },
  fields: [
    { key: 'tagline', label: 'Tagline', maxLength: 160, placeholder: (p) => p.description || 'One line about the project', help: "Empty uses the repo's description." },
    { key: 'command', label: 'First command', maxLength: 120, placeholder: firstCommand, help: 'Shown in the header, and as text to copy under it. Empty uses the first command under Installation.' },
    { key: 'worksWith', label: 'Works with', maxLength: 120, placeholder: () => 'macOS, Linux, Windows', help: 'Up to six platforms, editors or agents, separated by commas. Shown as text, with no logos.' },
    { key: 'steps', label: 'Install steps', maxLength: 240, placeholder: (p) => p.steps.map((s) => `${s.title}: ${s.detail}`).join('; '), help: 'For the flight plan, up to five: “Install: Get the package; Run: Start it”.' },
    { key: 'signoff', label: 'Closing line', maxLength: 44, placeholder: () => DEFAULT_SIGNOFF },
  ],
  render,
};
