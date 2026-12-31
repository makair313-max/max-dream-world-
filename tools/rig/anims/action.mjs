// Pillow fighting, getting hurt, falling asleep and winning.
import { BOX } from '../pose.mjs';
import { dot, fxArc, fxSpark, fxStar, fxZ } from '../props.mjs';
import { IX, W, H, paint, key, clean, sweepMask, lineKeys } from '../raster.mjs';
import { BONE, dir } from '../body.mjs';
const R = d => d * Math.PI / 180;
/** Pillow held by its short side: (x, y) = the hand, deg = where the pillow points (0 = forward, 90 = down, -90 = up). */
const held = (x, y, deg, o = {}) => ({ x: x + Math.cos(R(deg)) * (o.d ?? 8), y: y + Math.sin(R(deg)) * (o.d ?? 8), a: deg, ...o });
const HEADFIRST = ['pillow', 'armF', 'legF', 'legN', 'torso', 'armN', 'head'];   // arm and pillow pass behind the head

/** Hand-set pixels after everything else: a list of [x, y, color name] in screen pixels, for one facing (1 = right, -1 = left). */
const touch = (right, left) => cv => (cv.fx > 0 ? right : left).forEach(([x, y, n]) => { cv.idx[cv.at(x, y)] = IX[n]; });
/** boxes: own hitboxes for the frames in which he leaves the standing one: { frame: [middle x, bottom y, width, height] }. */
const clear = (frames, boxes = {}) => frames.map((p, i) => ({ ...p, ...(boxes[i] ? { box: boxes[i] } : {}) }));

// ---- swing ------------------------------------------------------------------------------------------------------------
const swing = [
  { hip: [-1.5, -14], neck: [-3, -21], head: { face: 'grit', hair: 'rest' }, armN: { a: [-110, -160] }, armF: { a: [62, 88] }, legN: { to: [-4, -2] }, legF: { to: [4, -2], foot: 'flat' }, pillow: held(-12, -25, -155, { z: 'back' }) },
  { hip: [0, -14.8], neck: [0.5, -22.2], head: { face: 'grit', hair: 'fwd' }, armN: { to: [-7.5, -26] }, armF: { a: [50, 80] }, legN: { to: [-4, -2] }, legF: { to: [6, -4], foot: 'flat' }, order: HEADFIRST, pillow: held(-7, -27.5, -100) },
  { hip: [2, -13.5], neck: [5, -20.5], twist: 0.1, head: { face: 'grit', hair: 'back' }, armN: { to: [13, -19.5] }, armF: { a: [-75, -45] }, legN: { to: [-4, -2] }, legF: { to: [10, -2] }, order: HEADFIRST, pillow: held(13.5, -20.5, -46), fx: [c => fxArc(c, 3, -17, 26, -122, -44, 7, 'sky', 'back')] },
  { hip: [4.5, -13], neck: [9.5, -19], twist: -0.3, head: { face: 'grit', hair: 'back2' }, armN: { to: [17.5, -16.5] }, armF: { a: [-95, -75] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [10, -2] }, pillow: held(18.5, -16.5, 4), fx: [c => fxArc(c, 8, -16, 27, -92, -8, 6, 'sky', 'back'), c => fxSpark(c, 38, -16, 3)] },
  { hip: [4, -12], neck: [8.5, -17.5], twist: -0.2, head: { face: 'grit', hair: 'fwd' }, armN: { to: [14.5, -10] }, armF: { a: [-75, -45] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [10, -2] }, pillow: held(15.5, -10, 18), fx: [c => fxArc(c, 8, -13, 23, -38, 8, 3, 'sky', 'back')] },
  { hip: [1, -14.5], neck: [2, -21.5], twist: 0.3, head: { hair: 'rest' }, armN: { to: [6.5, -13] }, armF: { a: [-80, -56] }, legN: { to: [-4, -2] }, legF: { to: [6, -4] }, pillow: held(7.5, -12.5, 28, { z: 'back' }) },
];

// ---- hurt -------------------------------------------------------------------------------------------------------------
const dizzy = (cx, cy, turn, n = 3) => Array.from({ length: n }, (_, i) => c => { const a = R(turn + i * 120); fxStar(c, cx + Math.cos(a) * 12, cy + Math.sin(a) * 3.5, 0); });
const hurt = [
  { hip: [-2.5, -14.5], neck: [0.5, -21], twist: 0, head: { face: 'hurt', hair: 'fwd' }, armN: { a: [50, 75] }, armF: { a: [85, 105] }, legN: { a: [30, 25] }, legF: { a: [55, 45] }, fx: dizzy(2, -36, -10, 1) },
  { hip: [-6, -14], neck: [-2.5, -21], twist: 0.3, hem: 1, head: { face: 'hurt', hair: 'fwd' }, armN: { a: [60, 80] }, armF: { a: [100, 120] }, legN: { a: [50, 35] }, legF: { a: [92, 80] }, fx: dizzy(-2, -40, 30) },
  { hip: [-5.5, -14], neck: [-3, -21], twist: 0, hem: 1, head: { face: 'hurt', hair: 'up' }, armN: { a: [45, 85] }, armF: { a: [78, 118] }, legN: { a: [38, 20] }, legF: { a: [72, 48] }, fx: dizzy(-3, -46, 90) },
];

// ---- defeated ---------------------------------------------------------------------------------------------------------
/** A little dust cloud rolling away along the ground: side = which way, age 0 (kicked up), 1 (rolling), 2 (last wisp, off the ground). */
const DUST = [['.###...', '#####..', '#######', '.######'], ['..##..', '.####.', '######', '.####.'], ['.##.', '####', '.##.', '....']];
const dust = (x, side, age) => cv => {
  const on = (i, j) => (DUST[age][j] || '')[i] === '#';
  DUST[age].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (on(i, j)) { // lit from the top left of the screen
    const q = side * cv.fx, lit = !on(i, j - 1) || !on(i - q, j), dim = !on(i, j + 1) || !on(i + q, j);
    dot(cv, x + side * i, j + 1 - DUST[age].length, lit ? 'P4' : dim ? 'P2' : 'P3');
  } });
};
/** Round pajama seat, for poses on his front. Goes after the near leg in the order: it fills in around the thigh so both are one piece. */
const seat = (r = 3.6) => (cv, c) => {
  const m = new Map(), x0 = (c.hpN[0] + c.hpF[0]) / 2, y0 = (c.hpN[1] + c.hpF[1]) / 2;
  for (let y = Math.ceil(y0 - r); y <= y0 + r; y++) for (let x = Math.ceil(x0 - r); x <= x0 + r; x++) {
    const nx = (x - x0) / r, ny = (y - y0) / r, i = cv.at(x * cv.fx, y * cv.fy);
    if (Math.hypot(nx, ny) <= 1.02 && !(cv.kind[i] === 1 && cv.own[i] === c.ID.legN)) m.set(key(x, y), { nx: nx * 0.9, ny: ny * 0.9, u: 0, k: 0, s: 0 });
  }
  paint(cv, m, c.ID.torso, () => 'blue', { inner: 0, max: 3, join: { ids: [c.ID.legN], upto: 9 } });
};
/** A leg stretched out behind him on the ground, same bones as the rig: thigh and shin angle, short trouser leg, a bit of ankle and
 *  the bare sole, heel up and toes on the ground. It draws the legs of the two lying frames; their legN and legF only fill the pose. */
const SOLE = ['.kk.', 'k33k', 'k33k', 'k32k', '.kk.'];
const lie = (far, a, b, ox = 0) => (cv, c) => {
  const h = far ? c.hpF : c.hpN, d1 = dir(a), d2 = dir(b), k = [h[0] + d1[0] * BONE.thigh, h[1] + d1[1] * BONE.thigh], at = l => [k[0] + d2[0] * l, k[1] + d2[1] * l];
  const id = far ? c.ID.legF : c.ID.legN, fid = far ? c.ID.footF : c.ID.footN, rel = far ? -1 : 0, max = far ? 2 : 3, cuff = at(BONE.shin - 3), e = at(BONE.shin), x = Math.round(e[0]) - 3 + ox, y = Math.round(e[1]) - 2;
  paint(cv, sweepMask([cuff, e], [2, 2]), fid, () => ({ mat: 'skin', rel }), { inner: 0, max });
  SOLE.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') cv.set(x + i, y + j, 'S' + (q === 'k' ? 0 : +q - (far ? 1 : 0)), q === 'k' ? 2 : 1, fid, q === 'k' ? 'skin' : 'face'); }));
  for (const j of [0, 1]) cv.set(x + 3, Math.round(e[1] - 0.5) + j, 'S' + (3 - j - (far ? 1 : 0)), 1, fid, 'skin'); // the ankle runs into the heel
  const line = lineKeys([h, k, cuff]); paint(cv, clean(sweepMask([h, k, cuff], [4, 4, 4])), id, (v, px, py) => ({ mat: line.has(key(px, py)) ? 'pale' : 'blue', rel }), { inner: 0, max });
};
/** The far knee mostly hides behind the near one: without its stripe the little piece that shows stays calm. Goes right after 'legF'. */
const plainFar = (cv, c) => { for (let i = 0; i < cv.idx.length; i++) if (cv.own[i] === c.ID.legF && cv.kind[i] === 1 && cv.mat[i] === 'pale') { cv.idx[i] = IX.B2; cv.mat[i] = 'blue'; } };
const HUG = ['legF', 'armF', 'legN', 'torso', 'pillow', 'head', 'armN'], PRONE = ['legF', 'torso', 'legN', seat(), 'pillow', 'armF', 'head', 'armN'];
/** The back of his shirt when he lies flat: one even band from the seat to the collar, stripes running along the spine, hem over the seat. */
const shirt = (cv, c) => {
  const [hx, hy] = c.hip, [nx, ny] = c.neck, m = clean(sweepMask([[hx, hy], [nx + 1, ny]], [8, 7]));
  paint(cv, m, c.ID.torso, v => (v.k === -1 || v.k === 2 ? 'pale' : 'blue'), { inner: 0, max: 3 });
};
const FLAT = (far, near, r) => [far, near, seat(r), 'pillow', 'armF', shirt, 'head', 'armN']; // flat on his front
const defeated = [
  { hip: [-0.5, -14.5], neck: [1.5, -21], head: { face: 'half', hair: 'fwd', dy: 1 }, armN: { a: [15, 80] }, armF: { a: [50, 80] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, order: HUG, pillow: { x: 7.5, y: -12.5, a: 84 } },
  { hip: [-1.5, -14.5], neck: [-3.5, -21.5], head: { face: 'yawn', hair: 'rest' }, armN: { a: [20, 75] }, armF: { a: [106, 154] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, order: ['armF', 'legF', 'legN', 'torso', 'head', 'pillow', 'armN'], pillow: { x: 4.5, y: -13.5, a: 82 } },
  { hip: [-1, -14], neck: [2, -20.5], hem: 1, head: { face: 'closed', hair: 'fwd', dy: 1 }, armN: { a: [30, 90] }, armF: { a: [60, 90] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, order: HUG, pillow: { x: 7.5, y: -13.5, a: 80 } },
  { hip: [0.5, -10], neck: [3, -16.5], hipTwist: 0.7, hem: 0, head: { face: 'closed', hair: 'up' }, armN: { a: [30, 90] }, armF: { a: [84, 92] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -3], foot: 'toe' }, order: ['legF', 'armF', 'torso', 'pillow', 'legN', seat(), 'head', 'armN'], pillow: { x: 9, y: -11.5, a: 76 } },
  { post: touch([], [[-11, -7, 'P2'], [-10, -7, 'P0'], [-9, -7, 'B0']]), hip: [1.5, -9.5], neck: [8, -14], twist: 0.3, hipTwist: 0.9, hem: 1, head: { face: 'closed', hair: 'up2', dx: 2 }, armN: { a: [50, 80] }, armF: { a: [70, 90] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -3], foot: 'toe' }, order: ['legF', plainFar, 'armF', 'torso', 'legN', seat(), 'pillow', 'head', 'armN'], pillow: { x: 17, y: -7, a: 35, h: 9 } },
  { hip: [1.5, -12], neck: [8.5, -8], twist: 0.2, hipTwist: 0.4, hem: 0, head: { face: 'closed', hair: 'up2', dx: 5 }, armN: { a: [10, 80] }, armF: { a: [70, 80] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [3.4, -3], foot: 'toe' }, order: PRONE, pillow: { x: 16, y: -4, a: 0, w: 18, h: 7 }, fx: [dust(27, 1, 0)] },
  { hip: [-1, -7], neck: [8, -5.5], twist: 0.4, hipTwist: -0.4, head: { face: 'closed', hair: 'down', dx: 5, dy: -1.5 }, armN: { a: [0, 88] }, armF: { to: [14.5, -5] }, legN: { a: [-60, -90] }, legF: { a: [-85, -100] }, order: FLAT(lie(1, -65, -90, -1), lie(0, -55, -90), 3.8), pillow: { x: 16, y: -4, a: 0, w: 16, h: 8 }, fx: [dust(28, 1, 1)] },
  { hip: [-1.5, -5], neck: [8, -5], twist: 0.6, hipTwist: -0.4, head: { face: 'content', hair: 'rest', dx: 5, dy: -2 }, armN: { a: [0, 88] }, armF: { to: [14.5, -5] }, legN: { a: [-75, -90] }, legF: { a: [-88, -92] }, order: FLAT(lie(1, -80, -90, -1), lie(0, -75, -90), 4.3), pillow: { x: 16, y: -4, a: 0, w: 16, h: 8 }, fx: [c => fxZ(c, 23, -26, 1), c => fxZ(c, 19, -35, 1), c => fxZ(c, 25, -44, 2)] },
];

// ---- victory ----------------------------------------------------------------------------------------------------------
const SHIRT = ['armF', 'legF', 'legN', 'torso', 'head', 'armN']; // the shirt hangs over the bent knees
const PROUD = { armN: { a: [-55, -165] }, armF: { a: [48, -50] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] } };
const victory = [
  { hip: [-2.5, -11], neck: [1.5, -17.2], hem: 1, order: SHIRT, head: { face: 'happy', hair: 'up' }, armN: { a: [-50, -30] }, armF: { a: [-10, 30] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: held(-9, -10, 165, { z: 'back' }) },
  { ground: false, hip: [0, -19], neck: [0.5, -27], head: { face: 'joy', hair: 'down' }, armN: { a: [-40, -20] }, armF: { a: [115, 145] }, legN: { a: [-15, -15], foot: 'down' }, legF: { a: [10, -5], foot: 'down' }, pillow: held(-8, -17, 130, { z: 'back' }) },
  { ground: false, hip: [0, -28], neck: [0, -35.5], twist: 1.1, head: { face: 'joy', hair: 'rest', dx: -1 }, armN: { a: [-80, -90] }, armF: { a: [130, 165] }, legN: { a: [-25, -75], foot: 'toe' }, legF: { a: [65, -10], foot: 'down' }, pillow: held(-12, -32, -175, { z: 'back' }) },
  { ground: false, hip: [0, -20], neck: [0.5, -27.5], head: { face: 'happy', hair: 'up2' }, armN: { a: [-110, -150] }, armF: { a: [115, 145] }, legN: { a: [0, -20], foot: 'down' }, legF: { a: [35, 5], foot: 'flat' }, pillow: held(-10, -32, -120, { z: 'back' }) },
  { hip: [-2.5, -10.5], neck: [2, -16.2], hem: 1, order: SHIRT, head: { face: 'happy', hair: 'down' }, armN: { a: [-62, -50] }, armF: { a: [62, 95] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: held(-11, -10, 195, { z: 'back' }), fx: [dust(-9, -1, 0), dust(10, 1, 0)] },
  { hip: [0, -15], neck: [0.5, -22.8], head: { face: 'joy', hair: 'rest' }, armN: { a: [-112, -148] }, armF: { a: [112, 148] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: { x: 0, y: -47, a: 20, z: 'back' }, loose: 2, fx: [dust(-12, -1, 1), dust(13, 1, 1)] },
  { hip: [0, -14.8], neck: [0.5, -21.7], head: { face: 'joy', hair: 'up' }, armN: { a: [-110, -150] }, armF: { a: [110, 150] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: { x: 0, y: -54, a: 110, z: 'back' }, loose: 2, fx: [dust(-15, -1, 2), dust(16, 1, 2), c => fxArc(c, 0, -54, 13, -60, 20, 2, 'sky', 'back'), c => fxArc(c, 0, -54, 13, 120, 200, 2, 'sky', 'back')] },
  { hip: [-0.5, -14], neck: [0, -21], head: { face: 'happy', hair: 'fwd' }, armN: { a: [-125, -175] }, armF: { a: [35, 50] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, order: HEADFIRST, pillow: held(-7, -26, -100) },
  { ...PROUD, post: touch([[-6, -24, 'P0'], [-5, -23, 'S0']], [[6, -24, 'P0'], [5, -23, 'S0']]), hip: [0, -14.8], neck: [0, -21.5], head: { face: 'happy', hair: 'down' }, pillow: held(-6.5, -18.7, -140, { z: 'back', d: 9 }), fx: [c => fxStar(c, 17, -37, 0), c => fxSpark(c, -19, -37, 2), c => fxSpark(c, 20, -26, 1)] },
  { ...PROUD, post: touch([[-6, -25, 'P0'], [-5, -24, 'S0']], [[6, -25, 'P0'], [5, -24, 'S0']]), hip: [0, -15], neck: [0, -22.3], head: { face: 'happy', hair: 'rest' }, pillow: held(-6.5, -19.5, -140, { z: 'back', d: 9 }), fx: [c => fxStar(c, 17, -38, 1), c => fxSpark(c, -19, -38, 1), c => fxSpark(c, 20, -26, 2)] },
];
export const ANIMS = {
  swing: { label: 'Pillow swing', group: 'action', note: 'A big fluffy swing from over the shoulder.', t: [5, 2, 2, 3, 4, 4], loop: false, box: BOX.stand, frames: clear(swing, { 2: [3, 0, 12, 31], 3: [8, 0, 14, 29], 4: [6, 0, 14, 27] }) },
  hurt: { label: 'Ouch', group: 'action', note: 'Knocked back with a few dizzy stars.', t: [4, 7, 7], loop: false, ground: false, box: BOX.stand, frames: clear(hurt, { 0: [1, -2, 12, 30], 1: [-1, -3, 14, 29], 2: [-1, -1, 12, 31] }) },
  defeated: { label: 'Too sleepy', group: 'action', note: 'He never loses, he just nods off on his pillow.', t: [9, 12, 10, 5, 4, 9, 8, 30], loop: false, box: BOX.stand, frames: clear(defeated, { 1: [-1, 0, 12, 32], 3: [2, 0, 14, 28], 4: [6, 0, 20, 26], 5: [8, 0, 24, 20], 6: [6, 0, 28, 15], 7: [6, 0, 28, 14] }) },
  victory: { label: 'Hooray!', group: 'action', note: 'Dream saved, pillow on the shoulder.', t: [6, 3, 8, 4, 5, 4, 8, 4, 10, 14], seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 9], loop: false, box: BOX.stand, frames: clear(victory, { 0: [0, 0, 14, 28], 1: [0, -3, 12, 33], 2: [-1, -15, 14, 31], 3: [0, -4, 12, 34], 4: [0, 0, 14, 26] }) },
};
