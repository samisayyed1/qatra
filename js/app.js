import { wordmark, dropIcon } from './brand.js';
import de from './de.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, body = document.body;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* The three sizes. Put the final price in euros (VAT included) in `price` and the shop, the basket
   and the price per litre that German law asks for all fill in by themselves. null = not announced yet. */
const SIZES = [
  { ml: '250 ml', litres: .25, drops: 5000, img: 'b250', price: null },
  { ml: '500 ml', litres: .5, drops: 10000, img: 'b500', price: null },
  { ml: '1 l', litres: 1, drops: 20000, img: 'b1000', price: null }
];

/* drawings */
$('.logo').innerHTML = wordmark(); $('.huge').innerHTML = wordmark(); $('.mark').innerHTML = wordmark();
$$('.which i, .four i').forEach(i => { i.outerHTML = dropIcon; });
$$('#dots a').forEach(a => { a.innerHTML = dropIcon; });

/* language: English lives in the HTML, German in de.js */
const en = { price: 'Price announced at launch', _tax: 'incl. VAT, plus delivery', _per: 'per litre', _shot: 'Qatra bottle, {}, on stone', _drops: 'drops', _empty: 'Nothing here yet. A bottle is ten thousand drops, and you have to start somewhere.', _note: 'Checkout opens at launch. Your basket stays saved on this device.', _total: 'in total', _fell: n => n === 1 ? 'One drop down. 9,999 to go.' : `${n} drops down. ${(10000 - n).toLocaleString('en-GB')} to go.`, _less: 'One less', _more: 'One more' };
$$('[data-t]').forEach(e => { en[e.dataset.t] = e.textContent; }); $$('[data-h]').forEach(e => { en[e.dataset.h] = e.innerHTML; }); $$('[data-alt]').forEach(e => { en[e.dataset.alt] = e.alt; }); $$('[data-aria]').forEach(e => { en[e.dataset.aria] = e.ariaLabel; });
let lang = store.get('qatra-lang') || 'en', fallen = 0;
const t = k => (lang === 'de' ? de : en)[k] ?? en[k], loc = () => lang === 'de' ? 'de-DE' : 'en-GB';
const num = n => n.toLocaleString(loc()), eur = n => n.toLocaleString(loc(), { style: 'currency', currency: 'EUR' });
function setLang(l) {
  lang = l; root.lang = l; store.set('qatra-lang', l);
  $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); $$('[data-h]').forEach(e => { e.innerHTML = t(e.dataset.h); }); $$('[data-alt]').forEach(e => { e.alt = t(e.dataset.alt); }); $$('[data-aria]').forEach(e => { e.ariaLabel = t(e.dataset.aria); });
  $('#lang-en').setAttribute('aria-pressed', l === 'en'); $('#lang-de').setAttribute('aria-pressed', l === 'de');
  ['d1', 'd2', 'd3', 'd4'].forEach((k, i) => $$('#dots a')[i].setAttribute('aria-label', t(k)));
  $('#less').ariaLabel = t('_less'); $('#more').ariaLabel = t('_more');
  if (fallen) $('#drip-n').textContent = t('_fell')(fallen);
  shown = -1; draw(); measure();
}
$('#lang-en').onclick = () => setLang('en'); $('#lang-de').onclick = () => setLang('de');

/* shop and basket */
let size = 1, qty = 1, bag = store.get('qatra-bag3'), scene = null, shown = -1;
if (!Array.isArray(bag) || bag.length !== 3 || !bag.every(n => Number.isInteger(n) && n >= 0)) {
  const old = store.get('qatra-bag');            // baskets saved before there were three sizes: [500 ml, 250 ml]
  bag = Array.isArray(old) && old.length === 2 && old.every(n => Number.isInteger(n) && n >= 0) ? [old[1], old[0], 0] : [0, 0, 0];
}
const count = () => bag.reduce((a, b) => a + b, 0);
function draw() {
  const s = SIZES[size]; $('#qty').textContent = qty;
  $('#cost').textContent = s.price ? eur(s.price * qty) : t('price');
  $('#cost-n').textContent = s.price ? `${eur(s.price / s.litres)} ${t('_per')}, ${t('_tax')}` : '';
  const alt = t('_shot').replace('{}', s.ml); $('#shot').alt = alt;
  $('#bar-s').textContent = `Qatra ${s.ml}`; $('#bar-p').textContent = s.price ? eur(s.price) : t('price'); body.toggleAttribute('data-priced', !!s.price);
  $('#bag-n').textContent = count();
  const ul = $('#lines'); ul.replaceChildren();
  bag.forEach((n, i) => {
    if (!n) return; const z = SIZES[i], li = document.createElement('li'); li.innerHTML = '<img width="160" height="200" alt=""><p><b></b><small></small></p><div class="step"><button type="button">&minus;</button><output></output><button type="button">+</button></div>';
    li.querySelector('img').src = `img/${z.img}-s.webp`; li.querySelector('b').textContent = `Qatra ${z.ml}`; li.querySelector('small').textContent = z.price ? eur(z.price * n) : `${num(z.drops * n)} ${t('_drops')}`; li.querySelector('output').textContent = n;
    const [a, b] = li.querySelectorAll('button'); a.ariaLabel = `${t('_less')}, ${z.ml}`; b.ariaLabel = `${t('_more')}, ${z.ml}`;
    a.onclick = () => change(i, -1); b.onclick = () => change(i, 1); ul.append(li);
  });
  const empty = !count(), priced = SIZES.every((z, i) => !bag[i] || z.price);
  if (empty) { const li = document.createElement('li'); li.className = 'none'; li.textContent = t('_empty'); ul.append(li); }
  $('#bk-sum').textContent = empty ? '' : priced ? `${eur(SIZES.reduce((a, z, i) => a + z.price * bag[i], 0))} ${t('_total')}, ${t('_tax')}` : `${num(SIZES.reduce((a, z, i) => a + z.drops * bag[i], 0))} ${t('_drops')} ${t('_total')}. ${t('price')}.`;
  $('#checkout').hidden = empty; $('#bk-note').textContent = '';
}
const change = (i, d) => { bag[i] = Math.min(24, Math.max(0, bag[i] + d)); store.set('qatra-bag3', bag); draw(); };
const slides = $('#slides'), thumbs = $$('#thumbs button');
const slideTo = i => slides.scrollTo({ left: i * slides.clientWidth, behavior: still ? 'auto' : 'smooth' });
thumbs.forEach((b, i) => { b.onclick = () => slideTo(i); });
slides.addEventListener('scroll', () => { const k = Math.round(slides.scrollLeft / slides.clientWidth); thumbs.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, { passive: true });
$$('[name=size]').forEach(r => {
  r.checked = +r.value === size;                 // some browsers restore an old choice on reload
  r.addEventListener('change', () => { size = +r.value; const f = SIZES[size].img; $('#shot').src = `img/${f}.webp`; $('#shot-s').src = $('#bar-i').src = `img/${f}-s.webp`; slideTo(0); draw(); });
});
$('#less').onclick = () => { qty = Math.max(1, qty - 1); draw(); }; $('#more').onclick = () => { qty = Math.min(24, qty + 1); draw(); };
const dlg = $('#basket');
$('#buy').addEventListener('submit', e => { e.preventDefault(); change(size, qty); qty = 1; draw(); dlg.showModal(); });
$('#basket-open').onclick = () => dlg.showModal(); $('#basket-close').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$('#checkout').onclick = () => { $('#bk-note').textContent = t('_note'); };
// the other two bottle pictures wait until the page is quiet, so switching size is instant
addEventListener('load', () => setTimeout(() => SIZES.forEach(z => { new Image().src = `img/${z.img}.webp`; }), 1500));

/* the bowl */
const fell = () => { fallen++; $('#drip-n').textContent = t('_fell')(fallen); };
$('#drip').onclick = () => { fell(); scene?.drip(); };
$('#table').addEventListener('click', e => { if (!e.target.closest('.txt') && scene?.tap(e.clientX, e.clientY)) fell(); });

/* scroll → film time. Each pair says: at this scroll position the film is at this moment. */
const film = $('#film'), bands = $$('[data-tone]:not(body)'); let zones = [], keys = [], filmTop = 0, filmEnd = 0, shopTop = 0, shopEnd = 0, vh = 1;
function measure() {
  const y = scrollY, at = e => { const r = e.getBoundingClientRect(); return [r.top + y, r.bottom + y]; };
  vh = $('#tree .pin').offsetHeight; zones = bands.map(e => [...at(e), e.dataset.tone]); [filmTop, filmEnd] = at(film); [shopTop, shopEnd] = at($('#shop'));
  const [a, b] = at($('#tree')), [, c] = at($('#press')), [, d] = at($('#fill')), [, e] = at($('#table'));
  keys = [[a - vh, 1.99], [a, 2.06], [b - vh, 2.78], [b, 3.02], [c - vh, 3.3], [c, 3.44], [d - vh * 1.45, 3.98], [d - vh, 4.3], [d, 5], [e - vh, 5.38]];
  room();
}
function room() {
  if (!scene) return;
  const top = id => $(`${id} .txt`).getBoundingClientRect().top - $(`${id} .pin`).getBoundingClientRect().top, bar = $('#bar').offsetHeight - 4, f = top('#fill');
  scene.fit({ tree: [0, top('#tree') - 14], fill: [bar + 2, f + 6], glass: [bar - 6, f + 2], table: [bar + 2, top('#table') - 14] });
}
function timeAt(y) {
  if (y <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (y < keys[i][0]) { const [a, s] = keys[i - 1], [b, u] = keys[i]; return s + (u - s) * (y - a) / (b - a || 1); }
  return keys[keys.length - 1][1];
}
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; slides.scrollLeft = 0; } measure(); }); addEventListener('load', measure); document.fonts?.ready.then(measure);
new ResizeObserver(measure).observe($('main'));

const dots = $$('#dots a'), START = [1.9, 3, 3.42, 4.95]; let tone = '', T = 2, prev = 0, lastY = scrollY, up = 0;
const THEME = { night: '#1b2411', paper: '#f7f2e7', day: '#dda137' };
const zoneAt = y => zones.find(z => y >= z[0] && y < z[1]);
function chrome(y, T) {
  const k = zoneAt(y + 30)?.[2] || 'night';
  if (k !== tone) { tone = k; body.dataset.tone = k; $('meta[name=theme-color]').content = y < 60 ? '#e6dfd6' : THEME[k]; }
  const inFilm = y > filmTop - vh * .5 && y < filmEnd - vh * .5;
  dots.forEach((d, i) => { const on = inFilm && T >= START[i]; d.classList.toggle('on', on); d.classList.toggle('now', on && T < (START[i + 1] ?? 9)); });
  body.toggleAttribute('data-rest', y < 60); body.toggleAttribute('data-film', inFilm);
  // the header steps aside while reading down and returns on the way up
  const d = y - lastY; if (Math.abs(d) > 4) { up = d < 0 ? up - d : 0; body.toggleAttribute('data-down', d > 0 && y > 160 || d < 0 && up < 24 && body.hasAttribute('data-down')); lastY = y; }
  const bar = y > shopEnd - innerHeight * .35 && !inFilm && y + innerHeight < document.documentElement.scrollHeight - 200; if (bar !== body.hasAttribute('data-bar')) { body.toggleAttribute('data-bar', bar); $('#buybar').inert = !bar; }
}
// words leave before the next picture arrives, and arrive once it has
const pins = $$('.pin').map(p => [p, p.firstElementChild, -1]);
function words() {
  for (const p of pins) { const y = p[0].getBoundingClientRect().top / vh, o = Math.round(100 * (Math.abs(y) >= 1 ? 0 : y < 0 ? Math.max(0, 1 + y / .42) : Math.min(1, (1 - y) / .5 - .7))) / 100; const v = Math.min(1, Math.max(0, o)); if (v !== p[2]) { p[2] = v; p[1].style.opacity = v; } }
}
function loop(now) {
  requestAnimationFrame(loop);
  const y = scrollY, goal = timeAt(y), dt = Math.min(.05, (now - prev) / 1000); prev = now;
  T = still || Math.abs(goal - T) > 1 ? goal : T + (goal - T) * (1 - Math.pow(.0009, dt));
  if (Math.abs(goal - T) < 1e-4) T = goal;
  chrome(y, goal);
  if (scene && y > filmTop - innerHeight * 1.1 && y < filmEnd + 4) { words(); const { count } = scene.frame(T, now); if (count !== shown) { shown = count; $('#count').textContent = num(count); } }
}

function flat() {
  scene = null; root.classList.remove('ready'); root.classList.add('flat');
  pins.forEach(p => { p[1].style.opacity = ''; }); $('#count').textContent = num(10000); measure();
}
setLang(lang); requestAnimationFrame(loop);

/* The film is 3D and heavy, so it loads only when somebody is on their way to it. */
let asked = false;
async function loadFilm() {
  if (asked) return; asked = true;
  try {
    const { createScene } = await import('./scene.js');
    scene = await createScene($('#stage'), { still }); measure(); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
    // Phones drop the graphics connection when memory is short, and the reflections and labels cannot be rebuilt in place.
    // So reload once (basket, language and scroll position survive). If it happens again within a minute, show the words only.
    $('#stage').addEventListener('webglcontextrestored', () => {
      let last = Date.now();
      try { last = Number(sessionStorage.getItem('qatra-lost')); sessionStorage.setItem('qatra-lost', Date.now()); } catch { /* no storage: go straight to the words */ }
      if (Date.now() - last > 60000) location.reload(); else flat();
    });
  } catch (e) { console.warn('3D unavailable, showing the words without it.', e); flat(); }
}
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); loadFilm(); } }, { rootMargin: '250% 0px' }).observe(film);
