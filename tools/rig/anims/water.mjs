// Climbing, swimming, floating in a soap bubble and riding.
import { BOX } from '../pose.mjs';
import { FEET } from '../head.mjs';
import { fxBubble, glyph } from '../props.mjs';

// Private drawings: bare feet seen from behind (heel and sole), one for each side, and a sideways foot pointing backward for sitting cross-legged.
Object.assign(FEET, {
  climbN: { at: [3, 1], ball: { x: 3, y: 1.5, r: 5 }, rows: ['..kssk', '.ksssk', '.kassk', 'kssssk', '.kkkk.'] },
  climbF: { at: [1, 1], ball: { x: 2, y: 1.5, r: 5 }, rows: ['kssk..', 'ksssk.', 'kssak.', 'kssssk', '.kkkk.'] },
  flatBack: { at: [5, 0], ball: { x: 4, y: 1, r: 5 }, rows: ['..kssssk', '.kSSsssk', '..kkkkk.'] },
});
/** Tiny air bubble (4 px), lit from the top left in both facings, and its even smaller friend. */
const air = (x, y) => cv => glyph(cv, ['.44.', '4..2', '4..2', '.22.'], x, y, { 4: 'I4', 2: 'I2' }, 'back', true);
const speck = (x, y) => cv => glyph(cv, ['4'], x, y, { 4: 'I4' }, 'back', true);

// ---- climb: 6 frames seen from behind; frames 3-5 are frames 0-2 with left and right swapped -----------------------------
// A gripping hand and a pushing foot both travel down 2 px per frame, so nothing slips when the game lifts him 0.4 px per tick.
const HAND = [[-10, -26], [-10, -24], [-10, -22], [-10, -20], [-11, -20.5], [-10.5, -24]];
const FOOT = [[-5, -3], [-6, -5], [-6, -8], [-5, -9], [-5, -7], [-5, -5]];
const climb = Array.from({ length: 6 }, (_, i) => {
  const j = (i + 3) % 6, side = [1, 0.7, -0.3, -1, -0.7, 0.3][i], h = [-15, -15, -16][i % 3], n = HAND[i], f = HAND[j], p = FOOT[i], q = FOOT[j];
  return { hip: [-side, h], neck: [side * 0.5, h - 7.5], twist: 1, hipTwist: 1, head: { view: 'back', hair: ['rest', 'down', 'up'][i % 3] },
    armN: { to: n, bend: 1 }, armF: { to: [0.5 - f[0], f[1]], bend: -1 }, legN: { to: p, foot: 'climbN', bend: -1 }, legF: { to: [-q[0], q[1]], foot: 'climbF', bend: 1 },
    order: ['armF', 'armN', 'legF', 'legN', 'torso', 'head'] };
});

// ---- swim: glide (0, 1), pull (2, 3), tuck (4, 5), kick (6, 7) ------------------------------------------------------------
const SW = [
  // hip, neck, armN, armF, legN, legF, near foot, far foot, hair, face, bubbles
  [[-2, -8], [5.5, -10], [92, 94], [88, 88], [-86, -90], [-80, -86], 'down', 'down', 'back', 'sleepy'],
  [[-2.5, -8], [5, -10], [76, 86], [82, 90], [-83, -88], [-78, -84], 'down', 'down', 'back', 'sleepy'],
  [[-3, -8], [4.5, -10.4], [42, 66], [60, 82], [-78, -88], [-72, -84], 'down', 'down', 'rest', 'sleepy'],
  [[-3, -8.8], [4, -12], [-38, 14], [28, 74], [-66, -98], [-58, -92], 'down', 'down', 'down', 'awake', [air(13, -13)]],
  [[-3, -8.8], [4, -11.5], [-36, 82], [6, 96], [-54, -118], [-46, -112], 'flat', 'flat', 'down', 'awake', [air(14, -16), speck(12, -13)]],
  [[-3, -8.8], [4, -11.5], [14, 104], [28, 108], [-44, -128], [-36, -122], 'flat', 'flat', 'rest', 'awake', [air(14, -20), speck(13, -16)]],
  [[-2.5, -8.5], [5, -11], [58, 98], [68, 98], [-84, -92], [-62, -76], 'down', 'down', 'up', 'awake', [air(13, -24), speck(13, -20)]],
  [[-2, -8.2], [5.5, -10.5], [84, 94], [84, 90], [-86, -88], [-74, -82], 'down', 'down', 'upback', 'sleepy', [speck(12, -24)]],
];
const swim = SW.map(([hip, neck, an, af, ln, lf, fn, ff, hair, face, fx]) => ({ hip, neck, twist: -0.25, hipTwist: 0.1, head: { hair, face, dx: -1.5, dy: -2 }, armN: { a: an }, armF: { a: af }, legN: { a: ln, foot: fn, rot: 1 }, legF: { a: lf, foot: ff, rot: 1 },
  order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN'], fx }));

// ---- bubble: puff, blow, hop in (0-2), then drift (3-7). Max lags one frame behind the bubble. ----------------------------
// 'back' keeps every bubble pixel behind Max: it wraps around him and never crosses his face.
const soap = (x, y, rx, ry = rx) => cv => fxBubble(cv, x, y, rx, ry, 0, 'back');
const DRIFT = [0, -1, -2, -2, -1], WIDE = [18.8, 19.4, 19.3, 18.3, 18.2], TALL = [18.8, 18.2, 18.3, 19.3, 19.4];
const lotus = i => { const d = DRIFT[(i + 4) % 5], h = -12 + d, breathe = [0, 0, 0.5, 0.5, 0][i];
  return { hip: [0, h], neck: [[0.5, 1, 1, 0, 0][i], h - 7 - breathe], twist: 1, hipTwist: 0.5, head: { face: 'happy', hair: ['down', 'up', 'rest', 'down', 'rest'][i] }, armN: { to: [-8, h + 0.5], bend: 1 }, armF: { to: [9, h + 0.5], bend: -1 },
    legN: { a: [-66, 82], foot: 'flat' }, legF: { a: [66, -72], foot: 'flatBack' }, order: ['legF', 'legN', 'torso', 'armF', 'head', 'armN'], fx: [soap(0, -20 + DRIFT[i], WIDE[i], TALL[i])] }; };
const bubble = [
  { hip: [-0.5, -15], neck: [-0.5, -22.5], head: { face: 'puff' }, armN: { a: [-18, 8] }, armF: { a: [24, 40] }, legN: { to: [-3, -2] }, legF: { to: [3, -2] }, fx: [soap(7, -24, 3)] },
  { hip: [0, -14.8], neck: [2, -21.4], hipTwist: 0.7, head: { face: 'blow', hair: 'fwd' }, armN: { a: [-42, -20] }, armF: { a: [32, 66] }, legN: { to: [-3, -3], foot: 'toe' }, legF: { to: [3, -2] }, fx: [soap(16, -23, 9.3)] },
  { hip: [0, -15], neck: [1, -22], head: { face: 'awake', hair: 'down' }, armN: { a: [-60, -130] }, armF: { a: [60, 130] }, legN: { to: [-4, -7], foot: 'toe' }, legF: { to: [3, -8], foot: 'toe' }, fx: [soap(1, -20, 18.3)] },
  ...[0, 1, 2, 3, 4].map(lotus),
];

// ---- ride: down, push up, top, fall. Hands keep hold of the fur, knees keep hold of the ribs. ------------------------------
const RB = [0, -1, -2, -1], ride = [0, 1, 2, 3].map(i => { const d = RB[i];
  return { hip: [-2.5, -12 + d], neck: [[-1, 0, 1, 0.5][i], -12 + d - [6.5, 7, 7.4, 7][i]], twist: 0.3, hipTwist: 0.3, head: { hair: ['up', 'down', 'rest', 'upback'][i], face: 'awake' }, armN: { to: [6, -14 + [0, -1, -2, -1][i]] }, armF: { to: [8.5, -15 + [0, -1, -2, -1][i]] },
    legN: { to: [3, -3 + [0, 0, -1, 0][i]], foot: 'flat' }, legF: { to: [5, -4 + [0, 0, -1, 0][i]], foot: 'flat' } }; });

export const ANIMS = {
  climb: { label: 'Climb', group: 'air', note: 'Hand over hand, one sleepy rung at a time.', hold: 5, ground: false, box: BOX.stand, frames: climb },
  swim: { label: 'Swim', group: 'air', note: 'A calm breaststroke: pull, kick, glide.', t: [10, 8, 6, 6, 6, 5, 5, 7], ground: false, box: BOX.swim, frames: swim },
  bubble: { label: 'Bubble', group: 'powers', power: 'bubble', note: 'Blow a bubble, hop in, drift away.', t: [9, 9, 8, 11, 11, 11, 11, 11], seq: [0, 1, 2, 3, 4, 5, 6, 7, 3, 4, 5, 6, 7], ground: false, box: [0, -3, 28, 33], frames: bubble },
  ride: { label: 'Riding', group: 'air', note: 'Hold on tight, it is a bouncy dream.', hold: 6, ground: false, box: [0, -1, 12, 30], frames: ride },
};
