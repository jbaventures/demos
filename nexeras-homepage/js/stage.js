// The canvas behind the pages: one WebGL2 context the size of the window. Every page that needs it draws its own part, and nowhere else.
// All edges are worked out in the shaders, so there is no multisampling and no depth to pay for.
export class Stage {
  constructor(canvas, { dpr = 2, keep = false } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: keep, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.maxDpr = dpr; this.one = new Uint8Array(4); this.resize();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  resize() {
    const c = this.canvas, d = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    this.W = c.clientWidth; this.H = c.clientHeight; this.dpr = d;
    const w = Math.round(this.W * d), h = Math.round(this.H * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  }
  // only the part of the screen that a page covers right now. x: how far the page has slid, px
  window(x, top = 0) {
    const gl = this.gl, d = this.dpr, w = this.canvas.width, h = this.canvas.height, t = Math.round(top * d), l = Math.round(x * d), a = Math.max(0, l), b = Math.min(w, l + w);
    gl.viewport(l, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, 0, Math.max(0, b - a), h - t); return b > a;
  }
  // wait until everything asked for so far is really drawn
  sync() { const gl = this.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.one); }
  clear() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
}
