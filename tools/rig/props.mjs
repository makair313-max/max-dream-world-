// Things Max holds and the pixel effects around him. Same light, same outlines, whole pixels only.
// Props are painted into the figure (they get outlines). Effects (fx*) are laid on after the outline pass.
// All coordinates are pose coordinates: written facing right, y down, y = 0 is the ground row.
import { paint, clean, key, IX, W, H } from './raster.mjs';
const R = d => d * Math.PI / 180;

// ---------------------------------------------------------------- pillow
/** The pillow. (x, y) = its middle, a = angle of its long side in degrees (0 = lying flat, 90 = upright), w/h = size, plump 0..1. */
export function pillow(cv, x, y, a = 0, o = {}) {
  const w = (o.w ?? 15) / 2, h = (o.h ?? 10) / 2, c = Math.cos(R(a)), s = Math.sin(R(a)), m = new Map(), q = Math.ceil(Math.hypot(w, h)) + 1;
  for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) {
    const px = Math.round(x) + i, py = Math.round(y) + j, dx = px - x, dy = py - y, u = (dx * c + dy * s) / w, v = (-dx * s + dy * c) / h;
    const au = Math.abs(u), av = Math.abs(v); if (au > 1.02 || av > 1.02) continue;
    // pinched corners, softly bowed sides
    if (av > 0.86 + 0.16 * au ** 3 || au > 0.9 + 0.12 * av ** 3 || au + av > 1.8) continue;
    const nu = Math.sign(u) * au ** 2.2 * 0.85, nv = Math.sign(v) * av ** 1.7 * 0.9;
    m.set(key(px, py), { nx: nu * c - nv * s, ny: nu * s + nv * c, u, v, s: 9, q: 0 });
  }
  clean(m);
  paint(cv, m, o.id ?? 11, v => (Math.abs(Math.abs(v.u) - 0.66) < 0.95 / (w * 2) + 0.02 ? 'trim' : 'pillow'), { inner: 0, bias: 0.12 });
}

// ---------------------------------------------------------------- effect helpers
/** Put one effect pixel. layer 'back' only fills empty space or older effect pixels, 'front' covers everything. */
export function dot(cv, x, y, name, layer = 'back') {
  const i = cv.at(Math.round(x) * cv.fx, Math.round(y) * cv.fy); if (i < 0) return;
  if (layer === 'back' && cv.kind[i] && cv.kind[i] !== 4) return;
  cv.idx[i] = IX[name]; cv.kind[i] = 4; cv.mat[i] = 'fx';
}
/** Small drawing made of characters. map: char -> color name. plain = never mirror it (letters, clocks). */
export function glyph(cv, rows, x, y, map, layer = 'back', plain = false) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const c = map[r[i]]; if (!c) continue; const dx = i - (w >> 1), dy = j - (h >> 1); dot(cv, x + (plain ? dx * cv.fx : dx), y + (plain ? dy * cv.fy : dy), c, layer); } });
}
export const TONES = { gold: ['Y1', 'Y2', 'Y3', 'Y4'], ice: ['I1', 'I2', 'I3', 'I4'], fire: ['F1', 'F2', 'F3', 'F4'], pink: ['K1', 'K1', 'K2', 'P4'], magic: ['V1', 'V2', 'V3', 'P4'], sky: ['B2', 'B4', 'W3', 'W4'], cloud: ['P1', 'P2', 'P3', 'P4'], green: ['G1', 'G1', 'G2', 'Y4'], cyan: ['I0', 'I1', 'Z1', 'W4'] };

/** Four-point sparkle, size 0-3. */
export function fxSpark(cv, x, y, size = 1, tone = 'gold', layer = 'front') {
  const t = TONES[tone], S = [['3'], ['.2.', '232', '.2.'], ['..1..', '..2..', '12321', '..2..', '..1..'], ['...1...', '...2...', '..232..', '1233321', '..232..', '...2...', '...1...']][size];
  glyph(cv, S, x, y, { 1: t[1], 2: t[2], 3: t[3] }, layer);
}
/** Chunky five-point dream star with outline, size 0 (5 px) or 1 (7 px). */
export function fxStar(cv, x, y, size = 1, layer = 'front') {
  const S = [['..3..', '33333', '.332.', '.3.2.'], ['...o...', '..o3o..', 'oo333oo', 'o33322o', '.o322o.', '.o3o2o.', 'oo...oo']][size];
  glyph(cv, S, x, y, { o: 'Y0', 1: 'Y1', 2: 'Y2', 3: 'Y3' }, layer);
}
/** Sleepy Z, size 0-2. Never mirrored. */
export function fxZ(cv, x, y, size = 1, layer = 'front') {
  const S = [['333', '.3.', '333'], ['3333', '..3.', '.3..', '3333'], ['33333', '...33', '..33.', '.33..', '33333']][size];
  glyph(cv, S, x, y, { 3: 'W3', o: 'B1' }, layer, true);
}
/** Dust or cloud puff, r = radius, life 0..1: it opens up into a ring of bits as it fades. */
export function fxPuff(cv, x, y, r, life = 0, tone = 'cloud', layer = 'back') {
  const t = TONES[tone], hole = life > 0.45 ? (life - 0.45) * 1.7 * r : -1;
  for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) {
    const d = Math.hypot(i, j); if (d > r + 0.2) continue; if (Math.hypot(i - r * 0.15, j - r * 0.1) < hole) continue;
    const l = (-i * 0.6 * cv.fx - j * 0.8 * cv.fy) / (r || 1); dot(cv, x + i, y + j, t[l > 0.35 ? 3 : l > -0.35 ? 2 : 1], layer);
  }
}
/** Tapered curved swoosh. a0 -> a1 in degrees (0 = right, 90 = down); fat at the leading end a1. */
export function fxArc(cv, x, y, r, a0, a1, thick = 4, tone = 'sky', layer = 'front') {
  const t = TONES[tone], lo = Math.min(a0, a1), hi = Math.max(a0, a1), q = Math.ceil(r) + 1;
  for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) {
    const d = Math.hypot(i, j); let a = Math.atan2(j, i) * 180 / Math.PI; while (a < lo) a += 360; if (a > hi) continue;
    const f = a1 > a0 ? (a - lo) / (hi - lo) : (hi - a) / (hi - lo), w = thick * f ** 0.8, k = r - d; if (k < -0.5 || k > w - 0.5) continue;
    dot(cv, x + i, y + j, t[k < w * 0.34 ? 3 : k < w * 0.7 ? 2 : 1], layer);
  }
}
/** One-pixel ring, dash = [on, off] in degrees. */
export function fxRing(cv, x, y, r, color, o = {}) {
  const seen = new Set(), n = Math.ceil(r * 8);
  for (let k = 0; k < n; k++) { const a = k / n * 360; if (o.dash && (a + (o.turn || 0)) % (o.dash[0] + o.dash[1]) >= o.dash[0]) continue; const px = Math.round(x + Math.cos(R(a)) * r * (o.sx ?? 1)), py = Math.round(y + Math.sin(R(a)) * r * (o.sy ?? 1)), q = px + ',' + py; if (!seen.has(q)) { seen.add(q); dot(cv, px, py, color, o.layer || 'back'); } }
}
/** Flame jet from (x, y) pointing along a (degrees, 0 = right, 90 = down). phase flickers it. */
export function fxFlame(cv, x, y, a, len = 12, width = 5, phase = 0, layer = 'back') {
  const c = Math.cos(R(a)), s = Math.sin(R(a)), L = len + [0, 2, -1, 1][phase % 4], q = Math.ceil(L + width);
  for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) {
    const u = (i * c + j * s) / L, v = (-i * s + j * c) + Math.sin(u * 6 + phase * 1.9) * u * 1.3; if (u < -0.08 || u > 1) continue;
    const w = width / 2 * Math.sqrt(Math.max(0, 1 - u)) * (u < 0.18 ? 0.75 + u * 1.4 : 1), k = Math.abs(v) / Math.max(0.01, w); if (k > 1) continue;
    const heat = (1 - u) * 1.15 - k * 0.45; dot(cv, x + i, y + j, heat > 0.72 ? 'F4' : heat > 0.42 ? 'F3' : heat > 0.12 ? 'F2' : 'F1', layer);
  }
}
/** Soap bubble around something: crisp rim, bright crescent top left, small glint bottom right. Inside stays see-through. */
export function fxBubble(cv, x, y, rx, ry, wob = 0, layer = 'front') {
  const ax = rx + Math.sin(wob) * 0.8, ay = ry - Math.sin(wob) * 0.8, seen = new Set(), n = Math.ceil(Math.max(ax, ay) * 9);
  const put = (px, py, c) => dot(cv, px, py, c, layer);
  for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI, px = Math.round(x + Math.cos(a) * ax), py = Math.round(y + Math.sin(a) * ay), q = px + ',' + py; if (seen.has(q)) continue; seen.add(q); const l = -Math.cos(a) * 0.6 * cv.fx - Math.sin(a) * 0.8 * cv.fy; put(px, py, l > 0.5 ? 'I4' : l > -0.35 ? 'I2' : 'I1'); }
  for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI, l = -Math.cos(a) * 0.6 * cv.fx - Math.sin(a) * 0.8 * cv.fy; if (l > 0.8) put(Math.round(x + Math.cos(a) * (ax - 2.6)), Math.round(y + Math.sin(a) * (ay - 2.6)), 'I4'); if (l < -0.93) put(Math.round(x + Math.cos(a) * (ax - 2.4)), Math.round(y + Math.sin(a) * (ay - 2.4)), 'I3'); }
}
/** Snowflake, size 0-2. */
export function fxFlake(cv, x, y, size = 1, layer = 'front') {
  const S = [['3'], ['3.3', '.4.', '3.3'], ['..3..', '3.4.3', '.444.', '3.4.3', '..3..']][size]; glyph(cv, S, x, y, { 3: 'I3', 4: 'I4' }, layer);
}
/** Clock ring with hands. turn = hand angle in degrees. Never mirrored. */
export function fxClock(cv, x, y, r, turn = 0, layer = 'back') {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r + 0.3 && d > r - 1.7) dot(cv, x + i, y + j, d > r - 0.7 ? 'Y1' : -i * cv.fx - j * cv.fy > 0 ? 'Y3' : 'Y2', layer); }
  for (let k = 0; k < 12; k++) if (k % 3 === 0 || r > 9) { const a = R(k * 30); dot(cv, x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), 'Y3', layer); }
  const hand = (a, l, c) => { for (let k = 0; k <= l; k++) dot(cv, x + Math.sin(R(a)) * k * cv.fx, y - Math.cos(R(a)) * k * cv.fy, c, layer); };
  hand(turn, r - 4, 'Y4'); hand(turn / 12 + 60, r * 0.45, 'Y3');
}
/** Speed or wind streaks: list of [x, y, length]. */
export function fxLines(cv, list, tone = 'sky', layer = 'back') { const t = TONES[tone]; for (const [x, y, l] of list) for (let k = 0; k < l; k++) dot(cv, x + k, y, k < l * 0.3 ? t[1] : k < l * 0.7 ? t[2] : t[3], layer); }
/** Droplets: list of [x, y]. */
export function fxDrops(cv, list, layer = 'front') { for (const [x, y] of list) glyph(cv, ['.4.', '233', '123'], x, y, { 1: 'I1', 2: 'I2', 3: 'I3', 4: 'I4' }, layer); }

// ---------------------------------------------------------------- hand-held power props (painted into the figure)
const PROPMAP = { o: ['Y0', 2], 1: ['Y1', 1], 2: ['Y2', 1], 3: ['Y3', 1], 4: ['Y4', 1], a: ['K1', 1], b: ['K2', 1], q: ['P0', 2], w: ['P3', 1], v: ['P2', 1], r: ['F1', 1], f: ['F3', 1], y: ['F4', 1], s: ['B0', 2], c: ['B3', 1] };
export function drawing(cv, rows, x, y, id = 11, rot = 0) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const c = PROPMAP[r[i]]; if (!c) continue; let dx = i - (w >> 1), dy = j - (h >> 1); for (let q = 0; q < ((rot % 4) + 4) % 4; q++) [dx, dy] = [-dy, dx]; cv.set(Math.round(x) + dx, Math.round(y) + dy, c[0], c[1], id, c[1] === 2 ? 'prop' : 'face'); } });
}
/** Night light: a little crescent-moon lamp on a handle. */
export const LAMP = ['..oooo..', '.o4433o.', 'o443ooo.', 'o43o....', 'o43o....', 'o433ooo.', '.o3322o.', '..oooo..'];
/** Firework rocket, nose up. */
export const ROCKET = ['..q..', '.qaq.', 'qabaq', 'qwfwq', 'qabaq', 'qwfwq', 'qabaq', '.qqq.'];
