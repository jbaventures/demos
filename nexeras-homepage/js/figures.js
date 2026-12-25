// The figures: porcelain balls standing on the page itself, one of them blue.
// Every ball is worked out per pixel as a true sphere, and so are the shadow it throws on the page
// and the light it takes from its neighbours. Nothing is simulated: each figure is a function of time.
import { clamp, mix, step, easeInOut, TAU } from './scenes.js?8e780893';

const VIEW = `uniform vec3 uX, uY, uZ, uT; uniform vec4 uC; uniform vec2 uHalf;`;
const QUAD = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 iP; layout(location=2) in vec4 iM;
${VIEW} out vec2 s; flat out vec4 P; flat out vec4 M;
void main(){
  vec3 v = iP.xyz - uT, c = vec3(dot(v, uX), dot(v, uY), dot(v, uZ)); float z = uC.x - c.z, r = uC.y*iP.w/sqrt(max(z*z - iP.w*iP.w, 1e-5));
  s = uC.y*c.xy/z + q*(r*1.05 + 2.); P = iP; M = iM; gl_Position = vec4((s + uC.zw)/uHalf, 0., 1.);
}`;
// others: what stands around a ball. field = a grid with one swelling, list = a few named balls, block = a cube of them
const OTHERS = {
  field: `uniform vec4 uF; uniform vec4 uG; uniform vec4 uE;
    float size(vec2 c){ vec2 w = mat2(uF.z, uF.w, -uF.w, uF.z)*c; vec2 e = (w - uE.xy)/uE.zw; float d = length(w - uG.xy)/uF.y; e *= e; return mix(uG.z, uG.w, exp(-d*d))*smoothstep(1., .52, dot(e, e)); }
    void around(vec3 X, vec3 N, inout float ao, inout float sh){ for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++){ if (i == 0 && j == 0) continue; vec2 c = M.yz + vec2(i, j); float r = size(c); if (r < .01) continue; vec2 w = mat2(uF.z, uF.w, -uF.w, uF.z)*c; one(X, N, vec4(w.x, r, w.y, r), ao, sh); } if (uBk > .01 && M.x < .5) one(X, N, uB, ao, sh); }`,
  list: `uniform vec4 uS[64]; uniform int uN;
    void around(vec3 X, vec3 N, inout float ao, inout float sh){ for (int i = 0; i < uN; i++){ if (i == int(M.y) || uS[i].w < .01) continue; one(X, N, uS[i], ao, sh); } if (uBk > .01 && M.x < .5) one(X, N, uB, ao, sh); }`,
  block: `uniform mat3 uQ; uniform vec4 uK; uniform vec3 uO;
    void around(vec3 X, vec3 N, inout float ao, inout float sh){ for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++){ if (i == 0 && j == 0 && k == 0) continue; vec3 c = M.yzw + vec3(i, j, k); if (any(lessThan(c, vec3(-.5))) || any(greaterThan(c, vec3(uK.x - .5)))) continue; one(X, N, vec4(uO + uQ*((c - (uK.x - 1.)*.5)*uK.y), uK.z), ao, sh); } if (uBk > .01 && M.x < .5) one(X, N, uB, ao, sh); }`
};
const BALL = kind => `#version 300 es
precision highp float; in vec2 s; flat in vec4 P; flat in vec4 M; out vec4 o;
${VIEW} uniform vec3 uL; uniform vec4 uB; uniform vec4 uW; uniform vec4 uTone; uniform float uPx; uniform vec4 uLamp;
#define uBk uW.x
#define uInk uW.y
#define uSoft uW.z
void one(vec3 X, vec3 N, vec4 b, inout float ao, inout float sh){
  vec3 q = b.xyz - X; float l2 = dot(q, q), l = sqrt(l2), h = l/b.w, n = dot(N, q)/l;
  ao *= 1. - pow(clamp(.5*(n*h + 1.)/(h*h), 0., 1.), 1.5);
  float t = dot(q, uL); if (t > 0.){ float d = sqrt(max(l2 - t*t, 0.)), w = b.w*.12 + t*uSoft; sh *= smoothstep(-w, w, d - b.w); }
}
${OTHERS[kind]}
void main(){
  vec3 d = normalize(vec3(s/uC.y, -1.)), v = P.xyz - uT, e = vec3(dot(v, uX), dot(v, uY), dot(v, uZ) - uC.x); float R = P.w, b = dot(d, e), h2 = max(dot(e, e) - b*b, 0.);
  float a = clamp((R - sqrt(h2))*uC.y/b*uPx + .5, 0., 1.); if (a <= 0.) discard;
  vec3 n = normalize(d*(b - sqrt(max(R*R - h2, 0.))) - e), N = uX*n.x + uY*n.y + uZ*n.z, X = P.xyz + N*R, E = -(uX*d.x + uY*d.y + uZ*d.z);
  float ao = 1., sh = 1.; around(X, N, ao, sh);
  vec3 white = mix(vec3(.935, .93, .915), vec3(.86, .85, .82), uInk), blue = vec3(.0782, .1529, 1.), base = mix(white, blue*1.12 + .012, M.x);
  float nl = dot(N, uL), key = pow(clamp((nl + .22)/1.22, 0., 1.), 1.25)*sh, up = .5 + .5*N.y;
  // the page throws light back up, less where the ball stands on it
  float low = smoothstep(0., 1.25, X.y/max(P.y, .001)), lift = smoothstep(0., 1.6, (P.y - R)/R);
  vec3 sky = mix(vec3(.60, .62, .66), vec3(.050, .060, .100), uInk), floor_ = mix(vec3(.62, .60, .56)*mix(mix(.22, .9, low), .95, lift), vec3(.012, .015, .026), uInk);
  vec3 c = base*(mix(floor_, sky, up)*ao*uTone.y + vec3(1.04, 1.01, .96)*key*uTone.x*mix(ao, 1., .45));
  // blue light from the blue ball, on whatever stands near it
  if (M.x < .5 && uBk > .01){ vec3 q = uB.xyz - X; float l2 = dot(q, q); c += base*blue*uBk*uTone.z*pow(clamp(dot(N, q)/sqrt(l2)*.5 + .5, 0., 1.), 1.6)*uB.w*uB.w/l2*mix(ao, 1., .5); }
  // a lamp behind, for the dark pages
  c += base*vec3(.34, .42, .72)*uTone.w*pow(max(dot(N, uLamp.xyz), 0.), 1.7)*ao;
  vec3 H = normalize(uL + E); float nh = max(dot(N, H), 0.), a2 = .05, D = a2/(3.1416*pow(nh*nh*(a2 - 1.) + 1., 2.)), F = .04 + .96*pow(1. - max(dot(E, H), 0.), 5.);
  c += vec3(1., .985, .96)*D*F*.30*key*uTone.x;
  float rim = pow(1. - max(dot(N, E), 0.), 4.); c += mix(vec3(.10), vec3(.020, .026, .050), uInk)*rim*ao*(.35 + .65*up);
  vec3 q = max(c - .80, 0.); c = min(c, .80) + .20*(1. - exp(-q/.20));
  c = mix(c*12.92, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c));
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  c = mix(c, uFogC, M.w*float(${kind === 'block' ? 0 : 1}));
  o = vec4(c + (g - .5)/255., 1.)*a;
}`.replace('uniform float uPx;', 'uniform float uPx; uniform vec3 uFogC;');

// what a ball does to the page under it: darker where it blocks the sky, and a soft shadow away from the light
const SHADE_V = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 iP; layout(location=2) in vec4 iM;
${VIEW} uniform vec3 uL; out vec2 g; out vec2 k; flat out vec4 P; flat out vec4 M;
void main(){
  float E = iP.w*5.2 + iP.y*1.3; vec3 w = vec3(iP.x + q.x*E - uL.x/uL.y*iP.y*.75, 0., iP.z + q.y*E - uL.z/uL.y*iP.y*.75); g = w.xz; k = q; P = iP; M = iM;
  vec3 v = w - uT, c = vec3(dot(v, uX), dot(v, uY), dot(v, uZ)); float z = uC.x - c.z; gl_Position = vec4((uC.y*c.xy + uC.zw*z)/uHalf, 0., z);
}`;
const SHADE_F = `#version 300 es
precision highp float; in vec2 g; in vec2 k; flat in vec4 P; flat in vec4 M; out vec4 o; uniform vec3 uL; uniform vec4 uW; uniform vec4 uD;
void main(){
  vec3 q = vec3(P.x - g.x, P.y, P.z - g.y); float R = P.w, l2 = dot(q, q), l = sqrt(l2), f = 1. - smoothstep(.62, 1., length(k));
  float occ = min(R*R*P.y/(l2*l), 1.), t = dot(q, uL), d = sqrt(max(l2 - t*t, 0.)), w = R*.10 + t*uW.z, sh = t > 0. ? (1. - smoothstep(-w, w, d - R))*min(1., R*2.4/t)*smoothstep(0., R*.25, t) : 0.;
  vec3 c = (1. - occ*f*uD.x*vec3(.96, .97, 1.))*(1. - sh*f*uD.y*vec3(1.02, 1., .92));
  c *= 1. - M.x*f*uD.z*R*R/l2*vec3(1., .82, .04);
  float n = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); o = vec4(mix(vec3(1.), c, 1. - M.w) + (n - .5)/255., 1.);
}`;
const TRI = `#version 300 es
out vec2 u; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p*2. - 1., 0., 1.); }`;
// the dark pages: ink, with one pool of light where the figure stands
const POOL = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec4 uP; uniform vec4 uR; uniform vec3 uA, uZ0;
void main(){ vec2 p = (vec2(u.x, u.y) - .5)*uR.xy - uP.xy; float d = length(p/uP.zw); vec3 c = mix(uA, uZ0, smoothstep(0., 1., d)); c = mix(c, uZ0, smoothstep(.2, 1., d));
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), g2 = fract(52.9829189*fract(dot(gl_FragCoord.yx, vec2(.06711056, .00583715)))); o = vec4(c + (g + g2 - 1.)/255., 1.); }`;

const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const PAPER = [245 / 255, 244 / 255, 240 / 255], INK = [10 / 255, 14 / 255, 23 / 255];

export class Figures {
  constructor(gl, make) {
    this.gl = gl; this.cap = 900; this.ball = {}; this.make = make;
    this.shade = make(SHADE_V, SHADE_F); this.pool = make(TRI, POOL);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.cap * 32, gl.DYNAMIC_DRAW);
    for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    this.a = new Float32Array(this.cap * 8); this.out = new Float32Array(this.cap * 8); this.ix = []; this.n = 0;
  }
  // el, az: how high and from which side we look. far: distance in units, long enough to keep balls round. at: px of the target, from the middle of the window
  look({ el, az = 0, far = 60, scale, at, target = [0, 0, 0] }) {
    const z = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], x = [Math.cos(az), 0, -Math.sin(az)], y = cross(z, x);
    this.v = { x, y, z, t: target, D: far, f: scale * far, at };
  }
  // where a point lands, in px from the top left of the window
  px(p) { const v = this.v, q = [p[0] - v.t[0], p[1] - v.t[1], p[2] - v.t[2]], z = v.D - dot(q, v.z); return [this.W / 2 + v.at[0] + v.f * dot(q, v.x) / z, this.H / 2 - v.at[1] - v.f * dot(q, v.y) / z, v.f / z]; }
  // the point of the page (y = h) under a pixel
  under(sx, sy, h = 0) { const v = this.v, a = (sx - this.W / 2 - v.at[0]) / v.f, b = (this.H / 2 - sy - v.at[1]) / v.f, d = [0, 1, 2].map(i => v.x[i] * a + v.y[i] * b - v.z[i]), o = [0, 1, 2].map(i => v.t[i] + v.z[i] * v.D), k = (h - o[1]) / d[1]; return [o[0] + d[0] * k, o[2] + d[2] * k]; }
  begin(W, H) { this.W = W; this.H = H; this.n = 0; }
  put(x, y, z, r, blue = 0, a = 0, b = 0, c = 0) { if (this.n >= this.cap || r < .004) return; const k = this.n++ * 8, s = this.a; s[k] = x; s[k + 1] = y; s[k + 2] = z; s[k + 3] = r; s[k + 4] = blue; s[k + 5] = a; s[k + 6] = b; s[k + 7] = c; }
  view(p, L) { const gl = this.gl, u = p.u, v = this.v; gl.useProgram(p.p); gl.uniform3f(u.uX, ...v.x); gl.uniform3f(u.uY, ...v.y); gl.uniform3f(u.uZ, ...v.z); gl.uniform3f(u.uT, ...v.t); gl.uniform4f(u.uC, v.D, v.f, ...v.at); gl.uniform2f(u.uHalf, this.W / 2, this.H / 2); gl.uniform3f(u.uL, ...L); return u; }
  // draw what was put down. o: { kind, ink, light, soft, tone, blue, shade, extra(u) }
  end(o, dpr) {
    const gl = this.gl, L = norm(o.light), n = this.n, a = this.a, v = this.v, ink = o.ink ? 1 : 0, B = o.blue || [0, 0, 0, .001, 0], W4 = [B[4], ink, o.soft ?? .2, 0];
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vao);
    if (o.pool) { gl.disable(gl.BLEND); gl.useProgram(this.pool.p); gl.uniform4f(this.pool.u.uP, ...o.pool.at, ...o.pool.r); gl.uniform4f(this.pool.u.uR, this.W, this.H, 0, 0); gl.uniform3f(this.pool.u.uA, ...o.pool.c); gl.uniform3f(this.pool.u.uZ0, ...(ink ? INK : PAPER)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // far balls first
    const z = i => { const k = i * 8; return a[k] * v.z[0] + a[k + 1] * v.z[1] + a[k + 2] * v.z[2]; }; this.ix.length = n; for (let i = 0; i < n; i++) this.ix[i] = [z(i), i]; this.ix.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < n; i++) { const k = this.ix[i][1] * 8; for (let j = 0; j < 8; j++) this.out[i * 8 + j] = a[k + j]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.out, 0, n * 8); gl.enable(gl.BLEND);
    if (o.shade) { const u = this.view(this.shade, L); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.uniform4f(u.uW, ...W4); gl.uniform4f(u.uD, ...o.shade, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    const p = this.ball[o.kind] || (this.ball[o.kind] = this.make(QUAD, BALL(o.kind))), u = this.view(p, L); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.uB, ...B.slice(0, 4)); gl.uniform4f(u.uW, ...W4); gl.uniform4f(u.uTone, ...(o.tone || [.62, .62, .9, 0])); gl.uniform1f(u.uPx, dpr); gl.uniform3f(u.uFogC, ...(ink ? INK : PAPER)); gl.uniform4f(u.uLamp, ...norm(o.lamp || [.8, .1, -.6]), 0); o.extra && o.extra(u, gl);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
