// Pixel rasterizer for character art. Everything is decided per whole pixel: no blending, no anti-aliasing.
// Coordinates: integer = pixel center, x grows forward (right), y grows down, y = 0 is the lowest pixel row that
// touches the ground. Light always comes from the top left of the SCREEN, also when a figure is mirrored or flipped.
import '../../src/sprites/palette.js';
export const { index: IX } = globalThis.MAXGAME.palette;
export const W = 128, H = 144, OX = 64, OY = 88;

export const RAMPS = {
  hair: ['H0', 'H1', 'H2', 'H3', 'H4'], skin: ['S0', 'S1', 'S2', 'S3', 'S4'],
  blue: ['B0', 'B1', 'B2', 'B3', 'B4'], pale: ['B0', 'W1', 'W2', 'W3', 'W4'], neck: ['S0', 'S2', 'S2', 'S2', 'S2'], button: ['B0', 'B1', 'B1', 'B1', 'B1'], prop: ['Y0', 'Y1', 'Y2', 'Y3', 'Y4'],
  pillow: ['P0', 'P1', 'P2', 'P3', 'P4'], trim: ['P0', 'T1', 'T2', 'T3', 'T3'],
  fire: ['F0', 'F1', 'F2', 'F3', 'F4'], ice: ['I0', 'I1', 'I2', 'I3', 'I4'],
  gold: ['Y0', 'Y1', 'Y2', 'Y3', 'Y4'], magic: ['V0', 'V1', 'V2', 'V3', 'P4'],
};
const L = (() => { const v = [-0.52, -0.62, 0.59], n = Math.hypot(...v); return v.map(a => a / n); })();

export class Canvas {
  constructor() {
    this.idx = new Uint8Array(W * H);          // palette index
    this.kind = new Uint8Array(W * H);         // 0 empty, 1 fill, 2 outer outline, 3 inner line, 4 effect
    this.own = new Uint8Array(W * H);          // part id
    this.mat = new Array(W * H).fill(null);    // material name
    this.fx = 1; this.fy = 1;                  // screen flips
  }
  at(x, y) { const X = x + OX, Y = y + OY; return X < 0 || Y < 0 || X >= W || Y >= H ? -1 : Y * W + X; }
  set(x, y, name, kind = 1, own = 0, mat = null) { const i = this.at(x * this.fx, y * this.fy); if (i < 0) return; this.idx[i] = IX[name]; this.kind[i] = kind; this.own[i] = own; this.mat[i] = mat; }
  get(x, y) { const i = this.at(x * this.fx, y * this.fy); return i < 0 ? 0 : this.idx[i]; }
}

/** brightness -> ramp step 1..4, tuned per material */
const CUT = { cloth: [0.86, 0.34, -0.05], hair: [0.965, 0.80, 0.12], skinHead: [1.2, 0.12, -0.35], skin: [0.88, 0.25, -0.2], pillow: [0.8, 0.3, -0.05] };
export function step(b, kind = 'cloth') { const c = CUT[kind] || CUT.cloth; return b > c[0] ? 4 : b > c[1] ? 3 : b > c[2] ? 2 : 1; }
export function light(nx, ny, nz) { return nx * L[0] + ny * L[1] + nz * L[2]; }

const key = (x, y) => (x + 200) * 1000 + (y + 200);
const unkey = k => [Math.floor(k / 1000) - 200, k % 1000 - 200];

/** Remove one-pixel bumps and fill one-pixel notches so every edge is clean. */
export function clean(m, passes = 2) {
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let p = 0; p < passes; p++) {
    const del = [], add = [];
    const seen = new Set();
    for (const [k, v] of m) {
      const [x, y] = unkey(k); let n = 0;
      for (const [a, b] of N) { const q = key(x + a, y + b); if (m.has(q)) n++; else seen.add(q); }
      if (n <= 1) del.push(k);
    }
    for (const q of seen) {
      const [x, y] = unkey(q); const nb = N.map(([a, b]) => m.get(key(x + a, y + b))).filter(Boolean);
      if (nb.length >= 3) add.push([q, nb[0]]);
    }
    if (!del.length && !add.length) break;
    if (m.size - del.length > 3) del.forEach(k => m.delete(k));
    add.forEach(([k, v]) => m.set(k, { ...v }));
  }
  return m;
}

/** Chain of tapered capsules -> mask map with lateral position u (-1..1), arc length s and direction. */
export function chainMask(pts, rad) {
  const m = new Map(), segs = []; let acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay) || 1e-6;
    segs.push({ ax, ay, bx, by, len, dx: (bx - ax) / len, dy: (by - ay) / len, r0: rad[i], r1: rad[i + 1], s0: acc }); acc += len;
  }
  const R = Math.max(...rad) + 1, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys) - R); y <= Math.max(...ys) + R; y++) for (let x = Math.floor(Math.min(...xs) - R); x <= Math.max(...xs) + R; x++) {
    let best = null;
    for (const g of segs) {
      const px = x - g.ax, py = y - g.ay; let t = (px * g.dx + py * g.dy) / g.len; const tc = Math.max(0, Math.min(1, t));
      const cx = g.ax + g.dx * g.len * tc, cy = g.ay + g.dy * g.len * tc, d = Math.hypot(x - cx, y - cy), r = g.r0 + (g.r1 - g.r0) * tc;
      if (d <= r + 1e-6) { const q = d / r; if (!best || q < best.q) best = { q, nx: (x - cx) / r, ny: (y - cy) / r, s: g.s0 + Math.max(-1, Math.min(g.len + 1, t * g.len)), len: acc, dx: g.dx, dy: g.dy }; }
    }
    if (best) m.set(key(x, y), best);
  }
  return m;
}

/** Crisp limb: every bone is swept along its major axis as pixel runs of constant length, so edges step like a hand-drawn
 *  line and the limb never gets thinner or thicker by accident. wid = full width in pixels at every point.
 *  Pixel info: u = position across (-1..1), k = whole-pixel offset from the center line, s = length along the chain. */
export function sweepMask(pts, wid, o = {}) {
  const m = new Map(), best = (x, y, v) => { const q = key(x, y), w = m.get(q); if (!w || v.q < w.q) m.set(q, v); };
  let acc = 0; const total = pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay) || 1e-6, dx = (bx - ax) / len, dy = (by - ay) / len;
    const vert = Math.abs(dy) >= Math.abs(dx) - 1e-6, sx = dy, sy = -dx; // side vector: +x when the bone hangs down
    const a = vert ? ay : ax, b = vert ? by : bx, lo = Math.round(Math.min(a, b)), hi = Math.round(Math.max(a, b)), maj = vert ? dy : dx;
    for (let p = lo; p <= hi; p++) {
      const t = Math.max(0, Math.min(1, Math.abs(b - a) < 1e-6 ? 0 : (p - a) / (b - a))), w = o.width ? o.width(acc + t * len) : wid[i] + (wid[i + 1] - wid[i]) * t;
      const c = vert ? ax + (bx - ax) * t : ay + (by - ay) * t, n = Math.max(1, Math.round(w * (1 + (1 / Math.abs(maj) - 1) * 0.75)));
      const q0 = Math.round(c - n / 2 + 0.5 + 1e-6), mid = Math.round(c + 1e-6);
      for (let j = 0; j < n; j++) {
        const q = q0 + j, sg = Math.sign(vert ? sx : sy) || 1, u = ((j + 0.5) / n * 2 - 1) * sg;
        best(vert ? q : p, vert ? p : q, { q: Math.abs(u), u, nx: sx * u, ny: sy * u, k: (q - mid) * sg, s: acc + t * len, len: total, dx, dy, seg: i });
      }
    }
    acc += len;
    if (i + 2 < pts.length || i === 0 && o.capStart) { // round joint
      const [jx, jy] = i + 2 < pts.length ? pts[i + 1] : pts[0], r = (i + 2 < pts.length ? wid[i + 1] : wid[0]) / 2 - 0.05;
      for (let y = Math.ceil(jy - r); y <= jy + r; y++) for (let x = Math.ceil(jx - r); x <= jx + r; x++) {
        const d = Math.hypot(x - jx, y - jy); if (d > r || m.has(key(x, y))) continue;
        m.set(key(x, y), { q: 1, u: 0.9, nx: (x - jx) / r, ny: (y - jy) / r, k: 9, s: i + 2 < pts.length ? acc : 0, len: total, dx, dy, seg: i });
      }
    }
  }
  return m;
}

/** One-pixel polyline without corner doubles: the pajama stripe that runs along a sleeve or trouser leg. Returns a set of pixel keys. */
export function lineKeys(pts) {
  const seq = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], vert = Math.abs(by - ay) >= Math.abs(bx - ax), a = vert ? ay : ax, b = vert ? by : bx, st = b >= a ? 1 : -1;
    for (let p = Math.round(a); st > 0 ? p <= Math.round(b) : p >= Math.round(b); p += st) {
      const t = Math.abs(b - a) < 1e-6 ? 0 : Math.max(0, Math.min(1, (p - a) / (b - a))), c = Math.round((vert ? ax + (bx - ax) * t : ay + (by - ay) * t) + 1e-6), q = vert ? [c, p] : [p, c];
      const l = seq[seq.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) seq.push(q);
    }
  }
  const near = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= 1;
  for (let i = 0; i < seq.length; i++) for (let j = Math.min(seq.length - 1, i + 6); j > i + 1; j--) if (near(seq[i], seq[j])) { seq.splice(i + 1, j - i - 1); break; } // always the shortest path: no doubles, no blobs at the knee
  return new Set(seq.map(q => key(q[0], q[1])));
}

/** Background peeking through as one or two lone pixels between limbs reads as dirt: close it with the outline color next to it. */
export function closePinholes(cv, max = 2) {
  const seen = new Uint8Array(W * H), N = [1, -1, W, -W];
  for (let i = W; i < W * H - W; i++) {
    if (cv.kind[i] || seen[i]) continue;
    const reg = [i]; seen[i] = 1;
    for (let q = 0; q < reg.length; q++) for (const n of N) { const j = reg[q] + n; if (j < 0 || j >= W * H || cv.kind[j] || seen[j]) continue; seen[j] = 1; reg.push(j); }
    if (reg.length > max) continue;
    for (const j of reg) { const s = N.map(n => j + n).find(k => cv.kind[k] === 2) ?? j - W; cv.idx[j] = cv.idx[s]; cv.kind[j] = 2; cv.own[j] = cv.own[s]; cv.mat[j] = cv.mat[s]; }
  }
}

/** Last pass: a lone fill pixel inside a bigger cluster takes the color around it. Face pixels and marked details are kept. */
export function declutter(cv, passes = 2) {
  const N = [1, -1, W, -W], keep = new Set(['face', 'button', 'neck']);
  for (let p = 0; p < passes; p++) {
    const ch = [];
    for (let i = W; i < W * H - W; i++) {
      if (cv.kind[i] !== 1 || keep.has(cv.mat[i])) continue;
      const cnt = new Map(); let same = 0;
      for (const n of [W + 1, W - 1, 1 - W, -1 - W]) if (cv.idx[i + n] === cv.idx[i] && cv.own[i + n] === cv.own[i]) same++; // diagonal lines are fine
      for (const n of N) { const j = i + n; if (cv.idx[j] === cv.idx[i]) same++; if (cv.kind[j] === 1 && cv.own[j] === cv.own[i] && !keep.has(cv.mat[j]) && !(cv.mat[j] === 'pale' && cv.mat[i] !== 'pale')) cnt.set(cv.idx[j], (cnt.get(cv.idx[j]) || 0) + 1); }
      if (cv.mat[i] === 'pale') for (const n of [...N, W + 1, W - 1, 1 - W, -1 - W]) if (cv.mat[i + n] === 'pale' && cv.kind[i + n] === 1 && cv.own[i + n] === cv.own[i]) same++; // a stripe may change shade from pixel to pixel
      if (same) continue;
      const top = [...cnt].sort((a, b) => b[1] - a[1])[0]; if (top) ch.push([i, top[0]]);
    }
    if (!ch.length) break; ch.forEach(([i, c]) => { cv.idx[i] = c; });
  }
}

/** Very last pass over the cloth. Where a hem flares over a bent leg two outlines can lie side by side: cloth outline that touches no
 *  fill is taken away again. A single cloth pixel closed in by lines on all four sides (a crumb of collar or hip) becomes line too. */
export function tidy(cv) {
  const N = [1, -1, W, -W], D = [...N, W + 1, W - 1, 1 - W, -1 - W], off = [], shut = [];
  for (let i = W; i < W * H - W; i++) {
    if (cv.kind[i] === 2 && cv.idx[i] === IX.B0 && N.some(n => !cv.kind[i + n]) && !D.some(n => cv.kind[i + n] === 1)) off.push(i);
    if (cv.kind[i] === 1 && (cv.mat[i] === 'blue' || cv.mat[i] === 'pale') && !N.some(n => cv.kind[i + n] === 1)) shut.push(i);
  }
  for (const i of off) cv.idx[i] = cv.kind[i] = cv.own[i] = 0;
  for (const i of shut) { cv.idx[i] = IX.B0; cv.kind[i] = 3; }
}

/** Paint a mask. mat(info,x,y) -> material name or {mat, rel}. join: {ids:[..], upto: s} hides the outline where parts connect. */
export function paint(cv, m, id, mat, o = {}) {
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]], line = new Map();
  for (const [k, v] of m) { const [x, y] = unkey(k); for (const [a, b] of N) { const q = key(x + a, y + b); if (!m.has(q)) { const w = line.get(q); if (!w || v.s > w.s) line.set(q, v); } } }
  const base = (v, x, y) => { const r = mat(v, x, y); return typeof r === 'string' ? { mat: r, rel: 0 } : r; };
  if (o.outline !== false) for (const [k, v] of line) {
    const [x, y] = unkey(k), i = cv.at(x * cv.fx, y * cv.fy); if (i < 0 || o.skip && o.skip(v, x, y, i)) continue;
    const under = cv.kind[i] ? cv.own[i] : 0;
    if (under && o.join && o.join.ids.includes(under) && v.s <= o.join.upto) continue;
    const b = base(v, x, y), ramp = RAMPS[b.mat];
    if (under) cv.set(x, y, ramp[o.inner ?? 1], 3, id, b.mat); else cv.set(x, y, ramp[0], 2, id, b.mat);
  }
  for (const [k, v] of m) {
    const [x, y] = unkey(k), b = base(v, x, y); if (o.skip && o.skip(v, x, y, cv.at(x * cv.fx, y * cv.fy))) continue;
    const nz = Math.sqrt(Math.max(0, 1 - v.nx * v.nx - v.ny * v.ny));
    let st = step(light(v.nx * cv.fx, v.ny * cv.fy, nz) + (o.bias || 0), b.mat) + (b.rel || 0);
    st = Math.max(o.min || 1, Math.min(o.max || 4, st));
    cv.set(x, y, RAMPS[b.mat][st], 1, id, b.mat);
  }
}

// bump marks: which way a lock of hair faces ( = back, ) = front, ^ = up, v = down, * / + = shiny spot facing up and back / up and
// front. They catch or lose the light by themselves, so the shine moves to the correct side when Max turns around.
const BUMP = { '(': [-0.55, -0.1], ')': [0.55, 0.1], '^': [-0.1, -0.55], v: [0.1, 0.55], '*': [-0.55, -0.62, 1], '+': [0.55, -0.62, 1] };
const CH = { '(': ['hair', 0], ')': ['hair', 0], '^': ['hair', 0], v: ['hair', 0], '*': ['hair', 0], '+': ['hair', 0], o: ['hair', 'line'], d: ['hair', -1], h: ['hair', 0], l: ['hair', 1], L: ['hair', 2], k: ['skin', 'line'], b: ['skin', -2], a: ['skin', -1], s: ['skin', 0], S: ['skin', 1],
  P: ['pillow', 0], p: ['pillow', -1], q: ['pillow', 'line'], T: ['trim', 0], t: ['trim', -1] };
// skin whose tone is fixed by hand (s,a,b) or that turns away from the light on one side of the face ( < = back, > = front )
const FACE_SKIN = { s: 3, a: 2, b: 1, S: 4, '<': [-1, 3, 2], '>': [1, 3, 2] };
const ABS = { e: 'E0', E: 'E1', w: 'EW', m: 'M0', n: 'M1', c: 'C1', '1': 'S1', '2': 'S2', '3': 'S3', '4': 'S4', O: 'H0', D: 'H1', B: 'H2' };

/** Stamp a hand-drawn pixel grid. (ax, ay) = grid cell that lands on (x, y). rot = quarter turns clockwise. shear = pixels of
 *  sideways lean per row group; whole rows move so faces stay level. */
export function stamp(cv, grid, x, y, id, o = {}) {
  const rows = grid.rows, [ax, ay] = grid.at, r = ((o.rot || 0) % 4 + 4) % 4, c = grid.ball || { x: ax, y: ay, r: 8 };
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) {
    const ch = row[i]; if (ch === '.' || ch === ' ') continue;
    let dx = i - ax, dy = j - ay; if (o.lean) dx += o.lean(dy);
    let nx = (i - c.x) / c.r, ny = (j - c.y) / c.r;
    if (BUMP[ch]) { const [bx, by, only] = BUMP[ch]; nx = only ? bx : nx + bx; ny = only ? by : ny + by; }
    for (let q = 0; q < r; q++) { [dx, dy] = [-dy, dx]; [nx, ny] = [-ny, nx]; }
    const X = x + dx, Y = y + dy;
    if (ABS[ch]) { cv.set(X, Y, ABS[ch], 1, id, 'face'); continue; }
    if (grid.skin === 'fixed' && FACE_SKIN[ch] !== undefined) {
      const f = FACE_SKIN[ch]; let t = f;
      if (Array.isArray(f)) { let vx = f[0], vy = 0; for (let q = 0; q < r; q++) [vx, vy] = [-vy, vx]; t = vx * cv.fx * L[0] + vy * cv.fy * L[1] > 0 ? f[1] : f[2]; }
      cv.set(X, Y, RAMPS.skin[t], 1, id, 'face'); continue;
    }
    const [mat, rel] = CH[ch], ramp = RAMPS[mat], pi = cv.at(X * cv.fx, Y * cv.fy), under = pi >= 0 && cv.kind[pi];
    if (rel === 'line') { if (o.joinLine && under && o.joinLine(X, Y, cv.own[pi])) continue; cv.set(X, Y, ramp[under && o.softLine ? 1 : 0], under ? 3 : 2, id, mat); continue; }
    const l = Math.hypot(nx, ny), k = l > 0.98 ? 0.98 / l : 1; nx *= k; ny *= k;
    let st = step(light(nx * cv.fx, ny * cv.fy, Math.sqrt(1 - nx * nx - ny * ny)) + (grid.bias || 0) + (o.bias || 0), grid.skin && mat === 'skin' ? grid.skin : mat) + rel + (o.rel || 0);
    cv.set(X, Y, ramp[Math.max(1, Math.min(4, st))], 1, id, mat);
  } });
}

/** Paper Form: the finished figure becomes a flat cut-out. sx = width factor, wave = [height, length, phase] ripples it like a
 *  sheet, crease draws a fold line. Shades collapse to flat print colors and a white paper rim runs around the edge. */
export function paperize(cv, o = {}) {
  const NAME = globalThis.MAXGAME.palette.COLORS.map(c => c[0]), sx = o.sx ?? 1, src = { idx: cv.idx.slice(), kind: cv.kind.slice() }, FLAT = { H1: 'H2', H2: 'H2', H3: 'H3', H4: 'H3', S2: 'S3', S3: 'S3', S4: 'S3', C1: 'C1', B1: 'B2', B2: 'B3', B3: 'B3', B4: 'B3', W1: 'W3', W2: 'W3', W3: 'W3', W4: 'W3' };
  let l = 999, r = -999; for (let i = 0; i < W * H; i++) if (src.idx[i]) { const x = i % W - OX; l = Math.min(l, x); r = Math.max(r, x); }
  const mid = o.mid ?? Math.round((l + r) / 2), half = Math.max(1, Math.round((r - l + 1) / 2 * sx)); cv.idx.fill(0); cv.kind.fill(0);
  const wv = x => o.wave ? Math.round(Math.sin((x - mid) / o.wave[1] * Math.PI * 2 + o.wave[2]) * o.wave[0]) : 0;
  const lean = y => o.lean ? Math.round(o.lean * -(y / 36)) : 0;
  for (let Y = 0; Y < H; Y++) for (let x = -half; x <= half; x++) {
    const qx = Math.round(mid + x / sx), i = Y * W + qx + OX, y = Y - OY; if (qx < l || qx > r || !src.idx[i]) continue;
    const X = mid + x + lean(y), j = (Y + wv(mid + x) + (o.dy || 0)) * W + X + OX; if (j < 0 || j >= W * H) continue;
    let n = NAME[src.idx[i]]; n = FLAT[n] || n; if (o.crease !== undefined && x === Math.round(o.crease * half) && n[0] !== 'H' && n[0] !== 'E') n = n[0] === 'S' ? 'S2' : n[0] === 'W' ? 'W2' : n[0] === 'B' && n !== 'B0' ? 'B2' : n;
    cv.idx[j] = IX[n]; cv.kind[j] = src.kind[i]; cv.mat[j] = 'face';
  }
  const rim = (name, kind) => { const add = []; for (let i = W; i < W * H - W; i++) if (!cv.kind[i] && [1, -1, W, -W].some(n => cv.kind[i + n])) add.push(i); for (const i of add) { cv.idx[i] = IX[name]; cv.kind[i] = kind; cv.mat[i] = 'face'; } };
  if (o.rim !== false) { rim('P3', 1); rim('P0', 2); }
}

/** Stamp the head: picks the hand-painted light map that matches how the light hits it on screen, then lays the face on top. */
const HEADPAL = { 0: ['H0', 2, 'hair'], 1: ['H1', 1, 'hair'], 2: ['H2', 1, 'hair'], 3: ['H3', 1, 'hair'], 4: ['H4', 1, 'hair'], k: ['S0', 2, 'skin'], p: ['S1', 1, 'face'], q: ['S2', 1, 'face'], r: ['S3', 1, 'face'], s: ['S4', 1, 'face'],
  e: ['E0', 1, 'face'], E: ['E1', 1, 'face'], w: ['EW', 1, 'face'], m: ['M0', 1, 'face'], n: ['M1', 1, 'face'], c: ['C1', 1, 'face'], t: ['Z1', 1, 'face'] };
export function stampHead(cv, view, face, x, y, id, o = {}) {
  const [ax, ay] = view.at, r = ((o.rot || 0) % 4 + 4) % 4;
  // light direction seen from inside the drawing
  let lx = L[0] * cv.fx, ly = L[1] * cv.fy; for (let q = 0; q < r; q++) [lx, ly] = [ly, -lx];
  const fromFace = lx > 0, below = ly > 0, rows = (below ? (fromFace ? view.underFace : view.underBack) : null) || (fromFace ? view.litFace : view.litBack);
  const put = (ch, i, j) => { const c = HEADPAL[ch]; if (!c) return; let dx = i - ax, dy = j - ay; if (o.lean) dx += o.lean(dy); for (let q = 0; q < r; q++) [dx, dy] = [-dy, dx]; cv.set(x + dx, y + dy, c[0], c[1], id, c[2]); };
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) put(row[i], i, j); });
  const [sx, sy] = view.faceShift || [0, 0];
  if (face) for (const [j, row] of Object.entries(face)) for (let i = 0; i < row.length; i++) put(row[i], i + sx, +j + sy);
}

/** Any fill pixel that touches empty space gets a dark outline; inner lines on the silhouette become dark too. */
export function sealOutline(cv) {
  const N = [1, -1, W, -W], add = [];
  for (let i = W; i < W * H - W; i++) {
    if (cv.kind[i] === 1) { for (const n of N) if (!cv.kind[i + n]) add.push([i + n, cv.mat[i], cv.own[i]]); }
    else if (cv.kind[i] === 3) { for (const n of N) if (!cv.kind[i + n]) { cv.idx[i] = IX[(RAMPS[cv.mat[i]] || RAMPS.hair)[0]]; cv.kind[i] = 2; break; } }
  }
  for (const [i, m, o] of add) if (!cv.kind[i]) { cv.idx[i] = IX[(RAMPS[m] || RAMPS.hair)[0]]; cv.kind[i] = 2; cv.mat[i] = m; cv.own[i] = o; }
}

/** Two-bone IK. bend = +1 puts the joint forward (+x side when the limb hangs down), -1 backward. */
export function ik(a, b, l1, l2, bend) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); const max = l1 + l2 - 0.02, over = d - max;
  let e = b; if (d > max) { e = [a[0] + dx / d * max, a[1] + dy / d * max]; dx = e[0] - a[0]; dy = e[1] - a[1]; d = max; }
  if (d < Math.abs(l1 - l2) + 0.2) d = Math.abs(l1 - l2) + 0.2;
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), A = Math.atan2(dy, dx), B = Math.acos(Math.max(-1, Math.min(1, c)));
  const j = [a[0] + Math.cos(A - B * bend) * l1, a[1] + Math.sin(A - B * bend) * l1];
  return { joint: j, end: e, over: Math.max(0, over) };
}
export const snap = (v, q = 0.5) => v.map(a => Math.round(a / q) * q);
export { key, unkey };
