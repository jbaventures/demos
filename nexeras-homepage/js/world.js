// The three 3D scenes: the opening, find-fix-keep, and the last full stop.
// Each is drawn from (time, progress) alone. Nothing is simulated, so scrolling back undoes it exactly.
import { Stage } from './stage.js';
import { Marks, storm, ball, clamp, mix, step, easeInOut, easeOut, qAxis, qMul, qMix, TAU } from './scenes.js';

// the marks worth finding: ? % € ! @ & * ( ?
const LEAD = [2, 7, 10, 3, 8, 4, 9, 5, 2];

export class World {
  constructor(canvas, type, phone, keep) {
    this.phone = phone; this.side = phone ? 9 : 12; this.N = this.side ** 3;
    this.st = new Stage(canvas, type, { count: this.N, shadow: phone ? 1024 : 2048, taps: phone ? 6 : 10, keep });
    this.M = new Marks(this.N); LEAD.forEach((g, i) => { this.M.g[i] = g; }); this.push = new Float32Array(this.N * 3);
    this.p = [0, 0, 0, 0]; this.q = [0, 0, 0, 1]; this.b = [0, 0, 0, 0]; this.bq = [0, 0, 0, 1]; this.o = [0, 0, 0, 1]; this.a1 = [0, 0, 0, 1]; this.a2 = [0, 0, 0, 1];
    this.cam = [0, 0]; this.spin = 0; this.tipK = 0; this.tipR = [0, 0, 0, 0];
  }
  resize() { this.st.resize(); this.W = this.st.W; this.H = this.st.H; }

  // Take the letters from the page's own heading, so the 3D type sits exactly on the HTML type.
  // up: how far the opening has already scrolled off the top. words: places the marks must keep clear.
  measure(h1, up, words) {
    this.resize(); const { W, H } = this, fs = this.fs = parseFloat(getComputedStyle(h1).fontSize), L = this.L = [], r = document.createRange(); let end = [0, 0];
    const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.data.length; i++) {
      if (/\s/.test(n.data[i])) continue;
      r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(), base = q.top - up + q.height / 2 + .3505 * fs;
      L.push([n.data[i], q.left - W / 2, H / 2 - base]); end = [q.right, base];
    }
    const tall = W / H < 1, R = tall ? Math.min(fs * .78, (W * .965 - end[0]) / 2) : Math.min(fs * 1.25, (W * .956 - end[0] - fs * .07) / 2);
    this.B = { x: (tall ? W * .965 - R : end[0] + fs * .07 + R) - W / 2, y: H / 2 - end[1] + R - fs * .02, z: 0, r: R, a: 0, tc: Math.cos(.35), ts: Math.sin(.35), s: R * (this.phone ? .275 : .235), q: [0, 0, 0, 1] };
    this.S = { x: W * .03, y: H * .02, z: -640, rx: W * .92 + 120, rz: 1000, ry: H * 1.55, c: Math.cos(-.16), s: Math.sin(-.16), size: this.phone ? 30 : 46 };
    this.note = words;
  }

  // 1 where a mark may show, 0 where it would sit on top of words
  clearOf(rects, x, y, z, a, b) {
    const k = 1 - z / this.st.D, sx = x / k + this.W / 2, sy = this.H / 2 - y / k; let v = 1;
    for (const r of rects) { const dx = Math.max(r[0] - sx, sx - r[2], 0), dy = Math.max(r[1] - sy, sy - r[3], 0); v *= step(a, b, Math.hypot(dx, dy)); }
    return v;
  }
  // the same, around the hint under the full stop, coming and going with it
  tip(x, y, z) { return this.tipK > .01 ? 1 - this.tipK + this.tipK * this.clearOf([this.tipR], x, y, z, 4, 46) : 1; }

  // ---- 1. the opening. P: 0 storm, 1 settled. edge: top of the paper sheet as it rises over the scene
  hero(t, dt, P, edge, ptr) {
    const { st, M, B, S, W, H, p, q, b, bq, o, a1, a2, N, phone } = this, R = B.r;
    const lift = Math.max(0, edge + R * .97 - B.y), up = step(0, R * 1.2, lift), bx = B.x - lift * (phone ? .22 : .62), by = B.y + lift, bz = R * 1.05 * up, roll = lift * (phone ? .22 : .62) / R;
    st.set({
      key: [mix(-.52, -.70, P), .60, mix(.61, .36, P)], area: [0, 0, -250, Math.max(W, H) * .86], spot: [mix(-W * .16, bx - R * 1.2, P), mix(H * .02, by + R * .8, P), W * mix(.95, 1, P) + (phone ? 260 : 0), mix(.30, .62, P)],
      orb: [bx, by, bz + R * .4, mix(.25, .9, step(.35, 1, P))], orbR: R, ball: [bx, by, bz, R], tone: [mix(1.22, 1.5, P), mix(.85, .72, P), mix(.55, 1.5, P)], cam: this.cam, lens: 9, halo: [bx, by, R * 2.6, .16 * step(.4, 1, P)]
    });
    st.begin(); for (const l of this.L) st.letter(l[0], l[1], l[2], this.fs, mix(1.08, 1.45, P));
    B.a = t * .16 + this.spin; qAxis(a1, 0, 1, 0, 0, .35); qAxis(a2, 0, 0, 1, 0, B.a); qMul(this.o, 0, a1, 0, a2, 0); qAxis(a1, 0, 0, 0, 1, roll); qMul(B.q, 0, a1, 0, this.o, 0);
    const rc = Math.cos(roll), rs = Math.sin(roll), k0 = 1 - Math.exp(-dt * 7), far = 175 * 175;
    for (let i = 0; i < N; i++) {
      let s = storm(M, i, t, S, p, q); const j = i * 3; ball(M, i, t, B, b, bq);
      // the pointer clears a path
      if (P < 1) {
        const k = 1 - p[2] / st.D, dx = p[0] / k - ptr[0], dy = p[1] / k - ptr[1], d2 = dx * dx + dy * dy; let tx = 0, ty = 0, tz = 0;
        if (d2 < far) { const d = Math.sqrt(d2) + 1, f = (1 - d / 175) ** 2 * 190; tx = dx / d * f; ty = dy / d * f; tz = f * .7; }
        this.push[j] += (tx - this.push[j]) * k0; this.push[j + 1] += (ty - this.push[j + 1]) * k0; this.push[j + 2] += (tz - this.push[j + 2]) * k0;
        p[0] += this.push[j]; p[1] += this.push[j + 1]; p[2] += this.push[j + 2];
      }
      const dx = p[0] - B.x, dy = p[1] - B.y, dz = p[2], d = Math.hypot(dx, dy, dz), dl = Math.min(1, d / 1500) * .42 + M.u[i * 6 + 5] * .12, e = easeInOut(clamp((P - dl) / .46));
      if (e <= 0) { st.mark(M.g[i], p[0], p[1], p[2], s * this.clearOf(this.note, p[0], p[1], p[2], 10, 90) * this.tip(p[0], p[1], p[2]), q, 0, 0, 1); continue; }
      const f = e * e * 3.4, c = Math.cos(f), n = Math.sin(f), u = 1 - e, x = dx * c - dy * n, y = dx * n + dy * c;
      const rx = b[0] - B.x, ry = b[1] - B.y, bx1 = rx * rc - ry * rs, by1 = rx * rs + ry * rc;
      if (e > .98 && b[3] < -.55) continue;
      const X = bx + x * u + bx1 * e, Y = by + y * u + by1 * e, Z = bz + dz * u + b[2] * e;
      qMix(o, 0, q, 0, bq, 0, e); s = mix(s, B.s, e); if (e < .92) s *= mix(this.clearOf(this.note, X, Y, Z, 4, 70), 1, step(.7, .92, e));
      st.mark(M.g[i], X, Y, Z, s, o, 0, step(.55, 1, e), mix(1, .9, e), e > .93 ? -(.98 + .42 * M.u[i * 6 + 2]) : 1, e > .5);
    }
    st.dot(bx, by, bz, R * mix(.17, .94, step(.45, 1, P)), 1, mix(1, .16, step(.4, .9, P)), mix(1.5, .34, step(.4, .9, P)));
    this.at = [bx + W / 2, H / 2 - by, mix(.17, 1, step(.45, 1, P)) * R];
    st.end(P > .9 ? null : s => {
      const n = phone ? 4 : 7;
      for (let j = 0; j < n; j++) {
        const u = (M.u[j * 6] + t * (.012 + .01 * M.u[j * 6 + 1])) % 1, y = (phone ? mix(.14, .46, M.u[j * 6 + 2]) : M.u[j * 6 + 2] - .5) * H, x = (u - .5) * W * 1.5, z = s.D * (.40 + .18 * M.u[j * 6 + 3]), k = 1 - z / s.D;
        qAxis(q, 0, M.spin[j * 4], M.spin[j * 4 + 1], M.spin[j * 4 + 2], M.u[j * 6 + 5] * 6 + t * .35);
        s.mark(M.g[j], x * k, y * k, z, (phone ? 52 : 150) * step(.55, 0, P) * this.clearOf(this.note, x * k, y * k, z, 60, 190), q, 0, 0, 1, .75);
      }
    });
  }

  // ---- 2. find it, fix it, keep it fixed. s runs 0 to 3
  // heads: where the three headings start, so that on an upright screen the scene stays above them
  path(t, s, rects) {
    const { st, M, W, H, p, q, o, a1, N, phone } = this, n = this.side, tall = W / H < 1, D = st.D;
    const T1 = [.72, 1.36], T2 = [1.76, 2.42], g1 = step(T1[0], T1[1], s), g2 = step(T2[0], T2[1], s);
    const [, h2 = H * .6, h3 = H * .5] = this.heads || [], free = Math.max(110, h3 - 66), cx = tall ? 0 : W * .245, cy = tall ? H / 2 - 44 - free / 2 : H * .01, box = tall ? Math.min(W * .58, free * .7) : Math.min(W * .345, H * .62), a = box / (n - 1);
    const S = this.S2 || (this.S2 = {}); Object.assign(S, { x: tall ? 0 : W * .10, y: tall ? H * .16 : 0, z: -560, rx: W * .86 + 160, rz: 1050, ry: H * 1.5, c: Math.cos(.14), s: Math.sin(.14), size: phone ? 32 : 50 });
    st.set({ area: [mix(0, cx, g2), mix(0, cy, g2), mix(-300, -box * .3, g2), mix(Math.max(W, H) * .9, box * 1.15, g2)], spot: [mix(W * .16, cx - box * .4, g2), mix(H * .06, cy + box * .5, g2), Math.max(W, 700) * mix(.95, .8, g2), mix(.34, .62, g2)], orb: [cx, tall ? cy : H * .1, 260, .5 * (1 - g1)], orbR: Math.min(W, H) * .3, tone: [mix(1.16, 1.28, g2), mix(.85, 1.05, g2), mix(.55, .8, g2)], cam: this.cam, room: [mix(.7, .66, g2), .3, .8, .8], halo: [cx, cy, box * 1.25, .10 * g2], fogR: [mix(150, 900, g2), mix(mix(1500, 2300, g1), 2600, g2)], soft: mix(1, .42, g2) });
    st.begin();
    // the line: one large row across the screen, eight quiet ones behind it. What nobody needs is gone.
    const F = phone ? 7 : 9, d0 = phone ? 58 : Math.max(92, H * .118), nf = Math.max(F, Math.ceil(W * 1.16 / d0) + 1), d1 = phone ? 38 : 62, rows = 8, cols = Math.ceil((W * 2.2 + 160) / d1), L0 = nf * d0, L1 = cols * d1;
    const zf = 240, yf = (tall ? H / 2 - Math.min(H * .465, h2 - (phone ? 62 : 110)) : -.375 * H) * (1 - zf / D);
    // the lattice
    const ya = t * .16 + s * .55, ca = Math.cos(ya), sa = Math.sin(ya), tx = .46, tc = Math.cos(tx), ts = Math.sin(tx), sweep = (t * .20) % 1.5 - .2;
    for (let i = 0; i < N; i++) {
      let sz = storm(M, i, t * .9 + 40, S, p, q), blue = 0, lum = 1, X = p[0], Y = p[1], Z = p[2]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; o[3] = q[3];
      if (i < F) { // pulled out of the noise, one after the other
        const f = easeInOut(clamp((s + .35 - i * .05) / .45)), c = i % 3, r = Math.floor(i / 3);
        const fx = tall ? (c - 1) * W * .30 + (r % 2 ? 14 : -10) : cx + (c - 1) * W * .145 + (r - 1) * W * .024, fy = tall ? H * .375 - r * H * .125 : (1 - r) * H * .27 + (c - 1) * H * .035;
        sz *= mix(this.clearOf(rects, X, Y, Z, 30, 130), 1, f);
        X = mix(X, fx + Math.sin(t * .7 + i * 2) * 6, f); Y = mix(Y, fy + Math.cos(t * .6 + i) * 7, f); Z = mix(Z, 210, f); sz = mix(sz, phone ? 78 : H * (tall ? .118 : .19), f); blue = f;
        qAxis(a1, 0, .2, 1, 0, Math.sin(t * .5 + i) * .38); qMix(o, 0, q, 0, a1, 0, f); lum = mix(1, 1.25, f);
      } else sz *= this.clearOf(rects, X, Y, Z, 30, 130) * mix(1, .8, step(.1, .7, s) * (1 - g1));
      if (g1 > 0) {
        const lead = i < nf, k = i - nf, r = lead ? 0 : Math.floor(k / cols) + 1, keep = lead || r <= rows, w = keep ? r / rows : M.u[i * 6 + 5], e = easeInOut(clamp((clamp((s - T1[0]) / (T1[1] - T1[0])) - w * .34 - M.u[i * 6] * .12) / .54));
        if (!keep) { sz *= 1 - e; Y -= e * 60; if (e >= 1 && g2 <= 0) continue; } else {
          let x, y, z; if (lead) { const c = i < F ? Math.floor((i + .5) * nf / F) : this.rest(nf, F)[i - F]; x = (c * d0 - t * 30) % L0; if (x < 0) x += L0; x -= L0 / 2; y = yf; z = zf; }
          else { const c = k % cols, v = (r - 1) / (rows - 1); x = ((c + (r % 2) * .5) * d1 - t * (r % 2 ? 22 : 16)) % L1; if (x < 0) x += L1; x -= L1 / 2; z = mix(-160, -2500, v); y = (tall ? mix(yf / (1 - zf / D) + H * .09, H * .40, v) : mix(-.235, -.105, Math.pow(v, .85)) * H) * (1 - z / D); }
          qAxis(a1, 0, 1, 0, 0, -.12); X = mix(X, x, e); Y = mix(Y, y, e) + Math.sin(e * Math.PI) * 60; Z = mix(Z, z, e); qMix(o, 0, o, 0, a1, 0, e); sz = mix(sz, lead ? (phone ? 62 : d0 * 1.05) : (phone ? 36 : 58) * this.clearOf(rects, x, y, z, 14, 90), e); if (i < F) lum = 1.2;
        }
      }
      if (g2 > 0) {
        const ix = i % n, iy = Math.floor(i / n) % n, iz = Math.floor(i / n / n), h = (n - 1) / 2, dl = (ix + iy + iz) / (3 * n) * .42, e = easeInOut(clamp((clamp((s - T2[0]) / (T2[1] - T2[0])) - dl) / .54));
        const x0 = (ix - h) * a, y0 = (iy - h) * a, z0 = (iz - h) * a, x1 = x0 * ca + z0 * sa, z1 = -x0 * sa + z0 * ca, y1 = y0 * tc - z1 * ts, z2 = y0 * ts + z1 * tc;
        X = mix(X, cx + x1, e); Y = mix(Y, cy + y1, e); Z = mix(Z, z2 - box * .35, e);
        const m = step(.35, .8, e), band = 1 - clamp(Math.abs((ix + iy + iz) / (3 * n - 3) - sweep) / .055), bl = Math.max(blue * (1 - m), step(0, .8, band) * m);
        if (m > 0) st.dot(X, Y, Z, a * .235 * m, bl, 1, mix(1, 1.25, bl)); if (m < 1) st.mark(M.g[i], X, Y, Z, sz * (1 - m), o, 0, blue, 1, lum);
        continue;
      }
      st.mark(M.g[i], X, Y, Z, sz, o, 0, blue, 1, lum, i < nf);
    }
    st.end(null);
  }
  // places in the front row left over once the found marks have theirs
  rest(nf, F) { if (this.rk !== nf) { this.rk = nf; const used = new Set(); for (let i = 0; i < F; i++) used.add(Math.floor((i + .5) * nf / F)); this.rs = []; for (let c = 0; c < nf; c++) if (!used.has(c)) this.rs.push(c); } return this.rs; }

  // ---- 3. the last full stop, the size of a planet. top: where its horizon sits, in px from the top of the screen
  planet(t, top, inn) {
    const { st, M, W, H, q, o, a1, a2, N, phone } = this, R = Math.max(W * .92, H * .9), D = st.D, zc = -R * .55, k = 1 - zc / D, yt = (H / 2 - top) * k, yc = yt - R - (1 - inn) * H * .5;
    st.set({ key: [-.62, .60, .50], area: [0, yc + R * .86, zc + R * .42, Math.max(W * .72, 520)], spot: [-W * .22, yt, W * 1.05, .22], ball: [0, yc, zc, R], tone: [1.35, .8, 1.5], orb: [0, yc + R * .7, zc + R * 1.05, .5], orbR: R * .22, fogR: [R * 1.1, R * 1.9], cam: this.cam, room: [.5, 1.05, .9, .8], halo: [0, yt / k - R * .02, W * .52, .20 * inn], soft: 1.3 });
    st.begin(); st.dot(0, yc, zc, R * .972, 1, .55, .62);
    const rows = Math.round(Math.sqrt(N * (phone ? 1.5 : .62))), cols = Math.ceil(N / rows), span = phone ? 1.0 : .98, wide = Math.min(1.35, W / R * 1.42), size = R * span / rows * 1.55;
    for (let i = 0; i < N; i++) {
      const c = i % cols, r = Math.floor(i / cols), k = i * 6; let u = ((r + M.u[k] * .7) / rows + t * .006) % 1;
      const th = -.10 + u * span, ph = ((c + M.u[k + 1] * .75 + (r % 2) * .5) / cols - .5) * wide, st_ = Math.sin(th), x = Math.sin(ph), z = Math.cos(ph) * st_, y = Math.cos(th) * Math.cos(ph) + (1 - Math.cos(ph)) * 0;
      const l = Math.hypot(x, y, z), nx = x / l, ny = y / l, nz = z / l;
      qAxis(a1, 0, -ny / Math.hypot(nx, ny), nx / Math.hypot(nx, ny), 0, Math.acos(clamp(nz, -1, 1))); qAxis(a2, 0, 0, 0, 1, M.u[k + 2] * TAU); qMul(q, 0, a1, 0, a2, 0);
      const fade = step(0, .04, u) * step(1, .96, u);
      st.mark(M.g[i], nx * R, yc + ny * R, zc + nz * R, size * (.8 + .4 * M.u[k + 3]) * fade, q, 0, 0, .95, -1.1, 1);
    }
    st.end(null);
  }
}
