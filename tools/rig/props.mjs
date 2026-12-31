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
/** Dream star, size 0 (5 px, no outline) or 1 (9 px with outline). Never mirrored, so its light always comes from the top left. */
export function fxStar(cv, x, y, size = 1, layer = 'front') {
  const S = [['..3..', '33333', '.332.', '.3.2.'], ['....o....', '...o4o...', '.ooo3ooo.', 'o4333322o', '.o33322o.', '..o332o..', '.o33o22o.', '.o3o.o2o.', '..o...o..']][size];
  glyph(cv, S, x, y, { o: 'Y0', 1: 'Y1', 2: 'Y2', 3: 'Y3', 4: 'Y4' }, layer, true);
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
/** Closed one-pixel outline of an ellipse as an ordered list, without corner doubles. */
function ellipse(x, y, rx, ry) {
  const l = [], n = Math.ceil(Math.max(rx, ry) * 10);
  for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI, p = [Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), a], q = l[l.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1]) l.push(p); }
  if (l.length > 1 && l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1]) l.pop();
  for (let i = 0; i < l.length; i++) { const p = l[(i + l.length - 1) % l.length], q = l[(i + 1) % l.length]; if (Math.abs(p[0] - q[0]) === 1 && Math.abs(p[1] - q[1]) === 1) { l.splice(i, 1); i--; } }
  return l;
}
/** One-pixel ring, dash = [on, off] in degrees, turn = rotates the dashes, sx/sy squash it, arc = [from, to] draws only that part. */
export function fxRing(cv, x, y, r, color, o = {}) {
  for (const [px, py, t] of ellipse(x, y, r * (o.sx ?? 1), r * (o.sy ?? 1))) {
    const a = (t * 180 / Math.PI + 360) % 360; if (o.arc) { const w = ((a - o.arc[0]) % 360 + 360) % 360; if (w > o.arc[1] - o.arc[0]) continue; }
    if (o.dash && ((a + (o.turn || 0)) % 360 + 360) % 360 % (o.dash[0] + o.dash[1]) >= o.dash[0]) continue; dot(cv, px, py, color, o.layer || 'back');
  }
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
  const ax = rx + Math.sin(wob) * 0.8, ay = ry - Math.sin(wob) * 0.8, lit = a => -Math.cos(a) * 0.6 * cv.fx - Math.sin(a) * 0.8 * cv.fy;
  for (const [px, py, a] of ellipse(x, y, ax, ay)) { const l = lit(a); dot(cv, px, py, l > 0.5 ? 'I4' : l > -0.35 ? 'I2' : 'I1', layer); }
  for (const [px, py, a] of ellipse(x, y, ax - 2.5, ay - 2.5)) { const l = lit(a); if (l > 0.8) dot(cv, px, py, 'I4', layer); else if (l < -0.93) dot(cv, px, py, 'I3', layer); }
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
/** Night light: a crescent moon lamp on a stubby handle, held by the bottom rows. Its opening (2 px right of the middle, 2 px up)
 *  is the place for a twinkling fxSpark. */
export const LAMP = ['...oooo....', '..o4443o...', '.o443oo....', 'o443o......', 'o443o......', 'o4433o...o.', 'o44333ooo3o', '.o4333332o.', '..o33322o..', '...ooooo...', '....o2o....', '....o1o....', '....ooo....'];
/** Firework rocket, nose up, with fins and a guide stick. Held by the stick. */
export const ROCKET = ['...q...', '..qaq..', '.qabaq.', '.qwwvq.', '.qabaq.', '.qwwvq.', 'qaabaaq', 'qaqqqaq', '.q.1.q.', '...1...', '...1...', '...1...'];
