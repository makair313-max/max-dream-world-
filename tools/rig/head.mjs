// Max's head, hands and feet, drawn by hand pixel by pixel.
//
// HEAD. One shape in every pose. Digits are hair shades: 0 outline, 1 dark, 2 base, 3 light, 4 shine. Letters are skin:
// k outline, p deep, q shade, r base, s light. Every view has hand-painted light maps for the four ways the top-left light can
// hit him: litBack (he faces right), litFace (he faces left), and the two "under" maps for lying down or the ceiling.
// Grids are always written facing right.
export const HEAD = {
  front: {
    at: [7, 14],
    litBack: [
      '.....00........',
      '....0430..00...',
      '.00.044000430..',
      '.030444333320..',
      '..044433232220.',
      '.00443233222210',
      '043332332222110',
      '.03323222222110',
      '.0022122122110.',
      '.0021qq12qq10..',
      '..kqrrrrrrrrk..',
      '..kqrrrrrrrrk..',
      '...krrrrrrrqk..',
      '....krrrrrqk...',
      '.....kkkkkk....',
    ],
    litFace: [
      '.....00........',
      '....0230..00...',
      '.00.023000340..',
      '.020222333440..',
      '..012223334440.',
      '.00122233443330',
      '012222233432330',
      '.01122223323320',
      '.0011221223220.',
      '.0011qq12qr20..',
      '..kqrrrrrrrrk..',
      '..kqrrrrrrrsk..',
      '...kqrrrrrrsk..',
      '....kqrrrrrk...',
      '.....kkkkkk....',
    ],
    // upside down: his face is up and the tufts hang, so the light reaches the fringe first and the tufts last
    underBack: [
      '.....00........',
      '....0210..00...',
      '.00.022000110..',
      '.020222222110..',
      '..022222221110.',
      '.00232222221110',
      '033333232221110',
      '.04443332322210',
      '.0344334332210.',
      '.0033qq32qq20..',
      '..kqrrrrrrrrk..',
      '..kqrrrrrrrrk..',
      '...krrrrrrrqk..',
      '....krrrrrqk...',
      '.....kkkkkk....',
    ],
    underFace: [
      '.....00........',
      '....0120..00...',
      '.00.011000220..',
      '.010111222220..',
      '..011122222220.',
      '.00111222222330',
      '011122222323330',
      '.01122232334440',
      '.0112233443340.',
      '.0012qq23qr30..',
      '..kqrrrrrrrrk..',
      '..kqrrrrrrrsk..',
      '...kqrrrrrrsk..',
      '....kqrrrrrk...',
      '.....kkkkkk....',
    ],
  },
  // seen from behind, for climbing: same outline and tufts, hair down to the nape, both ears
  back: {
    at: [7, 14], face: false,
    litBack: [
      '.....00........',
      '....0430..00...',
      '.00.044000430..',
      '.030444333320..',
      '..044433322220.',
      '.00444333222210',
      '043443332222110',
      '.03443322222110',
      '.0334332222210.',
      '.0333332222110.',
      '.kr3322222110k.',
      '.kq0221221100k.',
      '..k0021211000..',
      '....0k1q10k0...',
      '.....kqqqk.....',
    ],
    litFace: [
      '.....00........',
      '....0230..00...',
      '.00.023000340..',
      '.020222333440..',
      '..012222333440.',
      '.00122223334430',
      '011222223334330',
      '.01122222334330',
      '.0112222233330.',
      '.0011222233320.',
      '.k0011222233rk.',
      '.k0001122120qk.',
      '..0001121200k..',
      '...0k01q1k0....',
      '.....kqqqk.....',
    ],
  },
};
// Lying down or on the ceiling the light can come from below the chin: keep the locks, move the big light and dark areas.
function relight(rows, sx) {
  const level = (x, y, sy) => { let nx = (x - 7) / 8.5, ny = (y - 6) / 7.5; const q = Math.hypot(nx, ny); if (q > 0.97) { nx *= 0.97 / q; ny *= 0.97 / q; } return 1.7 + 1.4 * (nx * sx * 0.52 + ny * sy * 0.62 + Math.sqrt(1 - nx * nx - ny * ny) * 0.59); };
  return rows.map((r, y) => [...r].map((c, x) => '1234'.includes(c) ? String(Math.max(1, Math.min(4, Math.round(+c - level(x, y, -1) + level(x, y, 1))))) : c).join(''));
}
for (const v of Object.values(HEAD)) { v.underBack ||= relight(v.litBack, -1); v.underFace ||= relight(v.litFace, 1); }

// Faces are laid over the head: row number -> pixels. Lids 9, lashes 10, iris 11, nose and cheeks 12, mouth 12-13.
// Both eyes always sit on the same rows and mirror each other. Outer corners droop: drowsy, never angry.
export const FACE = {
  sleepy: { 9: '....qqq..qqq', 10: '....qee..eeq', 11: '....ewE..wEe', 12: '...c....q..c', 13: '.......pp' },
  half: { 9: '....qqq..qqq', 10: '....qee..eeq', 11: '....eEE..EEe', 12: '...c....q..c', 13: '.......pp' },
  closed: { 9: '....qqq..qqq', 10: '....qqq..qqq', 11: '....eee..eee', 12: '...c....q..c', 13: '.......pp' },
  awake: { 9: '.....ee..ee', 10: '....ewE..wEe', 11: '.....wE..wE', 12: '...c....q..c', 13: '.......pp' },
  // three small closed-mouth smiles: eyes sleepy, eyes open, eyes shut
  soft: { 9: '....qqq..qqq', 10: '....qee..eeq', 11: '....ewE..wEe', 12: '...c..p..p.c', 13: '.......pp' },
  smile: { 9: '.....ee..ee', 10: '....ewE..wEe', 11: '.....wE..wE', 12: '...c..p..p.c', 13: '.......pp' },
  content: { 9: '....qqq..qqq', 10: '....qqq..qqq', 11: '....eee..eee', 12: '...c..p..p.c', 13: '.......pp' },
  yawn1: { 9: '....qqq..qqq', 10: '....qqq..qqq', 11: '....eee..eee', 12: '...c...mm..c', 13: '.......mm' },
  yawn: { 9: '....qqq..qqq', 10: '....eee..eee', 11: '......mmmm', 12: '...c..mmmm.c', 13: '......nnnn' },
  happy: { 10: '.....ee..ee', 11: '....e..rr..e', 12: '...c..mmmm.c', 13: '.......nn' },
  joy: { 10: '.....ee..ee', 11: '....e..rr..e', 12: '...c.mmmmm.c', 13: '......nnn' },
  hurt: { 9: '....e......e', 10: '.....ee..ee', 11: '....e......e', 12: '......mmmm', 13: '......nnnn' },
  grit: { 9: '....qee..eeq', 10: '....qqE..Eqq', 11: '.....wE..wE', 12: '...c....q..c', 13: '......www' },
  blow: { 9: '....qqq..qqq', 10: '....qee..eeq', 11: '....ewE..wEe', 12: '...cc...mm.c', 13: '...cc...mm' },
  puff: { 9: '....qqq..qqq', 10: '....eee..eee', 11: '...cc......cc'.slice(0, 12), 12: '...ccc..p.cc', 13: '....c..pp.c' },
};
// Normally the hand is built along the forearm (see handMask in body.mjs). These drawings are used when a pose gives hrot.
export const HANDS = {
  fist: { at: [2, 2], ball: { x: 1.6, y: 1.6, r: 2.4 }, rows: ['.kkk.', 'ksssk', 'ksssk', 'kssk.', '.kk..'] },
  open: { at: [2, 2], ball: { x: 2, y: 2, r: 2.6 }, rows: ['.kkkk.', 'ksssSk', 'ksssk.', 'kassk.', '.kkk..'] },
};
// at = the ankle joint. Bottom row of "flat" is the ground row.
export const FEET = {
  flat: { at: [2, 0], ball: { x: 3, y: 1, r: 5 }, rows: ['kssssk..', 'ksssSSk.', '.kkkkk..'] },
  toe: { at: [2, 1], ball: { x: 3, y: 2, r: 5 }, rows: ['........', '.kssk...', '.kssssk.', '..kssSk.', '...kkk..'] },
  heel: { at: [2, 2], ball: { x: 3, y: 2, r: 5 }, rows: ['.....kk.', '.k.kksSk', '.ksssssk', 'ksssskk.', '.kkkk...'] },
  down: { at: [2, 0], ball: { x: 2, y: 1, r: 5 }, rows: ['.kssk.', '.ksssk', '..kssk', '...kk.'] },
};

/** Hair bounce. The hair keeps its drawing; only the loose tufts on top slide by a pixel or two, or lift and settle. */
const cache = new WeakMap(); // view -> state -> bounced view
export function hairState(view, state = 'rest') {
  if (state === 'rest' || !state) return view;
  if (!cache.has(view)) cache.set(view, new Map());
  const mine = cache.get(view); if (mine.has(state)) return mine.get(state);
  const [H, V] = { back: [[-1, -1, -1], 0], back2: [[-2, -2, -1, -1], 0], fwd: [[1, 1, 1], 0], up: [[], 1], up2: [[], 2], down: [[], -1], upback: [[-1, -1, -1], 1] }[state] || [[], 0];
  const slide = (r, d) => { const n = r.length; return d < 0 ? (r + '.'.repeat(-d)).slice(-d).padEnd(n, '.') : d > 0 ? ('.'.repeat(d) + r).slice(0, n + 2) : r; };
  const pad = Math.max(0, -Math.min(0, ...H));
  const make = rows => { let r = rows.map(x => '.'.repeat(pad) + x).map((x, i) => H[i] ? slide(x, H[i]) : x); if (V > 0) {
      // the tufts stretch from the root: main tuft first, the small front tuft one pixel less
      const c = pad + (H[1] || 0), none = '.'.repeat(r[1].length), grow = '.'.repeat(4 + c) + r[2].slice(4 + c, 8 + c), top = r[1].slice(0, 8 + c), front = x => none.slice(0, 1) + x.slice(9 + c);
      r = V === 1 ? [r[0], r[1], grow + front(r[2]), ...r.slice(2)] : [r[0], (top + none).slice(0, none.length), grow + front(r[1]), grow + front(r[2]), ...r.slice(2)];
    }
    if (V < 0) r = [...r.slice(0, 1), ...r.slice(2)]; return r; };
  const o = { ...view, at: [view.at[0] + pad, view.at[1] + V], faceShift: [pad, V] }; for (const m of ['litBack', 'litFace', 'underBack', 'underFace']) if (view[m]) o[m] = make(view[m]);
  mine.set(state, o); return o;
}
