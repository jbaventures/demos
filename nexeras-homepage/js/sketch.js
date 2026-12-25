// "We are ___, a ___ in ___." The visitor finishes the sentence and a small, real website is built from it,
// out of HTML, in the window below: three looks, three languages, any width.

// town names in German, Albanian and Macedonian, where they differ
const TOWNS = { skopje: ['Skopje', 'Shkup', 'Скопје'], lisbon: ['Lissabon', 'Lisbonë', 'Лисабон'], vienna: ['Wien', 'Vjenë', 'Виена'], copenhagen: ['Kopenhagen', 'Kopenhagë', 'Копенхаген'], dubai: ['Dubai', 'Dubai', 'Дубаи'], london: ['London', 'Londër', 'Лондон'], milan: ['Mailand', 'Milano', 'Милано'], zurich: ['Zürich', 'Cyrih', 'Цирих'], munich: ['München', 'Mynih', 'Минхен'], berlin: ['Berlin', 'Berlin', 'Берлин'], paris: ['Paris', 'Paris', 'Париз'], rome: ['Rom', 'Romë', 'Рим'], amsterdam: ['Amsterdam', 'Amsterdam', 'Амстердам'], istanbul: ['Istanbul', 'Stamboll', 'Истанбул'], athens: ['Athen', 'Athinë', 'Атина'], belgrade: ['Belgrad', 'Beograd', 'Белград'], sofia: ['Sofia', 'Sofje', 'Софија'], ohrid: ['Ohrid', 'Ohër', 'Охрид'], bitola: ['Bitola', 'Manastir', 'Битола'], tetovo: ['Tetovo', 'Tetovë', 'Тетово'], prishtina: ['Pristina', 'Prishtinë', 'Приштина'], pristina: ['Pristina', 'Prishtinë', 'Приштина'], tirana: ['Tirana', 'Tiranë', 'Тирана'] };
const LANGS = ['en', 'de', 'sq', 'mk'];

// Sample words, one set per trade. {t} is the town.
const T = {
  restaurant: { name: 'Dritare', town: 'Skopje', veil: 'rgba(232,160,126,.86)', band: '60% 82%', ink: '#34130A', soft: '#F8EADB', acc: '#A83A14', deep: '#2A0F08', pos: '78% 100%', alt: 'A sunlit table with lemons against a terracotta wall',
    en: { nav: ['Menu', 'Wine', 'Find us'], h: 'Lunch by the window', p: 'Open in {t} from noon until late. The menu changes with the market.', cta: 'Book a table', done: 'Table booked', f: [['When', 'Saturday, 20:00'], ['Guests', '4']], l: ['Grilled peppers, white cheese', 'Trout, lemon, herbs', 'Lamb, slowly roasted'] },
    de: { nav: ['Karte', 'Wein', 'Anfahrt'], h: 'Mittagessen am Fenster', p: 'In {t}, von Mittag bis spät. Die Karte richtet sich nach dem Markt.', cta: 'Tisch reservieren', done: 'Tisch reserviert', f: [['Wann', 'Samstag, 20:00'], ['Gäste', '4']], l: ['Gegrillte Paprika, weißer Käse', 'Forelle, Zitrone, Kräuter', 'Lamm, langsam gebraten'] },
    sq: { nav: ['Menyja', 'Vera', 'Ku jemi'], h: 'Drekë pranë dritares', p: 'Hapur në {t}, nga mesdita deri vonë. Menyja ndryshon sipas tregut.', cta: 'Rezervo tavolinë', done: 'U rezervua', f: [['Kur', 'E shtunë, 20:00'], ['Mysafirë', '4']], l: ['Speca të pjekur, djathë i bardhë', 'Troftë, limon, erëza', 'Mish qengji, i pjekur ngadalë'] },
    mk: { nav: ['Мени', 'Вино', 'Каде сме'], h: 'Ручек до прозорецот', p: 'Отворено во {t}, од пладне до доцна. Менито се менува со пазарот.', cta: 'Резервирај маса', done: 'Резервирано', f: [['Кога', 'Сабота, 20:00'], ['Гости', '4']], l: ['Печени пиперки, бело сирење', 'Пастрмка, лимон, билки', 'Јагнешко, бавно печено'] } },
  hotel: { name: 'Ura', town: 'Lisbon', veil: 'rgba(217,176,138,.5)', band: '60% 82%', ink: '#33200F', soft: '#F3E6D6', acc: '#8A4319', deep: '#24170D', pos: '88% 60%', alt: 'A daybed beside an arch that opens onto water and mountains at sunset',
    en: { nav: ['Rooms', 'Pool', 'Breakfast'], h: 'Wake up slowly', p: 'A small hotel in {t}, with a pool, a terrace and no hurry.', cta: 'Check dates', done: 'Dates held', f: [['Arrive', 'Fri 15 January'], ['Leave', 'Sun 17 January'], ['Guests', '2']], l: ['Room with a terrace', 'Room by the water', 'Family room'] },
    de: { nav: ['Zimmer', 'Pool', 'Frühstück'], h: 'Langsam aufwachen', p: 'Ein kleines Hotel in {t}, mit Pool, Terrasse und viel Zeit.', cta: 'Termine prüfen', done: 'Termine vorgemerkt', f: [['Anreise', 'Fr., 15. Januar'], ['Abreise', 'So., 17. Januar'], ['Gäste', '2']], l: ['Zimmer mit Terrasse', 'Zimmer am Wasser', 'Familienzimmer'] },
    sq: { nav: ['Dhomat', 'Pishina', 'Mëngjesi'], h: 'Zgjohuni pa nxitim', p: 'Një hotel i vogël në {t}, me pishinë dhe tarracë.', cta: 'Shiko datat', done: 'Datat u ruajtën', f: [['Mbërritja', 'E premte, 15 janar'], ['Largimi', 'E diel, 17 janar'], ['Mysafirë', '2']], l: ['Dhomë me tarracë', 'Dhomë pranë ujit', 'Dhomë familjare'] },
    mk: { nav: ['Соби', 'Базен', 'Појадок'], h: 'Разбудете се полека', p: 'Мал хотел во {t}, со базен и тераса.', cta: 'Провери датуми', done: 'Датумите се чуваат', f: [['Доаѓање', 'Петок, 15 јануари'], ['Заминување', 'Недела, 17 јануари'], ['Гости', '2']], l: ['Соба со тераса', 'Соба крај водата', 'Семејна соба'] } },
  clinic: { name: 'Serena', town: 'Vienna', veil: 'rgba(176,208,197,.6)', band: '60% 82%', ink: '#0D2B25', soft: '#E6F0EB', acc: '#17604E', deep: '#0C2521', pos: '80% 70%', alt: 'A calm reception with a curved green wall and an oak desk',
    en: { nav: ['Treatments', 'Team', 'First visit'], h: 'Calm from the first minute', p: 'A private clinic in {t}. One team, clear plans and time to ask.', cta: 'Book a visit', done: 'Visit booked', f: [['Day', 'Monday'], ['Time', '09:30']], l: ['First visit', 'Check-up', 'Second opinion'] },
    de: { nav: ['Behandlungen', 'Team', 'Erster Besuch'], h: 'Ruhig von der ersten Minute an', p: 'Eine Privatpraxis in {t}. Ein Team, klare Pläne und Zeit für Fragen.', cta: 'Termin buchen', done: 'Termin gebucht', f: [['Tag', 'Montag'], ['Uhrzeit', '09:30']], l: ['Erster Besuch', 'Kontrolle', 'Zweite Meinung'] },
    sq: { nav: ['Trajtimet', 'Ekipi', 'Vizita e parë'], h: 'Qetësi që nga minuta e parë', p: 'Klinikë private në {t}. Një ekip, plane të qarta dhe kohë për pyetje.', cta: 'Cakto vizitë', done: 'Vizita u caktua', f: [['Dita', 'E hënë'], ['Ora', '09:30']], l: ['Vizita e parë', 'Kontroll', 'Mendim i dytë'] },
    mk: { nav: ['Третмани', 'Тим', 'Прва посета'], h: 'Мирно од првата минута', p: 'Приватна клиника во {t}. Еден тим, јасни планови и време за прашања.', cta: 'Закажи посета', done: 'Закажано', f: [['Ден', 'Понеделник'], ['Време', '09:30']], l: ['Прва посета', 'Контрола', 'Второ мислење'] } },
  furniture: { name: 'Lisi', town: 'Copenhagen', veil: 'rgba(205,213,213,.45)', band: '60% 59%', ink: '#17252E', soft: '#E4EAEC', acc: '#7A4A1C', deep: '#14212A', pos: '86% 100%', alt: 'An oak chair in low sunlight against a blue-grey wall',
    en: { nav: ['Chairs', 'Tables', 'To order'], h: 'Made once, to last', p: 'Oak furniture, built to order in {t}.', cta: 'Start an order', done: 'Order started', f: [['Piece', 'Chair no. 4'], ['Wood', 'Oak, oiled']], l: ['Chair no. 4', 'Long table', 'Low bench'] },
    de: { nav: ['Stühle', 'Tische', 'Auf Bestellung'], h: 'Einmal gebaut, für lange', p: 'Möbel aus Eiche, auf Bestellung gebaut in {t}.', cta: 'Bestellung beginnen', done: 'Bestellung begonnen', f: [['Modell', 'Stuhl Nr. 4'], ['Holz', 'Eiche, geölt']], l: ['Stuhl Nr. 4', 'Langer Tisch', 'Niedrige Bank'] },
    sq: { nav: ['Karriget', 'Tavolinat', 'Me porosi'], h: 'E bërë një herë, që të zgjasë', p: 'Mobilie lisi, me porosi, në {t}.', cta: 'Fillo porosinë', done: 'Porosia u hap', f: [['Modeli', 'Karrigia nr. 4'], ['Druri', 'Lis, me vaj']], l: ['Karrigia nr. 4', 'Tavolina e gjatë', 'Stoli i ulët'] },
    mk: { nav: ['Столови', 'Маси', 'По нарачка'], h: 'Направено еднаш, да трае', p: 'Мебел од даб, по нарачка, во {t}.', cta: 'Започни нарачка', done: 'Нарачката е отворена', f: [['Модел', 'Стол бр. 4'], ['Дрво', 'Даб, со масло']], l: ['Стол бр. 4', 'Долга маса', 'Ниска клупа'] } },
  construction: { name: 'Themeli', town: 'Dubai', veil: 'rgba(168,190,216,.45)', band: '60% 66%', ink: '#141C28', soft: '#ECE7DF', acc: '#A4410F', deep: '#111823', pos: '82% 80%', alt: 'A concrete frame and a tower crane in low evening sun',
    en: { nav: ['Projects', 'Services', 'Company'], h: 'From first pour to front door', p: 'Homes, offices and halls, built in {t} and around it.', cta: 'Ask for a quote', done: 'Request sent', f: [['Building', 'Offices'], ['Size', '2,400 m²']], l: ['Homes', 'Offices', 'Halls'] },
    de: { nav: ['Projekte', 'Leistungen', 'Firma'], h: 'Vom ersten Beton bis zur Haustür', p: 'Wohnhäuser, Büros und Hallen, in {t} und Umgebung.', cta: 'Angebot anfragen', done: 'Anfrage gesendet', f: [['Gebäude', 'Büros'], ['Größe', '2.400 m²']], l: ['Wohnhäuser', 'Büros', 'Hallen'] },
    sq: { nav: ['Projektet', 'Shërbimet', 'Kompania'], h: 'Nga betoni i parë te dera e hyrjes', p: 'Shtëpi, zyra dhe salla, në {t} dhe përreth.', cta: 'Kërko ofertë', done: 'Kërkesa u dërgua', f: [['Objekti', 'Zyra'], ['Madhësia', '2.400 m²']], l: ['Shtëpi', 'Zyra', 'Salla'] },
    mk: { nav: ['Проекти', 'Услуги', 'Компанија'], h: 'Од првиот бетон до влезната врата', p: 'Домови, канцеларии и хали, во {t} и околината.', cta: 'Побарај понуда', done: 'Барањето е пратено', f: [['Објект', 'Канцеларии'], ['Површина', '2.400 м²']], l: ['Домови', 'Канцеларии', 'Хали'] } }
};
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LINES = {
  en: n => `The building took ${n} ms on your device. The rest was for show.`,
};

export function sketch({ $, $$, company, calm, wait, deck }) {
  const form = $('#say'), fN = $('#fName'), fT = $('#fTrade'), fW = $('#fTown'), site = $('#site'), win = $('#win'), cap = $('#siteCap'), btn = $('#build'), grip = $('#grip'), ask = $('#ask');
  const st = { look: 1, lang: 'en', trade: 'restaurant', name: 'Dritare', town: 'Skopje', named: false }; let live = null, turn = 0, built = false;
  const img = {}; const picture = t => img[t] || (img[t] = new Promise(r => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => r(i)); i.onerror = () => r(null); i.src = `img/${t}.webp`; }));

  function page() {
    const d = T[st.trade], w = d[st.lang], k = LANGS.indexOf(st.lang), known = TOWNS[st.town.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')], town = k && known ? known[k - 1] : st.town.trim() || '…', name = esc(st.name.trim() || d.name);
    const nav = `<nav aria-hidden="true">${w.nav.map(n => `<span>${n}</span>`).join('')}</nav>`, langs = `<span class="lg" aria-hidden="true">${['EN', 'DE', 'SQ', 'MK'].map((l, i) => i === k ? `<b>${l}</b>` : l).join(' ')}</span>`;
    const pic = `<div class="pic"><img src="img/${st.trade}.webp" alt="" style="object-position:${st.look === 3 ? `var(--band)` : d.pos}"></div>`, p = esc(w.p.replace('{t}', town)), fields = w.f.map(f => `<div><span>${f[0]}</span><b>${f[1]}</b></div>`).join(''), cta = `<button type="button" class="act-b" data-done="${w.done}">${w.cta}</button>`, list = `<ul>${w.l.map(l => `<li>${l}</li>`).join('')}</ul>`;
    const v = document.createElement('div'); v.className = `pg v${st.look} t-${st.trade}`; v.lang = st.lang; v.style.cssText = `--ink:${d.ink};--soft:${d.soft};--acc:${d.acc};--deep:${d.deep};--veil:${d.veil};--band:${d.band};--pos:${d.pos}`;
    v.innerHTML = st.look === 1 ? `${pic}<header><b class="nm1">${name}</b>${nav}${langs}</header><div class="hd"><h4>${w.h}</h4><p>${p}</p></div><div class="bk">${fields}${cta}</div>`
      : st.look === 2 ? `<div class="lf"><header><b class="nm1">${name}</b>${langs}</header><div class="hd"><h4>${w.h}</h4><p>${p}</p>${cta}</div>${nav}</div><div class="rt">${pic}${list}</div>`
        : `<header>${nav}${langs}</header><div class="nm3"><span>${name}</span></div>${pic}<div class="ft"><h4>${w.h}</h4><p>${p}</p>${cta}</div>`;
    return v;
  }
  // the name fills the width: a condensed face for long names, a wide one for short
  const fit = () => {
    const n = live && live.querySelector('.nm3 span'); if (!n) return; const b = site.getBoundingClientRect(), most = b.height * (b.width < 560 ? .30 : .46), room = n.parentNode.clientWidth; let best = null;
    for (const c of ['', 'wd']) { n.className = c; n.style.fontSize = '100px'; const k = n.getBoundingClientRect().width / 100, s = Math.min(room / k, c ? most * .98 : most), f = s * k; if (!best || f > best.f + 1) best = { c, s, f }; }
    n.className = best.c; n.style.fontSize = best.s + 'px';
  };

  // from: where the full stop lands, in window coordinates
  async function build(from, slow) {
    const id = ++turn, t0 = performance.now(); const v = page(); await picture(st.trade); if (id !== turn) return; const old = live; site.append(v); live = v; fit(); v.getBoundingClientRect(); const ms = Math.max(1, Math.round(performance.now() - t0));
    site.setAttribute('role', 'group'); site.setAttribute('aria-label', `A sketch of a website for ${st.name}, ${fT.selectedOptions[0].textContent} in ${st.town}`);
    const b = site.getBoundingClientRect(), x = from ? from[0] - b.left : b.width / 2, y = from ? Math.max(0, Math.min(b.height, from[1] - b.top)) : b.height, r = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)) + 20;
    if (!calm) {
      const D = slow ? 1250 : 800; v.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: D, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'backwards' });
      const pic = v.querySelector('.pic img'); pic.animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: D * 1.7, easing: 'cubic-bezier(.16,1,.3,1)' });
      v.querySelectorAll('h4,.nm3 span,.hd p,.ft p,header,.bk>*,.act-b,.lf nav,.rt li').forEach((e, i) => e.animate([{ opacity: 0, transform: `translateY(${e.tagName === 'H4' || e.parentNode.className === 'nm3' ? 46 : 20}px)` }, { opacity: 1, transform: 'none' }], { duration: 800, delay: D * .42 + i * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
      await wait(D + 60);
    }
    while (site.firstChild && site.firstChild !== v && id === turn) site.firstChild.remove();
    if (old && old !== v) old.remove();
    cap.textContent = `${LINES.en(ms)} A sketch, with ${st.named ? 'your name,' : 'a sample name,'} sample words and computer-made pictures.`;
  }
  // the full stop leaves the sentence, drops into the window and opens it
  async function drop() {
    const a = btn.getBoundingClientRect(), b = site.getBoundingClientRect(), to = [Math.min(Math.max(a.left + a.width / 2, b.left + 60), b.right - 60), Math.min(b.top + b.height * .30, Math.max(b.top + 80, innerHeight * .72))];
    if (calm) return build(to, true);
    btn.classList.add('hit'); const d = document.createElement('i'); d.className = 'drop'; d.style.cssText = `width:${a.width}px;height:${a.width}px`; document.body.append(d);
    const x = a.left, y = a.top, y2 = to[1] - a.width / 2; await d.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${to[0] - a.width / 2}px,${y2}px)` }], { duration: 480, easing: 'cubic-bezier(.6,0,.9,.5)' }).finished; d.remove(); btn.classList.remove('hit');
    return build(to, true);
  }
  function read(changed) {
    const n = fN.value.trim(), t = fT.value; const sample = Object.values(T).some(d => d.name === n);
    st.trade = t; st.named = !!n && !sample; if (!n || (sample && n !== T[t].name)) { fN.value = T[t].name; size(fN); } st.name = fN.value.trim(); const w = fW.value.trim(); if (!w || (Object.values(T).some(d => d.town === w) && w !== T[t].town && changed)) { fW.value = T[t].town; size(fW); } st.town = fW.value.trim();
    company.set({ name: st.name, town: st.town, trade: t, own: st.named });
  }
  form.addEventListener('submit', e => { e.preventDefault(); if (document.activeElement && document.activeElement.blur && document.activeElement !== btn) document.activeElement.blur(); read(); built = true; btn.classList.remove('wait'); ask.textContent = 'Now try another look, another language, or your own name.'; const b = win.getBoundingClientRect(), low = b.top > innerHeight * .5; if (low) win.closest('.in').scrollBy({ top: b.top - innerHeight * .30, behavior: calm ? 'auto' : 'smooth' }); setTimeout(drop, low && !calm ? 480 : 0); });
  fT.addEventListener('change', () => { read(true); btn.classList.add('wait'); picture(st.trade); size(fT); });
  for (const f of [fN, fW]) f.addEventListener('input', () => { size(f); btn.classList.add('wait'); });

  // fields as wide as their words, where the browser cannot do it alone
  const auto = CSS.supports('field-sizing', 'content'); let ruler;
  function size(f) { if (auto && f !== fT) return; ruler = ruler || Object.assign(document.createElement('span'), { className: 'ruler' }); f.parentNode.append(ruler); ruler.textContent = f === fT ? f.selectedOptions[0].textContent : f.value || ' '; f.style.width = ruler.getBoundingClientRect().width + (f === fT ? parseFloat(getComputedStyle(f).fontSize) * .56 : 6) + 'px'; ruler.remove(); }
  [fN, fT, fW].forEach(size); document.fonts.ready.then(() => [fN, fT, fW].forEach(size)); addEventListener('resize', () => [fN, fT, fW].forEach(size));

  $$('.tools button').forEach(b => b.addEventListener('click', () => {
    const g = b.parentNode; g.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); const r = b.getBoundingClientRect(), s = site.getBoundingClientRect();
    if (b.dataset.w) { width(b.dataset.w === 'full' ? 1e5 : +b.dataset.w); return; }
    if (b.dataset.look) st.look = +b.dataset.look; if (b.dataset.lang) st.lang = b.dataset.lang; build([r.left + r.width / 2, s.top], false);
  }));
  // drag the edge
  const max = () => win.parentNode.clientWidth; let w = 1e5;
  function width(v) { w = Math.max(320, Math.min(max(), v)); win.style.width = w >= max() - 1 ? '100%' : w + 'px'; grip.setAttribute('aria-valuemax', Math.round(max())); grip.setAttribute('aria-valuenow', Math.round(w)); const b = $$('.tools [data-w]'), n = w > 1000 || w >= max() - 1 ? 0 : w > 560 ? 1 : 2; b.forEach((e, i) => e.setAttribute('aria-pressed', i === n)); }
  grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); win.classList.add('drag'); const c = win.getBoundingClientRect(), mv = q => width(c.right - q.clientX); const end = () => { win.classList.remove('drag'); grip.removeEventListener('pointermove', mv); }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', end, { once: true }); grip.addEventListener('pointercancel', end, { once: true }); });
  grip.addEventListener('keydown', e => { const s = { ArrowLeft: -40, ArrowRight: 40, ArrowDown: -40, ArrowUp: 40, Home: -1e5, End: 1e5 }[e.key]; if (s) { e.preventDefault(); width(Math.min(w, max()) + s); } });
  new ResizeObserver(fit).observe(site);

  // the button inside the sketch works too, and says what a real one would do
  site.addEventListener('click', e => { const b = e.target.closest('.act-b'); if (!b || b.classList.contains('ok')) return; b.textContent = b.dataset.done; b.classList.add('ok'); cap.innerHTML = 'Nothing was sent: this is a sketch. On a real site that entry lands in your system, like the one <a href="#crm-erp">on the next page</a>.'; });

  // first showing: the sample builds itself, so there is something to change
  picture('restaurant'); const page_ = win.closest('.page'), first = () => { if (!built) { built = true; drop().then(() => btn.classList.add('wait')); } }; if (deck.pages[deck.cur] === page_) first(); else page_.addEventListener('arrive', first, { once: true });
  return { st, build, read, width };
}
