// Max's body: one fixed skeleton (bone lengths never change) painted by the pixel rasterizer.
import { Canvas, sweepMask, lineKeys, key, clean, paint, stamp, stampHead, sealOutline, closePinholes, declutter, tidy, ik, snap } from './raster.mjs';
import { pillow } from './props.mjs';
import { HEAD, FACE, HANDS, FEET, hairState } from './head.mjs';

export const BONE = { thigh: 6.6, shin: 6.6, upper: 4.5, fore: 4.5, torso: 8 };
const ID = { armF: 1, legF: 2, legN: 3, torso: 4, head: 5, armN: 6, handN: 7, handF: 8, footN: 9, footF: 10, prop: 11 };
const rad = d => d * Math.PI / 180;
/** angle: 0 = straight down, 90 = forward, 180 = up */
export const dir = a => [Math.sin(rad(a)), Math.cos(rad(a))];
const mod = (a, n) => ((a % n) + n) % n;

function limbPose(root, spec, l1, l2, bend) {
  if (spec.to) {
    const r = ik(root, spec.to, l1, l2, spec.bend ?? bend), t = l1 / (l1 + l2), m = [root[0] + (r.end[0] - root[0]) * t, root[1] + (r.end[1] - root[1]) * t];
    const straight = Math.hypot(r.joint[0] - m[0], r.joint[1] - m[1]) < 1.5; // an almost straight limb is drawn straight: no one-pixel kinks
    return { j: straight ? m : r.joint, e: r.end, over: r.over };
  }
  const [a, b] = spec.a, d1 = dir(a), d2 = dir(b), j = [root[0] + d1[0] * l1, root[1] + d1[1] * l1];
  return { j, e: [j[0] + d2[0] * l2, j[1] + d2[1] * l2], over: 0 };
}

/** Bare wrist (2 px) plus a hand that always points along the forearm: a 3x2 mitt on straight arms, a rounded 3x3 fist on diagonal ones. */
function handMask(cuff, e, n, open) {
  const diag = Math.min(Math.abs(n[0]), Math.abs(n[1])) > 0.46, m = sweepMask([cuff, [e[0] + n[0] * 0.4, e[1] + n[1] * 0.4]], [2, 2]);
  const put = (x, y, nx, ny) => m.set(key(x, y), { nx, ny, u: 0, k: 0, s: 0, len: 1 }), sx = Math.sign(n[0]) || 1, sy = Math.sign(n[1]) || 1;
  const cx = Math.round(e[0] + n[0]), cy = Math.round(e[1] + n[1]);
  if (diag) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if (open || x !== sx || y !== sy) put(cx + x, cy + y, x * 0.7, y * 0.7); }
  else for (let a = 0; a < (open ? 3 : 2); a++) for (let c = -1; c <= 1; c++) { if (Math.abs(n[1]) > Math.abs(n[0])) put(cx + c, cy + a * sy, c * 0.7, 0); else put(cx + a * sx, cy + c, 0, c * 0.7); }
  return m;
}

/** Draw one pose. Optional pose fields added to the base set: hem = how far the shirt hangs below the hip (default 2). */
export function drawMax(pose, opt = {}) {
  const cv = new Canvas(); cv.fx = opt.flip ? -1 : 1; cv.fy = opt.ceiling ? -1 : 1;
  const p = pose, twist = p.twist ?? 1, hip = p.hip, neck = p.neck;
  const warn = [];
  // torso axis
  const tx = neck[0] - hip[0], ty = neck[1] - hip[1], tl = Math.hypot(tx, ty), ux = tx / tl, uy = ty / tl; // up along the spine
  const side = [-uy, ux];                                                    // forward direction across the chest
  const shN = snap([neck[0] - ux * 2.4 - side[0] * 3 * twist, neck[1] - uy * 2.4 - side[1] * 3 * twist]);
  const shF = snap([neck[0] - ux * 2.4 + side[0] * 3.5 * twist, neck[1] - uy * 2.4 + side[1] * 3.5 * twist]);
  const ht = p.hipTwist ?? 1;
  const hpN = snap([hip[0] - side[0] * 2.3 * ht, hip[1] - side[1] * 2.3 * ht]), hpF = snap([hip[0] + side[0] * 2.3 * ht, hip[1] + side[1] * 2.3 * ht]);

  const ctx = { shN, shF, hpN, hpF, neck, hip, ID };
  // a raised near knee comes out in front of the shirt hem
  const nk = limbPose(hpN, p.legN, BONE.thigh, BONE.shin, 1).j, kneeUp = (nk[0] - hpN[0]) * ux + (nk[1] - hpN[1]) * uy > -BONE.thigh * 0.55;
  const limbMat = (line, rel) => (v, x, y) => ({ mat: line.has(key(x, y)) ? 'pale' : 'blue', rel });
  const leg = (spec, root, id, fid, far) => {
    const q = limbPose(root, spec, BONE.thigh, BONE.shin, 1); if (q.over > 0.35) warn.push(`${far ? 'far' : 'near'} leg overreach ${q.over.toFixed(2)}`);
    const k = snap(q.j), e = snap(q.e), dx = e[0] - k[0], dy = e[1] - k[1], l = Math.hypot(dx, dy) || 1;
    const cuff = [k[0] + dx / l * (l - 3.2), k[1] + dy / l * (l - 3.2)];     // trousers end above the ankle: too short
    const rel = far ? -1 : 0, max = far ? 2 : 3, foot = FEET[spec.foot || 'flat'];
    paint(cv, sweepMask([cuff, e], [2, 2]), fid, () => ({ mat: 'skin', rel }), { inner: 0, max });
    stamp(cv, foot, Math.round(e[0]), Math.round(e[1]), fid, { rot: spec.rot || 0, rel, joinLine: (x, y, o) => o === fid });
    const m = clean(sweepMask([root, k, cuff], [4, 4, 4]));
    paint(cv, m, id, limbMat(lineKeys([root, k, cuff]), rel), { inner: 0, max, join: !far && kneeUp ? null : { ids: [ID.torso], upto: 2 } });
  };
  const arm = (spec, root, id, hid, far) => {
    const q = limbPose(root, spec, BONE.upper, BONE.fore, -1); if (q.over > 0.35) warn.push(`${far ? 'far' : 'near'} arm overreach ${q.over.toFixed(2)}`);
    const k = snap(q.j), e = snap(q.e), dx = e[0] - k[0], dy = e[1] - k[1], l = Math.hypot(dx, dy) || 1;
    const cuff = [k[0] + dx / l * (l - 2), k[1] + dy / l * (l - 2)], rel = far ? -1 : 0, max = far ? 2 : 3;
    if (spec.hrot != null) stamp(cv, HANDS[spec.hand || 'fist'], Math.round(e[0] + dx / l), Math.round(e[1] + dy / l), hid, { rot: spec.hrot, rel });
    else paint(cv, handMask(cuff, e, [dx / l, dy / l], spec.hand === 'open'), hid, () => ({ mat: 'skin', rel }), { inner: 0, max });
    const m = clean(sweepMask([root, k, cuff], [3, 3, 3], { capStart: true }));
    // the stripe starts below the shoulder so it never tangles with the collar
    const a0 = [root[0] + (k[0] - root[0]) * 0.35, root[1] + (k[1] - root[1]) * 0.35];
    // a sleeve never eats his jaw or cheek: only a hand held up to the face (and the forearm behind it) may cover the head
    const H = p.head || {}, hx = neck[0] + (H.dx || 0), hy = neck[1] + (H.dy || 0), up = Math.abs(e[0] - hx) < 9 && e[1] < hy && e[1] > hy - 15;
    const skip = far ? null : (v, x, y, i) => i >= 0 && cv.kind[i] && cv.own[i] === ID.head && (v.s < BONE.upper || !up && !H.rot && y > hy - 4);
    paint(cv, m, id, limbMat(lineKeys([a0, k, cuff]), rel), { inner: 0, max, skip, join: { ids: [ID.torso], upto: 1.5 } });
    ctx[far ? 'handF' : 'handN'] = [Math.round(e[0] + dx / l), Math.round(e[1] + dy / l)]; // for props and effects drawn after this arm
  };
  const torso = () => {
    const top = [neck[0] - ux * 1, neck[1] - uy * 1], hem = p.hem ?? 2, bot = [hip[0] - ux * hem, hip[1] - uy * hem], L = Math.hypot(top[0] - bot[0], top[1] - bot[1]);
    const wd = s => { const w = s < 0.8 ? 5 : s > L - 1.4 ? 8 : 7; return w - (1 - Math.abs(twist)) * 1.4; };
    const m = clean(sweepMask([top, bot], [8, 8], { width: wd }));
    const back = (p.head || {}).view === 'back';
    const c = back ? 0 : 1; // the button line sits a little toward the way he faces
    paint(cv, m, ID.torso, v => {
      const d = v.k - c, row = Math.round(v.s);
      if (back) return row === 0 ? 'pale' : mod(d, 3) === 0 ? 'pale' : 'blue';
      if (row === 0) return d === 0 || d === -1 ? 'neck' : d >= -3 && d <= 2 ? 'pale' : 'blue';
      if (row === 1) return d === 0 ? 'neck' : d >= -2 && d <= 1 ? 'pale' : 'blue';
      if (d === 0 && (row === 4 || row === 7)) return { mat: 'button', rel: 0 };
      return mod(d, 3) === 0 ? 'pale' : 'blue';
    }, { inner: 0, max: 3 });
  };
  const head = () => {
    const h = p.head || {}, g = hairState(HEAD[h.view || 'front'], h.hair), hx = Math.round(neck[0] + (h.dx || 0)), hy = Math.round(neck[1] + (h.dy || 0));
    stampHead(cv, g, g.face === false ? null : FACE[h.face || 'sleepy'], hx, hy, ID.head, { rot: h.rot || 0, lean: h.lean });
  };
  const hold = () => { if (p.pillow) { const q = p.pillow; pillow(cv, q.x, q.y, q.a || 0, q); } };
  // back to front. The pillow goes in front of the body and under the near hand unless pose.pillow.z says 'back' or 'front'.
  let order = p.order || (kneeUp ? ['armF', 'legF', 'torso', 'legN', 'head', 'armN'] : ['armF', 'legF', 'legN', 'torso', 'head', 'armN']);
  if (p.pillow && !order.includes('pillow')) { order = [...order]; const z = p.pillow.z || 'mid', i = z === 'back' ? 0 : z === 'front' ? order.length : order.indexOf('armN'); order.splice(i, 0, 'pillow'); }
  for (const part of order) {
    if (part === 'armF') arm(p.armF, shF, ID.armF, ID.handF, true);
    else if (part === 'armN') arm(p.armN, shN, ID.armN, ID.handN, false);
    else if (part === 'legF') leg(p.legF, hpF, ID.legF, ID.footF, true);
    else if (part === 'legN') leg(p.legN, hpN, ID.legN, ID.footN, false);
    else if (part === 'torso') torso();
    else if (part === 'head') head();
    else if (part === 'pillow') hold();
    else if (typeof part === 'function') part(cv, ctx);
  }
  sealOutline(cv);
  closePinholes(cv);
  declutter(cv);
  tidy(cv);
  if (p.post) p.post(cv, ctx);                    // whole-figure change (Paper Form)
  for (const f of p.fx || []) f(cv, ctx);         // effects on top of the finished figure
  cv.warn = warn;
  return cv;
}
