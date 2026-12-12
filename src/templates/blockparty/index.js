// Block Party — the README itself. The first template for project repositories (`kind: 'repo'`): it reads
// profile.project through projectFor() instead of describing the person. Visual Showcase archetype with a
// themed accent: four animated panels, and every fact in them repeated as normal Markdown under normal
// headings, so the README still works as documentation with the images off.

import { OWN_MARK, PROJECT_SECTIONS, asList, itemNames, projectFor } from '../../lib/project';
import { html, picture } from '../common';
import { courseAlt, courseSvg, encoreAlt, encoreSvg, featuresAlt, featuresSvg, heroAlt, heroSvg } from './art';
import { LOOKS, hostLook } from './kit';

const DEFAULT_SIGNOFF = { concert: 'You stayed for the encore.', world: 'You reached the end of the README.' };
const file = (slot, theme) => `assets/block-party-${slot}-${theme}.svg`;

function options(project) {
  const o = project.options;
  const scene = o.scene === 'world' ? 'world' : 'concert';
  return { scene, host: hostLook(o), signoff: o.signoff?.trim() || DEFAULT_SIGNOFF[scene] };
}

// GitHub's heading anchors: lower case, punctuation dropped, spaces to hyphens.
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
  const shown = PROJECT_SECTIONS.filter((s) => s.key !== 'extra' && text(s.key));

  const out = [OWN_MARK, panel('hero', (t) => heroSvg(project, t, o), heroAlt(project, o)), ''];
  out.push(`<p align="center"><b>${html(project.name)}</b>${project.tagline ? ` · ${html(project.tagline)}` : ''}${/^https?:\/\//i.test(project.homepage) ? `<br><a href="${html(project.homepage)}">${html(project.homepage.replace(/^https?:\/\/|\/$/gi, ''))}</a>` : ''}</p>`, '');
  if (shown.length > 2) out.push(`<p align="center">${shown.map((s) => `<a href="#${anchor(s.title)}">${s.title}</a>`).join(' · ')}</p>`, '');

  for (const { key, title } of shown) {
    out.push(`## ${title}`, '');
    if (key === 'features') {
      const names = itemNames(text(key));
      if (names.length) out.push(panel('features', (t) => featuresSvg(project, names, t, o), featuresAlt(names, o)), '');
      out.push(asList(text(key)), '');
    } else if (key === 'installation') {
      out.push(panel('install', (t) => courseSvg(project, t, o), courseAlt(project)), '', text(key), '');
    } else if (key === 'technologies') {
      out.push(asList(text(key)), '');
    } else {
      out.push(text(key), '');
    }
  }
  if (text('extra')) out.push(text('extra'), '');
  out.push(panel('encore', (t) => encoreSvg(t, o), encoreAlt(o)));

  return { markdown: `${out.join('\n')}\n`, assets, readmePath: project.readmePath };
}

const choices = (group) => Object.entries(LOOKS[group]).map(([value, [label]]) => ({ value, label }));

export const blockparty = {
  id: 'blockparty',
  kind: 'repo',
  name: 'Block Party',
  tagline: 'For a project repo: its name in bricks over a blocky world, features as a tracklist or a backpack, and install steps as an obstacle course.',
  animated: true,
  tags: ['Project README', 'Animated', 'Games'],
  hero: (profile, theme) => {
    const project = projectFor(profile);
    return heroSvg(project, theme, options(project));
  },
  // Stored with the project's other edits, per repo.
  fields: [
    {
      key: 'scene',
      label: 'Scene',
      options: [
        { value: 'concert', label: 'Concert: stage, crowd, tracklist' },
        { value: 'world', label: 'Game world: tower, coins, backpack' },
      ],
    },
    { key: 'tagline', label: 'Tagline', maxLength: 160, placeholder: (p) => p.description || 'One line about the project', help: "Empty uses the repo's description." },
    { key: 'steps', label: 'Install steps', maxLength: 240, placeholder: (p) => p.steps.map((s) => `${s.title}: ${s.detail}`).join('; '), help: 'For the obstacle course, up to five: “Clone: Get the code; Build: Compile it”.' },
    { key: 'skin', label: 'Host: skin', options: choices('skin') },
    { key: 'hair', label: 'Host: hair', options: choices('hair') },
    { key: 'face', label: 'Host: face', options: choices('face') },
    { key: 'outfit', label: 'Host: outfit', options: choices('outfit') },
    { key: 'signoff', label: 'Closing line', maxLength: 44, placeholder: (p) => DEFAULT_SIGNOFF[p.options.scene === 'world' ? 'world' : 'concert'] },
  ],
  render,
};
