// What the loose ends do. Every scene is a plain function of time and progress,
// so scrolling back undoes everything exactly.
import { GLYPHS } from './stage.js?8e780893';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);

function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// quaternions, written into arrays to avoid garbage
export function qAxis(o, k, x, y, z, a) { const s = Math.sin(a / 2); o[k] = x * s; o[k + 1] = y * s; o[k + 2] = z * s; o[k + 3] = Math.cos(a / 2); }
export function qMul(o, k, a, i, b, j) {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3];
  o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
export function qMix(o, k, a, i, b, j, t) {
  let d = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3]; const s = d < 0 ? -1 : 1, u = 1 - t; let l = 0;
  for (let n = 0; n < 4; n++) { o[k + n] = a[i + n] * u + b[j + n] * t * s; l += o[k + n] * o[k + n]; } l = 1 / Math.sqrt(l); for (let n = 0; n < 4; n++) o[k + n] *= l;
}

export class Marks {
  constructor(n, seed = 7) {
    const r = rng(seed); this.n = n; this.r = r;
    const f = k => new Float32Array(n * k);
    this.g = new Uint8Array(n); this.u = f(6); this.dir = f(3); this.face = f(4); this.spin = f(4);
    const order = [0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9, 9, 10, 11, 11];
    const ga = Math.PI * (3 - Math.sqrt(5)), q1 = [0, 0, 0, 1], q2 = [0, 0, 0, 1], q3 = [0, 0, 0, 1];
    for (let i = 0; i < n; i++) {
      this.g[i] = order[Math.floor(r() * order.length)] % GLYPHS;
      for (let k = 0; k < 6; k++) this.u[i * 6 + k] = r();
      // even points on a sphere, each mark lying on the surface like a scale
      const y = 1 - 2 * (i + .5) / n, w = Math.sqrt(1 - y * y), a = ga * i, x = Math.cos(a) * w, z = Math.sin(a) * w;
      this.dir[i * 3] = x; this.dir[i * 3 + 1] = y; this.dir[i * 3 + 2] = z;
      const ax = -y, ay = x, l = Math.hypot(ax, ay) || 1, an = Math.acos(clamp(z, -1, 1));
      qAxis(q1, 0, ax / l, ay / l, 0, an); qAxis(q2, 0, 0, 0, 1, r() * TAU); qMul(q3, 0, q1, 0, q2, 0);
      const t = r() * TAU; qAxis(q2, 0, Math.cos(t), Math.sin(t), 0, (r() - .5) * .24); qMul(this.face, i * 4, q3, 0, q2, 0);
      const sx = r() - .5, sy = r() - .5, sz = r() - .5, sl = Math.hypot(sx, sy, sz) || 1; this.spin.set([sx / sl, sy / sl, sz / sl, .25 + r() * .9], i * 4);
    }
    this.p = f(3); this.q = f(4); this.push = f(3);
  }
}

// Orbiting the headline: near ones pass in front of the letters, far ones behind.
export function storm(m, i, t, S, p, q) {
  const k = i * 6, u = m.u, r0 = .20 + .80 * Math.sqrt(u[k]), a = u[k + 1] * TAU + t * (.085 + .10 * (1 - r0)) + r0 * 1.7;
  const x = Math.cos(a) * r0 * S.rx, z = Math.sin(a) * r0 * S.rz + S.z, y = (u[k + 2] - .5) * S.ry * (.55 + .45 * r0) + Math.sin(t * .23 + u[k + 3] * TAU) * 16;
  p[0] = S.x + x * S.c - y * S.s; p[1] = S.y + x * S.s + y * S.c; p[2] = z;
  const w = u[k + 4], s = S.size * (.42 + .75 * w * w + (w > .955 ? 1.5 : 0));
  const o = i * 4; qAxis(q, 0, m.spin[o], m.spin[o + 1], m.spin[o + 2], u[k + 5] * TAU + t * m.spin[o + 3] * .55);
  return s;
}
// Packed on the surface of the full stop
export function ball(m, i, t, B, p, q) {
  const d = i * 3, c = Math.cos(B.a), s = Math.sin(B.a), x = m.dir[d] * c + m.dir[d + 2] * s, z0 = -m.dir[d] * s + m.dir[d + 2] * c, y0 = m.dir[d + 1];
  const y = y0 * B.tc - z0 * B.ts, z = y0 * B.ts + z0 * B.tc, r = B.r * (.965 + .026 * m.u[i * 6 + 3]);
  p[0] = B.x + x * r; p[1] = B.y + y * r; p[2] = B.z + z * r; p[3] = z;
  qMul(q, 0, B.q, 0, m.face, i * 4);
  return B.s;
}
