// Head close-ups: node tools/rig/headlab.mjs OUT.png [zoom] - every view and face, lit for right, left, ceiling and lying down, plus 1x-3x.
import { Canvas, stampHead, W, OX, OY } from './raster.mjs';
import { Img, text } from './png.mjs';
import { HEAD, FACE, hairState } from './head.mjs';
const [out, z = 10, faces = 'sleepy', views = 'front', states = 'rest'] = process.argv.slice(2), Z = +z, lut = globalThis.MAXGAME.palette.buildLut('none');
const cells = []; for (const v of views.split(',')) for (const s of states.split(',')) for (const f of (faces === 'all' ? Object.keys(FACE) : faces.split(','))) cells.push([v, f, s]);
const modes = [[1, 1, 0], [-1, 1, 0], ...(process.argv.includes('--turn') ? [[1, -1, 0], [1, 1, 1], [1, 1, 3], [-1, 1, 1]] : [])], C = 22, img = new Img(cells.length * C * Z, modes.length * (C * Z + 14) + 60, [118, 150, 188, 255]);
const blit = (cv, X, Y, z, c0, r0) => { for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const c = cv.idx[(y - r0 + OY) * W + x - c0 + OX]; if (c) img.rect(X + x * z, Y + y * z, z, z, [lut[c * 4], lut[c * 4 + 1], lut[c * 4 + 2], 255]); } };
modes.forEach(([fx, fy, rot], m) => cells.forEach(([v, f, s], i) => { const cv = new Canvas(); cv.fx = fx; cv.fy = fy; stampHead(cv, hairState(HEAD[v], s), HEAD[v].face === false ? null : FACE[f], 0, 0, 1, { rot });
  const a = fy < 0 ? 3 : rot === 1 ? 11 : rot === 3 ? 11 : 18, b = rot === 1 ? (fx < 0 ? 19 : 3) : rot === 3 ? 19 : 11;
  blit(cv, i * C * Z, m * (C * Z + 14) + 12, Z, b, a); text(img, `${f} ${s}`, i * C * Z + 4, m * (C * Z + 14) + 2, [20, 24, 50, 255]);
  if (m < 2) blit(cv, 6 + i * 130 + m * 60, modes.length * (C * Z + 14) + 2, 2, b, a); }));
img.save(out);
