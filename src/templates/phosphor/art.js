// Phosphor — a profile printed by a monochrome terminal.
//
// Hero: the avatar as characters beside a system report of the account. Without an avatar, a sculpted astronaut
// is ray-marched here and printed the same way. Panel: a split terminal, projects on the left and the
// year's months on the right. End: the session closes and the tube fades to a line.
//
// Loops: the cursor and one slow refresh band. Everything else prints once, line by line.

import { PORTRAIT_COLS, PORTRAIT_ROWS, isPortrait } from '../../lib/portrait';
import { langColor } from '../adhd/art';
import { MONO, REDUCED, clamp, escapeXml, featuredRepos, fitAttrs, fmt, formatDate, proNumbers, r1, wrap } from '../common';

// Each tube has a dark screen and a printed-paper version for GitHub's light theme.
const TUBES = {
  green: {
    dark: { bg: '#04110b', glow: '#0c3a24', ink: '#8dffc0', dim: '#3f9c6c', text: '#c9ffe0', rule: '#17442f', hot: '#eafff3' },
    light: { bg: '#f1f7f1', glow: '#ffffff', ink: '#0b6b3c', dim: '#4d7a61', text: '#0c2b1b', rule: '#c4dacb', hot: '#04391e' },
  },
  amber: {
    dark: { bg: '#140b02', glow: '#46280a', ink: '#ffbf5e', dim: '#a87432', text: '#ffe3b8', rule: '#4a3012', hot: '#fff4de' },
    light: { bg: '#faf5ea', glow: '#ffffff', ink: '#8a4b00', dim: '#8a6a3d', text: '#33200a', rule: '#e2d3b6', hot: '#4d2900' },
  },
  ice: {
    dark: { bg: '#050d18', glow: '#10325a', ink: '#8fd3ff', dim: '#4a83ad', text: '#d5eeff', rule: '#173857', hot: '#f2faff' },
    light: { bg: '#f1f6fb', glow: '#ffffff', ink: '#0a5a94', dim: '#4f7390', text: '#0b2437', rule: '#c4d6e5', hot: '#04304f' },
  },
  rose: {
    dark: { bg: '#150711', glow: '#4a1638', ink: '#ff9fd2', dim: '#ab5a86', text: '#ffdcee', rule: '#4a1c38', hot: '#fff2f9' },
    light: { bg: '#fcf3f8', glow: '#ffffff', ink: '#9c1f63', dim: '#8d5b77', text: '#3a0d26', rule: '#ebccdc', hot: '#5a0c37' },
  },
};
export const TUBE_NAMES = Object.keys(TUBES);
const palette = (o, theme) => (TUBES[o.tube] || TUBES.green)[theme];

const W = 1200;
const RAMP = ' .,:;-=+*oO#%8@@';

// ---------------------------------------------------------------------------
// The astronaut drawn when there's no avatar
// ---------------------------------------------------------------------------

const len = (x, y, z) => Math.hypot(x, y, z);
const ellipsoid = (x, y, z, a, b, c) => (len(x / a, y / b, z / c) - 1) * Math.min(a, b, c);
const blend = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};

const torus = (x, y, z, R, r) => Math.hypot(Math.hypot(x, z) - R, y) - r;

// Distance to the astronaut, and which part is nearest: 0 suit, 1 visor, 2 trim.
function figure(x, y, z) {
  const hy = y + 0.27;
  const shell = len(x, hy, z) - 0.63;
  // The visor is a second, wider curve cut into the front of the helmet, with a raised frame.
  const opening = ellipsoid(x, hy + 0.02, z - 0.5, 0.52, 0.4, 0.5);
  const helmet = -blend(-shell, opening + 0.03, 0.03);
  const visor = ellipsoid(x, hy + 0.02, z - 0.13, 0.485, 0.385, 0.46);
  const frame = Math.max(Math.abs(opening) - 0.035, Math.abs(shell) - 0.035);
  const ear = Math.min(...[-1, 1].map((k) => Math.max(Math.hypot(hy, z) - 0.17, Math.abs(x - k * 0.65) - 0.07)));
  const antenna = Math.min(Math.max(Math.hypot(x - 0.69, z) - 0.022, Math.abs(hy + 0.38) - 0.3), len(x - 0.69, hy + 0.7, z) - 0.055);
  const collar = torus(x, y - 0.4, z, 0.42, 0.085);
  const chest = ellipsoid(x, y - 1.13, z + 0.02, 1.0, 0.66, 0.5);
  const pack = Math.max(Math.abs(x) - 0.27, Math.abs(y - 0.8) - 0.13, Math.abs(z - 0.42) - 0.1);
  const suit = Math.min(helmet, blend(chest, collar, 0.05));
  const trim = Math.min(frame, ear, antenna, collar, pack);
  const d = Math.min(suit, visor, trim);
  return [d, d === visor ? 1 : d === trim ? 2 : 0];
}

const figureRows = {};
/** Levels for the printed figure. The background is bare in both themes: black glass, or white paper. */
function sculpt(dark) {
  if (figureRows[dark]) return figureRows[dark];
  const turn = 0.36;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const at = (x, y, z) => figure(x * cos - z * sin, y, x * sin + z * cos);
  const rows = [];
  for (let j = 0; j < PORTRAIT_ROWS; j++) {
    let row = '';
    for (let i = 0; i < PORTRAIT_COLS; i++) {
      const x = ((i + 0.5) / PORTRAIT_COLS - 0.5) * 2;
      const y = ((j + 0.5) / PORTRAIT_ROWS - 0.49) * 2;
      let z = 1.2;
      let hit = -1;
      for (let s = 0; s < 60 && z > -1.2; s++) {
        const [d, part] = at(x, y, z);
        if (d < 0.004) {
          hit = part;
          break;
        }
        z -= d * 0.7;
      }
      let v = dark ? 0 : 1;
      if (hit >= 0) {
        const e = 0.01;
        const [d0] = at(x, y, z);
        const nx = at(x + e, y, z)[0] - d0;
        const ny = at(x, y + e, z)[0] - d0;
        const nz = at(x, y, z + e)[0] - d0;
        const l = len(nx, ny, nz) || 1;
        const key = Math.max(0, (nx * -0.55 + ny * -0.6 + nz * 0.58) / l);
        const rim = Math.max(0, nx / l) ** 4 * 0.45;
        if (hit === 1) {
          // Dark glass: a curved window highlight, a horizon and its glow.
          const u = nx / l;
          const w = ny / l;
          const shine = Math.hypot(u + 0.42, (w + 0.42) * 1.3) < 0.2 || (Math.hypot(u + 0.12, (w + 0.62) * 1.8) < 0.1);
          const ground = w - 0.24 - u * u * 0.35;
          v = shine ? 1 : ground > 0 ? 0.34 + 0.3 * Math.max(0, 1 - ground * 3) : 0.09 + 0.12 * Math.max(0, 1 + ground * 4);
        } else {
          v = (hit === 2 ? 0.3 : 0.2) + key ** 1.2 * 0.78 + rim;
        }
        if (!dark) v = Math.min(0.76, v * 0.92); // keeps the lit side visible on paper
      }
      row += Math.round(clamp(v, dark && hit >= 0 ? 0.08 : 0, 1) * 15).toString(16);
    }
    rows.push(row);
  }
  figureRows[dark] = rows;
  return rows;
}

function portraitSvg(rows, x0, y0, w, lh, dark, c) {
  const cw = w / PORTRAIT_COLS;
  const line = (chars, y, fill, i) =>
    chars.trim()
      ? `<text class="pr" style="animation-delay:${(0.75 + i * 0.032).toFixed(3)}s" x="${x0}" y="${r1(y)}" xml:space="preserve" textLength="${r1(w)}" lengthAdjust="spacing" fill="${fill}">${escapeXml(chars)}</text>`
      : '';
  return `<g font-family="${MONO}" font-size="${r1(cw / 0.6)}" font-weight="700">${rows
    .map((row, i) => {
      const y = y0 + (i + 0.8) * lh;
      // On paper, ink marks the dark parts, so the picture keeps its lights and shadows.
      const levels = [...row].map((d) => (dark ? parseInt(d, 16) : 15 - parseInt(d, 16)));
      const pick = (lo, hi) => levels.map((v) => (v >= lo && v < hi ? RAMP[v] : ' ')).join('');
      return line(pick(0, 6), y, c.dim, i) + line(pick(6, 12), y, c.ink, i) + line(pick(12, 16), y, c.hot, i);
    })
    .join('')}</g>`;
}

// ---------------------------------------------------------------------------
// The screen itself
// ---------------------------------------------------------------------------

const BASE_CSS = `
.pr{animation:print .01s steps(1,start) backwards}
.cur{animation:blink 1.2s steps(1) infinite}
.band{animation:roll 9s linear infinite}
.beam{opacity:0;animation:beam 1.5s linear .7s}
.grow{transform-box:fill-box;transform-origin:left center;animation:grow .7s cubic-bezier(.16,1,.3,1) backwards}
.up{transform-box:fill-box;transform-origin:center bottom;animation:up .6s cubic-bezier(.16,1,.3,1) backwards}
@keyframes print{from{opacity:0}}
@keyframes blink{50%{opacity:0}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes up{from{transform:scaleY(0)}}`;

function screen(H, c, dark, title, label, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(label)}">
<style>${BASE_CSS}
@keyframes roll{from{transform:translateY(-160px)}to{transform:translateY(${H + 160}px)}}
${css}${REDUCED}</style>
<defs><clipPath id="tube"><rect width="${W}" height="${H}" rx="16"/></clipPath>
<radialGradient id="glow" cx=".42" cy=".42" r=".8"><stop offset="0" stop-color="${c.glow}" stop-opacity="${dark ? 0.85 : 1}"/><stop offset="1" stop-color="${c.bg}" stop-opacity="0"/></radialGradient>
<linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ink}" stop-opacity="0"/><stop offset=".8" stop-color="${c.ink}" stop-opacity="${dark ? 0.055 : 0.03}"/><stop offset="1" stop-color="${c.ink}" stop-opacity="0"/></linearGradient>
<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="${dark ? '#000' : c.ink}" fill-opacity="${dark ? 0.26 : 0.035}"/></pattern></defs>
<g clip-path="url(#tube)"><rect width="${W}" height="${H}" fill="${c.bg}"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
<rect width="${W}" height="38" fill="${c.rule}" fill-opacity=".55"/><g font-family="${MONO}" font-size="14"><rect x="24" y="14" width="10" height="10" fill="${c.ink}"/><text x="46" y="24" fill="${c.text}">${escapeXml(title)}</text><g stroke="${c.dim}" stroke-width="1.6" fill="none"><path d="M1106 24h12M1134 14h10v10h-10zM1161 14l10 10M1171 14l-10 10"/></g></g>
${body}
<rect class="band" width="${W}" height="160" y="0" fill="url(#band)" transform="translate(0 -200)"/>
<rect width="${W}" height="${H}" fill="url(#scan)"/></g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.rule}" stroke-width="2"/>
</svg>`;
}

const t = (x, y, s, size, fill, extra = '') => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;

/** A shell prompt whose command types itself. */
function command(x, y, text, c, start, size = 18) {
  const cw = size * 0.6;
  const chars = [...text];
  return `<g font-weight="700">${t(x, y, '$', size, c.dim)}${chars
    .map((ch, i) => (ch === ' ' ? '' : `<text class="pr" style="animation-delay:${(start + i * 0.035).toFixed(3)}s" x="${r1(x + cw * (i + 2))}" y="${y}" font-size="${size}" fill="${c.hot}">${escapeXml(ch)}</text>`))
    .join('')}</g>`;
}

export function heroSvg(p, theme, o) {
  const dark = theme === 'dark';
  const c = palette(o, theme);
  const H = 640;
  const n = proNumbers(p);
  const name = p.name || p.login;
  const own = o.portrait !== 'figure' && isPortrait(p.portrait);
  const rows = own ? p.portrait : sculpt(dark);

  const x = 560;
  const right = 1156;
  const nameSize = clamp(Math.floor((right - x) / (0.6 * Math.max(1, [...name].length))), 24, 46);
  const headline = wrap(p.headline, 58, 2);
  const facts = [
    ['uptime', `${n.years} ${n.years === 1 ? 'year' : 'years'} on GitHub`],
    p.location && ['location', p.location],
    n.languages.length && ['speaks', n.languages.slice(0, 3).map((l) => l.name).join(', ')],
    ['year', `${fmt(n.total)} contributions`],
    ['active', `${fmt(n.active)} of ${n.days.length || 365} days`],
    ['streak', `${n.streak} ${n.streak === 1 ? 'day' : 'days'} at best`],
    ['stars', fmt(n.stars)],
    ['followers', fmt(n.followers)],
  ].filter(Boolean);

  let y = 116 + nameSize * 0.5;
  let body = `<g font-family="${MONO}">${command(44, 78, `fetch ${p.login}`, c, 0.1)}`;
  const at = (i) => `class="pr" style="animation-delay:${(1.05 + i * 0.09).toFixed(2)}s"`;
  body += `<g ${at(0)} font-weight="700">${t(x, y, name, nameSize, c.hot, fitAttrs(name, nameSize, right - x, 'mono'))}</g>`;
  y += 12;
  headline.forEach((l, i) => {
    y += i ? 23 : 22;
    body += `<g ${at(1 + i)}>${t(x, y, l, 16.5, c.text, fitAttrs(l, 16.5, right - x, 'mono'))}</g>`;
  });
  y += 20;
  body += `<rect class="grow" style="animation-delay:1.3s" x="${x}" y="${r1(y)}" width="${right - x}" height="2" fill="${c.dim}"/>`;
  const step = Math.min(31, (478 - y) / facts.length);
  facts.forEach(([k, v], i) => {
    const fy = y + 10 + step * (i + 0.72);
    const kw = k.length * 10.2;
    const vText = v.length > 38 ? `${v.slice(0, 37)}…` : v;
    const vw = vText.length * 10.2;
    body += `<g ${at(3 + i)}>${t(x, fy, k, 17, c.ink, ' font-weight="700"')}<path d="M${r1(x + kw + 12)} ${r1(fy - 5)}H${r1(right - vw - 12)}" stroke="${c.rule}" stroke-width="2" stroke-dasharray="2 8.2"/>${t(right, fy, vText, 17, c.text, ` text-anchor="end"${fitAttrs(vText, 17, 420, 'mono')}`)}</g>`;
  });

  // The year, one bar per week, and the languages as one strip.
  const peak = Math.max(1, ...n.weeks.map((w) => w.total));
  const slot = (right - x) / Math.max(1, n.weeks.length);
  body += n.weeks
    .map((w, i) => {
      const h = w.total ? Math.max(4, (w.total / peak) * 62) : 2;
      return `<rect class="up" style="animation-delay:${(1.9 + i * 0.012).toFixed(3)}s" x="${r1(x + i * slot)}" y="${r1(566 - h)}" width="${r1(slot - 3)}" height="${r1(h)}" fill="${w.total ? (w.total > peak * 0.72 ? c.hot : c.ink) : c.rule}"/>`;
    })
    .join('');
  const shown = n.languages.reduce((s, l) => s + l.share, 0) || 1;
  let lx = x;
  body += n.languages
    .map((l, i) => {
      const w = (l.share / shown) * (right - x);
      const part = `<rect class="grow" style="animation-delay:${(2.3 + i * 0.08).toFixed(2)}s" x="${r1(lx)}" y="582" width="${r1(Math.max(2, w - 4))}" height="12" fill="${langColor(l.name)}"${dark ? '' : ` stroke="${c.text}" stroke-opacity=".25"`}/>`;
      lx += w;
      return part;
    })
    .join('');

  body += portraitSvg(rows, 44, 102, 468, 11.6, dark, c);
  body += `<rect class="beam" x="44" y="98" width="468" height="3" fill="${c.hot}"/>`;
  body += `${t(44, 598, '$', 18, c.dim, ' font-weight="700"')}<rect class="cur" x="66" y="583" width="11" height="19" fill="${c.ink}"/></g>`;

  return screen(H, c, dark, `${p.login}: session`, heroAlt(p, o), `@keyframes beam{from{opacity:.9;transform:translateY(0)}to{opacity:.9;transform:translateY(466px)}}`, body);
}

export const heroAlt = (p, o) => {
  const n = proNumbers(p);
  const own = o.portrait !== 'figure' && isPortrait(p.portrait);
  return `A ${o.tube} terminal for ${p.name || p.login}: ${own ? 'their avatar' : 'a sculpted astronaut'} drawn in text characters beside a system report with ${n.years} years on GitHub, ${fmt(n.total)} contributions on ${fmt(n.active)} active days, a longest streak of ${n.streak} days, ${fmt(n.stars)} stars and ${fmt(n.followers)} followers.`;
};

export function panelSvg(p, theme, o) {
  const dark = theme === 'dark';
  const c = palette(o, theme);
  const n = proNumbers(p);
  const repos = featuredRepos(p).slice(0, 4);
  const H = 470;
  const mid = 660;
  let body = `<g font-family="${MONO}">${command(36, 78, 'ls work/', c, 0.1, 17)}${command(mid + 28, 78, 'history --by month', c, 0.35, 17)}<rect x="${mid}" y="38" width="2" height="${H - 74}" fill="${c.rule}"/>`;
  if (!repos.length) body += t(36, 122, 'Nothing here yet. The first repo goes on this line.', 16, c.dim);
  repos.forEach((r, i) => {
    const y = 122 + i * 80;
    const meta = [r.language, r.stars ? `${fmt(r.stars)} stars` : ''].filter(Boolean).join(' · ');
    body += `<g class="pr" style="animation-delay:${(0.6 + i * 0.16).toFixed(2)}s"><rect x="36" y="${y - 13}" width="6" height="56" fill="${langColor(r.language || 'Markdown')}"/>${t(56, y, `${r.name}/`, 20, c.hot, ` font-weight="700"${fitAttrs(r.name, 20, 330, 'mono')}`)}${t(mid - 26, y, meta, 14.5, c.ink, ' text-anchor="end"')}${wrap(r.description, 60, 2)
      .map((l, j) => t(56, y + 23 + j * 20, l, 14.5, c.text, fitAttrs(l, 14.5, mid - 82, 'mono')))
      .join('')}</g>`;
  });
  const peak = Math.max(1, ...n.months.map((m) => m.total));
  const bx = mid + 86;
  const bw = W - 36 - bx - 62;
  n.months.forEach((m, i) => {
    const y = 104 + i * 27;
    const top = m.total === peak;
    body += `<g class="pr" style="animation-delay:${(0.95 + i * 0.05).toFixed(2)}s">${t(mid + 28, y + 14, m.label.toLowerCase(), 15, top ? c.hot : c.ink, ' font-weight="700"')}${t(W - 36, y + 14, fmt(m.total), 15, top ? c.hot : c.text, ' text-anchor="end"')}</g><rect x="${bx}" y="${y + 2}" width="${bw}" height="14" fill="${c.rule}" fill-opacity=".45"/>${m.total ? `<rect class="grow" style="animation-delay:${(1 + i * 0.05).toFixed(2)}s" x="${bx}" y="${y + 2}" width="${r1(Math.max(3, (m.total / peak) * bw))}" height="14" fill="${top ? c.hot : c.ink}"/>` : ''}`;
  });
  body += `<rect y="${H - 36}" width="${W}" height="36" fill="${c.ink}"/><g font-weight="700">${t(24, H - 13, `[${p.login}]`, 14.5, c.bg)}${t(W - 24, H - 13, n.from ? `${formatDate(n.from)} to ${formatDate(n.to)}` : 'last twelve months', 14.5, c.bg, ' text-anchor="end"')}</g></g>`;
  return screen(H, c, dark, `${p.login}: work | history`, panelAlt(p), '', body);
}

export const panelAlt = (p) => {
  const n = proNumbers(p);
  const repos = featuredRepos(p).slice(0, 4);
  return `A split terminal. ${repos.length ? `Projects: ${repos.map((r) => r.name).join(', ')}. ` : ''}Contributions by month: ${n.months.map((m) => `${m.label} ${fmt(m.total)}`).join(', ')}.`;
};

export function endSvg(p, theme, o) {
  const dark = theme === 'dark';
  const c = palette(o, theme);
  const H = 220;
  const size = clamp(Math.floor(1040 / (0.6 * Math.max(1, [...o.signoff].length))), 20, 40);
  const body = `<g font-family="${MONO}">${command(44, 78, 'exit', c, 0.1)}<g class="pr" style="animation-delay:.6s" font-weight="700">${t(W / 2, 134, o.signoff, size, c.hot, ` text-anchor="middle"${fitAttrs(o.signoff, size, 1080, 'mono')}`)}</g>
<g class="line"><path d="M120 176Q600 169 1080 176Q600 183 120 176z" fill="${c.ink}" fill-opacity=".5"/><path d="M220 176Q600 173 980 176Q600 179 220 176z" fill="${c.hot}"/></g></g>`;
  return screen(H, c, dark, `${p.login}: session closed`, `Session closed. ${o.signoff}`, `.line{transform-origin:600px 176px;animation:tube .8s cubic-bezier(.16,1,.3,1) .8s backwards}@keyframes tube{from{transform:scaleX(0)}}`, body);
}
