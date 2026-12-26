// Islet — the README itself. Visual Showcase archetype: the year as an island, then the usual text.

import { composeReadme } from '../compose';
import { endSvg, heroAlt, heroSvg, panelAlt, panelSvg } from './art';

const DEFAULT_SIGNOFF = 'Fair winds. Come back soon.';

const options = (p) => ({ signoff: p.templateData?.islet?.signoff?.trim() || DEFAULT_SIGNOFF });

export function render(p) {
  const o = options(p);
  return composeReadme(p, {
    id: 'islet',
    name: 'Islet',
    hero: { draw: (t) => heroSvg(p, t, o), alt: heroAlt(p) },
    panel: { draw: (t) => panelSvg(p, t), alt: panelAlt(p) },
    end: { draw: (t) => endSvg(p, t, o), alt: `A sailing boat leaving a small lighthouse island. ${o.signoff}` },
    now: 'Building now',
    panelTitle: 'Survey of the island',
    workTitle: 'Landmarks',
    key: [
      '**One tile is one day** of the last year, and its height is that day’s contributions. The busiest days are placed at the peaks and quiet days at the beach, so the island is sorted by activity, not by date.',
      'The flag marks the best day. Buildings are featured projects, with roofs in the colour of their main language.',
    ],
  });
}

export const islet = {
  id: 'islet',
  name: 'Islet',
  tagline: 'Your year as a tiny isometric island: a tile for every day, your best days as the peaks, and your projects as its buildings.',
  animated: true,
  tags: ['Animated', 'Isometric', 'Cozy', 'Data art'],
  hero: (p, theme) => heroSvg(p, theme, options(p)),
  fields: [{ key: 'signoff', label: 'Closing line', maxLength: 48, placeholder: () => DEFAULT_SIGNOFF }],
  sponsorPage: {
    defaults: { signoff: 'Thank you for keeping the light on.' },
    pitchLabel: 'Why sponsor.',
    nowLabel: 'Building now:',
    heroAlt,
    panel: { title: 'Survey of the island', art: (p) => panelSvg(p, 'dark'), alt: panelAlt },
    fundsTitle: 'Landmarks your sponsorship keeps standing',
    wall: { heading: 'Islanders', top: 'Lighthouse keepers', regular: 'Residents', oneTime: 'Visitors' },
    outro: 'Every sponsor adds ground to stand on.',
    end: { art: (p) => endSvg(p, 'dark', options(p)), alt: (p) => options(p).signoff },
  },
  render,
};
