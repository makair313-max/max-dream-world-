// Pillow fighting, getting hurt, falling asleep and winning.
import { BOX } from '../pose.mjs';
import { fxArc, fxSpark, fxStar, fxZ, fxPuff } from '../props.mjs';
const R = d => d * Math.PI / 180;
/** Pillow held by its short side: (x, y) = the hand, deg = where the pillow points (0 = forward, 90 = down, -90 = up). */
const held = (x, y, deg, o = {}) => ({ x: x + Math.cos(R(deg)) * (o.d ?? 8), y: y + Math.sin(R(deg)) * (o.d ?? 8), a: deg, ...o });
const HEADFIRST = ['pillow', 'armF', 'legF', 'legN', 'torso', 'armN', 'head'];   // arm and pillow pass behind the head

// ---- swing ------------------------------------------------------------------------------------------------------------
const swing = [
  { hip: [-1.5, -14], neck: [-3, -21], head: { face: 'grit', hair: 'rest' }, armN: { a: [-110, -160] }, armF: { a: [62, 88] }, legN: { to: [-3, -2] }, legF: { to: [3, -2], foot: 'flat' }, pillow: held(-12, -25, -155, { z: 'back' }) },
  { hip: [0, -14.5], neck: [0.5, -22], head: { face: 'grit', hair: 'fwd' }, armN: { to: [-7.5, -26] }, armF: { a: [50, 80] }, legN: { to: [-3, -2] }, legF: { to: [6, -4], foot: 'flat' }, order: HEADFIRST, pillow: held(-7, -27.5, -100) },
  { hip: [2, -13.5], neck: [5, -20.5], twist: 0.1, head: { face: 'awake', hair: 'back' }, armN: { to: [12, -22.5] }, armF: { a: [-75, -45] }, legN: { to: [-3, -2] }, legF: { to: [10, -2] }, order: HEADFIRST, pillow: held(12.5, -24, -50), fx: [c => fxArc(c, 3, -18, 26, -128, -44, 7, 'sky', 'back')] },
  { hip: [4.5, -13], neck: [9.5, -19], twist: -0.3, head: { face: 'grit', hair: 'back2' }, armN: { to: [17.5, -16.5] }, armF: { a: [-95, -75] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [10, -2] }, pillow: held(18.5, -16.5, 4), fx: [c => fxArc(c, 8, -16, 27, -92, -8, 6, 'sky', 'back'), c => fxSpark(c, 38, -16, 3)] },
  { hip: [4, -12], neck: [8.5, -17.5], twist: -0.2, head: { face: 'grit', hair: 'fwd' }, armN: { to: [14, -10.5] }, armF: { a: [-75, -45] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [10, -2] }, pillow: held(14, -10.5, 20), fx: [c => fxArc(c, 8, -13, 23, -38, 8, 3, 'sky', 'back')] },
  { hip: [1, -14.5], neck: [2, -21.5], twist: 0.6, head: { hair: 'rest' }, armN: { to: [8, -15.5] }, armF: { a: [10, 20] }, legN: { to: [-3, -2] }, legF: { to: [6, -3] }, pillow: held(8.5, -15, 55, { d: 7.5, z: 'back' }) },
];

// ---- hurt -------------------------------------------------------------------------------------------------------------
const dizzy = (cx, cy, turn, n = 3) => Array.from({ length: n }, (_, i) => c => { const a = R(turn + i * 120); fxStar(c, cx + Math.cos(a) * 12, cy + Math.sin(a) * 3.5, 0); });
const hurt = [
  { hip: [-2.5, -14.5], neck: [0.5, -21], twist: 0, head: { face: 'hurt', hair: 'fwd' }, armN: { a: [50, 75] }, armF: { a: [85, 105] }, legN: { a: [30, 25] }, legF: { a: [55, 45] }, fx: dizzy(2, -36, -10, 1) },
  { hip: [-6, -14], neck: [-2.5, -21], twist: 0.3, head: { face: 'hurt', hair: 'fwd' }, armN: { a: [80, 86] }, armF: { a: [95, 114] }, legN: { a: [62, 60] }, legF: { a: [80, 72] }, fx: dizzy(-2, -40, 30) },
  { hip: [-5.5, -14], neck: [-3, -21], twist: 0, head: { face: 'hurt', hair: 'up' }, armN: { a: [45, 85] }, armF: { a: [78, 118] }, legN: { a: [45, 25] }, legF: { a: [65, 40] }, fx: dizzy(-3, -44, 90) },
];

// ---- defeated ---------------------------------------------------------------------------------------------------------
const FLAT = { x: -18, y: -4, a: 3, w: 16, h: 8, z: 'back' }, NEST = ['pillow', 'armF', 'legF', 'torso', 'legN', 'head', 'armN'];
const defeated = [
  { hip: [-0.5, -14.5], neck: [1.5, -21], head: { face: 'half', hair: 'fwd', dy: 1 }, armN: { a: [-30, -15] }, armF: { a: [30, 40] }, legN: { to: [-3, -2] }, legF: { to: [5, -3] }, pillow: held(-7, -11, 155, { z: 'back' }) },
  { hip: [-1.5, -14.5], neck: [-3.5, -21.5], head: { face: 'yawn', hair: 'rest' }, armN: { a: [-40, -20] }, armF: { a: [125, 160] }, legN: { to: [-3, -2] }, legF: { to: [4, -2] }, pillow: held(-12, -11, 160, { z: 'back' }) },
  { hip: [-1, -13.5], neck: [3, -19.5], head: { face: 'closed', hair: 'back', dy: 1 }, armN: { a: [-14, -4] }, armF: { a: [28, 14] }, legN: { to: [-3, -2] }, legF: { to: [4, -2] }, order: HEADFIRST, pillow: FLAT, loose: 2 },
  { hip: [-4, -9], neck: [-4, -16], head: { face: 'closed', hair: 'up' }, armN: { a: [-50, -80] }, armF: { a: [80, 110] }, legN: { to: [-3, -2] }, legF: { to: [4, -2] }, pillow: FLAT, loose: 2 },
  { hip: [-2, -4.5], neck: [-8, -10], twist: 0.3, head: { face: 'closed', hair: 'up2' }, armN: { a: [-35, -75] }, armF: { a: [110, 145] }, legN: { to: [8, -3], foot: 'heel' }, legF: { to: [10, -4], foot: 'heel' }, pillow: FLAT, loose: 2 },
  { hip: [-0.5, -4.5], neck: [-8, -6.5], twist: 0.2, hipTwist: 0.3, head: { face: 'closed', hair: 'up', rot: 3, dy: -3 }, armN: { a: [-50, -110] }, armF: { a: [140, 165] }, legN: { a: [120, 108] }, legF: { a: [138, 126] }, order: NEST, pillow: { ...FLAT, w: 18, h: 7, y: -4 } },
  { hip: [-0.5, -4.5], neck: [-8, -6.5], twist: 0.2, hipTwist: 0.3, head: { face: 'closed', hair: 'down', rot: 3, dy: -4 }, armN: { a: [-40, -90] }, armF: { a: [90, 90] }, legN: { to: [8, -2] }, legF: { to: [10, -2] }, order: NEST, pillow: FLAT, fx: [c => fxZ(c, -5, -23, 1)] },
  { hip: [-1, -4.5], neck: [-8, -6.5], twist: 0.2, hipTwist: 0.3, head: { face: 'closed', hair: 'rest', rot: 3, dy: -4 }, armN: { a: [-50, -110] }, armF: { a: [90, 90] }, legN: { to: [2, -2] }, legF: { to: [5, -2] }, order: NEST, pillow: FLAT, fx: [c => fxZ(c, -5, -22, 1), c => fxZ(c, 2, -30, 1), c => fxZ(c, -1, -40, 2)] },
];

// ---- victory ----------------------------------------------------------------------------------------------------------
const PROUD = { armN: { a: [-45, -182] }, armF: { a: [48, -35] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] } };
const puffs = life => [c => fxPuff(c, -10, -2, 2, life), c => fxPuff(c, -14, -3, 3, life), c => fxPuff(c, 12, -2, 2, life), c => fxPuff(c, 16, -3, 3, life)];
const victory = [
  { hip: [-1.5, -10], neck: [1.5, -16.5], head: { face: 'happy', hair: 'up' }, armN: { a: [-50, -30] }, armF: { a: [-10, 30] }, legN: { to: [-3, -2] }, legF: { to: [3, -2] }, pillow: held(-9, -10, 165, { z: 'back' }) },
  { ground: false, hip: [0, -19], neck: [0.5, -27], head: { face: 'joy', hair: 'down' }, armN: { a: [-40, -20] }, armF: { a: [115, 145] }, legN: { a: [-15, -15], foot: 'down' }, legF: { a: [10, -5], foot: 'down' }, pillow: held(-8, -17, 130, { z: 'back' }) },
  { ground: false, hip: [0, -28], neck: [0, -35.5], twist: 1.1, head: { face: 'joy', hair: 'rest', dx: -1 }, armN: { a: [-80, -90] }, armF: { a: [130, 165] }, legN: { a: [-25, -75], foot: 'toe' }, legF: { a: [65, -10], foot: 'down' }, pillow: held(-12, -32, -175, { z: 'back' }) },
  { ground: false, hip: [0, -20], neck: [0.5, -27.5], head: { face: 'happy', hair: 'up2' }, armN: { a: [-110, -150] }, armF: { a: [115, 145] }, legN: { a: [0, -20], foot: 'down' }, legF: { a: [35, 5], foot: 'flat' }, pillow: held(-10, -32, -120, { z: 'back' }) },
  { hip: [-2, -9.5], neck: [0, -16], head: { face: 'happy', hair: 'down' }, armN: { a: [-62, -50] }, armF: { a: [62, 95] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: held(-11, -10, 195, { z: 'back' }), fx: puffs(0.5) },
  { hip: [0, -15], neck: [0.5, -22.8], head: { face: 'joy', hair: 'rest' }, armN: { a: [-120, -155] }, armF: { a: [120, 155] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: { x: 0, y: -47, a: 20, z: 'back' }, loose: 2 },
  { hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'joy', hair: 'up' }, armN: { a: [-110, -150] }, armF: { a: [110, 150] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, pillow: { x: 0, y: -54, a: 110, z: 'back' }, loose: 2, fx: [c => fxArc(c, 0, -54, 13, -60, 20, 2, 'sky', 'back'), c => fxArc(c, 0, -54, 13, 120, 200, 2, 'sky', 'back')] },
  { hip: [-0.5, -14], neck: [0, -21], head: { face: 'happy', hair: 'fwd' }, armN: { a: [-125, -175] }, armF: { a: [35, 50] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, order: HEADFIRST, pillow: held(-7, -26, -100) },
  { ...PROUD, hip: [0.5, -14.5], neck: [0, -21.5], head: { face: 'happy', hair: 'down' }, pillow: held(-4, -18.2, -140, { z: 'back', d: 9 }), fx: [c => fxStar(c, 14, -37, 0), c => fxSpark(c, -19, -37, 2), c => fxSpark(c, 17, -25, 1)] },
  { ...PROUD, hip: [0.5, -15], neck: [0, -22.3], head: { face: 'happy', hair: 'rest' }, pillow: held(-4, -19, -140, { z: 'back', d: 9 }), fx: [c => fxStar(c, 14, -38, 1), c => fxSpark(c, -19, -38, 1), c => fxSpark(c, 17, -25, 2)] },
];
export const ANIMS = {
  swing: { label: 'Pillow swing', group: 'action', note: 'A big fluffy swing from over the shoulder.', t: [5, 2, 2, 3, 4, 4], loop: false, box: BOX.stand, frames: swing },
  hurt: { label: 'Ouch', group: 'action', note: 'Knocked back with a few dizzy stars.', t: [4, 7, 7], loop: false, ground: false, box: BOX.stand, frames: hurt },
  defeated: { label: 'Too sleepy', group: 'action', note: 'He never loses, he just nods off on his pillow.', t: [9, 10, 9, 5, 5, 6, 10, 30], loop: false, box: BOX.stand, frames: defeated },
  victory: { label: 'Hooray!', group: 'action', note: 'Dream saved, pillow on the shoulder.', t: [6, 3, 8, 4, 5, 4, 8, 4, 10, 14], seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 9], loop: false, box: BOX.stand, frames: victory },
};
