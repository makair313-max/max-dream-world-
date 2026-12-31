// Standing around, turning, crouching and landing. Planted feet always stay on exactly the same pixels.
import { BOX, STAND } from '../pose.mjs';
import { dot } from '../props.mjs';
import { stamp } from '../raster.mjs';
import { FEET } from '../head.mjs';

const pose = o => ({ ...STAND, ...o });
const TIPTOE = { legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -3], foot: 'toe' } };

/** A little dust cloud rolling away along the ground: side = which way, age 0 (kicked up), 1 (rolling), 2 (last wisps). */
const DUST = [['.##..', '####.', '#####', '.####'], ['.##.....', '####..##', '####.###', '.##..##.'], ['.##.....', '##......', '......##', '.....##.']];
const dust = (x, side, age) => cv => {
  const on = (i, j) => (DUST[age][j] || '')[i] === '#';
  DUST[age].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (on(i, j)) { // lit from the top left of the screen
    const s = side * cv.fx, up = cv.fy > 0 ? -1 : 1, lit = !on(i, j + up) || !on(i - s, j), dim = !on(i, j - up) || !on(i + s, j);
    dot(cv, x + side * i, j + 1 - DUST[age].length, lit ? 'P4' : dim ? 'P2' : 'P3');
  } });
};
/** One bright tear next to his eye. */
const tear = (x, y) => (cv, c) => { const X = Math.round(c.neck[0]) + x, Y = Math.round(c.neck[1]) + y; dot(cv, X, Y, 'I4', 'front'); dot(cv, X, Y + 1, 'I2', 'front'); };
/** Eyes glance back over his shoulder (drawn right after the head). */
const glance = (cv, c) => { const X = Math.round(c.neck[0]) - 1, Y = Math.round(c.neck[1]) - 3; [[-3, 'E0'], [-2, 'E1'], [-1, 'EW'], [2, 'E1'], [3, 'EW'], [4, 'E0']].forEach(([x, n]) => cv.set(X + x, Y, n, 1, c.ID.head, 'face')); };
/** Hand-placed pixels for the spots where the rig is too coarse. rows = [lit from behind him, lit from the front], (x, y) = first cell. */
const INK = { o: 'B0', 1: 'B1', 2: 'B2', 3: 'B3', b: 'W2', c: 'W3', k: 'S0', p: 'S1', q: 'S2', r: 'S3' };
const ink = (two, x, y, part) => (cv, c) => two[cv.fx > 0 ? 0 : 1].forEach((row, j) => [...row].forEach((q, i) => {
  if (INK[q]) cv.set(x + i, y + j, INK[q], q === 'o' || q === 'k' ? 2 : 1, c.ID[part], q === 'o' ? 'blue' : q === 'k' ? 'skin' : 'face');
}));
/** His far fist up in front of his face: darker than the face, knuckles on top and a closed outline all the way round. */
const FIST = [['.kkkk.', 'krqrqk', 'kqqqpk', 'kqqppk', '.kkkk.'], ['.kkkk.', 'kqrqrk', 'kpqqqk', 'kppqqk', '.kkkk.']];
const fist = (x, y) => ink(FIST, x, y, 'handF');
/** Everything listed between two of these is drawn facing the other way: the head turns first, then the rest of him. */
const about = cv => { cv.fx = -cv.fx; };

// ---- idle: one slow breath, one heavy blink ---------------------------------------------------------------------------
const idle = [
  pose({ head: { hair: 'rest' } }),
  pose({ neck: [0.5, -22.5], head: { hair: 'rest' } }),
  pose({ neck: [0.5, -23], head: { hair: 'down' } }),
  pose({ neck: [0.5, -23], armN: { to: [-4.5, -12] }, armF: { a: [22, 16] }, head: { hair: 'rest', dx: -1 } }),
  pose({ neck: [0.5, -22.5], armN: { to: [-4.5, -11.5] }, armF: { a: [22, 16] }, head: { hair: 'up', face: 'half', dx: -1 } }),
  pose({ neck: [0.5, -22], head: { hair: 'rest', face: 'content' } }),
  pose({ neck: [0.5, -21.5], armN: { a: [-12, 4] }, head: { hair: 'up', face: 'content', dx: 1 } }),
  pose({ neck: [0.5, -22], head: { hair: 'down', face: 'half' } }),
];

// ---- yawn -------------------------------------------------------------------------------------------------------------
const yawn = [
  pose({ neck: [0.5, -21.5], armN: { a: [-24, 20] }, armF: { a: [26, 46] }, head: { hair: 'up', face: 'half', dx: 1 } }),
  pose({ neck: [0.5, -22.5], armN: { a: [-76, -116] }, armF: { a: [76, 116] }, head: { hair: 'down', face: 'yawn1', dx: -1 } }),
  pose({ hip: [0.5, -15.5], neck: [-1, -23], armN: { a: [-115, -145] }, armF: { a: [115, 145] }, ...TIPTOE, head: { hair: 'down', face: 'yawn' } }),
  pose({ hip: [1, -15.6], neck: [-1, -23.6], armN: { a: [-120, -138] }, armF: { a: [126, 146] }, ...TIPTOE, head: { hair: 'back', face: 'yawn' }, fx: [tear(-3, -2)] }),
  pose({ hip: [0.5, -15], neck: [0, -22], armN: { a: [-85, -105] }, armF: { a: [80, 174] }, head: { hair: 'up', face: 'yawn' }, fx: [tear(-3, -2)] }),
  pose({ neck: [0.5, -22], armN: { a: [-38, -30] }, armF: { a: [60, 215] }, order: ['legF', 'legN', 'torso', 'head', 'armF', fist(2, -24), 'armN'], head: { hair: 'rest', face: 'yawn1' }, fx: [tear(-3, -2)] }),
  pose({ neck: [0.5, -21.5], armN: { a: [-18, 0] }, armF: { a: [30, 45] }, head: { hair: 'up', face: 'content', dx: 1 } }),
  pose({ head: { hair: 'down', face: 'half' } }),
];

// ---- rub eyes ---------------------------------------------------------------------------------------------------------
// The far fist rolls in a small circle on the front eye: arm out, forearm up, and the other eye squeezes along with it.
const tipped = dy => dy < -8 ? 1 : 0; // the top of his head leans toward the fist, the eyes stay level
const lids = (cv, c) => { const X = Math.round(c.neck[0]), Y = Math.round(c.neck[1]); for (let y = -5; y <= -3; y++) for (let x = 2; x <= 4; x++) cv.set(X + x, Y + y, 'S2', 1, c.ID.head, 'face'); };
const rubAt = (dx, dy, a, hair, face) => pose({ neck: [0.5, -21.5], armF: { a }, order: ['legF', 'legN', 'torso', 'head', lids, 'armF', fist(3 + dx, -27 + dy), 'armN'], head: { hair, face, lean: tipped } });
const rub = [
  pose({ neck: [0.5, -21.5], armF: { a: [40, 160] }, head: { hair: 'up', face: 'half' } }),
  rubAt(0, 1, [84, 206], 'rest', 'half'),
  rubAt(0, 0, [90, 205], 'rest', 'closed'),
  rubAt(1, 0, [90, 202], 'up', 'closed'),
  rubAt(1, 1, [84, 203], 'up', 'half'),
  pose({ neck: [0.5, -22], armF: { a: [38, 84] }, head: { hair: 'down', face: 'closed' } }),
  pose({ neck: [0.5, -22], armF: { a: [24, 34] }, order: ['armF', 'legF', 'legN', 'torso', 'head', glance, 'armN'], head: { hair: 'fwd', face: 'sleepy', dx: -1 } }),
  pose({ head: { hair: 'rest', face: 'sleepy' } }),
];

// ---- quick turn -------------------------------------------------------------------------------------------------------
const turn = [
  { hip: [-2.5, -10.5], neck: [-6, -17.5], twist: 0.8, hipTwist: 0.5, head: { hair: 'fwd', face: 'grit' }, armN: { a: [-70, -50] }, armF: { a: [100, 120] }, legN: { to: [0, -2], foot: 'flat' }, legF: { to: [8, -2], foot: 'heel' }, fx: [dust(14, 1, 0)] },
  { hip: [0, -9], neck: [-1.5, -16], hem: 1, twist: 0.9, hipTwist: 0.7, order: ['armF', 'legF', 'torso', 'legN', about, 'head', about, 'armN'], head: { hair: 'back', face: 'awake' }, armN: { a: [-66, -30] }, armF: { a: [74, 96] }, legN: { to: [0, -2], foot: 'flat' }, legF: { to: [8, -2], foot: 'flat' }, fx: [dust(14, 1, 1)] },
  { hip: [0, -12], neck: [4, -18.5], twist: 0.3, hipTwist: 0.35, order: [about, 'armF', 'legF', 'torso', 'legN', 'head', 'armN', about], head: { hair: 'back2', face: 'awake' }, armN: { a: [-72, -24] }, armF: { a: [60, 118] }, legN: { to: [8, -5], foot: 'heel' }, legF: { to: [-8, -3], foot: 'toe' }, fx: [dust(14, 1, 2)] },
];

// ---- crouch -----------------------------------------------------------------------------------------------------------
// Folded this small there are only ten rows of pajamas left, so every one of them is placed by hand: seat, thigh, knee and shin
// of the near leg, the far shin behind it, the round back, and one arm resting on the knees. The feet are the standing feet.
const FOLD = [[
  'o33333333333o.....', 'o3333333cccc3o2b1o', 'o3cccccc333c3o2b1o', '.o222222o23c2o2b1o', '..ooooooo2c2o2b1o.', '.......oooooooooo.',
], [
  'o23333333333o.....', 'o2333333cccc3o1b2o', 'o2cccccc333c3o1b2o', '.o122222o22c3o1b2o', '..ooooooo2c3o1b2o.', '.......oooooooooo.',
]];
const HUG = [[
  '......oo..........', '....oo33c.........', '...o3c33333oooo...', '..o3c33cccc333okk.', '.o3c32o2222cccrrrk', '.oooooooooo222rrqk', '...........ooorqqk', '..............kkk.',
], [
  '......oo..........', '....oo23c.........', '...o2c33333oooo...', '..o2b33cccc333okk.', '.o2b33o2222cccrrrk', '.oooooooooo222qrrk', '...........oooqqrk', '..............kkk.',
]];
const stood = (cv, c) => { stamp(cv, FEET.flat, 4, -2, c.ID.footF, { rel: -1 }); stamp(cv, FEET.flat, -4, -2, c.ID.footN); };
const hug = (y, head) => pose({ neck: [2, y], head, order: [stood, ink(FOLD, -9, -8, 'legN'), 'head', ink(HUG, -9, y - 1, 'armN')] });
const crouch = [
  pose({ hip: [-2, -11], neck: [0.5, -18], hem: 1, hipTwist: 0.8, armN: { a: [-34, -10] }, armF: { a: [34, 60] }, head: { hair: 'up', face: 'half' } }),
  hug(-12, { hair: 'up', face: 'content' }),
  hug(-13, { hair: 'down', face: 'soft' }),
];

// ---- land -------------------------------------------------------------------------------------------------------------
const land = [
  pose({ hip: [-3, -8.5], neck: [-1, -14.5], hem: 0, armN: { a: [-85, -110] }, armF: { a: [85, 110] }, head: { hair: 'up', face: 'closed' }, fx: [dust(-7, -1, 0), dust(9, 1, 0)] }),
  pose({ hip: [-3, -10.5], neck: [-0.5, -17], hem: 0, armN: { a: [-65, -80] }, armF: { a: [65, 85] }, head: { hair: 'down', face: 'closed' }, fx: [dust(-8, -1, 1), dust(10, 1, 1)] }),
  pose({ hip: [-1, -13], neck: [0.5, -20], armN: { a: [-34, -24] }, armF: { a: [34, 44] }, head: { hair: 'rest', face: 'half' }, fx: [dust(-10, -1, 2), dust(12, 1, 2)] }),
];

const LOW = [0, 0, 12, 28]; // a stand box that fits the bent knees
export const ANIMS = {
  idle: { label: 'Idle', group: 'basics', note: 'Slow, drowsy breathing. He might fall asleep standing up.', t: [10, 9, 10, 12, 10, 9, 12, 10], box: BOX.stand, ceilingToo: true, frames: idle },
  idle_yawn: { label: 'Idle: yawn', group: 'basics', note: 'A big stretch and an even bigger yawn.', loop: false, t: [10, 8, 8, 22, 9, 20, 10, 8], box: BOX.stand, frames: yawn },
  idle_rub: { label: 'Idle: rub eyes', group: 'basics', note: 'Rubs one eye, then checks where he is.', loop: false, t: [8, 7, 6, 6, 6, 9, 16, 12], seq: [0, 1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7], box: BOX.stand, frames: rub },
  turn: { label: 'Quick turn', group: 'basics', note: 'Heels down, skid, and off the other way.', loop: false, t: [4, 5, 4], box: LOW, frames: turn },
  crouch: { label: 'Crouch', group: 'basics', note: 'Curls up small and hugs his knees.', loop: false, t: [3, 4, 10], box: BOX.crouch, frames: crouch },
  land: { label: 'Land', group: 'basics', note: 'Soft knees, a little dust, and up again.', loop: false, t: [4, 5, 5], box: LOW, ceilingToo: true, frames: land },
};
