// Block Party's drawing kit: isometric blocks with studs, the blocky figures, and lettering built from bricks.
// All original. Nothing here belongs to, or is copied from, any game platform.

import { MONO, REDUCED, escapeXml } from '../common';

export const r = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const light = (c, t = 0.2) => mix(c, '#ffffff', t);
export const dark = (c, t = 0.3) => mix(c, '#000000', t);
export const rnd = (i) => {
  const x = Math.sin(i * 91.7 + 3.1) * 43758.5;
  return x - Math.floor(x);
};
const SANS = "'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
export const POP = 'cubic-bezier(.34,1.5,.64,1)';

export const THEMES = {
  dark: { bg: '#0b0a0d', bg2: '#2a0f16', ink: '#f4ecdf', dim: '#b1a89f', mute: '#8d929c', title: '#f4ecdf', red: '#e0222d', gold: '#f0bd4b', goldText: '#f0bd4b', plate: '#2f2e39', stage: '#b5161f', box: '#1f1e26', screen: '#09080b', panel: '#17151b', line: '#37323b', beam: 0.42, side: 0.5 },
  light: { bg: '#f6efe3', bg2: '#fbdcc0', ink: '#1a1518', dim: '#5d5450', mute: '#7a7f8a', title: '#2a2228', red: '#d81e29', gold: '#e6a824', goldText: '#80560a', plate: '#8fbf6a', stage: '#c81a24', box: '#2a2830', screen: '#141217', panel: '#fffaf1', line: '#dccfbd', beam: 0, side: 0.42 },
};

// ---------- isometric kit ----------
export function iso(cx, top, a, id) {
  const P = (x, y, z = 0) => [r(cx + (x - y) * a), r(top + ((x + y) * a) / 2 - z * a)];
  const poly = (pts, fill, extra = '') => `<path d="M${pts.map((p) => p.join(' ')).join('L')}Z" fill="${fill}"${extra}/>`;
  const box = (x, y, z, w, d, h, c, o = {}) => {
    const X = x + w;
    const Y = y + d;
    const Z = z + h;
    const seam = (f) => ` stroke="${f}" stroke-width=".6" stroke-linejoin="round"`;
    const t = light(c, 0.18);
    const rr = dark(c, 0.3);
    let s =
      poly([P(x, Y, z), P(X, Y, z), P(X, Y, Z), P(x, Y, Z)], c, seam(c)) +
      poly([P(X, Y, z), P(X, y, z), P(X, y, Z), P(X, Y, Z)], rr, seam(rr)) +
      poly([P(x, y, Z), P(X, y, Z), P(X, Y, Z), P(x, Y, Z)], t, seam(t));
    if (o.studs) s += `<g transform="translate(0 ${r(-Z * a)})">${poly([P(x, y), P(X, y), P(X, Y), P(x, Y)], `url(#${id}-studs)`)}</g>`;
    return s;
  };
  const defs = `<pattern id="${id}-studs" x="${r(cx)}" y="${r(top)}" width="${2 * a}" height="${a}" patternUnits="userSpaceOnUse">${[
    [0, a / 2],
    [2 * a, a / 2],
    [a, 0],
    [a, a],
  ]
    .map(
      ([x, y]) =>
        `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(a * 0.4)}" ry="${r(a * 0.2)}" fill="#000" opacity=".3"/><ellipse cx="${r(x)}" cy="${r(y - a * 0.16)}" rx="${r(a * 0.4)}" ry="${r(a * 0.2)}" fill="#fff" opacity=".2"/>`
    )
    .join('')}</pattern>`;
  // Local drawing planes: a left-facing wall (u right, v down) and a top surface.
  const onY = (x, Y, Z, s) => {
    const [px, py] = P(x, Y, Z);
    return `<g transform="matrix(${a} ${a / 2} 0 ${a} ${px} ${py})">${s}</g>`;
  };
  const onTop = (x, y, Z, s) => {
    const [px, py] = P(x, y, Z);
    return `<g transform="matrix(${a} ${a / 2} ${-a} ${a / 2} ${px} ${py})">${s}</g>`;
  };
  return { P, box, defs, onY, onTop };
}

// An original figure: chunky head, short legs, mitten arms. k scales it.
export function figure(I, x, y, z, k, o) {
  const b = (dx, dy, dz, w, d, h, c) => I.box(x + dx * k, y + dy * k, z + dz * k, w * k, d * k, h * k, c);
  const skin = o.skin || '#d9a06f';
  const legs = o.legs || '#22242e';
  const sleeve = o.sleeve || o.top;
  const arm = (dx, up) =>
    up
      ? b(dx, 0.1, 2.1, 0.6, 0.75, 1.6, sleeve) + b(dx, 0.1, 3.7, 0.6, 0.75, 1.1, skin)
      : b(dx, 0.1, 1.15, 0.6, 0.75, 0.6, skin) + b(dx, 0.1, 1.75, 0.6, 0.75, 0.95, sleeve);
  let s = arm(o.armL ? -0.8 : -0.62, o.armL);
  s += b(0, 0.1, 0, 0.92, 0.8, 1.15, legs) + b(0.98, 0.1, 0, 0.92, 0.8, 1.15, legs);
  if (o.shoes) s += b(0, 0.1, 0, 0.92, 1, 0.3, o.shoes) + b(0.98, 0.1, 0, 0.92, 1, 0.3, o.shoes);
  s += b(0, 0, 1.15, 1.9, 1, 1.55, o.top);
  if (o.front && o.chest) s += I.onY(x, y + k, z + 2.7 * k, o.chest(k));
  const H = 1.6;
  const hx = 0.15;
  if (o.long) s += b(hx - 0.1, -0.34, 2.1, H + 0.2, 0.5, 2.1, o.hair);
  s += b(hx, -0.2, 2.7, H, 1.4, 1.4, skin);
  if (o.front) s += I.onY(x + hx * k, y + 1.2 * k, z + 4.1 * k, o.face ? o.face(k) : faceDots(k));
  if (o.hair) {
    s += o.front
      ? b(hx - 0.06, -0.26, 3.75, H + 0.12, 1.0, 0.62, o.hair) + (o.long ? b(hx + H - 0.02, -0.26, 2.5, 0.16, 0.75, 1.4, o.hair) : '') + (o.quiff ? b(hx - 0.06, 0.5, 4.02, H + 0.12, 0.85, 0.62, light(o.hair, 0.06)) : '')
      : b(hx - 0.06, -0.26, 3.25, H + 0.12, 1.52, 1.02, o.hair);
  }
  if (o.cap) s += b(hx - 0.08, -0.28, 3.9, H + 0.16, 1.56, 0.55, o.cap) + (o.front ? b(hx - 0.08, 1.28, 3.9, H + 0.16, 0.28, 0.14, dark(o.cap, 0.15)) : '');
  if (o.phones) s += b(hx - 0.2, 0.35, 4.28, H + 0.4, 0.4, 0.18, o.phones) + b(hx + H, 0.2, 3.05, 0.2, 0.7, 0.7, o.phones);
  s += o.mic
    ? b(1.92, 0.1, 1.7, 0.6, 1.1, 0.6, sleeve) + b(1.6, 0.95, 1.75, 0.6, 0.6, 0.7, skin) + b(1.5, 1.05, 2.45, 0.3, 0.3, 0.25, '#17161b') + b(1.42, 0.98, 2.68, 0.46, 0.46, 0.42, '#c9ccd3')
    : arm(o.armR ? 2.05 : 1.92, o.armR);
  return s;
}
const faceDots = (k) =>
  `<g transform="scale(${k})"><rect x=".32" y=".5" width=".24" height=".36" fill="#17141a"/><rect x="1.04" y=".5" width=".24" height=".36" fill="#17141a"/><path d="M.44 .98h.14v.12h.44v-.12h.14v.24h-.72z" fill="#17141a"/></g>`;

const GLASSES = '<path d="M.2 .4h.54v.1h-.54zM.86 .4h.54v.1h-.54z" fill="#1c1512"/><path d="M.14 .56h.6v.42h-.6zM.86 .56h.6v.42h-.6zM.74 .66h.12" fill="#fff" fill-opacity=".4" stroke="#1c1512" stroke-width=".09"/><rect x=".38" y=".68" width=".15" height=".2" fill="#1c1512"/><rect x="1.07" y=".68" width=".15" height=".2" fill="#1c1512"/>';
const EYES = '<rect x=".32" y=".5" width=".24" height=".36" fill="#17141a"/><rect x="1.04" y=".5" width=".24" height=".36" fill="#17141a"/>';
const GOATEE = '<path d="M.5 1.09h.6v.09h-.6zM.62 1.27h.36v.13h-.36z" fill="#1c1512"/>';
const SMILE = '<path d="M.5 1.1h.12v.1h.36v-.1h.12v.2h-.6z" fill="#17141a"/>';

// The host's look, from the template's options. Toy yellow is the neutral default, so the art never guesses
// what someone looks like.
export const LOOKS = {
  skin: { yellow: ['Toy yellow', '#f2c14e'], light: ['Light', '#f1c9a0'], tan: ['Tan', '#d9a06f'], brown: ['Brown', '#a86f45'], dark: ['Dark', '#6f4630'] },
  hair: { cap: ['Cap'], quiff: ['Quiff'], short: ['Short'], long: ['Long'], none: ['None'] },
  face: { plain: ['Plain'], glasses: ['Glasses'], beard: ['Goatee'], both: ['Glasses and goatee'] },
  outfit: { red: ['Red', '#e0222d'], blue: ['Blue', '#2f6fe0'], green: ['Green', '#2fa36b'], purple: ['Purple', '#8a56d8'], orange: ['Orange', '#ef7a31'], vest: ['White vest and chain', '#f4ecdf'] },
};
const pick = (group, key) => LOOKS[group][key] || Object.values(LOOKS[group])[0];

export function hostLook(o = {}) {
  const skin = pick('skin', o.skin)[1];
  const top = pick('outfit', o.outfit)[1];
  const vest = o.outfit === 'vest';
  const face = LOOKS.face[o.face] ? o.face : 'plain';
  const style = LOOKS.hair[o.hair] ? o.hair : 'cap';
  return {
    front: true,
    skin,
    top,
    sleeve: vest ? skin : top,
    legs: '#2b2a36',
    shoes: vest || o.outfit !== 'red' ? '#e0222d' : '#f4ecdf',
    hair: ['quiff', 'short', 'long'].includes(style) ? '#1c1512' : null,
    quiff: style === 'quiff',
    long: style === 'long',
    cap: style === 'cap' || !style ? (o.outfit === 'blue' ? '#e0222d' : '#2f6fe0') : null,
    face: (k) => `<g transform="scale(${k})">${face === 'glasses' || face === 'both' ? GLASSES : EYES}${face === 'beard' || face === 'both' ? GOATEE : SMILE}</g>`,
    chest: vest
      ? (k) => `<g transform="scale(${k})"><path d="M.45 0h1v.28h-1z" fill="${skin}"/><path d="M.45 0L.95 .72L1.45 0" fill="none" stroke="#d99a1c" stroke-width=".11"/><path d="M.8 .6h.3v.32h-.3z" fill="#d99a1c"/></g>`
      : null,
  };
}

// ---------- brick type ----------
export const GLYPHS = Object.fromEntries(
  'A01110100011000111111100011000110001|B11110100011000111110100011000111110|C01111100001000010000100001000001111|D11110100011000110001100011000111110|E11111100001000011110100001000011111|F11111100001000011110100001000010000|G01111100001000010011100011000101111|H10001100011000111111100011000110001|I11111001000010000100001000010011111|J00111000100001000010000101001001100|K10001100101010011000101001001010001|L10000100001000010000100001000011111|M10001110111010110101100011000110001|N10001110011010110011100011000110001|O01110100011000110001100011000101110|P11110100011000111110100001000010000|Q01110100011000110001101011001001101|R11110100011000111110101001001010001|S01111100001000001110000010000111110|T11111001000010000100001000010000100|U10001100011000110001100011000101110|V10001100011000110001100010101000100|W10001100011000110101101011101110001|X10001100010101000100010101000110001|Y10001100010101000100001000010000100|Z11111000010001000100010001000011111|001110100011001110101100110001011100|100100011000010000100001000010001110|201110100010000100010001000100011111|311110000010000101110000010000111110|400010001100101010010111110001000010|511111100001111000001000011000101110|601110100001000011110100011000101110|711111000010001000100010000100001000|801110100011000101110100011000101110|901110100011000101111000010000101110|.00000000000000000000000000110001100|-00000000000000001110000000000000000|_00000000000000000000000000000011111'
    .split('|')
    .map((g) => [g[0], g.slice(1).match(/.{5}/g)])
);

// Each row of each letter is one brick course; courses drop in from the bottom up. Long names drop letter
// by letter instead, which keeps the file and the number of moving parts down.
export function brickWord(word, x0, y0, c, color, T, delay, whole) {
  const e = r(c * 0.5);
  const top = light(color, 0.3);
  const side = mix(color, T.bg, T.side);
  const f = r(c - (c > 8 ? 0.8 : 0.4));
  const cr = r(c * 0.21);
  let out = '';
  [...word].forEach((ch, li) => {
    const g = GLYPHS[ch];
    if (!g) return;
    const x = x0 + li * c * 6;
    let letter = '';
    for (let row = 6; row >= 0; row--) {
      let sides = '';
      let tops = '';
      let faces = '';
      let studs = '';
      for (let col = 0; col < 5; col++) {
        if (g[row][col] !== '1') continue;
        const X = r(x + col * c);
        const Y = r(y0 + row * c);
        if (g[row][col + 1] !== '1') sides += `M${r(X + c)} ${Y}l${e} ${-e}v${c}l${-e} ${e}z`;
        if (!g[row - 1] || g[row - 1][col] !== '1') tops += `M${X} ${Y}l${e} ${-e}h${c}l${-e} ${e}z`;
        faces += `M${X} ${Y}h${f}v${f}h${-f}z`;
        if (c > 8) studs += `M${r(X + c * 0.28)} ${r(Y + c * 0.48)}a${cr} ${cr} 0 1 1 ${r(cr * 2)} 0a${cr} ${cr} 0 1 1 ${r(-cr * 2)} 0z`;
      }
      if (!faces) continue;
      const course = `<path d="${sides}" fill="${side}"/><path d="${tops}" fill="${top}"/><path d="${faces}" fill="${color}"/>${studs ? `<path d="${studs}" fill="${top}" opacity=".6"/>` : ''}`;
      if (whole) letter += course;
      else out += at('brick', delay + li * 0.055 + (6 - row) * 0.075, course);
    }
    if (whole && letter) out += at('brick', delay + li * 0.03, letter);
  });
  return out;
}
export const svg = (w, h, label, css, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(label)}"><style>text{font-family:${SANS}}.m{font-family:${MONO}}${css}${REDUCED}</style>${body}</svg>`;
export const text = (x, y, s, size, fill, w = 700, extra = '') => `<text x="${r(x)}" y="${r(y)}" font-size="${size}" font-weight="${w}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;
export const at = (cls, d, s) => `<g class="${cls}" style="animation-delay:${r2(d)}s">${s}</g>`;

export const CROWD = ['#2f6fe0', '#f0bd4b', '#2fa36b', '#e0222d', '#8a56d8', '#f4ecdf', '#ef7a31', '#23a6b8'];
export const SKINS = ['#d9a06f', '#8b5a3c', '#f1c9a0', '#6f4630', '#c68a5a'];

