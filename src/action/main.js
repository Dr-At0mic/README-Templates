// The auto-refresh GitHub Action: reads the settings that Publish left in the profile repo, loads the
// account's public numbers, draws the README again and commits only the files that changed.
// Built into action/index.mjs with `npm run build:action`; run that after changing a template.

import { CONFIG_PATH, applyConfig, formatConfig } from '../lib/autorefresh';
import { blobSha, fetchPublicProfile, listFiles, publishFiles, readFile } from '../lib/github';
import { TEMPLATES } from '../templates';
import { currentId } from '../templates/renamed';

const say = (level, text) => console.log(`::${level}::${String(text).replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);

export async function refresh(token, repository) {
  const [login, name] = repository.split('/');
  if (login.toLowerCase() !== name.toLowerCase()) throw new Error(`This refreshes profile READMEs, so it only runs in ${login}/${login}, not ${repository}.`);

  const saved = await readFile(token, login, name, CONFIG_PATH);
  if (!saved) return `Nothing to refresh: ${CONFIG_PATH} isn't in this repo. Publish with auto-refresh on to add it.`;
  const config = JSON.parse(saved.text);
  const template = TEMPLATES.find((t) => t.id === currentId(config.template) && t.kind !== 'repo');
  if (config.version !== 1 || !template) throw new Error(`These settings need a newer version of README Templates. Publish again from the app.`);

  const profile = applyConfig(await fetchPublicProfile(token, login), config);
  const output = template.render(profile);
  const current = await listFiles(token, login, name);

  const files = [];
  for (const [path, content] of Object.entries(output.assets)) if (current.get(path) !== (await blobSha(content))) files.push({ path, content });

  const untouched = current.get('README.md') === config.readmeSha;
  const readmeSha = await blobSha(output.markdown);
  if (!untouched) say('notice', 'README.md was edited after it was published, so only the artwork is refreshed. Publish again from README Templates to refresh the text too.');
  else if (readmeSha !== config.readmeSha) {
    files.push({ path: 'README.md', content: output.markdown }, { path: CONFIG_PATH, content: formatConfig({ ...config, readmeSha }) });
  }
  if (!files.length) return 'Already up to date.';

  const { commitUrl } = await publishFiles(token, { login, name, files, message: `Refresh profile README (${template.name})` });
  return `Refreshed ${files.length} ${files.length === 1 ? 'file' : 'files'}: ${commitUrl}`;
}

if (process.env.GITHUB_ACTIONS) {
  refresh(process.env.INPUT_TOKEN, process.env.GITHUB_REPOSITORY).then(
    (text) => console.log(text),
    (err) => {
      say('error', err.message);
      process.exitCode = 1;
    }
  );
}
