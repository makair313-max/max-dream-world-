// Walking and running. Planted feet move back exactly as far as the body moves forward, so they never slide.
import { BOX } from '../pose.mjs';
const near = (x, y, foot, rest) => ({ to: [x - 1, y], foot, ...rest }), far = (x, y, foot, rest) => ({ to: [x + 1, y], foot, ...rest });

// ---- walk: 8 frames, 5 ticks each, 0.6 px per tick = 3 px per frame -------------------------------------------------
const WF = [[6, -2, 'heel'], [3, -2, 'flat'], [0, -2, 'flat'], [-3, -2, 'flat'], [-6, -3, 'toe'], [-4, -6, 'toe'], [4, -5, 'flat'], [7, -4, 'heel']];
const WHIP = [-14, -14, -15, -15], WHAIR = ['rest', 'down', 'rest', 'up'];
// far arm, frame by frame: well in front of him, passing behind the shirt, then clearly behind his back
const WARM = [[38, 54], [30, 44], [2, 18], [-56, -34], [-60, -44], [-56, -34], [2, 18], [30, 44]];
const walk = Array.from({ length: 8 }, (_, i) => {
  const a = Math.cos(i / 8 * 2 * Math.PI), n = WF[i], f = WF[(i + 4) % 8], h = WHIP[i % 4];
  return { hip: [0, h], neck: [1, h - 7], twist: 0.55 + a * 0.45, hipTwist: 0.5, head: { hair: WHAIR[i % 4] }, armN: { a: [2 - a * 36, 26 - a * 34] }, armF: { a: WARM[i] }, legN: near(...n), legF: far(...f) };
});

// ---- run: 10 frames, 3 ticks each, 2 px per tick = 6 px per frame ----------------------------------------------------
const RF = [[6, -2, 'flat'], [0, -2, 'flat'], [-6, -3, 'toe'], [-9, -7, 'toe'], [-10, -11, 'toe', 1], [-9, -11, 'toe', 1], [-5, -9, 'toe', 1], [4, -8, 'toe'], [9, -9, 'heel'], [9, -5, 'heel']];
const RHIP = [-13, -13, -14, -16, -15], RHAIR = ['down', 'rest', 'back', 'upback', 'back'];
const RARM = [[40, 112], [46, 124], [80, 120], [-30, 75], [-72, -62], [-74, -46], [-78, -50], [-72, -54], [-30, 75], [16, 92]];
const run = Array.from({ length: 10 }, (_, i) => {
  const a = Math.cos((i - 0.5) / 10 * 2 * Math.PI), n = RF[i], f = RF[(i + 5) % 10], h = RHIP[i % 5];
  return { hip: [0, h], neck: [3, h - 7], twist: 0.35 + a * 0.4, hipTwist: 0.35, head: { hair: RHAIR[i % 5], face: 'awake' }, armN: { a: [-22 - a * 56, 74 - a * 55 - a * a * 18] }, armF: { a: RARM[i] }, legN: near(n[0], n[1], n[2], n[3] ? { rot: n[3] } : {}), legF: far(f[0], f[1], f[2], f[3] ? { rot: f[3] } : {}) };
});

export const ANIMS = {
  walk: { label: 'Walk', group: 'basics', note: 'A sleepy amble. Feet stay glued to the ground.', hold: 5, speed: 0.6, box: BOX.stand, plant: { legN: [0, 1, 2, 3, 4], legF: [4, 5, 6, 7, 0] }, frames: walk },
  run: { label: 'Run', group: 'basics', note: 'Leaning in, hair streaming back.', hold: 3, speed: 2, box: [2, 0, 12, 32], plant: { legN: [0, 1, 2], legF: [5, 6, 7] }, airborne: [3, 4, 8, 9], frames: run },
};
for (const i of ANIMS.run.airborne) ANIMS.run.frames[i].ground = false;
