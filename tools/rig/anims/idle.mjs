// Standing around, turning, crouching and landing. Planted feet always stay on exactly the same pixels.
import { BOX, STAND } from '../pose.mjs';
import { dot } from '../props.mjs';
import { ik } from '../raster.mjs';

const pose = o => ({ ...STAND, ...o });
const TIPTOE = { legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [3, -3], foot: 'toe' } };

/** A little dust cloud rolling away along the ground: side = which way, age 0 (kicked up), 1 (rolling), 2 (last wisps). */
const DUST = [['.##..', '####.', '#####', '.####'], ['......#.', '.###....', '#####.##', '.####.##'], ['.##.....', '..#...#.', '........', '#....##.']];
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
/** Arm angles that put the middle of the fist on (x, y). s = shoulder, bend = +1 elbow out behind him, -1 elbow to the front. */
const deg = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const fistAt = (s, x, y, bend) => { const j = ik(s, [x, y], 4.5, 5.5, bend).joint; return { a: [deg(s, j), deg(j, [x, y])], hrot: 0 }; };
/** A round little fist with its own light and shade, so it stands out in front of his face. */
const fist = (x, y, far) => (cv, c) => ['.kkk.', 'kkkkk', 'kkkkk', 'kkkkk', '.kkk.'].forEach((r, j) => [...r].forEach((q, i) => {
  if (q === '.') return; const dx = i - 2, dy = j - 2, rim = Math.max(Math.abs(dx), Math.abs(dy)) === 2, l = dx * cv.fx + dy * cv.fy;
  cv.set(x + dx, y + dy, rim ? 'S0' : 'S' + ((l < -1 ? 4 : l < 1 ? 3 : 2) - (far ? 1 : 0)), rim ? 2 : 1, far ? c.ID.handF : c.ID.handN, rim ? 'skin' : 'face');
}));
/** Everything listed between two of these is drawn facing the other way: the head turns first, then the rest of him. */
const about = cv => { cv.fx = -cv.fx; };

// ---- idle: one slow breath, one heavy blink ---------------------------------------------------------------------------
const idle = [
  pose({ head: { hair: 'rest' } }),
  pose({ neck: [0.5, -22.5], head: { hair: 'rest' } }),
  pose({ neck: [0.5, -23], head: { hair: 'down' } }),
  pose({ neck: [0.5, -23], armN: { to: [-4.5, -12] }, armF: { a: [22, 16] }, head: { hair: 'rest', dx: -1 } }),
  pose({ neck: [0.5, -22.5], armN: { to: [-4.5, -11.5] }, armF: { a: [22, 16] }, head: { hair: 'up', face: 'half', dx: -1 } }),
  pose({ neck: [0.5, -22], head: { hair: 'rest', face: 'closed' } }),
  pose({ neck: [0.5, -21.5], armN: { a: [-12, 4] }, head: { hair: 'up', face: 'closed', dx: 1 } }),
  pose({ neck: [0.5, -22], head: { hair: 'down', face: 'half' } }),
];

// ---- yawn -------------------------------------------------------------------------------------------------------------
const yawn = [
  pose({ neck: [0.5, -21.5], armN: { a: [-24, 20] }, armF: { a: [26, 46] }, head: { hair: 'up', face: 'half', dx: 1 } }),
  pose({ neck: [0.5, -22.5], armN: { a: [-76, -116] }, armF: { a: [76, 116] }, head: { hair: 'down', face: 'yawn1', dx: -1 } }),
  pose({ hip: [0.5, -15.5], neck: [-1, -23], armN: { a: [-115, -145] }, armF: { a: [115, 145] }, ...TIPTOE, head: { hair: 'down', face: 'yawn' } }),
  pose({ hip: [1, -16], neck: [-1, -24], armN: { a: [-120, -138] }, armF: { a: [126, 146] }, ...TIPTOE, head: { hair: 'back', face: 'yawn' }, fx: [tear(-3, -2)] }),
  pose({ hip: [0.5, -15], neck: [0, -22], armN: { a: [-85, -105] }, armF: { a: [80, 174] }, head: { hair: 'up', face: 'yawn' }, fx: [tear(-3, -2)] }),
  pose({ neck: [0.5, -22], armN: { a: [-38, -30] }, armF: fistAt([4, -20], 3, -22, -1), order: ['legF', 'legN', 'torso', 'head', 'armF', fist(3, -22, true), 'armN'], head: { hair: 'rest', face: 'yawn' }, fx: [tear(-3, -2)] }),
  pose({ neck: [0.5, -21.5], armN: { a: [-18, 0] }, armF: { a: [30, 45] }, head: { hair: 'up', face: 'closed', dx: 1 } }),
  pose({ head: { hair: 'down', face: 'half' } }),
];

// ---- rub eyes ---------------------------------------------------------------------------------------------------------
const tipped = dy => dy < -8 ? -1 : 0; // the top of his head leans toward the fist, the eyes stay level
const rubAt = (x, y, hair) => pose({ neck: [0.5, -21.5], armN: fistAt([-2.5, -19.5], x, y, 1), order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN', fist(x, y)], head: { hair, face: 'half', dx: -1, lean: tipped } });
const rub = [
  pose({ neck: [0.5, -21.5], armN: { a: [-40, 70] }, head: { hair: 'up', face: 'half' } }),
  rubAt(-3, -24, 'fwd'),
  rubAt(-3, -25, 'rest'),
  rubAt(-2, -25, 'rest'),
  rubAt(-2, -24, 'rest'),
  pose({ neck: [0.5, -22], armN: { a: [-40, 70] }, head: { hair: 'back', face: 'closed' } }),
  pose({ neck: [0.5, -22], armN: { a: [-18, 12] }, order: ['armF', 'legF', 'legN', 'torso', 'head', glance, 'armN'], head: { hair: 'fwd', face: 'sleepy', dx: -1 } }),
  pose({ head: { hair: 'rest', face: 'sleepy' } }),
];

// ---- quick turn -------------------------------------------------------------------------------------------------------
const turn = [
  { hip: [-2.5, -10.5], neck: [-6, -17.5], twist: 0.8, hipTwist: 0.5, head: { hair: 'fwd', face: 'grit' }, armN: { a: [-70, -50] }, armF: { a: [100, 120] }, legN: { to: [0, -2], foot: 'flat' }, legF: { to: [8, -2], foot: 'heel' }, fx: [dust(14, 1, 0)] },
  { hip: [1, -8.5], neck: [0, -15.5], twist: 0.3, hipTwist: 0.5, order: ['armF', 'legF', 'torso', 'legN', about, 'head', about, 'armN'], head: { hair: 'back', face: 'awake' }, armN: { a: [40, 95] }, armF: { a: [70, 110] }, legN: { to: [0, -2], foot: 'flat' }, legF: { to: [8, -2], foot: 'flat' }, fx: [dust(14, 1, 1)] },
  { hip: [0, -12], neck: [4, -18.5], twist: 0.3, hipTwist: 0.35, order: [about, 'armF', 'legF', 'torso', 'legN', 'head', 'armN', about], head: { hair: 'back2', face: 'awake' }, armN: { a: [-70, -10] }, armF: { a: [60, 120] }, legN: { to: [4, -6], foot: 'flat' }, legF: { to: [-8, -3], foot: 'toe' }, fx: [dust(14, 1, 2)] },
];

// ---- crouch -----------------------------------------------------------------------------------------------------------
const hug = (hip, neck, head) => pose({ hip, neck, head, twist: 0.7, hipTwist: 0.9, hem: 1, order: ['armF', 'torso', 'legF', 'legN', 'head', 'armN'], armN: { a: [75, 60] }, armF: { to: [3, neck[1] + 6] } });
const crouch = [
  pose({ hip: [-1.5, -11], neck: [1, -17.5], armN: { a: [-30, 0] }, armF: { a: [65, 88] }, head: { hair: 'up', face: 'half' } }),
  hug([-3.5, -5.5], [-0.5, -12], { hair: 'up', face: 'closed' }),
  hug([-3.5, -5.5], [-0.5, -13], { hair: 'down', face: 'half' }),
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
