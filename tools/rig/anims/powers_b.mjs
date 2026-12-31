// Power moves, part B: Firework Throw, Frost Breath, Night Light, Lucid Form.
import { BOX, STAND } from '../pose.mjs';
import { W, clean, key, unkey } from '../raster.mjs';
import * as P from '../props.mjs';

const TAU = 2 * Math.PI, rad = d => d / 360 * TAU;
/** A straight leg tucked under the shirt: whatever it drew above the hem line, beside the shirt, goes back to what was there before.
 *  Keeps the hem one closed line and the shirt one clean outline. Only for upright poses. */
const tuck = leg => {
  const layers = ['idx', 'kind', 'own', 'mat']; let old;
  return [cv => { old = layers.map(k => cv[k].slice()); }, leg, (cv, { hip, neck, ID }) => {
    const dx = neck[0] - hip[0], dy = neck[1] - hip[1], l = Math.hypot(dx, dy);
    for (let y = -30; y <= 0; y++) for (let x = -20; x <= 20; x++) { const i = cv.at(x * cv.fx, y * cv.fy); if (cv.own[i] === ID[leg] && ((x - hip[0]) * dx + (y - hip[1]) * dy) / l > -3.4) layers.forEach((k, n) => { cv[k][i] = old[n][i]; }); }
  }];
};
const LIMBS = ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], KICK = ['armF', 'legN', 'torso', 'legF', 'head', 'armN'];
const UPRIGHT = ['armF', ...tuck('legF'), ...tuck('legN'), 'torso', 'head', 'armN'], PROUD = [...tuck('legF'), ...tuck('legN'), 'torso', 'armF', 'head', 'armN'];
/** Draw something with a fixed left-right direction on screen, so its painted light keeps coming from the top left. draw gets the new x. */
const onScreen = (cv, x, facing, draw) => { const f = cv.fx; cv.fx = facing; draw(x * f * facing); cv.fx = f; };
const spark = (x, y, s, tone, layer) => cv => P.fxSpark(cv, x, y, s, tone, layer);

// ---------------------------------------------------------------- Firework Throw
/** The rocket with the end of its guide stick at (x, y). way: 0 nose up, 1 nose forward, -1 nose back. */
const rocketAt = (cv, x, y, way) => {
  if (way === 0) onScreen(cv, x, 1, X => P.drawing(cv, P.ROCKET, X, y - 5));
  else onScreen(cv, x, way * cv.fx, X => P.drawing(cv, P.ROCKET, X + 5, y, 11, 1));
};
/** Put the rocket in his near hand, just behind the part "at". The arm is drawn once before it, so the hand is known, and again in its
 *  normal place on top. fuse = pixels [x, y] of the burning fuse, measured from the fist; the last one is the spark: [x, y, size]. */
const armed = (pose, way, at = 'armN', fuse = null) => {
  const order = [...(pose.order || LIMBS)];
  order.splice(order.indexOf(at), 0, 'armN', (cv, { handN: [x, y] }) => rocketAt(cv, x + way, way ? y : y - 1, way));
  const lit = (cv, { handN: [x, y] }) => { if (!fuse) return; const [u, v, size] = fuse[fuse.length - 1]; for (const [a, b] of fuse.slice(0, -1)) P.dot(cv, x + a, y + b, 'Y0', 'front'); P.fxSpark(cv, x + u, y + v, size, 'gold'); };
  return { ...pose, order, fx: [lit, ...(pose.fx || [])] };
};
/** Spark tail of the flying rocket: a flame, then sparks that get smaller the older they are. list = [behind, up/down, size, tone]. */
const tail = (x, y, len, ph, list) => cv => { P.fxFlame(cv, x, y, 180, len, 5, ph); for (const [u, v, s, t] of list) P.fxSpark(cv, x - u, y + v, s, t || 'gold', 'back'); };
const firework = [
  armed({ ...STAND, order: UPRIGHT, hip: [-0.5, -14], neck: [0, -21], head: { face: 'soft' }, armN: { a: [-56, -8] }, armF: { a: [36, 28] } }, -1, 'armF'),
  armed({ ...STAND, order: UPRIGHT, hip: [0, -15], neck: [-0.7, -22.5], twist: -0.4, head: { face: 'happy', hair: 'down' }, armN: { a: [60, 108] }, armF: { a: [-50, -14] } }, 0, 'armN', [[2, -2], [3, -2], [4, -3], [6, -4, 1]]),
  armed({ ...STAND, box: [-3, 0, 12, 32], hip: [-2, -15], neck: [-4.5, -22], twist: 0.8, order: KICK, head: { face: 'awake', hair: 'fwd' }, armN: { a: [-50, -72] }, armF: { a: [100, 118] }, legF: { a: [72, -12], foot: 'toe' } }, -1, 'armN', [[-3, -2], [-3, -3], [-4, -6, 2]]),
  armed({ ...STAND, hip: [-0.5, -13.2], neck: [-2, -19.4], twist: 1, head: { face: 'grit', hair: 'up' }, armN: { a: [-92, -124] }, armF: { a: [88, 94] }, legN: { to: [-4, -2] }, legF: { to: [8.5, -2], foot: 'heel' } }, 0, 'armN', [[-2, -2], [-3, -2], [-4, -3], [-6, -4, 1]]),
  { ...STAND, loose: 2, box: [8, 0, 12, 28], hip: [3.5, -12.5], neck: [8, -18.5], twist: -0.6, head: { face: 'grit', hair: 'back2' }, armN: { a: [98, 94] }, armF: { a: [-66, -84] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [9, -2] }, order: [...LIMBS, cv => rocketAt(cv, 27, -21, 1)],
    fx: [cv => P.fxArc(cv, 5, -17, 20, -160, -32, 4, 'gold', 'back'), tail(26, -21, 6, 0, [])] },
  { ...STAND, loose: 2, box: [10, 0, 12, 28], hip: [5.5, -13], neck: [10.5, -18.5], twist: -0.5, head: { face: 'awake', hair: 'fwd' }, armN: { a: [50, 24] }, armF: { a: [-92, -64] }, legN: { a: [-40, -86], foot: 'down' }, legF: { to: [9, -2] }, order: [...LIMBS, cv => rocketAt(cv, 37, -22, 1)],
    fx: [tail(36, -22, 8, 1, [[13, 0, 1]])] },
  { ...STAND, box: [5, 0, 12, 31], hip: [3, -14], neck: [4.5, -21], twist: 0.6, head: { hair: 'back' }, armN: { a: [-34, -6] }, armF: { a: [34, 50] }, legN: { to: [-4, -2] }, legF: { to: [7, -4] }, fx: [spark(46, -25, 2)] },
  { ...STAND, order: UPRIGHT, hip: [0, -15], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-24, -4] }, armF: { a: [31, 24] }, fx: [spark(46, -25, 1)] },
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
const N1 = [-0.5, -22.3], N2 = [-0.8, -23], N3 = [3, -19.5], N4 = [4.5, -18.5], N5 = [5.5, -18.5], N6 = [0.6, -21.4];
const BLOW = { twist: 0.5, hipTwist: 0.7, hem: 1, order: ['legF', 'armF', 'legN', 'torso', 'head', 'armN'] }, BRR = { order: PROUD, hipTwist: 0.9, armN: { a: [-56, 72] }, armF: { a: [62, -64] } };
const JET = [[4, 0.5, 1.5], [7, 0, 2.2]];
const frost = [
  { ...STAND, order: UPRIGHT, hip: [-0.5, -14], neck: [0, -20.8], head: { face: 'closed' }, armN: { a: [-34, 10] }, armF: { a: [38, 28] } },
  { ...STAND, hip: [0, -14.8], hipTwist: 0.9, neck: N1, order: PROUD, head: { face: 'puff', hair: 'down' }, armN: { a: [-46, 70] }, armF: { a: [50, -60] }, fx: [inhale(N1, 20, 11, 8), flakes(N1, [[17, 0, 1]])] },
  { ...STAND, hip: [0, -15], hipTwist: 0.9, neck: N2, order: PROUD, head: { face: 'puff', hair: 'fwd' }, armN: { a: [-62, 78] }, armF: { a: [66, -64] }, fx: [inhale(N2, 16, 8, 5)] },
  { ...STAND, ...BLOW, box: [3, 0, 12, 29], hip: [-1, -13.3], neck: N3, head: { face: 'blow', hair: 'back' }, armN: { a: [-40, -30] }, armF: { a: [36, 58] }, fx: [cloud(N3, [...JET, [12, -0.5, 3.6]], 3)] },
  { ...STAND, ...BLOW, box: [4, 0, 12, 28], hip: [-2, -12], neck: N4, head: { face: 'blow', hair: 'back2' }, armN: { a: [-58, -48] }, armF: { a: [34, 56] }, fx: [cloud(N4, [...JET, [11, 0, 3], [16, -3, 4], [17, 4, 3], [23, 0, 5, 1]], 3), flakes(N4, [[24, -10, 1]])] },
  { ...STAND, ...BLOW, box: [4, 0, 12, 28], hip: [-1, -12], neck: N5, head: { face: 'blow', hair: 'back' }, armN: { a: [-54, -42] }, armF: { a: [32, 54] }, fx: [cloud(N5, [...JET, [11, 0, 3], [16, -1, 4], [21, -6, 4], [21, 5, 4], [28, -9, 4], [29, 8, 4], [35, -4, 3], [27, 0, 6, 1], [36, 2, 5, 1]], 3), flakes(N5, [[34, -16, 2], [42, -10, 2], [37, 12, 1]])] },
  { ...STAND, ...BRR, hip: [0.5, -15], neck: N6, head: { face: 'closed', hair: 'rest' }, fx: [cloud(N6, [[27, -7, 3], [31, -7, 4], [35, -6, 2.2], [24, 4, 2.2], [27, 4, 3], [40, 2, 3], [44, 2, 2.2], [35, 9, 2.2]]), flakes(N6, [[40, -12, 2], [47, -5, 2], [43, 16, 1]])] },
  { ...STAND, order: UPRIGHT, hip: [0, -15], neck: [0.5, -21.5], head: { face: 'happy', hair: 'down' }, armN: { a: [-24, -4] }, armF: { a: [31, 24] }, fx: [cv => P.fxFlake(cv, 46, -29, 1), cv => P.fxFlake(cv, 52, -21, 1)] },
];

// ---------------------------------------------------------------- Night Light
/** The same moon with its shading painted for the left facing: the light still comes from the top left of the screen. */
const LAMP_LEFT = ['...oooo....', '..o2334o...', '.o234oo....', 'o234o......', 'o234o......', 'o2334o...o.', 'o22334ooo4o', '.o2333344o.', '..o22333o..', ...P.LAMP.slice(9)];
const WAVE = [84, 82, 77, 69, 58, 45, 31, 17]; // half width of a light wave in degrees, from new to old
const light = Array.from({ length: 8 }, (_, i) => {
  const s = [-0.9, 0.2, 0.6, 1, 1, 0.6, 0.2, -0.9][i], up = i > 1 && i < 6 ? 1 : 0;
  const pose = { ...STAND, hip: [0, -15], neck: [0.5, -22 - up], head: { face: 'smile', dx: -1.5, hair: ['rest', 'rest', 'down', 'down', 'rest', 'rest', 'up', 'up'][i] }, armN: { a: [-58, 26] }, armF: { a: [92 + s * 3, 126 + s * 4] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] } };
  const lamp = (cv, { handF: [x, y] }) => P.drawing(cv, cv.fx < 0 ? LAMP_LEFT : P.LAMP, x, y - 7);
  // two waves of warm light travel outward and shrink as they fade, only on the open side of the lamp, never over his hair
  const glow = (cv, { handF }) => {
    const g = [handF[0], handF[1] - 7];
    for (const k of [i, (i + 4) % 8]) P.fxRing(cv, g[0], g[1], 9.4 + k, k < 2 ? 'Y4' : k < 5 ? 'Y3' : 'Y2', { arc: [-22 - WAVE[k], -22 + WAVE[k]] });
    P.fxSpark(cv, g[0] + 2, g[1] - 2, i % 4 === 3 ? 0 : 1); // the twinkling star in the crescent
  };
  return { ...pose, order: ['armF', lamp, ...UPRIGHT], fx: [glow] };
});

// ---------------------------------------------------------------- Lucid Form
const LY = [0, -1, -2, -2, -1, 0, 1, 1], RING = { x: 0, y: -16, rx: 28, ry: 11.4 };
/** Would a star at (x, y) be seen as a whole? Asks for every pixel of the star without drawing it. */
const inSight = (cv, x, y) => { let hidden = 0, all = 0; P.fxStar({ fx: 1, fy: 1, at: (u, v) => { all++; const k = cv.kind[cv.at(u, v)]; if (k && k !== 4) hidden++; return -1; } }, x, y, 1); return hidden < all * 0.6; };
/** Wipe loose bits of effect (fewer than four pixels in a row), where a tail peeks out between his arm and his side. */
const noCrumbs = cv => {
  const seen = new Set();
  cv.kind.forEach((k, s) => {
    if (k !== 4 || seen.has(s)) return; const bit = [s]; seen.add(s);
    for (let q = 0; q < bit.length; q++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const n = bit[q] + v * W + u; if (cv.kind[n] === 4 && !seen.has(n)) { seen.add(n); bit.push(n); } }
    if (bit.length < 4) for (const n of bit) { cv.idx[n] = 0; cv.kind[n] = 0; cv.mat[n] = null; }
  });
};
/** Three dream stars circle him on a wide ring, each with a curved tail. The near half stays below his toes and above the ground, the
 *  far half passes behind his back. A star is only drawn while all of it is in sight; behind him just its tail shows, running on to
 *  the place where it went out of sight. */
const orbit = i => cv => {
  const stars = [0, 1, 2].map(n => { const at = n * 120 + i * 15 + 77, x = RING.x + Math.cos(rad(at)) * RING.rx, y = RING.y + Math.sin(rad(at)) * RING.ry; return { at, x, y, whole: inSight(cv, x * cv.fx, y) }; });
  for (const { at, whole } of stars) for (const [u, v, c] of [[40, 72, 'V2'], [whole ? 8 : 0, 40, 'Z1']]) P.fxRing(cv, RING.x, RING.y, 1, c, { sx: RING.rx, sy: RING.ry, arc: [at - v, at - u] });
  noCrumbs(cv);
  for (const { x, y, whole } of stars) if (whole) onScreen(cv, x, 1, X => P.fxStar(cv, X, y, 1, 'back'));
};
const lucid = Array.from({ length: 8 }, (_, i) => {
  const w = i / 8 * TAU, y = LY[i], s = Math.sin(w + 0.3), t = Math.sin(w - 0.7);
  return { hip: [-0.5, -24 + y], neck: [1, -31.5 + y], hem: 1.5, order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], head: { face: 'smile', hair: ['upback', 'upback', 'up', 'up', 'up2', 'up2', 'up', 'up'][i] },
    armN: { a: [-62 + s * 8, -47 + t * 9], hand: 'open' }, armF: { a: [110 - s * 7, 135 - t * 9], hand: 'open' }, legN: { a: [-6 - s * 2, -26 - t * 5], foot: 'down' }, legF: { a: [58 + t * 4, -24 + t * 4], foot: 'down' }, fx: [orbit(i)] };
});

export const ANIMS = {
  firework: { label: 'Firework Throw', group: 'powers', note: 'Light the fuse, wind up and let it fly.', power: 'firework', loop: false, t: [6, 8, 6, 6, 4, 7, 6, 7], box: BOX.stand, frames: firework },
  frost: { label: 'Frost Breath', group: 'powers', note: 'One deep breath, then a chilly puff that covers everything in frost.', power: 'frost', loop: false, t: [6, 6, 8, 5, 6, 8, 7, 8], box: BOX.stand, frames: frost },
  light: { label: 'Night Light', group: 'powers', note: 'His little moon lamp keeps the dark away.', power: 'light', t: [7, 7, 7, 7, 7, 7, 7, 7], box: BOX.stand, frames: light },
  lucid: { label: 'Lucid Form', group: 'powers', note: 'He knows that he is dreaming, so he can fly.', power: 'lucid', ground: false, t: [8, 8, 8, 8, 8, 8, 8, 8], box: [1, -8, 12, 32], frames: lucid },
};
