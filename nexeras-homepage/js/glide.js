// The pages stand side by side. A link, a key, the wheel or a finger slides from one to the next,
// and one blue full stop travels along, from the end of this headline to the end of the next.
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, soft = x => x * x * (3 - 2 * x);
// a CSS-style curve, solved by bisection
const curve = (a, b, c, d) => { const f = (p, q, t) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3; return x => { if (x <= 0) return 0; if (x >= 1) return 1; let l = 0, h = 1, t = x; for (let i = 0; i < 18; i++) { if (f(a, c, t) < x) l = t; else h = t; t = (l + h) / 2; } return f(b, d, t); }; };
const TURN = curve(.70, 0, .14, 1), LAND = curve(.22, .55, .12, 1);

export function glide({ $, $$, calm, home, draw }) {
  const root = document.documentElement, pages = $$('.page'), n = pages.length, ids = pages.map(p => p.id), names = pages.map(p => p.dataset.name), paper = pages.map(p => p.classList.contains('paper')), inner = pages.map(p => $('.in', p)), ball = $('#ball'), menu = $('#menu'), said = $('#said'), title = document.title;
  let W = innerWidth, H = innerHeight, cur = Math.max(0, ids.indexOf(location.hash.slice(1))), L = cur, R = cur, p = 0, off = 0, go_ = null, hold = null, X = pages.map(() => null), warm = new Set(), dock = {}, raf = 0, last = 0, spots = [];

  // ---------- frame around the pages ----------
  const barI = $('#bar'), barP = barI.cloneNode(true); barP.removeAttribute('id'); barP.classList.replace('on-ink', 'on-paper'); barI.after(barP); const bars = [barI, barP];
  const pager = $('#pager'); pages.forEach((g, i) => { const c = pager.cloneNode(true); c.removeAttribute('id'); c.className = `pager on-${paper[i] ? 'paper' : 'ink'}`; $('.rail', c).style.setProperty('--at', (i / (n - 1)).toFixed(3)); const [pv, nx] = [$('.pv', c), $('.nx', c)]; if (i) { pv.href = '#' + ids[i - 1]; pv.setAttribute('aria-label', `Back to ${names[i - 1]}`); } else pv.remove(); if (i < n - 1) { nx.href = '#' + ids[i + 1]; $('b', nx).textContent = names[i + 1]; } else nx.remove(); g.append(c); }); pager.remove();
  const list = $('nav', menu); pages.forEach((g, i) => { if (g.dataset.under) return; const a = document.createElement('a'); a.href = '#' + ids[i]; a.textContent = names[i]; list.append(a); });
  $$('.mbtn').forEach(b => b.addEventListener('click', () => { menu.showModal(); b.setAttribute('aria-expanded', 'true'); }));
  $('.shut', menu).addEventListener('click', () => menu.close()); menu.addEventListener('close', () => $$('.mbtn').forEach(b => b.setAttribute('aria-expanded', 'false')));
  $$('h1,h2').forEach(h => { h.tabIndex = -1; });

  function measure() {
    W = innerWidth; H = innerHeight; const nav = $('nav', barI), left = nav.getBoundingClientRect().left, a = $$('a', nav);
    const at = i => { const id = pages[i].dataset.under || ids[i], e = a.find(q => q.hash === '#' + id); if (e) { const b = e.getBoundingClientRect(); return [b.left - left + b.width / 2, 1]; } return i ? [nav.offsetWidth + 40, 0] : [-30, 0]; }; spots = pages.map((_, i) => at(i)); dock = {};
  }
  // where the full stop sits on a page, measured from the page's own corner
  function dockOf(i) { if (dock[i]) return dock[i]; if (!i) { const h = home && home(); if (h) return h; } const d = $('[data-dock]', pages[i]) || $('.stop', pages[i]), b = d.getBoundingClientRect(); return dock[i] = { x: b.left + b.width / 2 - (X[i] ?? 0), y: b.top + b.height / 2, r: b.width / 2 }; }

  // ---------- one frame ----------
  function place() {
    const one = L === R; for (let i = 0; i < n; i++) { const x = i === L ? (one ? -off : -p * W) : i === R ? (1 - p) * W : warm.has(i) ? (i > cur ? W : -W) : null; if (x === X[i]) continue; const s = pages[i]; if ((x === null) !== (X[i] === null)) s.classList.toggle('on', x !== null); if (x !== null) s.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; X[i] = x; }
    // the header changes colour exactly where one page meets the next
    const e = one ? W : (1 - p) * W, tl = paper[L], tr = paper[R]; bars.forEach((b, c) => { const l = tl === !!c, r = one ? l : tr === !!c; b.style.visibility = l || r ? 'visible' : 'hidden'; b.style.clipPath = l && r ? 'none' : l ? `inset(0 ${(W - e).toFixed(2)}px 0 0)` : `inset(0 0 0 ${e.toFixed(2)}px)`; });
    const a = spots[L] || [0, 0], z = spots[R] || a, k = one ? 0 : p; bars.forEach(b => { $('.here', b).style.transform = `translateX(${mix(a[0], z[0], k).toFixed(1)}px) scale(${mix(a[1], z[1], k).toFixed(3)})`; });
    root.classList.toggle('moving', !one && p > 0 && p < 1);
    if (!one) { const s = stop(); ball.style.transform = `translate3d(${(s.x - s.r).toFixed(2)}px,${(s.y - s.r).toFixed(2)}px,0) scale(${(s.r / 128).toFixed(4)})`; ball.style.opacity = s.mine ? 1 : 0; }
  }
  // the full stop on its way. From the first page it leaves early, before the edge of the page reaches it.
  function stop() { const a = dockOf(L), b = dockOf(R), k = L ? soft(p) : 1 - (1 - p) ** 3; return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) - Math.sin(Math.PI * p) * H * (L ? .05 : .02), r: mix(a.r, b.r, k), mine: L > 0 || p >= .1 || !(home && home()) }; }
  function tick(ms) {
    raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; let busy = false;
    if (go_) { go_.t += (ms - go_.at) / go_.d; go_.at = ms; const k = go_.f(clamp(go_.t)); p = mix(go_.a, go_.b, k); busy = true; if (go_.t >= 1) land(go_.to); }
    else if (hold) { hold.o += (hold.goal - hold.o) * (1 - Math.exp(-dt * 26)); set(hold.base, hold.o); busy = Math.abs(hold.goal - hold.o) > .0004 || hold.live; }
    place(); if (draw(view(), dt, ms) || busy) wake();
  }
  const wake = () => { if (!raf) { raf = requestAnimationFrame(tick); } };
  const view = () => ({ cur, L, R, p, W, H, x: X, moving: L !== R, stop: L === 0 && L !== R ? stop() : null });
  // page b, dragged by o of a page: positive shows the one after it
  function set(b, o) { if (o > 0 && b < n - 1) { L = b; R = b + 1; p = Math.min(o, 1); off = 0; } else if (o < 0 && b > 0) { L = b - 1; R = b; p = Math.max(0, 1 + o); off = 0; } else { L = R = b; p = 0; off = o * W * .16; } }

  function land(i) {
    const from = cur, next = go_ ? go_.next : undefined; go_ = hold = null; L = R = cur = i; p = off = 0; dock = {}; pages.forEach((g, k) => { g.inert = k !== i; }); bars.forEach((b, c) => { b.inert = paper[i] !== !!c; });
    const id = pages[i].dataset.under || ids[i]; $$('nav a').forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); document.title = i ? `${names[i]}. Nexeras` : title;
    if (from !== i) { inner[from].scrollTop = 0; pages[from].dispatchEvent(new Event('away')); said.textContent = names[i]; } pages[i].dispatchEvent(new Event('arrive'));
    warm = new Set(); clearTimeout(land.w); land.w = setTimeout(() => { if (cur === i && !go_ && !hold) { warm = new Set([i - 1, i + 1].filter(k => k >= 0 && k < n)); wake(); } }, 350);
    if (next !== undefined && next !== i) go(next); wake();
  }
  function run(to, a, b, d, f) { go_ = { to, a, b, d: calm ? 1 : d, f, t: 0, at: performance.now() }; wake(); }
  // slide to a page. However far it is, the way is one page long.
  function go(i, how = {}) {
    if (i < 0 || i >= n) return; if (how.push !== undefined) note(i, how.push);
    if (hold) { const o = hold.o; hold = null; if (L !== R && (i === L || i === R)) return run(i, p, i === R ? 1 : 0, 700, LAND); if (Math.abs(o) > .001 && L !== R) { run(o > .5 ? R : o < -.5 ? L : cur, p, o > .5 ? 1 : o < -.5 ? 0 : cur === L ? 0 : 1, 260, LAND); go_.next = i; return; } off = 0; L = R = cur; }
    if (go_) { if (i === go_.to) { delete go_.next; return; } if (i === L || i === R) return run(i, p, i === R ? 1 : 0, 800, LAND); go_.next = i; go_.d = Math.min(go_.d, 420); return; }
    if (i === cur) return; inner[i].scrollTop = 0; dock = {}; const fwd = i > cur; if (fwd) { L = cur; R = i; p = 0; } else { L = i; R = cur; p = 1; } dockOf(L); dockOf(R); if (calm) { p = fwd ? 1 : 0; land(i); return; }
    run(i, fwd ? 0 : 1, fwd ? 1 : 0, 1250, TURN); pages[i].dispatchEvent(new Event('coming'));
  }
  function note(i, push) { const h = '#' + ids[i]; if (location.hash === h || (!i && !location.hash)) return; try { history[push ? 'pushState' : 'replaceState'](null, '', h); } catch { } }

  // ---------- by hand ----------
  function grab() { if (go_) { if (R - L !== 1) return false; const o = go_.to === R ? p - 1 : p, b = go_.to; const from = cur; cur = b; if (from !== b) { pages[from].inert = true; } hold = { base: b, o, goal: o, live: true }; go_ = null; } else if (!hold) { dock = {}; hold = { base: cur, o: 0, goal: 0, live: true }; } hold.start = hold.goal; hold.live = true; return true; }
  function drag(d) { if (!hold) return; hold.goal = clamp(hold.start + d, -1, 1); wake(); }
  function drop(v) { // v: pages per second
    if (!hold) return; const o = hold.goal, b = hold.base, dir = Math.abs(v) > .32 ? Math.sign(v) : Math.abs(o) > .24 ? Math.sign(o) : 0; hold.live = false; let i = b; if (dir && Math.sign(o || dir) === dir) i = clamp(b + dir, 0, n - 1);
    set(b, hold.o); if (L === R) { hold = { base: b, o: hold.o, goal: 0, live: false }; wake(); return; } hold = null; const e = i === R ? 1 : 0, left = Math.abs(e - p); if (i !== b) note(i, false); run(i, p, e, 420 + 560 * left, LAND);
  }
  const room = d => { const s = inner[cur]; if (s.scrollHeight - s.clientHeight < 12) return false; return d > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : s.scrollTop > 1; };

  // the wheel and the trackpad: a page follows the first push, then lets go by itself. One push, one page.
  let w = { t: 0 };
  addEventListener('wheel', e => {
    if (e.ctrlKey || menu.open) return; const u = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1, dx = e.deltaX * u, dy = e.deltaY * u, side = Math.abs(dx) > Math.abs(dy), d = side ? dx : dy, a = Math.abs(d), now = performance.now(); if (!a) return;
    if (now - w.t > 170 || (w.done && a > 26 && a > w.low * 2.6)) clearTimeout(w.end), w = { sum: 0, inside: !side && !go_ && !hold && room(d) }; w.t = now; if (w.inside) return; e.preventDefault(); if (w.done) { w.low = Math.min(w.low, a); return; }
    if (!w.on || !hold) { if (!grab()) return; w.on = true; w.sum = 0; } w.sum += d / W * (e.deltaMode || (a >= 90 && !dx && Number.isInteger(dy)) ? 2 : 1.25); drag(clamp(w.sum, -1, 1)); clearTimeout(w.end);
    if (Math.abs(hold.goal) > .20) { w.done = true; w.low = a; drop(Math.sign(w.sum)); return; } const me = w; w.end = setTimeout(() => { if (!me.done) { me.done = true; me.low = 1; drop(Math.abs(me.sum) > .07 ? Math.sign(me.sum) : 0); } }, 130);
  }, { passive: false });

  // a finger. Up and down scrolls a page that is taller than the screen; at its end, or on a page that is not, it turns the page too.
  let t = null; const pt = e => e.touches[0];
  addEventListener('touchstart', e => { t = null; if (e.touches.length > 1 || menu.open || e.target.closest('input,select,.grip')) return; const q = pt(e); t = { x: q.clientX, y: q.clientY, at: performance.now(), log: [] }; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!t) return; const q = pt(e), dx = t.x - q.clientX, dy = t.y - q.clientY; if (!t.mode) { if (Math.hypot(dx, dy) < 7) return; const side = Math.abs(dx) > Math.abs(dy) * 1.15; t.mode = side ? 'x' : room(dy) || (dy < 0 && !cur) || (dy > 0 && cur === n - 1) ? 'free' : 'y'; if (t.mode !== 'free' && !grab()) t.mode = 'free'; t.x = q.clientX; t.y = q.clientY; return t.mode !== 'free' && e.cancelable && e.preventDefault(); }
    if (t.mode === 'free') return; if (e.cancelable) e.preventDefault(); const m = (t.mode === 'x' ? t.x - q.clientX : t.y - q.clientY) / W; t.log.push([performance.now(), m]); if (t.log.length > 6) t.log.shift(); drag(m);
  }, { passive: false });
  const up = () => { if (t && t.mode && t.mode !== 'free') { const g = t.log, a = g[0], b = g[g.length - 1], now = performance.now(); drop(a && b && now - b[0] < 90 && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0); } t = null; }; addEventListener('touchend', up); addEventListener('touchcancel', up);

  addEventListener('keydown', e => {
    if (menu.open || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea,[role=slider]')) return; const k = e.key, act = e.target.closest('button,a,summary');
    const to = go_ ? go_.next ?? go_.to : cur, i = k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !act && !e.shiftKey) ? to + 1 : k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && !act) ? to - 1 : k === 'Home' ? 0 : k === 'End' ? n - 1 : k === 'ArrowDown' && !room(1) ? to + 1 : k === 'ArrowUp' && !room(-1) ? to - 1 : null;
    if (i === null) return; e.preventDefault(); if (i >= 0 && i < n) go(i, { push: false });
  });
  addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const h = a.hash.slice(1), i = h === 'main' ? cur : ids.indexOf(h); if (i < 0) return; e.preventDefault(); if (menu.open) menu.close(); const keyed = e.detail === 0; go(i, { push: true });
    const f = () => $('h1,h2', pages[i]).focus({ preventScroll: true }); if (h === 'main') f(); else if (keyed) pages[i].addEventListener('arrive', f, { once: true });
  });
  // have the page ready before the click
  addEventListener('pointerover', e => { const a = e.target.closest?.('a[href^="#"]'), i = a ? ids.indexOf(a.hash.slice(1)) : -1; if (i >= 0 && !warm.has(i) && L === R) { warm.add(i); wake(); } }, { passive: true });
  addEventListener('popstate', () => { const i = location.hash ? ids.indexOf(location.hash.slice(1)) : 0; if (i >= 0) go(i); });
  // a page must never scroll sideways inside itself, whatever takes the focus
  pages.forEach(g => g.addEventListener('scroll', () => { g.scrollLeft = g.scrollTop = 0; }));

  measure(); document.fonts.ready.then(() => { measure(); wake(); }); land(cur);
  return { go, wake, measure() { measure(); wake(); }, get cur() { return cur; }, pages, inner, ids, view, set(i, o) { hold = { base: i, o, goal: o, live: false }; cur = i; dock = {}; set(i, o); place(); } };
}
