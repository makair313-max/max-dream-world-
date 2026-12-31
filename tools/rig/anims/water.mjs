// Climbing, swimming, floating in a soap bubble and riding.
import { BOX } from '../pose.mjs';
import { FEET } from '../head.mjs';
import { BONE } from '../body.mjs';
import { IX, chainMask, clean, ik, key, lineKeys, paint, snap } from '../raster.mjs';
import { fxBubble, glyph } from '../props.mjs';

// Private drawings: a bare foot seen from behind, one for each side: round heel, narrow sole, toes spread to the outside.
// flatBack is a flat foot that points backward, for sitting cross-legged.
Object.assign(FEET, {
  climbN: { at: [3, 2], ball: { x: 3, y: 3.5, r: 5 }, rows: ['..kssk.', '.kssssk', '.kssssk', 'kssaak.', 'ksask..', '.kkk...'] },
  climbF: { at: [3, 2], ball: { x: 3, y: 3.5, r: 5 }, rows: ['.kssk..', 'kssssk.', 'kssssk.', '.kaassk', '..ksask', '...kkk.'] },
  flatBack: { at: [5, 0], ball: { x: 4, y: 1, r: 5 }, rows: ['..kssssk', '.kSSsssk', '..kkkkk.'] },
});
/** From behind both sides are equally near. The limbs on the right of the screen lie in the shade, whichever way he faces. */
const RAMP = ['S', 'B', 'W'].map(c => [1, 2, 3, 4].map(n => IX[c + n]));
const backLight = (cv, { ID }) => {
  if (cv.fx > 0) return;
  const step = { [ID.armF]: 1, [ID.handF]: 1, [ID.legF]: 1, [ID.footF]: 1, [ID.armN]: -1, [ID.handN]: -1, [ID.legN]: -1, [ID.footN]: -1 };
  cv.idx.forEach((c, i) => { const d = cv.kind[i] === 1 && step[cv.own[i]], r = d && RAMP.find(q => q.includes(c)); if (r) cv.idx[i] = r[Math.max(0, Math.min(3, r.indexOf(c) + d))]; });
};
/** Tiny air bubble (4 px), lit from the top left in both facings. */
const air = (x, y) => cv => glyph(cv, ['.44.', '4..2', '4..2', '.22.'], x, y, { 4: 'I4', 2: 'I2' }, 'back', true);

// ---- climb: 6 frames seen from behind; frames 3-5 are frames 0-2 with left and right swapped -----------------------------
// A gripping hand and a pushing foot both travel down 2 px per frame, so nothing slips when the game lifts him 0.4 px per tick.
const HAND = [[-10, -26], [-10, -24], [-10, -22], [-10, -20], [-11, -20.5], [-10.5, -24]];
const FOOT = [[-5, -3], [-6, -5], [-6, -8], [-5, -9], [-5, -7], [-5, -5]];
const climb = Array.from({ length: 6 }, (_, i) => {
  const j = (i + 3) % 6, side = [1, 0.7, -0.3, -1, -0.7, 0.3][i], h = [-15, -15, -16][i % 3], n = HAND[i], f = HAND[j], p = FOOT[i], q = FOOT[j];
  return { hip: [-side, h], neck: [side * 0.5, h - 7.5], twist: 1, hipTwist: 1, head: { view: 'back', hair: ['rest', 'down', 'up'][i % 3] },
    armN: { to: n, bend: 1 }, armF: { to: [0.5 - f[0], f[1]], bend: -1 }, legN: { to: p, foot: 'climbN', bend: -1 }, legF: { to: [-q[0], q[1]], foot: 'climbF', bend: 1 },
    order: ['armF', 'armN', 'legF', 'legN', 'torso', 'head'], post: backLight };
});

// ---- swim: glide (0, 1), pull (2, 3), tuck (4, 5), kick (6, 7). Everything stays between y = -26 and y = -2. --------------
const SW = [
  // hip, neck, armN, armF, legN, legF, near foot, far foot, hair, face, bubble
  [[-2.5, -9], [4.5, -11], [78, 88], [88, 98], [-72, -108], [-58, -98], 'down', 'down', 'back', 'soft'],
  [[-2.5, -9], [4.5, -11], [62, 82], [80, 94], [-70, -104], [-56, -96], 'down', 'down', 'back', 'soft'],
  [[-3, -9.5], [4, -11], [38, 62], [60, 86], [-64, -106], [-52, -96], 'down', 'down', 'rest', 'smile'],
  [[-3, -10], [3.5, -11.5], [-10, 76], [22, 90], [-56, -112], [-44, -102], 'down', 'down', 'down', 'smile', air(13, -13)],
  [[-3, -10.5], [3.5, -11.5], [-20, 100], [24, 98], [-44, -126], [-32, -116], 'flat', 'flat', 'down', 'smile', air(14, -16)],
  [[-3, -11], [3.5, -11.5], [16, 104], [40, 112], [-38, -130], [-28, -120], 'flat', 'flat', 'rest', 'smile', air(14, -20)],
  [[-2.5, -9.5], [4, -11], [56, 92], [76, 100], [-80, -92], [-66, -86], 'down', 'down', 'rest', 'smile', air(13, -24)],
  [[-2.5, -9], [4.5, -11], [74, 88], [86, 98], [-76, -102], [-62, -94], 'down', 'down', 'back', 'soft'],
];
const swim = SW.map(([hip, neck, an, af, ln, lf, fn, ff, hair, face, fx]) => ({ hip, neck, twist: -0.25, hipTwist: 0.5, head: { hair, face, dx: -1.5, dy: -1 }, armN: { a: an }, armF: { a: af }, legN: { a: ln, foot: fn, rot: 1 }, legF: { a: lf, foot: ff, rot: 1 },
  order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx: fx ? [fx] : [] }));

// ---- bubble: puff, blow, hop in (0-2), then drift (3-7). Max lags one frame behind the bubble. ----------------------------
// 'back' keeps every bubble pixel behind Max: it wraps around him and never crosses his face.
const soap = (x, y, rx, ry = rx) => cv => fxBubble(cv, x, y, rx, ry, 0, 'back');
const DRIFT = [0, -1, -2, -2, -1], WIDE = [20.8, 21.4, 21.3, 20.3, 20.2], TALL = [20.8, 20.2, 20.3, 21.3, 21.4];
const lotus = i => { const d = DRIFT[(i + 4) % 5], h = -15 + d, breathe = [0, 0, 0.5, 0.5, 0][i];
  return { hip: [0, h], neck: [[0.5, 0.5, 0, 0, 0.5][i], h - 7 - breathe], twist: 1, hipTwist: 0, head: { face: 'content', hair: ['down', 'up', 'rest', 'down', 'rest'][i], dx: [0, 0.5, 1, 0, -0.5][i] }, armN: { to: [-9, h + 1.5], bend: 1 }, armF: { to: [10, h + 1.5], bend: -1 },
    hem: 1, legN: { a: [-56, 98], foot: 'flat' }, legF: { a: [56, -68], foot: 'flatBack' }, order: ['legF', 'legN', 'torso', 'armF', 'head', 'armN'], fx: [soap(0, -21.5 + DRIFT[i], WIDE[i], TALL[i])] }; };
const bubble = [
  { hip: [-0.5, -15], neck: [-0.5, -22.5], head: { face: 'puff' }, armN: { a: [-18, 8] }, armF: { a: [24, 30] }, legN: { to: [-4, -2] }, legF: { to: [4, -2] }, fx: [cv => glyph(cv, ['..44..', '.4..2.', '4....2', '4....2', '.2..2.', '..22..'], 10, -23, { 4: 'I4', 2: 'I2' }, 'back', true)] },
  { hip: [0, -14.8], neck: [2, -21.4], hipTwist: 0.7, head: { face: 'blow', hair: 'fwd' }, armN: { a: [-42, -20] }, armF: { a: [14, 34] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -2] }, fx: [soap(20, -24, 9.3)] },
  { hip: [0, -17], neck: [0.5, -24], head: { face: 'smile', hair: 'down' }, armN: { a: [-70, -120] }, armF: { a: [70, 120] }, legN: { a: [-62, 40], foot: 'toe' }, legF: { a: [62, -48], foot: 'toe' }, fx: [soap(0, -21.5, 20.8)] },
  ...[0, 1, 2, 3, 4].map(lotus),
];

// ---- ride: down, push up, top, fall. Hands keep hold of the reins, knees keep hold of the ribs. ----------------------------
/** The round seat of his trousers, joined to the near thigh. The stripe runs on from the thigh. */
const seat = to => (cv, { hpN, ID }) => {
  const [x, y] = hpN, line = lineKeys([hpN, snap(ik(hpN, to, BONE.thigh, BONE.shin, 1).joint)]);
  paint(cv, clean(chainMask([[x, y], [x + 2, y]], [2.6, 2.6])), ID.legN, (v, i, j) => line.has(key(i, j)) ? 'pale' : 'blue', { inner: 0, max: 3, join: { ids: [ID.legN], upto: 99 } });
};
/** Slack reins: a loop from the front of his far fist (x, y) back up under it, n = extra length. */
const reins = (x, y, n) => cv => glyph(cv, ['...22.', '.....2', '.....2', ...Array(n).fill('1....1'), '1....1', '1....1', 'o1..1o', '.o11o.', '..oo..'], x, y + (n + 8 >> 1), { 2: 'Y2', 1: 'Y1', o: 'Y0' }, 'back');
const ride = [[-11, -18.6, -1.5, 'up'], [-12, -20, -1, 'down'], [-13, -21, -1, 'rest'], [-12, -20, -1, 'upback']].map(([h, n, nx, hair], i) => {
  const foot = [2.5, [-3, -3, -4, -4][i]], a = [5, 2, 4, 2][i];
  return { hip: [-3, h], neck: [nx, n], twist: 0.3, hipTwist: 0.4, hem: 0, head: { hair, face: 'smile' }, armN: { a: [40 + a, 118 - a] }, armF: { a: [60 + a, 112 - a] }, legN: { to: foot, foot: 'flat' }, legF: { to: [4.5, foot[1] - 1], foot: 'flat' },
    order: ['armF', 'legF', 'torso', 'legN', seat(foot), 'head', 'armN'], fx: [reins(11, Math.round(n) + 3, [0, 0, 1, 1][i])] };
});

export const ANIMS = {
  climb: { label: 'Climb', group: 'air', note: 'Hand over hand, one sleepy rung at a time.', hold: 5, ground: false, box: BOX.stand, frames: climb },
  swim: { label: 'Swim', group: 'air', note: 'A calm breaststroke: pull, kick, glide.', t: [10, 8, 6, 6, 6, 5, 5, 7], ground: false, box: BOX.swim, frames: swim },
  bubble: { label: 'Bubble', group: 'powers', power: 'bubble', note: 'Blow a bubble, hop in, drift away.', t: [9, 9, 8, 11, 11, 11, 11, 11], seq: [0, 1, 2, 3, 4, 5, 6, 7, 3, 4, 5, 6, 7], ground: false, box: [0, -6, 16, 28], frames: bubble },
  ride: { label: 'Riding', group: 'air', note: 'Hold on tight, it is a bouncy dream.', hold: 6, ground: false, box: [0, -1, 12, 30], frames: ride },
};
