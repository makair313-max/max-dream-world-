// Power moves, part B: Firework Throw, Frost Breath, Night Light, Lucid Form.
import { BOX, STAND } from '../pose.mjs';
import { BONE, dir } from '../body.mjs';
import { ik, snap, paint, clean, sweepMask } from '../raster.mjs';
import * as P from '../props.mjs';

const LIMBS = ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], CHEST = ['legF', 'legN', 'torso', 'armF', 'head', 'armN'], KNEE = ['legF', 'armF', 'torso', 'legN', 'head', 'armN'], TAU = 2 * Math.PI;
/** Middle of the fist of a posed arm (same bones as body.mjs), so props sit exactly in the hand. */
function fist(spec, root) {
  let j, e;
  if (spec.to) { const r = ik(root, spec.to, BONE.upper, BONE.fore, spec.bend ?? -1); j = r.joint; e = r.end; }
  else { const a = dir(spec.a[0]), b = dir(spec.a[1]); j = [root[0] + a[0] * BONE.upper, root[1] + a[1] * BONE.upper]; e = [j[0] + b[0] * BONE.fore, j[1] + b[1] * BONE.fore]; }
  const k = snap(j), q = snap(e), l = Math.hypot(q[0] - k[0], q[1] - k[1]) || 1;
  return [Math.round(q[0] + (q[0] - k[0]) / l), Math.round(q[1] + (q[1] - k[1]) / l)];
}
const spark = (x, y, s, tone, layer) => cv => P.fxSpark(cv, x, y, s, tone, layer);
const flake = (x, y, s) => cv => P.fxFlake(cv, x, y, s);
const dots = (c, list, layer = 'back') => cv => { for (const [x, y] of list) P.dot(cv, x, y, c, layer); };

// ---------------------------------------------------------------- Firework Throw
// The rocket gets a stick to hold it by. Its anchor is the end of the stick; rot = quarter turns (0 nose up, 1 nose forward, 3 nose back).
const ROCKET = [...P.ROCKET, '..q..', '..q..', '..q..'];
const turn = (dx, dy, rot) => { for (let q = 0; q < rot; q++) [dx, dy] = [-dy, dx]; return [dx, dy]; };
const rocketAt = (cv, x, y, rot) => { const d = turn(0, -5, rot); P.drawing(cv, ROCKET, x + d[0], y + d[1], 11, rot); };
/** Put the rocket in his near hand. at = the part it is drawn just behind; fuse = list of [dx, dy, size] sparks around the burning end (nose up). */
const armed = (pose, rot, at = 'armN', fuse = []) => {
  const order = [...(pose.order || LIMBS)]; let g = [0, 0];
  order.splice(order.indexOf(at), 0, (cv, c) => { g = fist(pose.armN, c.shN); rocketAt(cv, g[0], g[1], rot); });
  const fx = cv => fuse.forEach(([dx, dy, s, tone]) => { const d = turn(dx, dy, rot); P.fxSpark(cv, g[0] + d[0], g[1] + d[1], s, tone || 'gold', s ? 'front' : 'back'); });
  return { ...pose, order, fx: [fx, ...(pose.fx || [])] };
};
/** Short sparks that jump away from the hand at the moment of release. */
const burst = (x, y) => cv => { for (const [a, r0, r1, c] of [[-112, 6, 7, 'Y2'], [-80, 6, 8, 'Y3'], [-48, 6, 8, 'Y3'], [48, 6, 8, 'Y3'], [80, 6, 8, 'Y3'], [112, 6, 7, 'Y2'], [-64, 11, 11, 'K2'], [-30, 12, 12, 'K2'], [30, 12, 12, 'K2'], [64, 11, 11, 'K2']]) for (let r = r0; r <= r1; r++) P.dot(cv, x + Math.cos(a / 360 * TAU) * r, y + Math.sin(a / 360 * TAU) * r, r === r0 && r1 > r0 ? 'Y4' : c); };
const firework = [
  armed({ ...STAND, hip: [-0.5, -14], neck: [0.5, -21], head: { face: 'sleepy' }, armN: { a: [-56, -8] }, armF: { a: [22, 34] } }, 3, 'legN'),
  armed({ ...STAND, hip: [0, -15], neck: [0, -22.5], twist: -0.4, head: { face: 'happy', hair: 'down' }, armN: { a: [54, 112] }, armF: { a: [-50, -14] } }, 0, 'armN', [[4, -4, 1], [6, -7, 0], [6, -1, 0]]),
  armed({ ...STAND, hip: [-2.5, -15], neck: [-5, -21.8], twist: 0.8, head: { face: 'awake', hair: 'fwd' }, armN: { a: [-50, -72] }, armF: { a: [96, 112] }, legF: { a: [74, -10], foot: 'down' } }, 3, 'armN', [[4, -3, 1], [7, -5, 0], [2, -6, 0]]),
  armed({ ...STAND, hip: [1, -13], neck: [-1, -20], twist: 1, head: { face: 'grit', hair: 'up' }, armN: { a: [-95, -140] }, armF: { a: [88, 98] }, legN: { to: [-3, -2] }, legF: { to: [9, -2], foot: 'heel' } }, 0, 'armN', [[-4, -3, 1], [-6, 0, 0], [-7, -5, 0]]),
  { ...STAND, loose: 2, hip: [3.5, -12.5], neck: [7, -19], twist: -0.4, head: { face: 'grit', hair: 'back2' }, armN: { a: [98, 94] }, armF: { a: [-66, -84] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [9, -2] }, order: [...LIMBS, cv => P.drawing(cv, P.ROCKET, 36, -20, 11, 1)],
    fx: [cv => P.fxFlame(cv, 32, -20, 180, 8, 4, 0), burst(19, -19), spark(31, -30, 2, 'gold'), spark(30, -10, 1, 'pink')] },
  { ...STAND, hip: [4.5, -12], neck: [9, -18], twist: -0.5, head: { face: 'awake', hair: 'fwd' }, armN: { a: [62, 34] }, armF: { a: [-92, -64] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [9, -2] },
    fx: [spark(27, -23, 1, 'gold'), dots('K2', [[34, -20], [23, -29], [28, -14]]), dots('Y3', [[32, -26], [39, -20], [33, -15]]), dots('Y2', [[45, -20]])] },
  { ...STAND, hip: [2, -14], neck: [3.5, -21], twist: 0.6, head: { hair: 'back' }, armN: { a: [-34, -6] }, armF: { a: [34, 50] }, legN: { to: [-3, -2] }, legF: { to: [6, -4] }, fx: [dots('Y3', [[28, -24]]), dots('Y2', [[35, -14]])] },
  { ...STAND, hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-12, 6] }, armF: { a: [20, 22] } },
];

// ---------------------------------------------------------------- Frost Breath
/** Icy mist: overlapping balls lit as one cloud, with bright streams swirling through it. list = [distance, up/down, radius] measured from the lips; streams = [start, end, spread -1..1, phase]; loose = separate wisps instead of one cone. */
const mist = (neck, list, streams = [], extra = [], loose = false) => cv => {
  const x = Math.round(neck[0]) + 3, y = Math.round(neck[1]) - 2, best = new Map();
  for (const [u, v, r] of list) for (let j = Math.floor(v - r); j <= v + r + 1; j++) for (let i = Math.floor(u - r); i <= u + r + 1; i++) {
    const d2 = (i - u) ** 2 + (j - v) ** 2; if (d2 > r * r + 0.3) continue; const h = Math.sqrt(Math.max(0, r * r - d2)) + r * 0.15, k = i + ',' + j, b = best.get(k), w = 1.5 + u * 0.3;
    if (!b || h > b.h) best.set(k, { h, i, j, l: (-(i - u) * 0.6 * cv.fx - (j - v) * 0.8 * cv.fy) / r * (loose ? 1 : 0.6) - (loose ? 0 : j / w * 0.5 * cv.fy) });
  }
  const at = (i, j) => best.get(i + ',' + j), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [k, b] of [...best]) if (N4.filter(([a, c]) => at(b.i + a, b.j + c)).length < 2) best.delete(k); // no spikes on the edge
  for (const b of best.values()) b.t = b.l > 0.5 ? 'I4' : b.l > -0.3 ? 'I3' : 'I2';
  for (const b of best.values()) { const cnt = {}; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const q = at(b.i + a, b.j + c); if (q) cnt[q.t] = (cnt[q.t] || 0) + 1; } b.u = cnt[b.t] > 2 ? b.t : Object.entries(cnt).sort((p, q) => q[1] - p[1])[0][0]; } // no stray pixels inside
  for (const { i, j, u } of best.values()) P.dot(cv, x + i, y + j, u, 'front');
  for (const [u0, u1, f, ph] of streams) for (let i = u0; i <= u1; i++) { const j = Math.round(f * (1 + i * 0.24) + Math.sin(i * 0.42 + ph) * i * 0.06); if (best.has(i + ',' + j)) P.dot(cv, x + i, y + j, 'I4', 'front'); }
  for (const [k, u, v, s] of extra) k === 'f' ? P.fxFlake(cv, x + u, y + v, s) : P.fxSpark(cv, x + u, y + v, s, 'ice');
};
/** Two bright rows that leave the lips. */
const lips = (neck, l) => cv => { const x = Math.round(neck[0]) + 3, y = Math.round(neck[1]) - 2; for (let k = 0; k < l; k++) { P.dot(cv, x + k, y, 'I4', 'front'); P.dot(cv, x + k, y + 1, 'I3', 'front'); } };
/** Cold air streaming into his mouth: list of [distance, up/down, length], every wisp points at the lips and is brightest there. */
const inhale = (neck, list) => cv => { const x = Math.round(neck[0]) + 3, y = Math.round(neck[1]) - 2; for (const [u, v, l] of list) for (let k = 0; k < l; k++) P.dot(cv, x + u + k, y + Math.round(v * (u + k) / u), k < l * 0.4 ? 'I4' : k < l * 0.75 ? 'I3' : 'I2'); };
/** Brr: a tiny zigzag next to his shoulder. */
const shiver = (x, y) => dots('I4', [[x, y], [x + 1, y + 1], [x, y + 2], [x + 1, y + 3]]);
const N1 = [-1, -22.3], N2 = [-2, -22.8], N3 = [3, -19.5], N4 = [4, -18.5], N5 = [4.5, -18.5];
const frost = [
  { ...STAND, hip: [-0.5, -14], neck: [0, -20.5], order: CHEST, head: { face: 'closed' }, armN: { a: [-42, 86] }, armF: { a: [46, -72] }, fx: [shiver(-12, -20), shiver(12, -21)] },
  { ...STAND, hip: [0, -15], neck: N1, order: CHEST, head: { face: 'puff', hair: 'down' }, armN: { a: [-46, 70] }, armF: { a: [50, -60] }, fx: [inhale(N1, [[12, -6, 5], [16, 0, 6], [12, 5, 5]])] },
  { ...STAND, hip: [0.5, -15], neck: N2, order: CHEST, head: { face: 'puff', hair: 'fwd' }, armN: { a: [-62, 78] }, armF: { a: [66, -64] }, fx: [inhale(N2, [[8, -3, 4], [10, 0, 5], [8, 3, 4]])] },
  { ...STAND, hip: [-1.5, -13], neck: N3, twist: 0.6, hipTwist: 0.6, hem: 0.6, order: KNEE, head: { face: 'blow', hair: 'back' }, armN: { to: [0, -10.5] }, armF: { to: [5.5, -9.5] }, fx: [mist(N3, [[3, 0.5, 1.2], [6, 0.5, 1.8], [9, 0.5, 2.5], [11, 0, 2.6]], [[2, 9, 0, 0]], [['s', 16, -4, 1]]), lips(N3, 3)] },
  { ...STAND, hip: [-2, -12], neck: N4, twist: 0.6, hipTwist: 0.6, hem: 0.6, order: KNEE, head: { face: 'blow', hair: 'back2' }, armN: { to: [0.5, -9.6] }, armF: { to: [5.5, -8.5] }, fx: [mist(N4, [[3, 0.5, 1.2], [6, 0.5, 1.8], [9, 0.5, 2.5], [13, -1, 3], [13, 2.5, 2.6], [17, -2.8, 3.2], [16, 3.4, 3], [20, 0.8, 3.4], [22, -1, 2.6]], [[2, 13, 0, 0.6], [12, 21, 0.55, 2], [10, 18, -0.5, 1]], [['f', 21, -9, 1], ['s', 26, 5, 1]]), lips(N4, 3)] },
  { ...STAND, hip: [-1.5, -12], neck: N5, twist: 0.6, hipTwist: 0.6, hem: 0.6, order: KNEE, head: { face: 'blow', hair: 'back' }, armN: { to: [0.5, -9.6] }, armF: { to: [5.5, -8.5] }, fx: [mist(N5, [[3, 0.5, 1.2], [6, 0.5, 1.8], [9, 0.5, 2.5], [13, -1, 2.9], [13, 2.5, 2.7], [17, -2.5, 3.3], [17, 3, 3.3], [21, 0, 4], [19, -4.2, 3], [22.5, -5.4, 3.1], [21, 5.4, 3.2], [25, -2.6, 3.6], [25, 3, 3.6], [29, -0.5, 3.2], [28, 4.5, 2.2]], [[2, 12, 0, 1.8], [11, 25, -0.62, 0], [14, 27, 0.6, 2.6], [16, 28, 0, 1]], [['f', 28, -11, 2], ['s', 33, 9, 2], ['f', 35, -5, 1]]), lips(N5, 3)] },
  { ...STAND, hip: [-0.5, -14], neck: [1, -21], order: CHEST, head: { face: 'closed', hair: 'rest' }, armN: { a: [-36, 90] }, armF: { a: [44, -88] }, fx: [shiver(-12, -21), shiver(13, -20), mist([4, -18.5], [[12, 2, 1], [14, 1.4, 1.5], [17, 1.2, 1.9], [20, 2, 1], [21, -4, 1.2], [24, -5, 2], [27.4, -5.4, 2.3], [31, -4, 1.4], [33, -4, 1], [23, 6, 1], [25.4, 5.4, 1.7], [28.6, 5, 2], [31.6, 6, 1], [34, 1, 1], [36, 0.4, 1.7], [39, 0, 2], [42, 1, 1]], [], [['f', 31, -11, 1], ['s', 37, 8, 1], ['f', 44, -5, 0]], true)] },
  { ...STAND, hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-20, 10] }, armF: { a: [24, 26] }, fx: [flake(23, -16, 1), flake(33, -23, 0), flake(38, -14, 0)] },
];

// ---------------------------------------------------------------- Night Light
const LAMP = [...P.LAMP, '..o2o...', '..o1o...', '..o1o...', '..o1o...'];
/** Chin up: his usual awake eyes, nose and mouth sit one row higher, so he really looks up at the lamp. */
const FACEUP = { 8: '.....ee..ee', 9: '....ewE..wEe', 10: '.....wE..wE', 11: '...c....q..c', 12: '.......pp' }, FACEPAL = { e: 'E0', E: 'E1', w: 'EW', c: 'C1', q: 'S2', p: 'S1' };
const lookUp = neck => (cv, c) => { for (const [j, row] of Object.entries(FACEUP)) [...row].forEach((ch, i) => { if (FACEPAL[ch]) cv.set(Math.round(neck[0]) + i - 7, Math.round(neck[1]) + +j - 14, FACEPAL[ch], 1, c.ID.head, 'face'); }); };
/** Rings of light: short arcs that travel outward from the lamp. Only the open sky side is drawn, so nothing tangles with his hair. */
const RAYS = [-112, -68, -24, 20, 64];
const lampGlow = (g, i) => cv => {
  for (const q of [0, 0.5]) { const p = (i / 8 + q) % 1, r = 8.5 + p * 9, half = 13 - p * 9; for (const m of RAYS) for (let a = m - half; a <= m + half; a += 2) P.dot(cv, g[0] + Math.cos(a / 360 * TAU) * r, g[1] + Math.sin(a / 360 * TAU) * r, p < 0.35 ? 'Y4' : p < 0.7 ? 'Y3' : 'Y2'); }
  for (const [a, q, big, r0] of [[-46, 0, 2, 14], [-134, 0.4, 1, 11], [42, 0.65, 1, 12]]) { const p = (i / 8 + q) % 1, r = r0 + p * 5; if (p < 0.8) P.fxSpark(cv, g[0] + Math.cos(a / 360 * TAU) * r, g[1] + Math.sin(a / 360 * TAU) * r, p < 0.2 || p > 0.6 ? 0 : p > 0.3 && p < 0.55 ? big : 1, 'gold', 'back'); }
};
const light = Array.from({ length: 8 }, (_, i) => {
  const neck = [-0.5, i > 1 && i < 6 ? -23 : -22], s = Math.sin((i - 1) / 8 * TAU);
  const pose = { ...STAND, hip: [0, -15], neck, head: { face: 'own', hair: ['rest', 'rest', 'down', 'down', 'rest', 'rest', 'up', 'up'][i] }, armN: { a: [-46, 30] }, armF: { a: [101 + s * 3, 135 + s * 5] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] } };
  const g = [12, -33];
  const lamp = (cv, c) => { const [x, y] = fist(pose.armF, c.shF); g[0] = x + 1; g[1] = y - 9; P.drawing(cv, LAMP, x + 1, y - 5); };
  return { ...pose, order: [lamp, ...LIMBS], post: lookUp(neck), fx: [cv => lampGlow(g, i)(cv)] };
});

// ---------------------------------------------------------------- Lucid Form
const LY = [0, -1, -2, -2, -1, 0, 1, 1], ORB = { x: 0.5, y: -16.5, rx: 19, ry: 6 };
/** Three little comets circle him. They pass behind him in the far half of the ring and in front of him in the near half. Tail bits keep an even distance on the ring. */
const TAIL = [[6, 'a'], [9.5, 'b'], [12.5, 'c'], [15.5, 'b']];
const orbit = i => cv => {
  const put = [], add = (a, what) => { const z = Math.sin(a); put.push([z, ORB.x + Math.cos(a) * ORB.rx, ORB.y + z * ORB.ry, what]); };
  for (let n = 0; n < 3; n++) {
    let a = (n * 120 + i * 15) / 360 * TAU, d = 0, q = 0; add(a, 'star');
    while (q < TAIL.length) { d += Math.hypot(Math.sin(a) * ORB.rx, Math.cos(a) * ORB.ry) * 0.01; a -= 0.01; if (d >= TAIL[q][0]) add(a, TAIL[q++][1]); }
  }
  for (const [z, x, y, what] of put.sort((p, q) => p[0] - q[0])) {
    const layer = z > 0 ? 'front' : 'back';
    if (what === 'star') z > -0.3 ? P.fxStar(cv, x, y, 0, layer) : P.fxSpark(cv, x, y, 1, 'gold', layer);
    else if (what === 'a' && z > -0.3) P.fxSpark(cv, x, y, 1, 'cyan', layer); else P.dot(cv, x, y, what === 'b' ? 'K2' : 'Z1', layer);
  }
};
/** The shirt tails float up and out like fins. */
const tails = (l, r) => (cv, c) => { for (const [s, v] of [[1, r], [-1, l]]) paint(cv, clean(sweepMask([[c.hip[0] + s * 2, c.hip[1] + 0.5], [c.hip[0] + s * 6, c.hip[1] + 1 + v]], [4, 2])), c.ID.torso, () => ({ mat: 'blue', rel: s > 0 ? -1 : 0 }), { inner: 0, max: s > 0 ? 2 : 3 }); };
const lucid = Array.from({ length: 8 }, (_, i) => {
  const w = i / 8 * TAU, y = LY[i], s = Math.sin(w + 0.3), t = Math.sin(w - 0.7);
  return { hip: [0, -18 + y], neck: [0.5, -25.5 + y], hem: 1.5, order: ['armF', 'legF', 'legN', tails(-1.2 - t, -1.2 - t), 'torso', 'head', 'armN'], head: { face: 'awake', hair: ['up', 'up', 'up', 'upback', 'up2', 'up2', 'up2', 'upback'][i] }, armN: { a: [-90 - s * 9, -99 - t * 17] }, armF: { a: [90 + s * 9, 99 + t * 17] }, legN: { a: [6, -12 - s * 6], foot: 'down' }, legF: { a: [46 + t * 5, -26 + t * 5], foot: 'down' }, fx: [orbit(i)] };
});

export const ANIMS = {
  firework: { label: 'Firework Throw', group: 'powers', note: 'Light the fuse, wind up and let it fly.', power: 'firework', loop: false, t: [6, 8, 6, 6, 4, 7, 6, 7], box: BOX.stand, frames: firework },
  frost: { label: 'Frost Breath', group: 'powers', note: 'One deep breath, then a chilly puff that covers everything in frost.', power: 'frost', loop: false, t: [6, 6, 8, 5, 6, 8, 7, 8], box: BOX.stand, frames: frost },
  light: { label: 'Night Light', group: 'powers', note: 'His little moon lamp keeps the dark away.', power: 'light', t: [7, 7, 7, 7, 7, 7, 7, 7], box: BOX.stand, frames: light },
  lucid: { label: 'Lucid Form', group: 'powers', note: 'He knows that he is dreaming, so he can fly.', power: 'lucid', ground: false, t: [8, 8, 8, 8, 8, 8, 8, 8], box: BOX.stand, frames: lucid },
};
