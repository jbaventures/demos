// The four figures. Find it: a field of dots, one of them is the trouble. Fix it: a crooked chain of steps pulled straight.
// Keep it fixed: a block that puts itself back. Twenty minutes: the hour, with your next twenty marked.
import { clamp, mix, step, easeInOut, TAU } from './scenes.js?8e780893';
import { PAPER, INK } from './figures.js?8e780893';

const LIGHT = [-.62, .78, -.10];

// ---------- Find it ----------
const FA = -.40, FC = Math.cos(FA), FS = Math.sin(FA);
export const FOUND = ['An invoice, paid twice', 'A price from two years ago', 'A report nobody opens', 'An order, typed in three times', 'A licence nobody uses'];
export class Find {
  constructor(f) { this.f = f; this.t = 0; this.lens = [0, 0]; this.on = 0; this.which = 0; this.rise = 0; this.vel = [0, 0]; this.spots = null; }
  // box: the space the figure has, px. ptr: pointer in the window, or null
  layout(box, W, H) {
    const wide = box.w >= 620, s = this.s = wide ? Math.min(box.w / 19.5, box.h / 11) : Math.min(box.w / 12.5, box.h / 9); this.box = box;
    this.look = { el: .93, far: 64, scale: s, at: [box.x + box.w * (wide ? .55 : .5) - W / 2, H / 2 - box.y - box.h * (wide ? .49 : .485)] };
    this.rx = box.w * (wide ? .53 : .56) / s; this.rz = box.h * (wide ? .475 : .46) / s / Math.sin(.93);
    // where the troubles are: the nearest grid point to five places in the field
    this.spots = [[-.34, -.20], [.40, .10], [-.06, .42], [.16, -.46], [-.52, .30]].map(([a, b]) => { const x = a * this.rx, z = b * this.rz, i = Math.round(x * FC + z * FS), j = Math.round(-x * FS + z * FC); return [i, j, i * FC - j * FS, i * FS + j * FC]; });
  }
  draw(W, H, t, dt, o) {
    const f = this.f, s = this.s; f.begin(W, H); f.look({ ...this.look, at: [this.look.at[0] + (o.pan || 0), this.look.at[1] + (o.up || 0)], az: o.turn || 0 });
    // the lens goes from one trouble to the next by itself, or follows the pointer
    let goal, near = -1;
    if (o.ptr) { goal = f.under(o.ptr[0], o.ptr[1]); goal = [clamp(goal[0], -this.rx, this.rx), clamp(goal[1], -this.rz, this.rz)]; let best = 1.9; this.spots.forEach((p, i) => { const d = Math.hypot(p[2] - goal[0], p[3] - goal[1]); if (d < best) { best = d; near = i; } }); this.t = 2.6; if (near >= 0) this.which = near; }
    else { this.t += dt; if (this.t > 6.2) { this.t = 0; this.next = true; } const p = this.spots[this.which]; if (this.next && this.t > .7) { this.which = (this.which + 1) % this.spots.length; this.next = false; } const q = this.spots[this.which]; goal = this.next ? [p[2], p[3]] : [q[2], q[3]]; if (!this.next && this.t > 1.9) near = this.which; }
    if (o.still) { this.lens = [this.spots[0][2], this.spots[0][3]]; this.rise = 1; this.which = 0; near = 0; }
    const k = o.ptr ? 7 : 1.9; for (const i of [0, 1]) { const a = (goal[i] - this.lens[i]) * k * k - this.vel[i] * 2 * k; this.vel[i] += a * dt; this.lens[i] += this.vel[i] * dt; }
    const want = near >= 0 && near === this.which && Math.hypot(this.lens[0] - this.spots[near][2], this.lens[1] - this.spots[near][3]) < 1.6 ? 1 : 0; this.rise += (want - this.rise) * (1 - Math.exp(-dt * (want ? 5 : 9)));
    if (this.show !== this.which) { if (this.rise < .03) this.show = this.which; else if (!want || near !== this.show) this.rise += (0 - this.rise) * (1 - Math.exp(-dt * 14)); }
    const sh = this.spots[this.show ?? 0], up = easeInOut(clamp(this.rise)), r0 = .15, r1 = .445, sg = 3.0, B = [sh[2], 0, sh[3], mix(.2, .74, up), step(0, .35, up)]; B[1] = B[3] + 1.35 * up;
    const g = [this.lens[0], this.lens[1], r0, r1], E = [0, 0, this.rx, this.rz], n = Math.ceil(Math.hypot(this.rx, this.rz)) + 1;
    const edge = (x, z) => (x / E[2]) ** 4 + (z / E[3]) ** 4, size = (x, z) => { const d = Math.hypot(x - g[0], z - g[1]) / sg; return mix(r0, r1, Math.exp(-d * d)) * step(1, .52, edge(x, z)); };
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * FC - j * FS, z = i * FS + j * FC; if (edge(x, z) > 1) continue; if (i === sh[0] && j === sh[1]) { f.put(B[0], B[1], B[2], Math.max(B[3], size(x, z)), B[4], i, j); continue; } const r = size(x, z); f.put(x, r, z, r, 0, i, j); }
    f.end({ kind: 'field', light: LIGHT, soft: .24, tone: [.80, .74, 1.0, 0], blue: B, shade: [.70, .34, .30], extra: (u, gl) => { gl.uniform4f(u.uF, 1, sg, FC, FS); gl.uniform4f(u.uG, ...g); gl.uniform4f(u.uE, ...E); } }, o.dpr);
    return { tag: f.px([B[0], B[1] + B[3], B[2]]), show: up, text: FOUND[this.show ?? 0] };
  }
}

// ---------- Fix it ----------
// how the work wanders today, as a line through these points
const WAY = [[-9.4, .4], [-8.6, -3.0], [-5.8, -4.3], [-3.4, -2.6], [-4.4, .4], [-6.0, 2.6], [-4.4, 4.7], [-1.4, 4.2], [.2, 1.8], [-.2, -1.6], [1.6, -4.3], [4.8, -4.2], [6.0, -1.7], [4.2, .5], [3.0, 2.9], [5.0, 4.7], [7.8, 3.6], [9.4, .4]];
const N0 = 27, KEEP = 3, N1 = N0 / KEEP, WAIT = { 4: 'waits for a yes', 9: 'typed in again', 14: 'chased by phone', 19: 'waits for a yes', 23: 'typed in again' };
const chain = (() => { const p = [], c = WAY.length; for (let i = 0; i < c - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, a = WAY[Math.max(0, i - 1)], b = WAY[i], d = WAY[i + 1], e = WAY[Math.min(c - 1, i + 2)], f = q => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); p.push([f(0), f(1)]); } p.push(WAY[c - 1]);
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const out = []; let j = 0; for (let i = 0; i < N0; i++) { const g = l[l.length - 1] * i / (N0 - 1); while (j < l.length - 2 && l[j + 1] < g) j++; const u = (g - l[j]) / (l[j + 1] - l[j]); out.push([mix(p[j][0], p[j + 1][0], u), mix(p[j][1], p[j + 1][1], u)]); } return out; })();
export class Fix {
  constructor(f) { this.f = f; this.k = 0; this.to = 0; this.a = 0; this.b = 1; this.h = 0; this.wait = .4; this.age = 0; this.touched = false; this.S = new Float32Array(256); this.pos = chain.map(() => [0, 0, 0, 0]); }
  layout(box, W, H) { const low = box.w < 620, h = box.h - (low ? 46 : 0), s = this.s = Math.min(box.w / 21.5, h / (low ? 9 : 12)); this.box = box; this.look = { el: .84, far: 70, scale: s, at: [box.x + box.w / 2 - W / 2, H / 2 - box.y - h / 2] }; } // on a phone the switch has its own strip below
  set(v) { this.to = v; this.touched = true; }
  draw(W, H, t, dt, o) {
    const f = this.f, P = this.pos; f.begin(W, H); f.look({ ...this.look, at: [this.look.at[0] + (o.pan || 0), this.look.at[1] + (o.up || 0)], az: o.turn || 0 });
    this.age += dt; if (!this.touched && this.age > 5.4) this.to = 1; if (o.k !== undefined) this.to = this.k = o.k; if (o.still) { this.k = this.to = this.touched ? this.to : 1; }
    this.k += Math.sign(this.to - this.k) * Math.min(Math.abs(this.to - this.k), dt / 1.9);
    for (let i = 0; i < N0; i++) {
      const keep = i % KEEP === 1, u = i / (N0 - 1), e = easeInOut(clamp((this.k - .22 * u) / .78)), c = chain[i], n = Math.floor(i / KEEP), x1 = (n - (N1 - 1) / 2) * 2.18 + (keep ? 0 : (i % KEEP - 1) * .55), r = keep ? mix(.50, .72, e) : .50 * (1 - step(.10, .72, e)), lift = Math.sin(e * Math.PI) * .5;
      P[i][0] = mix(c[0], x1, e); P[i][2] = mix(c[1], 0, e); P[i][3] = r; P[i][1] = r + lift * (keep ? 1 : .2);
    }
    // the job: one order, handed from step to step
    const fixed = this.to > .5, next = i => { if (!fixed) return i + 1; let n = i + 1; while (n % KEEP !== 1) n++; return n; }, last = fixed ? N0 - 2 : N0 - 1;
    if (this.wait > 0) this.wait -= dt; else { this.h += dt / (fixed ? .50 : .46); if (this.h >= 1) { this.h = 0; this.a = this.b; this.wait = fixed ? .16 : WAIT[this.a] ? 1.5 : .10; if (this.a >= last) { this.a = fixed ? 1 : 0; this.wait = .5; this.born = 0; } this.b = next(this.a); } }
    if (this.h === 0) this.b = next(this.a); if (fixed && this.a % KEEP !== 1 && this.h === 0 && this.wait < .3) this.wait = 0; if (this.b > last && this.h === 0) { this.a = fixed ? 1 : 0; this.b = next(this.a); this.born = 0; }
    this.born = Math.min(1, (this.born ?? 0) + dt * 2.6); if (o.still) { this.a = 10; this.b = 13; this.h = 0; this.born = 1; }
    const q = easeInOut(this.h) * .35 + this.h * .65, A = P[this.a], Z = P[Math.min(this.b, N0 - 1)], rb = mix(.46, .62, step(0, 1, this.k)) * step(0, 1, this.born), top = p => p[1] + p[3] + rb, d = Math.hypot(A[0] - Z[0], A[2] - Z[2]), B = [mix(A[0], Z[0], q), mix(top(A), top(Z), q) + 4 * this.h * (1 - this.h) * (.55 + d * .30), mix(A[2], Z[2], q), Math.max(.01, rb), 1];
    // the ball it leaves and the ball it lands on give a little
    for (let i = 0; i < N0; i++) { const p = P[i], k = i * 4; this.S[k] = p[0]; this.S[k + 1] = p[1]; this.S[k + 2] = p[2]; this.S[k + 3] = p[3]; f.put(p[0], p[1], p[2], p[3], 0, i); }
    f.put(B[0], B[1], B[2], B[3], 1, -1);
    f.end({ kind: 'list', light: LIGHT, soft: .24, tone: [.80, .74, 1.0, 0], blue: B, shade: [.74, .40, .30], extra: (u, gl) => { gl.uniform4fv(u.uS, this.S); gl.uniform1i(u.uN, N0); } }, o.dpr);
    const i = this.h > .5 ? this.b : this.a, no = fixed ? Math.floor(i / KEEP) + 1 : i + 1, low = this.box.w < 620, why = !fixed && this.h === 0 && WAIT[this.a] || '';
    return { tag: f.px([B[0], B[1] + B[3], B[2]]), show: step(.2, 1, this.born) * (this.k > .04 && this.k < .96 ? .0 : 1), text: low && why ? `Step ${no} ${why}` : `Step ${no} of ${fixed ? N1 : N0}`, note: low ? '' : why, fixed };
  }
}

// ---------- Keep it fixed ----------
const n = 6, FACE = [[2, 1], [0, 1], [1, 1]];
export class Keep {
  constructor(f) { this.f = f; this.ink = true; this.d = new Float32Array(n ** 3); this.v = new Float32Array(n ** 3); this.next = 1.6; this.out = -1; this.said = 0; this.put = ''; }
  layout(box, W, H) { const low = box.w < 620, s = this.s = Math.min(box.w / 11.6, box.h / (low ? 12.4 : 11.2)); this.box = box; this.look = { el: .44, far: 58, scale: s, target: [0, n / 2 - .35, 0], at: [box.x + box.w / 2 - W / 2, H / 2 - box.y - box.h * (low ? .57 : .53)] }; }
  draw(W, H, t, dt, o) {
    const f = this.f, a = 1, R = .487, yaw = .66 + Math.sin(t * .21) * .13 + (o.turn || 0), c = Math.cos(yaw), s = Math.sin(yaw), h = (n - 1) / 2, O = [0, h + R, 0]; f.begin(W, H); f.look({ ...this.look, at: [this.look.at[0] + (o.pan || 0), this.look.at[1] + (o.up || 0)] });
    const at = (i, j, k) => [(i - h) * c + (k - h) * s, O[1] + (j - h), -(i - h) * s + (k - h) * c], id = (i, j, k) => i + j * n + k * n * n, D = this.d, V = this.v;
    // which way out: the three faces we can see
    const dir = (i, j, k) => j === n - 1 ? [0, 1, 0] : k === n - 1 ? [s, 0, c] : i === n - 1 ? [c, 0, -s] : i === 0 ? [-c, 0, s] : null;
    this.next -= dt; if (this.next < 0 && !o.ptr) { const r = this.seed = ((this.seed || 7) * 16807) % 2147483647, w = [0, 1, 0, 1, 1, 2][r % 6], p = 1 + r % (n - 2), q = 1 + Math.floor(r / 97) % (n - 2); this.out = w === 0 ? id(p, n - 1, q) : w === 1 ? id(p, q, n - 1) : id(yaw > 0 ? 0 : n - 1, p, q); if (w === 2) this.out = id(n - 1, p, q); this.held = 1.5; this.next = 5.2; }
    if (this.held > 0) { this.held -= dt; if (this.held <= 0) { this.put = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); this.said = 2.0; } } if (this.said > 0) this.said -= dt;
    if (o.still) { this.out = id(3, n - 1, 3); this.held = 1; }
    let best = -1, far = 1e9; const spot = o.ptr && ((i, j, k) => { const p = at(i, j, k), q = f.px(p); return Math.hypot(q[0] - o.ptr[0], q[1] - o.ptr[1]) / this.s; });
    let B = [0, 0, 0, .001, 0], big = .02;
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const e = id(i, j, k), u = dir(i, j, k); let goal = 0; if (u) { if (e === this.out && this.held > 0) goal = j === n - 1 ? 1.55 : 1.9; else if (o.ptr) { const q = spot(i, j, k); goal = 1.5 * Math.exp(-q * q / 1.5); if (goal < .05) goal = 0; } }
      if (o.still) D[e] = goal; else { const w = goal > D[e] ? 5.2 : 9; const z = (goal - D[e]) * w * w - V[e] * 2 * w * (goal ? 1 : .74); V[e] += z * dt; D[e] += V[e] * dt; if (D[e] < -.06) { D[e] = -.06; V[e] = Math.abs(V[e]) * .2; } }
      const p = at(i, j, k), x = D[e], X = u ? [p[0] + u[0] * x, p[1] + u[1] * x, p[2] + u[2] * x] : p, bl = e === this.out || o.ptr ? step(.12, .9, x) : 0; if (x > big && bl > 0) { big = x; B = [X[0], X[1], X[2], R, bl]; best = e; }
      f.put(X[0], X[1], X[2], R, bl, i, j, k);
    }
    const b = this.box; f.end({ kind: 'block', ink: 1, light: [-.60, .66, .36], soft: .16, tone: [1.05, 1.0, 1.7, 1.25], lamp: [.86, .10, -.32], blue: B, pool: { at: [this.look.at[0] + (o.pan || 0), this.look.at[1] - b.h * .22], r: [b.w * .85, b.h * .62], c: [.105, .135, .215] }, shade: [.85, .5, 0], extra: (u, gl) => { gl.uniformMatrix3fv(u.uQ, false, [c, 0, -s, 0, 1, 0, s, 0, c]); gl.uniform4f(u.uK, n, a, R, 0); gl.uniform3f(u.uO, ...O); } }, o.dpr);
    if (best >= 0) this.tag = f.px([B[0], B[1] + R, B[2]]); return { tag: this.tag || [0, 0, 1], show: o.ptr ? 0 : this.held > 0 ? step(.3, 1.4, big) : step(0, .3, this.said), text: this.held > 0 ? 'One slips out' : `Put back, ${this.put}` };
  }
}

// ---------- Twenty minutes ----------
export class Dial {
  constructor(f) { this.f = f; this.ink = true; this.S = new Float32Array(256); }
  layout(box, W, H) { const s = this.s = Math.min(box.w / 15.6, box.h / 12.4); this.box = box; this.look = { el: .92, far: 62, scale: s, at: [box.x + box.w / 2 - W / 2, H / 2 - box.y - box.h * .535] }; }
  draw(W, H, t, dt, o) {
    const f = this.f, now = o.now ? new Date(o.now) : new Date(), sec = now.getSeconds() + now.getMilliseconds() / 1000, m0 = now.getMinutes(), b = this.box, r0 = 6.1; f.begin(W, H); f.look({ ...this.look, at: [this.look.at[0] + (o.pan || 0), this.look.at[1] + (o.up || 0)], az: o.turn || 0 });
    this.go = Math.min(1, (this.go || 0) + dt / 1.7); if (o.still) this.go = 1; const tick = o.still ? -9 : Math.floor(sec) + easeInOut(clamp((sec % 1) / .45)) - 1, S = this.S, spot = [];
    for (let i = 0; i < 60; i++) {
      const w = i / 60 * TAU, k = (i - m0 + 60) % 60, inn = easeInOut(clamp(this.go * 1.9 - k / 60 * .9)), blue = k <= 20 ? step(k * .03, k * .03 + .35, this.go) : 0, q = Math.abs(((i - tick) % 60 + 90) % 60 - 30), up = Math.exp(-q * q * 1.1) * .55;
      const R = mix(i % 5 ? .185 : .27, k === 0 || k === 20 ? .37 : k === 1 || k === 19 ? .25 : .30, blue) * mix(.2, 1, inn), x = Math.sin(w) * r0, z = -Math.cos(w) * r0, y = R + up; S.set([x, y, z, R], i * 4); f.put(x, y, z, R, blue, i); spot[i] = [x, y, z, R];
    }
    f.end({ kind: 'list', ink: 1, light: [-.60, .74, .10], soft: .20, tone: [1.0, 1.0, 0, 1.0], lamp: [.8, .1, -.5], pool: { at: [this.look.at[0] + (o.pan || 0), this.look.at[1]], r: [b.w * .72, b.h * .70], c: [.098, .125, .20] }, shade: [.85, .62, 0], extra: (u, gl) => { gl.uniform4fv(u.uS, S); gl.uniform1i(u.uN, 60); } }, o.dpr);
    const hm = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), A = spot[m0], Z = spot[(m0 + 20) % 60];
    return { tag: f.px([A[0], A[1] + A[3], A[2]]), tag2: f.px([Z[0], Z[1] + Z[3], Z[2]]), show: step(.5, 1, this.go), text: `Now, ${hm(now)}`, text2: `Done by ${hm(new Date(+now + 12e5))}`, mid: f.px([0, 0, 0]) };
  }
}
