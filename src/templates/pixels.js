// Block lettering for the pixel-styled templates, using the letterforms drawn for Block Party.

import { GLYPHS } from './blockparty/kit';
import { escapeXml, r1 } from './common';

const MARKS = /[^\x20-\x7e]/g;
/** Upper case without accents ("José" → "JOSE"), or null when the alphabet has no letters for it. */
export function blockable(text) {
  const plain = String(text).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  if (MARKS.test(plain) || [...plain].some((ch) => ch !== ' ' && !GLYPHS[ch])) return null;
  return plain;
}

/** SVG path of a word in square pixels of size s. Runs are merged, so letters stay small in the file. */
export function wordPath(word, x, y, s) {
  let d = '';
  [...word].forEach((ch, i) => {
    (GLYPHS[ch] || []).forEach((row, j) => {
      for (const run of row.matchAll(/1+/g)) d += `M${r1(x + (i * 6 + run.index) * s)} ${r1(y + j * s)}h${r1(run[0].length * s)}v${r1(s)}h${r1(-run[0].length * s)}z`;
    });
  });
  return d;
}

/**
 * A name in block letters with a solid drop, on up to three lines, top left at (x, y). Names this alphabet
 * can't spell are set in bold system type instead. Returns the drawing and the height it used.
 */
export function blockName(name, { x, y, maxWidth, maxPixel = 9, minPixel = 4, fill, drop, font, cls = '' }) {
  const plain = blockable(name);
  const words = String(plain || name).split(/\s+/).filter(Boolean);
  const lines = [];
  const limit = plain ? Math.floor(maxWidth / (6 * maxPixel)) : 12;
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && `${last} ${w}`.length <= limit) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  if (lines.length > 3) lines.splice(2, lines.length, lines.slice(2).join(' '));
  const longest = Math.max(...lines.map((l) => l.length));
  const s = Math.min(maxPixel, Math.floor((maxWidth / (longest * 6 - 1)) * 2) / 2);
  if (plain && s >= minPixel) {
    const lead = 9.4 * s;
    const svg = lines
      .map((l, i) => {
        const d = wordPath(l, x, y + i * lead, s);
        return `<g${cls ? ` class="${cls}" style="animation-delay:${(0.1 + i * 0.12).toFixed(2)}s"` : ''} shape-rendering="crispEdges"><path d="${d}" fill="${drop}" transform="translate(0 ${r1(s * 0.75)})"/><path d="${d}" fill="${fill}"/></g>`;
      })
      .join('');
    return { svg, height: (lines.length - 1) * lead + 7.75 * s };
  }
  const size = Math.max(24, Math.min(58, Math.floor(maxWidth / (Math.max(...lines.map((l) => [...l].length)) * 0.66))));
  const fit = (l) => ([...l].length * size * 0.66 > maxWidth ? ` textLength="${maxWidth}" lengthAdjust="spacingAndGlyphs"` : '');
  return {
    svg: lines.map((l, i) => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${r1(y + size * 0.85 + i * size * 1.08)}" font-family="${font}" font-size="${size}" font-weight="700" fill="${fill}"${fit(l)}>${escapeXml(l)}</text>`).join(''),
    height: size * (0.9 + (lines.length - 1) * 1.08),
  };
}
