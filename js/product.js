/* One product, chosen by ?id= in the address: a spinning photo slab beside an order builder */
{
  const page = $('page'), id = new URLSearchParams(location.search).get('id');
  const FILAMENT = [['Copper', '#a8573a'], ['Gold', '#d9a93a'], ['White', '#f4f4f1'], ['Black', '#1d2230'], ['Saffron', '#e87a2e']];
  store.then(d => {
    const p = d.products.find(x => x.id === id);
    if (!p) {
      page.innerHTML = '<div class="lost"><h1>We could not find that product</h1><p>It may have been renamed or removed.</p><a class="btn" href="products.html">See all products</a></div>';
      return;
    }
    document.title = `${p.name} | Sirpi 3D Printers`;
    document.querySelectorAll('.top [data-wa],.dock [data-wa],.menu [data-wa]').forEach(a => setWa(a, `Hi Sirpi, I have a question about the ${p.name}.`));
    const cat = d.categories.find(c => c.id === p.category), pics = (p.images?.length ? p.images : [p.image]), priced = p.price != null;
    const others = [...d.products.filter(x => x !== p && x.category === p.category), ...d.products.filter(x => x.category !== p.category)];
    const pair = others.slice(0, 2), key = p.category === 'keychains', ship = /shipping included/i.test(p.note), fields = p.fields || [], vals = fields.map(() => '');
    const specs = [['Type', cat?.name || 'Product'], ...(p.specs || []), ['Made by', '3D printing, layer by layer'], ['Made in', 'Pondicherry'], ['Personalised', fields.length ? 'Yes' : 'Ask us'], ['Payment', 'Agreed on WhatsApp'], ['Delivery', ship ? 'Shipping included' : 'Agreed on WhatsApp']];

    const control = (f, i) => {
      const n = esc(f.label);
      if (/size/i.test(f.label)) return `<div class="ctl size"><div class="lab"><label for="f${i}">${n}</label><output id="o${i}">Not sure yet</output></div>
        <div class="gauge"><input type="range" id="f${i}" data-kind="size" data-i="${i}" min="10" max="60" value="20" aria-describedby="sz${i}">
          <svg viewBox="0 0 96 104" aria-hidden="true"><path d="M0 103.500H96" stroke="currentColor"/><g class="man"><path d="M-9 0V-6H9V0ZM-7-6C-8-30-9-44-6-64 -9-68-9-76-6-79A6.500 6.500 0 1 1 6-79C9-76 9-68 6-64 9-44 8-30 7-6Z" fill="var(--blue)"/></g><rect x="66" y="78" width="13" height="25" rx="2.500" fill="none" stroke="currentColor" stroke-width="1.500"/></svg></div>
        <p id="sz${i}">Shown next to a phone. We confirm the size with you.</p></div>`;
      if (/colou?r/i.test(f.label)) return `<div class="ctl"><div class="lab"><span id="l${i}">${n}</span><output id="o${i}">Choose one</output></div>
        <div class="reels" role="group" aria-labelledby="l${i}">${FILAMENT.map(c => `<button data-kind="colour" data-i="${i}" data-v="${c[0]}" aria-pressed="false" aria-label="${c[0]}" style="--c:${c[1]}"></button>`).join('')}
        <input id="f${i}" data-kind="other" data-i="${i}" maxlength="${Number(f.max) || 40}" placeholder="Another colour" aria-label="Another colour" autocomplete="off"></div></div>`;
      return `<div class="ctl"><div class="lab"><label for="f${i}">${n}</label></div><input id="f${i}" data-kind="text" data-i="${i}" maxlength="${Number(f.max) || 40}" placeholder="${esc(f.hint)}" autocomplete="off">${p.make === 'name' && /name/i.test(f.label) ? '<div class="live" id="live" aria-hidden="true"></div>' : ''}</div>`;
    };

    page.innerHTML = `
      <div class="px">
        <div class="show" id="show">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="products.html">Products</a>${cat ? `<span>/</span><a href="products.html?category=${encodeURIComponent(cat.id)}">${esc(cat.name)}</a>` : ''}</nav>
          <div class="block" id="block" role="img" aria-label="${esc(p.name)}, photo"><div class="fc"><img alt="" draggable="false"></div><div class="fc back"><img alt="" draggable="false"></div><i></i><i></i></div>
          ${pics.length > 1 ? `<div class="turn"><button data-t="-1" aria-label="Previous photo">←</button><button data-t="1" aria-label="Next photo">→</button><span id="count" role="status"></span></div>` : ''}
        </div>
        <div class="build">
          <h1>${esc(p.name)}</h1>
          <p class="sub">${esc(p.note)}</p>
          <div id="fields">${fields.map(control).join('')}</div>
          ${p.make ? `<a class="go2" href="index.html#studio-${esc(p.make)}">${esc(p.makeText || 'Design it in 3D')}<span aria-hidden="true">→</span></a>` : ''}
          <div class="till">
            <div class="cost"><b>${priced ? rupees(p.price) : 'Price on request'}</b><small id="sum" role="status"></small></div>
            <div class="stepper"><button data-q="-1" aria-label="One less">−</button><input id="qty" aria-label="Quantity" inputmode="numeric" value="1" maxlength="3"><button data-q="1" aria-label="One more">+</button></div>
            <div class="paybtns"><button class="btn" id="add">Add to cart</button><a class="btn wa" id="now">Buy on WhatsApp</a></div>
          </div>
        </div>
      </div>

      <section class="about"><h2>${esc(p.description || p.note)}</h2>
        <div><ul>${(p.points || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul><dl>${specs.map(s => `<div><dt>${esc(s[0])}</dt><dd>${esc(s[1])}</dd></div>`).join('')}</dl></div></section>

      <section class="pairup"><div class="hd"><h2>Goes well together</h2><p id="fSum"></p></div>
        <div class="set">${[p, ...pair].map((x, i) => `<label><input type="checkbox" checked data-f="${esc(x.id)}"${i ? '' : ' disabled'}><img src="${esc(photo(x.image))}" alt="" loading="lazy"><span>${esc(x.name)}<b>${priceText(x)}</b></span></label>`).join('')}</div>
        <button class="btn white" id="fAdd">Add all to cart</button></section>

      <section class="more"><h2>More from the shelf</h2><div class="reel">${others.map(x => `<a href="${esc(productUrl(x))}"><img src="${esc(photo(x.image))}" alt="" loading="lazy"><span>${esc(x.name)}</span><b>${priceText(x)}</b></a>`).join('')}</div></section>

      <section class="revs" id="reviews"><h2>Bought one? Be the first to review it.</h2>
        <div class="rate"><div class="stars" id="stars" role="group" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-pressed="false" aria-label="${n} star${n > 1 ? 's' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6 13.500 14.500 1.600-10.800 9.900 3 14.500L24 36.200 11.300 43.500l3-14.500L3.500 19.100 18 17.500z"/></svg></button>`).join('')}</div>
        <a class="sendrev" id="rev"><span id="revT">Write a review</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></div></section>
      <div class="foot-buy"><div><b>${priceText(p)}</b><button class="incart" data-cart data-incart hidden></button></div><button class="btn" id="add2">Add to cart</button></div>`;

    // The bottom buy bar appears only once the main price and buttons have scrolled away
    new IntersectionObserver(([e]) => document.querySelector('.foot-buy').classList.toggle('buyon', !e.isIntersecting), { rootMargin: '0px 0px 99999px 0px' }).observe(document.querySelector('.till'));

    /* Order builder */
    const qty = $('qty'), box = $('fields'), count = () => Math.max(1, Math.min(999, parseInt(qty.value) || 1));
    const opts = () => fields.map((f, i) => [f.label, vals[i]]).filter(o => o[1]);
    function update() {
      const n = count(), bulk = key && n >= 10;
      $('sum').textContent = [priced && n > 1 ? `Total ${rupees(p.price * n)}` : ship ? 'Shipping included' : priced ? 'For one piece' : 'We reply with a price', bulk ? 'ask for the bulk offer' : key ? 'bulk offer from 10' : ''].filter(Boolean).join(', ');
      setWa($('now'), ['Hi Sirpi, I would like to order:', `${p.name} x ${n}`, ...opts().map(o => `${o[0]}: ${o[1]}`), priced ? `Listed price: ${rupees(p.price)} each` : 'Please share the price.', bulk ? 'Please share the bulk offer.' : ''].filter(Boolean).join('\n'));
    }
    const man = box.querySelector('.man'), stand = cm => man?.setAttribute('transform', `translate(32 103) scale(${(cm * 1.68 / 86).toFixed(3)})`);
    stand(20);
    const live = $('live'), draw = () => { if (live) live.innerHTML = flatKeychain(box.querySelector('[data-kind=text]').value.trim() || 'Your name', '#ffb27d'); };
    if (live) { draw(); fontsReady.then(draw); }
    box.addEventListener('input', e => {
      const t = e.target, i = t.dataset.i;
      if (t.dataset.kind === 'size') { vals[i] = `${t.value} cm tall`; $('o' + i).textContent = `${t.value} cm`; t.style.setProperty('--p', (t.value - 10) / 50); stand(+t.value); }
      else vals[i] = t.value.trim();
      if (t.dataset.kind === 'other') { choose(t.parentElement); $('o' + i).textContent = vals[i] || 'Choose one'; }
      if (t.dataset.kind === 'text') draw();
      update();
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-kind=colour]'); if (!b) return;
      const i = b.dataset.i; choose(b.parentElement, b); $('f' + i).value = ''; vals[i] = b.dataset.v; $('o' + i).textContent = b.dataset.v; update();
    });
    qty.addEventListener('input', update); qty.addEventListener('change', () => { qty.value = count(); update(); });
    document.querySelector('.stepper').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      qty.value = Math.max(1, count() + +b.dataset.q); update();
    });
    update();
    const done = b => { b.classList.add('okd'); b.textContent = 'Added'; clearTimeout(b.t); b.t = setTimeout(() => { b.classList.remove('okd'); b.textContent = b.id === 'fAdd' ? 'Add all to cart' : 'Add to cart'; }, 1800); };
    $('add').onclick = $('add2').onclick = e => { cart.add(p.id, count(), opts(), e.currentTarget); done(e.currentTarget); };
    cart.refresh();
    // Tap a star to rate; the button then carries that rating into the WhatsApp message
    const stars = $('stars');
    const rate = n => {
      [...stars.children].forEach((b, i) => { b.classList.toggle('on', i < n); b.setAttribute('aria-pressed', i + 1 === n); b.style.transitionDelay = i < n ? i * 45 + 'ms' : '0ms'; });
      $('revT').textContent = n ? `Send my ${n} star review` : 'Write a review';
      setWa($('rev'), `Hi Sirpi, here is my review of the ${p.name}.${n ? `\nRating: ${n} out of 5` : ''}\nReview: `);
    };
    rate(0);
    stars.addEventListener('click', e => { const b = e.target.closest('button'); if (b) rate(+b.dataset.n); });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { stars.classList.add('hi'); o.disconnect(); } }, { threshold: .6 }).observe(stars);

    const picked = () => [...document.querySelectorAll('[data-f]:checked')].map(c => d.products.find(x => x.id === c.dataset.f));
    const sumSet = () => {
      const l = picked(), t = l.reduce((a, x) => a + (x.price || 0), 0), ask = l.filter(x => x.price == null).length;
      $('fSum').textContent = `${l.length} ${l.length === 1 ? 'item' : 'items'}. ${t ? `Listed total ${rupees(t)}` : ''}${t && ask ? ', plus ' : ''}${ask ? `${ask} priced on request` : ''}`;
    };
    document.querySelector('.set').addEventListener('change', sumSet); sumSet();
    $('fAdd').onclick = e => { const l = picked(); l.forEach((x, i) => cart.add(x.id, 1, x === p ? opts() : [], i ? null : e.currentTarget)); if (l.length) done(e.currentTarget); };

    /* Photo slab: every half turn shows the next photo. The picture swaps while the slab is edge-on, so it is never seen */
    const show = $('show'), block = $('block'), faces = [...block.querySelectorAll('.fc')], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ratio = pics.map(() => .8); let angle = calm ? 0 : -70, goal = 0, v = 0, raf = 0, side = null, drag = null, sw = 0, sh = 0;
    const wrap = k => ((k % pics.length) + pics.length) % pics.length;
    const fit = () => { sw = show.clientWidth; sh = show.clientHeight; side = null; paint(); };
    function paint() {
      const k = Math.round(angle / 180);
      if (k !== side) {
        side = k; const i = wrap(k), im = faces[Math.abs(k % 2)].firstElementChild, h = Math.min(sh * .74, sw * .72 / ratio[i]);
        if (im.getAttribute('src') !== pics[i]) im.src = pics[i];
        block.style.width = h * ratio[i] + 'px'; block.style.height = h + 'px';
        if ($('count')) $('count').textContent = `${i + 1} of ${pics.length}`;
      }
      block.style.transform = `translate(-50%,-50%) rotateX(${Math.sin(angle / 180 * Math.PI) * 4}deg) rotateY(${angle}deg)`;
    }
    const step = () => {
      raf = 0; v = (v + (goal - angle) * .045) * .78; angle += v;
      if (Math.abs(goal - angle) < .05 && Math.abs(v) < .05) { angle = goal; v = 0; return paint(); }
      paint(); raf = requestAnimationFrame(step);
    };
    const turn = to => { goal = to; if (calm) { angle = goal; paint(); } else raf ||= requestAnimationFrame(step); };
    pics.forEach((s, i) => { const im = new Image(); im.onload = () => { ratio[i] = Math.max(.42, im.naturalWidth / im.naturalHeight); if (wrap(side || 0) === i) { side = null; paint(); } }; im.src = s; });
    new ResizeObserver(fit).observe(show); fit(); turn(0);
    show.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) turn(Math.round(goal / 180) * 180 + +b.dataset.t * 180); });
    const zoom = e => {
      const im = faces[Math.abs(side % 2)].firstElementChild, r = block.getBoundingClientRect();
      let x = (e.clientX - r.left) / r.width * 100; const y = (e.clientY - r.top) / r.height * 100;
      im.style.transformOrigin = `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%`; block.classList.add('near');
    };
    const far = () => block.classList.remove('near');
    block.addEventListener('pointerdown', e => { if (e.button) return; far(); drag = { x: e.clientX, a: angle, last: e.clientX, m: 0 }; block.setPointerCapture(e.pointerId); });
    block.addEventListener('pointermove', e => {
      if (drag) { drag.m = Math.max(drag.m, Math.abs(e.clientX - drag.x)); cancelAnimationFrame(raf); raf = 0; angle = drag.a + (e.clientX - drag.x) / sw * 300; v = (e.clientX - drag.last) / sw * 300; drag.last = e.clientX; paint(); }
      else if (e.pointerType === 'mouse' && Math.abs(goal - angle) < 1) zoom(e);
    });
    const drop = () => { if (!drag) return; const from = Math.round(drag.a / 180), move = angle + v * 6 - from * 180; drag = null; turn((from + (Math.abs(move) > 40 ? Math.sign(move) : 0)) * 180); };
    block.addEventListener('pointerup', drop); block.addEventListener('pointercancel', drop); block.addEventListener('pointerleave', far);
  }).catch(e => { console.error(e); page.innerHTML = `<p role="status">${loadError()}</p>`; });
}
