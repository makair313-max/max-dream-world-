// Everything Max does in the air: jump, fall, pillow glide, and the Pillow Slam.
// y = 0 is where his feet would stand. In the slam the pillow is under his feet, so there y = 0 is the underside of the pillow.
import { BOX } from '../pose.mjs';
import { paint, clean, key, unkey, chainMask, sweepMask, lineKeys, stamp, snap, light, IX } from '../raster.mjs';
import { fxStar, fxPuff, fxSpark, dot } from '../props.mjs';
import { BONE, dir } from '../body.mjs';
import { FEET } from '../head.mjs';

const R = d => d * Math.PI / 180;
/** The pillow as a soft canopy or a squashed cushion. bow > 0 lets both ends hang down, bow < 0 lifts them. (x, y) = middle of the pillow. */
function softPillow(cv, x, y, a, o = {}) {
  const w = (o.w ?? 20) / 2, h = (o.h ?? 9) / 2, bow = o.bow ?? 0, c = Math.cos(R(a)), s = Math.sin(R(a)), m = new Map(), q = Math.ceil(Math.hypot(w, h + Math.abs(bow))) + 2;
  for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) {
    const px = Math.round(x) + i, py = Math.round(y) + j, dx = px - x, dy = py - y, u = (dx * c + dy * s) / w, au = Math.abs(u); if (au > 1.02) continue;
    const thin = 1 - (o.pinch ?? 0.25) * au ** 3, v = (-dx * s + dy * c - bow * au ** (o.curve ?? 2)) / (h * thin), av = Math.abs(v); if (av > 1.02) continue;
    if (av > 0.9 + 0.12 * au ** 3 || au > 0.92 + 0.1 * av ** 3 || au + av > 1.84) continue;
    const nu = Math.sign(u) * au ** 2.2 * 0.85, nv = Math.sign(v) * av ** 1.7 * 0.9;
    m.set(key(px, py), { nx: nu * c - nv * s, ny: nu * s + nv * c, u, v, s: 9, q: 0 });
  }
  clean(m);
  paint(cv, m, 11, v => (Math.abs(Math.abs(v.u) - 0.7) < 0.95 / (w * 2) + 0.02 ? 'trim' : 'pillow'), { inner: 0, bias: 0.12 });
}
/** Upright wind streaks: list of [x, y, length], bright end at the bottom. */
const streaks = (list, layer = 'back') => cv => { for (const [x, y, l] of list) for (let k = 0; k < l; k++) dot(cv, x, y + k, k < l * 0.3 ? 'B4' : k < l * 0.65 ? 'W3' : 'W4', layer); };

/** Dust balls: [x, y, radius]. */
const dust = (...list) => list.map(([x, y, r]) => cv => fxPuff(cv, x, y, r));

// ---- jump: launch, rise, float, top ----------------------------------------------------------------------------------
const jump = [
  { hip: [1, -16], neck: [2, -24], twist: 0.8, hipTwist: 0.6, hem: 1.5, head: { face: 'awake', hair: 'down' }, armN: { a: [-62, -44] }, armF: { a: [92, 124] }, legN: { a: [-18, -8], foot: 'down' }, legF: { a: [48, -14], foot: 'down' } },
  { hip: [0.5, -16], neck: [-0.5, -24], twist: 0.95, hipTwist: 0.5, head: { face: 'joy', hair: 'down', dx: -1, dy: 1 }, armN: { a: [-68, -52] }, armF: { a: [122, 146] }, legN: { a: [-14, -24], foot: 'down' }, legF: { a: [84, 0], foot: 'down' } },
  { hip: [0.5, -16], neck: [0, -23.5], twist: 1, hipTwist: 0.6, head: { face: 'joy', hair: 'rest', dx: -1, dy: 1 }, armN: { a: [-86, -64] }, armF: { a: [116, 142] }, legN: { a: [0, -42], foot: 'down' }, legF: { a: [76, -4], foot: 'down' } },
  { hip: [0, -16], neck: [0.5, -23], twist: 1, hipTwist: 0.8, head: { face: 'happy', hair: 'up' }, armN: { a: [-96, -116] }, armF: { a: [106, 134] }, legN: { a: [-2, -36], foot: 'down' }, legF: { a: [62, 0], foot: 'down' } },
];

// ---- fall: arms flap (the forearms drag behind), one foot after the other reaches for the ground -------------------------
const FARMS = [[[-120, -148], [116, 144]], [[-96, -134], [96, 130]], [[-60, -84], [60, 82]], [[-112, -82], [108, 80]]];
const FLEGS = [[[-20, -18, 'down'], [66, 0, 'flat']], [[-6, -34, 'down'], [48, 6, 'flat']], [[4, -46, 'down'], [22, 6, 'down']], [[-13, -28, 'down'], [44, -4, 'down']]];
const FHAIR = ['up', 'up2', 'up2', 'up'], FBOB = [0, 0, -1, 0], leg = ([a, b, foot]) => ({ a: [a, b], foot });
const fall = FARMS.map((a, i) => ({ hip: [0, -15.5 + FBOB[i]], neck: [0.5, -22.5 + FBOB[i]], head: { face: 'awake', hair: FHAIR[i] }, armN: { a: a[0] }, armF: { a: a[1] }, legN: leg(FLEGS[i][0]), legF: leg(FLEGS[i][1]) }));

// ---- glide: a parachute made of one pillow. Each fist holds a gathered corner, the body hangs below in one line ----------
/** The puffed-up canopy: an arch that narrows to a tight neck in each fist, with the pillow corner peeking out below it. */
const ARCH = [[-11.8, -22.8, 1.8], [-10.8, -26.3, 1.1], [-11.8, -31, 1.6], [-11.8, -36.4, 2.8], [-8.7, -42.2, 4.2], [-4, -44.2, 4.7], [0, -44.5, 4.8], [4, -44.2, 4.7], [8.7, -42.2, 4.2], [11.8, -36.4, 2.8], [11.8, -31, 1.6], [10.8, -26.3, 1.1], [11.8, -22.8, 1.8]];
/** Smooth curve through the points above (Catmull-Rom), so the shading runs without breaks. */
const smooth = (p, n = 5) => p.slice(1).flatMap((b, i) => { const a = p[i], z = p[i - 1] || a, c = p[i + 2] || b; return Array.from({ length: n }, (_, k) => { const t = (k + 1) / n; return a.map((v, d) => 0.5 * (2 * v + (b[d] - z[d]) * t + (2 * z[d] - 5 * v + 4 * b[d] - c[d]) * t * t + (3 * v - z[d] - 3 * b[d] + c[d]) * t ** 3)); }); });
const GX = 0.5, GY = -34, CURVE = smooth(ARCH), turn = (x, y, t) => { const c = Math.cos(R(t)), s = Math.sin(R(t)); return [GX + x * c - (y - GY) * s, GY + x * s + (y - GY) * c]; };
function canopy(cv, t) {
  const m = clean(chainMask(CURVE.map(([x, y]) => turn(x, y, t)), CURVE.map(p => p[2])));
  for (const [k, v] of m) { const q = Math.hypot(v.nx, v.ny) || 1, f = Math.min(0.95, q ** 1.7) / q, [x, y] = unkey(k); v.nx *= f; v.ny *= f; [v.X, v.Y] = turn(x - GX, y, -t); }
  paint(cv, m, 11, v => { const x = Math.abs(v.X - GX); return x > 8.4 && x < 9.9 && v.Y < -33 ? 'trim' : 'pillow'; }, { inner: 0, bias: 0.12 });
  // hand-placed shade instead of loose crumbs: two rows under the arch and one line down the side away from the light
  for (const [k, v] of m) {
    const [x, y] = unkey(k), i = cv.at(x * cv.fx, y), low = !m.has(key(x, y + 1)), low2 = !m.has(key(x, y + 2)); if (cv.kind[i] !== 1) continue;
    if (cv.mat[i] === 'trim') { cv.idx[i] = IX[low || low2 ? 'T2' : 'T3']; continue; }
    const under = Math.abs(v.X - GX) < 8 && v.Y < -34, side = (v.X - GX) * cv.fx > 9.5 && !m.has(key(x + cv.fx, y));
    cv.idx[i] = IX[under && low ? 'P1' : under && low2 || side ? 'P2' : LIT(v, cv.fx) ? 'P4' : 'P3'];
  }
}
/** The lit cap of the canopy: a clean band along its top left. */
const LIT = (v, fx) => light(v.nx * fx, v.ny, Math.sqrt(Math.max(0, 1 - v.nx ** 2 - v.ny ** 2))) > 0.7;
const GL = [
  { t: 5, n: -10.1, f: 9.7, hip: -2, legN: [-22, -40], legF: [-2, -24], hair: 'rest' },
  { t: 0, hip: 0, legN: [-14, -26], legF: [12, -14], hair: 'back' },
  { t: -5, hip: 2, legN: [20, -8], legF: [24, 28], hair: 'upback' },
  { t: 0, hip: 0, legN: [8, -4], legF: [26, 14], hair: 'up' },
];
const glide = GL.map(g => {
  const hN = turn(g.n ?? -9.6, -26.4, g.t), hF = turn(g.f ?? 9.9, -26.2, g.t);
  return { hip: [g.hip, -16], neck: [0.5 + g.hip * 0.25, -23], head: { face: 'smile', hair: g.hair, dy: 1 }, armN: { to: hN }, armF: { to: hF }, hipTwist: 0.8, legN: { a: g.legN, foot: 'down' }, legF: { a: g.legF, foot: 'down' },
    order: [cv => canopy(cv, g.t), 'armF', 'legF', 'legN', 'torso', 'armN', 'head'] };
});

// ---- Pillow Slam ---------------------------------------------------------------------------------------------------
const seat = (w, h, bow = 0, y = -1 - (h - 1) / 2) => cv => softPillow(cv, 0, y, 0, { w, h, bow });
/** Near leg of a seated or tucked pose: same bones as every leg, but it grows out of the shirt without a line at the hip,
 *  starts as a round seat and gets slimmer toward the cuff. wide = [seat, knee, cuff], open = how far the hip stays open. */
const lap = ({ a: [a, b], foot = 'flat', rot = 0 }, { wide = [5, 5, 4], open = 4, back = 0, drawn } = {}) => (cv, { hpN, ID }) => {
  const at = (p, d, l) => { const [x, y] = dir(d); return [p[0] + x * l, p[1] + y * l]; }, k = snap(at(hpN, a, BONE.thigh)), e = snap(at(k, b, BONE.shin)), cuff = at(k, Math.atan2(e[0] - k[0], e[1] - k[1]) * 180 / Math.PI, BONE.shin - 3.2);
  paint(cv, sweepMask([cuff, e], [2, 2]), ID.footN, () => 'skin', { inner: 0, max: 3 });
  stamp(cv, FEET[foot], Math.round(e[0]), Math.round(e[1]), ID.footN, { rot, joinLine: (x, y, o) => o === ID.footN });
  if (drawn) { const [x, y, ...rows] = drawn; rows.forEach((r, j) => [...r].forEach((c, i) => { const f = CLOTH[c]; if (f) cv.set(x + i, y + j, f[0], f[1], ID.legN, f[2]); })); return; }
  const seat = at(hpN, a, -back), line = lineKeys([hpN, k, cuff]);
  paint(cv, clean(sweepMask([seat, k, cuff], wide, { capStart: true })), ID.legN, (v, x, y) => (line.has(key(x, y)) ? 'pale' : 'blue'), { inner: 0, max: 3, join: { ids: [ID.torso], upto: open + back } });
};
const CLOTH = { o: ['B0', 2, 'blue'], 1: ['B1', 1, 'blue'], 2: ['B2', 1, 'blue'], 3: ['B3', 1, 'blue'], w: ['W3', 1, 'pale'] };
/** Hand-drawn trousers for sitting on the pillow: [left x, top y, rows]. Round seat, a small knee, slim cuff; the top row flows into the shirt. */
const SIT = [-6, -14,
  '.......ooo...',
  '......o333oo.',
  '..3333333333o',
  '.33333wwww33o',
  '.3wwww2222wwo',
  'o22222111222o',
  '.o11111ooooo.',
  '..ooooo......'];
const SPLAT = [-7, -10,
  '........ooo...',
  '.......o333oo.',
  '..33333333333o',
  '.333333wwww33o',
  '.33wwww2222wwo',
  '.222222111222o',
  '.o111111ooooo.',
  '..oooooo......'];
const RIDE = leg => ['armF', 'legF', 'torso', leg, 'head', 'armN'];
/** The swing of the pillow, row by row: white edge, cream middle and, where it is wide enough, an unbroken pink lining. Every
 *  row moves its inner edge by one pixel at most, so no band ever tears. */
const swoosh = (x, y, r, top, bottom, wide = 5) => cv => {
  let inner = null;
  for (let j = top; j <= bottom; j++) {
    const l = Math.round(x - Math.sqrt(r * r - (j - y) ** 2)), t = (j - top) / (bottom - top), want = l + Math.round(1 + (wide - 1) * t ** 0.8);
    inner = inner === null ? want : Math.max(inner - 1, Math.min(inner + 1, want)); const w = inner - l;
    for (let i = 0; i < w; i++) dot(cv, l + i, j, w > 3 && i === w - 1 ? 'B4' : i >= w / 2 && i > 0 ? 'W3' : 'W4');
  }
};
const L1 = { a: [70, -14], foot: 'down' }, L2 = { a: [88, 0], foot: 'flat' }, L3 = { a: [104, 76], foot: 'flat', rot: 3 }, L4 = { a: [92, 80], foot: 'flat', rot: 3 };
const slam = [
  { box: BOX.stand, ground: false, hip: [0, -15.5], neck: [0.5, -23], twist: 0.9, head: { face: 'awake', hair: 'down' }, armN: { a: [-116, -134] }, armF: { a: [80, 120] }, legN: { a: [24, -46], foot: 'down' }, legF: { a: [70, -8], foot: 'down' }, pillow: { x: -16, y: -33, a: 50, z: 'back' } },
  { box: [1, -4, 12, 28], ground: false, hip: [-1, -14], neck: [1.5, -21.5], twist: 0.8, hipTwist: 0.8, head: { face: 'awake', hair: 'rest' }, armN: { a: [-62, -44] }, armF: { a: [92, 130] }, legN: L1, legF: { a: [100, 0], foot: 'flat' }, pillow: { x: -12, y: -9, a: -45, z: 'back' }, order: RIDE(lap(L1, { wide: [6, 5, 4], back: 1.5 })), fx: [swoosh(-4, -20, 18, -35, -11)] },
  { box: [-1, -7, 13, 25], ground: false, hip: [-2, -13], neck: [-0.5, -20], head: { face: 'puff', hair: 'up' }, armN: { to: [-7.5, -10.5] }, armF: { a: [112, 148] }, legN: L2, legF: { a: [116, 40], foot: 'flat' }, order: [seat(20, 9, 0, -7), ...RIDE(lap(L2))] },
  { box: [-1, -7, 14, 22], ground: false, hip: [-2, -10], neck: [-2, -18], hem: 0, head: { face: 'grit', hair: 'up2' }, armN: { to: [-8, -8] }, armF: { a: [122, 136] }, legN: L3, legF: { a: [104, 112], foot: 'flat', rot: 3 }, order: [seat(20, 9, -2, -4.5), ...RIDE(lap(L3, { drawn: SIT }))], fx: [streaks([[-13, -34, 10], [-8, -48, 11], [3, -50, 12], [13, -44, 10]])] },
  { ground: true, hip: [-2, -6], neck: [-1, -12], hem: 0, head: { face: 'grit', hair: 'up2' }, armN: { to: [-9, -7] }, armF: { a: [116, 146] }, legN: L4, legF: { a: [104, 100], foot: 'flat', rot: 3 }, order: [seat(34, 5, -1, -2.5), ...RIDE(lap(L4, { drawn: SPLAT }))], fx: [...dust([-22, -3, 3], [-27, -2, 2], [23, -3, 3], [28, -2, 2]), cv => fxStar(cv, -21, -16, 1), cv => fxStar(cv, 22, -16, 1), cv => fxSpark(cv, -27, -25, 1), cv => fxSpark(cv, 28, -25, 1)] },
  { ground: true, hip: [-3, -11.5], neck: [0, -19], twist: 0.8, hem: 0.5, head: { face: 'grit', hair: 'rest' }, armN: { to: [-7.5, -9.5] }, armF: { a: [98, 138] }, legN: { to: [-2, -6] }, legF: { to: [4.5, -6] }, order: [seat(24, 7), ...RIDE('legN')], fx: [...dust([-22, -5, 2.5], [-28, -4, 1], [23, -5, 2.5], [29, -4, 1]), cv => fxStar(cv, -25, -22, 0), cv => fxStar(cv, 26, -22, 0)] },
  { box: BOX.stand, ground: true, hip: [1, -15.5], neck: [2, -23.4], twist: 0.9, head: { face: 'awake', hair: 'down' }, armN: { a: [-58, -40] }, armF: { a: [98, 138] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { a: [58, -14], foot: 'down' }, order: [cv => softPillow(cv, -12.5, -8.5, 70, { w: 15, h: 10, bow: 1.5 }), 'armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx: dust([-26, -9, 1], [-31, -6, 1], [25, -9, 1], [30, -6, 1]) },
  { box: BOX.stand, ground: false, hip: [0.5, -16], neck: [-1, -23.9], twist: 1, head: { face: 'joy', hair: 'down', dx: -1, dy: 1 }, armN: { a: [-64, -52] }, armF: { a: [122, 146] }, legN: { a: [-8, -22], foot: 'down' }, legF: { a: [84, 0], foot: 'down' }, order: [cv => softPillow(cv, -16, -10, 60, { w: 15, h: 10, bow: 1.5 }), 'armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx: [cv => fxSpark(cv, 17, -38, 2)] },
];

export const ANIMS = {
  jump: { label: 'Jump', maxLow: 0, group: 'air', note: 'Up on his toes and off he goes, one hand reaching for the stars.', loop: false, ground: false, ceilingToo: true, t: [3, 6, 7, 8], box: BOX.stand, frames: jump },
  fall: { label: 'Fall', maxLow: 0, group: 'air', note: 'Arms flap, hair floats, toes feel for the ground.', hold: 6, ground: false, ceilingToo: true, box: BOX.stand, frames: fall },
  glide: { label: 'Pillow glide', maxLow: 0, group: 'air', note: 'A puffed-up pillow makes a very good parachute.', hold: 12, ground: false, box: BOX.stand, frames: glide },
  slam: { label: 'Pillow Slam', maxLow: 0, group: 'powers', power: 'slam', note: 'Pillow first, straight down. The harder it squashes, the higher he springs.', loop: false, t: [4, 4, 8, 6, 5, 5, 4, 10], box: BOX.crouch, frames: slam },
};
