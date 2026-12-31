// Draws every animation with the rig, checks each frame against the sprite rules, and writes src/sprites/max.js.
// Usage: node tools/rig/bake.mjs [--check] [--module=./anims/air.mjs] (both only check, nothing is written)
import fs from 'node:fs';
import { W, H, OX, OY, IX } from './raster.mjs';
import { drawMax } from './body.mjs';

import '../../src/sprites/sprites.js';
const unknown = process.argv.slice(2).find(a => a !== '--check' && !a.startsWith('--module=')); if (unknown) { console.log(`Unknown option ${unknown}. Usage: node tools/rig/bake.mjs [--check] [--module=./anims/air.mjs]`); process.exit(2); }
const { encode } = globalThis.MAXGAME.spriteTools, only = (process.argv.find(a => a.startsWith('--module=')) || '').slice(9), checkOnly = !!only || process.argv.includes('--check');
const { ANIMS } = await import(new URL(only || './anims.mjs', import.meta.url));
const NAMES = globalThis.MAXGAME.palette.COLORS.map(c => c[0]);
const problems = [], notes = [], frames = [], seen = new Map(), anims = {};
const HEADFILL = new Map();

function components(cv, use) {
  const lab = new Int32Array(W * H), sizes = []; let n = 0;
  for (let s = 0; s < W * H; s++) if (use(s) && !lab[s]) {
    n++; let c = 0; const st = [s]; lab[s] = n;
    while (st.length) { const i = st.pop(); c++; const x = i % W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (j < 0 || j >= W * H || x + dx < 0 || x + dx >= W) continue; if (use(j) && !lab[j]) { lab[j] = n; st.push(j); } } }
    sizes.push(c);
  }
  return sizes;
}

function check(tag, a, i, cv, flip, ceiling) {
  const bad = m => problems.push(`${tag}[${i}]${flip ? ' L' : ' R'}: ${m}`);
  for (const w of cv.warn || []) bad(w);
  const solid = s => cv.kind[s] >= 1 && cv.kind[s] <= 3, comp = components(cv, solid).sort((p, q) => q - p);
  const allowed = (a.frames[i].loose ?? a.loose ?? 1); if (comp.length > allowed) bad(`${comp.length} separate pieces (${comp.join(',')}), expected ${allowed}`);
  let low = -999, high = 999, l = 999, r = -999, holes = 0;
  for (let s = 0; s < W * H; s++) if (solid(s)) {
    const x = s % W, y = s / W | 0, Y = (ceiling ? -1 : 1) * (y - OY); low = Math.max(low, Y); high = Math.min(high, Y); l = Math.min(l, x - OX); r = Math.max(r, x - OX);
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) bad('touches the canvas edge');
    if (cv.kind[s] === 1 && !a.noSeal) for (const n of [1, -1, W, -W]) if (!cv.kind[s + n]) holes++;
  }
  if (holes) bad(`${holes} body pixels without an outline`);
  const g = a.frames[i].ground ?? a.ground ?? true;
  if (g && low !== 0) bad(`feet at ${low}, ground is 0`); if (!g && a.maxLow !== undefined && low > a.maxLow) bad(`reaches ${low} below the anchor`);
  // lone pixels: a fill pixel whose color family appears nowhere around it
  let lone = 0; for (let s = W + 1; s < W * H - W - 1; s++) if (cv.kind[s] === 1 && cv.mat[s] !== 'face') { const f = NAMES[cv.idx[s]][0]; let same = 0; for (const n of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (cv.idx[s + n] && NAMES[cv.idx[s + n]][0] === f) same++; if (!same) lone++; }
  if (lone > 2) bad(`${lone} lone pixels`);
  return { l, r, high, low };
}

for (const [name, a] of Object.entries(ANIMS)) for (const ceiling of a.ceilingToo ? [false, true] : [false]) {
  const key = ceiling ? name + '_ceiling' : name, out = { label: ceiling ? a.label + ' (ceiling)' : a.label, group: ceiling ? 'ceiling' : a.group, note: ceiling ? '' : a.note || '', R: [], L: [], box: a.box || null };
  if (ceiling) { out.ceiling = true; out.power = 'gravity'; }
  if (a.frames.some(p => p.box)) out.boxes = a.frames.map(p => p.box || a.box); // some frames bring their own hitbox
  for (const k of ['power', 'loop', 'seq', 'speed', 'hold', 'ground', 'floor', 'roof', 't', 'props']) if (a[k] !== undefined && !(ceiling && k === 'power')) out[k] = a[k];
  if (a.t && a.t.length !== a.frames.length) problems.push(`${key}: ${a.t.length} timings for ${a.frames.length} frames`);
  for (const flip of [false, true]) a.frames.forEach((p, i) => {
    const cv = drawMax(p, { flip, ceiling }); const e = check(key, a, i, cv, flip, ceiling);
    if (a.box) { // the hitbox has to sit on his body: inside the drawing, mostly filled, and not beside him
      const [b0, by, bw, bh] = p.box || a.box, bx = flip ? -b0 : b0, x0 = Math.round(bx - bw / 2), hit = m => notes.push(`${key}[${i}]${flip ? ' L' : ' R'}: hitbox ${m}`); let full = 0, sum = 0, n = 0, fx0 = 99, fx1 = -99;
      const own = new Set([1, 2, 3, 4, 5, 6, 9, 10]); // sleeves, legs, shirt, head, feet: not the pillow, props or effects
      for (let y = -88; y < 20; y++) for (let x = -60; x < 60; x++) { const s = ((ceiling ? -y : y) + OY) * W + x + OX; if (!(cv.kind[s] >= 1 && cv.kind[s] <= 3 && own.has(cv.own[s]))) continue; if ([4, 5].includes(cv.own[s])) { sum += x; n++; } fx0 = Math.min(fx0, x); fx1 = Math.max(fx1, x); if (x >= x0 && x < x0 + bw && y <= by && y > by - bh) full++; }
      if (n && full / (bw * bh) < 0.62) hit(`only ${Math.round(full / bw / bh * 100)}% filled by his body`);
      if (n && Math.abs(sum / n + 0.5 - bx) > 4.5) hit(`is ${(bx - sum / n - 0.5).toFixed(1)} px beside his body`);
    }
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let s = 0; s < W * H; s++) if (cv.idx[s]) { const x = s % W, y = s / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = cv.idx[(y + y0) * W + x + x0];
    const f = [w, h, OX - x0, ceiling ? OY - y0 : OY - y0 + 1, encode(px)], sig = f.join('|'); if (!seen.has(sig)) { seen.set(sig, frames.length); frames.push(f); }
    out[flip ? 'L' : 'R'].push(seen.get(sig));
  });
  anims[key] = out;
}
// planted feet must travel backwards exactly as fast as the body moves forward
for (const [name, a] of Object.entries(ANIMS)) if (a.plant) for (const [leg, list] of Object.entries(a.plant)) for (let q = 1; q < list.length; q++) {
  const p0 = a.frames[list[q - 1]][leg].to, p1 = a.frames[list[q]][leg].to, want = -(a.speed * (a.hold || 6)); const got = Math.round(p1[0]) - Math.round(p0[0]);
  if (Math.abs(got - want) > 0.76) problems.push(`${name}: ${leg} slides between frame ${list[q - 1]} and ${list[q]} (moves ${got}, should be ${want.toFixed(2)})`);
}
console.log(`${Object.keys(anims).length} animations, ${Object.values(anims).reduce((s, a) => s + a.R.length, 0)} frames, ${frames.length} unique drawings`);
notes.forEach(n => console.log('note: ' + n)); problems.forEach(p => console.log('PROBLEM ' + p)); if (!problems.length) console.log('all sprite checks passed');
if (!checkOnly) {
  const js = `/* MAX: LOST IN DREAMS - Max's sprite sheet as pixel data. Made by tools/rig/bake.mjs; change the drawings there.\n * frame = [width, height, anchor x, anchor y, pixels]. The anchor sits between the feet on the ground line. */\n(function (root) {\n  'use strict';\n  const G = root.MAXGAME = root.MAXGAME || {};\n  G.sprites = G.sprites || {};\n  G.sprites.max = {\n    anims: {\n${Object.entries(anims).map(([k, v]) => `      ${k}: ${JSON.stringify(v)}`).join(',\n')}\n    },\n    frames: [\n${frames.map(f => '      ' + JSON.stringify(f)).join(',\n')}\n    ]\n  };\n})(typeof globalThis !== 'undefined' ? globalThis : window);\n`;
  fs.writeFileSync(new URL('../../src/sprites/max.js', import.meta.url), js); console.log(`src/sprites/max.js ${(js.length / 1024).toFixed(0)} KB`);
}
process.exitCode = problems.length ? 1 : 0;
