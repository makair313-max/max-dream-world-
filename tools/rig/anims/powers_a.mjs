// Powers, part one: Rocket Dash, Time Yawn, Paper Form, Gravity Flip.
import { STAND, BOX, shift } from '../pose.mjs';
import { fxLines, fxSpark, glyph, dot } from '../props.mjs';
import { paperize, snap, W, H, IX } from '../raster.mjs';
import { BONE } from '../body.mjs';
const R = Math.PI / 180;

// ---- Rocket Dash ------------------------------------------------------------------------------------------------------
// Flying like a hero in pajamas: far fist first, near arm swept back, chest lifted, legs trailing in a loose scissor.
const FLY = ['armF', 'legF', 'legN', 'torso', 'armN', 'head'];
/** Hand-drawn foot flames, tail to the left, root on the right. The last three flicker in flight. */
const FLAME = [
  ['...1223.', '.1223344', '11223444', '..122333'],
  ['........223...', '...1222334433.', '11222233444444', '..11122334444.', '......122333..'],
  ['1.......2233..', '112..22334443.', '.1122223344444', '....1122334444', '.......12233..'],
  ['.......12233..', '....1223344433', '.1122223344444', '11..122334443.', '.......2233...'],
];
/** The flame starts right at the toes: works out where the ankle of a trailing leg is and hangs the drawing on it. */
const jet = (n, limb, root, dx, dy) => (cv, c) => {
  const [a, b] = limb.a.map(q => q * R), e = snap([c[root][0] + Math.sin(a) * BONE.thigh + Math.sin(b) * BONE.shin, c[root][1] + Math.cos(a) * BONE.thigh + Math.cos(b) * BONE.shin]);
  const w = FLAME[n][0].length; glyph(cv, FLAME[n], Math.round(e[0]) + dx - (w - 1 - (w >> 1)), Math.round(e[1]) + dy, { 1: 'F1', 2: 'F2', 3: 'F3', 4: 'F4' });
};
const flight = ({ hip, neck, near, far, arm, punch, hair, streaks, flames }) => {
  const legN = { a: near, foot: 'down', rot: 1 }, legF = { a: far, foot: 'flat', rot: 2 };
  return { hip, neck, twist: 0.8, hipTwist: 0.2, order: FLY, head: { face: 'grit', hair }, armN: { a: arm }, armF: { a: punch }, legN, legF,
    fx: [jet(flames[0], legF, 'hpF', -4, -1), jet(flames[1], legN, 'hpN', -3, 2), cv => fxLines(cv, streaks, 'fire')] };
};
const SMOKE = [['.44.', '4433', '.32.'], ['..444..', '.44443.', '4444333', '4433332', '.33.22.']];
const smoke = (x, y, size) => cv => glyph(cv, SMOKE[size], x, y, { 2: 'P2', 3: 'P3', 4: 'P4' });
const dash = [
  { ground: true, box: [0, 0, 14, 26], hip: [-4, -10], neck: [1, -15.5], twist: 0.8, hipTwist: 1, hem: -1, head: { face: 'grit', hair: 'up' }, armN: { a: [-74, -96] }, armF: { a: [74, 104] }, legN: { to: [-7, -3], foot: 'toe' }, legF: { to: [4, -2], foot: 'flat' },
    fx: [cv => fxSpark(cv, -14, -3, 1, 'fire'), cv => fxSpark(cv, -18, -7, 1, 'fire')] },
  flight({ hip: [-3, -13], neck: [2, -18.5], near: [-32, -46], far: [-60, -84], arm: [-80, -95], punch: [106, 108], hair: 'back', streaks: [], flames: [0, 0] }),
  flight({ hip: [-4, -12], neck: [2.5, -17], near: [-46, -62], far: [-84, -92], arm: [-90, -100], punch: [104, 104], hair: 'back2', streaks: [[-27, -26, 9], [-37, -21, 8]], flames: [1, 2] }),
  flight({ hip: [-4, -12], neck: [3, -16.5], near: [-54, -68], far: [-88, -94], arm: [-88, -96], punch: [101, 101], hair: 'back', streaks: [[-32, -26, 9], [-26, -21, 8]], flames: [2, 3] }),
  flight({ hip: [-4, -12.5], neck: [2.5, -17], near: [-50, -72], far: [-88, -96], arm: [-92, -104], punch: [103, 103], hair: 'back2', streaks: [[-37, -26, 9], [-32, -21, 8]], flames: [3, 1] }),
  { ground: true, box: [-1, 0, 12, 30], hip: [-0.5, -13], neck: [-3, -19.5], twist: 0.8, hipTwist: 0.8, head: { face: 'awake', hair: 'fwd' }, armN: { a: [-70, -52] }, armF: { a: [66, 92] }, legN: { to: [-4, -2], foot: 'flat' }, legF: { to: [7.5, -2], foot: 'heel' },
    fx: [smoke(-17, -5, 1), smoke(-24, -7, 0), cv => fxSpark(cv, -11, -2, 1, 'fire')] },
];

// ---- Time Yawn --------------------------------------------------------------------------------------------------------
const HC = [0, -46]; // the middle of the clock floats clear above his mop of hair, so the whole reading of it shows
/** Every pixel of a one-pixel circle, mirror-symmetric in all four directions. */
const circle = (r, put) => { for (let k = -Math.round(r * 0.7071); k <= r * 0.7071; k++) { const m = Math.round(Math.sqrt(r * r - k * k)); put(m, k); put(-m, k); put(k, m); put(k, -m); } };
/** Ring of evenly spaced dashes centered on the twelve hours (on = 30 closes it). turn rotates them. Nothing is drawn below the floor. */
const ring = (r, c = 'Y2', on = 30, turn = 0, [x, y] = HC, floor = -1) => cv => circle(r, (i, j) => {
  const a = ((Math.atan2(j, i) / R + turn) % 30 + 45) % 30 - 15; if (Math.abs(a) <= on / 2 && y + j <= floor) dot(cv, x + i, y + j, c);
});
/** Golden clock face behind his head: a lit double ring, hour marks grown onto it, and two hands that peek out from behind his hair. */
const clock = (r, min, hour) => cv => {
  const [x, y] = HC, lit = (i, j) => -i * cv.fx - j * cv.fy;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < r + 0.5 && d >= r - 1.5) dot(cv, x + i, y + j, d >= r - 0.5 ? 'Y1' : lit(i, j) > 0 ? 'Y3' : 'Y2'); }
  for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let k = 2; k < 5; k++) dot(cv, x + i * (r - k), y + j * (r - k), k < 4 ? 'Y3' : 'Y2');
  const hand = (deg, l, c) => { const u = Math.sin(deg * R), v = -Math.cos(deg * R), n = Math.max(Math.abs(u), Math.abs(v)); for (let k = 0; k <= l * n; k++) dot(cv, x + Math.round(u / n * k) * cv.fx, y + Math.round(v / n * k), c); };
  hand(hour, r - 8, 'Y3'); hand(min, r - 5, 'Y4');
  for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) dot(cv, x + i, y + j, 'Y2'); dot(cv, x, y, 'Y4');
};
const PLANT = { legN: STAND.legN, legF: STAND.legF }, TIPTOE = { legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -3], foot: 'toe' } };
const time = [
  { ...STAND, head: { face: 'half' }, armN: { a: [-22, 10] }, armF: { a: [26, 34] } },
  { ...PLANT, hip: [0, -14.5], neck: [0.5, -21.5], head: { face: 'yawn1' }, armN: { a: [-70, -140] }, armF: { a: [70, 135] } },
  { ...PLANT, hip: [0, -15], neck: [0, -22.5], head: { face: 'yawn1', hair: 'down' }, armN: { a: [-116, -138] }, armF: { a: [116, 136] }, fx: [ring(13, 'Y2', 30, 0, HC, -36)] },
  { ...TIPTOE, hip: [0, -16], neck: [0, -24], head: { face: 'yawn', hair: 'rest' }, armN: { a: [-130, -142] }, armF: { a: [130, 140] }, fx: [clock(17, 0, 296.6)] },
  { ...TIPTOE, hip: [0, -16], neck: [0, -24], head: { face: 'yawn', hair: 'up' }, armN: { a: [-126, -132] }, armF: { a: [126, 130] }, fx: [clock(18, 26.6, 296.6), ring(22, 'Y3', 20, 0, HC, -30)] },
  { ...PLANT, hip: [0, -15], neck: [0, -22.5], head: { face: 'yawn', hair: 'rest' }, armN: { a: [-92, -100] }, armF: { a: [92, 98] }, fx: [clock(18, 45, 296.6), ring(27, 'Y3', 14, 0, HC, -30)] },
  { ...PLANT, hip: [0, -14.5], neck: [0.5, -21], head: { face: 'yawn1', hair: 'down' }, armN: { a: [-50, -40] }, armF: { a: [50, 50] }, fx: [ring(18, 'Y2', 14, 0, HC, -33)] },
  { ...STAND, head: { face: 'content' }, fx: [cv => fxSpark(cv, 14, -38, 1), cv => fxSpark(cv, -14, -33, 1), cv => fxSpark(cv, 3, -46, 1)] },
];

// ---- Paper Form -------------------------------------------------------------------------------------------------------
const NAMES = globalThis.MAXGAME.palette.COLORS.map(c => c[0]), EDGE = { H: 'H0', S: 'S0', C: 'S0', B: 'B0', W: 'B0' };
/** Change rows [from, to] of the finished drawing: get(row, x) names the old column that lands on pose column x (undefined = empty). */
function remap(cv, from, to, get) {
  const idx = cv.idx.slice(), kind = cv.kind.slice(), mat = cv.mat.slice();
  for (let y = from; y <= to; y++) for (let x = -40; x <= 40; x++) { const i = cv.at(x * cv.fx, y), q = get(y, x), j = q === undefined ? -1 : cv.at(q * cv.fx, y); cv.idx[i] = j < 0 ? 0 : idx[j]; cv.kind[i] = j < 0 ? 0 : kind[j]; cv.mat[i] = j < 0 ? null : mat[j]; }
}
/** The sheet turns away: every zone keeps a hand-picked list of its columns (column 0 stays in the middle), and the tiny face is drawn anew. */
function fold(cv, { head, body, legs, face }) {
  remap(cv, -40, 4, (y, x) => { const l = y < -24 ? head : y < -13 ? body : legs; return l[l.indexOf(0) + x]; });
  const MAP = { k: 'S0', r: 'S3', e: 'E0', m: 'M0', n: 'M1', c: 'C1' };
  (face || []).forEach((row, j) => [...row].forEach((ch, i) => { const x = i - (row.length >> 1); if (MAP[ch]) cv.set(x, j - 28, MAP[ch], 1, 0, 'face'); else cv.set(x, j - 28, 'P0', 0); }));
}
/** Flat print: hair in two calm areas, and every cut edge gets its dark line back. */
function print(cv) {
  const N = [1, -1, W, -W], N8 = [...N, W + 1, W - 1, 1 - W, -1 - W], same = (i, c) => N8.filter(n => cv.idx[i + n] === c).length;
  for (let p = 0; p < 3; p++) { const ch = []; for (let i = W; i < W * H - W; i++) if (cv.idx[i] === IX.H3 && same(i, IX.H3) < 4 && same(i, IX.H2) > 1) ch.push([i, IX.H2]); else if (cv.idx[i] === IX.H2 && same(i, IX.H3) > 4) ch.push([i, IX.H3]); ch.forEach(([i, c]) => { cv.idx[i] = c; }); }
  const cut = []; for (let i = W; i < W * H - W; i++) if (cv.kind[i] === 1 && N.some(n => !cv.kind[i + n])) cut.push(i);
  for (const i of cut) { const e = EDGE[NAMES[cv.idx[i]][0]]; if (e) { cv.idx[i] = IX[e]; cv.kind[i] = 2; } }
}
/** White paper margin, one pixel wide with full corners, but cut tight around the hair so every tuft still shows in the outline.
 *  Scissors cannot cut into tiny gaps, so slits and pockets stay plain paper. */
function margin(cv, tufts = true) {
  const N = [1, -1, W, -W], N8 = [...N, W + 1, W - 1, 1 - W, -1 - W], isHair = i => cv.kind[i] && NAMES[cv.idx[i]][0] === 'H', top = cv.idx.findIndex((c, i) => isHair(i)), tuft = i => tufts && isHair(i) && i < top + 5 * W, grow = (dirs, name, kind) => { const add = []; for (let i = W + 1; i < W * H - W - 1; i++) if (!cv.kind[i] && dirs.some(n => cv.kind[i + n] && (N.includes(n) || !tuft(i + n)))) add.push(i); add.forEach(i => { cv.idx[i] = IX[name]; cv.kind[i] = kind; cv.mat[i] = 'face'; }); };
  const white = i => { cv.idx[i] = IX.P3; cv.kind[i] = 1; cv.mat[i] = 'face'; };
  grow(N8, 'P3', 1);
  for (let p = 0; p < 2; p++) { const add = []; for (let i = W; i < W * H - W; i++) if (!cv.kind[i] && N.filter(n => cv.kind[i + n]).length > 2) add.push(i); add.forEach(white); } // notches
  const seen = new Uint8Array(W * H);
  for (let i = W; i < W * H - W; i++) {
    if (cv.kind[i] || seen[i]) continue;
    const reg = [i]; seen[i] = 1; for (let q = 0; q < reg.length; q++) for (const n of N) { const j = reg[q] + n; if (j >= 0 && j < W * H && !cv.kind[j] && !seen[j]) { seen[j] = 1; reg.push(j); } }
    if (reg.length < 14) reg.forEach(white);
  }
  grow(N, 'P0', 2);
}
/** The whole paper treatment: dy lifts the sheet so its margin stands on the floor, bow curls it, plain = no outlines inside (edge-on). */
const paper = (o = {}) => cv => {
  paperize(cv, { sx: 1, rim: false, mid: 0, dy: o.dy });
  if (o.fold) fold(cv, o.fold);
  if (o.bow) remap(cv, -40, 4, (y, x) => x + Math.round(o.bow * Math.cos((y + 2) / 36 * 2 * Math.PI)));
  print(cv); if (o.plain) for (let i = 0; i < W * H; i++) if (cv.kind[i]) { const n = NAMES[cv.idx[i]]; cv.idx[i] = IX[{ H0: 'H2', S0: 'S3', E0: 'S3', M0: 'S3', M1: 'S3', B0: 'B3' }[n] || n]; }
  if (o.rim !== false) margin(cv, !o.plain);
};
const HALF = { // turned about 45 degrees
  head: [-6, -5, -4, -2, -1, 0, 1, 2, 3, 4, 6], body: [-15, -14, -13, -12, -11, -9, -7, -5, -4, -3, -2, 0, 1, 3, 4, 5, 7, 9, 11, 12, 13, 14, 15], legs: [-7, -6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6, 7, 9],
  face: ['krerrrerk', 'kerrrrrek', 'kcrmmmrck', '.krrnrrk.'] };
const THIN = { // almost edge-on
  head: [-6, -2, -1, 0, 2, 4, 6], body: [-15, -14, -12, -9, -4, -2, 0, 1, 4, 9, 12, 14, 15], legs: [-6, -4, -3, -1, 0, 1, 3, 4, 6],
  face: ['krererk', 'krrrrrk', 'kcrmrck', '.krrrk.'] };
const DOLL = { hip: [0, -15], neck: [0, -22], head: { face: 'happy' }, armN: { a: [-100, -100] }, armF: { a: [100, 100] }, legN: { to: [-5, -2], foot: 'flat' }, legF: { to: [5, -2], foot: 'flat' } };
/** Fluttering: the sheet rocks from side to side, the arms flap like wings and the legs trail behind the swing. */
const flutter = i => {
  const a = i * Math.PI / 2, up = Math.cos(a), hip = -12 * Math.sin(a + 0.3), shin = -24 * Math.sin(a - 0.5);
  const p = { ...DOLL, head: { face: 'happy', hair: ['up', 'up', 'rest', 'rest'][i] }, armN: { a: [-95 - 20 * up, -98 - 36 * up] }, armF: { a: [95 + 20 * up, 98 + 36 * up] }, legN: { a: [-17 + hip, -14 + shin], foot: 'flat' }, legF: { a: [17 + hip, 14 + shin], foot: 'flat' } };
  return { ...shift(turn(p, 10 * Math.sin(a), [0, -18], { head: 0, foot: 0 }), 0, [-6, -4, -6, -8][i]), ground: false, box: [0, -10, 12, 30], post: paper(), fx: [cv => fxLines(cv, [[-29 - i * 4, -37, 8], [-29 - (i + 2) % 4 * 4, -9, 7]], 'cloud')] };
};
const paperF = [
  { ...DOLL, box: BOX.stand, post: paper({ rim: false }) },
  { ...DOLL, box: [0, 0, 10, 32], post: paper({ fold: HALF, dy: -2 }) },
  { ...DOLL, box: [0, 0, 8, 32], post: paper({ fold: THIN, dy: -2 }) },
  { ...DOLL, hipTwist: 0, legN: { to: [0, -2] }, legF: { to: [0, -2] }, post: paper({ fold: { head: [0], body: [0], legs: [0] }, dy: -2, plain: true, bow: 1 }) },
  ...[0, 1, 2, 3].map(flutter),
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
const C = [0, -22];
/** Weightless: arms drift out, one knee floats up, the other leg trails. */
const float = (near, far, knee = [62, -8]) => ({ hip: [-0.5, -18], neck: [0.5, -25.5], twist: 0.9, hipTwist: 0.7, head: { face: 'awake', hair: 'rest' }, armN: { a: near }, armF: { a: far }, legN: { a: [8, -38], foot: 'toe' }, legF: { a: knee, foot: 'toe' } });
/** Two magic swooshes chase each other around him the way he turns: fat bright front, thin violet tail. deg = where the front is. */
const whirl = (deg, len = 66, r = 20) => cv => [r, r - 1].forEach((q, thin) => circle(q, (i, j) => {
  const a = ((Math.atan2(j, i) / R - deg) % 180 + 180) % 180; if (a <= (thin ? len * 0.5 : len)) dot(cv, C[0] + i, C[1] + j, thin || a > len * 0.66 ? 'V2' : 'V3');
}));
const glint = (...l) => l.map(([x, y, s]) => cv => fxSpark(cv, x, y, s, 'magic', 'back'));
const gravity = [
  { ground: true, box: BOX.crouch, hip: [-1, -11.5], neck: [0, -17.5], twist: 0.9, hipTwist: 1, hem: 0.5, head: { face: 'awake', hair: 'up' }, armN: { a: [-58, -44] }, armF: { a: [66, 58] }, legN: { to: [-4, -2], foot: 'flat' }, legF: { to: [4, -2], foot: 'flat' }, fx: glint([-15, -3, 1], [17, -5, 1]) },
  { ground: true, box: BOX.stand, hip: [-1, -15.5], neck: [-0.5, -23], twist: 0.9, hipTwist: 0.8, head: { face: 'awake', hair: 'down' }, armN: { a: [-112, -140] }, armF: { a: [112, 138] }, legN: { to: [-4, -3], foot: 'toe' }, legF: { to: [4, -6], foot: 'toe' }, fx: glint([-13, -12, 1], [12, -5, 1]) },
  { ...turn(float([-95, -125], [66, 92], [48, -14]), -35, C), fx: [whirl(-65)] },
  { ...turn(float([-95, -120], [90, 115]), -90, C), box: [-4, -17, 20, 12], fx: [whirl(-115)] },
  hang(turn(float([-85, -100], [64, 66], [34, -18]), -45, [0, -20]), 40, [whirl(-165)]),
  // the near foot lands first, exactly where it will stand
  hang({ ...turn({ ...STAND, head: { face: 'awake', hair: 'up' }, legF: { a: [42, 2], foot: 'toe' }, armN: { a: [-70, -60] }, armF: { a: [80, 90] } }, -20, [0, -20]), legN: STAND.legN }, 40, [whirl(-205, 44)]),
  hang({ box: [0, -19, 14, 22], hip: [0, -12], neck: [1.5, -18.5], twist: 0.8, head: { face: 'awake', hair: 'down' }, armN: { a: [-60, -40] }, armF: { a: [60, 70] }, legN: STAND.legN, legF: STAND.legF }, 40, glint([-13, -36, 1], [14, -35, 1])),
  hang({ ...STAND, box: [0, -9, 12, 32], head: { face: 'soft' } }, 40),
];

export const ANIMS = {
  dash: { label: 'Rocket Dash', floor: true, group: 'powers', note: 'Fists out, feet on fire, straight ahead!', power: 'dash', loop: false, ground: false, t: [5, 3, 4, 4, 4, 7], seq: [0, 1, 2, 3, 4, 2, 3, 4, 5], box: [0, -10, 20, 18], frames: dash },
  time: { label: 'Time Yawn', group: 'powers', note: 'A yawn so big that even the clock slows down.', power: 'time', loop: false, t: [8, 7, 6, 6, 12, 7, 7, 14], box: BOX.stand, frames: time },
  paper: { label: 'Paper Form', group: 'powers', note: 'Folds flat, then flutters off like a kite.', power: 'paper', t: [10, 4, 4, 5, 7, 7, 7, 7], seq: [0, 1, 2, 3, 2, 1, 4, 5, 6, 7, 4, 5, 6, 7, 4, 5, 6, 7, 4, 1, 2, 3, 2, 1], box: [0, 0, 4, 32], frames: paperF },
  gravity: { label: 'Gravity Flip', floor: true, roof: 40, group: 'powers', note: 'Up is down now. The ceiling is just another floor.', power: 'gravity', loop: false, ground: false, t: [7, 4, 4, 4, 4, 5, 5, 12], box: [0, -10, 12, 20], frames: gravity },
};
