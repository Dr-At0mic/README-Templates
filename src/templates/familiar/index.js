// Familiar — the README itself. Visual Showcase archetype: a creature that grows with the account.

import { composeReadme } from '../compose';
import { STAGES, defaultName, endSvg, heroAlt, heroSvg, panelAlt, panelSvg, read } from './art';

const DEFAULT_SIGNOFF = 'Quietly now. Thanks for visiting.';

function options(p) {
  const o = p.templateData?.familiar || {};
  return { creature: o.creature?.trim() || '', signoff: o.signoff?.trim() || DEFAULT_SIGNOFF };
}

export function render(p) {
  const o = options(p);
  const { name } = read(p, o);
  return composeReadme(p, {
    id: 'familiar',
    name: 'Familiar',
    hero: { draw: (t) => heroSvg(p, t, o), alt: heroAlt(p, o) },
    panel: { draw: (t) => panelSvg(p, t, o), alt: panelAlt(p, o) },
    end: { draw: (t) => endSvg(p, t, o), alt: `${name} asleep in the clearing. ${o.signoff}` },
    now: 'Working on',
    panelTitle: 'Care card',
    workTitle: 'Projects',
    key: [
      '**Species** comes from the main language across public repositories, and the scarf is that language’s colour.',
      `**Growth** comes from contributions in the last year: ${STAGES.slice(1).map((s) => `${s.name.toLowerCase()} from ${s.from.toLocaleString('en-US')}`).join(', ')}.`,
      '**Mood** comes from the current streak: asleep at 0 days, calm from 1, happy from 3, thriving from 14.',
      '**Fireflies:** one for each active day in the last thirty.',
    ],
  });
}

export const familiar = {
  id: 'familiar',
  name: 'Familiar',
  tagline: 'A pixel creature raised by your work: your main language picks the animal, contributions grow it, and your streak sets its mood.',
  animated: true,
  tags: ['Animated', 'Pixel art', 'Cozy', 'Playful'],
  hero: (p, theme) => heroSvg(p, theme, options(p)),
  fields: [
    { key: 'creature', label: 'Creature’s name', maxLength: 18, placeholder: defaultName },
    { key: 'signoff', label: 'Closing line', maxLength: 48, placeholder: () => DEFAULT_SIGNOFF },
  ],
  sponsorPage: {
    defaults: { signoff: 'Thank you for looking after us.' },
    pitchLabel: 'Why sponsor.',
    nowLabel: 'Working on:',
    heroAlt: (p) => heroAlt(p, options(p)),
    panel: { title: 'Care card', art: (p) => panelSvg(p, 'dark', options(p)), alt: (p) => panelAlt(p, options(p)) },
    fundsTitle: 'What your sponsorship feeds',
    wall: { heading: 'Caretakers', top: 'Head caretakers', regular: 'Caretakers', oneTime: 'Friends who stopped by' },
    outro: 'Every sponsor keeps the clearing lit.',
    end: { art: (p) => endSvg(p, 'dark', options(p)), alt: (p) => options(p).signoff },
  },
  render,
};
