const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let whatsapp = '917397044104';
const waLink = text => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
const setWa = (a, text) => { a.href = waLink(text); a.target = '_blank'; a.rel = 'noopener'; };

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

const measure = (() => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  const t = document.createElementNS(s.namespaceURI, 'text');
  s.append(t); document.body.append(s);
  return (text, font) => {
    t.setAttribute('style', `font:800 100px ${font},sans-serif`);
    t.textContent = text;
    return t.getComputedTextLength();
  };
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
function flatKeychain(raw, color, base = '#23252e') {
  const p = keychainParts(raw); let out = '';
  for (let i = 9; i > 0; i--) out += `<g transform="translate(${i} ${i})">${p.base('#0b0c12')}</g>`;
  out += p.base(base);
  for (let i = 5; i > 0; i--) out += `<g transform="translate(${i} ${i})">${p.face(`color-mix(in srgb, ${color} 62%, #000)`)}</g>`;
  return `<svg viewBox="${p.viewBox}" role="img" aria-label="${esc(raw)} keychain">${out}${p.face(color)}</svg>`;
}

const fontsReady = Promise.allSettled(['"Luckiest Guy"', '"Baloo Thambi 2"', '"Racing Sans One"', '"Anek Tamil"']
  .flatMap(f => [document.fonts.load(`800 100px ${f}`, 'Aa'), document.fonts.load(`800 100px ${f}`, 'சிற்பி')]));

const store = fetch('data/products.json', { cache: 'no-cache' }).then(r => {
  if (!r.ok) throw Error(r.status);
  return r.json();
}).then(d => { whatsapp = d.store.whatsapp; return d; });

const wire = () => document.querySelectorAll('[data-wa]').forEach(a => setWa(a, a.dataset.wa));
const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
const productUrl = p => `product.html?id=${encodeURIComponent(p.id)}`;
const loadError = () => location.protocol === 'file:'
  ? 'Products load from a JSON file, so this page has to be opened through a web server.'
  : 'The products did not load. Refresh the page to try again.';

const lite = matchMedia('(max-width: 860px)').matches; // fewer 3D layers on phones and tablets
const priceText = p => p.price == null ? 'Price on request' : rupees(p.price);

/* ---------- Cart, kept in this browser and sent as one WhatsApp message ---------- */
const cart = (() => {
  const KEY = 'sirpi-cart';
  let items = [], dlg;
  try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch { items = []; }
  if (!Array.isArray(items)) items = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: the cart lasts for this visit */ } badge(); };
  const badge = () => {
    const n = items.reduce((t, i) => t + i.qty, 0);
    document.querySelectorAll('[data-count]').forEach(b => { b.textContent = n; b.hidden = !n; });
    document.querySelectorAll('[data-cart]').forEach(b => b.setAttribute('aria-label', `Open cart, ${n} ${n === 1 ? 'item' : 'items'}`));
  };
  const add = (id, qty = 1, opts = []) => {
    const same = items.find(i => i.id === id && JSON.stringify(i.opts) === JSON.stringify(opts));
    same ? same.qty = Math.min(999, same.qty + qty) : items.push({ id, qty, opts });
    save(); open();
  };
  async function open() {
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
    await render(); if (!dlg.open) dlg.showModal();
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
      <footer><p><span>Total${ask && total ? ' for priced items' : ''}</span><b>${total ? rupees(total) : 'On request'}</b></p><a class="btn" href="${esc(waLink(msg))}" target="_blank" rel="noopener">Send order on WhatsApp</a><small>No payment here. We confirm everything with you first.</small></footer>`
      : `<div class="empty"><p>Your cart is empty. Add a statue or a keychain to start an order.</p><a class="btn" href="products.html">See the products</a></div>`) + '</div>';
  }
  badge();
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cart]')) open();
    const b = e.target.closest('[data-add]'); if (b) add(b.dataset.add);
  });
  return { add, open };
})();

/* ---------- Page furniture ---------- */
{
  const menu = document.querySelector('.menu');
  document.addEventListener('click', e => { if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu.open = false; });

  // The page itself prints: a strand of filament grows under the header as you scroll
  const bar = document.querySelector('.prog i'), head = document.querySelector('.prog b');
  let max = 1, wide = 1, queued = false;
  const paint = () => {
    queued = false;
    const p = Math.min(1, Math.max(0, scrollY / max));
    bar.style.transform = `scaleX(${p})`; head.style.transform = `translate3d(${p * wide}px,0,0)`;
  };
  const size = () => { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); wide = document.documentElement.clientWidth; paint(); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  new ResizeObserver(size).observe(document.body); addEventListener('resize', size);
}
// Photos print in from the bottom the first time they come into view
const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .15 });
const watchPrints = (root = document) => root.querySelectorAll('.pr:not(.seen)').forEach(el => seen.observe(el));
watchPrints();
store.then(d => {
  wire();
  $('tel').innerHTML = d.store.phones.map(n => `<a href="tel:${esc(n.replace(/\s/g, ''))}">${esc(n)}</a>`).join('');
}, () => {});
