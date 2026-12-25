/* All products: search, filter and sort. State lives in the address so it can be shared. */
{
  const q = $('q'), sort = $('sort'), start = new URLSearchParams(location.search);
  let data, cat = start.get('category') || 'all';
  q.value = start.get('q') || ''; sort.value = start.get('sort') || '';

  const row = p => `
    <li><a class="ph" href="${esc(productUrl(p))}" tabindex="-1" aria-hidden="true"><div class="pr"><div class="in"><img src="${esc(photo(p.image))}" alt="" loading="lazy"></div></div></a>
      <div class="tx"><h2><a href="${esc(productUrl(p))}">${esc(p.name)}</a></h2><p>${esc(p.note)}</p></div>
      <b>${priceText(p)}</b><button class="btn line" data-add="${esc(p.id)}" aria-label="Add ${esc(p.name)} to cart">Add to cart</button></li>`;
  function render() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const list = data.products.filter(p => {
      const text = [p.name, p.note, p.description, p.category].join(' ').toLowerCase();
      return (cat === 'all' || p.category === cat) && words.every(w => text.includes(w));
    });
    // Items without a posted price always go last when sorting by price
    const byPrice = dir => (a, b) => (a.price == null) - (b.price == null) || dir * (a.price - b.price);
    if (sort.value === 'low') list.sort(byPrice(1));
    if (sort.value === 'high') list.sort(byPrice(-1));
    if (sort.value === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    $('grid').innerHTML = list.map(row).join(''); watchPrints($('grid'));
    $('status').textContent = `${list.length} ${list.length === 1 ? 'product' : 'products'}`;
    $('none').hidden = list.length > 0;
    const url = new URLSearchParams();
    if (cat !== 'all') url.set('category', cat);
    if (q.value) url.set('q', q.value);
    if (sort.value) url.set('sort', sort.value);
    history.replaceState(null, '', url.size ? '?' + url : location.pathname);
  }
  wire();
  store.then(d => {
    data = d; wire();
    const tabs = [{ id: 'all', name: 'All' }, ...d.categories];
    if (!tabs.some(t => t.id === cat)) cat = 'all';
    $('tabs').innerHTML = tabs.map(c => `<button data-c="${esc(c.id)}" aria-pressed="${c.id === cat}">${esc(c.name)}</button>`).join('');
    $('tabs').addEventListener('click', e => { if (e.target.dataset.c) { cat = e.target.dataset.c; choose($('tabs'), e.target); render(); } });
    q.form.addEventListener('submit', e => { e.preventDefault(); q.blur(); });
    q.addEventListener('input', render); sort.addEventListener('change', render);
    $('clear').addEventListener('click', () => { q.value = ''; cat = 'all'; choose($('tabs'), $('tabs').firstElementChild); render(); q.focus(); });
    render();
  }).catch(() => $('status').textContent = loadError());
}
