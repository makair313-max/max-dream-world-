// Everything in the kit on one page, to check props and effects.
import * as P from './props.mjs';
import { paperize } from './raster.mjs';
const base = { hip: [0, -15], neck: [0.5, -22], armN: { a: [-14, 2] }, armF: { a: [18, 16] }, legN: { to: [-3, -2] }, legF: { to: [3, -2] } };
const f = o => ({ frames: [{ ...base, ...o }] });
export const ANIMS = {
  pillow_a: { frames: [0, 30, 60, 90, 120, 150].map(a => ({ ...base, pillow: { x: 16, y: -14, a, z: 'front' } })) },
  hug: f({ armN: { to: [6, -15] }, armF: { to: [8, -14] }, pillow: { x: 6, y: -14, a: 80 } }),
  back: f({ head: { view: 'back' }, armN: { a: [-150, -175] }, armF: { a: [120, 165] } }),
  paper: { frames: [1, 0.75, 0.4, 0.14].map((sx, i) => ({ ...base, post: cv => paperize(cv, { sx, crease: 0.2, wave: i ? null : [1, 18, 0] }) })) },
  fx1: f({ fx: [c => P.fxBubble(c, 0, -18, 19, 21, 0), c => P.fxSpark(c, 20, -40, 3), c => P.fxSpark(c, 26, -30, 2, 'ice'), c => P.fxStar(c, 27, -18, 1), c => P.fxStar(c, 27, -8, 0)] }),
  fx2: f({ fx: [c => P.fxFlame(c, -6, -6, 180, 14, 7, 0), c => P.fxFlame(c, -6, -14, 180, 14, 7, 1), c => P.fxClock(c, 20, -20, 11, 40), c => P.fxZ(c, 16, -40, 2), c => P.fxZ(c, 24, -46, 1)] }),
  fx3: f({ fx: [c => P.fxArc(c, 0, -16, 20, -100, 40, 6), c => P.fxPuff(c, -16, -4, 4, 0), c => P.fxPuff(c, -24, -4, 4, 0.7), c => P.fxFlake(c, 28, -30, 2), c => P.fxRing(c, 0, -18, 24, 'V2', { dash: [20, 10] })] }),
  lamp: f({ armF: { a: [120, 160] }, order: ['armF', 'legF', 'legN', 'torso', 'head', 'armN', c => { P.drawing(c, P.LAMP, 13, -34); P.drawing(c, P.ROCKET, 24, -10); P.drawing(c, P.ROCKET, 34, -10, 11, 1); }], fx: [c => P.fxSpark(c, 15, -35, 1)] }),
};
