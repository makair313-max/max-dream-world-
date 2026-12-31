// Power moves, part B: Firework Throw, Frost Breath, Night Light, Lucid Form.
import { BOX, STAND } from '../pose.mjs';
import { BONE, dir } from '../body.mjs';
import { ik, snap, clean, key, unkey } from '../raster.mjs';
import * as P from '../props.mjs';

const LIMBS = ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], CHEST = ['legF', 'legN', 'torso', 'armF', 'head', 'armN'], KICK = ['armF', 'legN', 'torso', 'legF', 'head', 'armN'], TAU = 2 * Math.PI;
const rad = d => d / 360 * TAU;
/** Middle of the fist of a posed arm (same bones as body.mjs), so props sit exactly in the hand. */
function fist(spec, root) {
  let j, e;
  if (spec.to) { const r = ik(root, spec.to, BONE.upper, BONE.fore, spec.bend ?? -1); j = r.joint; e = r.end; }
  else { const a = dir(spec.a[0]), b = dir(spec.a[1]); j = [root[0] + a[0] * BONE.upper, root[1] + a[1] * BONE.upper]; e = [j[0] + b[0] * BONE.fore, j[1] + b[1] * BONE.fore]; }
  const k = snap(j), q = snap(e), l = Math.hypot(q[0] - k[0], q[1] - k[1]) || 1;
  return [Math.round(q[0] + (q[0] - k[0]) / l), Math.round(q[1] + (q[1] - k[1]) / l)];
}
/** Draw something with a fixed left-right direction on screen, so its painted light keeps coming from the top left. draw gets the new x. */
const onScreen = (cv, x, facing, draw) => { const f = cv.fx; cv.fx = facing; draw(x * f * facing); cv.fx = f; };
const spark = (x, y, s, tone, layer) => cv => P.fxSpark(cv, x, y, s, tone, layer);

// ---------------------------------------------------------------- Firework Throw
/** The rocket with the end of its guide stick at (x, y). way: 0 nose up, 1 nose forward, -1 nose back. */
const rocketAt = (cv, x, y, way) => {
  if (way === 0) onScreen(cv, x, 1, X => P.drawing(cv, P.ROCKET, X, y - 5));
  else onScreen(cv, x, way * cv.fx, X => P.drawing(cv, P.ROCKET, X + 5, y, 11, 1));
};
/** Put the rocket in his near hand, drawn just behind the part "at". fuse = [dx, dy, size] of the spark at its burning tail, measured from the fist. */
const armed = (pose, way, at = 'armN', fuse = null) => {
  const order = [...(pose.order || LIMBS)]; let g = [0, 0];
  order.splice(order.indexOf(at), 0, (cv, c) => { g = fist(pose.armN, c.shN); rocketAt(cv, way ? g[0] + way : g[0], way ? g[1] : g[1] - 1, way); });
  const lit = cv => { if (fuse) P.fxSpark(cv, g[0] + fuse[0], g[1] + fuse[1], fuse[2], 'gold'); };
  return { ...pose, order, fx: [lit, ...(pose.fx || [])] };
};
/** Spark tail of the flying rocket: a flame, then sparks that get smaller the older they are. list = [behind, up/down, size, tone]. */
const tail = (x, y, len, ph, list) => cv => { P.fxFlame(cv, x, y, 180, len, 5, ph); for (const [u, v, s, t] of list) P.fxSpark(cv, x - u, y + v, s, t || 'gold', 'back'); };
const firework = [
  armed({ ...STAND, hip: [-0.5, -14], neck: [0, -21], head: { face: 'soft' }, armN: { a: [-56, -8] }, armF: { a: [22, 34] } }, -1, 'legF'),
  armed({ ...STAND, hip: [0, -15], neck: [0, -22.5], twist: -0.4, head: { face: 'happy', hair: 'down' }, armN: { a: [60, 108] }, armF: { a: [-50, -14] } }, 0, 'armN', [6, -3, 1]),
  armed({ ...STAND, hip: [-2, -15], neck: [-4.5, -22], twist: 0.8, order: KICK, head: { face: 'awake', hair: 'fwd' }, armN: { a: [-50, -72] }, armF: { a: [100, 118] }, legF: { a: [100, -12], foot: 'down' } }, -1, 'armN', [-3, -6, 2]),
  armed({ ...STAND, hip: [0.5, -12.8], neck: [-2, -19.4], twist: 1, head: { face: 'grit', hair: 'up' }, armN: { a: [-98, -130] }, armF: { a: [88, 94] }, legN: { to: [-4, -2] }, legF: { to: [9, -2], foot: 'heel' } }, 0, 'armN', [-6, -3, 1]),
  { ...STAND, loose: 2, hip: [3.5, -12.5], neck: [8, -18.5], twist: -0.4, head: { face: 'grit', hair: 'back2' }, armN: { a: [98, 94] }, armF: { a: [-66, -84] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [9, -2] }, order: [...LIMBS, cv => rocketAt(cv, 27, -21, 1)],
    fx: [cv => P.fxArc(cv, 5, -17, 20, -160, -32, 4, 'gold', 'back'), tail(26, -21, 6, 0, [])] },
  { ...STAND, loose: 2, hip: [5.5, -13], neck: [10.5, -18.5], twist: -0.5, head: { face: 'awake', hair: 'fwd' }, armN: { a: [50, 24] }, armF: { a: [-92, -64] }, legN: { a: [-40, -86], foot: 'down' }, legF: { to: [9, -2] }, order: [...LIMBS, cv => rocketAt(cv, 37, -22, 1)],
    fx: [tail(36, -22, 8, 1, [[13, 0, 1]])] },
  { ...STAND, hip: [3, -14], neck: [4.5, -21], twist: 0.6, head: { hair: 'back' }, armN: { a: [-34, -6] }, armF: { a: [34, 50] }, legN: { to: [-4, -2] }, legF: { to: [7, -4] }, fx: [spark(46, -25, 2)] },
  { ...STAND, hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-12, 6] }, armF: { a: [20, 22] }, fx: [spark(46, -25, 1)] },
];

// ---------------------------------------------------------------- Frost Breath
/** Where the breath starts: right in front of his lips. */
const lips = neck => [Math.round(neck[0]) + 3, Math.round(neck[1]) - 2];
/** Icy cloud in three clean tones without an outline: one mass with a bright top edge and a shaded underside. list = round puffs
 *  [distance from the lips, up/down, radius, front]; a front puff also gets its own bright rim against the mass behind it.
 *  jet = length of the two bright rows that leave his mouth. */
const cloud = (neck, list, jet = 0) => cv => {
  const [x, y] = lips(neck), f = cv.fx, m = new Map(), at = (i, j) => m.get(key(i, j)), near = (i, j, fn) => { for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (a || c) fn(at(i + a, j + c)); };
  const each = (u, v, r, fn) => { for (let j = Math.floor(v - r - 2); j <= v + r + 2; j++) for (let i = Math.floor(u - r - 2); i <= u + r + 2; i++) fn(i, j, Math.hypot(i - u, j - v), (-(i - u) * 0.6 * f - (j - v) * 0.8) / r); };
  for (const [u, v, r] of list) each(u, v, r, (i, j, d) => { if (d <= r + 0.2) m.set(key(i, j), { c: 'I3' }); });
  clean(m, 4);
  const all = [...m].map(([k, q]) => [...unkey(k), q]);
  for (const [i, j, q] of all) q.c = !at(i - f, j - 2) || !at(i, j - 1) ? 'I4' : !at(i + f, j + 2) || !at(i, j + 1) ? 'I2' : 'I3';
  for (const [u, v, r, front] of list) if (front) each(u, v, r, (i, j, d, l) => { const q = at(i, j); if (!q || l < 0.35) return; if (d > r + 0.2 && d <= r + 1.7) q.c = 'I2'; else if (d <= r + 0.2 && l > 0.55) q.c = 'I4'; });
  // no crumbs: a tone with fewer than two neighbours of its own takes the tone around it
  for (let p = 0; p < 2; p++) for (const [i, j, q] of all) { const n = {}; near(i, j, o => { if (o) n[o.c] = (n[o.c] || 0) + 1; }); if ((n[q.c] || 0) < 2) q.c = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || q.c; }
  for (const [i, j, q] of all) P.dot(cv, x + i, y + j, q.c);
  for (let k = 0; k < jet; k++) { P.dot(cv, x + k, y, 'I4', 'front'); P.dot(cv, x + k, y + 1, 'I3', 'front'); }
};
const flakes = (neck, list) => cv => { const [x, y] = lips(neck); for (const [u, v, s] of list) P.fxFlake(cv, x + u, y + v, s); };
/** Cold air streaming into his mouth: two curved wisps, one from above and one from below, thick and bright at the end near his lips. from/to = distance. */
const inhale = (neck, from, to, spread) => cv => {
  const [x, y] = lips(neck), n = from - to;
  for (const s of [-1, 1]) for (let k = 0; k <= n; k++) { const v = s * Math.round(spread * ((to + k) / from) ** 1.7), c = k < n * 0.35 ? 'I4' : k < n * 0.7 ? 'I3' : 'I2'; P.dot(cv, x + to + k, y + v, c); if (k > 0 && k < n * 0.55) P.dot(cv, x + to + k, y + v + 1, k < n * 0.3 ? 'I3' : 'I2'); }
};
const N1 = [-1, -22.3], N2 = [-2, -22.8], N3 = [3, -19.5], N4 = [4.5, -18.5], N5 = [5, -18.5], N6 = [1, -21];
const BLOW = { twist: 0.5, hipTwist: 0.7, hem: 1, order: ['legF', 'armF', 'legN', 'torso', 'head', 'armN'] }, BRR = { order: CHEST, armN: { a: [-50, 78] }, armF: { a: [56, -72] } };
const JET = [[4, 0.5, 1.5], [7, 0, 2.2]];
const frost = [
  { ...STAND, hip: [-0.5, -14], neck: [0, -20.8], head: { face: 'closed' }, armN: { a: [-36, 22] }, armF: { a: [38, 34] } },
  { ...STAND, hip: [0, -15], neck: N1, order: CHEST, head: { face: 'puff', hair: 'down' }, armN: { a: [-46, 70] }, armF: { a: [50, -60] }, fx: [inhale(N1, 20, 11, 8), flakes(N1, [[17, 0, 1]])] },
  { ...STAND, hip: [0.5, -15], neck: N2, order: CHEST, head: { face: 'puff', hair: 'fwd' }, armN: { a: [-62, 78] }, armF: { a: [66, -64] }, fx: [inhale(N2, 16, 8, 5), flakes(N2, [[11, 0, 0]])] },
  { ...STAND, ...BLOW, hip: [-1.5, -13], neck: N3, head: { face: 'blow', hair: 'back' }, armN: { a: [-40, -30] }, armF: { a: [14, 46] }, fx: [cloud(N3, [...JET, [12, -0.5, 3.6]], 3)] },
  { ...STAND, ...BLOW, hip: [-2, -12], neck: N4, head: { face: 'blow', hair: 'back2' }, armN: { a: [-58, -48] }, armF: { a: [12, 40] }, fx: [cloud(N4, [...JET, [11, 0, 3], [16, -3, 4], [17, 4, 3], [23, 0, 5, 1]], 3), flakes(N4, [[24, -10, 1]])] },
  { ...STAND, ...BLOW, hip: [-1.5, -12], neck: N5, head: { face: 'blow', hair: 'back' }, armN: { a: [-54, -42] }, armF: { a: [12, 40] }, fx: [cloud(N5, [...JET, [11, 0, 3], [16, -1, 4], [21, -6, 4], [21, 5, 4], [28, -9, 4], [29, 8, 4], [35, -4, 3], [27, 0, 6, 1], [36, 2, 5, 1]], 3), flakes(N5, [[34, -16, 2], [42, -10, 2], [37, 12, 1]])] },
  { ...STAND, ...BRR, hip: [-0.5, -14], neck: N6, head: { face: 'closed', hair: 'rest' }, fx: [cloud(N6, [[27, -7, 3], [31, -7, 4], [35, -6, 2.2], [24, 4, 2.2], [27, 4, 3], [40, 2, 3], [44, 2, 2.2], [35, 9, 2.2]]), flakes(N6, [[40, -12, 2], [47, -5, 2], [43, 16, 1]])] },
  { ...STAND, hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-20, 10] }, armF: { a: [24, 26] }, fx: [cv => P.fxFlake(cv, 46, -29, 1), cv => P.fxFlake(cv, 52, -21, 1)] },
];

// ---------------------------------------------------------------- Night Light
const WAVE = [84, 82, 77, 69, 58, 45, 31, 17]; // half width of a light wave in degrees, from new to old
const light = Array.from({ length: 8 }, (_, i) => {
  const s = [-0.9, 0.2, 0.6, 1, 1, 0.6, 0.2, -0.9][i], up = i > 1 && i < 6 ? 1 : 0;
  const pose = { ...STAND, hip: [0, -15], neck: [0.5, -22 - up], head: { face: 'smile', dx: -1.5, hair: ['rest', 'rest', 'down', 'down', 'rest', 'rest', 'up', 'up'][i] }, armN: { a: [-58, 26] }, armF: { a: [92 + s * 3, 126 + s * 4] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] } };
  const g = [13, -30];
  const lamp = (cv, c) => { const [x, y] = fist(pose.armF, c.shF); g[0] = x; g[1] = y - 7; P.drawing(cv, P.LAMP, g[0], g[1]); };
  // two waves of warm light travel outward and shrink as they fade, only on the open side of the lamp, never over his hair
  const glow = cv => {
    for (const k of [i, (i + 4) % 8]) P.fxRing(cv, g[0], g[1], 9.4 + k, k < 2 ? 'Y4' : k < 5 ? 'Y3' : 'Y2', { arc: [-22 - WAVE[k], -22 + WAVE[k]] });
    P.fxSpark(cv, g[0] + 2, g[1] - 2, i % 4 === 3 ? 0 : 1); // the twinkling star in the crescent
  };
  return { ...pose, order: [lamp, ...LIMBS], fx: [glow] };
});

// ---------------------------------------------------------------- Lucid Form
const LY = [0, -1, -2, -2, -1, 0, 1, 1], RING = { x: 0, y: -14.5, rx: 24, ry: 13.4 };
/** Three dream stars circle him on a wide ring, each with a curved tail. The far half passes behind his shoulders, the near half stays below his toes. */
const orbit = i => cv => {
  const at = n => n * 120 + i * 15 + 70; // a star passes under his toes just when he floats highest
  for (let n = 0; n < 3; n++) for (const [u, v, c] of [[40, 72, 'V2'], [8, 40, 'Z1']]) P.fxRing(cv, RING.x, RING.y, 1, c, { sx: RING.rx, sy: RING.ry, arc: [at(n) - v, at(n) - u] });
  const open = (x, y) => { let c = 0; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const q = cv.at((x + k) * cv.fx, y + j); if (!cv.kind[q] || cv.kind[q] === 4) c++; } return c > 18; }; // no slivers of a star that is almost hidden
  for (let n = 0; n < 3; n++) { const a = rad(at(n)); if (open(Math.round(RING.x + Math.cos(a) * RING.rx), Math.round(RING.y + Math.sin(a) * RING.ry))) onScreen(cv, RING.x + Math.cos(a) * RING.rx, 1, X => P.fxStar(cv, X, RING.y + Math.sin(a) * RING.ry, 1, 'back')); }
};
const lucid = Array.from({ length: 8 }, (_, i) => {
  const w = i / 8 * TAU, y = LY[i], s = Math.sin(w + 0.3), t = Math.sin(w - 0.7);
  return { hip: [-0.5, -22 + y], neck: [1, -29.5 + y], hem: 1.5, order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], head: { face: 'smile', hair: ['upback', 'upback', 'up', 'up', 'up2', 'up2', 'up', 'up'][i] },
    armN: { a: [-62 - s * 8, -47 - t * 9], hand: 'open' }, armF: { a: [110 + s * 7, 135 + t * 9], hand: 'open' }, legN: { a: [-6 - s * 2, -26 - t * 5], foot: 'down' }, legF: { a: [58 + t * 4, -24 + t * 4], foot: 'down' }, fx: [orbit(i)] };
});

export const ANIMS = {
  firework: { label: 'Firework Throw', group: 'powers', note: 'Light the fuse, wind up and let it fly.', power: 'firework', loop: false, t: [6, 8, 6, 6, 4, 7, 6, 7], box: BOX.stand, frames: firework },
  frost: { label: 'Frost Breath', group: 'powers', note: 'One deep breath, then a chilly puff that covers everything in frost.', power: 'frost', loop: false, t: [6, 6, 8, 5, 6, 8, 7, 8], box: BOX.stand, frames: frost },
  light: { label: 'Night Light', group: 'powers', note: 'His little moon lamp keeps the dark away.', power: 'light', t: [7, 7, 7, 7, 7, 7, 7, 7], box: BOX.stand, frames: light },
  lucid: { label: 'Lucid Form', group: 'powers', note: 'He knows that he is dreaming, so he can fly.', power: 'lucid', ground: false, t: [8, 8, 8, 8, 8, 8, 8, 8], box: [0, -6, 12, 32], frames: lucid },
};
