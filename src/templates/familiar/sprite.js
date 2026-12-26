// Pixel painting for Familiar: soft shapes rasterised onto a coarse grid, shaded in three tones and
// outlined. Every creature here is an ordinary animal drawn from ellipses and strokes for this template.

import { seededRandom } from '../../lib/random';

// --- Shapes: signed distance, negative inside; `size` is roughly how deep the middle is ---

const ellipse = (cx, cy, rx, ry, rot = 0) => {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  return {
    size: Math.min(rx, ry),
    d: (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      return (Math.hypot((dx * cos + dy * sin) / rx, (dy * cos - dx * sin) / ry) - 1) * Math.min(rx, ry);
    },
  };
};
const limb = (x1, y1, x2, y2, r1, r2 = r1) => ({
  size: Math.max(r1, r2),
  d: (x, y) => {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - x1 - vx * t, y - y1 - vy * t) - (r1 + (r2 - r1) * t);
  },
});
const tri = (a, b, c) => {
  const pts = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b];
  return {
    size: 3,
    d: (x, y) => Math.max(...pts.map((p, i) => {
      const q = pts[(i + 1) % 3];
      return ((q[1] - p[1]) * (x - p[0]) - (q[0] - p[0]) * (y - p[1])) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    })),
  };
};

// --- Species ---

// Three tones per material, darkest first.
const CREAM = ['#d8b894', '#f6e3c5', '#fff6e4'];
const SPECIES = {
  fox: { name: 'ember fox', line: '#3b1a1d', coat: ['#a83f22', '#e2682f', '#ff9a55'], pale: CREAM, dark: ['#3a2226', '#553039', '#74454c'], eye: '#241015' },
  otter: { name: 'tide otter', line: '#1d1f33', coat: ['#49495f', '#6f6a80', '#988fa2'], pale: ['#c2b4b4', '#e9ddd5', '#fbf5ee'], dark: ['#30304a', '#46455e', '#5d5a76'], eye: '#141425' },
  fawn: { name: 'moss fawn', line: '#2b2318', coat: ['#86592f', '#b98147', '#dca868'], pale: CREAM, dark: ['#54381f', '#70502f', '#8c6841'], eye: '#1f160d' },
  owl: { name: 'dusk owl', line: '#1e1838', coat: ['#483f7d', '#6c61ae', '#958bd2'], pale: ['#c9bcd8', '#ece4f2', '#ffffff'], dark: ['#322b5c', '#453c79', '#5a5195'], eye: '#171129' },
  tortoise: { name: 'stone tortoise', line: '#1c2a26', coat: ['#5f8a4e', '#8bb665', '#b6d788'], pale: ['#c8c795', '#e6e5b8', '#f8f7d8'], dark: ['#54606a', '#7b8890', '#a5b0b2'], eye: '#142019' },
  moth: { name: 'cloud moth', line: '#2a2440', coat: ['#b7a7cf', '#dccfe8', '#f7f0fb'], pale: ['#d9b7a6', '#f5dccb', '#fff3e8'], dark: ['#7a6a9c', '#9a8abb', '#b9abd3'], eye: '#1d1730' },
};

const BY_LANGUAGE = {
  fox: ['Rust', 'C', 'C++', 'Zig', 'Assembly', 'Swift', 'Objective-C'],
  otter: ['Go', 'TypeScript', 'Dart', 'Docker', 'Dockerfile', 'Crystal'],
  fawn: ['Vue', 'Ruby', 'Elixir', 'Svelte', 'HTML', 'CSS', 'SCSS', 'PHP'],
  owl: ['Python', 'Jupyter Notebook', 'R', 'Julia', 'Haskell', 'Scala', 'OCaml', 'Clojure'],
  tortoise: ['Java', 'C#', 'Kotlin', 'Shell', 'PowerShell', 'Makefile', 'Perl', 'SQL'],
  moth: ['JavaScript', 'Lua', 'Luau', 'MDX', 'Markdown', 'GDScript', 'GLSL'],
};
export function speciesFor(language, login) {
  const found = Object.keys(BY_LANGUAGE).find((k) => BY_LANGUAGE[k].includes(language));
  return found || Object.keys(SPECIES)[Math.floor(seededRandom(`familiar:${language || login}`)() * 6)];
}
export const speciesName = (kind) => SPECIES[kind].name;

/** The parts of a creature, back to front. Feet stand on y = 0 and up is negative. */
function parts(kind) {
  const both = (make, part, mat) => [make(-1), make(1)].map((shape) => ({ shape, part, mat }));
  const p = (shape, part, mat) => ({ shape, part, mat });
  switch (kind) {
    case 'fox':
      return {
        neck: [0, -18, 9], brow: [0, -39], eyes: [-7, 7, -28], nose: [0, -23],
        list: [
          p(limb(8, -5, 21, -8, 4, 7), 'body', 'coat'), p(limb(21, -9, 25, -23, 7, 5.5), 'body', 'coat'), p(limb(25, -25, 23, -31, 5, 1.5), 'body', 'pale'),
          p(ellipse(0, -11, 10, 11), 'body', 'coat'), p(ellipse(8, -6, 6, 6.5), 'body', 'coat'), p(ellipse(0, -12, 5, 8), 'body', 'pale'),
          ...both((s) => limb(s * 4, -8, s * 4.5, -1.8, 2.5), 'body', 'dark'),
          ...both((s) => tri([s * 14.5, -30], [s * 3, -36], [s * 13, -50]), 'head', 'coat'), ...both((s) => tri([s * 12, -34], [s * 6, -36], [s * 11.5, -44]), 'head', 'dark'),
          p(ellipse(0, -28, 14.5, 10.5), 'head', 'coat'), ...both((s) => ellipse(s * 9, -23, 6, 4.5), 'head', 'pale'), p(ellipse(0, -22.5, 6, 4), 'head', 'pale'),
        ],
      };
    case 'otter':
      return {
        neck: [0, -20, 9.5], brow: [0, -38], eyes: [-7, 7, -30], nose: [0, -27],
        list: [
          p(limb(6, -5, 27, -3, 5, 2), 'body', 'coat'), p(ellipse(0, -12, 11, 12), 'body', 'coat'), p(ellipse(0, -11, 7, 9), 'body', 'pale'),
          ...both((s) => ellipse(s * 6, -1.8, 4.5, 2.2), 'body', 'dark'), p(ellipse(0, -11, 4, 3), 'body', 'dark'), ...both((s) => limb(s * 9, -16, s * 3.5, -10, 2.6), 'body', 'coat'),
          ...both((s) => ellipse(s * 12, -35, 3.6, 3.6), 'head', 'dark'), p(ellipse(0, -29, 14.5, 10), 'head', 'coat'), ...both((s) => ellipse(s * 4, -24.5, 5, 4), 'head', 'pale'),
        ],
      };
    case 'fawn':
      return {
        neck: [-6, -24, 5.5], brow: [-7, -44], eyes: [-13, -2, -34], nose: [-8, -29], spots: [[4, -20], [9, -18], [6, -15], [12, -21], [1, -16]],
        list: [
          p(ellipse(17, -21, 3, 4), 'body', 'pale'), ...[-4, 13].map((x) => p(limb(x, -14, x, -1.8, 2.4, 1.8), 'body', 'dark')), ...[1, 9].map((x) => p(limb(x, -14, x + 0.6, -1.8, 2.7, 2), 'body', 'coat')),
          p(ellipse(5, -17, 12, 7.5), 'body', 'coat'), p(ellipse(4, -12, 8, 3), 'body', 'pale'), p(limb(-2, -18, -6, -28, 6, 5), 'body', 'coat'),
          p(limb(0, -39, 8, -47, 3.2, 1.6), 'head', 'coat'), p(limb(-14, -39, -22, -47, 3.2, 1.6), 'head', 'coat'), p(limb(3, -42, 7, -46, 1.2, 0.6), 'head', 'dark'), p(limb(-17, -42, -21, -46, 1.2, 0.6), 'head', 'dark'), p(ellipse(-7, -34, 11, 9), 'head', 'coat'), p(ellipse(-8, -29, 6, 4), 'head', 'pale'),
        ],
      };
    case 'owl':
      return {
        neck: [0, -21, 12], brow: [0, -42], eyes: [-6, 6, -31], beak: [0, -27], wide: true,
        list: [
          ...both((s) => ellipse(s * 5, -1.2, 3.6, 1.8), 'body', 'gold'), p(ellipse(0, -15, 13, 14), 'body', 'coat'), p(ellipse(0, -12, 8, 10), 'body', 'pale'),
          ...both((s) => ellipse(s * 12, -14, 4.6, 11, s * -0.12), 'body', 'dark'),
          ...both((s) => tri([s * 14, -34], [s * 4, -39], [s * 14, -48]), 'head', 'dark'), p(ellipse(0, -31, 14.5, 10.5), 'head', 'coat'), ...both((s) => ellipse(s * 6, -31, 6.6, 6.6), 'head', 'pale'),
        ],
      };
    case 'tortoise':
      return {
        neck: [-13, -11, 5], brow: [-19, -26], eyes: [-23, -14, -18], nose: [-19, -14], plates: true,
        list: [
          p(limb(21, -4, 27, -3, 2.6, 1), 'body', 'coat'), ...[-7, 15].map((x) => p(limb(x, -6, x, -2.4, 4, 3.6), 'body', 'coat')),
          p(ellipse(5, -14, 19, 14.5), 'body', 'dark'), p(limb(-12, -6, 22, -6, 2.6), 'body', 'pale'), ...[-1, 9].map((x) => p(limb(x, -4, x, -2.2, 3.6, 3.4), 'body', 'coat')),
          p(limb(-11, -8, -17, -13, 4), 'body', 'coat'), p(ellipse(-19, -18, 9.5, 8), 'head', 'coat'), p(ellipse(-19, -13.5, 6, 2.6), 'head', 'pale'),
        ],
      };
    default:
      return {
        neck: [0, -23, 6.5], brow: [0, -39], eyes: [-4, 4, -31], wingMarks: true, floats: 5,
        list: [
          ...both((s) => ellipse(s * 13, -13, 9, 8, s * 0.5), 'body', 'pale'), ...both((s) => ellipse(s * 17, -28, 14, 9.5, s * -0.45), 'body', 'coat'),
          ...both((s) => ellipse(s * 18, -29, 4.4, 4.4), 'body', 'dark'), ...both((s) => ellipse(s * 13, -12, 2.8, 2.8), 'body', 'dark'),
          p(ellipse(0, -14, 6, 11), 'body', 'pale'), ...both((s) => limb(s * 3, -36, s * 10, -47, 1, 1.8), 'head', 'dark'), p(ellipse(0, -31, 9, 8), 'head', 'coat'),
        ],
      };
  }
}

const SCALE = [0.8, 0.6, 0.78, 1, 1.08];
const GOLD = ['#b86f1f', '#eda53a', '#ffcf6e'];
const mixHex = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;

/** A canvas of pixels addressed by whole coordinates. */
export function canvas() {
  const px = new Map();
  const key = (x, y) => (y + 512) * 4096 + x + 512;
  return {
    set: (x, y, color) => px.set(key(Math.round(x), Math.round(y)), color),
    get: (x, y) => px.get(key(x, y)),
    has: (x, y) => px.has(key(x, y)),
    /** Merges equal neighbours into rectangles, grouped by colour. */
    svg(s, ox = 0, oy = 0) {
      const rows = new Map();
      for (const [k, color] of px) {
        const y = Math.floor(k / 4096) - 512;
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push([(k % 4096) - 512, color]);
      }
      const out = new Map();
      const open = new Map();
      const close = (r) => out.set(r.color, `${out.get(r.color) || ''}M${ox + r.x * s} ${oy + r.y * s}h${r.w * s}v${r.h * s}h${-r.w * s}z`);
      for (const y of [...rows.keys()].sort((a, b) => a - b)) {
        const runs = [];
        for (const [x, color] of rows.get(y).sort((a, b) => a[0] - b[0])) {
          const last = runs[runs.length - 1];
          if (last && last.color === color && last.x + last.w === x) last.w++;
          else runs.push({ x, y, w: 1, h: 1, color });
        }
        const seen = new Set();
        for (const r of runs) {
          const id = `${r.x},${r.w},${r.color}`;
          const above = open.get(id);
          if (above && above.y + above.h === y) above.h++;
          else {
            if (above) close(above);
            open.set(id, r);
          }
          seen.add(id);
        }
        for (const [id, r] of open) if (!seen.has(id)) (close(r), open.delete(id));
      }
      for (const r of open.values()) close(r);
      return [...out].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('');
    },
  };
}

/**
 * A creature at a growth stage (0 egg, 1 hatchling, 2 young, 3 grown, 4 elder), as two pixel layers so the
 * head can move on its own. mood: 'asleep' | 'calm' | 'happy' | 'thriving'.
 */
export function creature(kind, stage, mood, scarf = '#d9534f') {
  const spec = SPECIES[kind];
  const mats = { ...spec, gold: GOLD, scarf: [mixHex(scarf, '#120c18', 0.34), scarf, mixHex(scarf, '#ffffff', 0.32)] };
  const s = SCALE[stage];
  const body = canvas();
  const head = canvas();

  const paint = (layer, list) => {
    for (let y = -70; y <= 6; y++) {
      for (let x = -46; x <= 46; x++) {
        for (let i = list.length - 1; i >= 0; i--) {
          const { shape, mat } = list[i];
          const d = shape.d(x, y);
          if (d > 0) continue;
          const gx = shape.d(x + 0.6, y) - shape.d(x - 0.6, y);
          const gy = shape.d(x, y + 0.6) - shape.d(x, y - 0.6);
          const len = Math.hypot(gx, gy) || 1;
          const lit = ((gx * -0.45 + gy * -0.9) / len) * Math.max(0, 1 + (d / shape.size) * 0.85);
          layer.set(x, y, mats[mat][lit > 0.42 ? 2 : lit < -0.34 ? 0 : 1]);
          break;
        }
      }
    }
  };
  const outline = (layer) => {
    const edge = [];
    for (let y = -72; y <= 7; y++) for (let x = -48; x <= 48; x++) if (!layer.has(x, y) && (layer.has(x + 1, y) || layer.has(x - 1, y) || layer.has(x, y + 1) || layer.has(x, y - 1))) edge.push([x, y]);
    edge.forEach(([x, y]) => layer.set(x, y, spec.line));
  };

  if (stage === 0) {
    paint(body, [{ shape: { size: 13, d: (x, y) => ellipse(0, -14, 11.5 + Math.min(0, (y + 14) * 0.12), 14).d(x, y) }, mat: 'pale' }]);
    [[-5, -20, 2.4], [4, -14, 3], [-4, -8, 2.2], [3, -23, 1.6], [8, -8, 1.6]].forEach(([cx, cy, r]) => {
      for (let y = -30; y < 0; y++) for (let x = -14; x < 14; x++) if (Math.hypot(x - cx, y - cy) < r && body.has(x, y)) body.set(x, y, spec.coat[1]);
    });
    outline(body);
    return { body, head, top: -30, half: 13, floats: 0 };
  }

  const plan = parts(kind);
  // Young animals have a head that is large for their body, so the head shrinks less.
  const hs = 1 - (1 - s) * 0.72;
  const [nx, ny] = plan.neck;
  const toBody = (sh) => ({ size: sh.size * s, d: (x, y) => sh.d(x / s, y / s) * s });
  const drop = mood === 'asleep' ? 2 : 0;
  const hx = (x) => nx * s + (x - nx) * hs;
  const hy = (y) => ny * s + (y - ny) * hs + drop;
  const toHead = (sh) => ({ size: sh.size * hs, d: (x, y) => sh.d((x - nx * s) / hs + nx, (y - drop - ny * s) / hs + ny) * hs });

  const bodyList = plan.list.filter((q) => q.part === 'body').map((q) => ({ ...q, shape: toBody(q.shape) }));
  if (stage >= 3) {
    const [cx, cy, r] = plan.neck;
    bodyList.push({ shape: toBody(limb(cx + r * 0.5, cy + 2, cx + r * 0.75, cy + 11, 2.2, 2.8)), mat: 'scarf' }, { shape: toBody(ellipse(cx, cy + 1, r + 1, 3.4)), mat: 'scarf' });
  }
  paint(body, bodyList);
  paint(head, plan.list.filter((q) => q.part === 'head').map((q) => ({ ...q, shape: toHead(q.shape) })));

  // Coat details, only where there is coat.
  if (plan.spots) plan.spots.forEach(([x, y]) => [0, 1].forEach((k) => body.has(Math.round(x * s) + k, Math.round(y * s)) && body.set(Math.round(x * s) + k, Math.round(y * s), spec.pale[1])));
  if (plan.plates) {
    for (let y = -30; y < -8; y++) {
      for (let x = -15; x < 26; x++) {
        const row = Math.floor((y + 30) / 7);
        const inX = (((x + row * 6) % 12) + 12) % 12;
        const X = Math.round(x * s);
        const Y = Math.round(y * s);
        if ((inX === 0 || (y + 30) % 7 === 0) && spec.dark.includes(body.get(X, Y))) body.set(X, Y, '#465059');
        else if (inX > 3 && inX < 7 && (y + 30) % 7 === 2 && row % 2 && spec.dark.includes(body.get(X, Y))) body.set(X, Y, spec.coat[1]);
      }
    }
  }
  if (plan.beak) [[0, 0], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => head.set(hx(plan.beak[0]) + dx, hy(plan.beak[1]) + dy, GOLD[dy ? 0 : 1]));
  if (kind === 'owl') [[-3, -14], [3, -14], [0, -10], [-3, -6], [3, -6]].forEach(([x, y]) => [[-1, 0], [0, 1], [1, 0]].forEach(([dx, dy]) => body.has(Math.round(x * s) + dx, Math.round(y * s) + dy) && body.set(x * s + dx, y * s + dy, spec.coat[1])));

  outline(body);
  outline(head);
  // The scarf gets its own outline, because a language's colour can be close to the coat.
  if (stage >= 3) {
    const edge = [];
    const cloth = (x, y) => mats.scarf.includes(body.get(x, y));
    for (let y = -40; y < 0; y++) for (let x = -30; x <= 30; x++) if (body.has(x, y) && !cloth(x, y) && (cloth(x + 1, y) || cloth(x - 1, y) || cloth(x, y + 1) || cloth(x, y - 1))) edge.push([x, y]);
    edge.forEach(([x, y]) => body.set(x, y, spec.line));
  }

  // Face
  const [ex1, ex2, ey] = plan.eyes;
  [ex1, ex2].forEach((e) => {
    const x = Math.round(hx(e));
    const y = Math.round(hy(ey));
    if (mood === 'asleep') [[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0]].forEach(([dx, dy]) => head.set(x + dx, y + dy, spec.eye));
    else if (mood === 'thriving') [[-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1]].forEach(([dx, dy]) => [0, 1].forEach((k) => head.set(x + dx, y + dy + k, spec.eye)));
    else {
      const w = plan.wide ? 2 : 1;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -w; dx <= w; dx++) if (!(plan.wide && Math.abs(dx) === 2 && Math.abs(dy) === 2)) head.set(x + dx, y + dy, spec.eye);
      head.set(x - w + (plan.wide ? 1 : 0), y - 1, '#ffffff');
      if (plan.wide) head.set(x, y - 1, '#ffffff');
    }
  });
  if (plan.nose) {
    const x = Math.round(hx(plan.nose[0]));
    const y = Math.round(hy(plan.nose[1]));
    if (kind !== 'tortoise') [-1, 0, 1].forEach((dx) => head.set(x + dx, y - 1, spec.eye)), head.set(x, y, spec.eye);
    if (mood !== 'asleep' && mood !== 'calm') [[-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]].forEach(([dx, dy]) => head.set(x + dx, y + dy, spec.line));
    else [-1, 0, 1].forEach((dx) => head.set(x + dx, y + 2, spec.line));
  }
  if (mood === 'happy' || mood === 'thriving') [ex1 - 3.5, ex2 + 3.5].forEach((e) => [0, 1].forEach((k) => head.has(Math.round(hx(e)) + k, Math.round(hy(ey + 5))) && head.set(hx(e) + k, hy(ey + 5), '#f08a8a')));

  // An elder wears a wreath of leaves.
  if (stage === 4) {
    const [bx, by] = plan.brow;
    const wide = kind === 'moth' ? 7 : kind === 'tortoise' ? 8 : 11;
    for (let i = -wide; i <= wide; i += 3) {
      const x = Math.round(hx(bx + i));
      const y = Math.round(hy(by + 1) + (i / wide) ** 2 * 4);
      const berry = (i + wide) % 9 === 0;
      [[0, 0], [1, 0], [0, -1], [1, -1], [2, -1], [1, -2], [-1, 0]].forEach(([dx, dy], k) => head.set(x + dx, y + dy, berry && k < 4 ? '#e5636b' : k > 3 ? '#8fd06a' : '#4d9a4f'));
    }
  }
  return { body, head, top: hy(plan.brow[1]) - 10, half: 28 * s, floats: plan.floats || 0 };
}
