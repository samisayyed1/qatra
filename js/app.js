import { wordmark, dropIcon } from './brand.js';
import de from './de.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, body = document.body;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* drawings */
$('.logo').innerHTML = wordmark(); $('.huge').innerHTML = wordmark();
$$('.which i, .four i').forEach(i => { i.outerHTML = dropIcon; });
$$('#dots a').forEach(a => { a.innerHTML = dropIcon; });

/* language: English lives in the HTML, German in de.js */
const en = { _drops: 'drops', _empty: 'Nothing here yet. A bottle is ten thousand drops, and you have to start somewhere.', _note: 'Checkout opens at launch. Your basket stays saved on this device.', _total: 'in total', _fell: n => n === 1 ? 'One drop down. 9,999 to go.' : `${n} drops down. ${(10000 - n).toLocaleString('en-GB')} to go.`, _less: 'One less', _more: 'One more' };
$$('[data-t]').forEach(e => { en[e.dataset.t] = e.textContent; }); $$('[data-h]').forEach(e => { en[e.dataset.h] = e.innerHTML; }); $$('[data-alt]').forEach(e => { en[e.dataset.alt] = e.alt; });
let lang = store.get('qatra-lang') || 'en', fallen = 0;
const t = k => (lang === 'de' ? de : en)[k] ?? en[k];
const num = n => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB');
function setLang(l) {
  lang = l; root.lang = l; store.set('qatra-lang', l);
  $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); $$('[data-h]').forEach(e => { e.innerHTML = t(e.dataset.h); }); $$('[data-alt]').forEach(e => { e.alt = t(e.dataset.alt); });
  $('#lang-en').setAttribute('aria-pressed', l === 'en'); $('#lang-de').setAttribute('aria-pressed', l === 'de');
  ['d1', 'd2', 'd3', 'd4'].forEach((k, i) => $$('#dots a')[i].setAttribute('aria-label', t(k)));
  $('#less').ariaLabel = t('_less'); $('#more').ariaLabel = t('_more');
  if (fallen) $('#drip-n').textContent = t('_fell')(fallen);
  shown = -1; draw(); measure();
}
$('#lang-en').onclick = () => setLang('en'); $('#lang-de').onclick = () => setLang('de');

/* shop and basket */
const SIZES = [{ ml: '500 ml', drops: 10000 }, { ml: '250 ml', drops: 5000 }];
let size = 0, qty = 1, bag = store.get('qatra-bag'), scene = null, shown = -1;
if (!Array.isArray(bag) || bag.length !== 2 || !bag.every(n => Number.isInteger(n) && n >= 0)) bag = [0, 0];
function draw() {
  $('#qty').textContent = qty; $('#sum-d').textContent = `${num(SIZES[size].drops * qty)} ${t('_drops')}`;
  $('#bag-n').textContent = bag[0] + bag[1];
  const ul = $('#lines'); ul.replaceChildren();
  bag.forEach((n, i) => {
    if (!n) return; const li = document.createElement('li'); li.innerHTML = '<b></b><small></small><div class="step"><button type="button">&minus;</button><output></output><button type="button">+</button></div>';
    li.querySelector('b').textContent = `Qatra ${SIZES[i].ml}`; li.querySelector('small').textContent = `${num(SIZES[i].drops * n)} ${t('_drops')}`; li.querySelector('output').textContent = n;
    const [a, b] = li.querySelectorAll('button'); a.ariaLabel = `${t('_less')}, ${SIZES[i].ml}`; b.ariaLabel = `${t('_more')}, ${SIZES[i].ml}`;
    a.onclick = () => change(i, -1); b.onclick = () => change(i, 1); ul.append(li);
  });
  const empty = !(bag[0] + bag[1]);
  if (empty) { const li = document.createElement('li'); li.className = 'none'; li.textContent = t('_empty'); ul.append(li); }
  $('#bk-sum').textContent = empty ? '' : `${num(bag[0] * 10000 + bag[1] * 5000)} ${t('_drops')} ${t('_total')}. ${t('price')}.`;
  $('#checkout').hidden = empty; $('#bk-note').textContent = '';
}
const change = (i, d) => { bag[i] = Math.min(24, Math.max(0, bag[i] + d)); store.set('qatra-bag', bag); draw(); };
$$('[name=size]').forEach(r => r.addEventListener('change', () => { size = +r.value; scene?.choose(size); draw(); }));
$('#less').onclick = () => { qty = Math.max(1, qty - 1); draw(); }; $('#more').onclick = () => { qty = Math.min(24, qty + 1); draw(); };
const dlg = $('#basket');
$('#buy').addEventListener('submit', e => { e.preventDefault(); change(size, qty); qty = 1; draw(); dlg.showModal(); });
$('#basket-open').onclick = () => dlg.showModal(); $('#basket-close').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$('#checkout').onclick = () => { $('#bk-note').textContent = t('_note'); };

/* the bowl */
const fell = () => { fallen++; $('#drip-n').textContent = t('_fell')(fallen); };
$('#drip').onclick = () => { fell(); scene?.drip(); };
$('#table').addEventListener('click', e => { if (!e.target.closest('.txt') && scene?.tap(e.clientX, e.clientY)) fell(); });

/* scroll → chapter time. Whole numbers are chapter starts; .8 to 1 is the hand-over between two chapters. */
const chapters = $$('.ch'), shop = $('#shop'), solid = $('.solid'); let tops = [];
const bands = $$('main [data-tone]'); let zones = [], whyTop = Infinity;
function measure() { const y = scrollY; whyTop = $('#why').getBoundingClientRect().top + y; zones = bands.map(e => { const r = e.getBoundingClientRect(); return [r.top + y, r.bottom + y, e.dataset.tone]; }); tops = [...chapters, shop, solid].map(e => e.getBoundingClientRect().top + y); room(); }
function room() {
  if (!scene) return;
  const box = (id, sel = '.txt') => { const pin = $(id + ' .pin') || $(id), e = $(`${id} ${sel}`); return e.getBoundingClientRect().top - pin.getBoundingClientRect().top; };
  const bar = $('#bar').offsetHeight - 4, count = $('#count').closest('.pin'), pad = 14;
  scene.fit({
    panel: $('.panel').getBoundingClientRect().left / innerWidth,
    hero: [box('#top', 'p') + $('#top p').offsetHeight + 8, box('#top', '.row') - pad],
    name: [bar - 14, box('#name') - 8], tree: [0, box('#tree') - pad], glass: [bar - 6, box('#glass') + 6], table: [bar + 2, box('#table') - pad],
    fill: [bar + 10, count.querySelector('.txt').getBoundingClientRect().top - count.getBoundingClientRect().top + 30], shop: [bar - 14, $('.gap').offsetHeight - 6]
  });
}
function timeAt(y) {
  const vh = $('.pin').offsetHeight, n = chapters.length;
  if (y >= tops[n]) return n + Math.min(1, (y - tops[n]) / (tops[n + 1] - tops[n] || 1));
  // the bowl stays until the "why" page covers it, and the shop is ready behind that page before it leaves
  if (y >= whyTop) return n;
  if (y >= tops[n - 1]) return n - 1 + .8 * (y - tops[n - 1]) / (whyTop - tops[n - 1]);
  let i = 0; while (i < n - 1 && y >= tops[i + 1]) i++;
  const s = Math.max(0, y - tops[i]) / vh, hold = (tops[i + 1] - tops[i]) / vh - 1;
  return i + (s < hold ? .8 * s / hold : .8 + .2 * Math.min(1, s - hold));
}
addEventListener('resize', measure); addEventListener('load', measure); document.fonts?.ready.then(measure);

const dots = $$('#dots a'), START = [2, 3, 4, 5]; const tallView = matchMedia('(max-aspect-ratio:19/20)'); let tone = '', T = 0, prev = 0;
const THEME = { night: '#1b2411', paper: '#f6ecd5', day: '#dda137' };
const zoneAt = y => zones.find(z => y >= z[0] && y < z[1]);
function chrome(T) {
  const k = zoneAt(scrollY + 40)?.[2] || 'night';   // the landscapes behind the chapters are all darkened for light text
  if (k !== tone) { tone = k; body.dataset.tone = k; $('meta[name=theme-color]').content = THEME[k]; }
  dots.forEach((d, i) => { d.classList.toggle('on', T >= START[i] - .1); d.classList.toggle('now', T >= START[i] - .1 && T < START[i] + .9); });
  body.toggleAttribute('data-rest', scrollY < 60);
  body.toggleAttribute('data-end', T > 5.92 || T < (tallView.matches ? 1.9 : 1) || !!zoneAt(scrollY + innerHeight * .4) || !!zoneAt(scrollY + innerHeight * .6));
}
// words leave before the next picture arrives, and arrive once it has
const pins = $$('.pin').map(p => [p, p.firstElementChild, -1]);
function words() {
  const vh = pins[0][0].offsetHeight;
  for (const p of pins) { const y = p[0].getBoundingClientRect().top / vh, o = Math.round(100 * (Math.abs(y) >= 1 ? 0 : y < 0 ? Math.max(0, 1 + y / .42) : Math.min(1, (1 - y) / .5 - .7))) / 100; const v = Math.min(1, Math.max(0, o)); if (v !== p[2]) { p[2] = v; p[1].style.opacity = v; } }
}
function loop(now) {
  requestAnimationFrame(loop);
  const goal = timeAt(scrollY), dt = Math.min(.05, (now - prev) / 1000); prev = now;
  T = still || Math.abs(goal - T) > 1.6 ? goal : T + (goal - T) * (1 - Math.pow(.0009, dt));
  if (Math.abs(goal - T) < 1e-4) T = goal;
  chrome(goal); if (scene) words();
  if (scene && scrollY < tops[tops.length - 1] + 4) { const { count } = scene.frame(T, now); if (count !== shown) { shown = count; $('#count').textContent = num(count); } }
}

function flat() {
  scene = null; root.classList.remove('ready'); root.classList.add('flat');
  pins.forEach(p => { p[1].style.opacity = ''; }); $('#count').textContent = num(10000); measure();
}
setLang(lang); requestAnimationFrame(loop);
try {
  const { createScene } = await import('./scene.js');
  scene = await createScene($('#stage'), { still }); scene.choose(size); measure(); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
  // Phones drop the graphics connection when memory is short, and the reflections and labels cannot be rebuilt in place.
  // So reload once (basket, language and scroll position survive). If it happens again within a minute, use the still.
  $('#stage').addEventListener('webglcontextrestored', () => {
    let last = Date.now();
    try { last = Number(sessionStorage.getItem('qatra-lost')); sessionStorage.setItem('qatra-lost', Date.now()); } catch { /* no storage: go straight to the still */ }
    if (Date.now() - last > 60000) location.reload(); else flat();
  });
} catch (e) { console.warn('3D unavailable, showing the still picture instead.', e); flat(); }
