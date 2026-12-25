/* Offers, products and moving strips, all from data/products.json */
{
  let data, active = 'all', openId;
  const box = $('slices');

  // The shelf: every product is a strip, one is open at a time
  const slice = p => `
    <article class="sl" data-id="${esc(p.id)}">
      <img src="${esc(p.image)}" alt="" loading="lazy">
      <button class="tab" aria-expanded="false"><span>${esc(p.name)}</span></button>
      <div class="cap">
        <h3><a href="${esc(productUrl(p))}">${esc(p.name)}</a></h3>
        <p>${esc(p.note)}</p>
        <div><b>${priceText(p)}</b><button class="btn" data-add="${esc(p.id)}">Add to cart</button></div>
      </div>
    </article>`;
  function openSlice(id) {
    openId = id;
    box.querySelectorAll('.sl').forEach(s => {
      const on = s.dataset.id === id;
      s.classList.toggle('on', on);
      s.querySelector('.tab').setAttribute('aria-expanded', on);
      s.querySelector('.cap').inert = !on;
    });
  }
  let wait;
  box.addEventListener('pointerover', e => {
    const s = e.target.closest('.sl'); clearTimeout(wait);
    if (e.pointerType === 'mouse' && s && s.dataset.id !== openId) wait = setTimeout(() => openSlice(s.dataset.id), 110);
  });
  box.addEventListener('pointerleave', () => clearTimeout(wait));
  box.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) openSlice(t.parentElement.dataset.id); });

  const render = () => {
    const list = data.products.filter(p => active === 'all' || p.category === active);
    box.innerHTML = list.map(slice).join('');
    box.style.setProperty('--n', list.length);
    openSlice(list[0]?.id);
    $('tabs').innerHTML = [{ id: 'all', name: 'All' }, ...data.categories]
      .map(c => `<button data-c="${esc(c.id)}" aria-pressed="${c.id === active}">${esc(c.name)}</button>`).join('');
  };
  $('tabs').addEventListener('click', e => {
    if (!e.target.dataset.c) return;
    active = e.target.dataset.c; render();
    $('tabs').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });

  const colours = ['#ffffff', '#ffb27d', '#ffffff'];
  const minis = o => o.names.map((n, i) => flatKeychain(n, colours[i % 3])).join('');
  const offer = o => `
    <article class="offer">
      <div>
        <span class="amt">${esc(o.price)}</span>
        <h3>${esc(o.title)}</h3>
        <p>${esc(o.text)}</p>
        ${o.link?.startsWith('#') ? `<a class="btn" href="${esc(o.link)}">${esc(o.button)}</a>`
          : `<a class="btn" href="${esc(waLink(o.message))}" target="_blank" rel="noopener">${esc(o.button)}</a>`}
      </div>
      ${o.names ? `<div class="minis">${minis(o)}</div>` : `<img src="${esc(o.image)}" alt="">`}
    </article>`;

  // Two equal halves, each wider than the screen, make the loop seamless
  const loop = (el, html) => {
    el.innerHTML = html;
    const n = Math.max(1, Math.ceil(innerWidth * 1.2 / Math.max(el.scrollWidth, 300)));
    const half = html.repeat(n);
    el.innerHTML = half + `<div aria-hidden="true" style="display:contents">${half}</div>`;
  };

  // Offers slide on their own, loop forever, and stop while someone is reading
  function carousel(items) {
    const view = $('offers-view'), track = $('offerGrid'), n = items.length;
    let i = n, hold = false, sx = null;
    track.innerHTML = [0, 1, 2].map(k => items.map(offer).join('').replaceAll('<article', `<article data-k="${k}"`)).join('');
    track.querySelectorAll('[data-k="0"],[data-k="2"]').forEach(c => { c.setAttribute('aria-hidden', 'true'); c.querySelector('a').tabIndex = -1; });
    const place = smooth => {
      track.classList.toggle('jump', !smooth);
      const c = track.children[i];
      [...track.children].forEach((x, k) => x.classList.toggle('on', k === i));
      track.style.transform = `translateX(${view.clientWidth / 2 - c.offsetLeft - c.offsetWidth / 2}px)`;
    };
    const go = step => {
      if (i < n || i >= 2 * n) { i = n + (i % n); place(false); track.offsetWidth; }
      i += step; place(true);
    };
    $('oPrev').onclick = () => go(-1); $('oNext').onclick = () => go(1);
    view.onpointerenter = e => { if (e.pointerType === 'mouse') hold = true; };
    view.onpointerleave = () => hold = false;
    view.addEventListener('focusin', () => hold = true);
    view.addEventListener('focusout', () => hold = false);
    view.onpointerdown = e => sx = e.clientX;
    view.onpointerup = e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) go(e.clientX < sx ? 1 : -1); sx = null; };
    new ResizeObserver(() => place(false)).observe(view);
    if (!calm) setInterval(() => { if (!hold && !document.hidden) go(1); }, 3400);
  }

  // Reviews, one at a time
  function voices(list) {
    let i = 0;
    $('vTiles').innerHTML = list.map((r, k) => `<button data-k="${k}" aria-label="Review ${k + 1}"><img src="${esc(r.image)}" alt="" loading="lazy"></button>`).join('');
    const show = n => {
      i = (n + list.length) % list.length; const r = list[i];
      $('vText').textContent = r.text; $('vBy').textContent = `${r.name}, ${r.place}. ${r.item}`;
      $('vSample').hidden = !r.sample; $('vPos').textContent = `${i + 1} of ${list.length}`;
      [...$('vTiles').children].forEach((t, k) => t.setAttribute('aria-pressed', k === i));
    };
    $('vPrev').onclick = () => show(i - 1); $('vNext').onclick = () => show(i + 1);
    $('vTiles').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k); };
    show(0);
  }

  store.then(async d => {
    data = d; render(); voices(d.testimonials); carousel(d.offers);
    const strip = () => loop($('ticker'), d.ticker.map(t => `<span>${esc(t)}</span>`).join(''));
    strip();
    // Arriving from another page: settle on the section once content has its height
    if (location.hash && !location.hash.startsWith('#studio-')) document.querySelector(location.hash)?.scrollIntoView();
    await fontsReady; strip();
    document.querySelectorAll('.offer .minis').forEach(m => m.innerHTML = minis(d.offers.find(o => o.names)));
  }).catch(() => $('status').textContent = loadError());
}
