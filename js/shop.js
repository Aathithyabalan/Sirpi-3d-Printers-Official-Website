/* Offers, products and moving strips, all from data/products.json */
{
  let data, active = 'all', list = [], slabs = [], pos = 0, goal = 0, speed = 0, raf = 0, shown = -1, w = 320;
  const box = $('slices'), now = $('front');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Products are thick printed slabs in a 3D row. `pos` is the slab in front; it eases towards `goal`
  const loops = () => list.length > 4;
  const wrap = i => ((i % list.length) + list.length) % list.length;
  function place() {
    const n = list.length;
    slabs.forEach((s, i) => {
      let d = i - pos;
      if (loops()) d = ((d + n / 2) % n + n) % n - n / 2;
      const a = Math.abs(d), side = Math.sign(d), near = Math.min(1, a), far = Math.max(0, a - 1);
      s.style.transform = `translate3d(${side * (near * .86 + far * .5) * w}px,0,${-near * w * .42 - far * w * .3}px) rotateY(${-side * near * 46}deg)`;
      s.style.opacity = Math.max(0, Math.min(1, (loops() ? Math.min(4, n / 2) : 9) - a));
      s.style.zIndex = 50 - Math.round(a * 4);
      s.firstElementChild.style.opacity = Math.min(.5, near * .22 + far * .12);
    });
    const front = wrap(Math.round(pos));
    if (front !== shown) { shown = front; caption(); }
  }
  function step() {
    raf = 0;
    speed = (speed + (goal - pos) * .055) * .74; pos += speed;
    if (Math.abs(goal - pos) < .001 && Math.abs(speed) < .001) { pos = goal; speed = 0; place(); return; }
    place(); raf = requestAnimationFrame(step);
  }
  const go = to => {
    goal = loops() ? to : Math.max(0, Math.min(list.length - 1, to));
    if (calm) { pos = goal; place(); } else raf ||= requestAnimationFrame(step);
  };
  function caption() {
    const p = list[shown];
    slabs.forEach((s, i) => s.classList.toggle('on', i === shown));
    now.innerHTML = `
      <div class="who"><h3><a href="${esc(productUrl(p))}">${esc(p.name)}</a></h3><p>${esc(p.note)}</p></div>
      <div class="take"><b>${priceText(p)}</b><button class="btn" data-add="${esc(p.id)}">Add to cart</button><a class="btn line" href="${esc(productUrl(p))}">See details</a></div>
      <div class="arrows"><button data-go="-1" aria-label="Previous product">←</button><button data-go="1" aria-label="Next product">→</button><span>${shown + 1} of ${list.length}</span><a href="products.html">See all products</a></div>`;
  }
  now.addEventListener('click', e => {
    const d = e.target.closest('[data-go]')?.dataset.go; if (!d) return;
    go(Math.round(goal) + +d);
    // The caption is redrawn as slabs pass, so hand the keyboard focus back to the same arrow
    setTimeout(() => document.activeElement === document.body && now.querySelector(`[data-go="${d}"]`)?.focus({ preventScroll: true }), 450);
  });
  box.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(Math.round(goal) + d); } });

  let drag = null;
  box.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, from: pos, moved: 0, last: e.clientX, t: e.timeStamp, v: 0 }; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved < 6) return;
    if (!box.classList.contains('held')) box.classList.add('held');
    drag.v = drag.v * .6 + (e.clientX - drag.last) / Math.max(1, e.timeStamp - drag.t) * .4; drag.last = e.clientX; drag.t = e.timeStamp;
    let to = drag.from - dx / (w * .8);
    if (!loops()) to = Math.max(-.3, Math.min(list.length - .7, to));
    goal = pos = to; speed = 0; place();
  });
  const drop = e => {
    if (!drag) return; const d = drag; drag = null; box.classList.remove('held');
    if (d.moved > 6) return go(Math.round(pos - Math.max(-1.6, Math.min(1.6, d.v * 1.1))));
    if (e.type !== 'pointerup') return;
    const s = e.target.closest?.('.slab3'); if (!s || !box.contains(s)) return;
    const i = slabs.indexOf(s);
    if (i === shown) return location.assign(productUrl(list[i]));
    let by = i - wrap(Math.round(goal)); if (loops()) { if (by > list.length / 2) by -= list.length; if (by < -list.length / 2) by += list.length; }
    go(Math.round(goal) + by);
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  const render = () => {
    list = data.products.filter(p => active === 'all' || p.category === active);
    box.innerHTML = list.map(p => `<div class="slab3" aria-hidden="true"${p.category === 'statues' ? ' style="--y:0%"' : ''}><i class="dim"></i><img src="${esc(photo(p.image))}" alt="" draggable="false" decoding="async"></div>`).join('');
    slabs = [...box.children]; shown = -1; speed = 0;
    // A filter lands with a short roll in
    goal = loops() || list.length < 3 ? 0 : 1; pos = calm ? goal : goal - (loops() ? 1.6 : 1);
    w = slabs[0]?.offsetWidth || 320; place(); go(goal);
    $('tabs').innerHTML = [{ id: 'all', name: 'All' }, ...data.categories]
      .map(c => `<button data-c="${esc(c.id)}" aria-pressed="${c.id === active}">${esc(c.name)}</button>`).join('');
  };
  new ResizeObserver(() => { if (slabs[0]) { w = slabs[0].offsetWidth; place(); } }).observe(box);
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
      ${o.names ? `<div class="minis"></div>` : `<img src="${esc(photo(o.image))}" alt="">`}
    </article>`;

  // Two equal halves, each wider than the screen, make the loop seamless. Measured once for both copies
  const loop = (els, html) => {
    els[0].innerHTML = html;
    const half = html.repeat(Math.max(1, Math.ceil(innerWidth * 1.2 / Math.max(els[0].scrollWidth, 300))));
    els.forEach(el => el.innerHTML = half + `<div aria-hidden="true" style="display:contents">${half}</div>`);
  };

  // Offers slide on their own, loop forever, and stop while someone is reading
  function carousel(items) {
    const view = $('offers-view'), track = $('offerGrid'), n = items.length;
    let i = n, hold = false, sx = null;
    track.innerHTML = [0, 1, 2].map(k => items.map(offer).join('').replaceAll('<article', `<article data-k="${k}"`)).join('');
    track.querySelectorAll('[data-k="0"],[data-k="2"]').forEach(c => { c.setAttribute('aria-hidden', 'true'); c.querySelector('a').tabIndex = -1; });
    fontsReady.then(() => { const o = items.find(o => o.names); if (o) { const m = minis(o); track.querySelectorAll('.minis').forEach(e => e.innerHTML = m); } });
    let seen = false; new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(view);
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
    if (!calm) setInterval(() => { if (seen && !hold && !document.hidden) go(1); }, 3400);
  }

  // Reviews, one at a time
  // Every review is a different card, made like the thing that was bought, and each moves in its own way.
  // They take turns; "card" in the data picks the kind: print, tag, slot, key or gift
  function voices(list) {
    const row = $('wallet'), kinds = ['print', 'tag', 'slot', 'key', 'gift'];
    const star = on => `<svg viewBox="0 0 48 48" class="${on ? 'on' : ''}"><path d="M24 4l6 13.5 14.5 1.6-10.8 9.9 3 14.5L24 36.2 11.3 43.5l3-14.5L3.5 19.1 18 17.5z"/></svg>`;
    const extra = {
      print: $('rvNoz').innerHTML.replace('<svg', '<svg class="noz"'),
      tag: '<svg class="ring" viewBox="0 0 60 70" aria-hidden="true"><circle cx="30" cy="26" r="21" fill="none" stroke="#8d97ad" stroke-width="5"/><path d="M12 15a21 21 0 0 1 18-10" fill="none" stroke="#fff" stroke-width="2"/></svg>',
      slot: '<img class="parks" src="assets/cars/orange.webp" alt="" loading="lazy">',
      key: '',
      gift: '<span class="lid"><svg viewBox="0 0 90 44" aria-hidden="true"><path d="M45 38C20 40 4 26 12 12s28 4 33 26C50 16 70-2 78 12S70 40 45 38z" fill="#2142d6"/><circle cx="45" cy="36" r="7" fill="#0a1020"/></svg></span>'
    };
    row.innerHTML = list.map((r, i) => {
      const kind = kinds.includes(r.card) ? r.card : kinds[i % 5];
      return `<article class="rv ${kind}">${kind === 'gift' ? `<img class="pop" src="${esc(photo(r.image))}" alt="">` : ''}<div class="body"><div class="five" role="img" aria-label="${r.rating || 5} out of 5 stars">${[1, 2, 3, 4, 5].map(k => star(k <= (r.rating || 5))).join('')}</div><blockquote>${r.text.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</blockquote><div class="who"><img src="${esc(photo(r.image))}" alt="" width="46" height="46" loading="lazy"><p><b>${esc(r.name)}</b>, ${esc(r.place)}<br>${r.product ? `<a href="product.html?id=${esc(r.product)}">${esc(r.item)}</a>` : esc(r.item)}</p></div>${r.sample ? '<small>Sample review, to be replaced</small>' : ''}</div>${extra[kind]}</article>`;
    }).join('') + `<article class="rv yours"><svg class="edge" aria-hidden="true"><rect x="2" y="2" rx="3"/></svg><div class="body"><blockquote>This card is waiting for you.</blockquote><p>Bought something from us? Tell us how it went.</p><a class="btn" href="${esc(waLink('Hi Sirpi, here is my review: '))}" target="_blank" rel="noopener">Send your review</a></div></article>`;
    const cards = [...row.children];
    let k = -1, timer, hands = false;
    function play(card) {
      if (calm) return;
      card.classList.remove('act'); void card.offsetWidth; card.classList.add('act');
      const words = [...card.querySelectorAll('blockquote span')], pace = card.matches('.print') ? 95 : card.matches('.key') ? 110 : 0;
      if (pace) words.forEach((w, i) => w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: i * pace, fill: 'backwards' }));
      const noz = card.querySelector('.noz');
      if (noz) { // it follows the words as they appear, then lifts away
        const path = words.flatMap(w => [[w.offsetLeft, w.offsetTop], [w.offsetLeft + w.offsetWidth, w.offsetTop]]).map(([x, y], i) => ({ transform: `translate3d(${x}px,${y + 14 - (i % 2 ? 4 : 0)}px,0)`, opacity: 1 }));
        path.forEach((f, i) => f.offset = i / path.length * .9);
        noz.animate([...path, { ...path.at(-1), offset: .9 }, { transform: `translateY(-50px) ${path.at(-1).transform}`, opacity: 0, offset: 1 }], { duration: words.length * pace / .9 });
      }
    }
    const show = (i, scroll) => {
      k = (i + cards.length) % cards.length; const c = cards[k], l = c.offsetLeft - row.offsetLeft, pad = parseFloat(getComputedStyle(row).paddingLeft);
      if (scroll && (l < row.scrollLeft || l + c.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollTo({ left: l - pad, behavior: calm ? 'auto' : 'smooth' });
      play(c);
    };
    const mine = () => { hands = true; clearInterval(timer); };
    const step = d => { mine(); const w = cards[1].offsetLeft - cards[0].offsetLeft, max = row.scrollWidth - row.clientWidth, at = row.scrollLeft; row.scrollTo({ left: d > 0 && at > max - 8 ? 0 : d < 0 && at < 8 ? max : at + d * w, behavior: calm ? 'auto' : 'smooth' }); };
    $('rvNext').addEventListener('click', () => step(1)); $('rvPrev').addEventListener('click', () => step(-1));
    row.addEventListener('pointerdown', mine, { passive: true });
    row.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) mine(); }, { passive: true });
    cards.forEach(c => { c.addEventListener('pointerenter', e => e.pointerType === 'mouse' && play(c)); c.addEventListener('click', e => e.target.closest('a') || play(c)); });
    // After a swipe, whichever card is in the middle has its turn
    let rest; row.addEventListener('scroll', () => { if (!hands) return; clearTimeout(rest); rest = setTimeout(() => { const m = row.scrollLeft + row.clientWidth / 2; play(cards.reduce((a, c) => Math.abs(c.offsetLeft - row.offsetLeft + c.offsetWidth / 2 - m) < Math.abs(a.offsetLeft - row.offsetLeft + a.offsetWidth / 2 - m) ? c : a)); }, 140); }, { passive: true });
    new IntersectionObserver(([e]) => {
      clearInterval(timer); row.classList.toggle('still', !e.isIntersecting);
      if (!e.isIntersecting || hands || calm) return;
      if (k < 0) show(0); timer = setInterval(() => document.hidden || row.matches(':hover,:focus-within') || show(k + 1, true), 3000);
    }, { threshold: .35 }).observe(row);
  }

  store.then(async d => {
    data = d; render();
    // Each part stands alone: a fault in one is logged and never hides the others or blames the products
    const part = f => { try { f(); } catch (e) { console.error(e); } };
    near($('reviews'), () => part(() => voices(d.testimonials))); near($('offers'), () => part(() => carousel(d.offers)));
    // Two copies move together: outlines on the right of the nozzle, solid words on the left of it
    const pieces = ['lighthouse-0', 'rack-1', 'temple-0', 'vase-0', 'statue-1', 'rocket-0', 'tree-0'];
    const strip = () => loop([$('tickerRaw'), $('ticker')], d.ticker.map((t, i) => `<span>${esc(t)}<img src="assets/town/${pieces[i % pieces.length]}.webp" alt=""></span>`).join(''));
    // Arriving from another page: settle on the section once content has its height
    if (location.hash && !location.hash.startsWith('#studio-')) document.querySelector(location.hash)?.scrollIntoView();
    fontsReady.then(() => part(strip));
  }).catch(e => { console.error(e); $('status').textContent = loadError(); });
}
