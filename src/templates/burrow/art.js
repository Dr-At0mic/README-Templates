// Burrow — animated SVG artwork: your year as the tunnels under a garden.
//
// Hero: a cutaway of the ground at night. The tunnels are your contribution calendar, one column per
// week and one row per weekday, with a seed for every day (bigger and brighter on busier days) and a
// crystal on your busiest days. The tunnel walls are generated from your username. A mole with a
// headlamp digs its way to a crystal, its lamp flares, and it finds the beetles hiding in the tunnels:
// your featured repos. Each one shows its stars, curls up and rolls home to the nest. The run is
// simulated here, tick by tick, and baked into keyframes.
// Finds: the beetles introduced one by one with their projects, your numbers as the haul, and your
// languages as crystals.
// End card: the beetles parade through with the mole behind them, then the mole digs out your sign-off.
//
// Every character, tunnel and letter is drawn from scratch. Same rules as the other animated templates:
// CSS keyframes only, the un-animated state is the final frame, at most two infinite loops per image, no
// filters, no web fonts (the lettering is drawn as paths), and prefers-reduced-motion stops everything.

import { seededRandom } from '../../lib/random';
import { langColor } from '../adhd/art';
import { escapeXml } from '../pulsar/art';

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

const EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';
const REDUCED = '@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }';

// The two loops each image is allowed: `flip` (the two frames of a beetle's legs) and `paddle` (the
// mole's paws; each rests stretched forward, so the keyframe only names the pull back).
const LOOPS = `@keyframes flip{0%,49.9%{opacity:1}50%,100%{opacity:0}}
@keyframes paddle{50%{transform:rotate(0deg)}}`;

// Shared one-shot keyframes. `fade` doubles as a step (hidden until its delay) with step-end, and
// `held` keeps something visible until it is gathered or its moment has passed.
const SEQ = `@keyframes fade{from{opacity:0}}
@keyframes held{from{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes pop{from{transform:scale(0)}}
@keyframes draw{from{stroke-dashoffset:1}}`;

export const THEMES = {
  dark: {
    sky: ['#0b1230', '#1d2a52'],
    star: '#ffffff',
    moon: '#f7ecc9',
    grass: ['#4f9a5b', '#2f6b44'],
    soil: '#5b3d29',
    soilDark: '#2c1b12',
    soilLit: '#83593b',
    pebble: '#74533b',
    floor: '#1b110c',
    line: '#ffffff',
    lineOp: 0.08,
    fg: '#fbf1de',
    muted: '#bcab94',
    onSoil: '#fbeed8',
    onSoilMuted: '#e2ccab',
    name: ['#fff0c4', '#ffc46b', '#f58a45'],
    nameLit: 0.55,
    seed: '#ffe2a8',
    levels: [0.34, 0.6, 0.76, 0.9, 1],
    crystal: ['#d6fff8', '#5ff0e0', '#1fa99f'],
    find: '#7df5e8',
    ready: '#ffc46b',
    fur: '#a79cc9',
    furLit: '#c6bde0',
    skin: '#ffb3a7',
    helmet: '#ff8a4a',
    helmetDark: '#d9622a',
    lamp: '#fff6c9',
    glow: '#fff6c9',
    beam: 0.42,
    edge: '#1b110c',
    beetles: ['#4fe0a0', '#b9a0ff', '#ff917d', '#e6d15c'],
    leg: '#d2bfa5',
    spot: '#1b110c',
    wing: '#fff3cf',
    rows: ['#ffc46b', '#ffcf86', '#fbd9a2', '#f3dfbb', '#e9dcc4', '#d9ccb6', '#c9bca6'],
  },
  light: {
    sky: ['#cfeaf5', '#f3f7ea'],
    star: '#ffffff',
    moon: '#ffd35c',
    grass: ['#6cb85c', '#47924a'],
    soil: '#bd9066',
    soilDark: '#8a6040',
    soilLit: '#d8b186',
    pebble: '#a97d55',
    floor: '#fbf0db',
    line: '#000000',
    lineOp: 0.1,
    fg: '#2b1b10',
    muted: '#6b543e',
    onSoil: '#22130a',
    onSoilMuted: '#321e10',
    name: ['#c05a1c', '#9a4212', '#742c0a'],
    nameLit: 0.35,
    seed: '#8c5a1c',
    levels: [0.34, 0.55, 0.72, 0.86, 1],
    crystal: ['#8ff0e6', '#12b3a8', '#0a7a74'],
    find: '#07746d',
    ready: '#a34a12',
    fur: '#6f6592',
    furLit: '#9287b5',
    skin: '#f59a8c',
    helmet: '#f0702c',
    helmetDark: '#bd4c14',
    lamp: '#fff3b0',
    glow: '#ffc93c',
    beam: 0.75,
    edge: '#3a2616',
    beetles: ['#0d8557', '#6b49cc', '#c4432d', '#866800'],
    leg: '#4a3220',
    spot: '#2b1b10',
    wing: '#ffe9b0',
    rows: ['#8f3f0f', '#8a4617', '#834c20', '#7a4f29', '#705031', '#675039', '#5f4f40'],
  },
};

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const trunc = (s, n) => {
  const str = String(s ?? '');
  return str.length > n ? `${str.slice(0, Math.max(1, n - 1)).trimEnd()}…` : str;
};
const short = (v) => (v >= 10000 ? `${Math.round(v / 1000)}K` : v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v));
const dayMonth = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : '');
const secs = (t) => `${r2(t)}s`;

// Rounds every number interpolated into a path, so the markup stays small.
const pth = (strings, ...vals) =>
  strings.reduce((s, str, i) => s + str + (i < vals.length ? (typeof vals[i] === 'number' ? r1(vals[i]) : vals[i]) : ''), '');

// One line if it fits, otherwise two lines split at the space nearest the middle.
function balance(text, maxChars) {
  const t = String(text || '').trim().replace(/\s+/g, ' ');
  if (t.length <= maxChars) return t ? [t] : [];
  let cut = -1;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === ' ' && (cut < 0 || Math.abs(i - t.length / 2) < Math.abs(cut - t.length / 2))) cut = i;
  }
  return cut < 0 ? [trunc(t, maxChars)] : [trunc(t.slice(0, cut), maxChars), trunc(t.slice(cut + 1), maxChars)];
}

function mix(a, b, t) {
  const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// ---------------------------------------------------------------------------
// Lettering
// ---------------------------------------------------------------------------

// A 5×7 pixel font for the small lettering (counters, labels). Rows top to bottom.
const PIXEL = {
  ' ': '..... ..... ..... ..... ..... ..... .....',
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '###.. #..#. #...# #...# #...# #..#. ###..',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .####',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# #...# ##..# #.#.# #..## #...# #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.',
  1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  2: '.###. #...# ....# ...#. ..#.. .#... #####',
  3: '##### ...#. ..#.. ...#. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  5: '##### #.... ####. ....# ....# #...# .###.',
  6: '..##. .#... #.... ####. #...# #...# .###.',
  7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.',
  9: '.###. #...# #...# .#### ....# ...#. .##..',
  '.': '..... ..... ..... ..... ..... .##.. .##..',
  ',': '..... ..... ..... ..... .##.. ..#.. .#...',
  ':': '..... .##.. .##.. ..... .##.. .##.. .....',
  ';': '..... .##.. .##.. ..... .##.. ..#.. .#...',
  '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
  '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
  '-': '..... ..... ..... .###. ..... ..... .....',
  _: '..... ..... ..... ..... ..... ..... #####',
  "'": '..#.. ..#.. .#... ..... ..... ..... .....',
  '"': '.#.#. .#.#. ..... ..... ..... ..... .....',
  '/': '....# ....# ...#. ..#.. .#... #.... #....',
  '|': '..#.. ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  '·': '..... ..... ..... ..#.. ..... ..... .....',
  '★': '..#.. ..#.. ##### .###. .#.#. #...# .....',
  '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
  '*': '..... #.#.# .###. ##### .###. #.#.# .....',
  '=': '..... ..... ##### ..... ##### ..... .....',
  '%': '##..# ##.#. ...#. ..#.. .#... .#.## #..##',
  '#': '.#.#. ##### .#.#. .#.#. .#.#. ##### .#.#.',
  '@': '.###. #...# #.### #.#.# #.##. #.... .####',
  '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
  '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
  ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...',
  '<': '...#. ..#.. .#... #.... .#... ..#.. ...#.',
  '>': '.#... ..#.. ...#. ....# ...#. ..#.. .#...',
  '×': '..... #...# .#.#. ..#.. .#.#. #...# .....',
};

const pixelSafe = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ');
const canPixel = (s) => [...pixelSafe(s)].every((ch) => PIXEL[ch]);
const pixelWidth = (s, px) => {
  const len = [...pixelSafe(s)].length;
  return len ? (len * 6 - 1) * px : 0;
};

function glyphPath(ch) {
  return PIXEL[ch]
    .split(' ')
    .map((row, y) => {
      let d = '';
      for (let x = 0; x < 5; x++) {
        if (row[x] !== '#') continue;
        let e = x;
        while (e < 5 && row[e] === '#') e++;
        d += `M${x} ${y}h${e - x}v1h${x - e}z`;
        x = e;
      }
      return d;
    })
    .join('');
}

// Pixel text is <use> of one path per glyph, so a glyph costs its outline once per image.
// Strings the font can't draw (accents are folded away first) fall back to a monospace <text>.
function pixelKit() {
  const used = new Set();
  const id = (ch) => `px${ch.codePointAt(0).toString(16)}`;
  const glyphs = (str) =>
    [...str]
      .map((ch, i) => {
        if (ch === ' ') return '';
        used.add(ch);
        return `<use xlink:href="#${id(ch)}" x="${i * 6}"/>`;
      })
      .join('');
  function text(s, x, y, px, { anchor = 'start', fill, attrs = '' } = {}) {
    const str = pixelSafe(s);
    if (!str.trim()) return '';
    if (![...str].every((ch) => PIXEL[ch])) {
      return `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-family="${MONO}" font-size="${r1(px * 8)}" font-weight="700" fill="${fill}"${attrs}>${escapeXml(String(s).toUpperCase())}</text>`;
    }
    const w = pixelWidth(str, px);
    const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return `<g transform="translate(${r2(x0)} ${r2(y - 7 * px)}) scale(${px})" fill="${fill}"${attrs}>${glyphs(str)}</g>`;
  }
  // A strip of digits 0-9 four times over, for rolling counters.
  function strip() {
    [...'0123456789'].forEach((ch) => used.add(ch));
    return `<g id="dstrip">${Array.from({ length: 40 }, (_, i) => `<use xlink:href="#${id(String(i % 10))}" y="${i * 9}"/>`).join('')}</g><clipPath id="dclip"><rect x="-.5" y="-.5" width="6" height="8"/></clipPath>`;
  }
  const defs = () => [...used].map((ch) => `<path id="${id(ch)}" d="${glyphPath(ch)}"/>`).join('');
  return { text, strip, defs };
}

// Rolling counter in pixel digits: every digit turns as many times as it really would, folded into
// a strip of four laps, from 0 up to `value`.
function pixelCounter(value, digits, x, baseline, px, fill, { anchor = 'start', cls = 'roll' } = {}) {
  const str = String(Math.max(0, Math.round(value))).padStart(digits, '0');
  const w = (str.length * 6 - 1) * px;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return `<g transform="translate(${r2(x0)} ${r2(baseline - 7 * px)}) scale(${px})" fill="${fill}">${[...str]
    .map((_, i) => {
      const p = 10 ** (str.length - 1 - i);
      let idx = Math.floor(value / p);
      while (idx > 39) idx -= 10;
      return `<g transform="translate(${i * 6} 0)" clip-path="url(#dclip)"><g class="${cls}" style="transform:translateY(${-idx * 9}px)"><use xlink:href="#dstrip"/></g></g>`;
    })
    .join('')}</g>`;
}

// Lettering for the name: a stroke font traced on a 4×6 grid, drawn with one thick round
// stroke, like a tunnel of its own. Glyphs are [width, path] with M/L/H/V/Z in grid units.
const TUBE = {
  A: [4, 'M0 6V0H4V6M0 3.2H4'],
  B: [4, 'M3.2 3V0H0V6H4V3H0'],
  C: [4, 'M4 0H0V6H4'],
  D: [4, 'M0 0H2.6L4 1.6V4.4L2.6 6H0Z'],
  E: [4, 'M4 0H0V6H4M0 3H3'],
  F: [4, 'M4 0H0V6M0 3H3'],
  G: [4, 'M4 0H0V6H4V3.2H2'],
  H: [4, 'M0 0V6M4 0V6M0 3H4'],
  I: [2, 'M0 0H2M1 0V6M0 6H2'],
  J: [4, 'M1 0H4V6H0V4.4'],
  K: [4, 'M0 0V6M4 0L1.2 3H0M1.2 3L4 6'],
  L: [4, 'M0 0V6H4'],
  M: [5, 'M0 6V0L2.5 3.4L5 0V6'],
  N: [4, 'M0 6V0L4 6V0'],
  O: [4, 'M0 0H4V6H0Z'],
  P: [4, 'M0 6V0H4V3.2H0'],
  Q: [4, 'M0 0H4V6H0ZM2.6 4.6L4.4 6.4'],
  R: [4, 'M0 6V0H4V3.2H0M1.8 3.2L4 6'],
  S: [4, 'M4 0H0V3H4V6H0'],
  T: [4, 'M0 0H4M2 0V6'],
  U: [4, 'M0 0V6H4V0'],
  V: [4, 'M0 0V3.4L2 6L4 3.4V0'],
  W: [5, 'M0 0V6L2.5 2.6L5 6V0'],
  X: [4, 'M0 0L4 6M4 0L0 6'],
  Y: [4, 'M0 0L2 3L4 0M2 3V6'],
  Z: [4, 'M0 0H4L0 6H4'],
  0: [4, 'M0 0H4V6H0ZM1.2 4.4L2.8 1.6'],
  1: [4, 'M0.6 1.2L2 0V6M0.4 6H3.6'],
  2: [4, 'M0 0H4V3H0V6H4'],
  3: [4, 'M0 0H4V6H0M1 3H4'],
  4: [4, 'M0 0V3.6H4M3 0V6'],
  5: [4, 'M4 0H0V2.8H4V6H0'],
  6: [4, 'M4 0H0V6H4V3H0'],
  7: [4, 'M0 0H4L1.6 6'],
  8: [4, 'M0 0H4V6H0ZM0 3H4'],
  9: [4, 'M4 3H0V0H4V6H0'],
  '-': [3, 'M0.2 3H2.8'],
  _: [3.4, 'M0 6H3.4'],
  '.': [0.8, 'M0.4 5.9V6.1'],
  ',': [0.8, 'M0.6 5.6L0.2 7'],
  '!': [0.8, 'M0.4 0V3.8M0.4 5.9V6.1'],
  "'": [0.8, 'M0.4 0V1.6'],
  ' ': [2.4, ''],
};
const TUBE_GAP = 1.5;

// "M0 6V0H4" → [{ pts: [[0,6],[0,0],[4,0]], closed }]
function tubePolys(d) {
  const polys = [];
  const tokens = d.match(/[MLHVZ]|-?[\d.]+/g) || [];
  let cur = null;
  let x = 0;
  let y = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'M') {
      x = Number(tokens[++i]);
      y = Number(tokens[++i]);
      cur = { pts: [[x, y]], closed: false };
      polys.push(cur);
    } else if (t === 'L') {
      x = Number(tokens[++i]);
      y = Number(tokens[++i]);
      cur.pts.push([x, y]);
    } else if (t === 'H') {
      x = Number(tokens[++i]);
      cur.pts.push([x, y]);
    } else if (t === 'V') {
      y = Number(tokens[++i]);
      cur.pts.push([x, y]);
    } else if (t === 'Z') cur.closed = true;
  }
  return polys;
}

// A polyline with every corner rounded by a quadratic curve, so the doubled tube bends smoothly.
function roundPoly(pts, r, closed) {
  if (pts.length < 2) return '';
  if (pts.length === 2 && !closed) return pth`M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`;
  const corner = (a, p, b) => {
    const d1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1;
    const d2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const k1 = Math.min(r, d1 / 2) / d1;
    const k2 = Math.min(r, d2 / 2) / d2;
    return { a: [p[0] + (a[0] - p[0]) * k1, p[1] + (a[1] - p[1]) * k1], p, b: [p[0] + (b[0] - p[0]) * k2, p[1] + (b[1] - p[1]) * k2] };
  };
  const seg = (k) => pth`L${k.a[0]} ${k.a[1]}Q${k.p[0]} ${k.p[1]} ${k.b[0]} ${k.b[1]}`;
  if (closed) {
    const n = pts.length;
    const ks = pts.map((p, i) => corner(pts[(i - 1 + n) % n], p, pts[(i + 1) % n]));
    return pth`M${ks[0].b[0]} ${ks[0].b[1]}` + ks.slice(1).map(seg).join('') + seg(ks[0]) + 'Z';
  }
  let d = pth`M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) d += seg(corner(pts[i - 1], pts[i], pts[i + 1]));
  const e = pts[pts.length - 1];
  return d + pth`L${e[0]} ${e[1]}`;
}

// Accents, so names keep their diacritics: paths on the same grid, centred on x = 0, above
// the letter (or under it, for the cedilla).
const ACCENT = {
  '\u0301': 'M-0.5 -0.9L0.7 -2.1', // acute
  '\u0300': 'M0.5 -0.9L-0.7 -2.1', // grave
  '\u0302': 'M-1.1 -0.9L0 -2L1.1 -0.9', // circumflex
  '\u030c': 'M-1.1 -2L0 -0.9L1.1 -2', // caron
  '\u0303': 'M-1.4 -1.1L-0.5 -1.9L0.5 -1.1L1.4 -1.9', // tilde
  '\u0308': 'M-0.9 -1.5V-1.3M0.9 -1.5V-1.3', // diaeresis
  '\u0307': 'M0 -1.5V-1.3', // dot above
  '\u030a': 'M-0.6 -0.9H0.6V-2.1H-0.6Z', // ring
  '\u0327': 'M0 6V7.1L-0.8 7.7', // cedilla
};

// A letter and the accents on it, from the decomposed upper-case string.
const tubeClusters = (s) => String(s).toUpperCase().normalize('NFD').match(/\P{M}\p{M}*/gu) || [];
const canTube = (s) => tubeClusters(s).every((cl) => TUBE[cl[0]] && [...cl.slice(1)].every((mk) => ACCENT[mk]));
const tubeAccented = (s) => tubeClusters(s).some((cl) => [...cl.slice(1)].some((mk) => mk !== '\u0327'));
const tubeUnits = (s) => {
  const cls = tubeClusters(s);
  return cls.reduce((sum, cl) => sum + TUBE[cl[0]][0], 0) + TUBE_GAP * Math.max(0, cls.length - 1);
};

// One path per glyph, at grid unit `u` with the top-left corner of the line at (x, y).
function tubeGlyphs(s, x, y, u) {
  let cx = x;
  return tubeClusters(s)
    .map((cl) => {
      const ch = cl[0];
      const [w, d] = TUBE[ch];
      const at = (ox) => (poly) => roundPoly(poly.pts.map(([px, py]) => [cx + (ox + px) * u, y + py * u]), u * (ch === 'O' || ch === '0' ? 1.4 : 0.9), poly.closed);
      const pathD = tubePolys(d).map(at(0)).join('') + [...cl.slice(1)].map((mk) => tubePolys(ACCENT[mk]).map(at(w / 2)).join('')).join('');
      cx += (w + TUBE_GAP) * u;
      return pathD;
    })
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

/**
 * Everything the artwork reads from the profile. The last 365 days are laid out like the
 * contribution calendar: 53 weeks of 7 days, Sunday first, the current week last.
 */
export function digNumbers(profile) {
  const days = (profile.contributions?.days || []).slice(-365);
  let streak = 0;
  let run = 0;
  let peak = -1;
  days.forEach((d, i) => {
    run = d.count > 0 ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (d.count > 0 && (peak < 0 || d.count > days[peak].count)) peak = i;
  });

  // The calendar grid: grid[week][weekday], week 52 being the current one.
  const last = days.length ? new Date(`${days[days.length - 1].date}T00:00:00Z`).getUTCDay() : 6;
  const pad = 6 - last;
  const grid = Array.from({ length: 53 }, () => Array(7).fill(null));
  days.forEach((d, i) => {
    const k = days.length - 1 - i + pad;
    const week = 52 - Math.floor(k / 7);
    if (week >= 0) grid[week][6 - (k % 7)] = { ...d, index: i };
  });

  // Seed sizes by quartile of the active days, like the contribution calendar's four greens.
  const counts = days.map((d) => d.count).filter((v) => v > 0).sort((a, b) => a - b);
  const q = (f) => counts[Math.min(counts.length - 1, Math.floor(f * counts.length))] || 0;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (v) => (v <= 0 ? 0 : v <= cuts[0] ? 1 : v <= cuts[1] ? 2 : v <= cuts[2] ? 3 : 4);

  // Crystals: the busiest days, at least four weeks apart so they spread over the board.
  const crystals = [];
  grid
    .flatMap((week, w) => week.map((day, d) => (day && day.count > 0 ? { w, d, ...day } : null)).filter(Boolean))
    .sort((a, b) => b.count - a.count || b.index - a.index)
    .forEach((p) => {
      if (crystals.length < 4 && crystals.every((o) => Math.abs(o.w - p.w) >= 4)) crystals.push(p);
    });

  const total = profile.contributions?.total ?? days.reduce((s, d) => s + d.count, 0);
  const thisYear = new Date().getFullYear();
  return {
    days,
    grid,
    level,
    crystals,
    total,
    active: counts.length,
    streak,
    peak: peak >= 0 ? { index: peak, ...days[peak] } : null,
    maxDay: peak >= 0 ? days[peak].count : 0,
    years: Math.max(1, thisYear - (profile.joinedYear || thisYear)),
    since: profile.joinedYear || thisYear,
    stars: profile.totalStars ?? (profile.repos || []).reduce((s, r) => s + (r.stars || 0), 0),
    followers: profile.followers || 0,
  };
}

export const featuredRepos = (profile) => (profile.featured || []).map((r) => (profile.repos || []).find((x) => x.name === r)).filter(Boolean);

// ---------------------------------------------------------------------------
// The tunnels: the calendar as a maze
// ---------------------------------------------------------------------------

// Nodes are the centres of the corridors: 53 columns (weeks) by 9 rows. Row 0 is the top corridor,
// rows 1-7 are Sunday to Saturday, row 8 is the bottom corridor. The beetle nest hangs below the
// board in the middle, its door opening onto row 8. Row 4 (Wednesday) runs through a tunnel at both
// ends, so it wraps around.
const COLS = 53;
const ROWS = 9;
const MID = 26;
const TUN = 4;
const DOOR = [MID, 8];
const NEST_Y = 9.12;
const NEST_FLOOR = 9.8;
const SLOTS = [23.6, 25.2, 26.8, 28.4];
const START = [MID, 0];

/** Open neighbours of a node: [c, r, dx, dy, tunnel], in a fixed tie-break order. */
function neighbours(m, c, r) {
  const out = [];
  if (r > 0 && !m.V[c][r - 1]) out.push([c, r - 1, 0, -1, 0]);
  if (c > 0 ? !m.H[c - 1][r] : r === TUN) out.push(c > 0 ? [c - 1, r, -1, 0, 0] : [COLS - 1, r, -1, 0, 1]);
  if (r < ROWS - 1 && !m.V[c][r]) out.push([c, r + 1, 0, 1, 0]);
  if (c < COLS - 1 ? !m.H[c][r] : r === TUN) out.push(c < COLS - 1 ? [c + 1, r, 1, 0, 0] : [0, r, 1, 0, 1]);
  return out;
}

function bfs(m, c0, r0) {
  const dist = new Int16Array(COLS * ROWS).fill(-1);
  const prev = new Int16Array(COLS * ROWS).fill(-1);
  const k0 = r0 * COLS + c0;
  const queue = [k0];
  dist[k0] = 0;
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h];
    const c = k % COLS;
    const r = (k - c) / COLS;
    for (const [nc, nr] of neighbours(m, c, r)) {
      const nk = nr * COLS + nc;
      if (dist[nk] < 0) {
        dist[nk] = dist[k] + 1;
        prev[nk] = k;
        queue.push(nk);
      }
    }
  }
  return {
    dist: (c, r) => dist[r * COLS + c],
    path(c, r) {
      const out = [];
      let k = r * COLS + c;
      if (dist[k] < 0) return out;
      while (k !== k0) {
        out.unshift([k % COLS, Math.floor(k / COLS)]);
        k = prev[k];
      }
      return out;
    },
  };
}

/**
 * Walls between nodes, mirrored about the centre column. H[c][r] closes the
 * passage between (c, r) and (c+1, r); V[c][r] closes the one between (c, r) and (c, r+1). Walls go
 * in as short bars and L-shapes, and a piece is only kept if every node still has two ways out
 * (no dead ends) and the whole board stays connected.
 */
function buildMaze(seed) {
  const rand = seededRandom(`burrow:maze:${seed}`);
  const H = Array.from({ length: COLS - 1 }, () => Array(ROWS).fill(false));
  const V = Array.from({ length: COLS }, () => Array(ROWS - 1).fill(false));
  const m = { H, V };
  // Kept open: the corridor over the nest (DIG! is written there), the tunnel mouths, and the
  // mole's starting spot.
  const keep = ([k, c, r]) =>
    k === 'H' && ((r === 8 && c >= 21 && c <= 30) || (r === TUN && (c === 0 || c === COLS - 2)) || (r === 0 && c >= MID - 1 && c <= MID));
  const total = (COLS - 1) * ROWS + COLS * (ROWS - 1);
  let closed = 0;

  // Wall units run between posts, the corners between nodes: post (i, j) sits at (i - .5, j - .5).
  const run = (i, j, dx, dy, len) => {
    const out = [];
    let x = i;
    let y = j;
    for (let k = 0; k < len; k++) {
      if (dx) {
        const ix = dx > 0 ? x : x - 1;
        if (ix < 0 || ix > COLS - 1 || y < 1 || y > ROWS - 1) return null;
        out.push(['V', ix, y - 1]);
        x += dx;
      } else {
        const jy = dy > 0 ? y : y - 1;
        if (x < 1 || x > COLS - 1 || jy < 0 || jy > ROWS - 1) return null;
        out.push(['H', x - 1, jy]);
        y += dy;
      }
    }
    return { out, end: [x, y] };
  };
  const mirror = ([k, c, r]) => (k === 'V' ? ['V', COLS - 1 - c, r] : ['H', COLS - 2 - c, r]);
  const valid = () => {
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (neighbours(m, c, r).length < 2) return false;
    const b = bfs(m, START[0], START[1]);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (b.dist(c, r) < 0) return false;
    return true;
  };

  for (let tries = 0; tries < 2600 && closed < total * 0.27; tries++) {
    const i = Math.floor(rand() * (MID + 2));
    const j = Math.floor(rand() * (ROWS + 1));
    const horiz = rand() < 0.62;
    const sign = rand() < 0.5 ? -1 : 1;
    const a = horiz ? run(i, j, sign, 0, 1 + Math.floor(rand() * 4)) : run(i, j, 0, sign, 1 + Math.floor(rand() * 2));
    if (!a) continue;
    let units = a.out;
    if (rand() < 0.32) {
      const turn = rand() < 0.5 ? -1 : 1;
      const b = horiz ? run(a.end[0], a.end[1], 0, turn, 1 + Math.floor(rand() * 2)) : run(a.end[0], a.end[1], turn, 0, 1 + Math.floor(rand() * 3));
      if (b) units = units.concat(b.out);
    }
    units = units.concat(units.map(mirror));
    if (units.some(keep)) continue;
    const fresh = units.filter(([k, c, r]) => !m[k][c][r]);
    if (!fresh.length) continue;
    fresh.forEach(([k, c, r]) => (m[k][c][r] = true));
    if (valid()) closed += fresh.length;
    else fresh.forEach(([k, c, r]) => (m[k][c][r] = false));
  }
  return m;
}

// ---------------------------------------------------------------------------
// The dig, simulated
// ---------------------------------------------------------------------------

const SPEED = { mole: 10, hunt: 11.5, beetle: 8.2, startled: 4, found: 24, nest: 5 };
const CATCH = 0.62; // sprites touch at this distance, in nodes
const FREEZE = 0.45; // the dig holds for a beat on every beetle found
const DT = 1 / 120;
const CORNERS = [
  [0, 0],
  [COLS - 1, 0],
  [0, ROWS - 1],
  [COLS - 1, ROWS - 1],
];

const dirOf = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy < 0 ? 'u' : 'd');

/**
 * Plays the dig: the mole works its way to a crystal, then finds the beetles one by one; a beetle that
 * has been found curls up and rolls home to the nest. Returns each sprite's waypoints (seconds from the
 * start of play, node coordinates), its look and facing over time, the seeds gathered and when.
 * Several beetle plans are tried, and the first in which the mole meets nobody before it
 * reaches the crystal is kept; the last plan only lets the beetles out once it has, so it always works.
 */
function playDemo(m, n, beetleCount, seed) {
  const seeds = new Set();
  n.grid.forEach((week, w) => week.forEach((day, d) => day && seeds.add(`${w},${d + 1}`)));
  const gemNodes = n.crystals.length ? n.crystals.map((p) => [p.w, p.d + 1]) : CORNERS;
  const fromStart = bfs(m, START[0], START[1]);
  // The busiest day if the run there is a good length (long enough for the beetles to get out,
  // short enough to keep things moving), otherwise the crystal whose run comes closest.
  const runOf = ([c, r]) => fromStart.dist(c, r);
  const fit = (p) => Math.abs(Math.min(Math.max(runOf(p), 20), 34) - runOf(p));
  const target = fit(gemNodes[0]) === 0 ? gemNodes[0] : [...gemNodes].sort((a, b) => fit(a) - fit(b) || runOf(a) - runOf(b))[0];
  const toCrystal = fromStart.path(target[0], target[1]);
  const tCrystal = toCrystal.length / SPEED.mole;
  let today = [COLS - 1, 7];
  n.grid[52].forEach((day, d) => day && (today = [52, d + 1]));

  // Beetles patrol the corners of a box around the mole's crystal, so they're close by
  // when its lamp flares.
  const clampC = (c) => Math.max(0, Math.min(COLS - 1, c));
  const order = [
    [clampC(target[0] - 6), 0],
    [clampC(target[0] + 6), ROWS - 1],
    [clampC(target[0] + 6), 0],
    [clampC(target[0] - 6), ROWS - 1],
  ];
  const gap = Math.max(0.15, Math.min(0.45, (tCrystal - 0.8) / 4));
  const plans = [
    { chase: [0], release: (i) => 0.1 + i * gap },
    { chase: [], release: (i) => 0.1 + i * gap },
    { chase: [], release: (i) => Math.max(0.2, tCrystal - 1.4) + i * 0.2 },
    { chase: [], release: (i) => tCrystal + 0.1 + i * 0.35, late: true },
  ];
  for (const plan of plans) {
    const out = simulate(m, { plan, toCrystal, today, seeds, beetleCount, order, seed });
    if (out) return { ...out, target };
  }
  return null;
}

function simulate(m, { plan, toCrystal, today, seeds, beetleCount, order, seed }) {
  const rand = seededRandom(`burrow:demo:${seed}`);
  const eaten = new Map();
  const popups = [];
  const sprite = (x, y, node) => ({ x, y, node, from: null, q: [], leg: null, path: [], wp: [{ t: 0, x, y }], dirs: [], looks: [], mode: 'wait' });
  const mole = sprite(START[0], START[1], START);
  mole.mode = 'go';
  mole.path = toCrystal.slice();
  mole.vis = [{ t: 0, v: 1 }];
  const beetles = Array.from({ length: beetleCount }, (_, i) => {
    const g = sprite(SLOTS[i], NEST_Y, null);
    g.i = i;
    g.release = plan.release(i);
    g.target = plan.chase.includes(i) ? 'mole' : order[i % 4];
    g.startled = false;
    g.held = 0;
    g.looks.push({ t: 0, v: 'normal' });
    g.dirs.push({ t: 0, v: 'u' });
    return g;
  });
  let t = 0;
  let flareAt = null;
  let freezeUntil = -1;
  let doneAt = null;

  const face = (s, dx, dy, at) => {
    if (Math.abs(dx) + Math.abs(dy) < 1e-6) return;
    const dir = dirOf(dx, dy);
    if (!s.dirs.length || s.dirs[s.dirs.length - 1].v !== dir) s.dirs.push({ t: at, v: dir });
  };
  const look = (g, v, at) => {
    if (!g.looks.length || g.looks[g.looks.length - 1].v !== v) g.looks.push({ t: at, v });
  };
  // Queues the step to a neighbouring node. Through the tunnel the sprite leaves the board, jumps
  // round outside it (where the board's clip hides it) and comes back in from the other side.
  const step = (s, nb) => {
    if (!nb) return;
    const [c, r, dx, , tunnel] = nb;
    if (tunnel) {
      const out = dx < 0 ? -2 : COLS + 1;
      const back = dx < 0 ? COLS + 1 : -2;
      s.q.push({ x: out, y: r }, { x: out, y: -20, jump: 1 }, { x: back, y: -20, jump: 1 }, { x: back, y: r, jump: 1 });
    }
    s.q.push({ x: c, y: r, node: [c, r] });
  };
  const toward = (s, [c, r]) => neighbours(m, s.node[0], s.node[1]).find(([a, b]) => a === c && b === r);
  const nextNode = (s) => s.q.find((p) => p.node)?.node || s.node;
  const prey = () => beetles.filter((g) => g.startled && (g.mode === 'roam' || g.mode === 'exit' || (g.mode === 'wait' && Number.isFinite(g.release))));

  // Decisions, taken whenever a sprite reaches a node.
  function decideMole(at) {
    const key = `${mole.node[0]},${mole.node[1]}`;
    if (seeds.has(key) && !eaten.has(key)) eaten.set(key, Math.max(0, at - 0.03));
    if (mole.mode === 'go') {
      if (mole.path.length) return step(mole, toward(mole, mole.path.shift()));
      flareUp(at);
    }
    if (mole.mode === 'home') {
      if (mole.path.length) return step(mole, toward(mole, mole.path.shift()));
      mole.mode = 'done';
      doneAt = at;
      return;
    }
    if (mole.mode !== 'hunt') return;
    const left = prey();
    if (!left.length) {
      mole.mode = 'done';
      doneAt = at;
      beetles.forEach((g) => {
        if (g.startled) {
          g.startled = false;
          look(g, 'normal', at);
        }
      });
      return;
    }
    const b = bfs(m, mole.node[0], mole.node[1]);
    let best = null;
    left.forEach((g) => {
      const [c, r] = g.mode === 'roam' ? nextNode(g) : DOOR;
      const d = b.dist(c, r);
      if (d >= 0 && (!best || d < best.d)) best = { d, c, r, g };
    });
    if (!best) return;
    if (best.d === 0) {
      // Already on the node the beetle is making for: step toward where it actually is.
      const opts = neighbours(m, mole.node[0], mole.node[1]);
      const dist = (o) => Math.hypot(o[0] - best.g.x, o[1] - best.g.y);
      return step(mole, opts.reduce((a, o) => (dist(o) < dist(a) ? o : a), opts[0]));
    }
    step(mole, toward(mole, b.path(best.c, best.r)[0]));
  }

  function decideBeetle(g) {
    if (g.mode === 'exit') g.mode = 'roam';
    const opts = neighbours(m, g.node[0], g.node[1]);
    const ahead = opts.filter(([c, r]) => !g.from || c !== g.from[0] || r !== g.from[1]);
    const choices = ahead.length ? ahead : opts;
    let pick;
    if (g.startled) {
      // Startledened beetles wander at random.
      pick = choices[Math.floor(rand() * choices.length)];
    } else {
      const [tx, ty] = g.target === 'mole' ? mole.node : g.target;
      const near = (o) => Math.hypot(o[0] - tx, o[1] - ty);
      pick = choices.reduce((a, o) => (near(o) < near(a) ? o : a), choices[0]);
    }
    step(g, pick);
  }

  function decideFound(g) {
    if (g.node[0] === DOOR[0] && g.node[1] === DOOR[1]) {
      g.q.push({ x: DOOR[0], y: NEST_Y }, { x: SLOTS[g.i], y: NEST_Y, home: 1 });
      return;
    }
    if (!g.path.length) g.path = bfs(m, g.node[0], g.node[1]).path(DOOR[0], DOOR[1]);
    step(g, toward(g, g.path.shift()));
  }

  function flareUp(at) {
    flareAt = at;
    mole.mode = beetles.length ? 'hunt' : 'home';
    if (!beetles.length) mole.path = bfs(m, mole.node[0], mole.node[1]).path(today[0], today[1]);
    beetles.forEach((g) => {
      if (g.mode === 'home' || g.mode === 'found') return;
      g.startled = true;
      look(g, 'startled', at);
      // Beetles still in the nest stay in it (unless this plan lets them out now).
      if (g.mode === 'wait' && !plan.late) g.release = Infinity;
      // Beetles out in the maze turn around on the spot.
      if (g.mode === 'roam' && g.q.length === 1 && g.q[0].node) {
        const back = g.node;
        g.node = g.q[0].node;
        g.q = [{ x: back[0], y: back[1], node: back }];
      }
    });
  }

  function catchBeetle(g, at) {
    g.mode = 'found';
    g.startled = false;
    g.held = at + FREEZE;
    look(g, 'found', at);
    popups.push({ t: at, x: (g.x + mole.x) / 2, y: (g.y + mole.y) / 2, i: g.i });
    freezeUntil = at + FREEZE;
    mole.vis.push({ t: at, v: 0 }, { t: at + FREEZE, v: 1 });
    [mole, ...beetles].forEach((s) => (s.mode !== 'found' || s === g) && s.wp.push({ t: at, x: s.x, y: s.y }, { t: at + FREEZE, x: s.x, y: s.y }));
    // Finish the step under way, then head home (decideFound takes over at the next node).
    const k = g.q.findIndex((p) => p.node);
    g.q = k >= 0 ? g.q.slice(0, k + 1) : [];
    g.path = [];
    if (!g.q.length && g.node) decideFound(g);
  }

  // Moves a sprite along its queue for `dt` seconds, recording a waypoint at every point reached
  // and turning it to face each new leg.
  function advance(s, speed, dt, onNode) {
    let budget = dt;
    while (budget > 1e-9 && s.q.length) {
      const p = s.q[0];
      const now = t + (dt - budget);
      if (p.jump) {
        s.x = p.x;
        s.y = p.y;
        s.wp.push({ t: Math.max(now, s.wp[s.wp.length - 1].t + 0.002), x: s.x, y: s.y });
        s.q.shift();
        continue;
      }
      if (s.leg !== p) {
        s.leg = p;
        face(s, p.x - s.x, p.y - s.y, now);
      }
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d <= speed * budget) {
        s.x = p.x;
        s.y = p.y;
        budget -= d / speed;
        s.q.shift();
        const done = t + (dt - budget);
        s.wp.push({ t: done, x: s.x, y: s.y });
        if (p.home) {
          s.mode = 'home';
          look(s, 'normal', done);
        }
        if (p.node) {
          s.from = s.node;
          s.node = p.node;
          if (onNode) onNode(done);
        }
      } else {
        s.x += ((p.x - s.x) / d) * speed * budget;
        s.y += ((p.y - s.y) / d) * speed * budget;
        budget = 0;
      }
    }
  }

  decideMole(0);
  const CAP = 26;
  while (t < CAP) {
    const frozen = t < freezeUntil;
    if (!frozen) {
      advance(mole, mole.mode === 'hunt' ? SPEED.hunt : SPEED.mole, DT, decideMole);
      beetles.forEach((g) => {
        if (g.mode === 'wait' && t >= g.release) {
          g.mode = 'exit';
          g.q.push({ x: DOOR[0], y: NEST_Y }, { x: DOOR[0], y: DOOR[1], node: DOOR });
        }
        if (g.mode === 'exit' || g.mode === 'roam') advance(g, g.startled ? SPEED.startled : g.mode === 'exit' ? SPEED.nest : SPEED.beetle, DT, () => decideBeetle(g));
      });
    }
    beetles.forEach((g) => g.mode === 'found' && t >= g.held && advance(g, SPEED.found, DT, () => decideFound(g)));
    t += DT;

    // Who touched whom.
    if (!frozen && mole.mode !== 'done') {
      for (const g of beetles) {
        if ((g.mode !== 'roam' && g.mode !== 'exit') || Math.hypot(g.x - mole.x, g.y - mole.y) > CATCH) continue;
        if (!g.startled) return null; // met before the lamp flared: try another plan
        catchBeetle(g, t);
        break;
      }
    }
    if (flareAt !== null && t - flareAt > 7.5 && mole.mode === 'hunt') {
      mole.mode = 'done';
      doneAt = t;
    }
    const settled = beetles.every((g) => g.mode === 'home' || (g.mode === 'wait' && !Number.isFinite(g.release)) || (g.mode === 'roam' && g.startled));
    if (mole.mode === 'done' && !mole.q.length && t > freezeUntil && settled) break;
  }
  if (flareAt === null) return null;

  const end = Math.max(t, doneAt || 0) + 0.2;
  [mole, ...beetles].forEach((s) => s.wp.push({ t: end, x: s.x, y: s.y }));
  return { mole, beetles, eaten, popups, flareAt, end };
}

// Drops waypoints in the middle of straight runs at constant speed, so keyframes stay few.
function simplify(wp) {
  const out = [wp[0]];
  for (let i = 1; i < wp.length - 1; i++) {
    const a = out[out.length - 1];
    const b = wp[i];
    const c = wp[i + 1];
    const v1 = [(b.x - a.x) / Math.max(1e-6, b.t - a.t), (b.y - a.y) / Math.max(1e-6, b.t - a.t)];
    const v2 = [(c.x - b.x) / Math.max(1e-6, c.t - b.t), (c.y - b.y) / Math.max(1e-6, c.t - b.t)];
    if (Math.abs(v1[0] - v2[0]) > 0.01 || Math.abs(v1[1] - v2[1]) > 0.01) out.push(b);
  }
  out.push(wp[wp.length - 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------

// The mole, seen from above around (0, 0) facing right, so it can turn any way: a velvet body, two
// paddling paws, a pink snout and a miner's helmet whose lamp throws a beam ahead. R is half its length.
function moleSvg(R, c, { beam = '', still = false } = {}) {
  const e = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${r1(cx * R)}" cy="${r1(cy * R)}" rx="${r1(rx * R)}" ry="${r1(ry * R)}" fill="${fill}"${more}/>`;
  const paw = (k) =>
    `<g transform="translate(${r1(R * 0.18)} ${r1(k * R * 0.52)})"><g class="${still ? '' : 'paw'}" style="transform:rotate(${k * -38}deg)">${e(0, k * 0.34, 0.24, 0.32, c.skin)}<path d="${pth`M${-R * 0.12} ${k * R * 0.6}v${k * R * 0.14}M${0} ${k * R * 0.64}v${k * R * 0.14}M${R * 0.12} ${k * R * 0.6}v${k * R * 0.14}`}" stroke="${c.wing}" stroke-width="${r2(R * 0.08)}" stroke-linecap="round"/></g></g>`;
  const outline = ` stroke="${c.edge}" stroke-width="${r2(Math.max(0.6, R * 0.07))}"`;
  return `${beam}<path d="${pth`M${-R * 0.85} 0Q${-R * 1.15} ${R * 0.05} ${-R * 1.25} ${-R * 0.16}`}" fill="none" stroke="${c.skin}" stroke-width="${r2(R * 0.13)}" stroke-linecap="round"/>${paw(-1)}${paw(1)}
${e(0.92, 0, 0.3, 0.2, c.skin)}${e(1.14, 0, 0.1, 0.12, c.helmetDark)}${e(-0.08, 0, 0.94, 0.68, c.fur, outline)}${e(-0.3, -0.16, 0.44, 0.26, c.furLit, ' fill-opacity=".55"')}
${e(0.42, 0, 0.42, 0.46, c.helmet, outline)}<path d="${pth`M${R * 0.06} 0H${R * 0.72}`}" stroke="${c.helmetDark}" stroke-width="${r2(R * 0.13)}" stroke-linecap="round"/>${e(0.74, 0, 0.15, 0.19, c.lamp, outline)}`;
}

// The lamp's beam: a soft cone `len` long and `half` wide at its far end. Needs the `beam` gradient.
const beamSvg = (R, len, half, op) => `<path d="${pth`M${R * 0.76} ${-R * 0.14}L${len} ${-half}Q${len + half * 0.55} 0 ${len} ${half}L${R * 0.76} ${R * 0.14}Z`}" fill="url(#beam)" opacity="${op}"/>`;
const beamGrad = (c, len) => `<linearGradient id="beam" x1="0" y1="0" x2="${len}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c.glow}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></linearGradient>`;

// A beetle of length s from above, facing right: six legs in two alternating frames, a head with feelers
// and a spotted shell. Startled by the lamp, it opens the shell and shows its wings.
function beetleSvg(s, color, c, { startled = false, still = false } = {}) {
  const leg = (k, x, lean) => pth`M${x * s} ${k * s * 0.2}L${(x + lean) * s} ${k * s * 0.5}`;
  const legs = (sw) => [-1, 1].flatMap((k) => [leg(k, 0.16, 0.12 + sw * k * 0.07), leg(k, -0.04, sw * -k * 0.08), leg(k, -0.24, -0.12 + sw * k * 0.07)]).join('');
  const stroke = `fill="none" stroke="${c.leg}" stroke-width="${r2(s * 0.065)}" stroke-linecap="round"`;
  const walk = still
    ? `<path d="${legs(1)}" ${stroke}/>`
    : `<path class="flip" style="animation-duration:.3s" d="${legs(1)}" ${stroke}/><path class="flip" style="animation-duration:.3s;animation-delay:-.15s" opacity="0" d="${legs(-1)}" ${stroke}/>`;
  const head = `<path d="${pth`M${s * 0.4} ${-s * 0.07}Q${s * 0.52} ${-s * 0.1} ${s * 0.56} ${-s * 0.24}M${s * 0.4} ${s * 0.07}Q${s * 0.52} ${s * 0.1} ${s * 0.56} ${s * 0.24}`}" ${stroke}/><circle cx="${r1(s * 0.34)}" r="${r1(s * 0.14)}" fill="${c.leg}"/>`;
  // Half of the shell, straight edge along the middle; k is the side it's on.
  const half = (k) => pth`M${s * 0.3} 0A${s * 0.37} ${s * 0.33} 0 0 ${k < 0 ? 0 : 1} ${-s * 0.44} 0Z`;
  const spots = (k) => [[0.08, 0.15], [-0.18, 0.16]].map(([x, y]) => `<circle cx="${r1(x * s)}" cy="${r1(k * y * s)}" r="${r2(s * 0.055)}" fill="${c.spot}" fill-opacity=".75"/>`).join('');
  const shell = (k) => `<g${startled ? ` transform="rotate(${k * -32} ${r1(s * 0.28)} 0)"` : ''}><path d="${half(k)}" fill="${color}"/>${spots(k)}</g>`;
  const wings = startled ? `<ellipse cx="${r1(-s * 0.24)}" cy="${r1(-s * 0.12)}" rx="${r1(s * 0.36)}" ry="${r1(s * 0.13)}" transform="rotate(16)" fill="${c.wing}" fill-opacity=".9"/><ellipse cx="${r1(-s * 0.24)}" cy="${r1(s * 0.12)}" rx="${r1(s * 0.36)}" ry="${r1(s * 0.13)}" transform="rotate(-16)" fill="${c.wing}" fill-opacity=".9"/>` : '';
  const seam = startled ? '' : `<path d="${pth`M${s * 0.28} 0H${-s * 0.42}`}" stroke="${c.spot}" stroke-width="${r2(s * 0.045)}"/><ellipse cx="${r1(s * 0.02)}" cy="${r1(-s * 0.2)}" rx="${r1(s * 0.16)}" ry="${r1(s * 0.05)}" fill="#fff" fill-opacity=".4"/>`;
  return `${walk}${head}${wings}${shell(-1)}${shell(1)}${seam}`;
}

// A beetle that has been found: curled up into a ball for the way home.
const curledSvg = (s, color, c) => `<circle r="${r1(s * 0.42)}" fill="${color}" fill-opacity=".25"/><circle r="${r1(s * 0.25)}" fill="${color}"/><path d="${pth`M${-s * 0.17} ${-s * 0.1}Q0 ${s * 0.06} ${s * 0.17} ${-s * 0.1}`}" fill="none" stroke="${c.spot}" stroke-width="${r2(s * 0.06)}"/>`;

// A crystal of radius r around (0, 0): a tall gem with three facets.
const crystalSvg = (r, tones) =>
  `<path d="${pth`M0 ${-r * 1.25}L${r * 0.8} ${-r * 0.35}L${r * 0.5} ${r}H${-r * 0.5}L${-r * 0.8} ${-r * 0.35}Z`}" fill="${tones[1]}"/><path d="${pth`M0 ${-r * 1.25}L${-r * 0.8} ${-r * 0.35}L${-r * 0.5} ${r}L${-r * 0.1} ${-r * 0.2}Z`}" fill="${tones[0]}"/><path d="${pth`M${r * 0.8} ${-r * 0.35}L${r * 0.5} ${r}H${-r * 0.5}L${r * 0.15} ${-r * 0.1}Z`}" fill="${tones[2]}" fill-opacity=".7"/>`;

// A seed: a short slanted grain, thicker and longer on busier days.
const grain = (x, y, r) => pth`M${x - r * 0.45} ${y + r * 0.45}l${r * 0.9} ${-r * 0.9}`;

// ---------------------------------------------------------------------------
// 1. Hero — under the garden
// ---------------------------------------------------------------------------

const P = 21; // corridor pitch, px
const X0 = 54; // first column
const Y0 = 314; // top corridor
const bx = (c) => X0 + c * P;
const by = (r) => Y0 + r * P;
const RADII = [1.1, 1.75, 2.3, 2.9, 3.5];
const GEM_R = 7;
const GROUND = 281; // where the grass meets the soil

// Timeline (seconds).
const T_NAME = 0.35;
const T_WALLS = 0.55;
const T_SWEEP = 0.95;
const SWEEP = 1.1;
const T_READY = 2.1;
const T_PLAY = 2.8;

// Keyframes from a list of { t, x, y } (seconds since play began, node coordinates).
const pct = (t, D) => `${+Math.max(0, Math.min(100, (t / D) * 100)).toFixed(3)}%`;
const at = (p) => `${r1(bx(p.x))}px,${r1(by(p.y))}px`;
function moveKeys(name, wp, D) {
  return `@keyframes ${name}{0%{transform:translate(${at(wp[0])})}${wp.map((p) => `${pct(T_PLAY + p.t, D)}{transform:translate(${at(p)})}`).join('')}}`;
}
// Step keyframes from a list of { t, v } (the value from t on); `first` holds before play.
function stepKeys(name, list, D, css, first) {
  return `@keyframes ${name}{0%{${css(first)}}${list.map((s) => `${pct(T_PLAY + s.t, D)}{${css(s.v)}}`).join('')}}`;
}
const ROT = { r: 0, d: 90, l: 180, u: 270 };

export function heroSvg(profile, themeName, { role }) {
  const c = THEMES[themeName];
  const dark = themeName === 'dark';
  const W = 1200;
  const H = 600;
  const n = digNumbers(profile);
  const name = profile.name || profile.login;
  const login = profile.login || 'player';
  const repos = featuredRepos(profile);
  const maze = buildMaze(login);
  const demo = playDemo(maze, n, Math.min(4, repos.length), login);
  const px = pixelKit();
  const css = [];

  // --- The demo, as keyframes.
  const D = r2(T_PLAY + (demo ? demo.end : 0) + 0.1);
  const playT = (t) => T_PLAY + t;
  let sprites = '';
  let popups = '';
  const beetleS = r1(P * 0.9);
  const moleR = P * 0.42;
  if (demo) {
    const pw = simplify(demo.mole.wp);
    const lastP = pw[pw.length - 1];
    const lastDir = demo.mole.dirs[demo.mole.dirs.length - 1]?.v || 'r';
    css.push(
      moveKeys('pm', pw, D),
      stepKeys('pd', demo.mole.dirs, D, (v) => `transform:rotate(${ROT[v]}deg)`, demo.mole.dirs[0]?.v || 'l'),
      // The lamp flares when the mole reaches the crystal.
      stepKeys('pb', [{ t: demo.flareAt, v: 1 }], D, (v) => `opacity:${v}`, 0)
    );
    const beam = `${beamSvg(moleR, 48, 15, c.beam)}<g class="st" style="animation-name:pb">${beamSvg(moleR, 84, 34, c.beam)}</g>`;
    const moleOut = `<g class="mv" style="animation-name:pm;transform:translate(${at(lastP)})"><g class="appear"><g class="st" style="animation-name:pd;transform:rotate(${ROT[lastDir]}deg)">${moleSvg(moleR, c, { beam })}</g></g></g>`;

    demo.beetles.forEach((g) => {
      const i = g.i;
      const color = c.beetles[i];
      const gw = simplify(g.wp);
      const last = gw[gw.length - 1];
      const finalLook = g.looks[g.looks.length - 1]?.v || 'normal';
      const finalDir = g.dirs[g.dirs.length - 1]?.v || 'u';
      const looks = { n: 'normal', f: 'startled', e: 'found' };
      css.push(moveKeys(`b${i}m`, gw, D), stepKeys(`b${i}d`, g.dirs, D, (v) => `transform:rotate(${ROT[v]}deg)`, 'u'));
      const layer = (k, art) => {
        css.push(stepKeys(`b${i}${k}`, g.looks, D, (v) => `opacity:${v === looks[k] ? 1 : 0}`, 'normal'));
        return `<g class="st" style="animation-name:b${i}${k}"${finalLook === looks[k] ? '' : ' opacity="0"'}>${art}</g>`;
      };
      sprites += `<g class="mv" style="animation-name:b${i}m;transform:translate(${at(last)})"><g class="appear"><g class="st" style="animation-name:b${i}d;transform:rotate(${ROT[finalDir]}deg)">
${layer('n', beetleSvg(beetleS, color, c))}
${layer('f', beetleSvg(beetleS, color, c, { startled: true }))}
${layer('e', curledSvg(beetleS, color, c))}</g></g></g>`;
    });
    sprites += moleOut;

    // What each beetle was worth: its repo's stars.
    demo.popups.forEach((p) => {
      const repo = repos[p.i];
      const label = repo?.stars ? `★${short(repo.stars)}` : 'FOUND';
      popups += `<g class="win" style="animation-delay:${secs(playT(p.t))};animation-duration:${secs(FREEZE + 0.45)}" opacity="0">${px.text(label, bx(p.x), by(p.y) - 12, 1.8, { anchor: 'middle', fill: c.find })}</g>`;
    });
  }

  // --- The tunnels: dark floor cut out of the soil, with ridges of soil left standing between them.
  const wallD = [];
  for (let r = 0; r < ROWS - 1; r++) {
    let s = -1;
    for (let cc = 0; cc <= COLS; cc++) {
      const on = cc < COLS && maze.V[cc][r];
      if (on && s < 0) s = cc;
      if (!on && s >= 0) {
        wallD.push(pth`M${bx(s - 0.5)} ${by(r + 0.5)}H${bx(cc - 0.5)}`);
        s = -1;
      }
    }
  }
  for (let cc = 0; cc < COLS - 1; cc++) {
    let s = -1;
    for (let r = 0; r <= ROWS; r++) {
      const on = r < ROWS && maze.H[cc][r];
      if (on && s < 0) s = r;
      if (!on && s >= 0) {
        wallD.push(pth`M${bx(cc + 0.5)} ${by(s - 0.5)}V${by(r - 0.5)}`);
        s = -1;
      }
    }
  }
  const walls = wallD.join('');
  const WO = r1(P * 0.36);
  const e = WO / 2;
  const box = (x0, y0, x1, y1, r) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, true);
  const floor = [
    box(bx(-0.5) + e, by(-0.5) + e, bx(COLS - 0.5) - e, by(ROWS - 0.5) - e, 9),
    // The old tunnel on Wednesdays, which comes back in on the other side.
    box(bx(-1.5), by(TUN - 0.5) + e, bx(0), by(TUN + 0.5) - e, 3),
    box(bx(COLS - 1), by(TUN - 0.5) + e, bx(COLS + 0.5), by(TUN + 0.5) - e, 3),
    // The nest, and the way down to it.
    box(bx(MID - 3.5) + e, by(ROWS - 0.5) + e, bx(MID + 3.5) - e, by(NEST_FLOOR), 12),
    box(bx(MID - 0.55), by(ROWS - 1), bx(MID + 0.55), by(NEST_Y), 2),
  ].join('');

  // --- Seeds: one per day, by level; the busiest days are crystals.
  const eatenAt = demo ? demo.eaten : new Map();
  const gemKey = new Set(n.crystals.map((p) => `${p.w},${p.d + 1}`));
  const gemNodes = n.crystals.length ? n.crystals.map((p) => [p.w, p.d + 1]) : CORNERS;
  const plain = [[], [], [], [], []];
  const gone = [[], [], [], [], []];
  n.grid.forEach((week, w) =>
    week.forEach((day, d) => {
      if (!day) return;
      const key = `${w},${d + 1}`;
      if (gemKey.has(key)) return;
      const L = n.level(day.count);
      const dot = grain(bx(w), by(d + 1), RADII[L]);
      if (eatenAt.has(key)) gone[L].push(`<path class="held" style="animation-duration:${secs(playT(eatenAt.get(key)))}" opacity="0" d="${dot}"/>`);
      else plain[L].push(dot);
    })
  );
  const seedsSvg = plain
    .map(
      (dots, L) =>
        `<g fill="none" stroke="${c.seed}" stroke-opacity="${c.levels[L]}" stroke-width="${r1(RADII[L] * 1.45)}" stroke-linecap="round">${dots.length ? `<path d="${dots.join('')}"/>` : ''}${gone[L].join('')}</g>`
    )
    .join('');
  const gemsSvg = gemNodes
    .map(([w, r]) => {
      const key = `${w},${r}`;
      const gem = `<g transform="translate(${bx(w)} ${by(r)})"><circle r="${GEM_R * 2.4}" fill="url(#halo)"/>${crystalSvg(GEM_R, c.crystal)}</g>`;
      return eatenAt.has(key) ? `<g class="held" style="animation-duration:${secs(playT(eatenAt.get(key)))}" opacity="0">${gem}</g>` : gem;
    })
    .join('');

  // Month labels over the first week of each month.
  let months = '';
  let lastLabel = -9;
  n.grid.forEach((week, w) => {
    const first = week.find((d) => d && d.date.slice(8) === '01');
    if (first && w - lastLabel >= 3 && w <= 50) {
      months += px.text(MONTHS[Number(first.date.slice(5, 7)) - 1], bx(w) - P * 0.4, by(-0.5) - 6, 1.3, { fill: c.onSoilMuted });
      lastLabel = w;
    }
  });

  // --- The name.
  const NAME_W = 1080;
  const nameStr = String(name || '').trim();
  const upper = nameStr.toUpperCase();
  let nameLines = [upper];
  let u = 13;
  let tube = canTube(upper);
  if (tube) {
    u = Math.min(13, NAME_W / tubeUnits(upper));
    if (u < 7.2 && upper.includes(' ')) {
      const two = balance(upper, Math.ceil(upper.length / 2) + 6);
      if (two.length === 2) {
        nameLines = two.map((l) => l.replace(/…$/, ''));
        u = Math.min(9, ...nameLines.map((l) => NAME_W / tubeUnits(l)));
      }
    }
  }
  const NAME_MID = 168;
  const capH = 6 * u;
  // Accents need headroom: over the first line the kicker moves up, over the second the lines part.
  const lift = tube && tubeAccented(nameLines[0]) ? u * 2.4 : 0;
  const lineGap = u * (nameLines[1] && tubeAccented(nameLines[1]) ? 3.6 : 2.4);
  const blockH = nameLines.length * capH + (nameLines.length - 1) * lineGap;
  const nameTop = r1(NAME_MID - blockH / 2);
  let nameMask = '';
  let nameLit = '';
  let nameHalf = 0;
  let nameBox = { x: 60, y: nameTop, w: 1080, h: blockH };
  if (tube) {
    const glyphs = nameLines.flatMap((line, li) => {
      const w = tubeUnits(line) * u;
      nameHalf = Math.max(nameHalf, w / 2);
      return tubeGlyphs(line, (W - w) / 2, nameTop + li * (capH + lineGap), u);
    });
    const wo = r1(u * 0.98);
    glyphs.forEach((d, i) => {
      const delay = `animation-delay:${secs(T_NAME + i * 0.05)}`;
      nameMask += `<path class="draw" style="${delay}" pathLength="1" d="${d}" stroke="#fff" stroke-width="${wo}"/>`;
      nameLit += `<path class="draw" style="${delay}" pathLength="1" d="${d}"/>`;
    });
    nameLit = `<g transform="translate(${r2(-u * 0.08)} ${r2(-u * 0.2)})" fill="none" stroke="#fff" stroke-opacity="${c.nameLit}" stroke-width="${r1(u * 0.16)}" stroke-linecap="round" stroke-linejoin="round">${nameLit}</g>`;
  } else {
    // Characters the drawn font doesn't have: the system font.
    nameHalf = 540;
    const size = Math.min(78, (NAME_W / Math.max(1, [...nameStr].length)) * 1.6);
    const ty = r1(NAME_MID + size * 0.36);
    nameMask = `<g class="lightUp" style="animation-delay:${secs(T_NAME)}"><text x="${W / 2}" y="${ty}" text-anchor="middle" font-family="${SANS}" font-size="${r1(size)}" font-weight="800" letter-spacing="${r1(size * 0.04)}" fill="#fff">${escapeXml(upper)}</text></g>`;
    nameBox = { x: 40, y: r1(NAME_MID - size * 0.7), w: 1120, h: r1(size * 1.2) };
  }

  // Kicker and headline.
  const kickBits = ['DIGGER', role ? role : `@${login}`, profile.location].filter(Boolean);
  const kicker = px.text(trunc(kickBits.join(' · '), 70), W / 2, nameBox.y - 20 - lift, 1.7, { anchor: 'middle', fill: c.muted });
  // Two lines of headline under a one-line name; one under a two-line name.
  const headLines = nameLines.length > 1 ? [trunc(String(profile.headline || '').trim(), 100)].filter(Boolean) : balance(profile.headline || '', 84);
  const hy = r1(nameBox.y + nameBox.h + 34);
  const headline = headLines
    .map((l, i) => `<text x="${W / 2}" y="${hy + i * 22}" text-anchor="middle" font-family="${SANS}" font-size="16.5" fill="${c.fg}" fill-opacity=".78">${escapeXml(l)}</text>`)
    .join('');

  // --- The sky: a counter, stars where no text sits, a moon if the name leaves room, and the grass.
  const digits = Math.max(2, String(n.total).length);
  const hud = `<g class="hud">
  ${px.text('DUG UP', 64, 34, 2, { fill: c.muted })}
  ${pixelCounter(n.total, digits, 64, 58, 2.4, c.fg)}
  ${px.text('BEST DAY', W / 2, 34, 2, { anchor: 'middle', fill: c.muted })}
  ${px.text(n.peak ? `${n.maxDay} · ${dayMonth(n.peak.date)}` : '0', W / 2, 58, 2.4, { anchor: 'middle', fill: c.fg })}
  ${px.text('STREAK', W - 64, 34, 2, { anchor: 'end', fill: c.muted })}
  ${px.text(`${n.streak} ${n.streak === 1 ? 'DAY' : 'DAYS'}`, W - 64, 58, 2.4, { anchor: 'end', fill: c.fg })}
</g>`;
  const rnd = seededRandom(`burrow:garden:${login}`);
  const moon = nameHalf < 450;
  let sky = '';
  for (let k = 0; dark && k < 90; k++) {
    const x = rnd() * W;
    const y = 10 + rnd() * (GROUND - 40);
    const size = 0.6 + rnd() * 0.9;
    const middle = Math.abs(x - W / 2) < Math.max(nameHalf + 24, 430) && y > nameBox.y - 40 - lift;
    const counters = y < 70 && (x < 260 || x > W - 260 || Math.abs(x - W / 2) < 150);
    if (!middle && !counters && !(moon && Math.hypot(x - 1096, y - 142) < 44)) sky += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(size)}" fill="${c.star}" fill-opacity="${r2(0.35 + rnd() * 0.5)}"/>`;
  }
  if (moon) sky += `<circle cx="1096" cy="142" r="46" fill="${c.moon}" fill-opacity=".12"/><circle cx="1096" cy="142" r="27" fill="${c.moon}"/>${dark ? `<circle cx="1088" cy="135" r="5" fill="${c.sky[1]}" fill-opacity=".16"/><circle cx="1104" cy="149" r="7" fill="${c.sky[1]}" fill-opacity=".13"/>` : ''}`;
  let blades = `M0 ${GROUND + 6}V${GROUND}`;
  for (let x = 0; x < W; ) {
    const w = 5 + rnd() * 7;
    const h = rnd() < 0.3 ? 7 + rnd() * 5 : 2 + rnd() * 4;
    blades += pth`L${x + w * (0.3 + rnd() * 0.4)} ${GROUND - h}L${Math.min(W, x + w)} ${GROUND}`;
    x += w;
  }
  blades += `V${GROUND + 6}Z`;
  // A molehill with a sprout on it, where the headline never reaches.
  const hill = `<path d="M70 ${GROUND + 3}Q92 ${GROUND - 27} 116 ${GROUND - 27}T164 ${GROUND + 3}Z" fill="${c.soil}"/><path d="M84 ${GROUND - 11}Q99 ${GROUND - 25} 116 ${GROUND - 25}" fill="none" stroke="${c.soilLit}" stroke-width="2" stroke-linecap="round"/><path d="M118 ${GROUND - 26}q1 -8 0 -13" fill="none" stroke="${c.grass[0]}" stroke-width="2" stroke-linecap="round"/><path d="M118 ${GROUND - 37}q-10 1 -11 -8q9 -1 11 8q1 -10 12 -10q0 10 -12 10" fill="${c.grass[0]}"/>`;
  let pebbles = '';
  for (let k = 0; k < 70; k++) {
    const x = rnd() * W;
    const y = GROUND + 14 + rnd() * (H - GROUND - 24);
    const free = (y > by(ROWS) && y < 548) || x < bx(-1.6) - 6 || x > bx(COLS + 0.6) + 6;
    if (free) pebbles += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(2 + rnd() * 5)}" ry="${r1(1.5 + rnd() * 2.5)}"/>`;
  }
  const ground = `<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="url(#soil)"/><g fill="${c.pebble}" fill-opacity=".6">${pebbles}</g>${hill}<path d="${blades}" fill="url(#grass)"/>`;

  // Legend and footer.
  const footY = 572;
  let lx = 64;
  let legend = px.text('LESS', lx, footY, 1.5, { fill: c.onSoilMuted });
  lx += pixelWidth('LESS', 1.5) + 12;
  RADII.forEach((rr, L) => {
    if (L === 0) return;
    legend += `<path d="${grain(lx + rr, footY - 5.2, rr)}" fill="none" stroke="${c.onSoil}" stroke-width="${r1(rr * 1.45)}" stroke-linecap="round"/>`;
    lx += rr * 2 + 8;
  });
  legend += px.text('MORE', lx + 4, footY, 1.5, { fill: c.onSoilMuted });
  lx += pixelWidth('MORE', 1.5) + 28;
  legend += `<g transform="translate(${r1(lx + GEM_R)} ${footY - 5})">${crystalSvg(GEM_R, c.crystal)}</g>`;
  legend += px.text(n.crystals.length ? 'BUSIEST DAYS' : 'CRYSTAL', lx + GEM_R * 2 + 10, footY, 1.5, { fill: c.onSoilMuted });
  const deep = `${n.years} ${n.years === 1 ? 'YEAR' : 'YEARS'} DEEP`;
  const footer = `<g class="hud">${legend}
  ${px.text(`${fmt(n.total)} ${n.total === 1 ? 'CONTRIBUTION' : 'CONTRIBUTIONS'} · ${fmt(n.active)} ACTIVE ${n.active === 1 ? 'DAY' : 'DAYS'}`, W / 2 + 70, footY, 1.5, { anchor: 'middle', fill: c.onSoilMuted })}
  ${px.text(deep, W - 64, footY, 2, { anchor: 'end', fill: c.onSoil })}
  ${px.text(`SINCE ${n.since}`, W - 64 - pixelWidth(deep, 2) - 14, footY, 1.5, { anchor: 'end', fill: c.onSoilMuted })}
</g>`;

  // The word to start, in the tunnel over the nest.
  const start = `<g class="win" style="animation-delay:${secs(T_READY)};animation-duration:${secs(T_PLAY - T_READY)}" opacity="0">${px.text('DIG!', bx(MID), by(ROWS - 1) + 7, 2, { anchor: 'middle', fill: c.ready })}</g>`;

  // The moment the lamp flares: the name catches the light.
  const glintAt = demo ? playT(demo.flareAt) : T_PLAY;

  const boardTop = by(-0.5) - 8;
  const boardBottom = by(NEST_FLOOR) + 8;
  css.unshift(`
.mv{animation-duration:${secs(D)};animation-timing-function:linear;animation-fill-mode:both}
.st{animation-duration:${secs(D)};animation-timing-function:step-end;animation-fill-mode:both}
.held{animation-name:held;animation-timing-function:step-end;animation-fill-mode:both}
.win{animation-name:held;animation-timing-function:step-end}
.appear{animation:fade .01s step-end ${secs(T_READY - 0.2)} both}
.hud{animation:fade .6s ease-out .15s both}
.walls{transform-box:fill-box;transform-origin:center;animation:grow .6s ${EXPO} ${secs(T_WALLS)} both}
.sweep{transform-box:fill-box;transform-origin:left center;animation:grow ${secs(SWEEP)} linear ${secs(T_SWEEP)} both}
.scanbar{animation:scanbar ${secs(SWEEP)} linear ${secs(T_SWEEP)}}
.roll{animation:roll ${secs(SWEEP)} cubic-bezier(.3,0,.3,1) ${secs(T_SWEEP)} both}
.late{animation:fade .5s ease-out ${secs(T_SWEEP)} both}
.draw{stroke-dasharray:1 1;animation:draw .9s cubic-bezier(.5,0,.3,1) both}
.lightUp{animation:fade 1s ease-out both}
.rise{animation:rise .8s ${EXPO} both}
.glint{animation:glint 1.1s cubic-bezier(.4,0,.2,1) ${secs(glintAt)} both}
.flip{animation-name:flip;animation-iteration-count:infinite}
.paw{animation:paddle .3s ease-in-out infinite}
@keyframes roll{from{transform:translateY(0)}}
@keyframes scanbar{from{transform:translateX(${-(COLS * P)}px);opacity:1}99.9%{opacity:1}}
@keyframes glint{from{transform:translateX(-1300px)}}
${SEQ}
${LOOPS}
${REDUCED}`);

  const aria = `${name}${profile.headline ? ` — ${profile.headline.replace(/[.!?\s]+$/, '')}` : ''}. A cutaway of the tunnels under a garden, made from the last year of contributions: one seed per day, bigger on busier days, with crystals on the busiest days. A mole with a headlamp digs its way to a crystal and then finds the beetles, which are the featured repositories. ${fmt(n.total)} contributions dug up.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(aria)}">
<style>${css.join('\n')}</style>
<defs>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
  <clipPath id="wallsIn"><rect class="walls" x="0" y="${boardTop}" width="${W}" height="${boardBottom - boardTop}"/></clipPath>
  <clipPath id="sweepIn"><rect class="sweep" x="${bx(-0.6)}" y="${boardTop}" width="${COLS * P + P * 0.2}" height="${boardBottom - boardTop}"/></clipPath>
  <clipPath id="dug"><rect x="${r1(bx(-0.5) + e - 1.5)}" y="${r1(by(-0.5) + e - 1.5)}" width="${r1(COLS * P - WO + 3)}" height="${r1(ROWS * P - WO + 3)}"/></clipPath>
  <clipPath id="board"><rect x="${bx(-1.5)}" y="${by(-0.5)}" width="${(COLS + 1) * P + P}" height="${by(NEST_FLOOR) - by(-0.5)}"/></clipPath>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient>
  <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.soil}"/><stop offset="1" stop-color="${mix(c.soil, dark ? c.soilDark : c.soilLit, 0.35)}"/></linearGradient>
  <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.grass[0]}"/><stop offset="1" stop-color="${c.grass[1]}"/></linearGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="${c.crystal[1]}" stop-opacity=".5"/><stop offset="1" stop-color="${c.crystal[1]}" stop-opacity="0"/></radialGradient>
  ${beamGrad(c, 96)}
  <linearGradient id="nameGrad" x1="0" y1="${nameBox.y}" x2="0" y2="${nameBox.y + nameBox.h}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c.name[0]}"/><stop offset=".55" stop-color="${c.name[1]}"/><stop offset="1" stop-color="${c.name[2]}"/></linearGradient>
  <linearGradient id="glintGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.lamp}" stop-opacity="0"/><stop offset="1" stop-color="${c.lamp}" stop-opacity=".35"/></linearGradient>
  <mask id="nameMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${nameMask}</g></mask>
  ${px.strip()}
</defs>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${sky}
  ${ground}
  ${hud}
  <g class="late">${months}</g>
  <g class="hud">${kicker}</g>
  <g mask="url(#nameMask)"><rect x="0" y="${r1(nameBox.y - 40)}" width="${W}" height="${r1(nameBox.h + 80)}" fill="url(#nameGrad)"/><rect class="glint" x="${W + 100}" y="${r1(nameBox.y - 40)}" width="160" height="${r1(nameBox.h + 80)}" fill="url(#glintGrad)"/></g>
  ${nameLit}
  <g class="rise" style="animation-delay:${secs(T_NAME + 0.7)}">${headline}</g>
  <g clip-path="url(#wallsIn)">
    <path d="${floor}" fill="${c.soilDark}" stroke="${c.soilDark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${floor}" fill="${c.floor}"/>
    <g clip-path="url(#dug)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${walls}" stroke="${c.soilDark}" stroke-width="${r1(WO + 2)}"/><path d="${walls}" stroke="${c.soil}" stroke-width="${WO}"/><path d="${walls}" stroke="${c.soilLit}" stroke-width="1.5" transform="translate(0 -1.7)"/></g>
  </g>
  <g clip-path="url(#sweepIn)">${seedsSvg}${gemsSvg}</g>
  <rect class="scanbar" x="${bx(COLS - 0.5) - 60}" y="${by(-0.5) + 4}" width="60" height="${by(ROWS - 0.5) - by(-0.5) - 8}" fill="url(#scanGrad)" opacity="0"/>
  ${start}
  <g clip-path="url(#board)">${sprites}</g>
  ${popups}
  ${footer}
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${c.line}" stroke-opacity="${c.lineOp}"/>
<defs>${px.defs()}</defs>
</svg>`;
}

// ---------------------------------------------------------------------------
// 2. Finds — the beetles, the haul, the crystals
// ---------------------------------------------------------------------------

export function scoreSvg(profile, themeName) {
  const c = THEMES[themeName];
  const dark = themeName === 'dark';
  const W = 1200;
  const H = 528;
  const n = digNumbers(profile);
  const repos = featuredRepos(profile).slice(0, 4);
  const langs = (profile.languages || []).slice(0, 6);
  const px = pixelKit();

  // --- Left: meet the beetles.
  const LX = 56;
  const RX = 640;
  let cast = px.text('THE BEETLES', LX, 62, 3, { fill: c.fg });
  cast += px.text('EVERY PROJECT HIDES UNTIL YOU DIG IT OUT', LX, 86, 1.5, { fill: c.muted });
  const rowY = (k) => 132 + k * 74;
  repos.forEach((repo, k) => {
    const y = rowY(k);
    const t0 = 0.35 + k * 0.55;
    const desc = trunc(repo.description || '', 66);
    const meta = [repo.stars ? `★ ${short(repo.stars)}` : '', repo.language || ''].filter(Boolean).join(' · ');
    // The name gives way to the stars and language on its right.
    const label = trunc(repo.name, Math.floor((560 - pixelWidth(meta, 1.6) - 18 - LX - 56) / (6 * 2.6)) - 2);
    const nameW = pixelWidth(label, 2.6);
    cast += `<g transform="translate(${LX + 22} ${y})"><g class="pop" style="animation-delay:${secs(t0)}">${beetleSvg(36, c.beetles[k], c)}</g></g>`;
    cast += `<clipPath id="tw${k}"><rect class="type" style="animation-delay:${secs(t0 + 0.2)};animation-timing-function:steps(${Math.max(1, label.length)})" x="${LX + 56}" y="${y - 24}" width="${r1(nameW + 4)}" height="30"/></clipPath>`;
    cast += `<g clip-path="url(#tw${k})">${px.text(label, LX + 56, y - 2, 2.6, { fill: c.beetles[k] })}</g>`;
    if (desc) cast += `<text class="rise" style="animation-delay:${secs(t0 + 0.45)}" x="${LX + 56}" y="${y + 20}" font-family="${SANS}" font-size="13.5" fill="${c.fg}" fill-opacity=".72">${escapeXml(desc)}</text>`;
    if (meta) cast += `<g class="rise" style="animation-delay:${secs(t0 + 0.55)}">${px.text(meta, 560, y - 2, 1.6, { anchor: 'end', fill: c.muted })}</g>`;
  });
  if (!repos.length) {
    cast += `<g class="rise" style="animation-delay:.4s"><g transform="translate(${LX + 22} ${rowY(0)})" opacity=".45">${beetleSvg(36, c.muted, c, { still: true })}</g>${px.text('NO BEETLES YET', LX + 56, rowY(0) - 2, 2.6, { fill: c.muted })}<text x="${LX + 56}" y="${rowY(0) + 20}" font-family="${SANS}" font-size="13.5" fill="${c.fg}" fill-opacity=".6">Featured repositories show up here, one beetle each.</text></g>`;
  }

  // --- Right: your numbers, biggest first.
  const stats = [
    { v: n.total, label: n.total === 1 ? 'CONTRIBUTION' : 'CONTRIBUTIONS' },
    { v: n.active, label: n.active === 1 ? 'ACTIVE DAY' : 'ACTIVE DAYS' },
    { v: n.streak, label: 'DAY STREAK' },
    { v: n.maxDay, label: n.peak ? `BEST DAY · ${dayMonth(n.peak.date)}` : 'BEST DAY' },
    { v: n.stars, label: n.stars === 1 ? 'STAR' : 'STARS' },
    { v: n.followers, label: n.followers === 1 ? 'FOLLOWER' : 'FOLLOWERS' },
    { v: n.years, label: n.years === 1 ? 'YEAR ON GITHUB' : 'YEARS ON GITHUB' },
  ].sort((a, b) => b.v - a.v);
  let table = px.text('THE HAUL', RX, 62, 3, { fill: c.fg });
  table += px.text('NO.', RX, 104, 1.5, { fill: c.muted }) + px.text('COUNT', RX + 230, 104, 1.5, { anchor: 'end', fill: c.muted }) + px.text('FIND', RX + 262, 104, 1.5, { fill: c.muted });
  stats.forEach((s, k) => {
    const y = 140 + k * 36;
    const color = c.rows[k % c.rows.length];
    const line = `${px.text(String(k + 1), RX, y, 2.4, { fill: color })}${px.text(fmt(s.v).replace(/,/g, ''), RX + 230, y, 2.4, { anchor: 'end', fill: color })}${px.text(trunc(s.label, 17), RX + 262, y, 2.4, { fill: color })}`;
    table += `<clipPath id="hs${k}"><rect class="type" style="animation-delay:${secs(0.5 + k * 0.16)};animation-timing-function:steps(18)" x="${RX - 2}" y="${y - 22}" width="530" height="28"/></clipPath><g clip-path="url(#hs${k})">${line}</g>`;
  });

  // --- Bottom: the languages as crystals, popping up as the mole gathers the seeds above them.
  const ROW_Y = 432;
  const EAT0 = 2.2;
  const EAT_V = 520; // px per second
  const seedXs = [];
  for (let x = 72; x <= W - 72; x += 24) seedXs.push(x);
  const eatAt = (x) => EAT0 + (x - 30) / EAT_V;
  const seeds = seedXs
    .map((x) => `<path class="held" style="animation-duration:${secs(eatAt(x))}" d="${grain(x, ROW_Y, 3)}" stroke="${c.seed}" stroke-width="4.2" stroke-linecap="round" opacity="0"/>`)
    .join('');
  const moleEnd = W - 88;
  const mole = `<g class="run" style="transform:translate(${moleEnd}px,${ROW_Y}px)"><g class="enter">${moleSvg(14, c, { beam: beamSvg(14, 62, 16, c.beam) })}</g></g>`;
  let bonus = px.text('CRYSTALS', LX, 480, 1.6, { fill: c.muted });
  const slotW = (W - LX * 2 - 150) / Math.max(1, langs.length);
  langs.forEach((l, k) => {
    const x = LX + 150 + k * slotW;
    const col = langColor(l.name);
    const tPop = eatAt(x + 10);
    bonus += `<g class="pop" style="animation-delay:${secs(tPop)}"><g transform="translate(${r1(x + 12)} 483)">${crystalSvg(11, ['#ffffff66', col, '#00000055'])}</g></g>`;
    bonus += `<g class="rise" style="animation-delay:${secs(tPop + 0.1)}">${px.text(trunc(l.name, 12), x + 30, 480, 1.7, { fill: c.fg })}${px.text(`${Math.round(l.share * 100)}%`, x + 30, 498, 1.5, { fill: c.muted })}</g>`;
  });
  if (!langs.length) bonus += px.text('NONE YET · PUSH SOME CODE TO GROW ONE', LX + 150, 480, 1.7, { fill: c.muted });

  const css = `
.pop{transform-box:fill-box;transform-origin:center;animation:pop .45s cubic-bezier(.34,1.56,.64,1) both}
.type{transform-box:fill-box;transform-origin:left center;animation-name:grow;animation-duration:.5s;animation-fill-mode:both}
.rise{animation:rise .7s ${EXPO} both}
.held{animation-name:held;animation-timing-function:step-end;animation-fill-mode:both}
.enter{animation:fade .1s ease-out ${secs(EAT0)} both}
.run{animation:run ${secs((moleEnd - 30) / EAT_V)} linear ${secs(EAT0)} both}
.boot{animation:fade .5s ease-out both}
.flip{animation-name:flip;animation-iteration-count:infinite}
.paw{animation:paddle .3s ease-in-out infinite}
@keyframes run{from{transform:translate(-30px,${ROW_Y}px)}}
${SEQ}
${LOOPS}
${REDUCED}`;

  const aria = `Finds. ${repos.length ? `The beetles are the featured projects: ${repos.map((r) => r.name).join(', ')}.` : 'No featured projects yet.'} The haul: ${stats.map((s) => `${fmt(s.v)} ${s.label.toLowerCase()}`).join(', ')}.${langs.length ? ` Crystals, the languages: ${langs.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ')}.` : ''}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(aria)}">
<style>${css}</style>
<defs>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
  ${beamGrad(c, 70)}
</defs>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${c.soil}"/>
  <g class="boot"><g fill="${c.floor}" stroke="${c.soilDark}" stroke-width="2"><rect x="16" y="16" width="${W - 32}" height="${H - 32}" rx="14"/></g>
  <path d="M600 40V384" stroke="${c.soil}" stroke-width="7" stroke-linecap="round"/><path d="M16 ${ROW_Y - 25}H${W - 16}M16 ${ROW_Y + 23}H${W - 16}" stroke="${c.soil}" stroke-width="7"/></g>
  ${cast}
  ${table}
  ${seeds}
  ${mole}
  ${bonus}
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${c.line}" stroke-opacity="${c.lineOp}"/>
<defs>${px.defs()}</defs>
</svg>`;
}

// ---------------------------------------------------------------------------
// 3. End card — the parade home, then the sign-off
// ---------------------------------------------------------------------------

const linkLabel = (url) => String(url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function endSvg(profile, themeName, { signoff }) {
  const c = THEMES[themeName];
  const W = 1200;
  const H = 300;
  const px = pixelKit();
  const name = profile.name || profile.login;
  const link = profile.website ? linkLabel(profile.website) : profile.email ? profile.email : `github.com/${profile.login}`;
  const LANE = 150;

  // The beetles parade through the tunnel with the mole behind them, lamp on. They rest out of view.
  const A = 0.25;
  const AT = 2.5;
  const TRAIL = 4 * 58 + 40;
  const parade = `<g class="parade" style="transform:translate(${W + 80 + TRAIL}px,${LANE}px)">${c.beetles.map((col, i) => `<g transform="translate(${-i * 58} ${i % 2 ? 9 : -9})">${beetleSvg(34, col, c)}</g>`).join('')}<g transform="translate(${-TRAIL} 0)">${moleSvg(26, c, { beam: beamSvg(26, 116, 36, c.beam) })}</g></g>`;

  // The sign-off, dug out by the mole as it crosses: the text is revealed just behind it.
  const SIGN_PX = 4.2;
  const sign = pixelSafe(signoff);
  const signW = Math.min(980, pixelWidth(sign, SIGN_PX));
  const scale = signW < pixelWidth(sign, SIGN_PX) ? signW / pixelWidth(sign, SIGN_PX) : 1;
  const spx = r2(SIGN_PX * scale);
  const sx0 = (W - signW) / 2;
  const SY = 104;
  const W0 = A + AT - 0.3;
  const WT = Math.max(0.9, signW / 700);
  const WX0 = sx0 - 30;
  const WX1 = sx0 + signW + 34;
  const WY = r1(SY - 3.5 * spx);
  const writer = `<g class="write" style="transform:translate(${r1(WX1)}px,${WY}px)"><g class="enter">${moleSvg(20, c, { beam: beamSvg(20, 88, 26, c.beam) })}</g></g>`;

  const tail = W0 + WT;
  const css = `
.parade{animation:parade ${AT}s linear ${A}s both}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .45s cubic-bezier(.34,1.56,.64,1) both}
.write{animation:write ${r2(WT)}s linear ${r2(W0)}s both}
.enter{animation:fade .2s ease-out ${r2(W0 - 0.2)}s both}
.reveal{transform-box:fill-box;transform-origin:left center;animation:grow ${r2(WT)}s linear ${r2(W0)}s both}
.rise{animation:rise .8s ${EXPO} both}
.boot{animation:fade .6s ease-out both}
.flip{animation-name:flip;animation-iteration-count:infinite}
.paw{animation:paddle .3s ease-in-out infinite}
@keyframes parade{from{transform:translate(-60px,${LANE}px)}}
@keyframes write{from{transform:translate(${r1(WX0)}px,${WY}px)}}
${SEQ}
${LOOPS}
${REDUCED}`;

  // The chamber: a wide floor with a tunnel leaving on each side.
  const chamber = `${roundPoly([[18, 18], [W - 18, 18], [W - 18, H - 18], [18, H - 18]], 20, true)}M-4 ${LANE - 30}H30V${LANE + 30}H-4ZM${W - 30} ${LANE - 30}H${W + 4}V${LANE + 30}H${W - 30}Z`;

  const aria = `End card: the beetles parade through a tunnel with the mole behind them, lamp on. Then the sign-off: ${signoff}${name ? `, ${name}` : ''}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(aria)}">
<style>${css}</style>
<defs>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
  <clipPath id="signIn"><rect class="reveal" x="${r1(WX0)}" y="${r1(SY - 7 * spx - 6)}" width="${r1(WX1 - WX0)}" height="${r1(7 * spx + 12)}"/></clipPath>
  ${beamGrad(c, 130)}
</defs>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${c.soil}"/>
  <path class="boot" d="${chamber}" fill="${c.floor}"/>
  ${parade}
  <g clip-path="url(#signIn)">${px.text(sign, sx0, SY, spx, { fill: c.ready })}</g>
  ${writer}
  <g class="rise" style="animation-delay:${r2(tail)}s">${px.text(trunc(name, 40), W / 2, 162, 2.6, { anchor: 'middle', fill: c.fg })}</g>
  <g class="rise" style="animation-delay:${r2(tail + 0.2)}s">${px.text('MORE AT', W / 2 - 8, 206, 2, { anchor: 'end', fill: c.find })}${px.text(trunc(link, 44), W / 2 + 8, 206, 2, { fill: c.fg })}</g>
  <g class="rise" style="animation-delay:${r2(tail + 0.4)}s">${px.text(`@${profile.login} · ${new Date().getFullYear()}`, W - 46, H - 38, 1.4, { anchor: 'end', fill: c.muted })}</g>
  ${c.beetles.map((col, i) => `<g transform="translate(${60 + i * 46} ${H - 46}) rotate(${[-14, 8, -4, 16][i]})"><g class="pop" style="animation-delay:${r2(tail + 0.4 + i * 0.1)}s">${beetleSvg(28, col, c, { still: true })}</g></g>`).join('')}
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${c.line}" stroke-opacity="${c.lineOp}"/>
<defs>${px.defs()}</defs>
</svg>`;
}
