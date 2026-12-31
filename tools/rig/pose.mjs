// Small helpers for writing poses.
export const lerp = (a, b, t) => a + (b - a) * t;
/** Blend two poses (numbers and arrays blend, everything else switches at the half way point). */
export function mix(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((v, i) => mix(v, b[i], t));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a ? k in b ? mix(a[k], b[k], t) : (t < 0.5 ? a[k] : undefined) : (t < 0.5 ? undefined : b[k]); for (const k in o) if (o[k] === undefined) delete o[k]; return o; }
  return t < 0.5 ? a : b;
}
/** Copy a pose and change some fields (head and limbs merge, the rest is replaced). */
export function alter(p, c) { const o = { ...p, ...c }; for (const k of ['head']) if (p[k] && c[k]) o[k] = { ...p[k], ...c[k] }; return o; }
/** Move the whole figure. */
export function shift(p, dx, dy) { const m = ([x, y]) => [x + dx, y + dy], o = { ...p, hip: m(p.hip), neck: m(p.neck) }; for (const k of ['armN', 'armF', 'legN', 'legF']) if (p[k].to) o[k] = { ...p[k], to: m(p[k].to) }; if (p.pillow) o.pillow = { ...p.pillow, x: p.pillow.x + dx, y: p.pillow.y + dy }; return o; }
/** The relaxed stand every grounded move starts from and returns to. */
export const STAND = { hip: [0, -15], neck: [0.5, -22], head: {}, armN: { a: [-26, -6] }, armF: { a: [30, 22] }, legN: { to: [-4, -2], foot: 'flat' }, legF: { to: [4, -2], foot: 'flat' } };
/** Hitboxes: [middle x, bottom y, width, height]. They hug the body and leave out loose hair, so a near miss is a miss. */
export const BOX = { stand: [0, 0, 12, 32], crouch: [0, 0, 14, 22], swim: [0, -4, 24, 14], ball: [0, 0, 14, 22] };
