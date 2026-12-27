// Nexeras showcase. The pages and how they slide: glide.js. The opening: hero.js. The four figures: rooms.js.
// The website sketch: sketch.js. The CRM and ERP sample: system.js.
import { glide } from './glide.js?3f2c882d';
import { sketch } from './sketch.js?3f2c882d';
import { system } from './system.js?3f2c882d';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, params = new URLSearchParams(location.search);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x), step = (a, b, x) => ease(clamp((x - a) / (b - a)));
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

// ---------- the visitor's company, shared by the three demonstrations ----------
const company = new EventTarget(); Object.assign(company, { name: 'Dritare', town: 'Skopje', trade: 'restaurant', own: false });
company.set = o => { Object.assign(company, o); company.dispatchEvent(new Event('change')); };
company.addEventListener('change', () => $$('[data-company]').forEach(e => { e.textContent = company.own ? company.name : 'your company'; }));

// ---------- 3D ----------
const three = { on: false, t: 0, P: calm ? 1 : 0, from: 0, to: 0, k: 1, dur: 1, ptr: null, seen: -9e9, slow: 0, n: 0, prev: 0, times: null };
const orb = $('#orb'), hint = $('#hint'), bar = $('#bar'); let deck, stage, hero, rooms = [];
function move(to, dur) { three.from = three.P; three.to = to; three.k = 0; three.dur = dur; if (three.still || calm) { three.k = 1; three.P = to; } deck.wake(); }
let auto;
function settle() { clearTimeout(auto); hint.classList.remove('on'); move(1, 3); auto = setTimeout(() => { hint.firstChild.textContent = 'Press the full stop'; hint.classList.add('on'); }, 3700); }
function scatter() { clearTimeout(auto); hint.classList.remove('on'); move(0, 1.4); auto = setTimeout(() => { hint.firstChild.textContent = 'Now settle it'; hint.classList.add('on'); auto = setTimeout(settle, 7000); }, 1500); }
orb.addEventListener('click', () => { if (three.to === 1 && three.P > .6) scatter(); else settle(); });

// Give up sharpness before smoothness, but only when it is the drawing that is slow. Frames also come late when the browser
// holds them back (low power mode, a window in the background), and then a softer picture helps nobody. So when they come late, five draws are timed.
function tune(raw) {
  three.n++; three.slow += raw; const avg = three.slow / three.n; if (params.has('q') || three.n < 45 && !(three.n > 7 && avg > .09)) return;
  three.n = three.slow = 0; if (avg > .024) three.times = [];
}
function judge(ms) {
  if (three.times.push(ms) < 5) return; const cost = three.times.sort((a, b) => a - b)[2], d = stage.dpr; three.times = null; if (cost < 14) return;
  if (d > 1.01) { stage.maxDpr = Math.max(1, d * Math.sqrt(11 / cost)); stage.resize(); } else if (cost > 60) { three.still = true; three.k = 1; three.P = Math.round(three.to || 1); }
}
// what of this can be seen, and does it move
function draw(v, dt, ms) {
  if (!three.on) return false; const { L, R, W, H } = v, shown = L === R ? [L] : [L, R], has = shown.filter(i => rooms[i]); if (!has.length) { three.run = false; if (three.drawn) { stage.clear(); three.drawn = false; } return false; }
  const raw = (ms - three.prev) / 1000; three.prev = ms; if (three.run && raw < 1.5 && dt) tune(raw); three.run = true; const d = calm || three.still ? 0 : dt, t0 = three.times && performance.now(); three.t += d; stage.clear(); three.drawn = true; for (const i of has) rooms[i](v, d, v.x[i] || 0, ms); if (three.times) { stage.sync(); judge(performance.now() - t0); } return !(calm || three.still);
}
function pointer(ms, x, stay) { return three.ptr && ms - three.seen < stay && !deck.view().moving ? [three.ptr[0] - x, three.ptr[1]] : null; }
function opening(v, dt, x) {
  const { W, H } = v, q = three.ptr && !v.moving ? three.ptr : null;
  if (three.k < 1 && !v.moving) { three.k = Math.min(1, three.k + dt / three.dur); const k = three.to ? three.k : 1 - (1 - three.k) ** 2; three.P = three.from + (three.to - three.from) * k; }
  hero.draw(three.t, dt, three.P, q, v.stop, v.p, x); if (v.stop) return;
  const { x: bx, y: by, r } = hero.now, dn = hero.dn, z = Math.max(r * 2, 60), up = W < H; // on an upright screen the hint stands above the ball
  orb.style.cssText = `width:${z}px;height:${z}px;transform:translate(${bx - z / 2}px,${by - z / 2 - dn}px)`; hint.style.transform = `translate(${Math.min(bx, W - 86)}px,${(up ? by - Math.max(r, 26) - 38 : by + Math.max(r, 26) + 12) - dn}px)`;
}
// a figure on its page: the ground, then the balls, then the small label that names one of them
function room(i, fig, make, say) {
  const page = deck.pages[i], tags = $$('.tag', fig), inn = deck.inner[i]; let box, W0 = 0, H0 = 0; make.fit = () => { W0 = 0; };
  return (v, dt, x, ms) => {
    const { W, H } = v; if (W !== W0 || H !== H0) { W0 = W; H0 = H; const b = fig.getBoundingClientRect(); box = { x: b.left - x, y: b.top + inn.scrollTop, w: b.width, h: b.height }; const air = W < 620 ? (H < 720 ? 46 : 34) : 0; make.layout({ ...box, y: box.y + air, h: box.h - air }, W, H); } // on a phone the label needs room above its ball
    const gl = stage.gl, up = inn.scrollTop; if (!stage.window(x)) return; gl.clearColor(...(make.ink ? [10 / 255, 14 / 255, 23 / 255] : [245 / 255, 244 / 255, 240 / 255]), 1); gl.clear(gl.COLOR_BUFFER_BIT); if (up > 0) stage.window(x, inn.offsetTop); // a scrolled figure stays below the header
    // it always keeps to the right of its own words: it comes in after them, and stays behind when they leave
    let q = pointer(ms, x, 2600); if (q) { q[1] += 0; if (q[0] < box.x - 10 || q[1] < box.y - up || q[1] > box.y - up + box.h) q = null; }
    const out = make.draw(W, H, three.t, dt, { dpr: stage.dpr, ptr: q, pan: Math.abs(x) * .32, up, turn: x / W * .22, still: calm || three.still });
    if (say) say(tags, out, (e, p, show) => { const X = p[0] - box.x, Y = p[1] - (box.y - up); if (!e.lh) { e.style.removeProperty('--l'); e.lh = parseFloat(getComputedStyle(e, '::before').height); e.bh = e.firstElementChild.offsetHeight; } const l = clamp(p[1] - e.bh - 8 - (inn.offsetTop || bar.offsetHeight - 14), 6, e.lh); if (l !== e.ln) { e.ln = l; e.style.setProperty('--l', `${l.toFixed(1)}px`); } const bw = e.firstElementChild.offsetWidth, flip = p[0] + bw > W - 14 ? Math.min(0, W - 14 - bw - p[0]) : 0; e.style.transform = `translate3d(${X.toFixed(1)}px,${(Y - l - 3).toFixed(1)}px,0)`; e.style.opacity = show.toFixed(3); e.style.setProperty('--sx', `${flip.toFixed(0)}px`); });
  };
}
const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
async function start3d() {
  try {
    const pic = async f => { const e = new Image(); e.src = f; e.alt = ''; e.draggable = false; await e.decode(); return e; };
    const [{ Stage }, { Hero }, { Figures }, F, , shade, ...marks] = await Promise.all([import('./stage.js?3f2c882d'), import('./hero.js?3f2c882d'), import('./figures.js?3f2c882d'), import('./rooms.js?3f2c882d'), document.fonts.load('100px "Nx Display"', 'Loose ends'), pic('img/shade.webp'), ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].map(f => pic(`img/${f}.webp`))]); await document.fonts.ready;
    stage = new Stage($('#stage'), { keep: params.has('q') }); if (params.has('q')) { stage.maxDpr = +params.get('q'); stage.resize(); }
    hero = new Hero(stage, { host: $('#loose'), dot: $('#h-home .stop'), marks, shade }); const figs = new Figures(stage.gl, (v, f) => stage.program(v, f)), at = id => deck.ids.indexOf(id), find = new F.Find(figs), fix = new F.Fix(figs), keep = new F.Keep(figs), dial = new F.Dial(figs); three.make = { find, fix, keep, dial };
    rooms[at('home')] = opening;
    rooms[at('advisory')] = room(at('advisory'), $('#figFind'), find, ([a], o, to) => { put($('b', a), o.text); to(a, o.tag, o.show); });
    const seg = $$('#fixSeg button'); rooms[at('business-solutions')] = room(at('business-solutions'), $('#figFix'), fix, ([a], o, to) => { put($('b', a), o.text); put($('span', a), o.note); to(a, o.tag, o.show); if (fix.shown !== o.fixed) { fix.shown = o.fixed; seg.forEach((b, i) => b.setAttribute('aria-pressed', !!i === o.fixed)); } });
    seg.forEach(b => b.addEventListener('click', () => { fix.set(+b.dataset.fix); deck.wake(); })); deck.pages[at('business-solutions')].addEventListener('away', () => { if (!fix.touched) { fix.k = fix.to = fix.age = fix.a = fix.h = 0; fix.b = 1; } });
    rooms[at('technology')] = room(at('technology'), $('#figKeep'), keep, ([a], o, to) => { put($('b', a), o.text); to(a, o.tag, o.show); });
    rooms[at('call')] = room(at('call'), $('#figDial'), dial, ([a, b], o, to) => { put($('b', a), o.text); put($('b', b), o.text2); to(a, o.tag, o.show); to(b, o.tag2, o.show); }); deck.pages[at('call')].addEventListener('coming', () => { dial.go = 0; });
  } catch (e) { console.info('Showing the still version:', e.message); root.classList.remove('wait'); return; }
  root.classList.add('gl'); root.classList.remove('wait'); three.on = true; fit(); three.prev = performance.now(); deck.wake();
  $('#stage').addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); three.on = false; });
  if (!calm) setTimeout(settle, deck.cur ? 0 : 1300);
}
function fit() {
  if (!three.on) return; stage.resize(); const x = deck.view().x[0] ?? 0, W = innerWidth, H = innerHeight, box = (e, k, m) => { const b = e.getBoundingClientRect(); return [b.left - x + k, b.top + m, b.right - x - k, b.bottom - m]; };
  hero.measure($('#h-home'), x, [...$$('.ways a').map(e => box(e, 0, 0)), ...$$('#bar>.logo,#bar>nav,#bar>.cta,#bar>.mbtn').filter(e => e.offsetWidth).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top + 12, b.right, b.bottom - 12]; })], W, H);
  for (const k in three.make) three.make[k].fit?.(); $$('.tag').forEach(e => { e.lh = 0; });
}

// ---------- pages ----------
deck = glide({ $, $$, calm, draw });
let rs; const refit = () => { clearTimeout(rs); rs = setTimeout(() => { deck.measure(); fit(); deck.wake(); }, 90); }; addEventListener('resize', refit);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { three.ptr = [e.clientX, e.clientY]; three.seen = performance.now(); } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { three.ptr = null; });
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; three.ptr = [e.clientX, e.clientY]; three.seen = performance.now() - 900; clearTimeout(three.tap); three.tap = setTimeout(() => { three.ptr = null; }, 1700); }, { passive: true });

// ---------- the agent ----------
(function agent() {
  const box = $('#agents'), sub = $('#agSub'), yes = $('#yes'), no = $('#no'), li = $$('#line li'), reply = $('#reply'), gap = $('#gap'); let run = 0, ver = 0, state = 'idle';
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
  go(calm ? 4 : 0); if (calm) { state = 'wait'; return; } if (deck.ids[deck.cur] === 'agents') play(); else box.addEventListener('arrive', play, { once: true });
})();

// ---------- the way into the Nexeras OS demo: point at it and the camera flies into the office ----------
(function peek() {
  const a = $('#peek'), box = $('#agents'), here = () => deck.ids[deck.cur] === 'agents'; let film, on = false; if (calm) return;
  const load = () => { if (film || navigator.connection?.saveData) return; film = document.createElement('video'); film.muted = film.playsInline = true; film.preload = 'auto'; film.src = 'img/office.mp4'; film.addEventListener('playing', () => a.classList.toggle('near', on)); $('.pic', a).append(film); };
  const fly = () => { on = true; load(); if (film) { film.currentTime = 0; film.play().catch(() => {}); } }, back = () => { on = false; a.classList.remove('near'); };
  const soon = () => setTimeout(() => { if (here()) load(); }, 2500); box.addEventListener('arrive', soon); if (here()) soon(); // the film is ready before it is wanted
  if (matchMedia('(hover:hover)').matches) {
    a.addEventListener('pointerenter', fly); a.addEventListener('pointerleave', back); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) fly(); }); a.addEventListener('blur', back);
  } else { // fingers do not point: there it flies once, when it has come into view
    let since, timer; const watch = () => { since = performance.now(); seen.observe(a); }, seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); timer = setTimeout(fly, Math.max(0, 3700 + since - performance.now())); } }, { threshold: .8 }); // not before the agent has finished
    box.addEventListener('arrive', watch); box.addEventListener('away', () => { seen.disconnect(); clearTimeout(timer); back(); }); if (here()) watch();
  }
})();

// ---------- start ----------
const tools = { $, $$, company, calm, wait, deck }; const sk = sketch(tools); system(tools);
if (!calm) { const s = $('#steps'), g = $('#how-we-work'); if (deck.ids[deck.cur] !== 'how-we-work') { s.style.setProperty('--f', 0); g.addEventListener('arrive', () => s.animate([{ '--f': 0 }, { '--f': 1 }], { duration: 1100, easing: 'cubic-bezier(.65,0,.2,1)' }).finished.then(() => s.style.setProperty('--f', 1)), { once: true }); } }
start3d();
window.nx = { three, deck, company, sk, fit, get stage() { return stage; }, get hero() { return hero; } };
