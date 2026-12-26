// Auto-refresh: a small GitHub workflow in the profile repo that redraws the README once a day with this
// project's own action (see action.yml and src/action/main.js). It runs on GitHub with the token GitHub gives
// each run, so the user's own key is never stored in the repo.
//
// The repo is public, so the settings file holds only what the README shows already.

import { version } from '../../package.json';
import { blobSha } from './github';
import { mergeFields, pickFields } from './presets';
import { groupSponsors } from './sponsors';

export const CONFIG_PATH = '.github/readme-templates.json';
export const WORKFLOW_PATH = '.github/workflows/readme-templates.yml';
const ACTION = 'Dr-At0mic/README-Templates';

/** What a daily run needs to draw this README again. */
export async function toConfig(profile, template, markdown) {
  const { sponsorPitch, templateData, sponsorWall, ...fields } = pickFields(profile);
  const own = templateData[template.id];
  const config = {
    about: 'Settings for the daily README refresh. Publish again from README Templates to change them.',
    version: 1,
    template: template.id,
    // Checked before each refresh: a README that was edited by hand is left alone.
    readmeSha: await blobSha(markdown),
    fields: { ...fields, sponsorWall, templateData: own ? { [template.id]: own } : {} },
  };
  if (template.usesPortrait && profile.portrait) config.portrait = profile.portrait;
  if (sponsorWall && profile.sponsorData && !profile.sponsorData.unavailable) {
    // Amounts are replaced by the group they put a sponsor in, because amounts are private.
    const { top, regular, oneTime } = groupSponsors(profile.sponsorData.sponsors || []);
    const ranked = [...top.map((s) => [s, 2]), ...regular.map((s) => [s, 1]), ...oneTime.map((s) => [s, 0])];
    const goal = profile.sponsorData.goal;
    config.sponsors = {
      goal: goal ? { title: goal.title, percentComplete: goal.percentComplete } : null,
      sponsors: ranked.map(([{ login, name, url, avatarUrl, oneTime: once }, monthly]) => ({ login, name, url, avatarUrl, oneTime: once, monthly })),
    };
  }
  return config;
}

/** Fresh GitHub data with the saved settings applied. */
export const applyConfig = (live, config) => ({
  ...live,
  ...mergeFields({ ...live, templateData: {} }, config.fields || {}),
  portrait: config.portrait,
  sponsorData: config.sponsors,
});

/** One run a day, at a minute that depends on the login so that everyone's runs don't start together. */
export function workflowYaml(login) {
  const seed = [...login.toLowerCase()].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return `# Redraws the profile README once a day. Made by README Templates (https://github.com/${ACTION}).
# To stop it, delete this file or turn the workflow off in the Actions tab.
name: Refresh profile README

on:
  schedule:
    - cron: '${seed % 60} ${(seed >>> 6) % 6} * * *'
  workflow_dispatch:

permissions:
  contents: write

concurrency: refresh-readme

jobs:
  refresh:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: ${ACTION}@v${version}
`;
}

export const formatConfig = (config) => `${JSON.stringify(config, null, 2)}\n`;

export async function autoRefreshFiles(profile, template, markdown) {
  return [
    { path: CONFIG_PATH, content: formatConfig(await toConfig(profile, template, markdown)) },
    { path: WORKFLOW_PATH, content: workflowYaml(profile.login) },
  ];
}
