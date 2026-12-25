// Builds solid, bevelled 3D type from the brand serif's outlines, in the browser.
// The outlines are 8 KB; the meshes they become are never downloaded.
import earcut from './earcut.js?8e780893';

// TrueType contour [x, y, onCurve, ...] to a polyline. `turn` is the largest angle a straight piece may cover.
function flatten(c, turn) {
  const q = [];
  const n = c.length / 3;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]];
    q.push(a);
    if (!a[2] && !c[j * 3 + 2]) q.push([(a[0] + c[j * 3]) / 2, (a[1] + c[j * 3 + 1]) / 2, 1]);
  }
  const s = q.findIndex(p => p[2]);
  const r = q.slice(s).concat(q.slice(0, s));
  const out = [];
  for (let i = 0; i < r.length;) {
    const a = r[i], b = r[(i + 1) % r.length];
    if (b[2]) { out.push([a[0], a[1]]); i++; continue; }
    const d = r[(i + 2) % r.length];
    const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const a2 = Math.atan2(d[1] - b[1], d[0] - b[0]);
    let da = Math.abs(a2 - a1); if (da > Math.PI) da = 2 * Math.PI - da;
    const k = Math.max(1, Math.ceil(da / turn));
    for (let m = 0; m < k; m++) {
      const t = m / k, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], u * u * a[1] + 2 * u * t * b[1] + t * t * d[1]]);
    }
    i += 2;
  }
  return out.filter((p, i) => { const o = out[(i + 1) % out.length]; return Math.hypot(o[0] - p[0], o[1] - p[1]) > 1.2; });
}

const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };
const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1]) && pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };

// One glyph to { v: Float32Array (x y z nx ny nz), i: Uint32Array, size }. Units: 1 = one em.
export function glyphMesh(contours, { em = 1000, depth = .15, bevel = .012, rings = 1, turn = .4, centre = true, back = true } = {}) {
  const V = [], I = [];
  const polys = contours.map(c => flatten(c, turn).map(p => [p[0] / em, p[1] / em]));
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  for (const p of polys) for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  if (centre) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; for (const p of polys) for (const q of p) { q[0] -= cx; q[1] -= cy; } }
  const zf = depth / 2, zb = -depth / 2;
  const caps = [];
  for (const p of polys) {
    const n = p.length, cols = [];
    const nor = p.map((a, i) => { const b = p[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let i = 0; i < n; i++) {
      const a = nor[(i + n - 1) % n], b = nor[i], d = a[0] * b[0] + a[1] * b[1];
      const k = Math.min(1 / Math.max(.18, 1 + d), 1.6);
      const m = [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
      const sharp = d < .82;
      const s = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, av = [(a[0] + b[0]) / s, (a[1] + b[1]) / s];
      cols.push({ p: p[i], m, a: sharp ? a : av, b: sharp ? b : av, sharp });
    }
    // rings from the front face round to the back
    const R = [];
    for (let r = 0; r <= rings; r++) { const t = Math.PI / 2 * (1 - r / Math.max(1, rings)); R.push([bevel * (1 - Math.cos(t)), zf - bevel + bevel * Math.sin(t), Math.cos(t), Math.sin(t)]); }
    if (!bevel || !rings) { R.length = 0; R.push([0, zf, 1, 0]); }
    const f = R.length;
    for (let r = 0; r < f; r++) { const q = R[f - 1 - r]; if (!back && r > 0) break; R.push([q[0], zb + zf - q[1], q[2], -q[3]]); }
    const put = (c, nn, r) => { V.push(c.p[0] - c.m[0] * r[0], c.p[1] - c.m[1] * r[0], r[1], nn[0] * r[2], nn[1] * r[2], r[3]); };
    const base = [];
    for (const c of cols) {
      const ia = V.length / 6; for (const r of R) put(c, c.a, r);
      let ib = ia; if (c.sharp) { ib = V.length / 6; for (const r of R) put(c, c.b, r); }
      base.push([ia, ib]);
    }
    for (let i = 0; i < n; i++) {
      const A = base[i][1], B = base[(i + 1) % n][0];
      for (let r = 0; r < R.length - 1; r++) I.push(A + r, B + r, A + r + 1, B + r, B + r + 1, A + r + 1);
    }
    caps.push({ out: p, ins: cols.map(c => [c.p[0] - c.m[0] * bevel * (rings ? 1 : 0), c.p[1] - c.m[1] * bevel * (rings ? 1 : 0)]), a: area(p) });
  }
  // front and back faces
  const sign = Math.sign(caps.reduce((m, c) => Math.abs(c.a) > Math.abs(m) ? c.a : m, 0));
  const outer = caps.filter(c => Math.sign(c.a) === sign), holes = caps.filter(c => Math.sign(c.a) !== sign);
  for (const o of outer) {
    const mine = holes.filter(h => inside(h.out[0], o.out) && !outer.some(q => q !== o && Math.abs(q.a) < Math.abs(o.a) && inside(h.out[0], q.out)));
    const flat = [], hi = [];
    for (const c of [o, ...mine]) { if (c !== o) hi.push(flat.length / 2); for (const q of c.ins) flat.push(q[0], q[1]); }
    const t = earcut(flat, hi.length ? hi : null, 2);
    for (const side of back ? [1, -1] : [1]) {
      const b = V.length / 6;
      for (let k = 0; k < flat.length; k += 2) V.push(flat[k], flat[k + 1], side > 0 ? zf : zb, 0, 0, side);
      for (let k = 0; k < t.length; k += 3) I.push(b + t[k], b + t[k + 1], b + t[k + 2]);
    }
  }
  return { v: V, i: I, size: [x1 - x0, y1 - y0], left: x0 };
}

export function sphereMesh(u, w) {
  const V = [], I = [];
  for (let j = 0; j <= w; j++) for (let i = 0; i <= u; i++) {
    const a = i / u * Math.PI * 2, b = j / w * Math.PI, x = Math.cos(a) * Math.sin(b), y = Math.cos(b), z = Math.sin(a) * Math.sin(b);
    V.push(x, y, z, x, y, z);
    if (j < w && i < u) { const k = j * (u + 1) + i; I.push(k, k + 1, k + u + 1, k + 1, k + u + 2, k + u + 1); }
  }
  return { v: V, i: I, size: [2, 2] };
}
