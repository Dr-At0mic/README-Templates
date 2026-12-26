// Phosphor — the README itself. Stats Dashboard archetype with a Persona accent: the account as a terminal
// report, with everything that matters repeated as text.

import { composeReadme } from '../compose';
import { TUBE_NAMES, endSvg, heroAlt, heroSvg, panelAlt, panelSvg } from './art';

const DEFAULT_SIGNOFF = 'Session closed. Thanks for stopping by.';
const DEFAULT_THANKS = 'Session funded. Thank you.';

function options(p) {
  const o = p.templateData?.phosphor || {};
  return {
    tube: TUBE_NAMES.includes(o.tube) ? o.tube : 'green',
    portrait: o.portrait === 'figure' ? 'figure' : 'avatar',
    signoff: o.signoff?.trim() || DEFAULT_SIGNOFF,
  };
}

export function render(p) {
  const o = options(p);
  return composeReadme(p, {
    id: 'phosphor',
    name: 'Phosphor',
    hero: { draw: (t) => heroSvg(p, t, o), alt: heroAlt(p, o) },
    panel: { draw: (t) => panelSvg(p, t, o), alt: panelAlt(p) },
    end: { draw: (t) => endSvg(p, t, o), alt: o.signoff },
    now: 'Running now',
    panelTitle: 'Work and history',
    workTitle: 'Projects',
    repoPrefix: () => '`./` ',
    key: [
      'The report covers the last twelve months of public GitHub activity. **Uptime** is years since the account was made, and **streak** is the longest run of active days.',
      'Under the report: one bar per week, then the main languages by bytes across public repositories.',
    ],
  });
}

export const phosphor = {
  id: 'phosphor',
  name: 'Phosphor',
  usesPortrait: true,
  tagline: 'Your avatar printed in characters on a glowing terminal, beside a system report of your real GitHub numbers.',
  animated: true,
  tags: ['Animated', 'Terminal', 'Retro'],
  hero: (p, theme) => heroSvg(p, theme, options(p)),
  fields: [
    {
      key: 'tube',
      label: 'Screen colour',
      options: [
        { value: 'green', label: 'Green' },
        { value: 'amber', label: 'Amber' },
        { value: 'ice', label: 'Ice blue' },
        { value: 'rose', label: 'Rose' },
      ],
    },
    {
      key: 'portrait',
      label: 'Portrait',
      help: 'Your avatar needs a connected account. Without one, you get the astronaut.',
      options: [
        { value: 'avatar', label: 'My GitHub avatar' },
        { value: 'figure', label: 'Astronaut' },
      ],
    },
    { key: 'signoff', label: 'Closing line', maxLength: 56, placeholder: () => DEFAULT_SIGNOFF },
  ],
  sponsorPage: {
    defaults: { signoff: DEFAULT_THANKS },
    pitchLabel: 'Why sponsor.',
    nowLabel: 'Running now:',
    heroAlt: (p) => heroAlt(p, options(p)),
    panel: { title: 'Work and history', art: (p) => panelSvg(p, 'dark', options(p)), alt: panelAlt },
    fundsTitle: 'What your sponsorship keeps running',
    repoPrefix: () => '`./` ',
    wall: { heading: 'Keeping the lights on', top: 'Main power', regular: 'Sponsors', oneTime: 'One-time boosts' },
    outro: 'Every sponsor buys uptime.',
    end: { art: (p) => endSvg(p, 'dark', options(p)), alt: (p) => options(p).signoff },
  },
  render,
};
