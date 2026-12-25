// Nexeras showcase: scroll, the 3D scenes, the agent, and the smaller things.
// The website sketch lives in sketch.js, the CRM and ERP sample in system.js.
import { sketch } from './sketch.js';
import { system } from './system.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, params = new URLSearchParams(location.search);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x);
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

// ---------- the visitor's company, shared by the three demonstrations ----------
const company = new EventTarget(); Object.assign(company, { name: 'Dritare', town: 'Tetovo', trade: 'restaurant', own: false });
company.set = o => { Object.assign(company, o); company.dispatchEvent(new Event('change')); };
company.addEventListener('change', () => $$('[data-name]').forEach(e => { e.textContent = company.own ? company.name : 'your company'; }));

// ---------- places on the page, measured once and again when the layout changes ----------
const el = { nav: $('#nav'), hero: $('#top'), agent: $('#agents'), path: $('#what'), sites: $('#websites'), sys: $('#systems'), how: $('#how'), prod: $('#products'), who: $('#about'), book: $('#book') };
const at = {}; let H = innerHeight, W = innerWidth, y = scrollY, tones = [], steps = [], acts = $$('.act'), actRects = [];
function measure() {
  H = innerHeight; W = innerWidth; y = scrollY; const top = e => e.getBoundingClientRect().top + y;
  for (const k in el) at[k] = k === 'nav' ? 0 : top(el[k]);
  at.hero = 0; tones = $$('main section').map(s => [s === el.hero ? 0 : top(s), s.classList.contains('paper'), s === el.path || s === el.book]).sort((a, b) => a[0] - b[0]);
  steps = $$('#long li').map(e => [e, top(e)]); at.slips = top($('#slips')); at.scr = top($('#scr')); at.names = top($('#names'));
  const pin = $('.pin').getBoundingClientRect().left, r = document.createRange();
  actRects = acts.map(a => [a.firstElementChild, a.lastElementChild].map(e => { r.selectNodeContents(e); const x = pin + e.offsetLeft; return [x, e.offsetTop, x + r.getBoundingClientRect().width, e.offsetTop + e.offsetHeight]; }));
}

// ---------- scroll ----------
let lastY = scrollY, up = false;
function onScroll() {
  y = scrollY; const d = y - lastY; if (Math.abs(d) > 6) { up = d < 0; lastY = y; }
  let tone = tones[0]; for (const t of tones) if (t[0] <= y + 34) tone = t;
  el.nav.classList.toggle('on-paper', !!tone && tone[1]); el.nav.classList.toggle('up', y > H * .5 && !up && !el.nav.contains(document.activeElement)); el.nav.classList.toggle('back', y > H * .5 && !(tone && tone[2]));
  for (const [e, t] of steps) if (Math.abs(t - y - H * .6) < H * 1.4) e.style.setProperty('--f', calm ? 1 : clamp((y + H * .90 - t) / (H * .40)).toFixed(3));
  const near = t => y + H > t - 200 && y < t + H * 1.6;
  if (near(at.slips)) $('#slips').style.setProperty('--p', calm ? 1 : ease(clamp((y + H * .98 - at.slips) / (H * .55))).toFixed(4));
  if (near(at.scr)) $('#scr').style.setProperty('--p', calm ? 1 : ease(clamp((y + H - at.scr) / (H * .78))).toFixed(4));
  if (near(at.names) && !calm) { const k = 1 - ease(clamp((y + H - at.names) / (H * .85))), n = $$('.nm'); n[0].style.transform = `translate3d(${-26 * k}vw,0,0)`; n[1].style.transform = `translate3d(${26 * k}vw,0,0)`; }
  wake();
}
addEventListener('scroll', onScroll, { passive: true });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { measure(); three.world && three.fit(); onScroll(); }, 120); });
new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(() => { measure(); onScroll(); }, 120); }).observe($('#main'));
// a phone may widen the page for a moment while it loads: follow the canvas itself
new ResizeObserver(() => { const w = three.world, c = $('#stage'); if (w && (c.clientWidth !== w.W || c.clientHeight !== w.H)) { measure(); three.fit(); wake(); } }).observe($('#stage'));
$$('.menu a').forEach(a => a.addEventListener('click', () => { $('.menu').open = false; }));
document.addEventListener('click', e => { if (!e.target.closest('.menu')) $('.menu').open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('.menu').open) { $('.menu').open = false; $('.menu summary').focus(); } });

// ---------- 3D ----------
const three = { world: null, t: 0, P: calm ? 1 : 0, from: 0, to: 0, k: 1, dur: 1, s: 0, inn: 0, ptr: [-9e3, -9e3], cam: [0, 0], raf: 0, last: 0, slow: 0, n: 0, hold: false, still: false };
const orb = $('#orb'), hint = $('#hint');
function move(to, dur) { three.from = three.P; three.to = to; three.k = 0; three.dur = dur; if (three.still) { three.k = 1; three.P = to; } wake(); }
let auto;
function settle() { clearTimeout(auto); hint.classList.remove('on'); move(1, 3.3); auto = setTimeout(() => { hint.firstChild.textContent = 'Press the full stop'; hint.classList.add('on'); }, 3700); }
function scatter() { clearTimeout(auto); hint.classList.remove('on'); move(0, 1.25); auto = setTimeout(() => { hint.firstChild.textContent = 'Now settle it'; hint.classList.add('on'); auto = setTimeout(settle, 7000); }, 1300); }
orb.addEventListener('click', () => { if (three.to === 1 && three.P > .6) scatter(); else settle(); });

three.fit = () => {
  const off = el.hero.getBoundingClientRect().top, navTop = el.nav.getBoundingClientRect().top, box = (e, dy, k, m) => { const b = e.getBoundingClientRect(); return [b.left + k, b.top - dy + m, b.right - k, b.bottom - dy - m]; };
  three.world.measure($('#h-top'), off, [box($('.hero-foot p'), off, 0, 0), ...$$('.nav>.logo,.nav>nav,.nav>.cta,.nav>.menu').filter(e => e.offsetWidth).map(e => box(e, navTop, Math.min(26, e.offsetWidth * .2), 14))]);
};
function wake() { if (three.world && !three.raf && !three.hold) { three.raf = requestAnimationFrame(frame); } }
function frame(ms) {
  three.raf = 0; const raw = (ms - three.last) / 1000, run = three.run && raw < 1.5; three.last = ms; three.run = false;
  if (draw(run ? Math.min(raw, .05) : 0, run ? raw : 0) && !calm && !three.still) { if (run) tune(raw); three.run = true; wake(); }
}
// Give up sharpness before smoothness. Where there is no graphics card at all, stand still and only follow the scroll.
function tune(raw) {
  three.n++; three.slow += raw; const avg = three.slow / three.n, st = three.world.st, d = Math.min(st.maxDpr, devicePixelRatio);
  if (params.has('q') || three.n < 45 && !(three.n > 7 && avg > .09)) return;
  three.n = three.slow = 0; if (avg < .024) return;
  if (d > 1.01) { st.maxDpr = avg > .06 ? 1 : Math.max(1, d - .35); three.world.resize(); }
  else if (st.taps > 4) st.taps = 4;
  else if (avg > .07) { three.still = true; if (three.k < 1) { three.k = 1; three.P = three.to; } three.P = Math.round(three.P); wake(); }
}
function draw(dt, raw = dt) {
  const w = three.world; three.t += dt; const f = 1 - Math.exp(-dt * 5);
  const fine = three.ptr[0] > -9e3; three.cam[0] += ((fine ? three.ptr[0] / W * 60 : 0) - three.cam[0]) * f; three.cam[1] += ((fine ? three.ptr[1] / H * 40 : 0) - three.cam[1]) * f; w.cam = three.cam;
  if (three.k < 1) { three.k = Math.min(1, three.k + raw / three.dur); const k = three.to ? three.k : 1 - (1 - three.k) ** 2; three.P = three.from + (three.to - three.from) * k; }
  if (y < at.agent) {
    w.hero(three.t, dt, three.P, w.H / 2 - (at.agent - y), three.ptr); const [ox, oy, r] = w.at, z = Math.max(r * 2, 60);
    orb.style.cssText = `width:${z}px;height:${z}px;transform:translate(${ox - z / 2}px,${oy - z / 2}px)`; hint.style.transform = `translate(${Math.min(ox, W - 86)}px,${Math.min(H - 34, oy + Math.max(r, 26) + 14)}px)`; hint.style.visibility = y > 60 ? 'hidden' : '';
    const hx = Math.min(ox, W - 86), hy = Math.min(H - 34, oy + Math.max(r, 26) + 14); w.tipR = [hx - 62, hy + 4, hx + 62, hy + 22]; w.tipK += ((hint.classList.contains('on') ? 1 : 0) - w.tipK) * (dt ? 1 - Math.exp(-dt * 6) : 1);
    return true;
  }
  if (y + H > at.path && y < at.sites) {
    const goal = clamp((y - at.path) / Math.max(1, at.sites - H - at.path), -.17, 1) * 3; three.s += (goal - three.s) * (calm || three.still ? 1 : 1 - Math.exp(-dt * 6.5)); if (Math.abs(goal - three.s) > 1.6) three.s = goal;
    const s = calm ? [.55, 1.55, 2.8][Math.min(2, Math.floor(goal + .001))] : three.s, i = words(s); w.heads = actRects.map(r => r[0][1]); w.path(three.t, s, actRects[i] || []); return true;
  }
  if (y + H > at.book) {
    const goal = clamp((y + H - at.book) / (H * .9)); three.inn += (goal - three.inn) * (calm || three.still ? 1 : f);
    const low = $('.bk-g').getBoundingClientRect().bottom + y - at.book; w.planet(three.t, Math.max(low + 24, H * .62) + at.book - y, ease(three.inn)); return true;
  }
  return false;
}
function words(s) {
  const win = [[-1, -.5, .76, 1.0], [1.06, 1.34, 1.80, 2.02], [2.10, 2.38, 9, 10]]; let on = 0;
  acts.forEach((a, i) => { const [p, q, r, z] = win[i], n = ease(clamp((s - p) / (q - p))), o = ease(clamp((s - r) / (z - r))), v = n * (1 - o); if (v > .02) on = i; a.style.visibility = v > .02 ? 'visible' : 'hidden'; a.style.opacity = v.toFixed(3); a.firstElementChild.style.transform = `translate3d(0,${((1 - n) * 70 - o * 70).toFixed(1)}px,0)`; a.lastElementChild.style.transform = `translate3d(0,${((1 - n) * 120 - o * 40).toFixed(1)}px,0)`; });
  return on;
}
async function start3d() {
  try {
    const [{ World }, type] = await Promise.all([import('./world.js'), import('../data/type.js'), document.fonts.load('100px "Nx Display"', 'Loose ends')]); await document.fonts.ready;
    const phone = Math.min(W, H) < 600; three.world = new World($('#stage'), type.default, phone, params.has('q')); if (params.has('q')) three.world.st.maxDpr = +params.get('q');
  } catch (e) { console.info('Showing the still version:', e.message); return; }
  root.classList.add('gl'); measure(); three.fit(); three.last = performance.now(); onScroll(); frame(performance.now());
  $('#stage').addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); three.world = null; measure(); });
  if (!calm) setTimeout(settle, y > 40 ? 0 : 1500);
}
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') three.ptr = [e.clientX - W / 2, (three.world ? three.world.H : H) / 2 - e.clientY]; }, { passive: true });
document.addEventListener('pointerleave', () => { three.ptr = [-9e3, -9e3]; });
let tap; el.hero.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; three.ptr = [e.clientX - W / 2, (three.world ? three.world.H : H) / 2 - e.clientY]; clearTimeout(tap); tap = setTimeout(() => { three.ptr = [-9e3, -9e3]; }, 700); }, { passive: true });

// ---------- the agent ----------
(function agent() {
  const box = el.agent, sub = $('#agSub'), yes = $('#yes'), no = $('#no'), li = $$('#line li'), reply = $('#reply'), gap = $('#gap'); let run = 0, ver = 0, state = 'idle';
  const texts = [
    [reply.textContent, 'It has checked an invoice and written the reply. Nothing leaves until you press the full stop.'],
    ['Invoice 2208 is 2 filter units over: 40 billed, 38 delivered. Please credit the 2, and we will pay today', 'Shorter this time. It still waits for your full stop.'],
    ['Thank you for the quick delivery. One thing before we pay: 40 filter units are on the invoice and 38 arrived. Please send a credit note for the 2, and the rest goes out today', 'Warmer this time. It still waits for your full stop.']
  ];
  const go = n => { box.dataset.s = n; li.forEach((e, i) => { e.classList.toggle('on', i < n); e.classList.toggle('now', i === n); }); $('#line').style.setProperty('--go', n / 6); };
  async function type(s, id) { if (calm) { reply.textContent = s; return; } reply.textContent = ''; const w = s.split(' '); for (let i = 0; i < w.length && id === run; i++) { reply.textContent += (i ? ' ' : '') + w[i]; await wait(34); } }
  async function play() {
    const id = ++run; state = 'run'; box.classList.remove('gone', 'redo'); gap.classList.remove('in'); yes.classList.remove('wait'); no.textContent = 'Not yet, send it back'; $('#youT').textContent = 'Waiting'; $('#sentT').textContent = ''; sub.textContent = texts[0][1]; ver = 0; reply.textContent = texts[0][0];
    for (const [n, ms] of [[0, 60], [1, 750], [2, 800], [3, 950], [4, 800]]) { go(n); await wait(ms); if (id !== run) return; }
    state = 'wait'; yes.classList.add('wait');
  }
  yes.addEventListener('click', async () => {
    if (state === 'sent') return play(); if (state !== 'wait') { run++; go(4); reply.textContent = texts[ver][0]; }
    const id = ++run; state = 'sent'; yes.classList.remove('wait'); yes.classList.add('hit'); gap.classList.add('in'); $('#youT').textContent = 'Said yes'; li[4].classList.add('on'); await wait(620); if (id !== run) return;
    go(6); box.classList.add('gone'); $('#sentT').textContent = '09:43'; sub.textContent = 'Sent. The invoice is on hold until the credit arrives, and every step is in the log.'; no.textContent = 'Run it again'; await wait(400); yes.classList.remove('hit');
  });
  no.addEventListener('click', async () => {
    if (state === 'sent') return play(); const id = ++run; state = 'run'; yes.classList.remove('wait'); go(3); box.classList.add('redo'); box.dataset.s = 4; ver = (ver + 1) % 3; await type(texts[ver][0], id); if (id !== run) return;
    box.classList.remove('redo'); go(4); sub.textContent = texts[ver][1]; state = 'wait'; yes.classList.add('wait');
  });
  go(calm ? 4 : 0); if (calm) { state = 'wait'; return; }
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 }); io.observe($('#desk'));
})();

// ---------- this page, measured ----------
(function self() {
  const kb = $('#mKb'), ms = $('#mMs'); let size = 0;
  const show = () => {
    const all = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]; size = all.reduce((a, r) => a + (r.encodedBodySize || 0), 0);
    if (size > 5e4) kb.innerHTML = `${Math.round(size / 1024)}<small>KB</small>`;
    const p = performance.getEntriesByName('first-contentful-paint')[0]; if (p) ms.parentNode.hidden = false; if (p) ms.innerHTML = p.startTime < 995 ? `${Math.round(p.startTime)}<small>ms</small>` : `${(p.startTime / 1000).toFixed(1)}<small>s</small>`;
  };
  addEventListener('load', () => setTimeout(show, 600)); new IntersectionObserver(e => e[0].isIntersecting && show()).observe($('#self'));
})();

// ---------- start ----------
measure(); onScroll();
const sk = sketch({ $, $$, company, calm, wait }); system({ $, $$, company, calm, wait });
start3d();
window.nx = { three, draw, company, measure, onScroll, sk };
