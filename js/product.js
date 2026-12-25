/* One product, chosen by ?id= in the address, laid out like a marketplace listing */
{
  const page = $('page'), id = new URLSearchParams(location.search).get('id');
  store.then(d => {
    const p = d.products.find(x => x.id === id);
    if (!p) {
      page.innerHTML = '<div class="lost"><h1>We could not find that product</h1><p>It may have been renamed or removed.</p><a class="btn" href="products.html">See all products</a></div>';
      return;
    }
    document.title = `${p.name} | Sirpi 3D Printers`;
    const cat = d.categories.find(c => c.id === p.category), pics = p.images?.length ? p.images : [p.image], priced = p.price != null;
    const others = [...d.products.filter(x => x !== p && x.category === p.category), ...d.products.filter(x => x.category !== p.category)];
    const pair = others.slice(0, 2), key = p.category === 'keychains';
    const money = x => x.price == null ? '<span class="ask">Price on request</span>' : `<span class="amt"><sup>₹</sup>${Number(x.price).toLocaleString('en-IN')}</span>`;
    const specs = [['Brand', 'Sirpi 3D Printers'], ['Type', cat?.name || 'Product'], ...(p.specs || []), ['Made by', '3D printing'], ['Made in', 'Pondicherry'], ['Personalised', p.fields?.length ? 'Yes' : 'Ask us']];
    const icon = path => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.500" aria-hidden="true">${path}</svg>`;
    const perks = [[icon('<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>'), '3D printed'], [icon('<path d="M4 20l4-1L20 7l-3-3L5 16z"/>'), 'Personalised'], [icon('<path d="M4 5h16v11H9l-5 4z"/>'), 'Order by chat'],
      ...(/shipping included/i.test(p.note) ? [[icon('<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="6.500" cy="17.500" r="1.800"/><circle cx="17.500" cy="17.500" r="1.800"/>'), 'Shipping included']] : []), ...(key ? [[icon('<path d="M4 7h7v7H4zM13 7h7v7h-7zM8 14h8v6H8z"/>'), 'Bulk offers']] : [])];

    page.innerHTML = `
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="products.html">Products</a>${cat ? `<span>/</span><a href="products.html?category=${encodeURIComponent(cat.id)}">${esc(cat.name)}</a>` : ''}</nav>
      <div class="az">
        <div class="gal${pics.length > 1 ? '' : ' one'}">
          <div class="thumbs" id="thumbs">${pics.map((s, i) => `<button aria-pressed="${!i}" data-i="${i}" aria-label="Photo ${i + 1} of ${pics.length}"><img src="${esc(s)}" alt=""></button>`).join('')}</div>
          <div class="view" id="view">${pics.map((s, i) => `<div><img src="${esc(s)}" alt="${esc(p.name)}, photo ${i + 1}" draggable="false"></div>`).join('')}<i class="lens" id="lens"></i></div>
          <p class="tip2">Roll over the image to zoom in</p>
        </div>
        <div class="zoom" id="zoom" aria-hidden="true"><img alt=""></div>
        <div class="ttl"><h1>${esc(p.name)}, ${esc(p.note)}</h1><a href="products.html">Visit the Sirpi store</a><p><a href="#reviews">No reviews yet. Be the first to write one</a></p></div>
        <div class="opt">
          <div class="pay">${money(p)}<p>${priced ? (/shipping included/i.test(p.note) ? 'Shipping included' : 'Price for one piece') : 'We send you the price on WhatsApp'}</p></div>
          ${key ? '<div class="deal"><b>Bulk offer</b>Order 10 or more pieces and ask for the bulk price.</div>' : ''}
          <div class="perks">${perks.map(k => `<div>${k[0]}<span>${k[1]}</span></div>`).join('')}</div>
          <div class="fields" id="fields">${(p.fields || []).map((f, i) => `<div><label for="f${i}">${esc(f.label)}</label><input id="f${i}" maxlength="${Number(f.max) || 40}" placeholder="${esc(f.hint)}" autocomplete="off"></div>`).join('')}</div>
          ${p.make ? `<a class="link" href="index.html#studio-${esc(p.make)}">${esc(p.makeText || 'Design it in 3D')} ›</a>` : ''}
        </div>
        <aside class="buy" aria-label="Buy">
          ${money(p)}
          <p>Delivery details are agreed with you on WhatsApp.</p>
          <p class="stock">Made to your order</p>
          <label class="sel">Quantity: <select id="qty">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 50, 100].map(n => `<option>${n}</option>`).join('')}</select></label>
          <p class="sum" id="sum" role="status"></p>
          <button class="pill" id="add">Add to cart</button>
          <a class="pill now" id="now">Buy now on WhatsApp</a>
          <dl><dt>Sold by</dt><dd>Sirpi 3D Printers</dd><dt>Payment</dt><dd>Agreed on WhatsApp</dd></dl>
        </aside>
        <div class="mid">
          <table>${specs.slice(0, 6).map(s => `<tr><th>${esc(s[0])}</th><td>${esc(s[1])}</td></tr>`).join('')}</table>
          <h2>About this item</h2>
          <ul>${(p.points || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
      </div>

      <section class="fbt"><h2>Order together</h2>
        <div class="set">${[p, ...pair].map((x, i) => `${i ? '<span class="plus">+</span>' : ''}<label><input type="checkbox" checked data-f="${esc(x.id)}"${i ? '' : ' disabled'}><img src="${esc(x.image)}" alt=""><span>${i ? '' : '<b>This item: </b>'}${esc(x.name)}</span>${money(x)}</label>`).join('')}
          <div class="all"><p id="fSum"></p><button class="pill" id="fAdd">Add all to cart</button></div></div></section>

      <section><h2>Products related to this item</h2><div class="reel">${others.map(x => `<a href="${esc(productUrl(x))}"><img src="${esc(x.image)}" alt="" loading="lazy"><span>${esc(x.name)}</span>${money(x)}</a>`).join('')}</div></section>

      <section class="desc"><h2>Product description</h2><p>${esc(p.description || p.note)}</p></section>
      <section class="info"><h2>Product information</h2><table>${specs.map(s => `<tr><th>${esc(s[0])}</th><td>${esc(s[1])}</td></tr>`).join('')}</table></section>

      <section class="revs" id="reviews"><div><h2>Customer reviews</h2><p>No reviews yet</p>${[5, 4, 3, 2, 1].map(n => `<div class="hist"><span>${n} star</span><i></i><span>0%</span></div>`).join('')}</div>
        <div><h3>Review this product</h3><p>Share your thoughts with other customers.</p><a class="pill out" id="rev">Write a review on WhatsApp</a></div></section>
      <div class="foot-buy"><div>${money(p)}</div><button class="pill" id="add2">Add to cart</button></div>`;

    const qty = $('qty'), opts = () => (p.fields || []).map((f, i) => [f.label, $('f' + i).value.trim()]).filter(o => o[1]);
    function update() {
      const n = +qty.value, bulk = key && n >= 10;
      $('sum').textContent = [priced && n > 1 ? `Total ${rupees(p.price * n)}` : '', bulk ? 'Ask us for the bulk offer' : ''].filter(Boolean).join('. ');
      setWa($('now'), ['Hi Sirpi, I would like to order:', `${p.name} x ${n}`, ...opts().map(o => `${o[0]}: ${o[1]}`), priced ? `Listed price: ${rupees(p.price)} each` : 'Please share the price.', bulk ? 'Please share the bulk offer.' : ''].filter(Boolean).join('\n'));
    }
    $('fields').addEventListener('input', update); qty.addEventListener('change', update); update();
    $('add').onclick = $('add2').onclick = () => cart.add(p.id, +qty.value, opts());
    setWa($('rev'), `Hi Sirpi, here is my review of the ${p.name}: `);

    const picked = () => [...document.querySelectorAll('[data-f]:checked')].map(c => d.products.find(x => x.id === c.dataset.f));
    const sumSet = () => {
      const l = picked(), t = l.reduce((a, x) => a + (x.price || 0), 0), ask = l.filter(x => x.price == null).length;
      $('fSum').textContent = `${l.length} ${l.length === 1 ? 'item' : 'items'}. ${t ? `Listed total ${rupees(t)}` : ''}${t && ask ? ', plus ' : ''}${ask ? `${ask} priced on request` : ''}`;
    };
    document.querySelector('.set').addEventListener('change', sumSet); sumSet();
    $('fAdd').onclick = () => picked().forEach(x => cart.add(x.id, 1, x === p ? opts() : []));

    /* Gallery: swipe on touch, roll-over thumbnails and zoom with a mouse */
    const view = $('view'), thumbs = $('thumbs'), lens = $('lens'), zoom = $('zoom'), big = zoom.firstElementChild;
    let cur = 0;
    const go = i => { cur = i; choose(thumbs, thumbs.children[i]); view.scrollTo({ left: i * view.clientWidth, behavior: 'instant' }); };
    thumbs.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') go(+b.dataset.i); });
    thumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
    view.addEventListener('scroll', () => { const i = Math.round(view.scrollLeft / view.clientWidth); if (i !== cur) { cur = i; choose(thumbs, thumbs.children[i]); } }, { passive: true });
    let r, z, box;
    view.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || innerWidth < 1000) return;
      const im = view.children[cur].firstElementChild;
      r = im.getBoundingClientRect(); // the photo is shown whole, so its box is the picture itself
      zoom.classList.add('on'); lens.classList.add('on');
      box = { w: zoom.clientWidth, h: zoom.clientHeight }; z = 2.4;
      big.src = im.src; big.style.width = r.width * z + 'px'; big.style.height = r.height * z + 'px';
      lens.style.width = Math.min(r.width, box.w / z) + 'px'; lens.style.height = Math.min(r.height, box.h / z) + 'px';
      const v = view.getBoundingClientRect(); box.ox = r.left - v.left + view.scrollLeft; box.oy = r.top - v.top;
    });
    view.addEventListener('pointermove', e => {
      if (!zoom.classList.contains('on')) return;
      const lw = Math.min(r.width, box.w / z), lh = Math.min(r.height, box.h / z);
      const x = Math.max(0, Math.min(r.width - lw, e.clientX - r.left - lw / 2)), y = Math.max(0, Math.min(r.height - lh, e.clientY - r.top - lh / 2));
      lens.style.transform = `translate3d(${box.ox + x}px,${box.oy + y}px,0)`; big.style.transform = `translate3d(${-x * z}px,${-y * z}px,0)`;
    });
    const off = () => { zoom.classList.remove('on'); lens.classList.remove('on'); };
    view.addEventListener('pointerleave', off); addEventListener('scroll', off, { passive: true });
  }).catch(e => { console.error(e); page.innerHTML = `<p role="status">${loadError()}</p>`; });
}
