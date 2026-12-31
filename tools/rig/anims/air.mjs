// Everything Max does in the air: jump, fall, pillow glide, and the Pillow Slam.
// y = 0 is where his feet would stand. In the slam the pillow is under his feet, so there y = 0 is the underside of the pillow.
import { BOX } from '../pose.mjs';
import { paint, clean, key } from '../raster.mjs';
import { fxStar, fxPuff, fxSpark, fxArc, dot } from '../props.mjs';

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

// ---- jump: launch, rise, float, top ----------------------------------------------------------------------------------
const jump = [
  { hip: [1, -16], neck: [2, -24], twist: 0.8, hipTwist: 0.5, hem: 1.5, head: { face: 'awake', hair: 'down' }, armN: { a: [-62, -44] }, armF: { a: [98, 128] }, legN: { to: [-5, -4], foot: 'toe' }, legF: { a: [24, 0], foot: 'down' } },
  { hip: [0.5, -16], neck: [-0.5, -24], twist: 0.95, hipTwist: 0.5, head: { face: 'joy', hair: 'down', dx: -1, dy: 1 }, armN: { a: [-68, -52] }, armF: { a: [130, 153] }, legN: { a: [-16, -30], foot: 'down' }, legF: { a: [84, 0], foot: 'down' } },
  { hip: [0.5, -16], neck: [0, -23.5], twist: 1, hipTwist: 0.6, head: { face: 'joy', hair: 'rest', dx: -1, dy: 1 }, armN: { a: [-82, -78] }, armF: { a: [120, 146] }, legN: { a: [16, -58], foot: 'down' }, legF: { a: [76, -4], foot: 'down' } },
  { hip: [0, -16], neck: [0.5, -23], twist: 1, hipTwist: 0.8, head: { face: 'happy', hair: 'up' }, armN: { a: [-96, -116] }, armF: { a: [106, 134] }, legN: { a: [4, -36], foot: 'down' }, legF: { a: [60, 0], foot: 'down' } },
];

// ---- fall: arms flap (the forearms drag behind), one foot after the other reaches for the ground -------------------------
const FARMS = [[[-116, -140], [114, 138]], [[-98, -138], [98, 134]], [[-82, -94], [80, 94]], [[-108, -98], [106, 100]]];
const FLEGS = [[[-14, -22, 'down'], [64, 0, 'flat']], [[8, -32, 'down'], [46, -2, 'down']], [[18, -56, 'down'], [18, 0, 'down']], [[12, -28, 'down'], [40, 6, 'flat']]];
const FHAIR = ['up', 'up2', 'up2', 'up'], FBOB = [0, 0, -1, 0], leg = ([a, b, foot]) => ({ a: [a, b], foot });
const fall = FARMS.map((a, i) => ({ hip: [0, -15.5 + FBOB[i]], neck: [0.5, -22.5 + FBOB[i]], hipTwist: 1, head: { face: 'awake', hair: FHAIR[i] }, armN: { a: a[0] }, armF: { a: a[1] }, legN: leg(FLEGS[i][0]), legF: leg(FLEGS[i][1]) }));

// ---- glide: hanging from the pillow, body and legs swing under it -------------------------------------------------------
const GL = [{ t: -7, l: [-24, -40, -6, -22], hair: 'up' }, { t: 0, l: [14, -28, 30, -12], hair: 'back' }, { t: 7, l: [16, 10, 34, 28], hair: 'up' }, { t: 0, l: [-4, -6, 12, 10], hair: 'fwd', up: -16 }];
/** Cloth pulled tight above each fist. */
const folds = (cv, t) => { const c = Math.cos(R(t)), s = Math.sin(R(t)); for (const side of [-1, 1]) for (const [u, v] of [[7, 2], [6, 1], [5, 0]]) { const x = u * side; cv.set(Math.round(0.5 + x * c - v * s), Math.round(-40 + x * s + v * c), 'P2', 1, 11, 'pillow'); } };
const glide = GL.map(({ t, l, hair, up = -15.5 }) => {
  const s = Math.sin(R(t)) * 18, hip = [-s * 0.6, up], neck = [0.5 - s * 0.2, -22.5];
  const hN = [-8.5, -27 - t * 0.12], hF = [9.5, -27 + t * 0.12];
  return { hip, neck, head: { face: 'happy', hair, dy: 1 }, armN: { to: hN }, armF: { to: hF }, legN: { a: [l[0], l[1]], foot: 'down' }, legF: { a: [l[2], l[3]], foot: 'down' },
    order: [cv => softPillow(cv, 0.5, -40, t, { w: 26, h: 10, bow: 9, curve: 3, pinch: 0.3 }), cv => folds(cv, t), 'armF', 'legF', 'legN', 'torso', 'head', 'armN'] };
});

// ---- Pillow Slam ---------------------------------------------------------------------------------------------------
const seat = (w, h, bow = 0, y = -1 - (h - 1) / 2) => cv => softPillow(cv, 0, y, 0, { w, h, bow });
const RIDE = ['armF', 'legF', 'torso', 'legN', 'head', 'armN'];
const slam = [
  { ground: false, hip: [0, -15.5], neck: [0.5, -23], twist: 0.9, head: { face: 'awake', hair: 'down' }, armN: { a: [-126, -146] }, armF: { a: [80, 120] }, legN: { a: [24, -46], foot: 'down' }, legF: { a: [70, -8], foot: 'down' }, pillow: { x: -13, y: -34, a: 50, z: 'back' } },
  { ground: false, hip: [-1, -14], neck: [2, -20.5], twist: 0.8, hipTwist: 0.8, head: { face: 'awake', hair: 'rest' }, armN: { a: [-62, -44] }, armF: { a: [92, 130] }, legN: { a: [90, -26], foot: 'down' }, legF: { a: [116, 10], foot: 'flat' }, pillow: { x: -11, y: -9, a: -45, z: 'back' }, fx: [cv => fxArc(cv, -4, -20, 18, 240, 150, 4, 'cloud', 'back')] },
  { ground: false, hip: [-2, -13], neck: [-0.5, -20], head: { face: 'puff', hair: 'up' }, armN: { to: [-7.5, -10.5] }, armF: { a: [112, 148] }, legN: { a: [100, 0], foot: 'flat' }, legF: { a: [122, 34], foot: 'flat' }, order: [seat(20, 9, 0, -7), ...RIDE] },
  { ground: false, hip: [-2, -10], neck: [-2, -18], head: { face: 'grit', hair: 'up2' }, armN: { to: [-8, -8] }, armF: { a: [126, 158] }, legN: { a: [88, 104], foot: 'flat', rot: 3 }, legF: { a: [114, 128], foot: 'flat', rot: 3 }, order: [seat(20, 9, -2, -4.5), ...RIDE], fx: [streaks([[-13, -34, 10], [-8, -48, 11], [3, -50, 12], [13, -44, 10]])] },
  { ground: true, hip: [-2, -6], neck: [-1, -12], head: { face: 'grit', hair: 'up2' }, armN: { to: [-9, -7] }, armF: { a: [128, 160] }, legN: { a: [92, 80], foot: 'flat', rot: 3 }, legF: { a: [104, 100], foot: 'flat', rot: 3 }, order: [seat(34, 5, -1, -2.5), ...RIDE], fx: [cv => fxPuff(cv, -22, -3, 3, 0.2), cv => fxPuff(cv, 23, -3, 3, 0.2), cv => fxStar(cv, -18, -15, 1), cv => fxStar(cv, 20, -19, 1), cv => fxSpark(cv, -23, -23, 1), cv => fxSpark(cv, 25, -11, 1)] },
  { ground: true, hip: [-2, -11], neck: [1, -17.5], twist: 0.8, head: { face: 'grit', hair: 'down' }, armN: { to: [-7.5, -9] }, armF: { a: [62, 142] }, legN: { to: [-3, -6] }, legF: { to: [4, -6] }, order: [seat(24, 7), ...RIDE], fx: [cv => fxPuff(cv, -23, -5, 3, 0.75), cv => fxPuff(cv, 24, -5, 3, 0.75), cv => fxStar(cv, -21, -20, 0), cv => fxStar(cv, 23, -23, 0)] },
  { ground: true, hip: [1, -15.5], neck: [2, -23.4], twist: 0.9, head: { face: 'awake', hair: 'rest' }, armN: { a: [-58, -40] }, armF: { a: [98, 138] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { a: [58, -14], foot: 'down' }, order: [cv => softPillow(cv, -12.5, -8.5, 70, { w: 15, h: 10, bow: 1.5 }), 'armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx: [cv => { for (const x of [-25, 23]) { fxPuff(cv, x, -9, 1); fxPuff(cv, x + Math.sign(x) * 3, -5, 1); dot(cv, x - Math.sign(x) * 2, -13, 'P3'); } }] },
  { ground: false, hip: [0.5, -16], neck: [-1, -23.9], twist: 1, head: { face: 'joy', hair: 'down', dx: -1, dy: 1 }, armN: { a: [-64, -52] }, armF: { a: [134, 156] }, legN: { a: [-8, -22], foot: 'down' }, legF: { a: [84, 0], foot: 'down' }, order: [cv => softPillow(cv, -16, -10, 60, { w: 15, h: 10, bow: 1.5 }), 'armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx: [cv => fxSpark(cv, 14, -38, 2)] },
];

export const ANIMS = {
  jump: { label: 'Jump', maxLow: 0, group: 'air', note: 'Up on his toes and off he goes, one hand reaching for the stars.', loop: false, ground: false, ceilingToo: true, t: [3, 6, 7, 8], box: BOX.stand, frames: jump },
  fall: { label: 'Fall', maxLow: 0, group: 'air', note: 'Arms flap, hair floats, toes feel for the ground.', hold: 6, ground: false, ceilingToo: true, box: BOX.stand, frames: fall },
  glide: { label: 'Pillow glide', maxLow: 0, group: 'air', note: 'A puffed-up pillow makes a very good parachute.', hold: 12, ground: false, box: BOX.stand, frames: glide },
  slam: { label: 'Pillow Slam', maxLow: 0, group: 'powers', power: 'slam', note: 'Pillow first, straight down. The harder it squashes, the higher he springs.', loop: false, t: [4, 4, 8, 6, 5, 5, 4, 10], box: BOX.crouch, frames: slam },
};
