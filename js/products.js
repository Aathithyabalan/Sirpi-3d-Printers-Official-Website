/* All products: search, filter and sort. State lives in the address so it can be shared.
   The filters are worked out from the products themselves, so nothing has to be set up when a product is added */
{
  const q = $('q'), sort = $('sort'), start = new URLSearchParams(location.search);
  let data, cat = start.get('category') || 'all';
  q.value = start.get('q') || ''; sort.value = start.get('sort') || '';

  const asks = re => p => (p.fields || []).some(f => re.test(f.label)), cost = (a, b) => p => p.price != null && p.price >= a && p.price < b;
  // Prices: any ticked range will do. Make it yours: the product has to offer everything that is ticked
  const GROUPS = [
    { key: 'price', name: 'Price', any: true, list: [['0-100', 'Under ₹100', cost(0, 100)], ['100-500', '₹100 to ₹499', cost(100, 500)], ['500-1000', '₹500 to ₹999', cost(500, 1000)], ['1000', '₹1,000 and above', cost(1000, Infinity)], ['ask', 'Price on request', p => p.price == null]] },
    { key: 'yours', name: 'Make it yours', list: [['name', 'Your name on it', asks(/\bname\b/i)], ['colour', 'Choose the colour', asks(/colou?r/i)], ['size', 'Choose the size', asks(/\bsize\b/i)], ['3d', 'Design it in 3D', p => !!p.make]] }
  ];
  const on = Object.fromEntries(GROUPS.map(g => [g.key, new Set((start.get(g.key) || '').split(',').filter(v => g.list.some(o => o[0] === v)))]));
  const passes = (p, g, set) => !set.size || g.list.filter(o => set.has(o[0]))[g.any ? 'some' : 'every'](o => o[2](p));
  const ticked = () => GROUPS.flatMap(g => g.list.filter(o => on[g.key].has(o[0])).map(o => [g.key, o[0], o[1]]));

  const row = p => `
    <li><a class="ph" href="${esc(productUrl(p))}" tabindex="-1" aria-hidden="true"><div class="pr"><div class="in"><img src="${esc(photo(p.image))}" alt="" loading="lazy"></div></div></a>
      <div class="tx"><h2><a href="${esc(productUrl(p))}">${esc(p.name)}</a></h2><p>${esc(p.note)}</p></div>
      <b>${priceText(p)}</b>${cart.button(p, 'line')}</li>`;
  function render() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = data.products.filter(p => {
      const text = [p.name, p.note, p.description, p.category].join(' ').toLowerCase();
      return (cat === 'all' || p.category === cat) && words.every(w => text.includes(w));
    });
    const list = found.filter(p => GROUPS.every(g => passes(p, g, on[g.key])));
    // Items without a posted price always go last when sorting by price
    const byPrice = dir => (a, b) => (a.price == null) - (b.price == null) || dir * (a.price - b.price);
    if (sort.value === 'low') list.sort(byPrice(1));
    if (sort.value === 'high') list.sort(byPrice(-1));
    if (sort.value === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    $('grid').innerHTML = list.map(row).join(''); watchPrints($('grid'));
    const many = `${list.length} ${list.length === 1 ? 'product' : 'products'}`, tags = ticked();
    $('status').textContent = many;
    $('none').hidden = list.length > 0;
    // Each choice shows how many products it would give; a choice that leads nowhere cannot be ticked
    GROUPS.forEach(g => {
      const rest = found.filter(p => GROUPS.every(o => o === g || passes(p, o, on[o.key])));
      g.list.forEach(([v, , test]) => {
        const box = $(`f-${g.key}-${v}`); if (!box) return; const set = on[g.key];
        const n = rest.filter(p => test(p) && (g.any || passes(p, g, set))).length;
        box.checked = set.has(v); box.disabled = !n && !box.checked; box.nextElementSibling.lastChild.textContent = n;
      });
    });
    $('fgo').textContent = `Show ${many}`; $('fgo').disabled = !list.length;
    $('fnum').textContent = tags.length; $('fnum').hidden = !tags.length;
    $('fon').hidden = !tags.length;
    $('fon').innerHTML = tags.map(([k, v, t]) => `<button data-off="${k},${v}" aria-label="Remove filter ${esc(t)}">${esc(t)}<i aria-hidden="true"></i></button>`).join('') + '<button class="fall" data-off="all">Clear all</button>';
    const url = new URLSearchParams();
    if (cat !== 'all') url.set('category', cat);
    if (q.value) url.set('q', q.value);
    GROUPS.forEach(g => on[g.key].size && url.set(g.key, [...on[g.key]].join(',')));
    if (sort.value) url.set('sort', sort.value);
    history.replaceState(null, '', url.toString() ? '?' + url : location.pathname);
  }
  const wipe = () => GROUPS.forEach(g => on[g.key].clear());
  const panel = open => { $('fpan').hidden = !open; $('fbtn').setAttribute('aria-expanded', open); };
  wire();
  store.then(d => {
    data = d; wire();
    const tabs = [{ id: 'all', name: 'All' }, ...d.categories];
    if (!tabs.some(t => t.id === cat)) cat = 'all';
    $('tabs').innerHTML = tabs.map(c => `<button data-c="${esc(c.id)}" aria-pressed="${c.id === cat}">${esc(c.name)}</button>`).join('');
    // Only choices that at least one product has are offered
    $('fsets').innerHTML = GROUPS.map(g => {
      const l = g.list.filter(o => d.products.some(o[2]) || on[g.key].has(o[0]));
      return l.length ? `<fieldset><legend>${g.name}</legend>${l.map(([v, t]) => `<div class="fopt"><input type="checkbox" id="f-${g.key}-${v}" data-g="${g.key}" value="${v}"><label for="f-${g.key}-${v}">${t}<small></small></label></div>`).join('')}</fieldset>` : '';
    }).join('');
    $('tabs').addEventListener('click', e => { if (e.target.dataset.c) { cat = e.target.dataset.c; choose($('tabs'), e.target); render(); } });
    q.form.addEventListener('submit', e => { e.preventDefault(); q.blur(); });
    q.addEventListener('input', render); sort.addEventListener('change', render);
    $('fbtn').addEventListener('click', () => panel($('fpan').hidden));
    $('fpan').addEventListener('change', e => { const { g } = e.target.dataset; if (g) { on[g][e.target.checked ? 'add' : 'delete'](e.target.value); render(); } });
    $('fpan').addEventListener('keydown', e => { if (e.key === 'Escape') { panel(false); $('fbtn').focus(); } });
    $('fgo').addEventListener('click', () => {
      panel(false); $('fbtn').focus({ preventScroll: true });
      if ($('fbtn').getBoundingClientRect().top < 0) $('fbtn').scrollIntoView({ block: 'center' });
    });
    $('fon').addEventListener('click', e => {
      const b = e.target.closest('[data-off]'); if (!b) return; const [k, v] = b.dataset.off.split(',');
      k === 'all' ? wipe() : on[k].delete(v); render(); ($('fon').querySelector('button:not(.fall)') || $('fbtn')).focus({ preventScroll: true });
    });
    $('clear').addEventListener('click', () => { q.value = ''; cat = 'all'; wipe(); choose($('tabs'), $('tabs').firstElementChild); render(); $('fbtn').focus({ preventScroll: true }); });
    render();
  }).catch(() => $('status').textContent = loadError());
}
