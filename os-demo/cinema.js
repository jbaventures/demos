// Nexeras OS showcase. Movement and messages on this page are illustrations, not a live feed.
(function () {
  'use strict';
  var D = window.NEXERAS, doc = document, root = doc.documentElement;
  if (!D) return;
  root.classList.add('js');
  var $ = function (s, el) { return (el || doc).querySelector(s); }, $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = still || !!(navigator.connection && navigator.connection.saveData);
  if (lite) root.classList.add('still');
  var reel = D.footage !== false; if (!reel) root.classList.add('noreel');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, t) { return a + (b - a) * t; };
  var ramp = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); }, soft = function (t) { return t * t * (3 - 2 * t); };
  var glide = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var B = D.base || ''; // where the pictures live: beside the page, or /film/ in the app
  var A = D.agents, byN = {}; A.forEach(function (a) { byN[a.n] = a; });
  var STATE = { working: 'Working', waiting: 'Waiting on a founder' };
  var LW = 1600, LH = 900, vw = 0, vh = 0, held = false;
  var narrow = function () { return vw <= 860; };

  /* ---------- projection: floor plan metres to picture position ---------- */
  function P(x, y, z) {
    var m = D.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * LW, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * LH];
  }

  /* ---------- video helpers: load late, play only in view ---------- */
  function wake(v) { if (reel && v && !v.src && v.dataset.src) { v.src = window.innerWidth <= 860 && v.dataset.small ? v.dataset.small : v.dataset.src; v.load(); } return v; }
  function play(v) {
    if (!v || lite || !reel) return; wake(v);
    if (!v.dataset.bound) { v.dataset.bound = '1'; v.addEventListener('playing', function () { v.classList.add('on'); }); }
    if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function pause(v) { if (v && !v.paused) v.pause(); }

  /* ---------- the flight is film: the slightest scroll, by finger, wheel or key, flies the whole way ---------- */
  var upright = window.matchMedia('(max-width:860px) and (max-aspect-ratio:21/25)'); // a phone held upright gets the tall cut of the film, everything else the wide one
  var FLY = { t: 3.6, a: 0.1, b: 0.5, from: 935 / LW, to: 645 / LW }; // seconds, start and landing shares, and the middle of the tall picture at each end
  function pace(u) { // how far along the camera is after u of the time, as the film was cut
    var a = FLY.a, b = FLY.b, f = function (x) { return x * x * x * (1 - x / 2); }, r = u < a ? a * f(u / a) : Math.min(u, 1 - b) - a / 2;
    if (u > 1 - b) { var t = (u - 1 + b) / b; r += b * (t - f(t)); } return r / (1 - a / 2 - b / 2);
  }
  function paceAt(x) { var a = 0, b = 1; for (var i = 0; i < 18; i++) { var m = (a + b) / 2; if (pace(m) < x) a = m; else b = m; } return a; }
  // the whole film is fetched before it is needed, so it starts on the swipe and never waits for the network halfway
  var reels = {};
  function film1(v) {
    if (lite || !reel) return Promise.reject(); if (v.ready) return v.ready; var url = v.dataset.src;
    var got = reels[url] || (reels[url] = (window.fetch ? fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }) : Promise.reject()).catch(function () { return url; }));
    return (v.ready = got.then(function (src) {
      return new Promise(function (ok, no) {
        v.addEventListener('loadedmetadata', function () { ok(v); }, { once: true });
        v.addEventListener('error', function () { if (v.src !== url && src !== url) { src = url; v.src = url; v.load(); } else no(); });
        v.preload = 'auto'; v.src = src; v.load();
      });
    }));
  }
  function painted(v, cb) { var t0 = v.currentTime; (function look() { if (!v.paused && v.readyState > 1 && v.currentTime > t0 + 0.015) cb(); else if (!v.ended) requestAnimationFrame(look); })(); }
  // k runs from 0, the tower, to 1, the office. want() says where to end up; it can change its mind in mid-air
  function Rail(at) {
    var r = { inn: null, out: null, k: at, to: at, g: at, v: null, since: 0, busy: false, slide: false, before: null }, turn = 0;
    function off(v) { if (v) { v.classList.remove('on'); v.pause(); } }
    function fly(g, id) {
      var v = g ? r.inn : r.out, flat = function () { if (id === turn && !r.v) { r.slide = true; wakeLoop(); } };
      if (lite || !reel) { flat(); return; } // less motion or less data asked for: a fade through the dark, no flight
      setTimeout(flat, 5000); // no film by then: the same fade
      film1(v).then(function () {
        if (id !== turn || r.slide) return; v.currentTime = paceAt(g ? r.k : 1 - r.k) * FLY.t;
        var p = v.play(); if (p && p.catch) p.catch(flat); // a phone saving its battery may refuse to play
        painted(v, function () { if (id !== turn || r.slide) return; off(g ? r.out : r.inn); v.classList.add('on'); r.v = v; r.g = g; r.since = performance.now(); wakeLoop(); });
      }, flat);
    }
    r.want = function (g) {
      if (g === r.to) return; if (!r.v && !r.slide && r.k === g) { turn++; r.to = r.g = g; r.busy = false; wakeLoop(); return; } r.to = g; r.busy = true; r.slide = false; var id = ++turn, go = function () { if (id === turn) fly(g, id); };
      if (r.before && !r.v) r.before(g, go); else go(); wakeLoop();
    };
    r.clear = function () { r.v = null; off(r.inn); off(r.out); };
    r.set = function (g) { turn++; r.k = r.to = r.g = g; r.busy = r.slide = false; r.clear(); };
    r.step = function (dt) {
      if (r.slide) { r.k = clamp(r.k + (r.to ? dt : -dt) / 1.2, 0, 1); if (r.k === r.to) { r.slide = r.busy = false; r.g = r.to; } return true; }
      if (r.v) {
        var u = clamp(r.v.currentTime / FLY.t, 0, 1); r.k = r.g ? pace(u) : 1 - pace(u);
        if (r.g === r.to && (r.v.ended || u > 0.994)) { r.k = r.to; r.busy = false; r.v = null; } else if (r.v.paused && !r.v.ended && !doc.hidden) { var p = r.v.play(); if (p && p.catch) p.catch(function () {}); }
      }
      return r.busy;
    };
    return r;
  }

  /* ---------- elements ---------- */
  var film = $('#film'), pan = $('#pan'), cam = $('#cam'), opening = $('#opening'), title = $('#title'), hud = $('#floor'), floorLay = $('#floor-lay');
  var towerVid = $('#tower-vid'), officeVid = $('#office-vid'), marks = $('#marks'), fx = $('#fx');
  var build = $('#build'), cam2 = $('#cam2'), lights = $('#lights'), towerVid2 = $('#tower-vid2'), towerStill2 = $('#tower-still2');
  var veil2 = $('#veil2'), veil3 = $('#veil3'), stepsBox = $('#steps-box'), end = $('#end'), stepEls = $$('#steps li');
  var focus = null, box = { w: 0, h: 0 }, panned = false;

  function layout() {
    vw = root.clientWidth; vh = film.clientHeight || window.innerHeight;
    var s = Math.max(vw / 16, vh / 9); box.w = s * 16; box.h = s * 9;
    [cam, cam2].forEach(function (c) { c.style.width = box.w + 'px'; c.style.height = box.h + 'px'; });
    if (upright.matches !== op.tall) cut(upright.matches);
    pan.style.overflowX = narrow() && op.landed ? 'auto' : 'hidden'; if (narrow() && !panned) pan.scrollLeft = seatX(op.under);
    marks.classList.toggle('dots', box.w < 1080); bd.cut = stepsBox.offsetTop;
    fxSize(); place(); wakeLoop();
  }
  function place() {
    if (narrow()) { cam.style.transform = 'translateY(' + (-(box.h - vh) / 2) + 'px)'; cam.style.transition = 'none'; return; }
    pan.scrollLeft = 0;
    var tx = -(box.w - vw) * op.fx, ty = -(box.h - vh) * 0.5, z = 1;
    if (focus) {
      var h = focus.head; z = 2.3; var px = (vw - Math.min(640, vw)) * 0.5, py = vh * 0.47;
      tx = px - h[0] * box.w * z; ty = py - h[1] * box.h * z;
      tx = clamp(tx, vw - box.w * z, 0); ty = clamp(ty, vh - box.h * z, 0);
    }
    cam.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + z + ')';
    marks.style.setProperty('--inv', (1 / Math.sqrt(z)).toFixed(3));
  }

  /* ---------- opening: a small scroll starts the flight, the film does the rest ---------- */
  var op = { p: 0, fx: 0.62, landed: false, seen: true, under: 0, armed: true, u: 0, free: 0 };
  var rail = Rail(0), rail2 = Rail(1);
  function readScroll() {
    var r = opening.getBoundingClientRect(); op.p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1); op.seen = r.bottom > 0;
    var b = build.getBoundingClientRect(); bd.p = clamp(-b.top / Math.max(1, b.height - vh), 0, 1); bd.top = b.top; bd.seen = b.top < vh * 1.4 && b.bottom > 0; bd.near = b.top < vh * 3;
  }
  // where the picture sits on a screen narrower than it, over the tower (0) and over the office (1)
  function seatX(b) { return op.tall ? (b ? FLY.to : FLY.from) * box.w - vw / 2 : (box.w - vw) * lerp(0.62, 0.36, b); }
  function lay(b) { op.under = b; floorLay.style.opacity = b; floorLay.classList.toggle('on', !!b); if (narrow()) { panned = false; pan.scrollLeft = seatX(b); } }
  function cut(t) { // the page was opened, or the phone turned: take the cut of the film that fits
    op.tall = t; stretch(false);
    [rail, rail2].forEach(function (r, i) { var e = i ? '2' : ''; r.clear(); r.inn = $((t ? '#fly-in' : '#wide-in') + e); r.out = $((t ? '#fly-out' : '#wide-out') + e); });
    rail.set(op.landed || window.pageYOffset > vh * 0.5 ? 1 : 0); rail2.set(1); op.armed = true; op.u = rail.to; op.fx = -1; lay(rail.to); film1(rail.inn).catch(function () {});
  }
  rail.before = function (g, go) { // looked around the office by hand? come back to the middle before leaving it
    if (g || lite || !narrow()) { go(); return; } var x0 = pan.scrollLeft, x1 = seatX(op.under), t0 = performance.now(); if (Math.abs(x0 - x1) < 3) { go(); return; }
    (function back(t) { var u = clamp((t - t0) / 340, 0, 1); pan.scrollLeft = lerp(x0, x1, soft(u)); if (u < 1) requestAnimationFrame(back); else go(); })(t0);
  };
  function stepOpening(dt) {
    var busy = rail.step(dt), k = rail.k, over = rail.v && performance.now() - rail.since > 300;
    if (rail.slide) { if (!op.sliding) { op.sliding = true; rail.clear(); } if (op.under !== (k > 0.5 ? 1 : 0)) lay(k > 0.5 ? 1 : 0); cam.style.opacity = soft(Math.abs(k - 0.5) * 2).toFixed(3); }
    else if (over && op.under !== rail.g) lay(rail.g);
    if (!rail.busy) { if (op.sliding) { op.sliding = false; cam.style.opacity = ''; } if (op.under !== rail.to || floorLay.style.opacity !== String(rail.to)) lay(rail.to); if (op.film) { op.film = false; rail.clear(); } } else op.film = true;
    var landed = !rail.busy && rail.to === 1;
    if (landed !== op.landed) { op.landed = landed; hud.classList.toggle('on', landed); film.classList.toggle('landed', landed); pan.style.overflowX = landed && narrow() ? 'auto' : 'hidden'; if (landed) { clearTimeout(rest); rest = setTimeout(seat, 60); film1(rail.out).catch(function () {}); if (op.then) { op.then(); op.then = null; } } }
    var gone = rail.to === 1 || k > 0.16 ? 1 : 0; op.u = clamp(op.u + clamp(gone - op.u, -dt / 0.5, dt / 0.3), 0, 1);
    title.style.opacity = (1 - op.u).toFixed(3); title.style.visibility = op.u > 0.98 ? 'hidden' : 'visible'; title.style.translate = still ? '' : '0 ' + (-op.u * 46).toFixed(1) + 'px';
    film.style.setProperty('--veil', (1 - soft(clamp(k * 2.4, 0, 1))).toFixed(3));
    if (!op.tall) { // the wide film lies in the picture itself, so both drift together
      var fx = narrow() ? 0 : lerp(0.3, 0.5, soft(k)); if (narrow()) { if (!panned && rail.busy) pan.scrollLeft = seatX(soft(k)); } else if (fx !== op.fx && !focus) { op.fx = fx; cam.style.transition = 'none'; place(); }
    }
    var show = op.seen && !doc.hidden && !held;
    if (show && !over && op.under === 0 && !rail.slide && (lite || rail.inn.readyState > 0 || performance.now() > 4000)) play(towerVid); else pause(towerVid);
    if (show && rail.to === 1 && k > 0.9) play(officeVid); else { pause(officeVid); if (rail.to === 1 && k > 0.3 && !lite) wake(officeVid); }
    return busy || op.u !== gone;
  }

  /* ---------- the slightest scroll goes the whole way; the page then takes its place at the office unseen, because the picture is pinned at both ---------- */
  var finger = false, rest = 0, lastY = 0;
  function jump(y) { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); }
  function floorY() { return opening.offsetTop + Math.round(vh * 0.9); }
  function free(ms) { op.free = performance.now() + ms; } // the page is on a trip of its own, to a link or an end: let it pass
  function stretch(on) { if (!!op.long === on) return; op.long = on; opening.classList.toggle('long', on); } // more room to scroll in while the camera is in the air
  function go1() { op.armed = false; stretch(true); rail.want(1); }
  function go0() { op.dock = false; op.armed = window.pageYOffset - opening.offsetTop <= 4; stretch(false); rail.want(0); } // already at the top? then the next small scroll counts
  function steer() {
    if (fileOpen) return; var top = opening.offsetTop, y = window.pageYOffset - top, s = floorY() - top, was = lastY; lastY = y; clearTimeout(rest);
    if (performance.now() < op.free) { rest = setTimeout(settle, 160); return; }
    if (rail.to === 0) {
      if (was <= 4 && y > s + vh * 0.3) { rail.set(1); op.armed = true; return; } // taken further down in one go
      if (!op.armed && (y <= 4 || y > s)) op.armed = true; if (op.armed && y > 3) go1();
    } else {
      if (!op.armed && y >= s - 8) op.armed = true;
      var pinned = opening.offsetHeight - vh; if (!op.long && was > pinned && y <= pinned) op.dock = true; // back up from further down: the office is a stop, not a place to fly through
      if (op.dock && y > 1) { if (!finger && y < s) jump(top + s); } else if (op.armed ? y < s - vh * (op.tall ? 0.16 : 0.05) : y <= 1) go0();
    }
    if (op.long && !finger && y > s + 2) jump(top + s); // a hard flick stops here too
    if (!op.armed || op.long || op.dock) rest = setTimeout(seat, 130);
  }
  function seat() {
    if (finger || fileOpen || performance.now() < op.free) return; var top = opening.offsetTop, y = window.pageYOffset - top, s = floorY() - top;
    if (op.dock) { op.dock = false; if (y < s) jump(top + s); return; } if (op.armed && !op.long) return;
    if (rail.to === 1 && (y < s || (op.long && y > s))) jump(top + s); else if (rail.to === 0 && y > 0 && y < s) jump(top);
    if (op.long && !rail.busy) stretch(false);
  }
  function settle() { // after a trip, what is in view decides
    clearTimeout(rest); if (fileOpen) return; if (performance.now() < op.free) { rest = setTimeout(settle, 120); return; }
    var y = window.pageYOffset - opening.offsetTop, s = floorY() - opening.offsetTop; lastY = y; op.dock = false; op.armed = true;
    if (rail.to === 0 && y > 3) { if (y > s + vh * 0.3) rail.set(1); else { go1(); rest = setTimeout(seat, 60); } } else if (rail.to === 1 && y <= 3) go0(); else if (op.long && !rail.busy) stretch(false); wakeLoop();
  }
  window.addEventListener('touchstart', function () { finger = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (e) { window.addEventListener(e, function (ev) { finger = !!(ev.touches && ev.touches.length); if (!finger) { clearTimeout(rest); rest = setTimeout(performance.now() < op.free ? settle : seat, op.long ? 0 : 130); } }, { passive: true }); });
  window.addEventListener('wheel', function () { op.free = 0; }, { passive: true });
  window.addEventListener('keydown', function (e) { if (!fileOpen && (e.key === 'Home' || e.key === 'End' || (e.metaKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')))) { free(900); clearTimeout(rest); rest = setTimeout(settle, 950); } });
  pan.addEventListener('pointerdown', function () { panned = narrow(); }, { passive: true });
  pan.addEventListener('touchstart', function () { panned = narrow(); }, { passive: true });

  var ride = 0;
  function rideTo(y, ms, done) {
    cancelAnimationFrame(ride); free(still ? 300 : ms + 250); if (still) { window.scrollTo(0, y); if (done) done(); return; }
    var y0 = window.pageYOffset, t0 = performance.now(), live = true, stop = function () { live = false; op.free = 0; };
    ['wheel', 'touchstart', 'keydown'].forEach(function (e) { window.addEventListener(e, stop, { passive: true, once: true }); });
    (function go(t) { if (!live) return; var u = clamp((t - t0) / ms, 0, 1); window.scrollTo(0, lerp(y0, y, glide(u))); if (u < 1) ride = requestAnimationFrame(go); else if (done) done(); })(t0);
  }
  function toFloor() {
    var then = function () { var b = $('.hold:not([hidden]),.hud-act a', hud); if (b) b.focus({ preventScroll: true }); };
    if (rail.to === 1 && !rail.busy) { jump(floorY()); then(); return; } op.then = then; go1(); jump(floorY());
  }
  $('#enter').addEventListener('click', toFloor);
  $$('a[href="#floor"]').forEach(function (l) { l.addEventListener('click', function (e) { e.preventDefault(); if (l.classList.contains('skip') || !op.seen || op.p > 0.99) { free(300); rail.set(1); jump(floorY()); clearTimeout(rest); rest = setTimeout(settle, 350); wakeLoop(); } else toFloor(); }); });
  $$('a[href="#top"]').forEach(function (l) { l.addEventListener('click', function (e) { e.preventDefault(); free(300); clearTimeout(rest); rest = setTimeout(settle, 350); if (op.seen) go0(); else { stretch(false); rail.set(0); } jump(opening.offsetTop); wakeLoop(); }); });
  $$('a[href^="#"]:not([href="#floor"]):not([href="#top"])').forEach(function (l) { l.addEventListener('click', function () { free(400); clearTimeout(rest); rest = setTimeout(settle, 450); }); });

  /* ---------- soft-edged sprites cut from a plate by a floor-plan shape ---------- */
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, h = [];
    [pts, pts.slice().reverse()].forEach(function (side) { var s = h.length; side.forEach(function (p) { while (h.length >= s + 2 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); });
    return h;
  }
  function prism(x0, x1, z0, z1, back, front) { return hull([P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1), P(x0, back, z0), P(x1, back, z0), P(x0, front, z1), P(x1, front, z1)]); }
  function roomShape(id) { var r = D.rooms.filter(function (q) { return q.id === id; })[0], b = r.z < 5; return prism(r.x + 0.1, r.x + r.w - 0.1, r.z + 0.05, r.z + r.d - 0.1, b ? 2.45 : 1.5, 1.1); }
  function sprite(img, polys, feather) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    polys.forEach(function (p) { p.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); });
    var f = feather, X = Math.max(0, Math.floor(x0 - f)), Y = Math.max(0, Math.floor(y0 - f)), W = Math.min(LW, Math.ceil(x1 + f)) - X, H = Math.min(LH, Math.ceil(y1 + f)) - Y;
    var k = Math.max(4, f / 2.6), s = doc.createElement('canvas'); s.width = Math.ceil(W / k); s.height = Math.ceil(H / k);
    var c = s.getContext('2d'); c.scale(1 / k, 1 / k); c.fillStyle = '#000';
    polys.forEach(function (p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0] - X, q[1] - Y); }); c.closePath(); c.fill(); });
    var o = doc.createElement('canvas'); o.width = W; o.height = H; var g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, s.width * k, s.height * k);
    g.globalCompositeOperation = 'source-in'; var q = img.naturalWidth / LW; g.drawImage(img, X * q, Y * q, W * q, H * q, 0, 0, W, H);
    return { c: o, x: X, y: Y, a: 0, to: 0, wait: 0 };
  }
  function picture(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  var plates = null; function getPlates() { return plates || (plates = Promise.all([picture(B + 'm/plate.webp'), picture(B + 'm/empty.webp')])); }

  /* ---------- pause everything that loops ---------- */
  var hold = $('#hold'); if (still) hold.hidden = true;
  hold.addEventListener('click', function () { held = !held; root.classList.toggle('held', held); hold.setAttribute('aria-label', held ? 'Play motion' : 'Pause motion'); wakeLoop(); });

  /* ---------- people on the floor ---------- */
  A.forEach(function (a) {
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'mk'; b.dataset.n = a.n; b.dataset.s = a.state;
    b.style.left = (a.head[0] * 100).toFixed(2) + '%'; b.style.top = (a.head[1] * 100).toFixed(2) + '%';
    b.setAttribute('aria-label', a.name + ', ' + a.role + '. ' + STATE[a.state] + '. Open the file.'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span aria-hidden="true"><i></i>' + esc(a.name) + '<em>' + esc(a.role) + '</em></span>';
    b.addEventListener('click', function () { openFile(a.n, b, true); }); marks.appendChild(b);
  });

  /* ---------- messages: points of light between desks ---------- */
  var comets = [], rings = [], nextAt = 0, glowB = null, glowW = null, logEl = $('#log'), orbY = 1.6;
  (function () { var best = 1e9; for (var y = 0.4; y < 3; y += 0.02) { var e = Math.abs(P(D.gate.x, y, D.gate.z)[1] / LH - D.orb[1]); if (e < best) { best = e; orbY = y; } } })();
  function dab(stops) { var c = doc.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(function (s) { r.addColorStop(s[0], s[1]); }); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }
  function fxSize() { var d = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(Math.min(2200, box.w * d)); if (fx.width !== w) { fx.width = w; fx.height = Math.round(w * 9 / 16); } }
  function spot(id) { if (id === 'gate') return [D.gate.x, orbY, D.gate.z]; var a = byN[id], s = a.yaw === 0 ? 0.35 : a.yaw === 180 ? -0.1 : 0.1; return [a.x, 1.18, a.z + s]; }
  function send(from, to, label) {
    var a = spot(from), b = spot(to), d = Math.hypot(a[0] - b[0], a[2] - b[2]), h = 0.55 + d * 0.13;
    comets.push({ a: a, b: b, h: h, u: 0, v: 1 / (0.75 + d * 0.13), from: from, to: to, label: label, warm: to === 'gate' || from === 'gate' });
  }
  function along(c, u) {
    var v = 1 - u, p = [0, 0, 0], q1 = [lerp(c.a[0], c.b[0], 0.25), lerp(c.a[1], c.b[1], 0.25) + c.h * 1.33, lerp(c.a[2], c.b[2], 0.25)], q2 = [lerp(c.a[0], c.b[0], 0.75), lerp(c.a[1], c.b[1], 0.75) + c.h * 1.33, lerp(c.a[2], c.b[2], 0.75)];
    for (var i = 0; i < 3; i++) p[i] = v * v * v * c.a[i] + 3 * v * v * u * q1[i] + 3 * v * u * u * q2[i] + u * u * u * c.b[i];
    return p;
  }
  function ambient(now) {
    if (now < nextAt) return; nextAt = now + 300 + Math.random() * 460;
    var f = D.flows[Math.floor(Math.random() * D.flows.length)];
    var jobs = f[0] === 'gate' ? ['Approved', 'Approved', 'Returned with a note'] : byN[f[0]].jobs; send(f[0], f[1], jobs[Math.floor(Math.random() * jobs.length)]);
  }
  var nm = function (id) { return id === 'gate' ? 'The gate' : byN[id].name; };
  function arrive(c) {
    rings.push({ p: c.to === 'gate' ? [D.gate.x, 0, D.gate.z] : [byN[c.to].x, 0, byN[c.to].z + 0.2], a: 1, warm: c.warm, big: c.to === 'gate' });
    var li = doc.createElement('li'); li.innerHTML = '<b>' + esc(nm(c.from)) + '</b> to <b>' + esc(c.to === 'gate' ? 'the gate' : nm(c.to)) + '</b>: ' + esc(c.label);
    logEl.insertBefore(li, logEl.firstChild); while (logEl.children.length > 4) logEl.removeChild(logEl.lastChild);
  }
  function stepFx(now, dt) {
    if (!glowB) { glowB = dab([[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(214,224,255,.95)'], [0.34, 'rgba(112,140,255,.42)'], [1, 'rgba(79,109,255,0)']]); glowW = dab([[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,243,220,.95)'], [0.34, 'rgba(255,214,150,.42)'], [1, 'rgba(255,200,130,0)']]); }
    var g = fx.getContext('2d'), k = fx.width / LW; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, LW, LH); g.globalCompositeOperation = 'lighter';
    ambient(now);
    var op2 = P(D.gate.x, orbY, D.gate.z), pulse = 0.2 + 0.08 * Math.sin(now / 900); g.globalAlpha = pulse; g.drawImage(glowW, op2[0] - 120, op2[1] - 120, 240, 240);
    rings = rings.filter(function (r) {
      r.a -= dt * 1.15; if (r.a <= 0) return false;
      var rad = (r.big ? 1.9 : 1.15) * (1 - r.a) + 0.25; g.beginPath();
      for (var i = 0; i <= 36; i++) { var t = i / 36 * 6.2832, q = P(r.p[0] + Math.cos(t) * rad, 0.03, r.p[2] + Math.sin(t) * rad); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }
      g.globalAlpha = r.a * 0.85; g.strokeStyle = r.warm ? '#ffe2b0' : '#93a5ff'; g.lineWidth = 1.6; g.stroke(); return true;
    });
    comets = comets.filter(function (c) {
      c.u += c.v * dt; if (c.u >= 1) { arrive(c); return false; }
      var img = c.warm ? glowW : glowB, e = soft(c.u);
      for (var i = 22; i >= 0; i--) {
        var u = e - i * 0.0125; if (u < 0) continue; var w = along(c, u), s = P(w[0], w[1], w[2]), t = 1 - i / 23, r = (i ? 3 + 10 * t * t : 25);
        g.globalAlpha = i ? 0.5 * t * t : 1; g.drawImage(img, s[0] - r, s[1] - r, r * 2, r * 2);
        if (!i) { var f = P(w[0], 0.02, w[2]); g.globalAlpha = 0.2; g.save(); g.translate(f[0], f[1]); g.scale(1, 0.5); g.drawImage(img, -44, -44, 88, 88); g.restore(); }
      }
      return true;
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  /* ---------- how we build yours: lights, then back out to the city ---------- */
  var bd = { p: 0, seen: false, near: false, set: [], base: null, full: null, all: 0, on: -1 };
  var STAGE = { w1: 1, w2: 1, w3: 2, w4: 2, w5: 2, w6: 2, w7: 3, w8: 3 };
  function makeLights() {
    if (bd.asked) return; bd.asked = true;
    getPlates().then(function (p) { bd.full = p[0]; bd.base = p[1]; bd.set = D.rooms.map(function (r, i) { var s = sprite(p[0], [roomShape(r.id)], 24); s.at = STAGE[r.id]; s.i = i; return s; }); lights.width = LW; lights.height = LH; bd.dirty = true; wakeLoop(); }).catch(function () {});
  }
  function stepBuild(now, dt) {
    if (bd.near && !bd.asked) { makeLights(); film1(rail2.out).catch(function () {}); } if (!bd.seen) { pause(towerVid2); return false; }
    var t = ramp(bd.p, 0.02, 0.62) * 4, on = bd.p < 0.005 ? 0 : clamp(Math.floor(t), 0, 3), busy = false;
    if (narrow()) { // on a phone all four stages stand on one screen and light up by themselves, one after the other
      if (!bd.t0 && bd.top < vh * 0.45) bd.t0 = now; on = still ? 3 : bd.t0 ? clamp(Math.floor((now - bd.t0) / 750), 0, 3) : 0; busy = !!bd.t0 && on < 3;
    }
    if (on !== bd.on) { bd.on = on; stepEls.forEach(function (li, i) { li.classList.toggle('on', i <= on); li.classList.toggle('past', i < on); }); bd.set.forEach(function (s) { s.wait = s.at <= on && s.a < 0.1 ? (s.i % 4) * 0.22 : 0; }); }
    bd.set.forEach(function (s) {
      var to = s.at <= on ? 1 : 0; if (s.wait > 0) { s.wait -= dt; busy = true; return; }
      if (s.a !== to) { s.a = still ? to : clamp(s.a + (to ? 1.5 : -2.4) * dt, 0, 1); busy = true; bd.dirty = true; }
    });
    var all = on === 3 && bd.set.length && bd.set.every(function (s) { return s.a > 0.98; }) ? 1 : 0;
    if (bd.all !== all) { bd.all = still ? all : clamp(bd.all + (all ? 1 : -3) * dt, 0, 1); busy = true; bd.dirty = true; }
    if (bd.dirty && bd.base) {
      var c = lights.getContext('2d'); c.globalAlpha = 1; c.drawImage(bd.base, 0, 0, LW, LH);
      bd.set.forEach(function (s) { if (s.a <= 0) return; var fl = s.a < 0.6 && !still ? (Math.sin(now / 23 + s.i * 9) > 0.1 ? 1 : 0.45) : 1; c.globalAlpha = s.a * fl; c.drawImage(s.c, s.x, s.y); });
      if (bd.all > 0) { c.globalAlpha = bd.all; c.drawImage(bd.full, 0, 0, LW, LH); } c.globalAlpha = 1; bd.dirty = false;
    }
    return stepOut(dt) || busy;
  }

  // the way back out to the city: the same film, the other way
  rail2.before = function (g, go) { if (g || lite || !narrow() || !bd.side) go(); else bd.go = go; };
  function stepOut(dt) {
    var slim = narrow(), here = bd.p > (slim ? 0.62 : 0.78) ? 0 : bd.p < (slim ? 0.56 : 0.75) ? 1 : rail2.to;
    if (bd.first === undefined) { bd.first = 1; bd.under = here; rail2.set(here); } else rail2.want(here);
    var busy = rail2.step(dt), k = rail2.k; if (rail2.v && performance.now() - rail2.since > 300) bd.under = rail2.g;
    if (rail2.slide) { if (!bd.sliding) { bd.sliding = true; rail2.clear(); } bd.under = k > 0.5 ? 1 : 0; cam2.style.opacity = soft(Math.abs(k - 0.5) * 2).toFixed(3); }
    if (!rail2.busy) { bd.under = rail2.to; if (bd.sliding) { bd.sliding = false; cam2.style.opacity = ''; } if (bd.film) { bd.film = false; rail2.clear(); } } else bd.film = true;
    var side = 1 - soft(ramp(bd.p, 0.66, 0.74)), words = side;
    if (slim) { // the stages step aside by themselves, the office grows to the full screen, and only then the camera leaves
      var to = rail2.to === 1 && !rail2.busy ? 1 : 0; bd.side = bd.side === undefined || still ? to : clamp(bd.side + clamp(to - bd.side, -dt / 0.8, dt / 0.9), 0, 1);
      if (bd.go && bd.side <= 0) { var go = bd.go; bd.go = null; go(); } side = soft(bd.side); words = ramp(bd.side, 0.45, 1); busy = busy || bd.side !== to;
    }
    stepsBox.style.opacity = words.toFixed(3); stepsBox.style.visibility = words < 0.02 ? 'hidden' : 'visible'; veil2.style.opacity = (slim ? clamp(side * 12, 0, 1) : side).toFixed(3);
    towerStill2.style.visibility = bd.under ? 'hidden' : 'visible'; if (!bd.under && !rail2.busy && !doc.hidden && !held) play(towerVid2); else { pause(towerVid2); towerVid2.classList.remove('on'); }
    var fin = ramp(k, 0.2, 0.03); end.style.opacity = fin.toFixed(3); end.style.visibility = fin < 0.02 ? 'hidden' : 'visible'; end.style.translate = still ? '' : '0 ' + ((1 - fin) * 30).toFixed(1) + 'px';
    veil3.style.opacity = soft(ramp(k, 0.42, 0)).toFixed(3);
    var z = 1, x, y = -(box.h - vh) * 0.5;
    if (op.tall) x = vw / 2 - (bd.under ? FLY.to : FLY.from) * box.w; else x = -(box.w - vw) * lerp(slim ? 0.62 : 0.3, 0.5, soft(k)) + (slim ? 0 : side * vw * 0.16);
    if (slim && side > 0) { // the whole floor, small, above the four stages
      var room = Math.max(110, bd.cut - 24), s = Math.max(vw / box.w, room / box.h); z = lerp(1, s, side);
      x = lerp(x, clamp(vw / 2 - 0.54 * box.w * s, vw - box.w * s, 0), side); y = lerp(y, 40 + (room - box.h * s) / 2, side);
      veil2.style.setProperty('--cut', lerp(Math.max(vh - y - box.h * z, 0) + 16, vh - bd.cut, ramp(side, 0.7, 1)).toFixed(1) + 'px'); // the dark below follows the lower edge of the picture
    }
    cam2.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + z.toFixed(4) + ')';
    return busy;
  }

  /* ---------- one loop for everything that moves ---------- */
  var looping = false, last = 0;
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!op.seen && rail.busy) { rail.set(rail.to); stepOpening(dt); }
    var a = op.seen ? stepOpening(dt) : (pause(towerVid), pause(officeVid), false), c = stepBuild(now, dt);
    var fxOn = op.seen && op.landed && !still && !held && !doc.hidden && !(fileOpen && !focus); if (fxOn) stepFx(now, dt);
    if (a || c || fxOn) requestAnimationFrame(tick); else looping = false;
  }
  function wakeLoop() { if (looping) return; looping = true; last = performance.now(); requestAnimationFrame(tick); }
  window.addEventListener('scroll', function () { readScroll(); steer(); wakeLoop(); }, { passive: true });
  window.addEventListener('resize', function () { // the office sits lower on a taller window: keep the visitor in it
    var was = vh, y = window.pageYOffset - opening.offsetTop, inside = rail.to === 1 && y > 3 && y < was * 1.4; layout();
    if (inside && vh !== was) { free(250); jump(floorY()); clearTimeout(rest); rest = setTimeout(settle, 300); } readScroll(); wakeLoop();
  });
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) wakeLoop(); });

  /* ---------- the run ---------- */
  var run = $('#run'), shots = {}, cap = $('#cap'), capSub = $('#cap-sub'), capBox = $('.cap'), runBtn = $('#run-btn'), gateAct = $('#gate-act'), ticks = $$('#ticks button');
  $$('#shots figure').forEach(function (f) { shots[f.dataset.shot] = { el: f, v: $('video', f) }; });
  var STEPS = [null,
    { shot: 'spark', line: 'A founder queues the task.', sub: 'Step 1 of 5' },
    { shot: 'ruby', line: 'Ruby drafts the scope.', sub: 'Step 2 of 5. Ruby is the solution architect.' },
    { shot: 'arta', line: 'Arta audits the draft.', sub: 'Step 3 of 5. Arta runs audit and evals.' },
    { shot: 'gate', line: 'The draft waits for a founder.', sub: 'Step 4 of 5. Your move. Nothing is filed until you decide.' },
    { shot: 'besa', line: 'Besa files the approved note.', sub: 'Step 5 of 5. Besa is the tracker clerk.' }];
  var R = { step: 0, playing: false, done: false, started: false, timer: 0, begun: 0, len: 4 };
  function say(line, sub) { cap.textContent = line; capSub.textContent = sub; capBox.classList.remove('swap'); void capBox.offsetWidth; capBox.classList.add('swap'); }
  function label() { runBtn.hidden = R.step === 4 && !R.done; runBtn.textContent = R.done ? 'Run it again' : lite ? (R.step ? 'Next step' : 'Start') : R.playing ? 'Pause' : 'Play'; gateAct.hidden = !(R.step === 4 && !R.done); }
  function show(name) { Object.keys(shots).forEach(function (k) { var on = k === name; shots[k].el.classList.toggle('on', on); if (!on) { var v = shots[k].v; setTimeout(function () { if (!shots[k].el.classList.contains('on')) pause(v); }, 750); } }); }
  function mark(p) { ticks.forEach(function (b, i) { var n = i + 1; b.style.setProperty('--p', n < R.step || R.done ? 1 : n === R.step ? p : 0); if (n === R.step && !R.done) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
  function go(n) {
    var s = STEPS[n]; R.step = n; R.done = false; R.begun = performance.now(); var sh = shots[s.shot]; sh.el.classList.remove('yes', 'no'); show(s.shot); say(s.line, s.sub);
    if (!lite) { wake(sh.v); try { sh.v.currentTime = 0; } catch (e) {} if (R.playing || n === 4) play(sh.v); if (STEPS[n + 1]) wake(shots[STEPS[n + 1].shot].v); }
    mark(n === 4 ? 1 : 0); label();
  }
  function finish(ok) {
    R.done = true; R.playing = false; clearTimeout(R.timer);
    if (ok) say('Done. Every step is on the record.', 'You approved it. This was a sample, so nothing was sent or filed.'); else say('Returned to Ruby with your note.', 'Nothing was filed. This was a sample, so nothing was sent.');
    mark(1); if (!ok) ticks[4].style.setProperty('--p', 0); label();
  }
  function poll() {
    if (!R.playing || R.done || R.step === 4 || lite) return; var v = shots[STEPS[R.step].shot].v, el = (performance.now() - R.begun) / 1000;
    var len = v.duration && isFinite(v.duration) ? v.duration : 4.6, at = v.readyState > 1 ? v.currentTime : el; if (v.readyState <= 1 && el < 4.6) at = el;
    mark(clamp(at / len, 0, 1)); if (at >= len - 0.42 || el > len + 3) { if (R.step === 5) { finish(true); return; } go(R.step + 1); if (R.step === 4) return; }
    requestAnimationFrame(poll);
  }
  function startRun() { R.started = true; R.playing = true; go(1); requestAnimationFrame(poll); }
  runBtn.addEventListener('click', function () {
    if (lite) { if (R.done || !R.step) go(1); else if (R.step === 5) finish(true); else go(R.step + 1); return; }
    if (R.done || !R.step) { startRun(); return; }
    R.playing = !R.playing; var v = shots[STEPS[R.step].shot].v; if (R.playing) { R.begun = performance.now() - v.currentTime * 1000; play(v); requestAnimationFrame(poll); } else pause(v); label();
  });
  function decide(ok) {
    if (R.step !== 4 || R.done) return; var g = shots.gate.el; g.classList.add(ok ? 'yes' : 'no'); gateAct.hidden = true; say(ok ? 'Approved.' : 'Returned.', ok ? 'One yes moves the work on.' : 'The work goes back. Nothing leaves.');
    clearTimeout(R.timer); R.timer = setTimeout(function () {
      R.playing = !lite; if (ok) { go(5); requestAnimationFrame(poll); } else { show('ruby'); if (!lite) { shots.ruby.v.currentTime = 0; play(shots.ruby.v); } finish(false); }
      runBtn.focus({ preventScroll: true });
    }, still ? 400 : ok ? 1050 : 900);
  }
  $('#approve').addEventListener('click', function () { decide(true); }); $('#orb-btn').addEventListener('click', function () { decide(true); }); $('#return').addEventListener('click', function () { decide(false); });
  ticks.forEach(function (b, i) { b.addEventListener('click', function () { R.started = true; R.playing = !lite; go(Math.min(i + 1, 4)); requestAnimationFrame(poll); }); });
  $$('[data-run]').forEach(function (l) { l.addEventListener('click', function (e) { e.preventDefault(); wake(shots.spark.v); stretch(false); free(1300); var y = run.offsetTop; if (Math.abs(y - window.pageYOffset) > vh * 1.2) window.scrollTo(0, y - (still ? 0 : vh * 0.35)); rideTo(y, 900, function () { startRun(); runBtn.focus({ preventScroll: true }); }); }); });
  show('spark'); label();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
    var on = en[0].isIntersecting && en[0].intersectionRatio > 0.55; R.in = on;
    if (on && !R.started && !lite) startRun(); else if (R.step && !R.done) { var v = shots[STEPS[R.step].shot].v; if (on && (R.playing || R.step === 4)) { play(v); R.begun = performance.now() - (v.currentTime || 0) * 1000; requestAnimationFrame(poll); } else if (!on) { pause(v); } }
  }, { threshold: [0, 0.56, 0.9] }).observe(run);

  /* ---------- the cast ---------- */
  $$('.face').forEach(function (b) { b.addEventListener('click', function () { openFile(b.dataset.n, b, false); }); });

  /* ---------- an agent's file ---------- */
  var file = $('#file'), scrim = $('#scrim'), fileOpen = false, opener = null, cur = null, queue = {};
  function seed(n) { var s = Number(n) * 7919 + 13; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function spread(total, days, r, night) {
    var w = [], sum = 0, i; for (i = 0; i < days; i++) { var day = (i + 4) % 7, off = !night && day > 4; var v = (off ? 0.12 : 0.7) + r() * 0.7; w.push(v); sum += v; }
    var raw = w.map(function (v) { return v / sum * total; }), out = raw.map(Math.floor), left = total - out.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (v, k) { return [v - out[k], k]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (q) { out[q[1]]++; }); return out;
  }
  function nice(m) { var p = Math.pow(10, Math.floor(Math.log10(m))), s = [1, 2, 4, 6, 8, 10]; for (var i = 0; i < s.length; i++) if (s[i] * p >= m) return Math.max(2, s[i] * p); return 10 * p; }
  function when(d) { return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : d + ' days ago'; }
  function chartW() { return Math.round(clamp(vw - 57, 240, 583)); }
  function bars(vals, what) {
    var W = chartW(), H = 168, L = 34, B = 24, top = nice(Math.max.apply(0, vals)), n = vals.length, bw = (W - L) / n, y = function (v) { return 8 + (H - B - 8) * (1 - v / top); }, s = '';
    [0, top / 2, top].forEach(function (t) { s += '<line class="gr" x1="' + L + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + t + '</text>'; });
    vals.forEach(function (v, i) { var x = L + i * bw + 2, w = Math.min(14, bw - 3), h = y(0) - y(v), r = Math.min(4, h); if (v) s += '<path class="bar" data-i="' + i + '" d="M' + x.toFixed(1) + ' ' + y(0) + 'V' + (y(v) + r).toFixed(1) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (w - 2 * r).toFixed(1) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + y(0) + 'z"/>'; s += '<rect class="hit" data-i="' + i + '" data-x="' + ((x + w / 2) / W * 100).toFixed(2) + '" data-t="' + when(n - 1 - i) + ': ' + v + '" x="' + (L + i * bw).toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + (H - B) + '"/>'; });
    s += '<text class="ax" x="' + L + '" y="' + (H - 5) + '">30 days ago</text><text class="ax" x="' + W + '" y="' + (H - 5) + '" text-anchor="end">Today</text>';
    return '<div class="ch"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sample chart. ' + esc(what) + ', last 30 days. Highest ' + Math.max.apply(0, vals) + ', total ' + vals.reduce(function (a, b) { return a + b; }, 0) + '.">' + s + '</svg><div class="tip"></div></div>';
  }
  function line(vals, unit, what) {
    var W = chartW(), H = 150, L = 34, B = 24, top = nice(Math.max.apply(0, vals) * 1.05), n = vals.length, x = function (i) { return L + 6 + i * (W - L - 12) / (n - 1); }, y = function (v) { return 8 + (H - B - 8) * (1 - v / top); }, s = '', d = '';
    [0, top / 2, top].forEach(function (t) { s += '<line class="gr" x1="' + L + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + t + '</text>'; });
    vals.forEach(function (v, i) { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }); s += '<path class="ar" d="' + d + 'L' + x(n - 1).toFixed(1) + ' ' + y(0) + 'L' + x(0).toFixed(1) + ' ' + y(0) + 'z"/><path class="ln" d="' + d + '"/><circle class="pt" cx="' + x(n - 1).toFixed(1) + '" cy="' + y(vals[n - 1]).toFixed(1) + '" r="5"/>';
    vals.forEach(function (v, i) { s += '<rect class="hit" data-x="' + (x(i) / W * 100).toFixed(2) + '" data-t="' + when(n - 1 - i) + ': ' + v + ' ' + unit + '" x="' + (x(i) - (W - L) / n / 2).toFixed(1) + '" y="0" width="' + ((W - L) / n).toFixed(1) + '" height="' + (H - B) + '"/>'; });
    s += '<text class="ax" x="' + L + '" y="' + (H - 5) + '">14 days ago</text><text class="ax" x="' + W + '" y="' + (H - 5) + '" text-anchor="end">Today</text>';
    return '<div class="ch"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sample chart. ' + esc(what) + ', last 14 days. Latest ' + vals[n - 1] + ' ' + unit + '.">' + s + '</svg><div class="tip"></div></div>';
  }
  function metrics(a) {
    var K = a.kpi, r = seed(a.n), out = '', ci = K.c || 0, total = Number(K.k[ci][1].replace(/[^\d.]/g, '')), per = K.k[ci][0];
    var first = 0; K.k.forEach(function (q) { if (/first time|founder/i.test(q[0]) && /%/.test(q[1])) first = parseInt(q[1], 10); }); if (!first) first = 90 + Math.round(r() * 7);
    var ret = Math.max(1, Math.round((100 - first) * 0.8)), wd = 100 - first - ret, unit = K.mins < 1 ? 's' : 'min', base = K.mins < 1 ? K.mins * 60 : K.mins;
    var run14 = []; for (var i = 0; i < 14; i++) run14.push(Math.max(1, Math.round(base * (1.18 - i * 0.018 + (r() - 0.5) * 0.36)))); run14[13] = Math.round(base);
    out += '<section><h3>Last 30 days <small>Sample figures</small></h3><div class="kpis">' + K.k.map(function (q) { return '<div><b>' + esc(q[1]) + '</b><span>' + esc(q[0]) + '</span></div>'; }).join('') + '</div></section>';
    out += '<section><h3>' + esc(per) + ' per day</h3>' + bars(spread(total, 30, r, K.night), per + ' per day') + '</section>';
    out += '<section><h3>Time per job, in ' + (unit === 's' ? 'seconds' : 'minutes') + '</h3>' + line(run14, unit, 'Time per job') + '</section>';
    out += '<section><h3>What happened at the gate</h3><div class="split">' + [['Approved first time', first], ['Approved after a return', ret], ['Withdrawn', wd]].map(function (q) { return '<div><span>' + q[0] + '</span><i style="width:' + q[1] + '%"></i><b>' + q[1] + '%</b></div>'; }).join('') + '</div></section>';
    var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], parts = K.night ? [1, 0.35, 0.18, 0.4] : [0.08, 0.95, 0.8, 0.25], best = 0, bt = '', cells = '';
    days.forEach(function (d, i) { cells += '<b>' + d + '</b>'; parts.forEach(function (p, j) { var v = clamp(p * (K.night ? 1 : i > 4 ? 0.12 : 1) * (0.72 + r() * 0.4), 0.05, 1); if (v > best) { best = v; bt = d + ' ' + ['night', 'morning', 'afternoon', 'evening'][j]; } cells += '<i style="opacity:' + v.toFixed(2) + '"></i>'; }); });
    out += '<section><h3>When it works</h3><div class="heat" role="img" aria-label="Sample activity by day and part of day. Busiest: ' + bt + '."><b></b><b>Night</b><b>Morning</b><b>Afternoon</b><b>Evening</b>' + cells + '</div></section>';
    return out;
  }
  function render(n) {
    var a = byN[n], q = queue[n] || [], i = A.indexOf(a); cur = a;
    var h = '<div class="head"><img src="' + B + 'm/p/' + n + '.webp" alt=""><div class="top"><span style="display:flex;gap:8px"><button type="button" class="icon" data-go="-1" aria-label="Previous: ' + esc(A[(i + 23) % 24].name) + '">Back</button><button type="button" class="icon" data-go="1" aria-label="Next: ' + esc(A[(i + 1) % 24].name) + '">Next</button></span><button type="button" class="icon" data-close>Close</button></div><div class="who"><h2 id="file-name">' + esc(a.name) + '</h2><p>' + esc(a.role) + '</p></div></div><div class="body">';
    h += '<section><p class="state" data-s="' + a.state + '"><i></i>' + STATE[a.state] + '<small>Sample data</small></p><p class="now">' + esc(a.doing) + '</p></section>';
    h += metrics(a);
    h += '<section><h3>In the queue</h3><ul class="plain" id="queue">' + a.jobs.slice(0, 3).concat(q).map(function (t, k) { return '<li>' + esc(t) + (k > 2 ? ' <span style="color:var(--mist)">queued by you, demo only</span>' : '') + '</li>'; }).join('') + '</ul></section>';
    h += '<section><h3><label for="give">Give ' + esc(a.name) + ' a task</label></h3><form class="give"><input id="give" maxlength="90" autocomplete="off" placeholder="Type a task"><button class="btn light" type="submit">Queue</button></form><p class="muted" role="status" id="give-note">Demo only. Nothing is sent or saved.</p></section>';
    var r = seed(n * 3 + 1); h += '<section><h3>Recently finished</h3><ul class="plain done">' + [0, 1, 2, 3].map(function (k) { return '<li>' + esc(a.jobs[(k + 1) % a.jobs.length]) + '<span>' + (r() < 0.82 ? 'Approved first time' : 'Approved after a return') + ', ' + when(k + 1).toLowerCase() + '</span></li>'; }).join('') + '</ul></section>';
    file.innerHTML = h + '</div>'; file.scrollTop = 0;
    $$('.ch', file).forEach(function (c) { var tip = $('.tip', c); $$('.hit', c).forEach(function (t) { t.addEventListener('pointerenter', function () { tip.textContent = t.dataset.t; tip.style.left = clamp(Number(t.dataset.x), 12, 88) + '%'; tip.classList.add('on'); $$('.bar', c).forEach(function (b) { b.classList.toggle('hot', b.dataset.i === t.dataset.i); }); }); }); c.addEventListener('pointerleave', function () { tip.classList.remove('on'); $$('.bar.hot', c).forEach(function (b) { b.classList.remove('hot'); }); }); });
  }
  function zoomTo(a) {
    $$('.mk').forEach(function (b) { b.setAttribute('aria-expanded', String(!!a && b.dataset.n === a.n)); });
    focus = a; film.classList.toggle('zoom', !!a); cam.style.transition = still ? 'none' : 'transform 1.35s var(--cine)'; place();
    if (!a) setTimeout(function () { if (!focus) cam.style.transition = 'none'; }, 1400);
  }
  function openFile(n, from, fromFloor) {
    opener = from; fileOpen = true; render(n); scrim.hidden = false; file.hidden = false; root.style.overflow = 'hidden'; doc.body.style.paddingRight = (window.innerWidth - vw) + 'px';
    if (fromFloor && !narrow()) zoomTo(byN[n]); $('[data-close]', file).focus({ preventScroll: true });
  }
  function closeFile() {
    if (!fileOpen) return; fileOpen = false; file.hidden = true; scrim.hidden = true; root.style.overflow = ''; doc.body.style.paddingRight = '';
    if (focus) zoomTo(null); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); wakeLoop();
  }
  scrim.addEventListener('click', closeFile);
  file.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return; if (t.hasAttribute('data-close')) { closeFile(); return; }
    if (t.dataset.go) { var i = (A.indexOf(cur) + Number(t.dataset.go) + 24) % 24, d = t.dataset.go; render(A[i].n); if (focus) zoomTo(A[i]); $('[data-go="' + d + '"]', file).focus({ preventScroll: true }); }
  });
  file.addEventListener('submit', function (e) {
    e.preventDefault(); var f = $('#give', file), t = f.value.trim(); if (!t) { $('#give-note', file).textContent = 'Type a task first.'; f.focus(); return; }
    (queue[cur.n] = queue[cur.n] || []).push(t); var li = doc.createElement('li'); li.textContent = t + ' '; var s = doc.createElement('span'); s.style.color = 'var(--mist)'; s.textContent = 'queued by you, demo only'; li.appendChild(s); $('#queue', file).appendChild(li); f.value = '';
    $('#give-note', file).textContent = 'Added to ' + cur.name + '’s sample queue. Demo only: nothing was sent.';
  });
  doc.addEventListener('keydown', function (e) {
    if (!fileOpen) return; if (e.key === 'Escape') { e.preventDefault(); closeFile(); return; }
    if (e.key === 'Tab') { var f = $$('button,input', file).filter(function (x) { return x.offsetParent; }), a = f[0], z = f[f.length - 1]; if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); } else if (!file.contains(doc.activeElement)) { e.preventDefault(); a.focus(); } }
  });

  /* ---------- a new version reloads the page: keep the demo queue and what was being typed ---------- */
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot && hot.ready) {
    hot.snapshot(function () { var g = $('#give', file); return { q: queue, n: fileOpen && cur ? cur.n : '', t: g ? g.value : '' }; });
    hot.ready(function (d) { if (!d) return; if (d.q) queue = d.q; if (d.n && byN[d.n]) { openFile(d.n, $('.face[data-n="' + d.n + '"]'), false); var g = $('#give', file); if (g && d.t) g.value = d.t; } });
  }

  /* ---------- menu marks the scene in view ---------- */
  var links = $$('.bar nav a'); if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (!x.isIntersecting) return; var id = x.target.id === 'opening' ? 'floor' : x.target.id; links.forEach(function (l) { if (l.getAttribute('href') === '#' + id) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); }); }, { rootMargin: '-45% 0px -50% 0px' }); ['opening', 'run', 'cast', 'record', 'build'].forEach(function (id) { io.observe(doc.getElementById(id)); }); }

  lastY = window.pageYOffset; layout(); readScroll(); wakeLoop(); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layout);
  window.NXFILM = { op: op, bd: bd, rail: rail, rail2: rail2, run: R, open: openFile, close: closeFile };
})();
