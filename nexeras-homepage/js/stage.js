// The stage: one fixed WebGL2 canvas that draws every loose end, every full stop and the opening letters.
// World units are CSS pixels. The plane z = 0 lands exactly on the page, so 3D and HTML line up.
import { glyphMesh, sphereMesh } from './type3d.js';

const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iQ; layout(location=4) in vec4 iC;
uniform vec4 uView; uniform vec2 uClip; uniform vec2 uCam; uniform mat4 uSun;
out vec3 vP; out vec3 vN; out vec3 vS; out vec4 vC;
vec3 rot(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
void main(){
  vec3 w = iA.xyz + rot(iQ, p*iA.w); vN = rot(iQ, n); vP = w; vC = iC;
  float k = 1. - w.z/uView.z;
  gl_Position = vec4((w.xy - uCam*w.z/uView.z)/uView.xy, uClip.x*k + uClip.y, k);
  vS = (uSun*vec4(w + vN*uView.w, 1.)).xyz*.5 + .5;
}`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec3 vS; in vec4 vC; out vec4 o;
uniform sampler2DShadow uMap; uniform vec4 uView; uniform vec2 uCam; uniform mat4 uSun;
uniform vec3 uKey; uniform vec3 uFog; uniform vec4 uFogR; uniform vec4 uSpot; uniform vec4 uOrb; uniform vec4 uSoft; uniform vec4 uTone; uniform vec4 uBall;
const vec2 K[12] = vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shade(vec3 N, float nl, float ang){
  if (any(greaterThan(abs(vS - .5), vec3(.499)))) return 1.;
  vec2 s = clamp((uSun*vec4(N, 0.)).xy*uSoft.z/max(nl, .2), -3., 3.)/1.6;
  mat2 m = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)); float r = 0.; int n = int(uSoft.y);
  for (int i = 0; i < n; i++){ vec2 q = m*K[i]*uSoft.x; r += texture(uMap, vec3(vS.xy + q, vS.z + dot(s, q))); }
  return r/float(n);
}
void main(){
  vec3 N = normalize(vN), E = normalize(vec3(uCam, uView.z) - vP);
  // marks that belong to the full stop are shaded as one body: light side, dark side, dark gaps
  float ao = vC.y, lum = abs(vC.z);
  if (vC.z < 0.) { vec3 r = vP - uBall.xyz; float h = length(r)/uBall.w; r = normalize(r); N = normalize(N + r*.85); ao *= mix(.22, 1.15, smoothstep(.90, 1.045, h)); }
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 paper = vec3(.913, .900, .866), blue = vec3(.0782, .1529, 1.);
  vec3 base = mix(paper, blue, vC.x);
  float nl = dot(N, uKey), sh = nl > 0. ? shade(N, nl, g*6.2831853) : 0.;
  float spot = mix(uSpot.w, 1., smoothstep(uSpot.z, uSpot.z*.12, distance(vP.xy, uSpot.xy)));
  float key = clamp((nl + .06)/1.06, 0., 1.)*sh*spot;
  vec3 sky = mix(vec3(.016, .019, .030), vec3(.105, .122, .172), N.y*.5 + .5)*uTone.y;
  vec3 back = vec3(.30, .37, .60)*pow(max(dot(N, normalize(vec3(.78, .12, -.55))), 0.), 1.6)*uTone.z;
  vec3 c = base*(vec3(1.06, 1.02, .97)*key*uTone.x*mix(ao, 1., .22) + (sky + back)*ao);
  vec3 H = normalize(uKey + E); float nh = max(dot(N, H), 0.), a2 = .036;
  float D = a2/(3.1416*pow(nh*nh*(a2 - 1.) + 1., 2.)), F = .035 + .965*pow(1. - max(dot(E, H), 0.), 5.);
  c += vec3(1., .98, .95)*D*F*.22*key*uTone.x*mix(1., .8, vC.x);
  vec3 L = uOrb.xyz - vP; float d2 = dot(L, L), rr = uTone.w*uTone.w;
  c += base*blue*max(dot(N, normalize(L))*.7 + .3, 0.)*uOrb.w*rr/(rr*.55 + d2)*ao*(1. - vC.x);
  c *= lum;
  float fog = max(smoothstep(uFogR.x, uFogR.y, -vP.z), 0.);
  c = mix(c, uFog, fog);
  vec3 q = max(c - .72, 0.); c = min(c, .72) + .28*(1. - exp(-q/.28));
  c = mix(c*12.92, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c));
  o = vec4(c + (g - .5)/255., 1.)*vC.w;
}`;

const SHV = `#version 300 es
layout(location=0) in vec3 p; layout(location=2) in vec4 iA; layout(location=3) in vec4 iQ;
uniform mat4 uSun; vec3 rot(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
void main(){ gl_Position = uSun*vec4(iA.xyz + rot(iQ, p*iA.w), 1.); }`;
const SHF = `#version 300 es
precision mediump float; void main(){}`;

const TRI = `#version 300 es
out vec2 u; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p*2. - 1., 0., 1.); }`;
// Lens blur for whatever drifts close to the camera
const BLUR = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec3 r;
void main(){ vec4 s = vec4(0.); float w = 0.;
  for (int i = 0; i < 40; i++){ float f = sqrt((float(i) + .5)/40.), a = float(i)*2.39996323; vec4 c = texture(t, u + vec2(cos(a), sin(a))*f*r.xy); float k = 1. + 1.6*dot(c.rgb, vec3(.33)); s += c*k; w += k; }
  o = s/w*r.z; }`;

// The room behind it all, dithered so the dark never shows bands
const ROOM = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec4 uC; uniform vec4 uH; uniform vec4 uR; uniform float uA;
void main(){ float d = length((vec2(u.x, 1. - u.y) - uC.xy)/uC.zw);
  vec3 a = vec3(.098,.133,.212), b = vec3(.059,.082,.137), k = vec3(.0392,.0549,.0902);
  vec3 c = d < .42 ? mix(a, b, d/.42) : mix(b, k, clamp((d - .42)/.36, 0., 1.)); c = mix(k, c, uA);
  float h = length((u - .5)*uR.xy - uH.xy)/uH.z; c += vec3(.20, .28, .72)*uH.w*exp(-h*h);
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), g2 = fract(52.9829189*fract(dot(gl_FragCoord.yx, vec2(.06711056, .00583715))));
  o = vec4(c + (g + g2 - 1.)/255., 1.); }`;

const G = [...',;?!&(“%@*€:'];
export const GLYPHS = G.length;

export class Stage {
  constructor(canvas, type, { count = 2400, shadow = 2048, taps = 10, dpr = 2, blur = true, keep = false } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: keep, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.cap = count + 420; this.maxDpr = dpr; this.taps = taps; this.blur = blur; this.shadowSize = shadow;
    this.main = this.program(VERT, FRAG); this.shad = this.program(SHV, SHF); this.lens = this.program(TRI, BLUR); this.room = this.program(TRI, ROOM);
    this.buildMeshes(type);
    this.inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, this.cap * 48, gl.DYNAMIC_DRAW);
    this.tmp = new Float32Array(this.cap * 12); this.sorted = new Float32Array(this.cap * 12); this.mid = new Uint16Array(this.cap);
    this.count = new Uint32Array(this.meshes.length); this.start = new Uint32Array(this.meshes.length);
    this.initShadow();
    this.sun = new Float32Array(16); this.n = 0;
    this.set({});
    this.resize();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  buildMeshes(type) {
    const gl = this.gl, v = [], ix = []; this.meshes = []; this.norm = [];
    const add = m => { const b = v.length / 6; for (let k = 0; k < m.v.length; k++) v.push(m.v[k]); const s = ix.length; for (let k = 0; k < m.i.length; k++) ix.push(m.i[k] + b); this.meshes.push({ s: s * 4, n: m.i.length }); return this.meshes.length - 1; };
    const lod = [{ depth: .16, bevel: 0, rings: 0, turn: .95 }, { depth: .17, bevel: .016, rings: 1, turn: .42 }, { depth: .17, bevel: .024, rings: 4, turn: .16 }];
    this.first = [];
    lod.forEach((l, k) => { this.first[k] = this.meshes.length; G.forEach(ch => { const m = glyphMesh(type.g[ch], l); add(m); if (!k) this.norm.push(Math.min(2.1, Math.max(.8, .56 / (.5 * m.size[0] + .5 * m.size[1])))); }); });
    this.ball = [add(sphereMesh(10, 7)), add(sphereMesh(18, 11)), add(sphereMesh(28, 18)), add(sphereMesh(96, 60))];
    this.letters = {}; for (const ch of 'Losendtl,') this.letters[ch] = add(glyphMesh(type.g[ch], { depth: .05, bevel: .005, rings: 2, turn: .12, centre: false }));
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    for (const l of [2, 3, 4]) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }
    gl.bindVertexArray(null); this.triangles = ix.length / 3;
  }
  initShadow() {
    const gl = this.gl, s = this.shadowSize;
    this.smap = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.smap); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, s, s);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    this.sfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smap, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  initLens() {
    const gl = this.gl, w = this.lw = Math.max(2, Math.round(this.canvas.width / 3)), h = this.lh = Math.max(2, Math.round(this.canvas.height / 3));
    if (!this.lfbo) { this.lfbo = gl.createFramebuffer(); this.ltex = gl.createTexture(); this.ldep = gl.createRenderbuffer(); }
    gl.bindTexture(gl.TEXTURE_2D, this.ltex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.ldep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ltex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.ldep); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  resize() {
    const c = this.canvas, d = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    this.W = c.clientWidth; this.H = c.clientHeight; this.dpr = d;
    const w = Math.round(this.W * d), h = Math.round(this.H * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; if (this.blur) this.initLens(); }
    this.D = Math.max(this.H, 700) * 2.3; // camera distance: a long lens keeps the full stop round
  }
  // look of the current scene
  set(o) {
    this.look = Object.assign({ key: [-.52, .60, .61], fog: [.0030, .0044, .0086], fogR: [150, 1250], spot: [0, 0, 2400, .6], orb: [0, 0, 0, 0], orbR: 300, ball: [0, 0, 0, 1], tone: [1.02, 1, 1], area: [0, 0, 0, 1000], cam: [0, 0], soft: 1, room: [.24, .12, .9, .8], roomA: 1, halo: [0, 0, 1, 0] }, o);
  }
  begin() { this.n = 0; this.nearN = 0; }
  // one instance. size is in pixels, q a unit quaternion
  put(mesh, x, y, z, s, qx, qy, qz, qw, blue, ao, lum, alpha) {
    if (this.n >= this.cap || !(s > .05)) return;
    const t = this.tmp, k = this.n * 12; this.mid[this.n++] = mesh;
    t[k] = x; t[k + 1] = y; t[k + 2] = z; t[k + 3] = s; t[k + 4] = qx; t[k + 5] = qy; t[k + 6] = qz; t[k + 7] = qw; t[k + 8] = blue; t[k + 9] = ao; t[k + 10] = lum; t[k + 11] = alpha;
  }
  mark(g, x, y, z, s, q, k, blue, ao, lum = 1, fine = 0) {
    const d = 1 - z / this.D; if (d < .08) return;
    const px = s / d, e = this.norm[g];
    if (px * e < .7) return;
    const l = px < 34 && !fine ? 0 : px < 130 ? 1 : 2;
    this.put(this.first[l] + g, x, y, z, s * e, q[k], q[k + 1], q[k + 2], q[k + 3], blue, ao, lum, 1);
  }
  dot(x, y, z, r, blue, ao, lum = 1, alpha = 1) {
    const px = r / (1 - z / this.D);
    this.put(this.ball[px < 3.5 ? 0 : px < 13 ? 1 : px < 42 ? 2 : 3], x, y, z, r, 0, 0, 0, 1, blue, ao, lum, alpha);
  }
  letter(ch, x, y, s, lum = 1) { const m = this.letters[ch]; if (m !== undefined) this.put(m, x, y, -.025 * s, s, 0, 0, 0, 1, 0, 1, lum, 1); }
  sort() {
    const c = this.count, s = this.start; c.fill(0); for (let i = 0; i < this.n; i++) c[this.mid[i]]++;
    let a = 0; for (let m = 0; m < c.length; m++) { s[m] = a; a += c[m]; }
    const at = s.slice(); for (let i = 0; i < this.n; i++) { const k = at[this.mid[i]]++ * 12, j = i * 12; for (let b = 0; b < 12; b++) this.sorted[k + b] = this.tmp[j + b]; }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sorted, 0, this.n * 12);
  }
  batch(low) {
    const gl = this.gl, L = this.first[1], L2 = this.first[2];
    for (let m = 0; m < this.meshes.length; m++) {
      if (!this.count[m]) continue;
      let q = this.meshes[m]; if (low) { if (m >= L && m < L2 + GLYPHS) q = this.meshes[m - (m < L2 ? L : L2) + (m < L2 ? 0 : L)]; else if (m === this.ball[1] || m === this.ball[2]) q = this.meshes[this.ball[0]]; }
      const o = this.start[m] * 48;
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 48, o); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 48, o + 16); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 48, o + 32);
      gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_INT, q.s, this.count[m]);
    }
  }
  matrix() {
    const l = this.look, k = l.key, n = Math.hypot(...k), z = k.map(v => v / n), up = [0, 1, 0];
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const m = Math.hypot(...x); x = x.map(v => v / m);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], [cx, cy, cz, r] = l.area, s = this.sun, dz = r * 1.6;
    const t = v => -(v[0] * cx + v[1] * cy + v[2] * cz);
    s.set([x[0] / r, y[0] / r, -z[0] / dz, 0, x[1] / r, y[1] / r, -z[1] / dz, 0, x[2] / r, y[2] / r, -z[2] / dz, 0, t(x) / r, t(y) / r, -t(z) / dz, 1]);
    this.keyN = z;
  }
  common() {
    const gl = this.gl, l = this.look, u = this.main.u, n = .06, f = 9, A = (f + n) / (f - n), B = -2 * f * n / (f - n);
    gl.useProgram(this.main.p);
    gl.uniform4f(u.uView, this.W / 2, this.H / 2, this.D, l.area[3] / this.shadowSize * 2.4); gl.uniform2f(u.uClip, A, B); gl.uniform2f(u.uCam, ...l.cam); gl.uniformMatrix4fv(u.uSun, false, this.sun);
    gl.uniform3f(u.uKey, ...this.keyN); gl.uniform3f(u.uFog, ...l.fog); gl.uniform4f(u.uFogR, ...l.fogR, 0, 0); gl.uniform4f(u.uSpot, ...l.spot); gl.uniform4f(u.uOrb, ...l.orb); gl.uniform4f(u.uSoft, 5.5 * l.soft / l.area[3] * .5, this.taps, l.area[3], 0); gl.uniform4f(u.uTone, ...l.tone, l.orbR); gl.uniform4f(u.uBall, ...l.ball);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smap); gl.uniform1i(u.uMap, 0);
  }
  end(near) {
    const gl = this.gl; this.matrix(); this.sort();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (this.n) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.viewport(0, 0, this.shadowSize, this.shadowSize); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.shad.p); gl.uniformMatrix4fv(this.shad.u.uSun, false, this.sun); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); this.batch(true); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const l = this.look; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(this.room.p); gl.uniform4f(this.room.u.uC, ...l.room); gl.uniform4f(this.room.u.uH, ...l.halo); gl.uniform4f(this.room.u.uR, this.W, this.H, 0, 0); gl.uniform1f(this.room.u.uA, l.roomA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    if (this.n) { this.common(); this.batch(false); }
    // things close to the lens: drawn small, blurred, laid over
    if (near && this.blur) {
      this.n = 0; near(this); if (this.n) {
        this.sort(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.lfbo); gl.viewport(0, 0, this.lw, this.lh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.common(); this.batch(false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.lens.p); gl.bindTexture(gl.TEXTURE_2D, this.ltex); gl.uniform1i(this.lens.u.t, 0); const r = this.look.lens || 16; gl.uniform3f(this.lens.u.r, r / this.W, r / this.H, this.look.lensA ?? 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.bindVertexArray(null);
  }
  clear() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
}
