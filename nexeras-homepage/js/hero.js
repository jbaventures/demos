// The opening. Loose ends hang in the free space around the headline, never on it. Press the full stop and
// they are sorted: every mark goes to its own row on the ball, question marks with question marks.
import { GLYPHS } from './stage.js?8e780893';
import { clamp, mix, step, easeInOut, qAxis, qMul, qMix, TAU } from './scenes.js?8e780893';

const ROWS = 5, COLS = 18, N = ROWS * COLS, LAT = 20.5 * Math.PI / 180, KIND = [3, 2, 4, 7, 1]; // ! ? & % ;
const FIT = [1.0, .98, .84, .86, 1.0];
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Hero {
  constructor(stage, phone) {
    this.st = stage; this.phone = phone; const r = rng(11), q1 = [0, 0, 0, 1], q2 = [0, 0, 0, 1]; this.m = [];
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / COLS), col = i % COLS, lat = (2 - row) * LAT, lon = (col + (row % 2) * .5) / COLS * TAU;
      const f = [0, 0, 0, 1]; qAxis(q1, 0, 0, 1, 0, lon); qAxis(q2, 0, 1, 0, 0, -lat); qMul(f, 0, q1, 0, q2, 0);
      this.m.push({ g: KIND[row] % GLYPHS, fit: FIT[row], row, col, dir: [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)], face: f, u: r(), v: r(), z: r(), lean: (r() - .5) * 1.1, w: .22 + r() * .2, late: row * .055 + ((col * 7) % COLS) / COLS * .24 + r() * .03, push: [0, 0, 0], at: [0, 0] });
    }
    this.q = [0, 0, 0, 1]; this.a1 = [0, 0, 0, 1]; this.a2 = [0, 0, 0, 1]; this.o = [0, 0, 0, 1]; this.f = [0, 0, 0, 1]; this.tilt = [0, 0, 0, 1]; this.tipK = 0; this.tipR = [0, 0, 0, 0];
  }
  // Take the letters from the page's own heading, so the 3D type sits exactly on the HTML type.
  // x: how far the page is slid just now. words: places the marks must keep clear.
  measure(h1, x, words, W, H) {
    this.W = W; this.H = H; const fs = this.fs = parseFloat(getComputedStyle(h1).fontSize), L = this.L = [], r = document.createRange(); let end = [0, 0];
    const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.data.length; i++) {
      if (/\s/.test(n.data[i])) continue;
      r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(), base = q.top + q.height / 2 + .3505 * fs;
      L.push([n.data[i], q.left - x - W / 2, H / 2 - base]); end = [q.right - x, base];
    }
    const tall = W / H < 1, R = tall ? Math.min(fs * .80, (W * .955 - end[0] - fs * .13) / 2) : Math.min(fs * 1.02, (W * .956 - end[0] - fs * .07) / 2);
    this.B = { x: (tall ? W * .955 - R : end[0] + fs * .09 + R) - W / 2, y: H / 2 - end[1] + R - fs * .02, r: R }; this.place(h1, x, words);
  }
  // Give every loose end its own place: in the free space only, as far as possible from its neighbours.
  // The rest wait outside the screen and come in when it is time to settle.
  place(h1, x, words) {
    const { W, H, fs } = this, r = document.createRange(), taken = [...words], seen = [], pick = rng(5), size = this.size = this.phone ? 36 : Math.max(42, W * .042), show = this.phone ? 5 : 6;
    for (const e of h1.querySelectorAll('span')) { r.selectNodeContents(e); const q = r.getBoundingClientRect(); taken.push([q.left - x, q.top + q.height / 2 - fs * .40, q.right - x, q.top + q.height / 2 + fs * .46]); }
    const small = R => [this.B.x + W / 2 - R, H / 2 - this.B.y + this.B.r - R * 2, this.B.x + W / 2 + R, H / 2 - this.B.y + this.B.r]; taken.push(small(this.B.r * .19 + 26)); const low = Math.min(...words.map(q => q[1]).filter(y => y > H * .5), H); taken.push([-99, low - 10, W + 99, H + 99], [-99, -99, W + 99, this.head = Math.max(...words.map(q => q[3]).filter(y => y < H * .3), 0)]); // nothing hangs in the header or below the three services
    const order = this.m.filter(m => (m.col * 7 + m.row * 5) % COLS < show).sort((a, b) => (a.col * 5 + a.row * 7) % 19 - (b.col * 5 + b.row * 7) % 19);
    // the others wait past the right edge, between the header and the services, so none ever crosses the words
    for (const m of this.m) { m.at = [W * .5 + 70 + m.v * W * .42, H * .5 - mix(this.head + 40, low - 40, m.u)]; m.shown = false; }
    for (const m of order) {
      const own = size * (.74 + .62 * m.v) * .55; let best = null, far = -1;
      for (let i = 0; i < 60; i++) {
        const c = [own + 6 + pick() * (W - own * 2 - 12), pick() * H]; let d = 1e9;
        for (const q of taken) d = Math.min(d, (Math.hypot(Math.max(q[0] - c[0], c[0] - q[2], 0), Math.max(q[1] - c[1], c[1] - q[3], 0)) - own - 12) * 2.4); if (d < 0) continue;
        for (const o of seen) d = Math.min(d, Math.hypot(c[0] - o[0], c[1] - o[1]) - own - o[2]); if (d > far) { far = d; best = c; }
      }
      if (best && far > 8) { seen.push([best[0], best[1], own]); m.at = [best[0] - W / 2, H / 2 - best[1]]; m.shown = true; }
    }
    for (const m of this.m) m.side = m.at[0] < this.B.x ? -1.3 : 1.3; // which way round it swings in, always over the top
  }
  clearOf(rects, x, y, z, a, b) {
    const k = 1 - z / this.st.D, sx = x / k + this.W / 2, sy = this.H / 2 - y / k; let v = 1;
    for (const r of rects) { const dx = Math.max(r[0] - sx, sx - r[2], 0), dy = Math.max(r[1] - sy, sy - r[3], 0); v *= step(a, b, Math.hypot(dx, dy)); }
    return v;
  }
  // P: 0 loose, 1 settled. ball: where the full stop is while the page slides, or null. sink: 1 when the marks have gone into it. slide: the page's own offset
  draw(t, dt, P, ptr, ball, sink, slide, cam) {
    const { st, B, W, H, q, a1, a2, o, f, phone } = this, grow = mix(.19, 1, easeInOut(clamp((P - .22) / .70))), R = ball ? ball.r : B.r * grow, bx = ball ? ball.x : B.x, by = ball ? ball.y : B.y - B.r * (1 - grow) * .98;
    st.set({
      key: [mix(-.52, -.62, P), .62, mix(.61, .48, P)], area: [0, 0, -120, Math.max(W, H) * .80], spot: [mix(-W * .10, bx - R * 1.1, P), mix(H * .04, by + R * .8, P), W * 1.0 + (phone ? 260 : 0), mix(.42, .66, P)],
      orb: [bx, by, R * .4, mix(.35, .75, P)], orbR: Math.max(R, B.r * .5), tone: [mix(1.24, 1.42, P), mix(.95, .85, P), mix(.8, 1.2, P)], cam: [cam[0] - slide * .55, cam[1]], halo: [bx, by, R * 2.4, .13 * step(.4, 1, P)], fogR: [260, 1500], soft: .8
    });
    st.begin(); for (const l of this.L) st.letter(l[0], l[1], l[2], this.fs, mix(1.12, 1.42, P));
    // the ball turns slowly on a tilted axis
    qAxis(a1, 0, 0, 0, 1, .26); qAxis(a2, 0, 1, 0, 0, .24); qMul(o, 0, a2, 0, a1, 0); qAxis(a1, 0, 0, 1, 0, t * .17); qMul(this.tilt, 0, o, 0, a1, 0); const T = this.tilt;
    const rot = v => { const [x, y, z, w] = T, cx = y * v[2] - z * v[1] + w * v[0], cy = z * v[0] - x * v[2] + w * v[1], cz = x * v[1] - y * v[0] + w * v[2]; return [v[0] + 2 * (y * cz - z * cy), v[1] + 2 * (z * cx - x * cz), v[2] + 2 * (x * cy - y * cx)]; };
    const k0 = 1 - Math.exp(-dt * 6), far = 190, seat = R * .262, size = this.size;
    for (const m of this.m) {
      const e = easeInOut(clamp((P - m.late) / .56)); if (!e && !m.shown) continue; const d = rot(m.dir); if (e >= 1 && d[2] < -.32) continue;
      // in the air: each hangs in its own place, facing us, and sways a little
      const g = t * m.w + m.u * TAU, z = mix(-520, 120, m.z), k = 1 - z / st.D, s0 = size * (.74 + .62 * m.v); let x = (m.at[0] + Math.cos(g) * 7) * k, y = (m.at[1] + Math.sin(g * 1.3) * 8) * k;
      if (P < 1) { const dx = x / k - ptr[0], dy = y / k - ptr[1], n = Math.hypot(dx, dy) + 1, c = n < far ? (1 - n / far) ** 2 * 90 : 0; m.push[0] += (dx / n * c - m.push[0]) * k0; m.push[1] += (dy / n * c - m.push[1]) * k0; x += m.push[0]; y += m.push[1]; }
      qAxis(a1, 0, 0, 0, 1, m.lean + Math.sin(g * .8) * .10); qAxis(a2, 0, 0, 1, 0, Math.sin(g) * .62); qMul(f, 0, a2, 0, a1, 0); qAxis(a1, 0, 1, 0, 0, Math.cos(g * 1.1) * .34); qMul(q, 0, a1, 0, f, 0);
      let s = s0 * (this.tipK > .01 ? 1 - this.tipK + this.tipK * this.clearOf([this.tipR], x, y, z, 4, 40) : 1);
      if (e > 0) {
        const r = R * (1.0 + .035 * m.fit), sx = bx + d[0] * r, sy = by + d[1] * r, sz = d[2] * r, dx = x - bx, dy = y - by, c = e * e * m.side, u = 1 - e, cs = Math.cos(c), sn = Math.sin(c);
        const X = sx + (dx * cs - dy * sn) * u - (sx - bx) * u, Y = sy + (dx * sn + dy * cs) * u - (sy - by) * u, Z = mix(z, sz, e) + Math.sin(e * Math.PI) * 90;
        qMul(f, 0, T, 0, m.face, 0); qMix(o, 0, q, 0, f, 0, e); s = mix(s, seat * m.fit, e) * (1 - sink); st.mark(m.g, X, Y, Z, s, o, 0, 0, 1, mix(1, 1.10, e), e > .4);
      } else st.mark(m.g, x, y, z, s, q, 0, 0, 1);
    }
    if (!ball || ball.show) st.dot(bx, by, 0, R, 1, 1, mix(1.5, 1.12, step(.2, .8, P)));
    this.at = [bx + W / 2, H / 2 - by, R]; st.end(slide);
  }
}
