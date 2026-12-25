// The opening. Six loose marks lie on the page around the headline. One after another they slide into the full stop,
// and it grows until it is the only thing left. Words, marks and ball are type and pictures, so they are sharp on every screen.
// The canvas does only what is soft: the light on the page, and the shadow the ball throws on it.
import { clamp, mix, step, easeInOut, TAU } from './math.js?fd32b649';

const VERT = `#version 300 es
out vec2 u; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = vec2(p.x, 1. - p.y); gl_Position = vec4(p*2. - 1., 0., 1.); }`;
// The page: ink under one soft lamp. uS is the shadow as it was traced: how much of the light is left around a ball, six radii wide.
const FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec4 uP, uB, uR; uniform sampler2D uS;
void main(){
  vec2 p = u*uR.xy, a = (u - uP.xy)/uP.zw; vec3 c = mix(vec3(.00261, .00378, .00737), vec3(.01033, .01521, .03190), exp(-1.82*dot(a, a)));
  vec2 q = (p - uB.xy)/uB.z, t = (vec2(uR.z*q.x + uR.w*q.y, uR.z*q.y - uR.w*q.x) - .8)/6. + .5, e = smoothstep(0., .12, t)*smoothstep(1., .88, t);
  vec3 s = texture(uS, t).rgb; c *= mix(vec3(1.), s*s*1.25, e.x*e.y*uB.w);
  c = mix(c*12.92, 1.055*pow(max(c, 1e-6), vec3(1./2.4)) - .055, step(.0031308, c));
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), h = fract(52.9829189*fract(dot(gl_FragCoord.yx, vec2(.06711056, .00583715))));
  o = vec4(c + (g + h - 1.)/255., 1.);
}`;
const MID = .435; // where the middle of a mark is in its picture: a little up and left, to leave room for the shadow
const LAMP = Math.atan2(-3.2, -3.4); // where the light stands in the pictures: top left
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const back = x => { x = clamp(x) - 1; return 1 + 3.6 * x * x * x + 2.6 * x * x; }; // arrives a little too big, then rests
// how big each mark is, and how much room it needs, as a part of its picture
const SIZE = [1, 1, 1.16, .96, 1.02, .92], ROOM = [.25, .29, .15, .23, .23, .29];

export class Hero {
  // host: where the marks live. dot: the full stop. marks: their pictures. shade: the traced shadow
  constructor(stage, { host, dot, marks, shade }) {
    const gl = stage.gl, r = rng(3); this.st = stage; this.dot = dot; this.host = host; this.pr = stage.program(VERT, FRAG); this.turn = 0; this.vel = 0; this.up = 0; this.vao = gl.createVertexArray();
    const t = this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, shade);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.m = marks.map((e, i) => { host.append(e); return { e, i, size: SIZE[i], room: ROOM[i], w: .30 + r() * .22, u: r(), spin: (i % 2 ? 1 : -1) * (.7 + r() * .5), at: [0, 0], push: [0, 0], shown: false, on: null }; });
  }
  // Read the size and the end of the headline from the page itself. x: how far the page is slid. words: places the marks keep clear of.
  measure(h1, x, words, W, H) {
    this.W = W; this.H = H; const fs = this.fs = parseFloat(getComputedStyle(h1).fontSize), r = document.createRange(), walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT); let last; while (walk.nextNode()) last = walk.currentNode;
    r.setStart(last, last.data.length - 1); r.setEnd(last, last.data.length); const q = r.getBoundingClientRect(), box = h1.getBoundingClientRect(), tall = W < H, gap = fs * (tall ? .12 : .085), end = q.right - x, base = q.top + q.height / 2 + .3505 * fs + fs * .012, R = Math.min(fs * .75, (W * .956 - end - gap) / 2);
    this.B = { x: end + gap, y: base, r: R, k: Math.min(.09 * fs / R, .5) }; Object.assign(this.dot.style, { left: `${this.B.x + x - box.left}px`, top: `${base - 2 * R - box.top}px`, right: 'auto', bottom: 'auto', width: `${2 * R}px`, height: `${2 * R}px` });
    this.place(h1, x, words);
  }
  // Give every loose mark its own place: in the free space only, as far as possible from its neighbours.
  place(h1, x, words) {
    const { W, H, fs, B } = this, r = document.createRange(), box = this.box = clamp(Math.min(W * .135, H * .25), W < 350 ? 84 : 100, 330), taken = [...words], edge = W < 620 ? 12 : 44, dn = this.dn = this.host.getBoundingClientRect().top;
    for (const e of h1.querySelectorAll('span')) { r.selectNodeContents(e); const q = r.getBoundingClientRect(); taken.push([q.left - x, q.top + q.height / 2 - fs * .42, q.right - x, q.top + q.height / 2 + fs * .48]); }
    const low = Math.min(...words.map(q => q[1]).filter(y => y > H * .5), H), head = Math.max(...words.map(q => q[3]).filter(y => y < H * .3), 0); taken.push([B.x - 8, B.y - B.r * 1.9, B.x + B.r * 2, B.y], [-99, low - 10, W + 99, H + 99], [-99, -99, W + 99, Math.max(head + 4 + edge * .4, dn)]); // nothing lies in the header, below the three services or where the ball will be
    const big = [...this.m].sort((a, b) => b.room * b.size - a.room * a.size); let top = -1e9;
    for (let k = 1; k <= 24; k++) {
      const pick = rng(k * 7), seen = []; let air = 1e9, all = 0;
      for (const m of big) {
        const own = box * m.size * m.room; let best = null, far = 6;
        for (let i = 0; i < 60; i++) {
          const c = [own + edge + pick() * (W - (own + edge) * 2), pick() * H]; let d = 1e9;
          for (const q of taken) { d = Math.min(d, (Math.hypot(Math.max(q[0] - c[0], c[0] - q[2], 0), Math.max(q[1] - c[1], c[1] - q[3], 0)) - own - 6) * 2.4); if (d <= far) break; } if (d <= far) continue;
          for (const o of seen) d = Math.min(d, Math.hypot(c[0] - o[0], c[1] - o[1]) - own - o[2]); if (d > far) { far = d; best = c; }
        }
        if (best) { seen.push([...best, own, m]); air = Math.min(air, far); all++; }
      }
      if (all * 1e4 + air > top) { top = all * 1e4 + air; for (const m of big) m.shown = false; for (const o of seen) { o[3].shown = true; o[3].at = [o[0], o[1]]; } }
    }
    for (const m of big) m.e.style.width = m.e.style.height = `${box * m.size}px`;
    // the nearest goes first
    const go = this.m.filter(m => m.shown).sort((a, b) => Math.hypot(a.at[0] - B.x, a.at[1] - B.y) - Math.hypot(b.at[0] - B.x, b.at[1] - B.y)), n = this.n = go.length; go.forEach((m, i) => { m.go = .03 + .47 * i / Math.max(1, n - 1); });
  }
  // the ball as it is at P: its middle and its radius. Its left side and its foot stay where they are, so it is always the full stop of the line. It swells to meet each mark
  ball(P) { const { B } = this; let g = 0, n = 0; for (const m of this.m) if (m.shown) { n++; g += back((P - m.go - .21) / .19); } const k = P >= 1 || !n ? step(0, 1, P) * (1 - B.k) + B.k : mix(B.k, 1, g / n), r = B.r * k; return { x: B.x + r, y: B.y - r, r, k }; }
  // P: 0 loose, 1 settled. ptr: the pointer, or null. s: the full stop on its way to another page, or null. p: how far that way. slide: the page's own offset
  draw(t, dt, P, ptr, s, p, slide) {
    const { st, B, W, H, dn, box, fs } = this, gl = st.gl, b = this.now = this.ball(P), k0 = 1 - Math.exp(-dt * 6);
    // the lamp leans towards the pointer. A ball is the same from every side, so when the lamp goes round it, light and shadow simply turn with it
    const want = s ? 0 : Math.sin(t * .32) * .06 + (ptr ? .62 * Math.sin(Math.atan2(ptr[1] - b.y, ptr[0] - b.x) - LAMP) * step(0, 90, Math.hypot(ptr[0] - b.x, ptr[1] - b.y)) * step(.6, 1, P) : 0), w = s ? 14 : 3.2; this.vel += ((want - this.turn) * w * w - this.vel * 2 * w) * dt; this.turn += this.vel * dt;
    if (s) document.documentElement.style.setProperty('--turn', `${this.turn.toFixed(4)}rad`);
    const over = ptr && P >= 1 && Math.hypot(ptr[0] - b.x, ptr[1] - b.y) < b.r ? 1 : 0; this.up += (over - this.up) * k0;
    this.dot.style.transform = `translate3d(${(b.x - B.x - B.r).toFixed(2)}px,${(b.y - B.y + B.r).toFixed(2)}px,0) rotate(${this.turn.toFixed(4)}rad) scale(${(b.k * (1 + .022 * this.up)).toFixed(4)})`;
    for (const m of this.m) {
      const e = m.shown ? clamp((P - m.go) / .44) : 1, on = e < .985; if (m.on !== on) { m.on = on; m.e.style.visibility = on ? 'visible' : 'hidden'; } if (!on) continue;
      const g = t * m.w + m.u * TAU; let X = m.at[0] + Math.cos(g) * box * .022, Y = m.at[1] + Math.sin(g * 1.3) * box * .026;
      let c = 0, dx = 0, dy = 0; if (ptr && P < 1) { dx = X - ptr[0]; dy = Y - ptr[1]; const n = Math.hypot(dx, dy) + 1; c = n < 190 ? (1 - n / 190) ** 2 * 70 / n : 0; } m.push[0] += (dx * c - m.push[0]) * k0; m.push[1] += (dy * c - m.push[1]) * k0; X += m.push[0]; Y += m.push[1];
      let z = 1, o = 1, a = Math.sin(g * .8) * .05;
      if (e) { // lifts, goes over the top of the words, comes down on the ball and is gone behind it
        const f = easeInOut(e), mx = b.x + box * .30, my = Math.min(Y, B.y - fs * 1.25) - Math.hypot(b.x - X, b.y - Y) * .10, i = 1 - f; X = i * i * X + 2 * i * f * mx + f * f * b.x; Y = i * i * Y + 2 * i * f * my + f * f * b.y; z = (1 + .10 * Math.sin(Math.PI * clamp(e * 1.7))) * mix(1, .20, f ** 1.5); a += m.spin * f; o = 1 - step(.93, .985, f);
      }
      const h = box * m.size * MID; m.e.style.opacity = o.toFixed(3); m.e.style.transform = `translate3d(${(X - h).toFixed(2)}px,${(Y - h - dn).toFixed(2)}px,0) rotate(${a.toFixed(4)}rad) scale(${z.toFixed(4)})`;
    }
    if (!st.window(slide)) return; const q = s ? { x: s.x - slide, y: s.y, r: s.r } : b, u = this.pr.u, tall = W < H, lean = ptr ? (ptr[0] / W - .5) * .05 : 0; this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * k0 * .4;
    gl.disable(gl.BLEND); gl.useProgram(this.pr.p); gl.bindVertexArray(this.vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uS, 0);
    gl.uniform4f(u.uP, (tall ? .52 : .56) + this.lean, tall ? .40 : .30, tall ? .95 : .62, tall ? .62 : .95); gl.uniform4f(u.uB, q.x, q.y, q.r * (1 + .03 * this.up), s ? 1 - step(0, .22, p) : 1); gl.uniform4f(u.uR, W, H, Math.cos(this.turn), Math.sin(this.turn));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
}
