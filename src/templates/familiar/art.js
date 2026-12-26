// Familiar — a small creature raised by the year's work.
//
// Species follows the main language, growth follows contributions, and mood follows the current streak.
// The scene is one pixel grid. By night the creature sits in front of the moon; by day, a low sun.
//
// Loops: breathing and the fireflies, one for each active day in the last thirty.

import { seededRandom } from '../../lib/random';
import { langColor } from '../adhd/art';
import { blockName } from '../pixels';
import { REDUCED, SANS, escapeXml, fitAttrs, fitSize, fmt, formatDate, proNumbers, r1, wrap } from '../common';
import { canvas, creature, speciesFor, speciesName } from './sprite';

const W = 1200;
const PX = 6;

const THEMES = {
  dark: {
    sky: ['#0d1030', '#161a47', '#23265f', '#3a3578', '#5b4a8c'], disc: ['#fff3cf', '#e9d8ac'], halo: ['#2b2d6b', '#403c80'], far: '#2a2a62', mid: '#1b1f4a', near: '#121637',
    ground: ['#1c3b45', '#16303c', '#102330'], blade: '#2f5f5a', ink: '#f6f1ff', soft: '#cfc9ea', name: '#fff3cf', drop: '#4a3f92', star: '#dcdcff', fly: '#ffe98a', card: '#12142f', well: '#1d2047', line: '#343874', hi: '#ffd766',
  },
  light: {
    sky: ['#a9d9e8', '#bfe4e6', '#d8ecdc', '#f3efcf', '#fde3b8'], disc: ['#fffdf0', '#fff0c4'], halo: ['#fff6d6', '#fdebbf'], far: '#a9cfc4', mid: '#7fb5a0', near: '#55937c',
    ground: ['#7dbb62', '#68a555', '#558f4b'], blade: '#a5d678', ink: '#17342f', soft: '#33524b', name: '#17342f', drop: '#ffffff', star: '#ffffff', fly: '#f29a1f', card: '#fbf9ef', well: '#efeada', line: '#ddd5bd', hi: '#b4541c',
  },
};

const CSS = `
.in{animation:in .8s cubic-bezier(.16,1,.3,1) backwards}
.hop{animation:hop .7s cubic-bezier(.3,.9,.4,1) .5s backwards}
.breathe{animation:breathe 2.8s step-end infinite}
.fly{animation:fly 4.2s ease-in-out infinite alternate}
.grow{transform-box:fill-box;transform-origin:left;animation:grow .9s cubic-bezier(.16,1,.3,1) backwards}
@keyframes in{from{opacity:0;transform:translateY(12px)}}
@keyframes hop{from{opacity:0;transform:translateY(-54px)}}
@keyframes breathe{0%{transform:none}50%{transform:translateY(${PX}px)}}
@keyframes fly{from{opacity:.15;transform:translate(-9px,8px)}to{opacity:1;transform:translate(7px,-10px)}}
@keyframes grow{from{transform:scaleX(0)}}`;

const frame = (H, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(label)}">
<style>${CSS}
${REDUCED}</style>
<defs><clipPath id="f"><rect width="${W}" height="${H}" rx="16"/></clipPath></defs>
<g clip-path="url(#f)" font-family="${SANS}">${body}</g>
</svg>`;
const txt = (x, y, s, size, fill, weight = 400, extra = '') => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;

// ---------------------------------------------------------------------------
// Reading the account
// ---------------------------------------------------------------------------

export const STAGES = [
  { name: 'Egg', from: 0 },
  { name: 'Hatchling', from: 1 },
  { name: 'Young', from: 150 },
  { name: 'Grown', from: 600 },
  { name: 'Elder', from: 2000 },
];
const MOODS = { asleep: 'asleep', calm: 'calm', happy: 'happy', thriving: 'thriving' };
const NAMES = ['Bramble', 'Juniper', 'Sorrel', 'Tansy', 'Fennel', 'Clover', 'Nettle', 'Pebble', 'Thistle', 'Quill', 'Teasel', 'Acorn', 'Comfrey', 'Barley', 'Yarrow', 'Bracken', 'Damson', 'Catkin', 'Burdock', 'Saffron'];

export const defaultName = (p) => NAMES[Math.floor(seededRandom(`familiar-name:${p.login}`)() * NAMES.length)];

export function read(p, o) {
  const n = proNumbers(p);
  const days = [...n.days];
  // Today may simply not have happened yet, so an empty last day doesn't end a streak.
  if (days.length && !days[days.length - 1].count) days.pop();
  let current = 0;
  while (current < days.length && days[days.length - 1 - current].count) current++;
  const stage = STAGES.reduce((s, k, i) => (n.total >= k.from ? i : s), 0);
  const mood = !current ? 'asleep' : current < 3 ? 'calm' : current < 14 ? 'happy' : 'thriving';
  const language = n.languages[0]?.name || '';
  const kind = speciesFor(language, p.login);
  const color = langColor(language || 'Markdown');
  return {
    n, current, stage, mood, language, kind,
    name: o.creature || defaultName(p),
    scarf: color.startsWith('#') ? color : '#d9534f',
    lights: n.days.slice(-30).filter((d) => d.count).length,
    asOf: n.days[n.days.length - 1]?.date,
  };
}

const describe = (f) => (f.stage === 0 ? `${f.name} is still an egg` : `${f.name}, ${/^[aeiou]/i.test(STAGES[f.stage].name) ? 'an' : 'a'} ${STAGES[f.stage].name.toLowerCase()} ${speciesName(f.kind)}`);
const moodLine = (f) => (f.stage === 0 ? 'The first contribution hatches it' : f.current ? `${MOODS[f.mood][0].toUpperCase()}${MOODS[f.mood].slice(1)}, ${f.current} ${f.current === 1 ? 'day' : 'days'} into a streak` : 'Asleep until the next contribution');

// ---------------------------------------------------------------------------
// The clearing
// ---------------------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function clearing(gw, gh, c, rand, disc, floor, seat) {
  const g = canvas();
  const wave = (a, b, k) => (x) => Math.sin(x / a + k) * 3 + Math.sin(x / b + k * 2.3) * 2;
  const far = wave(23, 9, rand() * 6);
  const hill = wave(31, 13, rand() * 6);
  const trees = (count, tall) => {
    const top = new Array(gw).fill(0);
    for (let i = 0; i < count; i++) {
      const cx = Math.floor(rand() * gw);
      const h = Math.floor(tall * (0.55 + rand() * 0.6));
      for (let x = -9; x <= 9; x++) {
        if (cx + x < 0 || cx + x >= gw) continue;
        // Branches step outwards, so the edge of a fir is notched.
        for (let y = 0; y < h; y++) if (Math.abs(x) <= Math.floor(y * 0.24 + (y % 5) * 0.5)) { top[cx + x] = Math.max(top[cx + x], h - y); break; }
      }
    }
    return top;
  };
  const midTrees = trees(Math.round(gw / 7), 30);
  const nearTrees = trees(Math.round(gw / 11), 22);
  const ground = (x) => Math.round(gh - floor + hill(x) * 0.5 - (seat ? Math.max(0, 4.5 - ((x - seat) / 17) ** 2 * 4.5) : 0));
  for (let x = 0; x < gw; x++) {
    const gy = ground(x);
    const farY = Math.round(gh - floor - 21 + far(x));
    for (let y = 0; y < gh; y++) {
      let color;
      if (y >= gy) color = y === gy ? c.blade : c.ground[Math.min(2, Math.floor((y - gy) / 6 + BAYER[(y % 4) * 4 + (x % 4)] / 20))];
      else if (y >= gy + 3 - nearTrees[x]) color = c.near;
      else if (y >= gy - 4 - midTrees[x]) color = c.mid;
      else if (y >= farY) color = c.far;
      else {
        const r = disc ? Math.hypot(x - disc.x, y - disc.y) : 1e3;
        if (r < (disc?.r || 0)) color = r > disc.r - 2.4 && x + y > disc.x + disc.y + 6 ? c.disc[1] : c.disc[0];
        else if (r < disc?.r + 4) color = c.halo[1];
        else if (r < disc?.r + 10) color = c.halo[0];
        else {
          const t = (y / (gh - floor)) * 4.6;
          color = c.sky[Math.min(4, Math.floor(t) + (t % 1 > 0.72 && BAYER[(y % 4) * 4 + (x % 4)] / 16 < (t % 1 - 0.72) / 0.28 ? 1 : 0))];
        }
      }
      g.set(x, y, color);
    }
  }
  if (disc) [[-10, -8, 4], [7, 5, 5.5], [-6, 11, 3], [11, -10, 2.6]].forEach(([dx, dy, r]) => {
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (Math.hypot(x, y) < r && g.get(disc.x + dx + x, disc.y + dy + y) === c.disc[0]) g.set(disc.x + dx + x, disc.y + dy + y, c.disc[1]);
  });
  // Tufts, flowers and mushrooms.
  for (let i = 0; i < gw / 3; i++) {
    const x = Math.floor(rand() * gw);
    const y = ground(x) + Math.floor(rand() * (floor - 4));
    [[0, 0], [0, -1], [-1, -1], [2, -1], [2, 0]].forEach(([dx, dy]) => g.set(x + dx, y + dy, c.blade));
  }
  for (let i = 0; i < gw / 16; i++) {
    const x = Math.floor(rand() * gw);
    const y = ground(x) + 2 + Math.floor(rand() * (floor - 7));
    if (seat && Math.abs(x - seat) < 26) continue;
    const cap = ['#e5636b', '#f2b35b', '#c58be0'][i % 3];
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([dx, dy]) => g.set(x + dx, y + dy, '#f6ead2'));
    for (let dx = -2; dx <= 3; dx++) (g.set(x + dx, y - 1, cap), Math.abs(dx - 0.5) < 2 && g.set(x + dx, y - 2, cap));
    g.set(x, y - 2, '#fff6e4');
  }
  return { g, ground };
}

/** `clear` is a box of grid cells kept empty, so that no star sits behind the words. */
const stars = (gw, gh, c, rand, disc, clear) => {
  let d = '';
  for (let i = 0; i < gw / 3; i++) {
    const x = Math.floor(rand() * gw);
    const y = Math.floor(rand() * gh);
    if (disc && Math.hypot(x - disc.x, y - disc.y) < disc.r + 12) continue;
    if (clear && x > clear[0] && x < clear[1] && y > clear[2] && y < clear[3]) continue;
    d += `M${x * PX} ${y * PX}h${PX}v${PX}h-${PX}z`;
    if (i % 9 === 0) d += `M${(x - 1) * PX} ${y * PX}h${PX * 3}v${PX}h-${PX * 3}zM${x * PX} ${(y - 1) * PX}h${PX}v${PX * 3}h-${PX}z`;
  }
  return `<path d="${d}" fill="${c.star}" fill-opacity=".7"/>`;
};

/** A creature standing with its feet at (x, y), in pixels of size s. */
function stand(f, x, y, s, { stage = f.stage, mood = f.mood, moving = true } = {}) {
  const k = creature(f.kind, stage, mood, f.scarf);
  const oy = y - k.floats * s;
  return { ...k, svg: `${k.body.svg(s, x, oy)}<g${moving ? ' class="breathe"' : ''}>${k.head.svg(s, x, oy)}</g>` };
}

function fireflies(count, c, rand, cx, cy, spread) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = spread * (0.45 + rand() * 0.62);
    const x = Math.round((cx + Math.cos(a) * r * 1.35) / PX) * PX;
    const y = Math.round((cy + Math.sin(a) * r * 0.82) / PX) * PX;
    out += `<path class="fly" style="animation-delay:-${(rand() * 8).toFixed(1)}s" d="M${x} ${y}h${PX}v${PX}h-${PX}z" fill="${c.fly}"/>`;
  }
  return out;
}

const snore = (x, y, c) => `<g fill="${c.name}" stroke="${c.card}" stroke-width="6" paint-order="stroke">${[[0, 0, 3], [30, -34, 4], [70, -76, 5]].map(([dx, dy, s]) => `<path d="M${x + dx} ${y + dy}h${s * 5}v${s}h-${s}v${s}h-${s}v${s}h-${s}v${s}h${s * 3}v${s}h-${s * 5}v-${s}h${s}v-${s}h${s}v-${s}h${s}v-${s}h-${s * 3}z"/>`).join('')}</g>`;

export function heroSvg(p, theme, o) {
  const c = THEMES[theme];
  const H = 600;
  const f = read(p, o);
  const rand = seededRandom(`familiar:${p.login}`);
  const disc = { x: 148, y: 44, r: 29 };
  const { g, ground } = clearing(200, 100, c, rand, disc, 21, 148);
  const footY = (ground(148) + 3) * PX;
  const me = stand(f, 148 * PX, footY, PX);
  const name = blockName(p.name || p.login, { x: 54, y: 56, maxWidth: 500, maxPixel: 9, fill: c.name, drop: c.drop, font: SANS, cls: 'in' });
  const y = 56 + name.height + 44;
  const lines = wrap(p.headline, 44, 3);
  const tag = describe(f);
  const cardY = 452;
  const body = `<g shape-rendering="crispEdges">${g.svg(PX)}${theme === 'dark' ? stars(200, 48, c, rand, disc, [6, 94, 6, 52]) : ''}<path d="M${148 * PX - me.half * PX * 0.8} ${footY - PX}h${r1(me.half * PX * 1.6)}v${PX * 2}h${r1(-me.half * PX * 1.6)}z" fill="${c.ground[2]}"/><g class="hop">${me.svg}</g>${fireflies(f.lights, c, rand, 148 * PX, 300, 190)}</g>
${f.mood === 'asleep' && f.stage ? `<g class="in" style="animation-delay:1.1s" shape-rendering="crispEdges">${snore(148 * PX + 96, footY + me.top * PX + 30, c)}</g>` : ''}
${name.svg}<g class="in" style="animation-delay:.35s">${lines.map((l, i) => txt(54, y + i * 28, l, 21, c.ink, 600, fitAttrs(l, 21, 500, 'sansBold'))).join('')}</g>
<g class="in" style="animation-delay:.6s"><path d="M54 ${cardY - 6}h468v6h6v84h-6v6h-468v-6h-6v-84h6z" fill="${c.card}" shape-rendering="crispEdges"/>${txt(72, cardY + 35, tag, 22, c.ink, 700, fitAttrs(tag, 22, 432, 'sansBold'))}${txt(72, cardY + 66, moodLine(f), 19, c.soft, 400, fitAttrs(moodLine(f), 19, 432, 'sans'))}</g>`;
  return frame(H, heroAlt(p, o), body);
}

export const heroAlt = (p, o) => {
  const f = read(p, o);
  return `Pixel art of ${describe(f)}, in a forest clearing with ${p.name || p.login}. ${moodLine(f)}. ${fmt(f.n.total)} contributions in the last year, and ${f.lights} fireflies for ${f.lights} active days in the last thirty.`;
};

// ---------------------------------------------------------------------------
// Care card
// ---------------------------------------------------------------------------

export function panelSvg(p, theme, o) {
  const c = THEMES[theme];
  const H = 470;
  const f = read(p, o);
  const { n } = f;
  let body = `<rect width="${W}" height="${H}" fill="${c.card}"/>${txt(44, 58, `How ${f.name} grows`, 27, c.ink, 700, fitAttrs(`How ${f.name} grows`, 27, 640, 'sansBold'))}`;
  const slot = 224;
  STAGES.forEach((stage, i) => {
    const x = 44 + i * slot;
    const here = i === f.stage;
    const reached = i <= f.stage;
    const s = 3;
    const k = stand(f, x + 104, 268, s, { stage: i, mood: here ? f.mood : 'calm', moving: here });
    // Stages still ahead are shown as shadows.
    const art = reached ? k.svg : k.svg.replace(/fill="#[0-9a-f]{6}"/g, `fill="${c.line}"`);
    body += `<g class="in" style="animation-delay:${(0.1 + i * 0.09).toFixed(2)}s"><rect x="${x}" y="84" width="208" height="248" rx="10" fill="${c.well}"${here ? ` stroke="${c.hi}" stroke-width="4"` : ''}/><g shape-rendering="crispEdges"><path d="M${x + 44} 262h120v9h-120z" fill="${c.line}"/>${art}</g>${txt(x + 104, 298, stage.name, 19, c.ink, 700, ' text-anchor="middle"')}${txt(x + 104, 321, i ? `from ${fmt(stage.from)}` : 'at 0', 16, c.soft, 400, ' text-anchor="middle"')}</g>`;
  });
  const next = STAGES[f.stage + 1];
  const base = STAGES[f.stage].from;
  const t = next ? (n.total - base) / (next.from - base) : 1;
  const cells = 40;
  const filled = Math.round(Math.max(n.total ? 0.025 : 0, Math.min(1, t)) * cells);
  let on = '';
  let off = '';
  for (let i = 0; i < cells; i++) (i < filled ? (on += `M${44 + i * 14} 366h11v18h-11z`) : (off += `M${44 + i * 14} 366h11v18h-11z`));
  body += `<path d="${off}" fill="${c.well}"/><path class="grow" style="animation-delay:.6s" d="${on}" fill="${c.hi}"/>`;
  body += txt(44, 420, next ? `${fmt(n.total)} contributions in the last year, ${fmt(next.from - n.total)} to ${next.name.toLowerCase()}` : `${fmt(n.total)} contributions in the last year, fully grown`, 19, c.ink, 600);
  const facts = [`${n.languages.length ? `Raised on ${f.language}` : 'Waiting for a first language'}`, `Longest streak: ${n.streak} ${n.streak === 1 ? 'day' : 'days'}`];
  body += facts.map((s, i) => txt(1148, 382 + i * 38, s, 19, i ? c.soft : c.ink, i ? 400 : 600, ` text-anchor="end"${fitAttrs(s, 19, 470, 'sansBold')}`)).join('');
  if (f.asOf) body += txt(44, 446, `As of ${formatDate(f.asOf)}`, 16, c.soft);
  body += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.line}" stroke-width="2"/>`;
  return frame(H, panelAlt(p, o), body);
}

export const panelAlt = (p, o) => {
  const f = read(p, o);
  const next = STAGES[f.stage + 1];
  return `Growth stages by contributions in the last year: ${STAGES.map((s) => `${s.name} from ${fmt(s.from)}`).join(', ')}. ${f.name} is at ${STAGES[f.stage].name.toLowerCase()} with ${fmt(f.n.total)}${next ? `, ${fmt(next.from - f.n.total)} short of ${next.name.toLowerCase()}` : ''}. Longest streak: ${f.n.streak} days.`;
};

export function endSvg(p, theme, o) {
  const c = THEMES[theme];
  const H = 300;
  const f = read(p, o);
  const rand = seededRandom(`familiar-end:${p.login}`);
  const { g, ground } = clearing(200, 50, c, rand, null, 12, 160);
  const footY = (ground(160) + 3) * PX;
  const me = stand(f, 160 * PX, footY, 4, { mood: 'asleep' });
  const size = fitSize(o.signoff, 660, 44, 22, 'sansBold');
  const plate = theme === 'light' ? `<path d="M54 60h${r1(Math.min(700, Math.max(300, [...o.signoff].length * size * 0.56 + 60)))}v124H54z" fill="${c.card}" fill-opacity=".9"/>` : '';
  const body = `<g shape-rendering="crispEdges">${g.svg(PX)}${theme === 'dark' ? stars(200, 20, c, rand, null, [10, 126, 8, 30]) : ''}${plate}${me.svg}${f.stage ? snore(160 * PX + 60, footY + me.top * 4 + 16, c) : ''}${fireflies(Math.min(12, f.lights), c, rand, 160 * PX, 170, 110)}</g>
<g class="in" style="animation-delay:.3s">${txt(80, 122, o.signoff, size, c.ink, 700, fitAttrs(o.signoff, size, 660, 'sansBold'))}${txt(80, 158, `github.com/${p.login}`, 19, c.ink, 600)}</g>`;
  return frame(H, `${f.name} asleep in the clearing. ${o.signoff}`, body);
}
