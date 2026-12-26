// Islet — the year as a small isometric island.
//
// One tile per day. Days are laid out from the peaks to the shore in order of how much was done, so the
// busiest days are the mountains, ordinary days are meadow and woods, and quiet days are the beach. A
// tile's height is that day's contributions. Featured repos are buildings with roofs in their language's
// colour. By day in the light theme, by night with lit windows in the dark one.
//
// Loops: the windmill's sails and the boat. The island rises once, back to front.

import { seededRandom } from '../../lib/random';
import { langColor } from '../adhd/art';
import { dark as shade, light as tint } from '../blockparty/kit';
import { blockName } from '../pixels';
import { REDUCED, SANS, clamp, escapeXml, featuredRepos, fitAttrs, fitSize, fmt, formatDate, proNumbers, r1, textWidth, wrap } from '../common';

const W = 1200;
const EASE = 'cubic-bezier(.16,1,.3,1)';

const THEMES = {
  light: {
    sea: ['#74d3de', '#45adcb'], shallow: '#a5e8e4', foam: '#d8f7ee', glint: '#ffffff', ink: '#0b2c3c', soft: '#124457', drop: '#c4f1ee', name: '#0b2c3c', tag: '#ffffff', tagInk: '#12323f',
    sand: '#f4dfa8', grass: '#9fd35c', wood: '#69b34c', rock: '#a9a59c', snow: '#ffffff', leaf: ['#3f9a4d', '#2f8547', '#58ab4c'], trunk: '#8a5a37', wall: '#fff3df', stone: '#e9e4da', window: '#5d7f91', cloud: '#ffffff', card: '#f3faf8', line: '#c7e2e2',
  },
  dark: {
    sea: ['#123a56', '#081b30'], shallow: '#1f6478', foam: '#4f9fa3', glint: '#a8d8ff', ink: '#e8f6ff', soft: '#b1cfdf', drop: '#0c5371', name: '#fff1cf', tag: '#071827', tagInk: '#f2f8fc',
    sand: '#8d8268', grass: '#41784f', wood: '#2e6044', rock: '#5d6678', snow: '#d5e2f2', leaf: ['#1f5a44', '#1a4c3f', '#296a4a'], trunk: '#4a3a33', wall: '#8d8fa3', stone: '#7e8799', window: '#ffd36b', cloud: '#2c4d6b', card: '#0b2136', line: '#1f4560',
  },
};

const CSS = `
.rise{animation:rise .9s ${EASE} backwards}
.in{animation:in .8s ${EASE} backwards}
.sails{transform-box:view-box;animation:spin 9s linear infinite}
.boat{animation:sail 16s ease-in-out infinite alternate}
.grow{animation:rise .8s ${EASE} backwards}
@keyframes rise{from{opacity:0;transform:translateY(70px)}}
@keyframes in{from{opacity:0;transform:translateY(12px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes sail{to{transform:translate(64px,32px)}}`;

const frame = (H, label, c, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(label)}">
<style>${CSS}
${REDUCED}</style>
<defs><clipPath id="f"><rect width="${W}" height="${H}" rx="16"/></clipPath><linearGradient id="sea" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${c.sea[0]}"/><stop offset="1" stop-color="${c.sea[1]}"/></linearGradient>${defs}</defs>
<g clip-path="url(#f)" font-family="${SANS}"><rect width="${W}" height="${H}" fill="url(#sea)"/>${body}</g>
</svg>`;

const txt = (x, y, s, size, fill, weight = 400, extra = '') => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;

// ---------------------------------------------------------------------------
// Isometric drawing: world x runs down-right, y runs down-left, z is up
// ---------------------------------------------------------------------------

function projector(ox, oy, a) {
  const b = a / 2;
  const at = (x, y, z = 0) => [ox + (x - y) * a, oy + (x + y) * b - z * a];
  // Relative coordinates, which keeps a file of several hundred tiles small.
  const poly = (pts) => {
    let px;
    let py;
    return `${pts
      .map((p, i) => {
        const [x, y] = at(...p).map(r1);
        const step = i ? `${r1(x - px)} ${r1(y - py)}` : `M${x} ${y}l`;
        px = x;
        py = y;
        return step;
      })
      .join(' ')
      .replace('l ', 'l')
      .replace(/ -/g, '-')}z`;
  };
  /** The three visible faces of a box standing at (x, y, z). */
  const box = (x, y, z, w, d, h) => ({
    top: poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]),
    left: poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]]),
    right: poly([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]]),
  });
  const solid = (x, y, z, w, d, h, color) => {
    const f = box(x, y, z, w, d, h);
    return `<path d="${f.left}" fill="${shade(color, 0.14)}"/><path d="${f.right}" fill="${shade(color, 0.32)}"/><path d="${f.top}" fill="${color}"/>`;
  };
  /** A quad on the left (y = const) or right (x = const) wall. */
  const onLeft = (x, y, z, w, h, fill) => `<path d="${poly([[x, y, z + h], [x + w, y, z + h], [x + w, y, z], [x, y, z]])}" fill="${fill}"/>`;
  const onRight = (x, y, z, d, h, fill) => `<path d="${poly([[x, y, z + h], [x, y + d, z + h], [x, y + d, z], [x, y, z]])}" fill="${fill}"/>`;
  const cone = (x, y, z, r, h, color) => {
    const top = [x + r, y + r, z + h];
    return `<path d="${poly([[x, y + 2 * r, z], [x + 2 * r, y + 2 * r, z], top])}" fill="${shade(color, 0.1)}"/><path d="${poly([[x + 2 * r, y, z], [x + 2 * r, y + 2 * r, z], top])}" fill="${shade(color, 0.3)}"/><path d="${poly([[x, y, z], [x, y + 2 * r, z], top])}" fill="${color}"/>`;
  };
  return { at, poly, box, solid, onLeft, onRight, cone };
}

/** What a repo is on the island. Each stands on one tile, slightly larger than life. */
const BUILDINGS = [
  // Lighthouse
  (I, x, y, z, roof, c, night) =>
    I.solid(x + 0.05, y + 0.05, z, 0.95, 0.95, 0.3, c.stone) +
    I.solid(x + 0.22, y + 0.22, z + 0.3, 0.62, 0.62, 0.75, c.wall) +
    I.solid(x + 0.22, y + 0.22, z + 1.05, 0.62, 0.62, 0.5, roof) +
    I.solid(x + 0.22, y + 0.22, z + 1.55, 0.62, 0.62, 0.7, c.wall) +
    I.solid(x + 0.12, y + 0.12, z + 2.25, 0.82, 0.82, 0.1, c.stone) +
    I.solid(x + 0.28, y + 0.28, z + 2.35, 0.5, 0.5, 0.42, night ? '#ffe39a' : '#ffe9a8') +
    I.cone(x + 0.18, y + 0.18, z + 2.77, 0.35, 0.5, roof) +
    I.onLeft(x + 0.42, y + 0.84, z + 0.34, 0.24, 0.42, shade(c.trunk, 0.1)) +
    I.onRight(x + 0.84, y + 0.42, z + 0.72, 0.2, 0.22, c.window),
  // Windmill; the sails are added separately because they turn
  (I, x, y, z, roof, c) =>
    I.solid(x + 0.02, y + 0.02, z, 1, 1, 0.26, c.stone) +
    I.solid(x + 0.12, y + 0.12, z + 0.26, 0.8, 0.8, 0.8, c.wall) +
    I.solid(x + 0.19, y + 0.19, z + 1.06, 0.66, 0.66, 0.75, c.wall) +
    I.cone(x + 0.08, y + 0.08, z + 1.81, 0.44, 0.75, roof) +
    I.onLeft(x + 0.4, y + 0.92, z + 0.28, 0.26, 0.46, shade(c.trunk, 0.1)) +
    I.onRight(x + 0.92, y + 0.4, z + 0.55, 0.24, 0.26, c.window) +
    I.onRight(x + 0.85, y + 0.42, z + 1.2, 0.2, 0.24, c.window),
  // House with a chimney
  (I, x, y, z, roof, c) => {
    const h = 0.85;
    const gable = (yy) => I.poly([[x - 0.08, yy, z + h], [x + 1.08, yy, z + h], [x + 0.5, yy, z + h + 0.8]]);
    return (
      I.solid(x, y - 0.1, z, 1, 1.15, h, c.wall) +
      `<path d="${gable(y + 1.05)}" fill="${shade(c.wall, 0.14)}"/>` +
      I.solid(x + 0.68, y + 0.15, z + h + 0.1, 0.2, 0.2, 0.75, c.stone) +
      `<path d="${I.poly([[x + 0.5, y - 0.2, z + h + 0.86], [x + 0.5, y + 1.15, z + h + 0.86], [x + 1.14, y + 1.15, z + h - 0.08], [x + 1.14, y - 0.2, z + h - 0.08]])}" fill="${shade(roof, 0.16)}"/><path d="${I.poly([[x + 0.5, y - 0.2, z + h + 0.86], [x + 0.5, y + 1.15, z + h + 0.86], [x - 0.14, y + 1.15, z + h - 0.08], [x - 0.14, y - 0.2, z + h - 0.08]])}" fill="${roof}"/>` +
      I.onLeft(x + 0.38, y + 1.05, z, 0.26, 0.5, shade(c.trunk, 0.1)) +
      I.onLeft(x + 0.1, y + 1.05, z + 0.3, 0.18, 0.24, c.window) +
      I.onRight(x + 1, y + 0.1, z + 0.32, 0.24, 0.26, c.window) +
      I.onRight(x + 1, y + 0.6, z + 0.32, 0.24, 0.26, c.window)
    );
  },
  // Observatory
  (I, x, y, z, roof, c) => {
    const [cx, cy] = I.at(x + 0.5, y + 0.5, z + 1);
    const R = I.at(1, 0)[0] - I.at(0, 0)[0];
    return (
      I.solid(x - 0.05, y - 0.05, z, 1.1, 1.1, 1, c.wall) +
      I.solid(x - 0.1, y - 0.1, z + 1, 1.2, 1.2, 0.12, c.stone) +
      `<path d="M${r1(cx - R * 0.78)} ${r1(cy - R * 0.12)}a${r1(R * 0.78)} ${r1(R * 0.86)} 0 0 1 ${r1(R * 1.56)} 0a${r1(R * 0.78)} ${r1(R * 0.36)} 0 0 1 ${r1(-R * 1.56)} 0z" fill="${roof}"/><path d="M${r1(cx + R * 0.1)} ${r1(cy - R * 0.97)}a${r1(R * 0.78)} ${r1(R * 0.86)} 0 0 1 ${r1(R * 0.68)} ${r1(R * 0.85)}a${r1(R * 0.78)} ${r1(R * 0.36)} 0 0 1 ${r1(-R * 0.5)} ${r1(R * 0.29)}q${r1(R * 0.12)} ${r1(-R * 0.72)} ${r1(-R * 0.18)} ${r1(-R * 1.14)}z" fill="${shade(roof, 0.24)}"/><path d="M${r1(cx - R * 0.34)} ${r1(cy - R * 0.62)}l${r1(-R * 0.42)} ${r1(-R * 0.4)}l${r1(R * 0.17)} ${r1(-R * 0.17)}l${r1(R * 0.44)} ${r1(R * 0.42)}z" fill="${c.stone}"/>` +
      I.onLeft(x + 0.38, y + 1.05, z, 0.28, 0.55, shade(c.trunk, 0.1)) +
      I.onRight(x + 1.05, y + 0.35, z + 0.4, 0.3, 0.28, c.window)
    );
  },
];

function tree(I, x, y, z, c, rand) {
  const color = c.leaf[Math.floor(rand() * c.leaf.length)];
  const k = 0.75 + rand() * 0.5;
  const o = 0.5;
  const trunk = I.solid(x + o - 0.08, y + o - 0.08, z, 0.16, 0.16, 0.25, c.trunk);
  if (rand() < 0.6) return trunk + I.solid(x + o - 0.34 * k, y + o - 0.34 * k, z + 0.22, 0.68 * k, 0.68 * k, 0.34 * k, color) + I.solid(x + o - 0.23 * k, y + o - 0.23 * k, z + 0.22 + 0.34 * k, 0.46 * k, 0.46 * k, 0.34 * k, tint(color, 0.07)) + I.solid(x + o - 0.11 * k, y + o - 0.11 * k, z + 0.22 + 0.68 * k, 0.22 * k, 0.22 * k, 0.3 * k, tint(color, 0.14));
  return trunk + I.solid(x + o - 0.3 * k, y + o - 0.3 * k, z + 0.25, 0.6 * k, 0.6 * k, 0.62 * k, color);
}

function boat(I, x, y, c, night) {
  const [mx, my] = I.at(x + 1, y + 0.4, 0.3);
  const a = I.at(1, 0)[0] - I.at(0, 0)[0];
  return `<path d="${I.poly([[x - 0.3, y - 0.2, 0], [x + 2.5, y - 0.2, 0], [x + 2.5, y + 1, 0], [x - 0.3, y + 1, 0]])}" fill="${c.foam}" fill-opacity=".35"/>${I.solid(x, y, 0, 2, 0.8, 0.35, '#c8553d')}${I.solid(x + 0.12, y + 0.12, 0.35, 1.76, 0.56, 0.02, '#7c3a2b')}<path d="M${r1(mx)} ${r1(my)}V${r1(my - a * 2.7)}" stroke="${night ? '#c9b79b' : '#7a5233'}" stroke-width="3"/><path d="M${r1(mx + 2)} ${r1(my - a * 2.6)}Q${r1(mx + a * 1.5)} ${r1(my - a * 1.2)} ${r1(mx + a * 1.35)} ${r1(my - a * 0.2)}L${r1(mx + 2)} ${r1(my - a * 0.35)}z" fill="${night ? '#e8ecf5' : '#ffffff'}"/><path d="M${r1(mx - 2)} ${r1(my - a * 2.2)}L${r1(mx - a * 0.9)} ${r1(my - a * 0.65)}L${r1(mx - 2)} ${r1(my - a * 0.35)}z" fill="${night ? '#c3cce0' : '#e6f1f5'}"/>`;
}

// ---------------------------------------------------------------------------
// Laying out the island
// ---------------------------------------------------------------------------

function island(p, n) {
  const rand = seededRandom(`islet:${p.login}`);
  const phase = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const count = Math.max(1, n.days.length);
  const R = Math.sqrt(count / Math.PI) + 0.4;
  const cells = [];
  for (let x = -16; x <= 16; x++) {
    for (let y = -16; y <= 16; y++) {
      const ang = Math.atan2(y, x);
      const coast = 1 + 0.13 * Math.sin(ang * 2 + phase[0]) + 0.08 * Math.sin(ang * 3 + phase[1]) + 0.05 * Math.sin(ang * 5 + phase[2]);
      cells.push({ x, y, r: Math.hypot(x, y) / (R * coast) });
    }
  }
  const land = [...cells].sort((a, b) => a.r - b.r).slice(0, count);
  const rim = land[land.length - 1].r;

  // Two summits, towards the back so that they don't hide the village.
  const summits = [[-3.4 + rand() * 1.4, -3.6 + rand() * 1.4, 0], [1.2 + rand() * 2, -5 + rand() * 1.5, 1.6 + rand()]];
  for (const cell of land) {
    const d = Math.min(...summits.map(([sx, sy, lag]) => Math.hypot(cell.x - sx, cell.y - sy) + lag));
    cell.rank = d + 5.5 * Math.max(0, cell.r / rim - 0.62) ** 0.8 * 2 + rand() * 0.9;
  }
  const byRank = [...land].sort((a, b) => a.rank - b.rank);
  const days = [...n.days].sort((a, b) => b.count - a.count);
  const peak = Math.max(1, days[0]?.count || 0);
  byRank.forEach((cell, i) => {
    cell.day = days[i] || { count: 0, date: '' };
    const f = cell.day.count / peak;
    cell.f = f;
    cell.h = cell.day.count ? 0.55 + 6.8 * f ** 1.15 : 0.28;
    cell.kind = !cell.day.count ? 'sand' : f > 0.8 ? 'snow' : f > 0.5 ? 'rock' : f > 0.2 ? 'wood' : 'grass';
  });
  const at = new Map(land.map((l) => [`${l.x},${l.y}`, l]));
  return { rand, cells, land, rim, at, top: byRank[0], phase };
}

/** Open, low tiles facing the viewer, spread out from left to right. */
function sites(isl, count, I) {
  const free = isl.land.filter((l) => l.h < 1.35 && l.x + l.y > -1 && l.r < isl.rim * 0.94);
  const pool = free.length >= count ? free : isl.land;
  const spots = [];
  const [cx] = I.at(0, 0);
  for (let i = 0; i < count; i++) {
    const wanted = cx + (count === 1 ? 0 : -228 + (456 * i) / (count - 1));
    let best = null;
    let score = Infinity;
    for (const l of pool) {
      if (spots.some((s) => Math.abs(s.x - l.x) + Math.abs(s.y - l.y) < 3)) continue;
      const [sx, sy] = I.at(l.x, l.y);
      const s = Math.abs(sx - wanted) - (sy - I.at(0, 0)[1]) * 0.35 + (l.kind === 'sand' ? 30 : 0);
      if (s < score) (score = s), (best = l);
    }
    if (best) spots.push(best);
  }
  return spots;
}

const TILE = 17;

export function heroSvg(p, theme, o) {
  const c = THEMES[theme];
  const night = theme === 'dark';
  const H = 680;
  const n = proNumbers(p);
  const I = projector(806, 404, TILE);
  const isl = island(p, n);
  const { rand } = isl;
  const repos = featuredRepos(p).slice(0, 4);
  const spots = sites(isl, repos.length, I);
  const taken = new Map(spots.map((s, i) => [s, i]));

  // Water that lightens towards the shore.
  const ring = (d) => isl.cells.filter((k) => k.r <= isl.rim + d).map((k) => I.poly([[k.x, k.y, 0], [k.x + 1, k.y, 0], [k.x + 1, k.y + 1, 0], [k.x, k.y + 1, 0]])).join('');
  let water = `<path d="${ring(0.4)}" fill="${c.shallow}" fill-opacity=".28"/><path d="${ring(0.24)}" fill="${c.shallow}" fill-opacity=".5"/><path d="${ring(0.09)}" fill="${c.foam}" fill-opacity=".8"/>`;
  let glints = '';
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * 60) * 20;
    const y = Math.floor(rand() * 34) * 20 + 8;
    if (x < 430 && (y < 330 || y > 520)) continue; // kept clear of the words
    glints += `M${x} ${y}l16 8`;
  }
  water = `<path d="${glints}" stroke="${c.glint}" stroke-opacity="${night ? 0.13 : 0.4}" stroke-width="2.4"/>${water}`;

  const rows = new Map();
  for (const l of isl.land) {
    const key = l.x + l.y;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(l);
  }
  const keys = [...rows.keys()].sort((a, b) => a - b);
  let sails = '';
  let labels = '';
  const signs = [];
  let ground = '';
  keys.forEach((key, ri) => {
    const paths = {};
    const add = (fill, d) => (paths[fill] = (paths[fill] || '') + d);
    let props = '';
    for (const l of rows.get(key).sort((a, b) => a.x - b.x)) {
      const color = c[l.kind];
      const f = I.box(l.x, l.y, 0, 1, 1, l.h);
      const soil = l.kind === 'grass' || l.kind === 'wood' ? (night ? '#5a4a44' : '#b98a5a') : color;
      // Only faces with nothing as tall in front of them are drawn.
      const frontL = isl.at.get(`${l.x},${l.y + 1}`)?.h ?? 0;
      const frontR = isl.at.get(`${l.x + 1},${l.y}`)?.h ?? 0;
      if (frontL < l.h) {
        add(shade(soil, 0.14), I.poly([[l.x, l.y + 1, l.h], [l.x + 1, l.y + 1, l.h], [l.x + 1, l.y + 1, frontL], [l.x, l.y + 1, frontL]]));
        if (soil !== color) add(shade(color, 0.12), I.poly([[l.x, l.y + 1, l.h], [l.x + 1, l.y + 1, l.h], [l.x + 1, l.y + 1, Math.max(frontL, l.h - 0.24)], [l.x, l.y + 1, Math.max(frontL, l.h - 0.24)]]));
      }
      if (frontR < l.h) {
        add(shade(soil, 0.34), I.poly([[l.x + 1, l.y, l.h], [l.x + 1, l.y + 1, l.h], [l.x + 1, l.y + 1, frontR], [l.x + 1, l.y, frontR]]));
        if (soil !== color) add(shade(color, 0.28), I.poly([[l.x + 1, l.y, l.h], [l.x + 1, l.y + 1, l.h], [l.x + 1, l.y + 1, Math.max(frontR, l.h - 0.24)], [l.x + 1, l.y, Math.max(frontR, l.h - 0.24)]]));
      }
      add((l.x + l.y) % 2 ? color : tint(color, night ? 0.035 : 0.1), f.top);

      const site = taken.get(l);
      if (site !== undefined) {
        const repo = repos[site];
        const roof = langColor(repo.language || 'Markdown');
        const J = projector(...I.at(l.x + 0.5, l.y + 0.5, l.h), TILE * 1.75);
        props += BUILDINGS[site % 4](J, -0.5, -0.5, 0, roof.startsWith('#') ? roof : '#c96f4a', c, night);
        const [bx, by] = J.at(0, 0);
        if (site % 4 === 1) {
          const [hx, hy] = J.at(0.42, -0.02, 1.62);
          const blade = (k) => `<g transform="rotate(${k * 90})"><path d="M-1.300 0V-46H1.300V0z" fill="${shade(c.trunk, 0.1)}"/><path d="M2-44H12V-13H2z" fill="${night ? '#dfe5f2' : '#ffffff'}" stroke="${shade(c.trunk, 0.1)}" stroke-width="1"/></g>`;
          sails += `<g class="rise" style="animation-delay:${(0.35 + ri * 0.035).toFixed(2)}s"><g transform="translate(${r1(hx)} ${r1(hy)}) skewY(-12)"><g class="sails" style="transform-origin:0 0">${[0, 1, 2, 3].map(blade).join('')}</g><circle r="3.6" fill="${shade(c.trunk, 0.2)}"/></g></g>`;
        }
        const label = repo.name.length > 18 ? `${repo.name.slice(0, 17)}…` : repo.name;
        const lw = textWidth(label, 16, 'sansBold') + 34;
        const lx = clamp(bx, 460 + lw / 2, W - 20 - lw / 2);
        let ly = by + 36 + (site % 2) * 16;
        const hits = () => signs.some((s) => Math.abs(s.x - lx) < (s.w + lw) / 2 + 8 && Math.abs(s.y - ly) < 34);
        while (hits()) ly += 6;
        signs.push({ x: lx, y: ly, w: lw });
        labels += `<g class="in" style="animation-delay:${(1.7 + site * 0.1).toFixed(2)}s"><path d="M${r1(bx)} ${r1(by + 14)}V${r1(ly)}" stroke="${c.tag}" stroke-width="2.5"/><rect x="${r1(lx - lw / 2)}" y="${r1(ly)}" width="${r1(lw)}" height="28" rx="8" fill="${c.tag}"/><rect x="${r1(lx - lw / 2 + 10)}" y="${r1(ly + 9)}" width="10" height="10" fill="${roof}"/>${txt(lx - lw / 2 + 26, ly + 19.5, label, 16, c.tagInk, 700, fitAttrs(label, 16, lw - 34, 'sansBold'))}</g>`;
        continue;
      }
      const near = spots.some((s) => Math.abs(s.x - l.x) <= 1 && Math.abs(s.y - l.y) <= 1) || spots.some((s) => l.x - s.x >= 0 && l.y - s.y >= 0 && l.x - s.x <= 2 && l.y - s.y <= 2);
      const chance = l.kind === 'wood' ? 0.6 : l.kind === 'grass' ? 0.2 : 0;
      if (!near && rand() < chance) props += tree(I, l.x, l.y, l.h, c, rand);
      else if (l.kind === 'sand' && !near && rand() < 0.05) props += I.solid(l.x + 0.3, l.y + 0.3, l.h, 0.42, 0.36, 0.24, c.rock);
    }
    ground += `<g class="rise" style="animation-delay:${(0.3 + ri * 0.035).toFixed(2)}s">${Object.entries(paths).map(([fill, d]) => `<path d="${d}" fill="${fill}"/>`).join('')}${props}</g>`;
  });

  // A flag on the summit for the best day.
  let flag = '';
  if (n.best) {
    const t = isl.top;
    const [fx, fy] = I.at(t.x + 0.5, t.y + 0.5, t.h);
    const line = `${fmt(n.best.count)} on ${formatDate(n.best.date, 'short')}`;
    const lw = textWidth(line, 16, 'sansBold') + 22;
    flag = `<g class="in" style="animation-delay:1.5s"><path d="M${r1(fx)} ${r1(fy)}V${r1(fy - 62)}" stroke="${night ? '#dfe7f3' : '#5b4634'}" stroke-width="3"/><path d="M${r1(fx + 1)} ${r1(fy - 62)}h${r1(lw)}l-9 14l9 14h${r1(-lw)}z" fill="#e5484d"/>${txt(fx + 10, fy - 42.5, line, 16, '#ffffff', 700)}</g>`;
  }
  const cloud = (x, y, k) => {
    const J = projector(x, y, 15 * k);
    return `<path d="${J.poly([[-1, 0, -9], [5, 0, -9], [5, 2, -9], [-1, 2, -9]])}" fill="#06283a" fill-opacity="${night ? 0.25 : 0.13}"/><g fill-opacity=".96">${J.solid(0, 0, 0, 5, 2, 0.7, c.cloud)}${J.solid(1, 0.3, 0.7, 2.6, 1.3, 0.7, c.cloud)}</g>`;
  };

  // The words.
  const name = blockName(p.name || p.login, { x: 52, y: 54, maxWidth: 420, maxPixel: 10, fill: c.name, drop: c.drop, font: SANS, cls: 'in' });
  let y = 54 + name.height + 44;
  const head = wrap(p.headline, 36, 4);
  const words = `<g class="in" style="animation-delay:.35s">${head.map((l, i) => txt(52, y + i * 27, l, 20, c.ink, 600, fitAttrs(l, 20, 390, 'sansBold'))).join('')}</g>`;
  const facts = [
    [fmt(n.total), 'contributions'],
    [fmt(n.active), 'active days'],
    [fmt(n.streak), n.streak === 1 ? 'day streak' : 'day streak, the longest'],
  ];
  y = H - 126;
  const stats = `<g class="in" style="animation-delay:.6s">${facts.map(([v, l], i) => `<text x="52" y="${y + i * 38}"><tspan font-size="30" font-weight="700" fill="${c.name}">${v}</tspan><tspan dx="9" font-size="18" font-weight="600" fill="${c.ink}">${l}</tspan></text>`).join('')}</g>`;

  const moon = night ? '<g fill="#fff1cf"><path d="M1096 40h40v8h16v16h8v40h-8v16h-16v8h-40v-8h-16v-16h-8V64h8V48h16z"/><path d="M1104 64h16v16h-16zM1136 88h12v12h-12zM1100 100h10v10h-10z" fill="#d9c79d"/></g>' : '';
  const body = `${water}${moon}<g class="boat">${boat(projector(500, 566, 17), 0, 0, c, night)}</g>${ground}${sails}${flag}${labels}<g class="in" style="animation-delay:.9s">${cloud(1040, night ? 214 : 118, 1)}${cloud(560, 116, 0.8)}</g>${name.svg}${words}${stats}`;
  return frame(H, heroAlt(p, o), c, body);
}

export const heroAlt = (p) => {
  const n = proNumbers(p);
  const repos = featuredRepos(p).slice(0, 4);
  return `An isometric island for ${p.name || p.login}, made of ${n.days.length} tiles, one per day of the last year: ${fmt(n.total)} contributions on ${fmt(n.active)} active days.${n.best ? ` The summit is the best day, ${fmt(n.best.count)} on ${formatDate(n.best.date)}.` : ''}${repos.length ? ` Buildings stand for ${repos.map((r) => r.name).join(', ')}.` : ''}`;
};

// ---------------------------------------------------------------------------
// Survey: the months as towers, the languages as a core sample
// ---------------------------------------------------------------------------

export function panelSvg(p, theme) {
  const c = THEMES[theme];
  const night = theme === 'dark';
  const H = 460;
  const n = proNumbers(p);
  const peak = Math.max(1, ...n.months.map((m) => m.total));
  let body = `<rect width="${W}" height="${H}" fill="${c.card}"/>${txt(48, 62, 'Twelve months', 26, c.ink, 700)}${txt(48, 88, 'Contributions per calendar month', 17, c.soft)}`;
  const base = 372;
  n.months.forEach((m, i) => {
    const x = 84 + i * 58;
    const I = projector(x, base - 22, 21);
    const f = m.total / peak;
    const h = m.total ? 0.35 + f * 8 : 0;
    const top = f > 0.85 ? 'snow' : f > 0.6 ? 'rock' : f > 0.3 ? 'wood' : 'grass';
    const soil = top === 'grass' || top === 'wood' ? (night ? '#5a4a44' : '#b98a5a') : c[top];
    body += `${I.solid(-0.1, -0.1, 0, 1.2, 1.2, 0.18, c.sand)}<g class="grow" style="animation-delay:${(0.15 + i * 0.06).toFixed(2)}s">${m.total ? `${I.solid(0, 0, 0.18, 1, 1, h, soil)}${I.solid(0, 0, 0.18 + h, 1, 1, 0.28, c[top] === '#ffffff' ? '#eef4f6' : c[top])}` : ''}</g>${txt(x, base + 26, m.label.charAt(0) + m.label.slice(1).toLowerCase(), 16, c.ink, 600, ' text-anchor="middle"')}${txt(x, base + 48, fmt(m.total), 16, c.soft, 400, ' text-anchor="middle"')}`;
  });

  // Core sample: every language is a layer, as thick as its share.
  body += `<path d="M794 48V${H - 48}" stroke="${c.line}" stroke-width="2"/>${txt(828, 62, 'Core sample', 26, c.ink, 700)}${txt(828, 88, 'Languages by bytes in public repos', 17, c.soft)}`;
  if (n.languages.length) {
    const I = projector(888, 362, 44);
    const shown = n.languages.reduce((s, l) => s + l.share, 0) || 1;
    const total = 5;
    let z = 0;
    [...n.languages].reverse().forEach((l, i, all) => {
      const h = Math.max(0.16, (l.share / shown) * total * 0.94);
      const color = langColor(l.name);
      const solid = color.startsWith('#') ? color : '#8f7bd6';
      body += `<g class="grow" style="animation-delay:${(0.3 + i * 0.12).toFixed(2)}s">${I.solid(0, 0, z, 1, 1, h, solid)}</g>`;
      const ly = 384 - ((i + 0.5) / all.length) * 260;
      const [sx, sy] = I.at(1, 0, z + h / 2);
      body += `<g class="in" style="animation-delay:${(0.7 + i * 0.1).toFixed(2)}s"><path d="M${r1(sx + 4)} ${r1(sy)}L968 ${r1(ly - 6)}H980" fill="none" stroke="${c.soft}" stroke-opacity=".6" stroke-width="1.6"/>${txt(990, ly, l.name, 18, c.ink, 700, fitAttrs(l.name, 18, 112, 'sansBold'))}${txt(1152, ly, `${Math.round(l.share * 100)}%`, 18, c.ink, 400, ' text-anchor="end"')}</g>`;
      z += h;
    });
  } else body += txt(828, 140, 'No languages measured yet.', 18, c.soft);
  body += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.line}" stroke-width="2"/>`;
  return frame(H, panelAlt(p), c, body);
}

export const panelAlt = (p) => {
  const n = proNumbers(p);
  return `Contributions by month: ${n.months.map((m) => `${m.label} ${fmt(m.total)}`).join(', ')}.${n.languages.length ? ` Languages: ${n.languages.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ')}.` : ''}`;
};

export function endSvg(p, theme, o) {
  const c = THEMES[theme];
  const night = theme === 'dark';
  const H = 260;
  const rand = seededRandom(`islet-end:${p.login}`);
  let glints = '';
  for (let i = 0; i < 46; i++) glints += `M${Math.floor(rand() * 60) * 20} ${Math.floor(rand() * 13) * 20 + 8}l16 8`;
  const I = projector(1020, 176, 17);
  const L = projector(1020, 176, 30);
  let rock = '';
  for (let x = -3; x <= 2; x++) for (let y = -3; y <= 2; y++) if (Math.hypot(x + 0.5, y + 0.5) < 3.1) rock += I.solid(x, y, 0, 1, 1, 0.35 + (Math.hypot(x + 0.5, y + 0.5) < 1.9 ? 0.4 : 0), Math.hypot(x + 0.5, y + 0.5) < 1.9 ? c.grass : c.sand);
  const ring = [];
  for (let x = -5; x <= 4; x++) for (let y = -5; y <= 4; y++) if (Math.hypot(x + 0.5, y + 0.5) < 4.4) ring.push(I.poly([[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]]));
  const size = fitSize(o.signoff, 620, 44, 22, 'sansBold');
  const beam = night ? '<path d="M1012 66L560 10V130z" fill="#ffe39a" fill-opacity=".09"/><path d="M1012 66L660 38V94z" fill="#ffe39a" fill-opacity=".12"/>' : '';
  const body = `<path d="${glints}" stroke="${c.glint}" stroke-opacity="${night ? 0.13 : 0.4}" stroke-width="2.4"/>${beam}<path d="${ring.join('')}" fill="${c.shallow}" fill-opacity=".6"/>${rock}${BUILDINGS[0](L, -0.5, -0.5, 0.4, '#e5484d', c, night)}
<g class="boat">${boat(projector(760, 168, 17), 0, 0, c, night)}</g>
<g class="in" style="animation-delay:.3s">${txt(56, 134, o.signoff, size, c.name, 700, fitAttrs(o.signoff, size, 620, 'sansBold'))}${txt(56, 172, `github.com/${p.login}`, 19, c.ink, 600)}</g>`;
  return frame(H, `A sailing boat leaving a small lighthouse island. ${o.signoff}`, c, body);
}
