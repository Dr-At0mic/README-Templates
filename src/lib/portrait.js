// The account's own avatar as a small grid of brightness levels, for templates that draw it as text. It's
// read in the browser and kept with the profile; the picture itself is never stored or published.
// Each row is a string with one hex digit per cell, 0 (dark) to f (bright).

export const PORTRAIT_COLS = 78;
export const PORTRAIT_ROWS = 40;

/** Brightness values (0–255) → rows of hex digits, stretched so flat pictures still have contrast. */
export function toLevels(values, cols = PORTRAIT_COLS) {
  const sorted = [...values].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.02)];
  const hi = sorted[Math.floor(sorted.length * 0.98)];
  if (!(hi - lo > 8)) return null; // a blank square says nothing
  const rows = [];
  for (let i = 0; i < values.length; i += cols) {
    rows.push(
      values
        .slice(i, i + cols)
        .map((v) => Math.round(Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 15).toString(16))
        .join('')
    );
  }
  return rows;
}

export const isPortrait = (rows) =>
  Array.isArray(rows) && rows.length === PORTRAIT_ROWS && rows.every((r) => typeof r === 'string' && r.length === PORTRAIT_COLS && /^[0-9a-f]+$/.test(r));

/** Never throws: without a portrait, templates draw their own figure. */
export async function loadPortrait(url) {
  if (!url || typeof document === 'undefined') return null;
  try {
    const src = new URL(url);
    src.searchParams.set('s', '240');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src.href;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = PORTRAIT_COLS;
    canvas.height = PORTRAIT_ROWS;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const values = [];
    for (let i = 0; i < data.length; i += 4) values.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
    return toLevels(values);
  } catch {
    return null;
  }
}
