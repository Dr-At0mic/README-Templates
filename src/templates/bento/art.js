// Bento — the year as a tray of tiles.
//
// Each tile answers one question and has its own small picture: who, how much, how steady, which days,
// which languages, what now. The tray has no background, so the tiles sit directly on the GitHub page.
//
// Loops: the slow light behind the name and the "now" dot. Everything else settles once.

import { langColor } from '../adhd/art';
import { REDUCED, SANS, clamp, compact, escapeXml, featuredRepos, fitAttrs, fitSize, fmt, formatDate, proNumbers, r1, r2, textWidth, wrap } from '../common';

const W = 1200;
const GAP = 16;
const COL = 288;
const ROW = 184;
const EASE = 'cubic-bezier(.16,1,.3,1)';

const BASE = {
  dark: { tile: '#13151b', edge: '#262a34', ink: '#f4f4f2', soft: '#a7acb8', well: '#1f232c' },
  light: { tile: '#f7f7f5', edge: '#e2e2de', ink: '#16181d', soft: '#5a5f6b', well: '#e6e6e2' },
};
// hi is the accent on a tile; a, b and c light the name tile; on is text over them.
const ACCENTS = {
  sunrise: { dark: { hi: '#ff8a5c', deep: '#2a1424', a: '#ff7a45', b: '#d63a7a', c: '#ffc46b' }, light: { hi: '#c9431a', deep: '#ffe3d1', a: '#ffa36f', b: '#ff8fb0', c: '#ffd992' } },
  lagoon: { dark: { hi: '#4fd6c4', deep: '#06252c', a: '#16b8a6', b: '#2a6df0', c: '#9ff0c8' }, light: { hi: '#0a7568', deep: '#d6f3ee', a: '#7fe0d0', b: '#9cc4ff', c: '#d3f7c9' } },
  orchard: { dark: { hi: '#a5d65a', deep: '#132412', a: '#5fae3c', b: '#c9a227', c: '#e4f07c' }, light: { hi: '#467a12', deep: '#e6f3d3', a: '#b2dd7c', b: '#f3d77a', c: '#eef7a8' } },
  graphite: { dark: { hi: '#e9e7e0', deep: '#1b1d23', a: '#5b616f', b: '#3a3f4a', c: '#a5a9b3' }, light: { hi: '#2b2f38', deep: '#ececea', a: '#c5c8ce', b: '#dcdcd8', c: '#ffffff' } },
};
export const ACCENT_NAMES = Object.keys(ACCENTS);
const themeFor = (o, theme) => ({ ...BASE[theme], ...(ACCENTS[o.accent] || ACCENTS.sunrise)[theme], dark: theme === 'dark' });

const txt = (x, y, s, size, fill, weight = 400, extra = '') => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;
const tight = (size) => ` letter-spacing="${r1(-size * 0.03)}"`;

const CSS = `
.tile{transform-box:fill-box;transform-origin:center;animation:tile .8s ${EASE} backwards}
.grow{transform-box:fill-box;transform-origin:center bottom;animation:grow .8s ${EASE} backwards}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .7s ${EASE} backwards}
.draw{animation:draw 1.6s ${EASE} .5s backwards}
.fade{animation:fade .9s ease-out backwards}
.drift{animation:drift 14s ease-in-out infinite alternate}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-out infinite}
@keyframes tile{from{opacity:0;transform:translateY(22px) scale(.97)}}
@keyframes grow{from{transform:scaleY(0)}}
@keyframes pop{from{transform:scale(0)}}
@keyframes draw{from{stroke-dashoffset:1}}
@keyframes fade{from{opacity:0}}
@keyframes drift{to{transform:translate(-90px,46px)}}
@keyframes pulse{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(3.2)}}`;

const frame = (H, label, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(label)}">
<style>${CSS}
${REDUCED}</style>
<defs>${defs}</defs>
<g font-family="${SANS}">${body}</g>
</svg>`;

/** A tile on the grid. Its content is drawn in the tile's own coordinates and clipped to it. */
function tile(id, col, row, cols, rows, c, delay, draw, fill = c.tile) {
  const x = col * (COL + GAP);
  const y = row * (ROW + GAP);
  const w = cols * COL + (cols - 1) * GAP;
  const h = rows * ROW + (rows - 1) * GAP;
  return `<clipPath id="t-${id}"><rect width="${w}" height="${h}" rx="24"/></clipPath><g transform="translate(${x} ${y})"><g class="tile" style="animation-delay:${delay}s"><g clip-path="url(#t-${id})"><rect width="${w}" height="${h}" fill="${fill}"/>${draw(w, h)}</g><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="23.250" fill="none" stroke="${c.edge}" stroke-width="1.5"/></g></g>`;
}

const lights = (c) =>
  ['a', 'b', 'c'].map((k) => `<radialGradient id="g${k}"><stop offset="0" stop-color="${c[k]}" stop-opacity="${c.dark ? 0.9 : 1}"/><stop offset=".55" stop-color="${c[k]}" stop-opacity="${c.dark ? 0.32 : 0.5}"/><stop offset="1" stop-color="${c[k]}" stop-opacity="0"/></radialGradient>`).join('') +
  `<linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.hi}" stop-opacity="${c.dark ? 0.42 : 0.34}"/><stop offset="1" stop-color="${c.hi}" stop-opacity="0"/></linearGradient>`;

/** A smooth line through points, as cubic segments that never overshoot vertically. */
function smooth(pts) {
  return pts.reduce((d, [x, y], i) => {
    if (!i) return `M${r1(x)} ${r1(y)}`;
    const [px, py] = pts[i - 1];
    const mx = r1((px + x) / 2);
    return `${d}C${mx} ${r1(py)} ${mx} ${r1(y)} ${r1(x)} ${r1(y)}`;
  }, '');
}

// Months as overlapping hills along the foot of the name tile.
function hills(months, w, h, c) {
  const peak = Math.max(1, ...months.map((m) => m.total));
  return [0, 1, 2]
    .map((k) => {
      const pts = [];
      const total = months.length + 1;
      for (let i = -1; i <= total; i++) {
        const m = months[clamp(i + k - 1, 0, months.length - 1)];
        pts.push([(i / (total - 1)) * w, h - 16 - k * 26 * -1 - 60 + k * 6 - ((m?.total || 0) / peak) * (92 - k * 18)]);
      }
      return `<path d="${smooth(pts)}V${h + 4}H${-w}z" fill="${c.dark ? '#0b0b10' : '#ffffff'}" fill-opacity="${c.dark ? 0.3 : 0.42}"/>`;
    })
    .join('');
}

/** Circles sized by share, packed by pushing overlapping ones apart. */
function pack(items, w, h) {
  const area = w * h * 0.6;
  const sum = items.reduce((s, l) => s + Math.max(0.05, l.share), 0) || 1;
  const nodes = items.map((l, i) => ({
    ...l,
    r: Math.min(w / 2, Math.sqrt((Math.max(0.05, l.share) / sum) * area / Math.PI)),
    x: w / 2 + Math.cos(i * 2.4) * i * 22,
    y: h / 2 + Math.sin(i * 2.4) * i * 30,
  }));
  for (let step = 0; step < 400; step++) {
    for (const a of nodes) {
      a.x += (w / 2 - a.x) * 0.012;
      a.y += (h / 2 - a.y) * 0.006;
      for (const b of nodes) {
        if (a === b) continue;
        const dx = b.x - a.x || 0.1;
        const dy = b.y - a.y || 0.1;
        const d = Math.hypot(dx, dy);
        const over = a.r + b.r + 5 - d;
        if (over > 0) {
          a.x -= (dx / d) * over * 0.3;
          a.y -= (dy / d) * over * 0.3;
          b.x += (dx / d) * over * 0.3;
          b.y += (dy / d) * over * 0.3;
        }
      }
      a.x = clamp(a.x, a.r, w - a.r);
      a.y = clamp(a.y, a.r, h - a.r);
    }
  }
  return nodes;
}

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const onColor = (color) => (color.startsWith('#') && luminance(color) < 0.2 ? '#ffffff' : '#101216');

export function heroSvg(p, theme, o) {
  const c = themeFor(o, theme);
  const H = ROW * 4 + GAP * 3;
  const n = proNumbers(p);
  const name = p.name || p.login;
  const pad = 28;
  const title = (s, extra = '') => txt(pad, 42, s, 17, c.soft, 600, extra);

  const who = tile('who', 0, 0, 2, 2, c, 0, (w, h) => {
    const words = name.split(/\s+/);
    let lines = [name];
    if (words.length > 1 && textWidth(name, 60, 'sansBold') > w - pad * 2) {
      const mid = Math.ceil(words.length / 2);
      lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    const size = Math.min(...lines.map((l) => fitSize(l, w - pad * 2, 72, 28, 'sansBold')));
    const head = wrap(p.headline, 44, 3);
    const top = 40 + size * 0.75;
    const where = p.location ? `${p.location}, on GitHub since ${n.since}` : `On GitHub since ${n.since}`;
    return `<g class="drift"><ellipse cx="${w * 0.86}" cy="${h * 0.2}" rx="330" ry="250" fill="url(#ga)"/><ellipse cx="${w * 0.42}" cy="${h * 1.02}" rx="380" ry="230" fill="url(#gb)"/><ellipse cx="${w * 1.02}" cy="${h * 0.86}" rx="240" ry="190" fill="url(#gc)"/></g>${hills(n.months, w, h, c)}
${lines.map((l, i) => txt(pad, top + i * size, l, size, c.ink, 700, tight(size) + fitAttrs(l, size, w - pad * 2, 'sansBold'))).join('')}
${head.map((l, i) => txt(pad, top + (lines.length - 1) * size + 42 + i * 28, l, 21, c.ink, 500, fitAttrs(l, 21, w - pad * 2, 'sans'))).join('')}
${txt(pad, h - 30, where, 17, c.ink, 600, fitAttrs(where, 17, w - pad * 2, 'sansBold'))}`;
  }, c.deep);

  const year = tile('year', 2, 0, 2, 1, c, 0.07, (w, h) => {
    const peak = Math.max(1, ...n.weeks.map((k) => k.total));
    const x0 = 262;
    const pts = n.weeks.map((k, i) => [x0 + (i / Math.max(1, n.weeks.length - 1)) * (w - x0), h - 22 - (k.total / peak) * (h - 62)]);
    const line = smooth(pts);
    const value = n.total >= 100000 ? compact(n.total) : fmt(n.total);
    const size = fitSize(value, 220, 68, 34, 'sansBold');
    return `<path class="fade" style="animation-delay:.9s" d="${n.total ? line : `M${x0} ${h}`}V${h}H${x0}z" fill="url(#fall)"/><path class="draw" d="${line}" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="${c.hi}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${title('Contributions')}${txt(pad - 2, 112, value, size, c.ink, 700, tight(size))}${txt(pad, 148, 'in the last year', 17, c.soft)}`;
  });

  // The whole year as a dial, one tick per day, with the longest streak lit.
  let run = 0;
  let end = -1;
  n.days.forEach((d, i) => {
    run = d.count > 0 ? run + 1 : 0;
    if (run === n.streak && run > 0 && end < 0) end = i;
  });
  const steady = tile('steady', 2, 1, 1, 1, c, 0.14, (w, h) => {
    const cx = w - 88;
    const cy = h / 2;
    const top = Math.max(1, n.best?.count || 1);
    let quiet = '';
    let lit = '';
    n.days.forEach((d, i) => {
      const a = (i / n.days.length) * Math.PI * 2 - Math.PI / 2;
      const r0 = 42;
      const r2x = r0 + 5 + (d.count / top) ** 0.7 * 22;
      const seg = `M${r1(cx + Math.cos(a) * r0)} ${r1(cy + Math.sin(a) * r0)}L${r1(cx + Math.cos(a) * r2x)} ${r1(cy + Math.sin(a) * r2x)}`;
      if (end >= 0 && i <= end && i > end - n.streak) lit += seg;
      else quiet += seg;
    });
    const size = fitSize(String(n.streak), 100, 60, 36, 'sansBold');
    return `<path class="fade" style="animation-delay:.4s" d="${quiet}" stroke="${c.soft}" stroke-opacity=".5" stroke-width="1"/><path class="fade" style="animation-delay:.9s" d="${lit}" stroke="${c.hi}" stroke-width="2"/>${title('Best streak')}${txt(pad - 2, 112, String(n.streak), size, c.ink, 700, tight(size))}${txt(pad, 148, n.streak === 1 ? 'day' : 'days', 17, c.soft)}`;
  });

  const rhythm = tile('rhythm', 3, 1, 1, 1, c, 0.21, (w, h) => {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const top = Math.max(...n.weekdayAvg);
    const best = order.reduce((b, d) => (n.weekdayAvg[d] > n.weekdayAvg[b] ? d : b), 1);
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const slot = (w - pad * 2) / 7;
    return `${title(top ? `Busiest on ${names[best]}s` : 'Week')}${order
      .map((d, i) => {
        const v = top ? n.weekdayAvg[d] / top : 0;
        const bh = Math.max(6, v * 74);
        const x = pad + i * slot;
        return `<rect x="${r1(x)}" y="62" width="${r1(slot - 8)}" height="74" rx="7" fill="${c.well}"/><rect class="grow" style="animation-delay:${r2(0.5 + i * 0.05)}s" x="${r1(x)}" y="${r1(136 - bh)}" width="${r1(slot - 8)}" height="${r1(bh)}" rx="${Math.min(7, r1(bh / 2))}" fill="${d === best && top ? c.hi : c.soft}"/>${txt(x + (slot - 8) / 2, 160, names[d][0], 15, d === best && top ? c.ink : c.soft, 600, ' text-anchor="middle"')}`;
      })
      .join('')}`;
  });

  const speaks = tile('speaks', 0, 2, 1, 2, c, 0.28, (w, h) => {
    if (!n.languages.length) return `${title('Languages')}${txt(pad, 84, 'None measured yet', 18, c.ink, 600)}`;
    const nodes = pack(n.languages, w - 32, h - 76);
    return `${title('Languages')}<g transform="translate(16 60)">${nodes
      .map((l, i) => {
        const color = langColor(l.name);
        const ink = onColor(color);
        const size = clamp(Math.floor((l.r * 1.72) / textWidth(l.name, 1, 'sansBold')), 0, 25);
        const label = size >= 13 ? txt(l.x, l.y + (l.r > 30 ? 0 : 5), l.name, size, ink, 700, ' text-anchor="middle"') : '';
        return `<g class="pop" style="animation-delay:${r2(0.45 + i * 0.08)}s"><circle cx="${r1(l.x)}" cy="${r1(l.y)}" r="${r1(l.r)}" fill="${color}"/>${label}${l.r > 30 || !label ? txt(l.x, l.y + (label ? size * 0.4 + 14 : 6), `${Math.round(l.share * 100)}%`, 15, ink, 600, ' text-anchor="middle"') : ''}</g>`;
      })
      .join('')}</g>`;
  });

  const now = tile('now', 1, 2, 2, 1, c, 0.35, (w) => {
    const plain = String(p.now || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
    if (!plain && n.best) return `${title('Best day')}${txt(pad - 2, 108, `${fmt(n.best.count)} contributions`, 44, c.ink, 700, tight(44))}${txt(pad, 146, formatDate(n.best.date), 18, c.soft)}`;
    const lines = wrap(plain || 'Just getting started.', 48, 3);
    return `<circle class="pulse" cx="${pad + 7}" cy="36" r="7" fill="${c.hi}"/><circle cx="${pad + 7}" cy="36" r="7" fill="${c.hi}"/>${txt(pad + 26, 42, 'Now', 17, c.soft, 600)}${lines.map((l, i) => txt(pad, 82 + i * 31, l, 23, c.ink, 600, fitAttrs(l, 23, w - pad * 2, 'sansBold'))).join('')}`;
  });

  const fans = tile('fans', 3, 2, 1, 1, c, 0.42, (w, h) => {
    const star = (cx, cy, R) => Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? R * 0.46 : R;
      return `${i ? 'L' : 'M'}${r1(cx + Math.cos(a) * r)} ${r1(cy + Math.sin(a) * r)}`;
    }).join('');
    const value = compact(n.stars);
    const size = fitSize(value, 128, 60, 34, 'sansBold');
    return `<path class="pop" style="animation-delay:.6s" d="${star(w - 46, h - 42, 70)}z" fill="${c.hi}" stroke="${c.hi}" stroke-width="16" stroke-linejoin="round"/>${title('Stars earned')}${txt(pad - 2, 112, value, size, c.ink, 700, tight(size))}${txt(pad, 148, `${compact(n.followers)} ${n.followers === 1 ? 'follower' : 'followers'}`, 17, c.soft)}`;
  });

  const map = tile('map', 1, 3, 3, 1, c, 0.49, (w, h) => {
    const top = Math.max(1, n.best?.count || 1);
    const slot = (w - pad * 2 + 4) / Math.max(1, n.weeks.length);
    const cell = Math.min(slot - 4, 13);
    const lead = 16.6;
    const levels = ['', '', '', '', ''];
    let marks = '';
    let last = '';
    n.weeks.forEach((k, i) => {
      const x = pad + i * slot;
      const m = k.start.slice(5, 7);
      if (m !== last) {
        if (last && x < w - 60) marks += txt(x, 38, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1], 14.5, c.soft, 600);
        last = m;
      }
      k.days.forEach((d) => {
        const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
        const lv = d.count ? Math.min(4, 1 + Math.floor((d.count / top) ** 0.75 * 3.99)) : 0;
        levels[lv] += `M${r1(x + 2.5)} ${r1(50 + dow * lead)}h${r1(cell - 5)}a2.500 2.500 0 0 1 2.500 2.500v${r1(cell - 5)}a2.500 2.500 0 0 1-2.500 2.500h${r1(5 - cell)}a2.500 2.500 0 0 1-2.500-2.500v${r1(5 - cell)}a2.500 2.500 0 0 1 2.500-2.500z`;
      });
    });
    return `${marks}${levels.map((d, i) => (d ? `<path class="fade" style="animation-delay:${r2(0.6 + i * 0.12)}s" d="${d.replace(/2\.500/g, '2.5')}" fill="${i ? c.hi : c.well}"${i && i < 4 ? ` fill-opacity="${[0, 0.34, 0.56, 0.78][i]}"` : ''}/>` : '')).join('')}`;
  });

  return frame(H, heroAlt(p), lights(c), who + year + steady + rhythm + speaks + now + fans + map);
}

export const heroAlt = (p) => {
  const n = proNumbers(p);
  return `Tiles about ${p.name || p.login}: ${fmt(n.total)} contributions in the last year on ${fmt(n.active)} active days, a best streak of ${n.streak} days, ${fmt(n.stars)} stars, ${fmt(n.followers)} followers, on GitHub since ${n.since}.${n.languages.length ? ` Languages: ${n.languages.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ')}.` : ''}`;
};

export function panelSvg(p, theme, o) {
  const c = themeFor(o, theme);
  const repos = featuredRepos(p).slice(0, 4);
  const n = proNumbers(p);
  if (!repos.length) {
    return frame(ROW, panelAlt(p), '', tile('none', 0, 0, 4, 1, c, 0, () => `${txt(28, 86, 'First project on its way', 34, c.ink, 700, tight(34))}${txt(28, 122, `On GitHub since ${n.since}.`, 19, c.soft)}`));
  }
  const wide = (i) => repos.length % 2 === 1 && i === repos.length - 1;
  const body = repos
    .map((r, i) =>
      tile(`r${i}`, (i % 2) * 2, Math.floor(i / 2), wide(i) ? 4 : 2, 1, c, i * 0.08, (w, h) => {
        const color = langColor(r.language || 'Markdown');
        const size = fitSize(r.name, w - 200, 32, 19, 'sansBold');
        const meta = [r.language, r.stars ? `${compact(r.stars)} ${r.stars === 1 ? 'star' : 'stars'}` : ''].filter(Boolean).join(', ');
        // The language's colour as a quarter disc in the corner, bigger for more stars.
        const R = 34 + Math.min(1, Math.log10((r.stars || 0) + 1) / 5) * 90;
        return `<circle class="pop" style="animation-delay:${r2(0.3 + i * 0.08)}s" cx="${w}" cy="${h}" r="${r1(R)}" fill="${color}"/>${txt(28, 50, r.name, size, c.ink, 700, ` letter-spacing="-.5"${fitAttrs(r.name, size, w - 60, 'sansBold')}`)}${wrap(r.description, wide(i) ? 100 : 48, 2).map((l, j) => txt(28, 84 + j * 26, l, 18.5, c.soft, 400, fitAttrs(l, 18.5, w - 60, 'sans'))).join('')}${txt(28, h - 24, meta, 17, c.ink, 600)}`;
      })
    )
    .join('');
  const rows = Math.ceil(repos.length / 2);
  return frame(rows * ROW + (rows - 1) * GAP, panelAlt(p), '', body);
}

export const panelAlt = (p) => {
  const repos = featuredRepos(p).slice(0, 4);
  return repos.length ? `Project tiles: ${repos.map((r) => [r.name, r.language, r.stars && `${fmt(r.stars)} stars`].filter(Boolean).join(', ')).join('; ')}.` : 'No projects yet.';
};

export function endSvg(p, theme, o) {
  const c = themeFor(o, theme);
  const n = proNumbers(p);
  const body = tile('end', 0, 0, 4, 1, c, 0, (w, h) => {
    const size = fitSize(o.signoff, w - 80, 56, 24, 'sansBold');
    return `<g class="drift"><ellipse cx="${w * 0.9}" cy="0" rx="420" ry="230" fill="url(#ga)"/><ellipse cx="${w * 0.55}" cy="${h * 1.2}" rx="460" ry="190" fill="url(#gb)"/><ellipse cx="${w * 1.03}" cy="${h}" rx="260" ry="170" fill="url(#gc)"/></g><g transform="translate(0 26)">${hills(n.months, w, h, c)}</g>${txt(38, 88, o.signoff, size, c.ink, 700, tight(size) + fitAttrs(o.signoff, size, w - 80, 'sansBold'))}${txt(40, 126, `github.com/${p.login}`, 20, c.ink, 600)}`;
  }, c.deep);
  return frame(ROW, `${o.signoff} github.com/${p.login}`, lights(c), body);
}
