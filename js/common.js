const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 860px)').matches; // fewer 3D layers on phones and tablets

// The number comes from data/products.json, which the admin page edits. This one is only used if that file cannot be loaded
let whatsapp = '917397044104', numbered = false;
const waLink = text => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
const setWa = (a, text) => { a.dataset.wa = text; if (!numbered) return; a.href = waLink(text); a.target = '_blank'; a.rel = 'noopener'; };

// Marks one button in a group as chosen
const choose = (group, btn) => group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn));

const fonts = {
  Chunky: { css: '"Luckiest Guy","Anek Tamil"', upper: true },
  Round: { css: '"Baloo Thambi 2","Anek Tamil"', upper: false },
  Racing: { css: '"Racing Sans One","Anek Tamil"', upper: true }
};
const shapes = {
  None: '',
  Heart: 'M40 88C8 62 0 46 0 30 0 6 30 0 40 22 50 0 80 6 80 30 80 46 72 62 40 88Z',
  Star: 'M42 2 54 33 86 35 61 55 70 87 42 69 14 87 23 55-2 35 30 33Z',
  Bolt: 'M46 0 6 52H34L22 92 70 34H42L56 0Z'
};

// Letter widths come from a spare canvas, so measuring never makes the page lay itself out again
const measure = (() => {
  const g = document.createElement('canvas').getContext('2d');
  return (text, font) => { g.font = `800 100px ${font},sans-serif`; return g.measureText(text).width; };
})();

// Drawing parts shared by the big 3D keychain and the small flat ones
function keychainParts(raw, { font = 'Chunky', shape = 'None' } = {}) {
  const f = fonts[font], name = f.upper ? raw.toLocaleUpperCase() : raw;
  const textW = Math.max(measure(name, f.css), 50), w = textW + (shapes[shape] ? 104 : 0);
  const face = attrs => `<text x="0" y="98" style='font:800 100px ${f.css},sans-serif' ${attrs}>${esc(name)}</text>` +
    (shapes[shape] ? `<path transform="translate(${textW + 20} 18)" d="${shapes[shape]}" ${attrs}/>` : '');
  return {
    width: w + 108,
    viewBox: `-78 -20 ${w + 108} 160`,
    base: c => `<circle cx="-38" cy="62" r="19" fill="none" stroke="${c}" stroke-width="15"/>` + face(`fill="${c}" stroke="${c}" stroke-width="30" stroke-linejoin="round"`),
    face: c => face(`fill="${c}"`)
  };
}
// The name keychain being designed. The maker and the printer section share it, so both always show the same piece
const palette = [['White', '#ffffff'], ['Gold', '#e3b341'], ['Orange', '#ff6b1a'], ['Cyan', '#19c3dc'], ['Red', '#e0252b'], ['Black', '#1d2130']];
const design = { name: 'Kavin', text: palette[0], base: palette[5], font: 'Chunky', shape: 'None' };
// The same piece as a stack of cut layers that can be turned in 3D
function solidKeychain(raw, d) {
  const p = keychainParts(raw, d), s = lite ? 4 : 2; let html = ''; // phones draw half the layers
  const layer = (z, body) => `<svg viewBox="${p.viewBox}" style="transform:translateZ(${z}px)" aria-hidden="true">${body}</svg>`;
  const mix = (c, n) => `color-mix(in srgb, ${c} ${n}%, #000)`;
  for (let i = 0; i <= 16 / s; i++) html += layer(i * s - 14, p.base(i === 16 / s || i === 0 ? d.base[1] : mix(d.base[1], i % 2 ? 58 : 70)));
  for (let i = 0; i <= (lite ? 2 : 5); i++) html += layer(4 + i * (lite ? 5 : 2), p.face(i === (lite ? 2 : 5) ? d.text[1] : mix(d.text[1], i % 2 ? 72 : 62)));
  return { html, width: p.width };
}
function flatKeychain(raw, color, base = '#23252e') {
  const p = keychainParts(raw); let out = '';
  for (let i = 9; i > 0; i--) out += `<g transform="translate(${i} ${i})">${p.base('#0b0c12')}</g>`;
  out += p.base(base);
  for (let i = 5; i > 0; i--) out += `<g transform="translate(${i} ${i})">${p.face(`color-mix(in srgb, ${color} 62%, #000)`)}</g>`;
  return `<svg viewBox="${p.viewBox}" role="img" aria-label="${esc(raw)} keychain">${out}${p.face(color)}</svg>`;
}

// The font list loads without holding up the page; anything that measures letters waits for it here
const fontSheet = new Promise(done => { const l = $('fontcss'); if (!l || l.media !== 'print') return done(); l.addEventListener('load', done); l.addEventListener('error', done); setTimeout(done, 4000); });
const fontsReady = fontSheet.then(() => Promise.allSettled(['"Luckiest Guy"', '"Baloo Thambi 2"', '"Racing Sans One"', '"Anek Tamil"']
  .flatMap(f => [document.fonts.load(`800 100px ${f}`, 'Aa'), document.fonts.load(`800 100px ${f}`, 'சிற்பி')])));

// Builds a section shortly before it is needed. Jobs run one at a time in spare moments, never two in one frame
const idle = window.requestIdleCallback ? (f, timeout) => requestIdleCallback(f, { timeout }) : f => setTimeout(f, 60);
const jobs = []; let busy = false;
const work = () => { if (busy || !jobs.length) return; busy = true; idle(() => { const j = jobs.shift(); try { j(); } catch (e) { console.error(e); } setTimeout(() => { busy = false; work(); }, 40); }, 140); };
const waiting = new Set();
const near = (el, job, gap = 1500) => {
  // Whatever someone is about to see goes first; the idle queue below waits behind it
  const go = soon => { if (!waiting.delete(go)) return; io.disconnect(); jobs[soon ? 'unshift' : 'push'](job); work(); };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(true); }, { rootMargin: gap + 'px 0px' });
  waiting.add(go); io.observe(el);
};
let moved = -999; addEventListener('scroll', () => moved = performance.now(), { passive: true });
// Once the page has settled, the rest is prepared one piece at a time while nobody is scrolling, so nothing is built mid-swipe
if (!navigator.connection?.saveData) {
  addEventListener('load', () => setTimeout(function next() {
    const [go] = waiting; if (!go) return;
    if (performance.now() - moved > 250) go();
    setTimeout(next, 350);
  }, 900));
}

// Loads pictures into { name: image }, unpacked in the background where the browser can do that
const sprite = async src => {
  try { return await createImageBitmap(await (await fetch(src)).blob()); }
  catch { const i = new Image(); i.src = src; await i.decode().catch(() => {}); return i; }
};
const sprites = list => Promise.all(Object.entries(list).map(async ([n, src]) => [n, await sprite(src)])).then(Object.fromEntries);
// Phones with little memory or few cores start with simpler drawing
const weak = lite && ((navigator.deviceMemory || 4) <= 2 || (navigator.hardwareConcurrency || 8) <= 4);
// Moves a canvas scene only while it is on screen, and draws it less finely if the phone cannot keep up
const animate = (el, frame, coarser) => {
  let on = false, id = 0, last = 0, n = 0, sum = 0, skip = false;
  const tick = now => {
    id = 0; if (!on) return;
    // On phones a scene draws every second frame while the page is being scrolled, which leaves room for the scroll itself
    if (lite && now - moved < 120 && (skip = !skip)) { id = requestAnimationFrame(tick); return; }
    const dt = now - last; last = now;
    if (dt < 100 && now - moved > 200) { sum += dt; if (++n === 45) { if (sum / n > 23) coarser?.(); n = sum = 0; } }
    frame(Math.min(50, dt)); id = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) { last = performance.now(); id = requestAnimationFrame(tick); } }, { rootMargin: '-40px 0px' }).observe(el);
};

// The admin panel can show its unpublished draft on the real pages: ?preview=1 switches it on for this tab only
if (new URLSearchParams(location.search).has('preview')) sessionStorage.sirpiPreview = 1;
const previewing = !!sessionStorage.sirpiPreview;
const draft = () => new Promise((ok, no) => { const r = indexedDB.open('sirpi', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = no; r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('preview'); q.onsuccess = () => q.result ? ok(q.result) : no(Error('no draft')); q.onerror = no; }; });
const published = () => fetch('data/products.json', { cache: 'no-cache' }).then(r => {
  if (!r.ok) throw Error(r.status);
  return r.json();
});
const store = (previewing ? draft().catch(published) : published()).then(d => { whatsapp = d.store.whatsapp; d.store.phones = (d.store.phones || []).map(p => typeof p === 'string' ? { number: p } : p).filter(p => p.number); smaller = d.small || {}; d.products.forEach(p => { if (d.store.hidePrices || p.hidePrice) p.price = null; }); return d; }); // prices the owner has switched off read "Price on request"
// Phones get a lighter copy of a photo when the list has one
let smaller = {};
const photo = src => (lite && smaller[src]) || src;

const handle = link => link.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();
const wire = () => document.querySelectorAll('[data-wa]').forEach(a => setWa(a, a.dataset.wa));
// Links get their number once it is known. A tap made before that was kept by the small script in the page head and is followed now
const number = () => { numbered = true; wire(); const t = window.early; window.early = null; if (t && Date.now() - t.at < 10000) setTimeout(() => location.assign(t.a.href)); };
const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
const productUrl = p => `product.html?id=${encodeURIComponent(p.id)}`;
const loadError = () => location.protocol === 'file:'
  ? 'Products load from a JSON file, so this page has to be opened through a web server.'
  : 'The products did not load. Refresh the page to try again.';

const priceText = p => p.price == null ? 'Price on request' : rupees(p.price);

/* ---------- Cart, kept in this browser and sent as one WhatsApp message ---------- */
const cart = (() => {
  const KEY = 'sirpi-cart';
  let items = [], dlg, kept = true;
  // Always read the stored cart before using it: another page or tab may have changed it since this one loaded
  const read = () => { if (!kept) return; try { const l = JSON.parse(localStorage.getItem(KEY)); items = Array.isArray(l) ? l : []; } catch { /* keep what we have */ } };
  read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { kept = false; /* private mode: the cart lasts for this visit */ } badge(); };
  const badge = () => {
    const n = items.reduce((t, i) => t + i.qty, 0);
    document.querySelectorAll('[data-count]').forEach(b => { b.textContent = n; b.hidden = !n; });
    document.querySelectorAll('[data-cart]').forEach(b => b.setAttribute('aria-label', `${b.closest('.cbar') ? 'View' : 'Open'} cart, ${n} ${n === 1 ? 'item' : 'items'}`));
    document.querySelectorAll('[data-q]').forEach(e => { const k = many(e.dataset.q); e.classList.toggle('has', k > 0); if (k) e.querySelector('output').textContent = k; });
    document.querySelectorAll('[data-incart]').forEach(b => { b.hidden = !n; b.textContent = `View cart (${n})`; });
    tell(strip.classList.contains('fresh'), true); // keeps the count right after - or +
  };
  /* Adding never opens the cart, so shopping is not interrupted. The button becomes a - 1 + counter,
     the picture flies to the cart, and a strip with "View cart" waits until the customer wants it */
  const many = id => items.reduce((t, i) => t + (i.id === id ? i.qty : 0), 0);
  const button = (p, cls = '') => { const n = many(p.id), name = esc(p.name); return `<span class="addq${n ? ' has' : ''}" data-q="${esc(p.id)}"><button class="btn ${cls}" data-add="${esc(p.id)}" aria-label="Add ${name} to cart">Add to cart</button><span class="inq" role="group" aria-label="${name} in cart"><button data-less="${esc(p.id)}" aria-label="One less ${name}">−</button><output>${n || 1}</output><button data-add="${esc(p.id)}" aria-label="One more ${name}">+</button></span></span>`; };
  const less = id => {
    read();
    const i = items.findLastIndex ? items.findLastIndex(x => x.id === id) : items.map(x => x.id).lastIndexOf(id); if (i < 0) return;
    if (--items[i].qty < 1) items.splice(i, 1); save();
  };
  // The strip also holds the piece that was just added, so it can be changed or taken out right there
  const strip = document.createElement('div'); let timer, last = null, gone = null;
  const like = (a, b) => a.id === b.id && JSON.stringify(a.opts) === JSON.stringify(b.opts), line = () => last && items.find(i => like(i, last));
  strip.className = 'cbar'; strip.innerHTML = '<img alt=""><p role="status"></p><span class="cb-q" role="group"><button data-cb="-1">−</button><output></output><button data-cb="1">+</button></span><button class="cb-u" data-cb="0">Undo</button><button class="btn white" data-cart>View cart</button>'; document.body.append(strip);
  const stay = () => document.querySelector('.top.shop') && matchMedia('(max-width:760px)').matches; // there the cart icon scrolls away, so the strip stays
  const tell = async (fresh, quiet) => {
    const n = items.reduce((t, i) => t + i.qty, 0), d = await store.catch(() => null); if (!d) return;
    const sum = items.reduce((t, i) => t + (d.products.find(p => p.id === i.id)?.price || 0) * i.qty, 0);
    const all = `${n} ${n === 1 ? 'item' : 'items'}${sum ? `, ${rupees(sum)}` : ''}`, it = fresh && line(), p = fresh && d.products.find(p => p.id === (gone || it || {}).id);
    strip.classList.toggle('item', !!(p && it)); strip.classList.toggle('gone', !!(p && gone));
    if (p) {
      const pic = photo(p.image), name = esc(p.name), [one, out, more] = strip.querySelector('.cb-q').children; if (strip.firstChild.getAttribute('src') !== pic) strip.firstChild.src = pic;
      strip.querySelector('p').innerHTML = `<b>${name}</b>${gone ? `Removed${n ? '. ' : ''}` : ''}${n ? `Cart: ${all}` : ''}`;
      if (it) { out.textContent = it.qty; one.setAttribute('aria-label', `${it.qty > 1 ? 'One less' : 'Remove'} ${p.name}`); more.setAttribute('aria-label', `One more ${p.name}`); }
    } else strip.querySelector('p').innerHTML = `<b>Your cart</b>${all}`;
    strip.lastChild.hidden = !n;
    if (!n && !gone) { clearTimeout(timer); strip.classList.remove('on', 'fresh'); }
    else if (fresh) { strip.classList.add('on', 'fresh'); if (!quiet) clearTimeout(timer); if (!quiet) { const rest = () => { if (strip.matches(':focus-within') || matchMedia('(hover:hover)').matches && strip.matches(':hover')) return timer = setTimeout(rest, 1500); gone = null; strip.classList.remove('fresh'); if (stay() && n) tell(); else strip.classList.remove('on'); }; timer = setTimeout(rest, 6000); } }
    else if (stay()) strip.classList.add('on');
    document.body.classList.toggle('cbon', !!n && !!stay());
  };
  const fly = async (id, from) => {
    if (calm || !from || !Element.prototype.animate) return; const d = await store.catch(() => null), p = d?.products.find(x => x.id === id); if (!p) return;
    const near = from.closest('li')?.querySelector('img') || from, a = near.getBoundingClientRect(), icon = [...document.querySelectorAll('.bag,.dock [data-cart]')].find(e => e.offsetWidth) || strip.lastChild, ib = icon.getBoundingClientRect(), b = ib.bottom > 0 ? ib : strip.lastChild.getBoundingClientRect();
    const x = a.left + a.width / 2 - 32, y = a.top + a.height / 2 - 32, dx = b.left + b.width / 2 - 32 - x, dy = b.top + b.height / 2 - 32 - y;
    const pic = Object.assign(new Image(), { src: p.image, className: 'flyer', alt: '' }); pic.style.cssText = `left:${x}px;top:${y}px`; document.body.append(pic);
    const run = pic.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'translateY(-14px) scale(1.1)', opacity: 1, offset: .22, easing: 'cubic-bezier(.5,0,.7,.4)' }, { transform: `translate(${dx}px,${dy}px) scale(.3)`, opacity: .5 }], { duration: 720, fill: 'both' });
    run.onfinish = run.oncancel = () => pic.remove();
  };
  const add = (id, qty = 1, opts = [], from) => {
    read();
    const same = items.find(i => i.id === id && JSON.stringify(i.opts) === JSON.stringify(opts));
    same ? same.qty = Math.min(999, same.qty + qty) : items.push({ id, qty, opts });
    last = { id, opts }; gone = null; save(); tell(true); fly(id, from);
  };
  strip.addEventListener('click', e => {
    const b = e.target.closest('[data-cb]'); if (!b) return; const step = +b.dataset.cb; read(); b.blur();
    if (!step) { if (gone) items.splice(Math.min(gone.at, items.length), 0, { id: gone.id, opts: gone.opts, qty: 1 }); gone = null; }
    else {
      const it = line(); if (!it) return tell(false);
      if (it.qty + step < 1) { gone = { ...last, at: items.indexOf(it) }; items.splice(gone.at, 1); } else it.qty = Math.min(999, it.qty + step);
    }
    strip.classList.add('fresh'); save(); tell(true);
    // A keyboard user keeps their place, also when the counter gives way to Undo
    if (!e.detail) setTimeout(() => strip.querySelector(gone ? '.cb-u' : step < 0 ? '[data-cb="-1"]' : '[data-cb="1"]').focus({ preventScroll: true }), 60);
  });
  async function open() {
    read(); badge();
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'cart'; dlg.setAttribute('aria-label', 'Cart');
      document.body.append(dlg);
      dlg.addEventListener('click', e => {
        if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close();
        const b = e.target.closest('[data-step]'); if (!b) return;
        const i = +b.dataset.i, step = +b.dataset.step;
        if (!step || items[i].qty + step < 1) items.splice(i, 1); else items[i].qty += step;
        save(); render();
      });
    }
    await render(); gone = null; strip.classList.remove('fresh'); tell(); if (!stay()) strip.classList.remove('on'); if (!dlg.open) dlg.showModal();
  }
  async function render() {
    const d = await store.catch(() => null); if (!d) return;
    const rows = items.map((it, i) => ({ ...it, i, p: d.products.find(p => p.id === it.id) })).filter(r => r.p);
    const total = rows.reduce((t, r) => t + (r.p.price || 0) * r.qty, 0), ask = rows.some(r => r.p.price == null);
    const msg = ['Hi Sirpi, I would like to order:', ...rows.map(r => `- ${r.p.name} x ${r.qty}${r.opts.map(o => `\n   ${o[0]}: ${o[1]}`).join('')}${r.p.price == null ? '' : ` (${rupees(r.p.price)} each)`}`),
      total ? `Listed total: ${rupees(total)}` : '', ask ? `Please share the price${total ? ' for the rest' : ''}.` : ''].filter(Boolean).join('\n');
    dlg.innerHTML = `<div class="sheet"><header><h2>Your cart</h2><button data-x aria-label="Close cart">✕</button></header>` + (rows.length ? `
      <ul>${rows.map(r => `<li><img src="${esc(r.p.image)}" alt=""><div><a href="${esc(productUrl(r.p))}">${esc(r.p.name)}</a>
        ${r.opts.map(o => `<small>${esc(o[0])}: ${esc(o[1])}</small>`).join('')}
        <div class="line"><span class="qty"><button data-step="-1" data-i="${r.i}" aria-label="One less ${esc(r.p.name)}">−</button><b>${r.qty}</b><button data-step="1" data-i="${r.i}" aria-label="One more ${esc(r.p.name)}">+</button></span><button class="rm" data-step="0" data-i="${r.i}">Remove</button><span>${r.p.price == null ? 'On request' : rupees(r.p.price * r.qty)}</span></div></div></li>`).join('')}</ul>
      <footer><p><span>Total${ask && total ? ' for priced items' : ''}</span><b>${total ? rupees(total) : 'On request'}</b></p><a class="btn wa" href="${esc(waLink(msg))}" target="_blank" rel="noopener">Send order on WhatsApp</a><small>No payment here. We confirm everything with you first.</small></footer>`
      : `<div class="empty"><p>Your cart is empty. Add a statue or a keychain to start an order.</p><a class="btn" href="products.html">See the products</a></div>`) + '</div>';
  }
  badge();
  // Back button, switching tabs, or a change made in another tab: show the cart as it is now
  const again = () => { read(); badge(); if (dlg?.open) render(); };
  addEventListener('pageshow', e => e.persisted && again()); addEventListener('storage', e => (e.key === KEY || e.key === null) && again());
  document.addEventListener('visibilitychange', () => document.hidden || again());
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cart]')) open();
    const b = e.target.closest('[data-add],[data-less]'); if (!b) return;
    const box = b.closest('[data-q]');
    b.dataset.add ? add(b.dataset.add, 1, [], b) : less(b.dataset.less);
    // The pressed button may have just given way to the other one, so keyboard focus moves along
    if (box && getComputedStyle(b).visibility === 'hidden') box.querySelector(box.classList.contains('has') ? '.inq [data-add]' : '.btn').focus({ preventScroll: true });
  });
  return { add, open, button, refresh: badge };
})();

/* ---------- Page furniture ---------- */
{
  const menu = document.querySelector('.menu');
  // It rolls up again before it closes
  const shut = () => { if (!menu.open || menu.matches('.shut')) return; if (calm) return menu.open = false; menu.classList.add('shut'); setTimeout(() => { menu.open = false; menu.classList.remove('shut'); }, 190); };
  menu.firstElementChild.addEventListener('click', e => { if (menu.open) { e.preventDefault(); shut(); } });
  document.addEventListener('click', e => { if (e.target.closest('.menu a')) menu.open = false; else if (!menu.contains(e.target)) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { shut(); menu.firstElementChild.focus(); } });
  addEventListener('pageshow', e => { if (e.persisted) menu.open = false; });

  // The page itself prints: a strand of filament grows under the header as you scroll
  const bar = document.querySelector('.prog i'), head = document.querySelector('.prog b');
  let max = 1, wide = 1, queued = false;
  const paint = () => {
    queued = false;
    const p = Math.min(1, Math.max(0, scrollY / max));
    bar.style.transform = `scaleX(${p === 1 ? 1 : p * wide / (wide + 9)})`; head.style.transform = `translate3d(${p * wide}px,0,0)`;
  };
  const size = () => { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); wide = document.documentElement.clientWidth - 9; paint(); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  new ResizeObserver(size).observe(document.body); addEventListener('resize', size);
}
// Photos print in from the bottom the first time they come into view
const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .15 });
const watchPrints = (root = document) => root.querySelectorAll('.pr:not(.seen)').forEach(el => seen.observe(el));
watchPrints();
store.then(d => {
  document.querySelectorAll('[data-ig],footer a[href*="instagram.com"]').forEach(a => a.href = d.store.instagram);
  document.querySelectorAll('[data-tel]').forEach(a => a.href = 'tel:' + (d.store.phones[0]?.number || '+' + d.store.whatsapp).replace(/[^\d+]/g, ''));
  $('tel').innerHTML = d.store.phones.map(p => `<a href="tel:${esc(p.number.replace(/[^\d+]/g, ''))}">${esc(p.number)}</a>`).join('') + (d.store.email ? `<a href="mailto:${esc(d.store.email)}">${esc(d.store.email)}</a>` : '');
  document.querySelectorAll('footer a[href*="instagram.com"]').forEach(a => a.textContent = 'Instagram @' + handle(d.store.instagram));
  number();
}, () => { document.querySelectorAll('[data-tel]').forEach(a => a.href = 'tel:+' + whatsapp); number(); });

/* Bottom bar on phones: a curved dip slides to the page you are on */
{
  const bar = document.querySelector('.dock'), dn = bar.firstChild, tabs = [...bar.querySelectorAll('a,button')], page = tabs.findIndex(a => a.hasAttribute('aria-current'));
  let at = page; // the page itself already draws this state, so the bar is right from the first moment
  const to = i => {
    if (i === at) return; tabs.forEach((a, k) => a.classList.toggle('on', k === i)); bar.classList.toggle('flat', i < 0);
    if (i >= 0) dn.style.transform = `translateX(${i * 100}%)`; at = i;
  };
  // The dip leaves for the next page the moment you tap; coming back with the phone's back button puts it right again
  tabs.forEach((a, i) => a.addEventListener('click', e => { if (a.href && a.target !== '_blank' && !e.ctrlKey && !e.metaKey) to(i); }));
  addEventListener('pageshow', e => e.persisted && to(page));
  // On the home page "Make" lights up while the makers are on screen
  const studio = $('studio'); if (studio && page === 0) new IntersectionObserver(([e]) => { if (at >= 0) to(e.isIntersecting ? 2 : 0); }, { rootMargin: '-45% 0px -45% 0px' }).observe(studio);
}

/* Button rows that are wider than the screen get arrows at the ends and a bar underneath showing how much there is */
['stabs', 'tabs'].map($).filter(Boolean).forEach(row => {
  const box = Object.assign(document.createElement('div'), { className: 'sider' });
  row.before(box); box.append(row);
  box.insertAdjacentHTML('beforeend', '<button type="button" class="sl" tabindex="-1" aria-hidden="true">←</button><button type="button" class="sr" tabindex="-1" aria-hidden="true">→</button><s aria-hidden="true"><i></i></s>');
  const thumb = box.querySelector('s i'); let q = 0;
  const show = () => {
    q = 0; const max = row.scrollWidth - row.clientWidth, x = row.scrollLeft;
    box.classList.toggle('wide', max > 4); box.classList.toggle('l', x > 6); box.classList.toggle('r', x < max - 6);
    const part = row.clientWidth / row.scrollWidth; thumb.style.width = part * 100 + '%'; thumb.style.transform = `translateX(${max > 0 ? x / max * (1 / part - 1) * 100 : 0}%)`;
  };
  const ask = () => { q ||= requestAnimationFrame(show); };
  const by = d => row.scrollBy({ left: d * row.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' });
  box.querySelector('.sl').onclick = () => by(-1); box.querySelector('.sr').onclick = () => by(1);
  row.addEventListener('scroll', ask, { passive: true }); new ResizeObserver(ask).observe(row); new MutationObserver(ask).observe(row, { childList: true }); fontsReady.then(ask); ask();
});

/* The cart hops whenever something lands in it */
document.querySelectorAll('[data-count]').forEach(n => {
  let was = n.textContent;
  new MutationObserver(() => {
    if (n.textContent === was) return; was = n.textContent;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) n.parentElement.querySelector('.i3,.d3').animate([{ transform: 'none' }, { transform: 'translateY(-7px)', offset: .35 }, { transform: 'translateY(2px)', offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }).observe(n, { childList: true, characterData: true, subtree: true });
});

/* WhatsApp button: every few seconds it swaps between white and green in one short burst, then fully rests */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.chat').forEach(b => {
  let green = false;
  setInterval(() => { if (document.hidden || b.matches(':hover')) return; green = !green; b.classList.toggle('g', green); b.classList.toggle('w', !green); }, 4000);
});

/* 3D scenes that are off screen are not painted at all, which keeps scrolling smooth on phones.
   Only decorative parts are listed, so keyboard and screen reader users lose nothing */
{
  const watch = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '160px 0px' });
  document.querySelectorAll('#figure,#swin,#wwin,#slices,.bench,.bed,.marquee,#idol,#rod,#padBed').forEach(e => watch.observe(e));
}

if (previewing) {
  const b = Object.assign(document.createElement('div'), { className: 'pvw', innerHTML: '<span>Preview. Visitors do not see this yet.</span><button type="button">Leave preview</button>' });
  b.querySelector('button').onclick = () => { delete sessionStorage.sirpiPreview; location.href = location.pathname; };
  document.body.append(b);
}
