// Bento — the README itself. Stats Dashboard archetype: one tray of tiles, then the same facts as text.

import { composeReadme } from '../compose';
import { ACCENT_NAMES, endSvg, heroAlt, heroSvg, panelAlt, panelSvg } from './art';

const DEFAULT_SIGNOFF = 'Say hello any time.';

function options(p) {
  const o = p.templateData?.bento || {};
  return { accent: ACCENT_NAMES.includes(o.accent) ? o.accent : 'sunrise', signoff: o.signoff?.trim() || DEFAULT_SIGNOFF };
}

export function render(p) {
  const o = options(p);
  return composeReadme(p, {
    id: 'bento',
    name: 'Bento',
    hero: { draw: (t) => heroSvg(p, t, o), alt: heroAlt(p) },
    panel: { draw: (t) => panelSvg(p, t, o), alt: panelAlt(p) },
    end: { draw: (t) => endSvg(p, t, o), alt: `${o.signoff} github.com/${p.login}` },
    panelTitle: 'Projects',
    workTitle: 'Links and details',
    key: [
      'Everything covers the last twelve months of public GitHub activity, except stars, followers and languages, which are totals.',
      '**Best streak:** the dial is the year, one tick per day from the top, and the lit part is the longest run of active days.',
      '**Languages** are sized by bytes across public repositories. **Busiest day** compares the average for each weekday.',
      '**Projects:** the corner is the language’s colour, and it grows with stars.',
    ],
  });
}

export const bento = {
  id: 'bento',
  name: 'Bento',
  tagline: 'A clean tray of tiles: your name, year, streak, rhythm, languages, stars and what you’re on now, each with its own small picture.',
  animated: true,
  tags: ['Animated', 'Bento', 'Dashboard', 'Minimal', 'Professional'],
  hero: (p, theme) => heroSvg(p, theme, options(p)),
  fields: [
    {
      key: 'accent',
      label: 'Colour',
      options: [
        { value: 'sunrise', label: 'Sunrise' },
        { value: 'lagoon', label: 'Lagoon' },
        { value: 'orchard', label: 'Orchard' },
        { value: 'graphite', label: 'Graphite' },
      ],
    },
    { key: 'signoff', label: 'Closing line', maxLength: 48, placeholder: () => DEFAULT_SIGNOFF },
  ],
  sponsorPage: {
    defaults: { signoff: 'Thank you for being here.' },
    pitchLabel: 'Why sponsor.',
    nowLabel: 'Now:',
    heroAlt,
    panel: { title: 'Projects', art: (p) => panelSvg(p, 'dark', options(p)), alt: panelAlt },
    fundsTitle: 'What your sponsorship supports',
    wall: { heading: 'Sponsors', top: 'Top sponsors', regular: 'Sponsors', oneTime: 'One-time sponsors' },
    outro: 'Every sponsor makes room for more work like this.',
    end: { art: (p) => endSvg(p, 'dark', options(p)), alt: (p) => options(p).signoff },
  },
  render,
};
