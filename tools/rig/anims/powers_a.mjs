// Powers, part one: Rocket Dash, Time Yawn, Paper Form, Gravity Flip.
import { STAND, BOX, shift } from '../pose.mjs';
import { fxFlame, fxLines, fxSpark, fxClock, glyph, dot } from '../props.mjs';
import { paperize, W, H, OY, IX } from '../raster.mjs';
const R = Math.PI / 180;

// ---- Rocket Dash ------------------------------------------------------------------------------------------------------
// Level flight: near side a little lower than the far side, so both arms and both legs stay readable.
const FLY = ['armF', 'legF', 'torso', 'legN', 'armN', 'head'];
const flight = (dy, ph, hair, streaks) => ({
  hip: [-4, -12 + dy], neck: [4, -13 + dy], twist: -0.45, hipTwist: -0.5, hem: 1, order: FLY,
  head: { face: 'grit', hair, dx: -1, dy: 0 },
  armN: { a: [88, 90] }, armF: { a: [92, 94] },
  legN: { a: [-88, -90], foot: 'flat', rot: 1 }, legF: { a: [-91, -92], foot: 'flat', rot: 1 },
  fx: [cv => fxFlame(cv, -19, -14 + dy, 180, 13, 5, ph), cv => fxFlame(cv, -19, -8 + dy, 180, 15, 5, ph + 2), cv => fxLines(cv, streaks, 'fire')],
});
const SMOKE = [['.44.', '4433', '.32.'], ['..444..', '.44443.', '4444333', '4433332', '.33.22.']];
const smoke = (x, y, size) => cv => glyph(cv, SMOKE[size], x, y, { 2: 'P2', 3: 'P3', 4: 'P4' });
const dash = [
  { hip: [-4, -9], neck: [2.5, -13.5], twist: 0.3, hipTwist: 0.7, hem: 0, head: { face: 'grit', hair: 'up' }, armN: { a: [-80, -100] }, armF: { a: [-50, -10] }, legN: { to: [-2, -3], foot: 'toe' }, legF: { to: [4, -3], foot: 'toe' },
    fx: [cv => fxSpark(cv, -9, -3, 1, 'fire'), cv => fxSpark(cv, -15, -6, 1, 'fire')] },
  { hip: [-4.5, -11], neck: [2.5, -15], twist: -0.35, hipTwist: -0.4, hem: 0, order: FLY, head: { face: 'grit', hair: 'back', dx: -1, dy: 0 }, armN: { a: [96, 100] }, armF: { a: [100, 104] }, legN: { a: [-62, -68], foot: 'flat', rot: 1 }, legF: { a: [-68, -76], foot: 'flat', rot: 1 },
    fx: [cv => fxFlame(cv, -18, -4, 164, 10, 6, 0), cv => fxFlame(cv, -19, -9, 170, 9, 5, 1)] },
  flight(0, 0, 'back2', [[-34, -20, 9], [-26, -25, 12], [-30, -2, 8]]),
  flight(-1, 1, 'back', [[-38, -21, 8], [-32, -26, 12], [-22, -2, 9]]),
  flight(0, 2, 'back2', [[-28, -20, 7], [-38, -25, 10], [-35, -2, 9]]),
  { hip: [2, -13], neck: [-1.5, -19.5], twist: 0.7, hipTwist: 0.6, head: { face: 'awake', hair: 'fwd' }, armN: { a: [-75, -60] }, armF: { a: [75, 105] }, legN: { to: [5, -4], foot: 'heel' }, legF: { to: [12, -7], foot: 'heel' },
    fx: [smoke(-17, -8, 1), smoke(-24, -10, 0), cv => fxSpark(cv, -12, -4, 1, 'fire')] },
];

// ---- Time Yawn --------------------------------------------------------------------------------------------------------
const HC = [0, -29]; // the middle of his head
const clock = (r, turn) => cv => fxClock(cv, HC[0], HC[1], r, turn);
/** Dashed ring, one clean pixel wide. Nothing is drawn below the floor. */
const ring = (r, turn, c = 'Y2', on = 16, off = 14, [x, y] = HC, floor = -1) => cv => {
  const put = (i, j) => { if (((Math.atan2(j, i) / R + turn) % (on + off) + on + off) % (on + off) < on && y + j <= floor) dot(cv, x + i, y + j, c); };
  for (let k = -Math.round(r * 0.7071); k <= r * 0.7071; k++) { const m = Math.round(Math.sqrt(r * r - k * k)); put(m, k); put(-m, k); put(k, m); put(k, -m); }
};
const PLANT = { legN: STAND.legN, legF: STAND.legF };
const time = [
  { ...STAND, head: { face: 'half' }, armN: { a: [-22, 10] }, armF: { a: [26, 34] } },
  { ...PLANT, hip: [0, -15], neck: [0.5, -22.5], head: { face: 'yawn1' }, armN: { a: [-62, -165] }, armF: { a: [62, 160] } },
  { ...PLANT, hip: [0, -15], neck: [0, -23], head: { face: 'yawn1', hair: 'down' }, armN: { a: [-105, -160] }, armF: { a: [105, 155] }, fx: [clock(12, 0)] },
  { ...PLANT, hip: [0, -15], neck: [-0.5, -23], head: { face: 'yawn', hair: 'rest' }, armN: { a: [-128, -148] }, armF: { a: [128, 145] }, fx: [clock(15, 75)] },
  { ...PLANT, hip: [0, -15], neck: [-0.5, -23], head: { face: 'yawn', hair: 'up' }, armN: { a: [-108, -122] }, armF: { a: [108, 120] }, fx: [clock(17, 300), ring(21, 0)] },
  { ...PLANT, hip: [0, -15], neck: [0, -22.5], head: { face: 'yawn', hair: 'rest' }, armN: { a: [-85, -90] }, armF: { a: [85, 90] }, fx: [clock(17, 340), ring(26, 15, 'Y3')] },
  { ...PLANT, hip: [0, -14.5], neck: [0.5, -21], head: { face: 'yawn1', hair: 'down' }, armN: { a: [-50, -40] }, armF: { a: [50, 50] }, fx: [ring(20, 0, 'Y2', 20, 10), ring(31, 0, 'Y3', 10, 20)] },
  { ...STAND, head: { face: 'happy' }, fx: [ring(25, 15, 'Y2', 8, 22), cv => fxSpark(cv, 13, -36, 1), cv => fxSpark(cv, -13, -31, 1)] },
];

// ---- Paper Form -------------------------------------------------------------------------------------------------------
/** The sheet hangs from his neck: rows below it swing sideways, more and more toward the feet. */
function sway(cv, amp, phase, neckY = -21, feetY = 0) {
  const idx = cv.idx.slice(), kind = cv.kind.slice(), mat = cv.mat.slice();
  for (let y = neckY; y <= feetY + 4; y++) {
    const t = (y - neckY) / (feetY - neckY), d = Math.round(amp * t * Math.sin(phase - t * 2.2)) * cv.fx; if (!d) continue;
    for (let x = 4; x < W - 4; x++) { const i = (y + OY) * W + x; cv.idx[i] = idx[i - d]; cv.kind[i] = kind[i - d]; cv.mat[i] = mat[i - d]; }
  }
}
/** Scissors cannot cut into tiny gaps: narrow slits and pockets in the white rim stay plain paper. plain = no pajama lines (edge-on). */
function trim(cv, plain) {
  const N = [1, -1, W, -W], white = i => { cv.idx[i] = IX.P3; cv.kind[i] = 1; cv.mat[i] = 'face'; }, seen = new Uint8Array(W * H);
  for (let i = W; i < W * H - W; i++) {
    if (cv.kind[i] || seen[i]) continue;
    const reg = [i]; seen[i] = 1; for (let q = 0; q < reg.length; q++) for (const n of N) { const j = reg[q] + n; if (j >= 0 && j < W * H && !cv.kind[j] && !seen[j]) { seen[j] = 1; reg.push(j); } }
    if (reg.length < 7) reg.forEach(white);
  }
  const gap = []; for (let i = W; i < W * H - W; i++) if (cv.idx[i] === IX.P0 && N.every(n => cv.kind[i + n])) gap.push(i);
  gap.forEach(white);
  if (plain) for (let i = 0; i < W * H; i++) if (cv.idx[i] === IX.B0) cv.idx[i] = IX.B2;
}
/** paperize works in screen pixels: mirror everything that has a direction. */
const paper = o => cv => { if (o.sway) sway(cv, ...o.sway); paperize(cv, { ...o, mid: (o.mid ?? 0) * cv.fx, lean: (o.lean || 0) * cv.fx, ...(o.crease === undefined ? {} : { crease: o.crease * cv.fx }) }); trim(cv, o.plain); };
const DOLL = { hip: [0, -15], neck: [0, -22], head: { face: 'happy' }, armN: { a: [-100, -100] }, armF: { a: [100, 100] }, legN: { to: [-5, -2], foot: 'flat' }, legF: { to: [5, -2], foot: 'flat' } };
const SPREAD = { ...DOLL, legN: { to: [-7, -3], foot: 'flat' }, legF: { to: [7, -3], foot: 'flat' } };
const paperF = [
  { ...DOLL, post: paper({ sx: 1, rim: false }) },
  { ...DOLL, post: paper({ sx: 0.7, dy: -2, crease: 0.3 }) },
  { ...DOLL, post: paper({ sx: 0.35, dy: -2, crease: 0.3 }) },
  { ...DOLL, hipTwist: 0, legN: { to: [0, -2] }, legF: { to: [0, -2] }, post: paper({ sx: 0.12, dy: -2, plain: true }) },
  ...[0, 1, 2, 3].map(i => {
    const a = i * Math.PI / 2, flap = Math.round(2 * Math.cos(a)), tilt = [0, 1, 0, -1][i], y = [-6, -4, -6, -8][i];
    const arms = 7 * flap;
    return { ...turn({ ...SPREAD, armN: { a: [-94 - arms * 0.6, -98 - arms * 1.4] }, armF: { a: [94 + arms * 0.6, 98 + arms * 1.4] } }, 9 * tilt, [0, -18], { head: 0, foot: 0 }), ground: false, post: paper({ sx: 1, dy: y, lean: 3 * tilt, sway: [4, a], wave: flap ? [1.2, 34, Math.sign(flap) * Math.PI / 2] : null }),
      fx: [cv => fxLines(cv, [[-40 + i * 4, -34, 8], [-39 + (i + 2) % 4 * 4, -14, 7], [19 + i * 3, -20 - i % 2, 6]], 'cloud')] };
  }),
];

// ---- Gravity Flip -----------------------------------------------------------------------------------------------------
/** Turn a whole pose clockwise by any angle about a point; head and feet snap to quarter turns. */
export function turn(p, deg, c = [0, -16], o = {}) {
  const s = Math.sin(deg * R), k = Math.cos(deg * R), V = ([x, y]) => [x * k - y * s, x * s + y * k], T = ([x, y]) => { const v = V([x - c[0], y - c[1]]); return [c[0] + v[0], c[1] + v[1]]; };
  const q = Math.round(deg / 90), limb = (l, foot) => ({ ...l, ...(l.to ? { to: T(l.to) } : { a: l.a.map(a => a - deg) }), ...(foot ? { rot: (l.rot || 0) + (o.foot ?? q) } : {}) });
  const h = p.head || {}, [dx, dy] = V([h.dx || 0, h.dy || 0]);
  return { ...p, hip: T(p.hip), neck: T(p.neck), head: { ...h, rot: o.head ?? q, dx, dy }, armN: limb(p.armN), armF: limb(p.armF), legN: limb(p.legN, true), legF: limb(p.legF, true) };
}
/** Draw a pose standing on a ceiling at y = -h, still facing the same way and still lit from the top left. */
const hang = (p, h, fx = []) => { const q = shift(p, 0, h), flip = cv => { cv.fy = -cv.fy; }; return { ...q, order: [flip, ...(p.order || ['armF', 'legF', 'legN', 'torso', 'head', 'armN'])], fx: [flip, ...fx] }; };
const TUCK = { hip: [-1, -18], neck: [1, -24.5], twist: 0.6, hipTwist: 0.5, head: { face: 'closed', hair: 'rest', dx: 1, dy: 1 }, armN: { to: [5.5, -19.5] }, armF: { to: [7, -19.5] }, legN: { a: [118, -40], foot: 'toe' }, legF: { a: [128, -32], foot: 'toe' }, order: ['armF', 'legF', 'torso', 'legN', 'armN', 'head'] };
const C = [0, -22], vring = (r, t, on = 18, off = 12) => ring(r, t, 'V2', on, off, C, 60), glint = (...l) => l.map(([x, y, s]) => cv => fxSpark(cv, x, y, s, 'magic', 'back'));
const gravity = [
  { ground: true, hip: [-1, -10], neck: [1, -16.5], twist: 0.8, hipTwist: 0.6, head: { face: 'awake', hair: 'up' }, armN: { a: [-50, -20] }, armF: { a: [-20, 10] }, legN: { to: [-4, -2], foot: 'flat' }, legF: { to: [3, -2], foot: 'flat' }, fx: glint([-11, -4, 1], [12, -9, 1]) },
  { ground: true, hip: [0, -16.5], neck: [0, -24], twist: 0.9, hipTwist: 0.6, head: { face: 'awake', hair: 'down' }, armN: { a: [-112, -140] }, armF: { a: [112, 138] }, legN: { to: [-2, -3], foot: 'toe' }, legF: { to: [2, -5], foot: 'toe' }, fx: [vring(18, 0, 10, 20), ...glint([-13, -12, 1], [12, -5, 1])] },
  { ...turn(TUCK, -30, C), fx: [vring(20, 10), ...glint([-13, -9, 1], [14, -36, 1])] },
  { ...turn(TUCK, -75, C), fx: [vring(21, 25), ...glint([13, -11, 1], [-10, -36, 1])] },
  { ...turn(TUCK, -120, C), fx: [vring(21, 40), ...glint([13, -14, 1], [-10, -37, 1])] },
  hang(turn({ ...STAND, head: { face: 'awake', hair: 'up' }, legN: { a: [5, -10], foot: 'toe' }, legF: { a: [40, 0], foot: 'toe' }, armN: { a: [-70, -60] }, armF: { a: [80, 90] } }, -25, [0, -20]), 40, [vring(23, 55, 10, 20), ...glint([-14, -32, 1], [13, -10, 1])]),
  hang({ hip: [0, -12], neck: [1.5, -18.5], twist: 0.8, head: { face: 'awake', hair: 'down' }, armN: { a: [-60, -40] }, armF: { a: [60, 70] }, legN: STAND.legN, legF: STAND.legF }, 40, glint([-13, -36, 1], [14, -35, 1])),
  hang({ ...STAND, head: { face: 'happy' } }, 40),
];

export const ANIMS = {
  dash: { label: 'Rocket Dash', group: 'powers', note: 'Fists out, feet on fire, straight ahead!', power: 'dash', loop: false, ground: false, t: [5, 3, 4, 4, 4, 7], seq: [0, 1, 2, 3, 4, 2, 3, 4, 5], box: [0, -6, 24, 18], frames: dash },
  time: { label: 'Time Yawn', group: 'powers', note: 'A yawn so big that even the clock slows down.', power: 'time', loop: false, t: [8, 7, 6, 6, 12, 7, 7, 14], box: BOX.stand, frames: time },
  paper: { label: 'Paper Form', group: 'powers', note: 'Folds flat, then flutters off like a kite.', power: 'paper', t: [10, 4, 4, 5, 7, 7, 7, 7], seq: [0, 1, 2, 3, 2, 1, 4, 5, 6, 7, 4, 5, 6, 7, 4, 5, 6, 7, 4, 1, 2, 3], box: [0, 0, 4, 32], frames: paperF },
  gravity: { label: 'Gravity Flip', group: 'powers', note: 'Up is down now. The ceiling is just another floor.', power: 'gravity', loop: false, ground: false, t: [7, 4, 4, 4, 4, 5, 5, 12], box: [0, -10, 12, 20], frames: gravity },
};
