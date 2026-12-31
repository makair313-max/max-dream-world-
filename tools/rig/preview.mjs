// Contact-sheet preview. Usage: node tools/rig/preview.mjs OUT.png name[,name...] [--zoom=8] [--face=both|right|left] [--power=slam] [--ceiling] [--module=./keyposes.mjs]
// Each frame is drawn on a cell with a ground line; frame number on top. Prints rig warnings.
import { W, H, OX, OY } from './raster.mjs';
import { Img, text } from './png.mjs';
import { drawMax } from './body.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const [out, names] = args.filter(a => !a.startsWith('--'));
const mod = await import(new URL(opt.module || './anims.mjs', import.meta.url)); const ANIMS = mod.ANIMS;
const list = names === 'all' ? Object.keys(ANIMS) : names.split(','), Z = +(opt.zoom || 8), faces = opt.face === 'left' ? [true] : opt.face === 'right' ? [false] : [false, true];
const lut = globalThis.MAXGAME.palette.buildLut(opt.power || 'none'), rows = [];
for (const n of list) for (const flip of faces) {
  const cells = ANIMS[n].frames.map((p, i) => { const cv = drawMax(p, { flip, ceiling: !!opt.ceiling }); if (cv.warn.length) console.log(`${n}[${i}] ${flip ? 'L' : 'R'}: ${cv.warn.join('; ')}`); return cv; });
  let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  for (const cv of cells) for (let i = 0; i < W * H; i++) if (cv.idx[i]) { const x = i % W - OX, y = (i / W | 0) - OY; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  rows.push({ n: n + (flip ? ' l' : ' r'), cells, x0: x0 - 2, y0: y0 - 2, w: x1 - x0 + 5, h: Math.max(y1, 0) - y0 + 5 });
}
const wrap = +(opt.wrap || 99), lines = rows.flatMap(r => { const o = []; for (let i = 0; i < r.cells.length; i += wrap) o.push({ ...r, cells: r.cells.slice(i, i + wrap), first: i }); return o; });
const TW = Math.max(...lines.map(r => r.w * r.cells.length)) * Z, TH = lines.reduce((a, r) => a + r.h * Z + 16, 0), img = new Img(TW, TH, [118, 150, 188, 255]);
let Y = 0;
for (const r of lines) {
  text(img, r.n, 4, Y + 3, [20, 24, 50, 255]);
  r.cells.forEach((cv, k) => {
    const X = k * r.w * Z; if (k % 2) img.rect(X, Y + 16, r.w * Z, r.h * Z, [108, 139, 177, 255]);
    img.rect(X, Y + 16 + (1 - r.y0) * Z, r.w * Z, 2, [40, 60, 90, 255]);
    text(img, String(r.first + k), X + r.w * Z - 20, Y + 3, [20, 24, 50, 255]);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const px = x + r.x0 + OX, py = y + r.y0 + OY; if (px < 0 || py < 0 || px >= W || py >= H) continue; const c = cv.idx[py * W + px]; if (c) img.rect(X + x * Z, Y + 16 + y * Z, Z, Z, [lut[c * 4], lut[c * 4 + 1], lut[c * 4 + 2], 255]); }
  });
  Y += r.h * Z + 16;
}
img.save(out); console.log(`${out} ${TW}x${TH}`);
