// Side-by-side sheet: node tools/rig/sheet.mjs OUT.png module zoom right|left|both [names] [--sil] [--power=x] [--ceiling] [--wrap=10] [--fixed]
// Every frame of every named animation in one row per facing, on a shared ground line, with frame numbers.
import { W, H, OX, OY } from './raster.mjs';
import { Img, text } from './png.mjs';
import { drawMax } from './body.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const [out, module, z = 8, faces = 'both', names] = args.filter(a => !a.startsWith('--')), Z = +z, A = (await import(new URL(module, import.meta.url))).ANIMS, lut = globalThis.MAXGAME.palette.buildLut(opt.power || 'none');
const cells = []; for (const n of names && names !== 'all' ? names.split(',') : Object.keys(A)) A[n].frames.forEach((p, i) => cells.push([A[n].frames.length > 1 ? `${n} ${i}` : n, p]));
const wrap = +(opt.wrap || cells.length), rows = []; for (let i = 0; i < cells.length; i += wrap) for (const f of faces === 'both' ? [false, true] : [faces === 'left']) rows.push([cells.slice(i, i + wrap), f]);
const lines = rows.map(([cs, flip]) => { let y0 = 0, y1 = 0; const d = cs.map(([n, p]) => { const cv = drawMax(p, { flip, ceiling: !!opt.ceiling }); if (cv.warn.length) console.log(n, flip ? 'L' : 'R', cv.warn.join('; ')); let l = 99, r = -99; for (let i = 0; i < W * H; i++) if (cv.idx[i]) { const x = i % W - OX, y = (i / W | 0) - OY; l = Math.min(l, x); r = Math.max(r, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { n, cv, l: l - 2, w: r - l + 5 }; }); if (opt.fixed) { const l = Math.min(...d.map(c => c.l)), r = Math.max(...d.map(c => c.l + c.w)); d.forEach(c => { c.l = l; c.w = r - l; }); } return { d, y0: y0 - 2, h: y1 - y0 + 5 }; });
const img = new Img(Math.max(...lines.map(l => l.d.reduce((a, c) => a + Math.max(c.w * Z, c.n.length * 8 + 10), 0))), lines.reduce((a, l) => a + l.h * Z + 16, 0), [118, 150, 188, 255]); let Y = 0;
for (const l of lines) { let X = 0; for (const c of l.d) { const cw = Math.max(c.w * Z, c.n.length * 8 + 10); text(img, c.n, X + 4, Y + 3, [20, 24, 50, 255]); img.rect(X, Y + 16 + (1 - l.y0) * Z, cw - 4, 2, [40, 60, 90, 255]); if (opt.fixed) img.rect(X + ((-c.l) * Z + Z / 2 | 0), Y + 16, 1, l.h * Z, [92, 122, 162, 255]);
  for (let y = 0; y < l.h; y++) for (let x = 0; x < c.w; x++) { const px = x + c.l + OX, py = y + l.y0 + OY; if (px < 0 || py < 0 || px >= W || py >= H) continue; const k = c.cv.idx[py * W + px]; if (k) img.rect(X + x * Z, Y + 16 + y * Z, Z, Z, opt.sil ? [16, 18, 40, 255] : [lut[k * 4], lut[k * 4 + 1], lut[k * 4 + 2], 255]); } X += cw; } Y += l.h * Z + 16; }
img.save(out); console.log(out, img.w + 'x' + img.h);
