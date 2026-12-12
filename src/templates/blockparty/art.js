// Block Party — artwork. A repository as a place in a blocky world: the hero builds its name out of bricks
// beside a scene, the features and install steps become game objects, and the crowd waves at the end.
// Two scenes share everything else: `concert` (a street party) and `world` (a tower to climb).

import { clamp, compact, fitAttrs, fitSize, textWidth, wrap } from '../common';
import { CROWD, POP, SKINS, THEMES, at, brickWord, dark, figure, hostLook, iso, light, r, r2, rnd, svg, text } from './kit';

const EASE = 'cubic-bezier(.16,1,.3,1)';
const MAX_ROWS = 8;

/** Cuts text to a width in px, with an ellipsis. */
function cut(s, size, max, kind = 'sansBold') {
  if (textWidth(s, size, kind) <= max) return s;
  const chars = [...s];
  while (chars.length > 1 && textWidth(chars.join('') + '…', size, kind) > max) chars.pop();
  return chars.join('').trimEnd() + '…';
}

// ---------------------------------------------------------------------------
// The name, as lines of bricks
// ---------------------------------------------------------------------------

/** Splits a repo name into 1–4 lines so the letters come out as large as they can. */
export function nameLines(name) {
  const words = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .flatMap((w) => w.toUpperCase().match(/.{1,18}/g));
  if (!words.length) return [name.toUpperCase().slice(0, 18)];
  const cell = (lines) => Math.min(22, 540 / (Math.max(...lines.map((l) => l.length)) * 6), 400 / (lines.length * 8.9 - 1.9));
  let best = null;
  // Narrow columns first; a wider one only wins if its letters are clearly bigger.
  for (let max = 3; max <= 40; max++) {
    const lines = [];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if (last && `${last} ${w}`.length <= max) lines[lines.length - 1] = `${last} ${w}`;
      else lines.push(w);
    }
    if (lines.length > 4) continue;
    if (!best || cell(lines) > cell(best) * 1.02) best = lines;
  }
  if (best) return best;
  // Dozens of short words: run them together into four even lines.
  const all = words.join(' ');
  const size = Math.ceil(all.length / 4);
  return all.match(new RegExp(`.{1,${size}}`, 'g')).map((l) => l.trim());
}

function title(project, T, y0, y1) {
  const lines = nameLines(project.name);
  const longest = Math.max(...lines.map((l) => l.length));
  // The narrowest wrap that takes no extra line, so the last line isn't a lone word.
  const widest = wrap(project.tagline, 54, 3);
  let tag = widest;
  for (let max = 53; max >= 28 && tag.length > 1; max--) {
    const next = wrap(project.tagline, max, 4);
    if (next.length > widest.length || widest.at(-1).endsWith('…')) break;
    tag = next;
  }
  const tagH = tag.length ? 22 + tag.length * 27 : 0;
  const room = y1 - y0 - tagH;
  const c = Math.floor(Math.min(22, 540 / (longest * 6), room / (lines.length * 8.9 - 1.9)) * 2) / 2 || 1;
  const gap = c * 8.9;
  const h = (lines.length - 1) * gap + 7 * c;
  const top = r(y0 + (y1 - y0 - h - tagH) / 2);
  const letters = lines.join('').length;
  let out = '';
  lines.forEach((l, i) => {
    out += brickWord(l, 56, r(top + i * gap), c, lines.length > 1 && i % 2 ? T.mute : T.title, T, 1 + Math.min(i * 0.32, 0.9), letters > 24);
  });
  // A red brick full stop
  const x = r(56 + lines.at(-1).length * 6 * c);
  const y = r(top + (lines.length - 1) * gap + 5 * c);
  const e = r(c / 2);
  out += at('fall', 2.6, `<path d="M${r(x + 2 * c)} ${y}l${e} ${-e}v${2 * c}l${-e} ${e}z" fill="${dark(T.red, 0.4)}"/><path d="M${x} ${y}l${e} ${-e}h${2 * c}l${-e} ${e}z" fill="${light(T.red, 0.3)}"/><path d="M${x} ${y}h${2 * c}v${2 * c}h${-2 * c}z" fill="${T.red}"/>`);
  tag.forEach((l, i) => {
    out += at('rise', 2.7 + i * 0.1, text(56, top + h + 42 + i * 27, l, 20, T.dim, 500, fitAttrs(l, 20, 540, 'sans')));
  });
  return out;
}

// ---------------------------------------------------------------------------
// Hero scenes. Both stand on the same 20 × 20 plate.
// ---------------------------------------------------------------------------

const person = (i) => ({
  top: CROWD[(i * 3 + 1) % CROWD.length],
  skin: SKINS[i % 5],
  hair: i % 3 ? ['', '#1c1512', '#5b3420'][i % 3] : null,
  cap: i % 3 ? null : CROWD[(i + 4) % 8],
  legs: i % 2 ? '#3a4470' : '#3a3844',
  armL: i % 4 !== 1,
  armR: i % 4 !== 2,
});

const byDepth = (p, q) => p[0] + p[1] - q[0] - q[1];

function nameTag(I, x, y, z, label, T) {
  const [nx, ny] = I.P(x, y, z);
  const shown = cut(label, 14, 190);
  const w = textWidth(shown, 14, 'sansBold') + 46;
  const left = clamp(nx - w / 2, 620, 1184 - w);
  return `<rect x="${r(left)}" y="${r(ny - 24)}" width="${r(w)}" height="26" rx="6" fill="#0b0a0d" stroke="${T.gold}" stroke-width="1.5"/><path d="M${r(nx - 6)} ${r(ny + 2)}h12l-6 7z" fill="${T.gold}"/><path d="M${r(left + 10)} ${r(ny - 6)}v-9l4.5 4 4.5-6 4.5 6 4.5-4v9z" fill="${T.gold}"/>${text(left + 35, ny - 6, shown, 14, '#f4ecdf', 800)}`;
}

const spawnPad = (I, x, y, T) =>
  I.onTop(x, y, 0, `<rect width="4" height="4" fill="${T.red}"/><rect x=".35" y=".35" width="3.3" height="3.3" fill="#f7efe2"/><path d="M2 .8L3.2 2H2.5V3.2H1.5V2H.8z" fill="${T.red}"/>`);

function concert(I, T, project, host) {
  let b = '';
  if (T.beam) {
    const beam = (x, l, w, id) => {
      const [px, py] = I.P(x, 1, 6);
      return `<path d="M${r(px - 8)} ${py}L${r(px + l)} -10h${w}L${r(px + 8)} ${py}z" fill="url(#${id})"/>`;
    };
    b += at('fade', 3.1, `<g opacity="${T.beam}">${beam(4, -190, 90, 'beamr')}${beam(7, -70, 80, 'beam')}${beam(12, -60, 100, 'beamr')}${beam(16, 20, 90, 'beam')}</g>`);
  }
  b += at('rise', 0.9, I.box(0, 0, -1.3, 20, 20, 1.3, T.plate, { studs: true }));
  b += at('fade', 1.6, spawnPad(I, 8.5, 15, T));
  b += at('fall', 1.15, I.box(3.2, 1, 0, 14.1, 7, 1.5, T.stage, { studs: true }) + I.onY(3.2, 8, 1.5, Array.from({ length: 14 }, (_, i) => `<rect x="${r(i + 0.3)}" y=".5" width=".5" height=".5" fill="${T.gold}"/>`).join('')));

  const bars = Array.from({ length: 13 }, (_, i) => {
    const h = 1.8 + 4.4 * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.9 + 0.7))) * (0.7 + rnd(i) * 0.3);
    return `<g class="eq" style="animation-delay:${r(-rnd(i + 5) * 1.3)}s">${Array.from({ length: Math.round(h / 0.62) }, (_, j) => `<rect x="${r2(0.75 + i * 0.98)}" y="${r2(8.5 - j * 0.62)}" width=".74" height=".46" fill="${j > 7 ? '#f4ecdf' : j > 4 ? T.gold : T.red}"/>`).join('')}</g>`;
  }).join('');
  b += at('fall', 1.35, I.box(3.2, 1, 1.5, 14.1, 0.8, 9.6, T.box) + I.onY(3.2, 1.8, 11.1, `<rect x=".35" y=".35" width="13.4" height="8.9" fill="${T.screen}"/><g class="fade" style="animation-delay:2.9s">${bars}</g>`));

  const speaker = (x, y) =>
    [0, 4]
      .map((z) => I.box(x, y, z, 2.6, 2.6, 3.95, T.box, { studs: z === 4 }) + I.onY(x, y + 2.6, z + 3.95, `<circle cx="1.3" cy="2.45" r="1.02" fill="#45424f"/><circle cx="1.3" cy="2.45" r=".72" fill="#0d0c10"/><circle cx="1.3" cy="2.45" r=".3" fill="${T.red}"/><circle cx="1.3" cy=".75" r=".42" fill="#45424f"/><circle cx="1.3" cy=".75" r=".2" fill="${T.gold}"/>`))
      .join('');
  b += at('fall', 1.5, speaker(0.3, 3));
  const initials = ((project.owner.match(/[a-z\d]/gi) || []).slice(0, 2).join('') || 'DJ').toUpperCase();
  b += at(
    'fall',
    1.65,
    I.box(5.2, 2.9, 1.5, 5.6, 2.2, 2.5, '#2b2933') +
      I.onTop(5.2, 2.9, 4, [1.45, 4.15].map((x) => `<circle cx="${x}" cy="1.1" r=".95" fill="#0b0a0d"/><circle cx="${x}" cy="1.1" r=".62" fill="none" stroke="#4a4752" stroke-width=".07"/><circle cx="${x}" cy="1.1" r=".32" fill="${T.red}"/>`).join('') + `<rect x="2.55" y=".4" width=".5" height="1.4" fill="${T.gold}"/>`) +
      I.onY(5.2, 5.1, 4, `<text x="2.8" y="2.02" font-size="2.2" font-weight="900" fill="#f4ecdf" text-anchor="middle">${initials}</text>`)
  );
  b += at('fall', 2.75, figure(I, 12.2, 5.1, 1.5, 1.62, { ...host, armL: true, mic: true }));
  b += at('fall', 1.6, speaker(17.4, 3));
  b += at('pop', 3.15, nameTag(I, 13.6, 5.6, 12.6, `@${project.owner}`, T));

  const spots = [[1.2, 11.4], [4.2, 10.6], [7.4, 11.2], [10.6, 10.5], [14, 10.9], [17, 10.4], [2.6, 14.6], [5.6, 14], [13.8, 14.3], [16.8, 13.8], [1.2, 17.6], [4.6, 17.4], [14.2, 17.6], [17.4, 17], [8, 13.2], [0.4, 14.4], [7.6, 18.2]].sort(byDepth);
  spots.forEach(([x, y], i) => {
    b += at('pop', 2 + i * 0.06, `<g class="hop" style="animation-delay:${r2(-(i % 4) * 0.165)}s">${figure(I, x, y, 0, 0.92, { ...person(i), phones: i % 5 === 2 ? T.gold : null })}</g>`);
  });
  return b;
}

function world(I, T, project, host, theme) {
  const grass = theme === 'light' ? T.plate : '#3f6b45';
  const leaf = theme === 'light' ? '#4f9a54' : '#2f7a46';
  const coin = (x, y, z, i) => {
    const [cx, cy] = I.P(x, y, z);
    return at('pop', 2.5 + i * 0.07, `<g class="coin" style="animation-delay:${r(-i * 0.35)}s"><path d="M${r(cx - 7)} ${r(cy - 10)}h14v4h4v12h-4v4h-14v-4h-4v-12h4z" fill="${dark(T.gold, 0.3)}"/><path d="M${r(cx - 9)} ${r(cy - 10)}h14v4h4v12h-4v4h-14v-4h-4v-12h4z" fill="${T.gold}"/><path d="M${r(cx - 4)} ${r(cy - 5)}h4v10h-4z" fill="${light(T.gold, 0.55)}"/></g>`);
  };
  const tree = (x, y, h, d) =>
    at('pop', d, I.box(x + 0.9, y + 0.9, 0, 0.8, 0.8, h, '#7a5236') + I.box(x, y, h, 2.6, 2.6, 1.7, leaf) + I.box(x + 0.5, y + 0.5, h + 1.7, 1.6, 1.6, 1.2, light(leaf, 0.12), { studs: true }));
  const cloud = (x, y, d) => at('fade', d, `<path d="M${x} ${y}h92v-16h-18v-16h-40v10h-20v10h-14z" fill="${theme === 'light' ? '#ffffff' : '#2b2732'}" opacity=".8"/>`);

  let b = cloud(664, 178, 1) + cloud(884, 78, 1.2);
  b += at('rise', 0.9, I.box(0, 0, -1.3, 20, 20, 1.3, '#8a6242') + I.box(0, 0, 0, 20, 20, 0.5, grass, { studs: true }));
  // A river across the plate, and a plank bridge
  b += at('fade', 1.4, I.onTop(0, 11, 0.5, '<rect width="20" height="2.6" fill="#2f86d6"/><path d="M1 .7h3v.25h-3zM8 1.6h2.4v.25h-2.4zM15 .9h3.4v.25h-3.4zM12.4 2h1.6v.25h-1.6z" fill="#fff" opacity=".55"/>'));
  b += tree(0.8, 1, 2.2, 1.3) + tree(0.6, 6.2, 1.6, 1.4);

  // The tower: one platform per turn, climbing to the flag
  const steps = [
    [2.4, 8.2, 0.5, '#2f6fe0'],
    [4.6, 4.8, 1.9, '#2fa36b'],
    [5.4, 1.2, 3.3, '#8a56d8'],
    [9, 0.8, 4.7, '#ef7a31'],
    [12.6, 1.2, 6.1, '#23a6b8'],
    [15, 3.6, 7.5, T.red],
  ];
  const draw = steps.map(([x, y, z, c], i) => [x + y, at('fall', 1.3 + i * 0.13, I.box(x + 1.1, y + 1.1, 0.5, 0.8, 0.8, z, dark(c, 0.35)) + I.box(x, y, z, 3, 3, 0.9, c, { studs: true }))]);
  draw.sort((p, q) => p[0] - q[0]).forEach(([, s]) => (b += s));
  [[3.9, 9.7, 3], [6.1, 6.3, 4.4], [6.9, 2.7, 5.8], [10.5, 2.3, 7.2], [14.1, 2.7, 8.6]].forEach(([x, y, z], i) => (b += coin(x, y, z, i)));
  const [fx, fy] = I.P(15.4, 6.3, 8.4);
  b += at('pop', 2.6, `<path d="M${r(fx - 2)} ${fy}v-84h4v84z" fill="#d9d4cc"/><path d="M${r(fx - 2)} ${r(fy - 84)}h-46v12h10v12h36z" fill="${T.gold}"/>`);
  b += at('fall', 2.75, figure(I, 15.7, 4.4, 8.4, 1.15, { ...host, armL: true, armR: true }));
  b += at('pop', 3.15, nameTag(I, 16.6, 4.9, 14.9, `@${project.owner}`, T));

  b += at('pop', 1.7, I.box(8.4, 10.6, 0.5, 3, 3.4, 0.35, '#b07a4a') + I.onTop(8.4, 10.6, 0.85, '<path d="M0 .8h3v.1h-3zM0 1.7h3v.1h-3zM0 2.6h3v.1h-3z" fill="#000" opacity=".25"/>'));
  const spots = [[1.4, 14.6], [5, 15.2], [9.2, 11.4], [13.4, 15], [16.6, 14.4], [3.2, 17.8], [12.6, 18], [17.2, 17.6]].sort(byDepth);
  b += `<g transform="translate(0 -7)">${at('fade', 1.6, spawnPad(I, 7.6, 15.4, T))}</g>`;
  spots.forEach(([x, y], i) => {
    b += at('pop', 2 + i * 0.07, `<g class="hop" style="animation-delay:${r2(-(i % 4) * 0.165)}s">${figure(I, x, y, x === 9.2 ? 0.85 : 0.5, 0.98, person(i))}</g>`);
  });
  b += tree(17, 9, 1.6, 1.5);
  return b;
}

export function heroSvg(project, theme, o) {
  const T = THEMES[theme];
  const W = 1200;
  const H = 612;
  const isWorld = o.scene === 'world';
  const I = iso(900, 262, 14.5, 'h');
  const css = `
.brick{animation:drop .55s cubic-bezier(.3,1.25,.5,1) backwards}@keyframes drop{from{transform:translateY(-190px);opacity:0}}
.rise{animation:rise .7s ${EASE} backwards}@keyframes rise{from{transform:translateY(46px);opacity:0}}
.fall{animation:fall .6s ${POP} backwards}@keyframes fall{from{transform:translateY(-150px);opacity:0}}
.pop{transform-box:fill-box;transform-origin:50% 100%;animation:pop .45s ${POP} backwards}@keyframes pop{from{transform:scale(0)}}
.fade{animation:fade .6s ease-out backwards}@keyframes fade{from{opacity:0}}
.load{opacity:0;animation:load 1.15s ease-in backwards}@keyframes load{from,82%{opacity:1}}
.bar{transform-origin:450px 0;animation:bar .9s cubic-bezier(.6,0,.3,1) backwards}@keyframes bar{from{transform:scaleX(0)}}
.hop{animation:hop .66s cubic-bezier(.3,0,.5,1) infinite}@keyframes hop{0%,100%{transform:none}45%{transform:translateY(-7px)}}
${
  isWorld
    ? '.coin{animation:coin 2.1s ease-in-out infinite}@keyframes coin{0%,100%{transform:none}50%{transform:translateY(-6px)}}'
    : '.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq 1.32s ease-in-out infinite}@keyframes eq{0%,100%{transform:none}25%{transform:scaleY(.45)}50%{transform:scaleY(.85)}75%{transform:scaleY(.3)}}'
}`;
  const grad = (id, c, op) => `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
  const glow = isWorld ? (theme === 'light' ? '#cfe6f5' : '#14263a') : T.bg2;
  let b = `<defs>${I.defs}<radialGradient id="glow" cx=".74" cy=".5" r=".62"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${T.bg}"/></radialGradient>${isWorld ? '' : grad('beam', T.gold, 0.8) + grad('beamr', T.red, 0.95)}</defs><rect width="${W}" height="${H}" rx="18" fill="url(#glow)"/>`;
  b += isWorld ? world(I, T, project, o.host, theme) : concert(I, T, project, o.host);
  b += title(project, T, 92, 580);

  const path = cut(`${project.owner} / ${project.name}`, 16, 520, 'mono');
  b += at('fade', 2.4, `<path d="M56 40l13-7 13 7-13 7z" fill="${light(T.red, 0.3)}"/><path d="M56 40v14l13 7V47z" fill="${T.red}"/><path d="M82 40v14l-13 7V47z" fill="${dark(T.red, 0.35)}"/>${text(96, 53, path, 16, T.ink, 700, ' class="m"')}`);
  // Only what the repo has: no licence row when there's no licence.
  const rows = [['Stars', compact(project.stars)], ['Forks', compact(project.forks)], ...(project.license ? [['License', project.license]] : [])];
  if (project.ready) {
    const x = isWorld ? 640 : 1012;
    b += at('fade', 2.6, `<rect x="${x}" y="28" width="160" height="${41 + rows.length * 21}" rx="10" fill="${T.panel}" stroke="${T.line}"/>${text(x + 16, 52, 'LEADERBOARD', 12, T.goldText, 800, ' letter-spacing="1.2"')}${rows.map(([k, v], i) => {
      const size = fitSize(v, 80, 14, 11, 'sansBold');
      return text(x + 16, 76 + i * 21, k, 14, T.dim, 500) + text(x + 144, 76 + i * 21, cut(v, size, 80), size, T.ink, 800, ' text-anchor="end"');
    }).join('')}`);
  }
  const joining = cut(`Joining ${project.name}`, 24, 1000);
  b += `<g class="load"><rect width="${W}" height="${H}" rx="18" fill="${T.bg}"/>${text(600, 300, joining, 24, T.ink, 800, ' text-anchor="middle"')}<rect x="450" y="326" width="300" height="12" fill="${T.line}"/><rect class="bar" x="450" y="326" width="300" height="12" fill="${T.red}"/></g>`;
  return svg(W, H, heroAlt(project, o), css, b);
}

export const heroAlt = (project, o) =>
  `${project.name}${project.tagline ? `: ${project.tagline.replace(/[.\s]+$/, '')}` : ''}. The name is built from bricks beside ${
    o.scene === 'world' ? 'a blocky world, where players hop about below a tower of coloured platforms with a flag at the top' : 'a blocky street concert, with a host on stage, an equaliser wall and a jumping crowd'
  }.${project.ready ? ` ${project.stars} ${project.stars === 1 ? 'star' : 'stars'}, ${project.forks} ${project.forks === 1 ? 'fork' : 'forks'}${project.license ? `, ${project.license} license` : ''}.` : ''}`;

// ---------------------------------------------------------------------------
// Features: an album tracklist, or the contents of a backpack
// ---------------------------------------------------------------------------

function sleeve(project, T, o, cy) {
  // A record built from bricks
  const u = 10;
  const R = 15;
  const disc = { a: '', b: '', l: '', g: '' };
  for (let y = -R; y < R; y++) {
    for (let x = -R; x < R; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d > R || d < 1) continue;
      const ang = Math.atan2(y + 0.5, x + 0.5);
      const k = d < 5.2 ? 'l' : Math.abs(ang + 0.8) < 0.22 || Math.abs(ang - 2.34) < 0.22 ? 'g' : Math.floor(d) % 3 ? 'a' : 'b';
      disc[k] += `M${x * u} ${y * u}h${u}v${u}h${-u}z`;
    }
  }
  const sx = 56;
  const S = 300;
  const sy = r(cy - S / 2);
  const I = iso(sx + 158, sy + 214, 15, 't');
  let sun = '';
  for (let y = -7; y < 7; y++) for (let x = -7; x < 7; x++) if (Math.hypot(x + 0.5, y + 0.5) < 7) sun += `M${sx + 150 + x * 14} ${sy + 138 + y * 14}h13v13h-13z`;
  const sky = [60, 96, 44, 120, 78, 52, 110, 66, 90, 40].map((h, i) => `M${sx + i * 30} ${sy + S - 40 - h}h30v${h}h-30z`).join('');
  const badge = project.license ? cut(project.license, 13, 84) : '';
  const bw = badge ? textWidth(badge, 13, 'sansBold') + 18 : 0;
  const name = cut(project.name.replace(/[-_]+/g, ' ').toUpperCase(), 22, S - 44 - bw);
  return `<g class="slide"><g transform="translate(${sx + S + 22} ${cy})"><g class="spin"><path d="${disc.a}" fill="#221f27"/><path d="${disc.b}" fill="#37333e"/><path d="${disc.g}" fill="#69636f"/><path d="${disc.l}" fill="${T.red}"/><path d="M-40 -10h30v20h-30z" fill="#f4ecdf"/><path d="M15 -5h25v10h-25z" fill="${T.gold}"/></g></g></g><g class="sleeve"><defs>${I.defs}<clipPath id="cv"><rect x="${sx}" y="${sy}" width="${S}" height="${S}"/></clipPath></defs><path d="M${sx} ${sy}l9 -9h${S}v${S}l-9 9z" fill="${dark(T.red, 0.5)}"/><rect x="${sx}" y="${sy}" width="${S}" height="${S}" fill="#f0e4cf"/><g clip-path="url(#cv)"><path d="${sun}" fill="${T.red}"/><path d="${sky}" fill="#3a2a2c"/>${I.box(-1, -1, 0, 16, 16, 0.4, '#1c1719', { studs: true })}${figure(I, 0.9, 1.1, 0.4, 2.45, { ...o.host, armL: true, mic: true })}</g>${text(sx + 14, sy + 32, name, 22, '#1c1719', 900)}${badge ? `<rect x="${r(sx + S - 14 - bw)}" y="${sy + 14}" width="${r(bw)}" height="22" fill="#1c1719"/>${text(sx + S - 14 - bw / 2, sy + 30, badge, 13, '#f4ecdf', 800, ' text-anchor="middle"')}` : ''}</g>`;
}

function backpack(T, o, cy, theme) {
  const I = iso(290, cy + 22, 17, 't');
  // The pack, open, with the first few items showing
  const leather = '#b5692f';
  const pack =
    I.box(2.8, -0.4, 0, 4, 3, 3.7, leather) + I.box(3.1, 0, 3.7, 1.3, 1.2, 1.1, CROWD[0]) + I.box(5, -0.2, 3.7, 1.3, 1.2, 1.7, CROWD[2]) + I.box(4.2, 1.1, 3.7, 1.3, 1.1, 0.9, CROWD[1]) + I.box(3.4, 2.6, 0.4, 2.8, 0.7, 1.7, light(leather, 0.14)) + I.onY(3.4, 3.3, 2.1, `<path d="M1.1 .5h.6v.5h-.6z" fill="${T.gold}"/>`) + I.onY(2.8, 2.6, 3.7, `<path d="M0 .35h4v.5H0z" fill="${dark(leather, 0.25)}"/><path d="M1.6 .2h.8v.8h-.8z" fill="${T.gold}"/>`);
  const coin = (x, y, d) => `<g class="spin" style="animation-delay:${d}s"><path d="M${x} ${y}h16v4h4v14h-4v4h-16v-4h-4v-14h4z" fill="${T.gold}"/><path d="M${x + 5} ${y + 5}h5v12h-5z" fill="${light(T.gold, 0.55)}"/></g>`;
  return `<defs>${I.defs}</defs><g class="sleeve">${I.box(-3.6, -3.6, -1.6, 11.4, 11.4, 1.6, theme === 'light' ? T.plate : '#3f6b45', { studs: true })}</g><g class="sleeve" style="animation-delay:.25s">${pack}</g><g class="sleeve" style="animation-delay:.4s">${figure(I, -1.6, 2.6, 0, 1.9, { ...o.host, armL: true })}</g><g class="slide">${coin(96, r(cy - 92), 0)}${coin(470, r(cy - 120), -0.7)}${coin(492, r(cy - 10), -1.3)}</g>`;
}

/** Names drawn in the art; `total` can be more than fit. */
export function featuresSvg(project, names, theme, o) {
  const T = THEMES[theme];
  const W = 1200;
  const isWorld = o.scene === 'world';
  const shown = names.slice(0, names.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS);
  const more = names.length - shown.length;
  const count = shown.length + (more ? 1 : 0);
  const H = Math.max(400, 130 + count * 48);
  const css = `
.row{animation:row .5s ${EASE} backwards}@keyframes row{from{transform:translateX(50px);opacity:0}}
.sleeve{animation:fall .6s ${POP} backwards}@keyframes fall{from{transform:translateY(-120px);opacity:0}}
.slide{animation:slide 1s ${EASE} .7s backwards}@keyframes slide{from{transform:translateX(${isWorld ? -40 : -170}px);opacity:0}}
${
  isWorld
    ? '.spin{animation:spin 2.1s ease-in-out infinite}@keyframes spin{50%{transform:translateY(-8px)}}'
    : '.spin{animation:spin 5s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq 1.1s ease-in-out infinite}@keyframes eq{0%,100%{transform:none}30%{transform:scaleY(.35)}60%{transform:scaleY(.8)}}'
}`;
  const cy = r(H / 2 + 4);
  const X = 596;
  let b = `<rect width="${W}" height="${H}" rx="18" fill="${T.bg}"/>${isWorld ? backpack(T, o, cy, theme) : sleeve(project, T, o, cy)}`;
  b += `<g class="row">${text(X - 14, 66, isWorld ? 'In the backpack' : 'The tracklist', 34, T.ink, 900)}${text(1144, 64, `${names.length} ${names.length === 1 ? 'feature' : 'features'}`, 16, T.dim, 600, ' text-anchor="end"')}</g>`;
  const top = Math.max(96, (H - count * 48) / 2 + 30);
  shown.forEach((f, i) => {
    const y = r(top + i * 48);
    const on = i === 0;
    let lead = on ? `<rect x="${X - 14}" y="${y}" width="576" height="46" fill="${T.stage}"/>` : `<path d="M${X - 14} ${y + 47}h576" stroke="${T.line}"/>`;
    let tail = '';
    if (isWorld) {
      const c = CROWD[i % CROWD.length] === '#f4ecdf' && theme === 'light' ? '#c9b99c' : CROWD[i % CROWD.length];
      const cx = X + 9;
      const t = y + 11;
      const front = on ? '#f4ecdf' : c;
      lead += `<path d="M${cx} ${t}l12 6-12 6-12-6z" fill="${light(front, 0.35)}"/><path d="M${cx - 12} ${t + 6}v12l12 6v-12z" fill="${front}"/><path d="M${cx + 12} ${t + 6}v12l-12 6v-12z" fill="${dark(front, 0.3)}"/>`;
    } else {
      lead += on ? `<path d="M${X + 2} ${y + 14}l15 9-15 9z" fill="#f4ecdf"/>` : text(X, y + 30, String(i + 1).padStart(2, '0'), 15, T.dim, 700, ' class="m"');
      tail = Array.from({ length: 18 }, (_, j) => {
        const h = 4 + Math.round(rnd(i * 31 + j) * 5) * 4;
        return `<rect ${on ? `class="eq" style="animation-delay:${r(-rnd(j) * 1.1)}s" ` : ''}x="${1000 + j * 8}" y="${y + 34 - h}" width="5" height="${h}" fill="${on ? '#f4ecdf' : T.line}"/>`;
      }).join('');
    }
    const room = isWorld ? 490 : 340;
    b += at('row', 0.35 + i * 0.07, lead + text(X + 44, y + 31, cut(f, 20, room), 20, on ? '#ffffff' : T.ink, on ? 800 : 600) + tail);
  });
  if (more) b += at('row', 0.35 + shown.length * 0.07, text(X + 44, top + shown.length * 48 + 31, `and ${more} more`, 18, T.dim, 600));
  return svg(W, H, featuresAlt(names, o), css, b);
}

export const featuresAlt = (names, o) => `The features as ${o.scene === 'world' ? 'items in a backpack' : 'an album tracklist'}: ${names.join(', ')}.`;

// ---------------------------------------------------------------------------
// Install steps: an obstacle course
// ---------------------------------------------------------------------------

export function courseSvg(project, theme, o) {
  const T = THEMES[theme];
  const W = 1200;
  const H = 440;
  const isWorld = o.scene === 'world';
  const stops = [{ title: 'Spawn', detail: 'Start here' }, ...project.steps, { title: 'Play', detail: 'You made it' }];
  const n = stops.length;
  const a = 13;
  const dx = (W - 230) / (n - 1);
  const rise = Math.min(22, 110 / (n - 1));
  const pos = stops.map((_, i) => [115 + i * dx, 222 - i * rise]);
  const start = 1.1;
  const hop = 0.62;
  const last = pos[n - 1];
  // The runner rests on the last platform; the keyframes only hold earlier positions.
  let kf = '';
  for (let i = 0; i < n - 1; i++) {
    const sp = 100 / (n - 1);
    const p0 = i * sp;
    const [x, y] = [pos[i][0] - last[0], pos[i][1] - last[1]];
    const [x1, y1] = [pos[i + 1][0] - last[0], pos[i + 1][1] - last[1]];
    kf += `${r(p0)}%,${r(p0 + sp * 0.24)}%{transform:translate(${r(x)}px,${r(y)}px);animation-timing-function:cubic-bezier(.2,.6,.5,1)}${r(p0 + sp * 0.6)}%{transform:translate(${r((x + x1) / 2)}px,${r(Math.min(y, y1) - 62)}px);animation-timing-function:cubic-bezier(.5,0,.8,.5)}`;
  }
  const css = `
.run{animation:run ${r2((n - 1) * hop)}s linear ${start}s backwards}@keyframes run{${kf}}
.plat{animation:plat .55s ${POP} backwards}@keyframes plat{from{transform:translateY(90px);opacity:0}}
.flag{transform-box:fill-box;transform-origin:0 100%;animation:flag .4s ${POP} backwards}@keyframes flag{from{transform:scaleY(0)}}
.fade{animation:fade .5s ease-out backwards}@keyframes fade{from{opacity:0}}
.lava{animation:lava 3s ease-in-out infinite}@keyframes lava{50%{transform:translateY(5px)}}`;
  const lava = (y, c, s) =>
    `<path class="lava" style="animation-delay:${-s}s" d="M0 ${y}${Array.from({ length: 30 }, (_, i) => {
      const h = 6 + Math.round(rnd(i + s * 40) * 2) * 5;
      return `v${-h}h20v${h}h20`;
    }).join('')}V${H + 10}H0z" fill="${c}"/>`;
  const defs = [];
  let b = `<rect width="${W}" height="${H}" fill="${T.bg}"/>${text(40, 62, isWorld ? 'Reach the flag' : 'Reach the stage', 34, T.ink, 900)}${text(40, 92, 'Every platform is an install step. Don’t touch the red.', 18, T.dim, 500)}`;
  b += lava(414, dark(T.red, 0.35), 1.5);
  stops.forEach((s, i) => {
    const [x, y] = pos[i];
    const end = i === n - 1;
    const I = iso(x, y, a, `c${i}`);
    defs.push(I.defs);
    const col = end ? T.gold : i === 0 ? T.plate : ['#2f6fe0', '#2a8f5e', '#8a56d8', '#c9560f', '#1e7f8e'][(i - 1) % 5];
    const D = 0.1 + i * 0.1;
    const [fx, fy] = I.P(0.6, 4.2);
    b += at('plat', D, I.box(0, 0, -2, 5, 5, 2, col, { studs: true }) + I.onY(0, 5, 0, `<text x=".4" y="1.5" font-size="1.45" font-weight="900" fill="${end || (i === 0 && theme === 'light') ? '#1a1518' : '#fff'}">${i === 0 ? 'GO' : end ? 'WIN' : `0${i}`}</text>`));
    b += at('flag', start + i * hop - 0.05, `<path d="M${r(fx - 2)} ${fy}v-64h4v64z" fill="${T.dim}"/><path d="M${r(fx + 2)} ${r(fy - 64)}h34v10h-8v10h-26z" fill="${end ? T.gold : T.red}"/>`);
    const lines = wrap(s.detail, Math.floor((dx - 14) / 7.8), 2).map((l) => cut(l, 15, dx - 10, 'sans'));
    b += at('fade', D + 0.3, text(x, y + 116, cut(s.title, 20, dx - 8), 20, T.ink, 800, ' text-anchor="middle"') + lines.map((l, j) => text(x, y + 137 + j * 19, l, 15, T.dim, 500, ' text-anchor="middle"')).join(''));
  });
  const I = iso(last[0], last[1], a, 'run');
  b += at('plat', 0.1, `<g class="run">${figure(I, 1.9, 2, 0, 1.2, { ...o.host, armL: true, armR: true })}</g>`) + lava(430, T.red, 0);
  return svg(W, H, courseAlt(project), css, `<defs>${defs.join('')}<clipPath id="r"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs><g clip-path="url(#r)">${b}</g>`);
}

export const courseAlt = (project) => `The install steps as an obstacle course: ${project.steps.map((s) => (s.detail ? `${s.title} (${s.detail})` : s.title)).join(', then ')}.`;

// ---------------------------------------------------------------------------
// Encore
// ---------------------------------------------------------------------------

export function encoreSvg(theme, o) {
  const T = THEMES[theme];
  const W = 1200;
  const H = 360;
  const isWorld = o.scene === 'world';
  const css = `
.pop{transform-box:fill-box;transform-origin:50% 100%;animation:pop .5s ${POP} backwards}@keyframes pop{from{transform:scale(0)}}
.toast{animation:toast .7s ${EASE} 1.2s backwards}@keyframes toast{from{transform:translateY(-130px);opacity:0}}
.star{transform-box:fill-box;transform-origin:50% 50%;animation:star .8s ${POP} 1.6s backwards}@keyframes star{from{transform:rotate(-180deg) scale(0)}}
.hop{animation:hop .72s cubic-bezier(.3,0,.5,1) infinite}@keyframes hop{0%,100%{transform:none}45%{transform:translateY(-8px)}}`;
  const floor = 296;
  const ground = isWorld ? (theme === 'light' ? T.plate : '#3f6b45') : T.stage;
  let b = `<rect width="${W}" height="${H}" fill="${T.bg}"/><path d="M0 ${floor}h${W}v80H0z" fill="${isWorld ? '#8a6242' : ground}"/><path d="M0 ${floor}h${W}v14H0z" fill="${light(ground, 0.22)}"/>`;
  b += isWorld
    ? `<path d="M0 310h${W}v12H0z" fill="${ground}"/>${Array.from({ length: 30 }, (_, i) => `<path d="M${i * 40 + 12} 322h16v${6 + Math.round(rnd(i) * 2) * 4}h-16z" fill="${ground}"/>`).join('')}`
    : Array.from({ length: 40 }, (_, i) => `<rect x="${12 + i * 30}" y="328" width="10" height="10" fill="${T.gold}"/>`).join('');
  for (let i = 0; i < 11; i++) {
    const host = i === 5;
    const k = host ? 2.05 : 1.45;
    const I = iso(96 + i * 100, floor - 5 - 13 * k, 13, `e${i}`);
    const look = host ? { ...o.host, armL: true, ...(isWorld ? { armR: true } : { mic: true }) } : { ...person(i + 2), front: true, legs: '#3a4470', armL: i % 2 === 0, armR: i % 2 === 1 };
    b += at('pop', 0.1 + Math.abs(i - 5) * 0.09, `<g class="hop" style="animation-delay:${r2(-(i % 3) * 0.24)}s">${figure(I, 0, 0, 0, k, look)}</g>`);
  }
  b += `<g class="toast"><rect x="390" y="20" width="420" height="84" rx="12" fill="${T.panel}" stroke="${T.line}"/><path d="M412 52h40v40h-40z" fill="${T.gold}"/><path d="M412 52l8-8h40v40l-8 8V52z" fill="${dark(T.gold, 0.3)}"/><path class="star" d="M432 57l4.4 9.6 10.5 1.2-7.8 7.1 2.1 10.3-9.2-5.2-9.2 5.2 2.1-10.3-7.8-7.1 10.5-1.2z" fill="#1a1518"/>${text(484, 62, 'Badge unlocked', 21, T.ink, 900)}${text(484, 88, cut(o.signoff, 16, 306, 'sans'), 16, T.dim, 500)}</g>`;
  return svg(W, H, encoreAlt(o), css, `<defs><clipPath id="r"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs><g clip-path="url(#r)">${b}</g>`);
}

export const encoreAlt = (o) => `The whole crowd waving goodbye. Badge unlocked: ${o.signoff}`;
