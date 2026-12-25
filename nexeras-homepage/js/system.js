// "Sold: 24 chairs, to ___." One entry, and customer, order, stock, purchasing, invoice and the month all follow.
// The sums are real; the company and its figures are a sample.
const PRICE = 85, STOCK = 62, LINE = 40, BOARDS = 3, VAT = .20, MONTH = 18450;
const money = n => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), whole = n => Math.round(n).toLocaleString('en-GB');

export function system({ $, $$, company, calm, wait, deck }) {
  const form = $('#sale'), fQ = $('#fQty'), fC = $('#fCust'), btn = $('#sell'), box = $('#slips'), ask = $('#sysAsk'), slip = Object.fromEntries($$('.slip').map(s => [s.dataset.k, s])), f = Object.fromEntries($$('[data-f]', box).map(e => [e.dataset.f, e]));
  const now = new Date(), due = new Date(+now + 21 * 864e5), month = now.toLocaleDateString('en-GB', { month: 'long' }), day = due.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); let run = 0, own = false, shown = { qty: 0, net: 0 };
  slip.mon.querySelector('h3').textContent = `${month}, sold`;
  f.dots.innerHTML = '<i></i>'.repeat(STOCK); const dots = [...f.dots.children], track = [...f.track.children], bar = f.bars.lastElementChild;
  const stage = n => track.forEach((e, i) => { e.classList.toggle('on', i < n); e.classList.toggle('at', i === n); }); stage(1);
  const size = i => { if (CSS.supports('field-sizing', 'content')) return; i.style.width = Math.max(1.4, i.value.length * .5) + 'em'; }; [fQ, fC].forEach(size);
  const num = () => Math.max(1, Math.min(999, parseInt(fQ.value.replace(/\D/g, ''), 10) || 24));

  function count(e, a, b, show, ms = 700) { if (calm) { e.textContent = show(b); return; } const t0 = performance.now(); (function tick(t) { const k = Math.max(0, Math.min(1, (t - t0) / ms)), q = 1 - (1 - k) ** 3; e.textContent = show(a + (b - a) * q); if (k < 1) requestAnimationFrame(tick); })(t0); }
  // what each slip does when the entry reaches it
  const land = {
    cust(o) { f.cust.textContent = o.cust; stage(2); f.next.textContent = `Won today. Ring them after delivery on ${due.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`; },
    ord(o) { count(f.qty, shown.qty, o.qty, whole, 500); f.deliver.textContent = `Confirmed. Deliver ${day}.`; },
    stk(o) { const left = Math.max(0, STOCK - o.qty); dots.forEach((d, i) => { const gone = i >= left; if (gone && !d.classList.contains('out')) { d.classList.add('go'); setTimeout(() => { d.classList.remove('go'); d.classList.add('out'); }, calm ? 0 : 420 + (STOCK - i) * 14); } else if (!gone) d.classList.remove('out', 'go'); }); count(f.left, shown.left ?? STOCK, left, whole, 600); f.min.textContent = o.qty > STOCK ? `${o.qty - STOCK} still to make.` : left < LINE ? `Below ${LINE}, so it reorders.` : `Reorder below ${LINE}.`; shown.left = left; },
    buy(o) { const left = STOCK - o.qty; if (left < LINE) { f.buy.textContent = `${whole(o.qty * BOARDS)} oak boards`; f.buyN.textContent = 'Drafted, and waiting for your yes.'; f.ok.hidden = false; f.ok.classList.add('wait'); } else { f.buy.textContent = 'Nothing to buy'; f.buyN.textContent = 'Stock stays above the line.'; f.ok.hidden = true; } },
    inv(o) { f.iq.textContent = `${o.qty} × ${money(PRICE)}`; count(f.net, shown.net, o.net, money); count(f.vat, shown.net * VAT, o.net * VAT, money); count(f.tot, shown.net * (1 + VAT), o.net * (1 + VAT), money); },
    mon(o) { count(f.mon, MONTH + shown.net, MONTH + o.net, whole, 900); bar.style.setProperty('--h', Math.min(1, .40 + o.net / 7500).toFixed(3)); shown.net = o.net; shown.qty = o.qty; }
  };
  const goal = { cust: () => f.cust, ord: () => f.qty, stk: () => f.dots, buy: () => f.buy, inv: () => f.tot, mon: () => f.mon };
  const seen = e => { const b = e.getBoundingClientRect(); return b.bottom > 40 && b.top < innerHeight - 40; };
  const visible = e => seen(e) ? Promise.resolve() : new Promise(r => { const io = new IntersectionObserver(q => { if (q[0].isIntersecting) { io.disconnect(); r(); } }, { threshold: .4 }); io.observe(e); });

  // the typed words themselves travel to where they are needed
  async function fly(from, to, text) {
    if (calm || !seen(from)) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), s = parseFloat(getComputedStyle(from).fontSize), s2 = Math.min(s, parseFloat(getComputedStyle(to).fontSize)); const e = Object.assign(document.createElement('span'), { className: 'fly', textContent: text }); e.style.fontSize = s + 'px'; e.style.transformOrigin = '0 0'; document.body.append(e);
    const x0 = a.left, y0 = a.top, x1 = b.left, y1 = b.top, k = s2 / s, mid = [(x0 + x1) / 2 + (x1 - x0) * .12, Math.min(y0, y1) + (y1 - y0) * .35];
    await e.animate([{ transform: `translate(${x0}px,${y0}px)`, opacity: 1 }, { transform: `translate(${mid[0]}px,${mid[1]}px) scale(${(1 + k) / 2})`, opacity: 1, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(${k})`, opacity: .15 }], { duration: 620, easing: 'cubic-bezier(.55,0,.25,1)' }).finished; e.remove();
  }
  async function enter() {
    const id = ++run, o = { qty: num(), cust: fC.value.trim() || 'Dritare' }; o.net = o.qty * PRICE; fQ.value = o.qty; fC.value = o.cust; [fQ, fC].forEach(size); btn.classList.remove('wait'); btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 800); ask.textContent = 'One entry, going where it is needed.';
    const what = { cust: [fC, o.cust], ord: [fQ, String(o.qty)], stk: [fQ, String(o.qty)], buy: [fQ, String(o.qty)], inv: [fQ, String(o.qty)], mon: [fQ, String(o.qty)] };
    const all = ['cust', 'ord', 'inv', 'stk', 'buy', 'mon'].map(async (k, i) => { await wait(i * 260); if (id !== run) return; await visible(slip[k]); if (id !== run) return; await fly(what[k][0], goal[k](), what[k][1]); if (id !== run) return; land[k](o); slip[k].classList.remove('lit'); void slip[k].offsetWidth; slip[k].classList.add('lit'); });
    await Promise.all(all); if (id === run) ask.textContent = 'Typed once. Change the number and it all follows.';
  }
  form.addEventListener('submit', e => { e.preventDefault(); if (document.activeElement !== btn) document.activeElement.blur(); const t = form.getBoundingClientRect().top - 76, need = box.getBoundingClientRect().bottom > innerHeight && t > 40; if (need) form.closest('.in').scrollBy({ top: t, behavior: calm ? 'auto' : 'smooth' }); setTimeout(enter, need && !calm ? 520 : 0); });
  f.ok.addEventListener('click', () => { f.ok.classList.remove('wait'); f.ok.classList.add('hit'); f.buyN.textContent = 'Approved by you, and sent to the supplier.'; setTimeout(() => { f.ok.hidden = true; f.ok.classList.remove('hit'); }, 700); });
  for (const i of [fQ, fC]) i.addEventListener('input', () => { own = true; size(i); btn.classList.add('wait'); });
  company.addEventListener('change', () => { fC.value = company.name; size(fC); f.cust.textContent = company.name; btn.classList.add('wait'); });
  // the first time the page is opened it shows once, by itself, what one entry does. After that it is the visitor's
  const page = form.closest('.page'), first = async () => { btn.classList.add('wait'); await wait(900); if (run || own || form.contains(document.activeElement)) return; await enter(); btn.classList.add('wait'); };
  if (deck.pages[deck.cur] === page) first(); else page.addEventListener('arrive', first, { once: true });
}
