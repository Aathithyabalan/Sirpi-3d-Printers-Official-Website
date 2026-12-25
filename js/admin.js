/* Admin panel. The website has no server, so:
   - edits are kept as a draft in this browser (IndexedDB), new photos included;
   - "Preview site" opens the real website with that draft;
   - "Publish" commits the draft to the GitHub repository with the owner's own access key. */
{
  const REPO = 'Aathithyabalan/Sirpi-3d-Printers-Official-Website', BRANCHES = ['main', 'gh-pages'], FILE = 'data/products.json';
  const $ = id => document.getElementById(id), copy = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);

  /* ---------- Draft storage ---------- */
  const db = new Promise((ok, no) => { const r = indexedDB.open('sirpi', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, f) => { const s = (await db).transaction('kv', mode).objectStore('kv'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const load = k => kv('readonly', s => s.get(k)), keep = (k, v) => kv('readwrite', s => s.put(v, k)), drop = k => kv('readwrite', s => s.delete(k));
  const key = { get: () => sessionStorage.sirpiKey || localStorage.sirpiKey || '', set: (v, stay) => { key.clear(); (stay ? localStorage : sessionStorage).sirpiKey = v; }, clear: () => { delete sessionStorage.sirpiKey; delete localStorage.sirpiKey; } };

  let doc, base, tab = 'products', at = 0, find = '', saveWait;
  const MAKERS = [['name', 'Name keychain maker'], ['logo', 'Logo keychain maker'], ['stand', 'Keyboard stand maker'], ['batch', 'Team batch maker'], ['rack', 'Hot Wheels rack maker']];

  /* ---------- What can be edited. Each field: key, label, type, extra ---------- */
  const KINDS = {
    products: {
      name: 'Products', one: 'product', title: p => p.name, sub: p => p.price == null ? 'Price on request' : '₹' + Number(p.price).toLocaleString('en-IN'), pic: p => p.images?.[0] || p.image,
      blank: () => ({ id: '', name: '', category: doc.categories[0].id, price: null, note: '', image: '', images: [], description: '', points: [], fields: [] }),
      fields: () => [['images', 'Photos', 'pics', 'The first photo is the main one. Photos are made smaller for you.'], ['name', 'Name', 'text'],
        ['category', 'Category', 'pick', doc.categories.map(c => [c.id, c.name])], ['price', 'Price in rupees', 'price', 'Leave empty to show "Price on request".'],
        ['note', 'Short line under the name', 'text'], ['description', 'Description', 'area'], ['points', 'Main points', 'lines', 'One point on each line.'],
        ['fields', 'Questions for the customer', 'asks', 'A label with "size" shows a height slider. A label with "colour" shows colour choices.'], ['make', 'Link to a 3D maker', 'pick', [['', 'None'], ...MAKERS]], ['makeText', 'Text for that link', 'text']],
      check: p => [!p.name.trim() && 'needs a name', !p.images?.length && 'needs a photo'].filter(Boolean)
    },
    offers: {
      name: 'Offers', one: 'offer', title: o => o.title, sub: o => o.price, pic: o => o.image,
      blank: () => ({ id: 'offer-' + Date.now().toString(36), price: '', title: '', text: '', button: 'Order on WhatsApp', message: '', image: '' }),
      fields: o => [...(o.names ? [['names', 'Names drawn in the picture', 'lines', 'One name on each line, three look best.']] : [['image', 'Photo', 'pic']]), ['price', 'Big text', 'text', 'For example ₹89 or 10+.'], ['title', 'Title', 'text'], ['text', 'Line under the title', 'text'], ['button', 'Button text', 'text'],
        ['link', 'The button opens', 'pick', [['', 'WhatsApp'], ...MAKERS.map(m => ['#studio-' + m[0], m[1]])]], ...(o.link ? [] : [['message', 'WhatsApp message', 'area']])],
      check: o => [!o.title.trim() && 'needs a title', !o.button?.trim() && 'needs button text', !o.names && !o.image && 'needs a photo', !o.link && !o.message?.trim() && 'needs a WhatsApp message'].filter(Boolean)
    },
    testimonials: {
      name: 'Reviews', one: 'review', title: r => r.name, sub: r => (r.sample ? 'Sample. ' : '') + r.text, pic: r => r.image,
      blank: () => { const p = doc.products[0]; return { name: '', place: '', text: '', rating: 5, product: p?.id || '', item: p?.name || '', image: p?.image || '', card: 'print' }; },
      fields: () => [['name', 'Customer name', 'text'], ['place', 'Town', 'text'], ['rating', 'Stars', 'stars'], ['text', 'What they said', 'area', 'Only use words a real customer sent you.'], ['product', 'Product they bought', 'pick', doc.products.map(p => [p.id, p.name])], ['image', 'Photo', 'pic'],
        ['card', 'Card style', 'pick', [['print', 'Printed sheet'], ['tag', 'Keychain tag'], ['slot', 'Rack slot'], ['key', 'Keyboard key'], ['gift', 'Gift box']]], ['sample', 'This is a sample, not a real review', 'tick']],
      check: r => [!r.name.trim() && 'needs a name', !r.text.trim() && 'needs the review text', !r.image && 'needs a photo'].filter(Boolean)
    },
    shop: { name: 'Shop details' }
  };
  const SHOP = () => [[doc.store, 'whatsapp', 'WhatsApp number', 'text', 'Country code first, digits only. For example 917397044104.'], [doc.store, 'phones', 'Phone numbers shown on the site', 'lines', 'One number on each line.'], [doc.store, 'instagram', 'Instagram link', 'text'],
    [doc, 'ticker', 'Words in the moving strip', 'lines', 'One on each line.'], [doc.about, 'title', 'About page heading', 'text'], [doc.about, 'text', 'About page text', 'lines', 'Each line becomes a paragraph.']];
  const fill = d => { d.about ||= { title: 'Sirpi means sculptor.', text: [] }; d.small ||= {}; return d; };

  /* ---------- Changes ---------- */
  const flat = d => JSON.stringify(d);
  function changes() {
    const was = JSON.parse(base); let n = 0;
    for (const k of ['products', 'offers', 'testimonials']) {
      const a = was[k].map(flat), b = doc[k].map(flat), fresh = b.filter(x => !a.includes(x)).length, gone = a.filter(x => !b.includes(x)).length;
      n += Math.max(fresh, gone) || (a.join() !== b.join() ? 1 : 0);
    }
    for (const k of ['store', 'ticker', 'about']) if (flat(was[k]) !== flat(doc[k])) n++;
    return n;
  }
  function state() {
    const n = changes(); $('state').textContent = n ? `${n} ${n === 1 ? 'change' : 'changes'} not published yet` : 'No unpublished changes';
    $('state').classList.toggle('on', n > 0);
  }
  const changed = () => { state(); clearTimeout(saveWait); saveWait = setTimeout(flush, 250); };
  const flush = async () => { clearTimeout(saveWait); try { if (changes()) await keep('draft', { doc, base }); else await drop('draft'); } catch { toast('This browser could not save the draft. Publish or download it before closing.'); } };
  addEventListener('pagehide', flush);

  /* ---------- Screens ---------- */
  function draw() { tabs(); list(); edit(); state(); }
  const tabs = () => $('tabs').innerHTML = Object.entries(KINDS).map(([k, v]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v.name}${doc[k] ? ` (${doc[k].length})` : ''}</button>`).join('');
  function list() {
    $('main').classList.toggle('solo', tab === 'shop'); if (tab === 'shop') return;
    const K = KINDS[tab], all = doc[tab], hit = all.map((x, i) => [x, i]).filter(([x]) => (K.title(x) + ' ' + K.sub(x)).toLowerCase().includes(find.toLowerCase()));
    $('list').innerHTML = `<div class="bar"><input id="find" type="search" placeholder="Search" aria-label="Search ${K.name.toLowerCase()}" value="${esc(find)}"><button class="btn" data-new>Add ${K.one}</button></div>` + (hit.map(([x, i]) => `<div class="ad-row${i === at ? ' on' : ''}"><button data-open="${i}"${i === at ? ' aria-current="true"' : ''}>${K.pic(x) ? `<img src="${esc(K.pic(x))}" alt="" loading="lazy">` : '<span class="no"></span>'}<span><b>${esc(K.title(x) || 'No name yet')}</b><small>${esc(K.sub(x).slice(0, 42))}</small></span></button>
      <span class="ad-mv"><button data-mv="${i},-1" aria-label="Move ${esc(K.title(x))} up"${i && !find ? '' : ' disabled'}>↑</button><button data-mv="${i},1" aria-label="Move ${esc(K.title(x))} down"${i < all.length - 1 && !find ? '' : ' disabled'}>↓</button></span></div>`).join('') || `<p>${find ? 'Nothing matches that search.' : `No ${K.name.toLowerCase()} yet.`}</p>`);
  }
  const target = () => tab === 'shop' ? null : doc[tab][at];
  const control = (o, [k, label, type, extra], id) => {
    const v = o[k], hint = typeof extra === 'string' ? `<small id="${id}h">${esc(extra)}</small>` : '', d = `id="${id}" data-k="${id}"${hint ? ` aria-describedby="${id}h"` : ''}`;
    if (type === 'tick') return `<label class="ad-tick"><input type="checkbox" ${d}${v ? ' checked' : ''}>${esc(label)}</label>`;
    let html = '';
    if (type === 'text') html = `<input ${d} value="${esc(v)}">`;
    if (type === 'price') html = `<input ${d} inputmode="numeric" value="${v ?? ''}">`;
    if (type === 'area') html = `<textarea ${d}>${esc(v)}</textarea>`;
    if (type === 'lines') html = `<textarea ${d}>${esc((v || []).join('\n'))}</textarea>`;
    if (type === 'pick') html = `<select ${d}>${extra.map(([a, b]) => `<option value="${esc(a)}"${a === (v || '') ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    if (type === 'stars') html = `<div class="ad-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" class="${n <= v ? 'on' : ''}" aria-pressed="${n === v}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}</div>`;
    if (type === 'asks') html = `${(v || []).map((f, i) => `<div class="ad-ask"><input data-ask="${i},label" value="${esc(f.label)}" placeholder="Question" aria-label="Question ${i + 1}"><input data-ask="${i},hint" value="${esc(f.hint)}" placeholder="Example answer" aria-label="Example answer ${i + 1}"><button class="ad-x" data-unask="${i}" aria-label="Remove question ${i + 1}">✕</button></div>`).join('')}<button class="btn line" data-addask>Add a question</button>`;
    if (type === 'pics' || type === 'pic') {
      const l = type === 'pics' ? v || [] : v ? [v] : [];
      html = `<div class="ad-pics">${l.map((s, i) => `<figure><img src="${esc(s)}" alt="Photo ${i + 1}"><figcaption>${type === 'pic' ? '' : i ? `<button data-main="${i}">Make main</button>` : '<span>Main</span>'}<button data-unpic="${i}">Remove</button></figcaption></figure>`).join('')}<label class="ad-add"><input type="file" accept="image/*" data-file="${k}"${type === 'pics' ? ' multiple' : ''}>${type === 'pic' && l.length ? 'Change photo' : 'Add photo'}</label></div>`;
    }
    const single = !['stars', 'asks', 'pics', 'pic'].includes(type);
    return `<div class="ad-f">${single ? `<label for="${id}">${esc(label)}</label>` : `<span class="l">${esc(label)}</span>`}${html}${hint}</div>`;
  };
  let slots = [];
  function edit() {
    const box = $('edit');
    if (tab === 'shop') {
      slots = SHOP().map(([o, ...f]) => [o, f]);
      box.innerHTML = `<h1>Shop details</h1>${slots.map(([o, f], i) => control(o, f, 'f' + i)).join('')}<div class="ad-foot"><button class="btn line" data-act="download">Download a copy</button><label class="btn line" style="cursor:pointer">Load a copy<input type="file" accept=".json" id="restore" hidden></label><button class="btn line" data-act="key">GitHub connection</button><button class="btn line del" data-act="discard">Throw away my changes</button></div>`;
      return;
    }
    const o = target(), K = KINDS[tab];
    if (!o) { slots = []; box.innerHTML = `<p class="none">Choose a ${K.one} on the left, or add a new one.</p>`; return; }
    slots = K.fields(o).map(f => [o, f]);
    box.innerHTML = `<button class="btn line ad-back" data-act="back">← All ${K.name.toLowerCase()}</button><h1 id="eh">${esc(K.title(o) || 'New ' + K.one)}</h1>${slots.map(([, f], i) => control(o, f, 'f' + i)).join('')}<div class="ad-foot"><button class="btn line" data-new>Add another ${K.one}</button><button class="btn line del" data-act="delete">Delete this ${K.one}</button></div>`;
  }

  /* ---------- Editing ---------- */
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'find') { find = t.value; const p = t.selectionStart; list(); $('find').focus(); $('find').setSelectionRange(p, p); return; }
    if (t.dataset.ask) { const [i, k] = t.dataset.ask.split(','); target().fields[i][k] = t.value; return changed(); }
    if (!t.dataset.k) return;
    const [o, [k, , type]] = slots[+t.dataset.k.slice(1)];
    if (type === 'price') { const n = t.value.replace(/[^\d.]/g, ''); o[k] = n && Number.isFinite(+n) ? +n : null; }
    else if (type === 'lines') o[k] = t.value.split('\n').map(s => s.trim()).filter(Boolean);
    else if (type === 'tick') { if (t.checked) o[k] = true; else delete o[k]; }
    else if (type === 'pick' && !t.value) delete o[k];
    else o[k] = k === 'whatsapp' ? t.value.replace(/\D/g, '') : t.value;
    if (tab === 'products' && k === 'make') { if (o.make) o.makeText ||= 'Design it in 3D'; else delete o.makeText; edit(); }
    if (tab === 'offers' && k === 'link') edit();
    if (tab === 'testimonials' && k === 'product') { const p = doc.products.find(p => p.id === o.product); if (p) { o.item = p.name; o.image = p.image; edit(); } }
    if (tab !== 'shop') { if ($('eh')) $('eh').textContent = KINDS[tab].title(o) || 'New ' + KINDS[tab].one; if (['name', 'title', 'price', 'text', 'product'].includes(k)) list(); }
    changed();
  });
  const slug = p => { const s = p.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'; let id = s, n = 2; while (doc.products.some(x => x !== p && x.id === id)) id = `${s}-${n++}`; return id; };
  const main = p => p.image = p.images[0] || '';
  // A photo is turned the right way up, shrunk and saved as a small file before it goes anywhere
  async function shrink(src, max, q = .85) {
    const i = await createImageBitmap(src, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(i.width, i.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(i.width * k), height: Math.round(i.height * k) });
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    let u = c.toDataURL('image/webp', q);
    if (!u.startsWith('data:image/webp')) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', q); }
    return u;
  }
  async function photos(files, k) {
    const o = target();
    for (const f of files) {
      try { const u = await shrink(f, 1500); if (k === 'images') { (o.images ||= []).push(u); main(o); } else o[k] = u; }
      catch { toast(`${f.name} did not open. Try a JPG, PNG or WebP photo.`); }
    }
    if (o === target()) edit(); list(); changed();
  }
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.file) photos([...t.files], t.dataset.file);
    if (t.id === 'restore' && t.files[0]) t.files[0].text().then(s => { const d = JSON.parse(s); if (!Array.isArray(d.products) || !d.store || !Array.isArray(d.offers) || !Array.isArray(d.testimonials) || !d.categories?.length) throw 0; doc = fill(d); at = 0; draw(); changed(); toast('Copy loaded as a draft.'); }).catch(() => toast('That is not a Sirpi copy. Choose a file made with "Download a copy".'));
  });
  ['dragover', 'dragleave', 'drop'].forEach(n => document.addEventListener(n, e => {
    const a = e.target.closest?.('.ad-add'); if (n !== 'dragleave') e.preventDefault(); if (!a) return;
    a.classList.toggle('over', n === 'dragover'); if (n === 'drop') { const i = a.querySelector('input'), f = [...e.dataTransfer.files]; photos(i.multiple ? f : f.slice(0, 1), i.dataset.file); }
  }));

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !doc) return; const d = b.dataset, o = target();
    if (d.tab) { tab = d.tab; at = matchMedia('(max-width:760px)').matches ? -1 : 0; find = ''; $('main').classList.remove('open'); draw(); $('tabs').querySelector('[aria-pressed=true]').focus(); }
    else if (d.open) { at = +d.open; $('main').classList.add('open'); list(); edit(); if (matchMedia('(max-width:760px)').matches) scrollTo(0, 0); else $('list').querySelector('[aria-current]')?.focus(); }
    else if ('new' in d) { doc[tab].unshift(KINDS[tab].blank()); if (tab === 'products') doc.products[0].id = 'new-' + Date.now().toString(36); at = 0; find = ''; $('main').classList.add('open'); draw(); changed(); scrollTo(0, 0); $('edit').querySelector('input:not([type=file])')?.focus(); }
    else if (d.mv) { const [i, by] = d.mv.split(',').map(Number), l = doc[tab], cur = l[at]; [l[i], l[i + by]] = [l[i + by], l[i]]; at = l.indexOf(cur); list(); $('list').querySelector(`[data-mv="${i + by},${by}"]:not(:disabled)`)?.focus(); changed(); }
    else if (d.star) { o.rating = +d.star; edit(); changed(); }
    else if (d.main) { o.images.unshift(o.images.splice(+d.main, 1)[0]); main(o); edit(); list(); changed(); }
    else if (d.unpic) { if (tab === 'products') { o.images.splice(+d.unpic, 1); main(o); } else o.image = ''; edit(); list(); changed(); }
    else if ('addask' in d) { (o.fields ||= []).push({ label: '', hint: '', max: 40 }); edit(); changed(); const q = $('edit').querySelectorAll('[data-ask$=label]'); q[q.length - 1].focus(); }
    else if (d.unask) { o.fields.splice(+d.unask, 1); edit(); changed(); }
    else if (d.act === 'back') { $('main').classList.remove('open'); at = -1; list(); }
    else if (d.act === 'delete') remove(o);
    else if (d.act === 'download') { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(ready(doc), null, 2)], { type: 'application/json' })), download: 'products.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    else if (d.act === 'key') connect();
    else if (d.act === 'discard') ask('Throw away your changes?', 'The draft goes back to what is published now.', 'Throw away changes', () => { doc = JSON.parse(base); at = 0; draw(); flush(); });
    else if (d.jump) { const [k, i] = d.jump.split(','); $('dlg').close(); tab = k; at = +i; $('main').classList.add('open'); draw(); }
  });
  function remove(o) {
    const before = copy(doc), was = at, name = KINDS[tab].title(o) || KINDS[tab].one, t = tab;
    doc[tab].splice(at, 1);
    if (tab === 'products') doc.testimonials.forEach(r => { if (r.product === o.id) delete r.product; });
    at = matchMedia('(max-width:760px)').matches ? -1 : Math.min(at, doc[tab].length - 1); $('main').classList.remove('open'); draw(); changed();
    const hero = tab === 'products' && ['murugan-statue', 'vivekananda-statue'].includes(o.id) ? ' The home page animation still links to it.' : '';
    toast(`${name} deleted.${hero}`, 'Undo', () => { doc = before; tab = t; at = was; draw(); changed(); });
  }
  let toastWait;
  function toast(text, label, run) {
    const t = $('toast'); t.innerHTML = `<span>${esc(text)}</span>${label ? `<button>${esc(label)}</button>` : ''}`; t.hidden = false;
    if (label) t.querySelector('button').onclick = () => { t.hidden = true; run(); };
    clearTimeout(toastWait); toastWait = setTimeout(() => t.hidden = true, label ? 9000 : 5000);
  }
  const box = html => { const d = $('dlg'); d.innerHTML = html; if (!d.open) d.showModal(); d.querySelectorAll('[data-shut]').forEach(b => b.onclick = () => d.close()); return d; };
  const ask = (h, p, yes, run) => box(`<h2>${esc(h)}</h2><p>${esc(p)}</p><div class="ad-acts"><button class="btn" id="yes">${esc(yes)}</button><button class="btn line" data-shut>Cancel</button></div>`).querySelector('#yes').onclick = () => { $('dlg').close(); run(); };

  /* ---------- Checking and tidying before anything leaves this browser ---------- */
  function ready(d) {
    const c = copy(d);
    c.products.forEach(p => { p.name = p.name.trim(); p.fields = (p.fields || []).filter(f => f.label.trim()); if (p.image !== p.images?.[0] && p.images?.length) p.image = p.images[0]; });
    return c;
  }
  const problems = () => [...['products', 'offers', 'testimonials'].flatMap(k => doc[k].flatMap((x, i) => KINDS[k].check(x).map(m => [k, i, `${KINDS[k].title(x) || 'New ' + KINDS[k].one} ${m}`]))),
    ...(!doc.products.length ? [['products', 0, 'Keep at least one product']] : []), ...(!doc.offers.length ? [['offers', 0, 'Keep at least one offer']] : []),
    ...(/^\d{11,15}$/.test(doc.store.whatsapp) ? [] : [['shop', 0, 'The WhatsApp number needs the country code and digits only']]), ...(/^https:\/\/(www\.)?instagram\.com\//.test(doc.store.instagram) ? [] : [['shop', 0, 'The Instagram link should start with https://www.instagram.com/']])];

  /* ---------- GitHub ---------- */
  async function gh(path, body, method) {
    const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: { Authorization: 'Bearer ' + key.get(), Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
    if (!r.ok) throw Object.assign(Error((await r.json().catch(() => ({}))).message || 'HTTP ' + r.status), { status: r.status });
    return r.json();
  }
  const text = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const liveFile = async branch => text((await gh(`/contents/${FILE}?ref=${branch}`)).content);
  const why = e => e.status === 401 ? 'GitHub did not accept the key. It may have expired. Make a new one and connect again.' : [403, 404].includes(e.status) ? 'This key cannot change the website. Give it "Contents: Read and write" for the website repository.' : [409, 422].includes(e.status) ? 'The website was changed at the same moment. Press Publish again.' : e.status ? `GitHub answered: ${e.message}` : 'GitHub could not be reached. Check the internet connection and try again.';
  function connect(then) {
    const d = box(`<h2>Connect to GitHub</h2><p>Publishing needs a key from the GitHub account that owns the website. You do this once.</p>
      <ol><li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub, new access token</a>.</li><li>Under Repository access, choose "Only select repositories" and pick <b>${esc(REPO.split('/')[1])}</b>.</li><li>Under Permissions, set <b>Contents</b> to <b>Read and write</b>.</li><li>Generate the token and paste it here.</li></ol>
      <div class="ad-f"><label for="tok">Access key</label><input id="tok" type="password" autocomplete="off" spellcheck="false"><small>The key stays in this browser and is only sent to GitHub. Never share it.</small></div>
      <label class="ad-tick"><input type="checkbox" id="stay">Remember it on this device</label><p class="err" id="terr" role="alert"></p>
      <div class="ad-acts"><button class="btn" id="tgo">Connect</button>${key.get() ? '<button class="btn line" id="tout">Disconnect</button>' : ''}<button class="btn line" data-shut>Cancel</button></div>`);
    if (key.get()) d.querySelector('#tout').onclick = () => { key.clear(); d.close(); toast('Disconnected from GitHub.'); };
    d.querySelector('#tgo').onclick = async e => {
      const v = $('tok').value.trim(); if (!v) { $('terr').textContent = 'Paste the key first.'; return $('tok').focus(); }
      const old = key.get(), stayed = !!localStorage.sirpiKey; e.target.disabled = true; key.set(v, $('stay').checked);
      try { const r = await gh(''); if (!r.permissions?.push) throw Object.assign(Error(), { status: 403 }); d.close(); toast('Connected to GitHub.'); then?.(); }
      catch (x) { if (old) key.set(old, stayed); else key.clear(); if ($('terr')) { $('terr').textContent = why(x); e.target.disabled = false; } }
    };
  }
  $('preview').onclick = async () => { const w = open('about:blank', '_blank'); await keep('preview', ready(doc)); if (w) w.location = 'index.html?preview=1'; else location = 'index.html?preview=1'; };
  $('publish').onclick = () => {
    if (!doc) return; if (!changes()) return toast('Nothing to publish. The website already has everything.');
    const bad = problems();
    if (bad.length) return box(`<h2>A few things are missing</h2><ul>${bad.map(([k, i, m]) => `<li><button data-jump="${k},${i}">${esc(m)}</button></li>`).join('')}</ul><div class="ad-acts"><button class="btn line" data-shut>Close</button></div>`);
    if (!key.get()) return connect($('publish').onclick);
    const n = changes(); ask(`Publish ${n} ${n === 1 ? 'change' : 'changes'}?`, 'Everyone who visits the website will see this in a minute or two.', 'Publish now', () => publish());
  };
  let sending = false;
  async function publish(force) {
    if (sending) return; sending = true; const say = m => box(`<h2>Publishing</h2><p role="status">${esc(m)}</p>`);
    const stop = e => { if (sending) e.preventDefault(); }; $('dlg').addEventListener('cancel', stop);
    try {
      say('Checking the website');
      const heads = [];
      for (const b of BRANCHES) try { heads.push([b, (await gh(`/git/ref/heads/${b}`)).object.sha]); } catch (e) { if (e.status !== 404) throw e; }
      if (!heads.length) throw Object.assign(Error(), { status: 404 });
      const now = flat(fill(JSON.parse(await liveFile(heads[0][0]))));
      if (!force && now !== base) {
        sending = false; $('dlg').close();
        const d = box(`<h2>The website was changed somewhere else</h2><p>Someone published from another device after you opened this draft. Publishing yours replaces their product, offer, review and shop changes.</p><div class="ad-acts"><button class="btn" id="mine">Publish mine</button><button class="btn line" id="theirs">Use the published one</button><button class="btn line" data-shut>Cancel</button></div>`);
        d.querySelector('#mine').onclick = () => publish(true); d.querySelector('#theirs').onclick = () => { base = now; doc = JSON.parse(now); at = 0; d.close(); draw(); flush(); }; return;
      }
      // New photos become files; the list then points at them
      const out = ready(doc), files = [], done = new Map(), stamp = Date.now().toString(36);
      out.products.forEach(p => { if (/^new-/.test(p.id)) { const was = p.id; p.id = ''; p.id = slugIn(out, p); out.testimonials.forEach(r => { if (r.product === was) r.product = p.id; }); } });
      const add = async (path, url) => files.push({ path, mode: '100644', type: 'blob', sha: (await gh('/git/blobs', { content: url.split(',')[1], encoding: 'base64' })).sha });
      const swap = async (u, name) => {
        if (!u?.startsWith('data:image/')) return u; if (done.has(u)) return done.get(u);
        const n = done.size + 1, ext = u.startsWith('data:image/webp') ? 'webp' : u.startsWith('data:image/png') ? 'png' : 'jpg', f = `${name}-${stamp}${n}.${ext}`, path = 'assets/products/' + f; done.set(u, path);
        say(`Sending photo ${n}`); await add(path, u);
        const s = await shrink(await (await fetchData(u)), 640, .82), sp = `assets/products/small/${f.replace(/\.\w+$/, s.startsWith('data:image/webp') ? '.webp' : '.jpg')}`; await add(sp, s); out.small[path] = sp; return path;
      };
      for (const p of out.products) { const l = []; for (const u of p.images || []) l.push(await swap(u, p.id)); p.images = l; p.image = l[0] || await swap(p.image, p.id); }
      for (const o of out.offers) if (o.image) o.image = await swap(o.image, 'offer');
      for (const r of out.testimonials) r.image = await swap(r.image, 'review');
      say('Saving the changes');
      const body = JSON.stringify(out, null, 2) + '\n';
      for (const [b, sha] of heads) {
        const c = await gh('/git/commits/' + sha), tree = await gh('/git/trees', { base_tree: c.tree.sha, tree: [...files, { path: FILE, mode: '100644', type: 'blob', content: body }] });
        const next = await gh('/git/commits', { message: 'Update products from the admin panel', tree: tree.sha, parents: [sha] });
        await gh('/git/refs/heads/' + b, { sha: next.sha }, 'PATCH');
      }
      // Photos stay visible here even before the website has finished updating
      doc = fill(JSON.parse(body)); base = flat(doc); at = Math.min(at, 0); await drop('draft'); await keep('sent', { doc: base, when: Date.now() }); draw();
      box('<h2>Published</h2><p>The website updates in a minute or two. New photos may look empty here until then.</p><div class="ad-acts"><button class="btn" data-shut>Done</button></div>');
    } catch (e) {
      console.error(e); const d = box(`<h2>That did not publish</h2><p>${esc(why(e))}</p><p>Your changes are safe in this browser.</p><div class="ad-acts"><button class="btn" data-shut>Close</button>${[401, 403, 404].includes(e.status) ? '<button class="btn line" id="again">Connect again</button>' : ''}</div>`);
      if (d.querySelector('#again')) d.querySelector('#again').onclick = () => connect($('publish').onclick);
    } finally { sending = false; $('dlg').removeEventListener('cancel', stop); }
  }
  const slugIn = (d, p) => { const keepDoc = doc; doc = d; const s = slug(p); doc = keepDoc; return s; };
  // data: addresses are unpacked here because the page's own safety rules do not allow fetching them
  const fetchData = async u => { const [h, b] = u.split(','); return new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: h.slice(5, h.indexOf(';')) }); };

  /* ---------- Start ---------- */
  (async () => {
    let live;
    try { live = !local && key.get() ? await liveFile('main') : null; } catch { live = null; }
    try { live ||= await (await fetch(FILE, { cache: 'no-store' })).text(); live = flat(fill(JSON.parse(live))); }
    catch { $('state').textContent = 'The product list did not load. Refresh the page.'; return; }
    const draft = await load('draft').catch(() => null), sent = await load('sent').catch(() => null);
    // The website needs a minute after publishing, so for a while the published copy kept here is newer
    if (!local && sent && Date.now() - sent.when < 6e5) live = sent.doc;
    base = draft ? draft.base : live; doc = draft ? fill(draft.doc) : JSON.parse(live);
    if (matchMedia('(max-width:760px)').matches) at = -1;
    draw(); if (draft && changes()) toast('Your unfinished draft is back.');
  })();
}
