// Templates that changed their id. Saved choices, presets and daily-refresh settings from before the change
// still use the old one.
const RENAMED = { pacman: 'burrow' };

export const currentId = (id) => (Object.hasOwn(RENAMED, id) ? RENAMED[id] : id);
