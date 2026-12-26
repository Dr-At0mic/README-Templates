// Liftoff — a launch page for a project repository.
//
// Hero: a long-exposure photograph of a night launch over still water. The rocket is only ever seen as its
// trail, drawn once from the pad to the top of the sky; the light on the water is the same curve, mirrored
// and broken into ripples. The light theme is the same launch at dawn. Flight plan: the install steps on an
// ascent curve, with the repo's real commands below. Payload: the features. End: the view from orbit.
//
// Loops: the cursor and the pad's glow. The rest plays once.

import { seededRandom } from '../../lib/random';
import { commandLines } from '../../lib/project';
import { langColor } from '../adhd/art';
import { MONO, REDUCED, SANS, clamp, compact, escapeXml, fitAttrs, fitSize, r1, wrap } from '../common';

const EASE = 'cubic-bezier(.16,1,.3,1)';
const W = 1200;

const THEMES = {
  dark: {
    sky: [['0', '#04060f'], ['.45', '#0b1430'], ['.74', '#27264f'], ['.9', '#7a3b4c'], ['1', '#e07a3f']],
    water: [['0', '#8a4436'], ['.12', '#33284a'], ['.5', '#0d1531'], ['1', '#050812']],
    ink: '#f6f3ee', soft: '#b9c0d6', land: '#03050c', edge: '#ffab5e', core: '#fff6e2', halo: '#ff7a2f', panel: '#090e1f', card: '#111831', line: '#2a3558', accent: '#ffb066', stars: 0.9,
  },
  light: {
    sky: [['0', '#a9cdea'], ['.5', '#d6e4ec'], ['.8', '#fbe3c6'], ['1', '#ffc48a']],
    water: [['0', '#f5bd8c'], ['.2', '#e2cfc4'], ['.6', '#a9c4d8'], ['1', '#7fa5c2']],
    ink: '#0e1a33', soft: '#37486a', land: '#22304d', edge: '#ff8a3c', core: '#fffdf6', halo: '#ff9a4d', panel: '#f7f5f1', card: '#ffffff', line: '#d9d6cf', accent: '#a84300', stars: 0,
  },
};

const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
const txt = (x, y, s, size, fill, weight = 400, extra = '') => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;

const CSS = `
.in{animation:in .9s ${EASE} backwards}
.fly{animation:fly 3.2s cubic-bezier(.45,.05,.35,1) .5s backwards}
.cur{animation:blink 1.2s steps(1) infinite}
.pad{animation:pad 3.4s ease-in-out infinite}
.pr{animation:print .01s steps(1,start) backwards}
@keyframes in{from{opacity:0;transform:translateY(14px)}}
@keyframes fly{from{stroke-dashoffset:1}}
@keyframes blink{50%{opacity:0}}
@keyframes pad{50%{opacity:.72}}
@keyframes print{from{opacity:0}}`;

const frame = (H, label, defs, body, css = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(label)}">
<style>${CSS}${css}
${REDUCED}</style>
<defs><clipPath id="f"><rect width="${W}" height="${H}" rx="16"/></clipPath>${defs}</defs>
<g clip-path="url(#f)" font-family="${SANS}">${body}</g>
</svg>`;

// A cubic curve as a tapering ribbon, wide where the exhaust is thickest.
function curve([a, b, c, d]) {
  const at = (k) => (t) => {
    const u = 1 - t;
    return u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  };
  return { x: at(0), y: at(1) };
}
function ribbon(points, width, n = 60) {
  const { x, y } = curve(points);
  const left = [];
  const right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const dx = x(Math.min(1, t + 0.01)) - x(Math.max(0, t - 0.01));
    const dy = y(Math.min(1, t + 0.01)) - y(Math.max(0, t - 0.01));
    const l = Math.hypot(dx, dy) || 1;
    const w = width(t) / 2;
    left.push(`${r1(x(t) - (dy / l) * w)} ${r1(y(t) + (dx / l) * w)}`);
    right.unshift(`${r1(x(t) + (dy / l) * w)} ${r1(y(t) - (dx / l) * w)}`);
  }
  return `M${left.join('L')}L${right.join('L')}z`;
}

function sky(H, horizon, c, rand, count) {
  let s = `<rect width="${W}" height="${horizon}" fill="url(#sky)"/>`;
  if (!c.stars) return s;
  const groups = { 0.35: '', 0.6: '', 0.95: '' };
  for (let i = 0; i < count; i++) {
    const y = rand() ** 1.4 * horizon * 0.86;
    const r = rand() < 0.08 ? 1.7 : rand() < 0.4 ? 1.1 : 0.7;
    groups[r > 1.5 ? 0.95 : r > 1 ? 0.6 : 0.35] += `M${r1(rand() * W)} ${r1(y)}h${r1(r)}v${r1(r)}h-${r1(r)}z`;
  }
  return s + Object.entries(groups).map(([o, d]) => `<path d="${d}" fill="#fff" fill-opacity="${o}"/>`).join('');
}

// Low treeline, a service tower and a water tank on the far shore.
function shore(horizon, c, rand, padX) {
  let d = `M0 ${horizon + 2}V${horizon - 9}`;
  let y = 10;
  for (let x = 0; x <= W; x += 7) {
    y = clamp(y + (rand() - 0.5) * 6, 4, 15);
    const near = Math.abs(x - padX) < 60 ? 0.3 : 1;
    d += `L${x} ${r1(horizon - y * near)}`;
  }
  d += `V${horizon + 2}z`;
  const tx = padX + 22;
  const top = horizon - 84;
  let lattice = '';
  for (let i = 0; i < 9; i++) lattice += `M${tx} ${top + 12 + i * 8}l10 8M${tx + 10} ${top + 12 + i * 8}l-10 8`;
  return `<path d="${d}" fill="${c.land}"/><path d="M${tx} ${horizon}V${top + 8}M${tx + 10} ${horizon}V${top + 8}M${tx + 5} ${top + 8}V${top - 12}M${tx - 12} ${top + 26}h14${lattice}" stroke="${c.land}" stroke-width="2" fill="none"/><path d="M${tx - 1} ${top + 6}h12v5h-12z" fill="${c.land}"/><path d="M${padX - 190} ${horizon}v-34m16 34v-34m-8 34v-30" stroke="${c.land}" stroke-width="2"/><ellipse cx="${padX - 182}" cy="${horizon - 40}" rx="15" ry="9" fill="${c.land}"/>`;
}

function reeds(H, c, rand) {
  let d = '';
  for (let i = 0; i < 150; i++) {
    const edge = rand() ** 1.8;
    const x = rand() < 0.5 ? edge * 430 : W - edge * 520;
    const h = 16 + rand() * 46 * (1 - edge * 0.75);
    const lean = (rand() - 0.5) * 26;
    d += `M${r1(x)} ${H}q${r1(lean * 0.2)} ${r1(-h * 0.6)} ${r1(lean)} ${r1(-h)}q${r1(-lean * 0.5)} ${r1(h * 0.4)} ${r1(-lean + 3)} ${r1(h)}z`;
  }
  return `<path d="${d}" fill="${c.land}"/>`;
}

const DEFS = (c, horizon, H, arc) => `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops(c.sky)}</linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">${stops(c.water)}</linearGradient>
<radialGradient id="burst"><stop offset="0" stop-color="${c.core}"/><stop offset=".12" stop-color="${c.edge}" stop-opacity=".95"/><stop offset=".4" stop-color="${c.halo}" stop-opacity=".4"/><stop offset="1" stop-color="${c.halo}" stop-opacity="0"/></radialGradient>
<mask id="draw" maskUnits="userSpaceOnUse" x="0" y="-40" width="${W}" height="${H + 40}"><path class="fly" d="${arc}" pathLength="1" stroke-dasharray="1 1" stroke="#fff" stroke-width="170" fill="none"/></mask>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.sky[0][1]}" stop-opacity=".62"/><stop offset=".62" stop-color="${c.sky[0][1]}" stop-opacity="0"/></linearGradient>`;

export function heroSvg(project, theme, o) {
  const c = THEMES[theme];
  const H = 660;
  const horizon = 492;
  const padX = 748;
  const rand = seededRandom(`liftoff:${project.owner}/${project.name}`);
  const pts = [[padX, horizon - 4], [padX + 4, 250], [880, 96], [1236, 22]];
  const arc = `M${pts[0].join(' ')}C${pts.slice(1).map((p) => p.join(' ')).join(' ')}`;
  const wide = (k) => (t) => k * (1 - t) ** 0.8 + k * 0.16;

  // The trail's light on the water: the mirrored curve, cut into ripples that widen towards the viewer.
  const { x, y } = curve(pts);
  let ripples = '';
  let hot = '';
  for (let yy = horizon + 5; yy < H; yy += 4 + (yy - horizon) * 0.018) {
    const depth = (yy - horizon) / (H - horizon);
    const t = depth * 0.42;
    const cx = x(t) + (rand() - 0.5) * (6 + depth * 34);
    const w = (16 + depth * 58) * (0.45 + rand() * 0.9);
    const seg = `M${r1(cx - w / 2)} ${r1(yy)}q${r1(w / 2)} ${r1(1.5 + depth * 2)} ${r1(w)} 0q${r1(-w / 2)} ${r1(-1.5 - depth * 2)} ${r1(-w)} 0z`;
    ripples += seg;
    if (rand() < 0.72) hot += `M${r1(cx - w / 5)} ${r1(yy)}h${r1(w / 2.5)}v${r1(1 + depth)}h${r1(-w / 2.5)}z`;
  }
  let glints = '';
  for (let i = 0; i < 90; i++) {
    const d = rand();
    glints += `M${r1(rand() * W)} ${r1(horizon + 8 + d * (H - horizon))}h${r1(12 + d * 40)}`;
  }

  const name = project.name;
  const parts = nameLines(name);
  const size = Math.min(...parts.map((l) => fitSize(l, 600, parts.length > 1 ? 82 : 98, 34, 'sansBold')));
  let ty = 96 + size * 0.62;
  let text = '';
  parts.forEach((l, i) => {
    text += `<g class="in" style="animation-delay:${0.15 + i * 0.1}s">${txt(56, ty + i * size * 0.98, l, size, c.ink, 700, ` letter-spacing="${r1(-size * 0.03)}"${fitAttrs(l, size, 620, 'sansBold')}`)}</g>`;
  });
  ty += (parts.length - 1) * size * 0.98 + 46;
  const tag = wrap(project.tagline, 46, 3);
  text += `<g class="in" style="animation-delay:.35s">${tag.map((l, i) => txt(58, ty + i * 31, l, 23, c.ink, 400, fitAttrs(l, 23, 580, 'sans'))).join('')}</g>`;
  ty += tag.length * 31 + 6;

  // The first command. The same text follows under the picture, where it can be copied.
  const shown = o.command.length > 62 ? `${o.command.slice(0, 61)}…` : o.command;
  const boxW = Math.min(640, shown.length * 9.61 + 78);
  text += `<g class="in" style="animation-delay:.55s"><rect x="56" y="${r1(ty)}" width="${r1(boxW)}" height="52" rx="12" fill="${theme === 'dark' ? '#050915' : '#0e1a33'}" fill-opacity=".94" stroke="${c.edge}" stroke-opacity=".6" stroke-width="1.5"/><g font-family="${MONO}">${txt(76, ty + 32, '$', 16, '#ffb066', 700)}${txt(96, ty + 32, shown, 16, '#f6f3ee', 400, fitAttrs(shown, 16, boxW - 70, 'mono'))}</g><rect class="cur" x="${r1(Math.min(56 + boxW - 22, 100 + shown.length * 9.61))}" y="${r1(ty + 16)}" width="9" height="20" fill="#ffb066"/></g>`;

  const stats = [
    project.stars > 0 && { value: compact(project.stars), label: project.stars === 1 ? 'star' : 'stars' },
    project.forks > 0 && { value: compact(project.forks), label: project.forks === 1 ? 'fork' : 'forks' },
    project.license && project.license !== 'Other' && { value: project.license, label: 'license' },
  ].filter(Boolean);
  const inkOnSea = theme === 'dark' ? c : { ink: '#0e1a33', soft: '#24365a' };
  let foot = stats.length
    ? `<text x="56" y="566">${stats.map((v, i) => `<tspan${i ? ' dx="30"' : ''} font-size="23" font-weight="700" fill="${inkOnSea.ink}">${escapeXml(v.value)}</tspan><tspan dx="7" font-size="17" fill="${inkOnSea.soft}">${v.label}</tspan>`).join('')}</text>`
    : '';
  if (o.worksWith.length) {
    const line = `Works with ${o.worksWith.join(', ')}`;
    foot += txt(56, 602, line, 17, inkOnSea.ink, 600, fitAttrs(line, 17, 620, 'sansBold'));
  }

  const body = `${sky(H, horizon, c, rand, 260)}
<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#sea)"/>
<path d="${glints}" stroke="${theme === 'dark' ? '#9fb4ff' : '#ffffff'}" stroke-opacity="${theme === 'dark' ? 0.1 : 0.4}" stroke-width="1.4"/>
<ellipse class="pad" cx="${padX}" cy="${horizon - 4}" rx="330" ry="120" fill="url(#burst)" fill-opacity=".85"/>
<g mask="url(#draw)">${[92, 78, 65, 53, 42, 32, 24].map((k) => `<path d="${ribbon(pts, wide(k), 40)}" fill="${c.halo}" fill-opacity=".075"/>`).join('')}<path d="${ribbon(pts, wide(19))}" fill="${c.edge}" fill-opacity=".8"/><path d="${ribbon(pts, wide(8.5))}" fill="${c.core}"/></g>
${shore(horizon, c, rand, padX)}
<g class="in" style="animation-delay:.9s"><path d="${ripples}" fill="${c.edge}" fill-opacity=".62"/><path d="${hot}" fill="${c.core}" fill-opacity=".9"/></g>
${reeds(H, c, rand)}
<rect width="${W}" height="${horizon}" fill="url(#shade)"/>
${text}<g class="in" style="animation-delay:.75s">${foot}</g>`;
  return frame(H, heroAlt(project, o), DEFS(c, horizon, H, arc), body);
}

export const heroAlt = (project, o) =>
  `${project.name}${project.tagline ? `: ${project.tagline.replace(/[.\s]+$/, '')}` : ''}. A rocket launch drawn like a long-exposure photograph, its trail curving over water. First command: ${o.command}`;

/** Long repo names break at a hyphen, underscore, dot or capital, near the middle. */
function nameLines(name) {
  if (name.length <= 13) return [name];
  let best = null;
  for (let i = 3; i < name.length - 2; i++) {
    const cut = /[-_.]/.test(name[i - 1]) || (/[a-z0-9]/.test(name[i - 1]) && /[A-Z]/.test(name[i]));
    if (cut && (!best || Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2))) best = i;
  }
  return best ? [name.slice(0, best), name.slice(best)] : [name];
}

// ---------------------------------------------------------------------------
// Flight plan
// ---------------------------------------------------------------------------

export function planSvg(project, theme) {
  const c = THEMES[theme];
  const steps = project.steps;
  const cmds = commandLines(project.sections.installation);
  const lines = cmds.slice(0, 6);
  const more = cmds.length - lines.length;
  const boxH = lines.length ? 62 + (lines.length + (more ? 1 : 0)) * 30 : 0;
  const top = 300;
  const H = top + (boxH ? boxH + 36 : 0);
  const n = steps.length;
  const px = (i) => (n === 1 ? 600 : 130 + (i * 860) / (n - 1));
  const alt = (x) => 226 - 158 * Math.sin(((clamp(x, 40, W) - 40) / (W - 40)) * (Math.PI / 2)) ** 1.25;
  let line = '';
  for (let x = 40; x <= W; x += 20) line += `${line ? 'L' : 'M'}${x} ${r1(alt(x))}`;
  let grid = '';
  for (let x = 40; x < W; x += 58) grid += `M${x} 268v${(x - 40) % 290 ? 6 : 12}`;
  const w = Math.min(210, 860 / Math.max(1, n - 1) - 12);
  const nodes = steps
    .map((s, i) => {
      const x = px(i);
      const y = alt(x);
      const title = s.title || `Step ${i + 1}`;
      const below = y < 130;
      const ly = below ? y + 48 : y - 50;
      return `<g class="in" style="animation-delay:${(0.8 + i * 0.35).toFixed(2)}s"><path d="M${r1(x)} ${r1(y)}V262" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="3 6"/><circle cx="${r1(x)}" cy="${r1(y)}" r="17" fill="${c.panel}" stroke="${c.edge}" stroke-width="3"/>${txt(x, y + 6, String(i + 1), 17, c.ink, 700, ' text-anchor="middle"')}${txt(x, ly, title, 20, c.ink, 700, ` text-anchor="middle"${fitAttrs(title, 20, w, 'sansBold')}`)}${s.detail ? txt(x, ly + 22, s.detail, 15.5, c.soft, 400, ` text-anchor="middle"${fitAttrs(s.detail, 15.5, w, 'sans')}`) : ''}</g>`;
    })
    .join('');
  const term = boxH
    ? `<g class="in" style="animation-delay:.5s"><rect x="40" y="${top}" width="1120" height="${boxH}" rx="12" fill="${theme === 'dark' ? '#050915' : '#0e1a33'}"/><g font-family="${MONO}">${lines
        .map((l, i) => {
          const s = l.length > 92 ? `${l.slice(0, 91)}…` : l;
          return `<g class="pr" style="animation-delay:${(1 + i * 0.35).toFixed(2)}s">${txt(66, top + 44 + i * 30, '$', 18, '#ffb066', 700)}${txt(90, top + 44 + i * 30, s, 18, '#f6f3ee', 400, fitAttrs(s, 18, 1040, 'mono'))}</g>`;
        })
        .join('')}${more ? txt(90, top + 44 + lines.length * 30, `and ${more} more below`, 16, '#a9b3cf') : ''}<rect class="cur" x="66" y="${top + boxH - 27}" width="10" height="${17}" fill="#ffb066"/></g></g>`
    : '';
  const body = `<rect width="${W}" height="${H}" fill="${c.panel}"/><path d="${grid}M40 268H1160" stroke="${c.line}" stroke-width="1.5" fill="none"/>
<path d="${line}" pathLength="1" stroke-dasharray="1 1" class="fly" fill="none" stroke="${c.halo}" stroke-opacity=".28" stroke-width="14"/><path d="${line}" pathLength="1" stroke-dasharray="1 1" class="fly" fill="none" stroke="${c.edge}" stroke-width="3.5"/>${nodes}${term}
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.line}" stroke-width="1.5"/>`;
  return frame(H, planAlt(project), '', body);
}

export const planAlt = (project) => `The flight plan for installing: ${project.steps.map((s) => (s.detail ? `${s.title} (${s.detail})` : s.title)).join(', then ')}.`;

// ---------------------------------------------------------------------------
// Payload: the features
// ---------------------------------------------------------------------------

// Original line marks, one per slot: an orbit, a stage stack, a dish and so on. They don't claim to depict
// the feature; they give each card a face.
const MARKS = [
  '<circle r="6"/><ellipse rx="21" ry="8" transform="rotate(-28)"/><circle cx="18" cy="-10" r="2.6" fill="currentColor"/>',
  '<path d="M-8 20V-6Q0-24 8-6V20zM-8 4H8M-8 12l-7 9M8 12l7 9"/>',
  '<path d="M-17-9A20 20 0 0 0 9 17zM-4 4L10-10M-6 13l-6 8M6-18a14 14 0 0 1 12 12"/><circle cx="11" cy="-11" r="2.6" fill="currentColor"/>',
  '<circle r="17"/><path d="M0-17V-22M0 17v5M-17 0h-5M17 0h5M0 0L8-9M0 0v9"/>',
  '<path d="M-20 14Q-14-14 20-18M20-18l-10-2M20-18l-6 8"/><circle cx="-20" cy="14" r="3" fill="currentColor"/>',
  '<path d="M-7-7H7V7H-7zM-22-10h11v20h-11zM11-10h11v20H11zM-16.500-10v20M16.500-10v20M-11 0h4M7 0h4"/>',
  '<path d="M0-20L17-10V10L0 20L-17 10V-10zM-17-10L0 0L17-10M0 0V20"/>',
  '<path d="M-20 8a20 20 0 0 1 40 0M-12 8a12 12 0 0 1 24 0M-4 8a4 4 0 0 1 8 0M-22 16H22"/>',
];

export function payloadSvg(project, items, theme) {
  const c = THEMES[theme];
  const shown = items.slice(0, 8);
  const cols = shown.length === 1 ? 1 : 2;
  const rows = Math.ceil(shown.length / cols);
  const gap = 14;
  const cw = (1120 - gap * (cols - 1)) / cols;
  const tall = shown.some((s) => s.detail);
  const ch = tall ? 112 : 84;
  const H = 80 + rows * ch + (rows - 1) * gap;
  const chars = Math.floor((cw - 128) / 8.7);
  const cards = shown
    .map((s, i) => {
      const last = i === shown.length - 1 && shown.length % cols === 1 && cols > 1;
      const w = last ? 1120 : cw;
      const x = 40 + (i % cols) * (cw + gap);
      const y = 40 + Math.floor(i / cols) * (ch + gap);
      const detail = wrap(s.detail, last ? chars * 2 : chars, 2);
      const ny = y + ch / 2 + 7 - detail.length * 11;
      return `<g class="in" style="animation-delay:${(0.15 + i * 0.09).toFixed(2)}s"><rect x="${x}" y="${y}" width="${r1(w)}" height="${ch}" rx="14" fill="${c.card}" stroke="${c.line}" stroke-width="1.5"/><g transform="translate(${x + 52} ${y + ch / 2})" fill="none" stroke="${c.accent}" color="${c.accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${MARKS[i]}</g>${txt(x + 100, ny, s.name, 21, c.ink, 700, fitAttrs(s.name, 21, w - 122, 'sansBold'))}${detail.map((l, j) => txt(x + 100, ny + 25 + j * 21, l, 16, c.soft, 400, fitAttrs(l, 16, w - 122, 'sans'))).join('')}</g>`;
    })
    .join('');
  return frame(H, payloadAlt(items), '', `<rect width="${W}" height="${H}" fill="${c.panel}"/>${cards}<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.line}" stroke-width="1.5"/>`);
}

export const payloadAlt = (items) => `Features on cards: ${items.slice(0, 8).map((i) => i.name).join(', ')}.`;

// ---------------------------------------------------------------------------
// End: from orbit
// ---------------------------------------------------------------------------

export function orbitSvg(project, theme, o) {
  const c = THEMES[theme];
  const H = 280;
  const dark = theme === 'dark';
  const rand = seededRandom(`orbit:${project.name}`);
  const size = fitSize(o.signoff, 1000, 52, 24, 'sansBold');
  const lang = project.languages[0];
  // City lights on the night side, in soft clusters along the curve.
  let lights = '';
  for (let i = 0; i < 260; i++) {
    const cx = Math.floor(rand() * 9) * 130 + 80;
    const x = cx + (rand() + rand() - 1) * 90;
    const y = 214 + ((x - 600) ** 2) / 5200 + 10 + rand() ** 1.6 * 58;
    if (y < H) lights += `M${r1(x)} ${r1(y)}h1.6v1.2h-1.6z`;
  }
  const body = `${sky(H, H, c, rand, 170)}
${[24, 19, 15, 11, 8, 5, 3].map((k) => `<circle cx="600" cy="2816" r="${2602 + k}" fill="${dark ? '#6f9bff' : '#ffffff'}" fill-opacity=".11"/>`).join('')}<circle cx="600" cy="2816" r="2602" fill="url(#limb)"/>
${dark ? `<path d="${lights}" fill="#ffd08a" fill-opacity=".85"/>` : ''}
<path class="fly" d="M-20 196Q560 60 1220 150" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="${c.edge}" stroke-opacity=".3" stroke-width="9"/><path class="fly" d="M-20 196Q560 60 1220 150" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="${dark ? c.core : c.edge}" stroke-width="2.4"/>
<g class="in" style="animation-delay:.5s">${txt(600, 82, o.signoff, size, c.ink, 700, ` text-anchor="middle" letter-spacing="${r1(-size * 0.02)}"${fitAttrs(o.signoff, size, 1080, 'sansBold')}`)}</g>
<g class="in" style="animation-delay:.8s">${txt(600, 254, `${project.owner}/${project.name}`, 18, dark ? '#f6f3ee' : '#0e1a33', 700, ' text-anchor="middle"')}${lang ? `<rect x="560" y="264" width="80" height="4" rx="2" fill="${langColor(lang.name)}"/>` : ''}</g>`;
  const defs = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${dark ? '<stop offset="0" stop-color="#03050d"/><stop offset="1" stop-color="#0c1738"/>' : stops([['0', '#8fbce0'], ['1', '#e8f1f7']])}</linearGradient><linearGradient id="limb" gradientUnits="userSpaceOnUse" x1="0" y1="212" x2="0" y2="${H}">${dark ? stops([['0', '#2b4f9e'], ['.25', '#0f1d40'], ['1', '#060b1a']]) : stops([['0', '#5f9fd0'], ['.4', '#a7cbe2'], ['1', '#d9e8ee']])}</linearGradient>`;
  return frame(H, `${o.signoff} ${project.owner}/${project.name}, seen from orbit.`, defs, body);
}
