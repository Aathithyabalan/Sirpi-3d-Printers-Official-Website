/* Admin panel. The website has no server, so:
   - edits are kept as a draft in this browser (IndexedDB), new photos included;
   - "Preview site" opens the real website with that draft;
   - "Publish" commits the draft to the GitHub repository with the owner's own access key. */
{
  const REPO = 'Aathithyabalan/Sirpi-3d-Printers-Official-Website', BRANCHES = ['main', 'gh-pages'], FILE = 'data/products.json', WORDS = 'data/articles.json';
  const $ = id => document.getElementById(id), copy = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);

  /* ---------- Draft storage ---------- */
  const db = new Promise((ok, no) => { const r = indexedDB.open('sirpi', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, f) => { const s = (await db).transaction('kv', mode).objectStore('kv'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const load = k => kv('readonly', s => s.get(k)), keep = (k, v) => kv('readwrite', s => s.put(v, k)), drop = k => kv('readwrite', s => s.delete(k));
  const key = { get: () => sessionStorage.sirpiKey || localStorage.sirpiKey || '', set: (v, stay) => { key.clear(); (stay ? localStorage : sessionStorage).sirpiKey = v; }, clear: () => { delete sessionStorage.sirpiKey; delete localStorage.sirpiKey; } };

  let doc, base, tab = 'start', at = 0, step = 0, find = '', arrange = false, saveWait;
  const phone = matchMedia('(max-width:820px)');
  const MAKERS = [['name', 'Name keychain maker'], ['logo', 'Logo keychain maker'], ['stand', 'Keyboard stand maker'], ['batch', 'Team batch maker'], ['rack', 'Hot Wheels rack maker']];

  /* ---------- What can be edited. Each field: key, label, type, extra ---------- */
  const hidden = p => doc.store.hidePrices || p.hidePrice;
  // The last number in a field is the step it belongs to
  const KINDS = {
    start: { name: 'Home' },
    products: {
      steps: ['Photos', 'Name and price', 'Details', 'Options'], need: ['images', 'name'], done: p => [p.images?.length, p.name.trim(), p.description?.trim(), p.fields?.length],
      look: p => [p.images?.[0] || p.image, p.name || 'Product name', p.note, hidden(p) || p.price == null ? 'Price on request' : '₹' + Number(p.price).toLocaleString('en-IN'), 'Add to cart'],
      name: 'Products', one: 'product', title: p => p.name, sub: p => p.price == null ? 'Price on request' : '₹' + Number(p.price).toLocaleString('en-IN') + (hidden(p) ? ', hidden' : ''), pic: p => p.images?.[0] || p.image,
      blank: () => ({ id: '', name: '', category: doc.categories[0].id, price: null, note: '', image: '', images: [], description: '', points: [], fields: [] }),
      fields: p => [['images', 'Photos', 'pics', 'The first photo is the main one. Photos are made smaller for you.', 0], ['name', 'Name', 'text', '', 1],
        ['category', 'Category', 'pick', doc.categories.map(c => [c.id, c.name]), 1], ['price', 'Price in rupees', 'price', 'Leave empty to show "Price on request".', 1], ['hidePrice', 'Show this price on the website', 'show', null, 1],
        ['note', 'Short line under the name', 'text', 'For example: Copper-tone finish, standing with vel.', 1], ['description', 'Description', 'area', 'Two or three sentences about the piece.', 2], ['points', 'Main points', 'lines', 'One point on each line.', 2],
        ['fields', 'Questions for the customer', 'asks', 'A label with "size" shows a height slider. A label with "colour" shows colour choices.', 3], ['make', 'Link to a 3D maker', 'pick', [['', 'None'], ...MAKERS], 3], ...(p.make ? [['makeText', 'Text for that link', 'text', '', 3]] : [])],
      check: p => [!p.images?.length && ['needs a photo', 0], !p.name.trim() && ['needs a name', 1]].filter(Boolean)
    },
    offers: {
      steps: ['Picture', 'Words', 'Button'], need: ['image', 'title', 'button', 'message'], done: o => [o.names?.length || o.image, o.title.trim(), o.button?.trim() && (o.link || o.message?.trim())],
      look: o => [o.image, o.title || 'Offer title', o.text, o.price, o.button],
      name: 'Offers', one: 'offer', title: o => o.title, sub: o => o.price, pic: o => o.image,
      blank: () => ({ id: 'offer-' + Date.now().toString(36), price: '', title: '', text: '', button: 'Order on WhatsApp', message: '', image: '' }),
      fields: o => [...(o.names ? [['names', 'Names drawn in the picture', 'lines', 'One name on each line, three look best.', 0]] : [['image', 'Photo', 'pic', '', 0]]), ['price', 'Big text', 'text', 'For example ₹89 or 10+.', 1], ['title', 'Title', 'text', '', 1], ['text', 'Line under the title', 'text', '', 1], ['button', 'Button text', 'text', '', 2],
        ['link', 'The button opens', 'pick', [['', 'WhatsApp'], ...MAKERS.map(m => ['#studio-' + m[0], m[1]])], 2], ...(o.link ? [] : [['message', 'WhatsApp message', 'area', 'The customer sends you this. They can change it first.', 2]])],
      check: o => [!o.names && !o.image && ['needs a photo', 0], !o.title.trim() && ['needs a title', 1], !o.button?.trim() && ['needs button text', 2], !o.link && !o.message?.trim() && ['needs a WhatsApp message', 2]].filter(Boolean)
    },
    testimonials: {
      steps: ['Customer', 'Review', 'Product'], need: ['name', 'text', 'image'], done: r => [r.name.trim(), r.text.trim(), r.image],
      look: r => [r.image, r.name || 'Customer name', r.text, '★'.repeat(r.rating || 0), ''],
      name: 'Reviews', one: 'review', title: r => r.name, sub: r => (r.sample ? 'Sample. ' : '') + r.text, pic: r => r.image,
      blank: () => { const p = doc.products[0]; return { name: '', place: '', text: '', rating: 5, product: p?.id || '', item: p?.name || '', image: p?.image || '', card: 'print' }; },
      fields: () => [['name', 'Customer name', 'text', '', 0], ['place', 'Town', 'text', '', 0], ['rating', 'Stars', 'stars', null, 1], ['text', 'What they said', 'area', 'Only use words a real customer sent you.', 1], ['product', 'Product they bought', 'pick', doc.products.map(p => [p.id, p.name]), 2], ['image', 'Photo', 'pic', '', 2],
        ['card', 'Card style', 'pick', [['print', 'Printed sheet'], ['tag', 'Keychain tag'], ['slot', 'Rack slot'], ['key', 'Keyboard key'], ['gift', 'Gift box']], 2], ['sample', 'This is a sample, not a real review', 'tick', null, 0]],
      check: r => [!r.name.trim() && ['needs a name', 0], !r.text.trim() && ['needs the review text', 1], !r.image && ['needs a photo', 2]].filter(Boolean)
    },
    articles: {
      steps: ['Title and photo', 'Article', 'Product'], need: ['title', 'summary', 'body', 'image'], done: a => [a.title.trim() && a.summary.trim() && a.image, a.body.trim(), a.product],
      look: a => [a.image, a.title || 'Article title', a.summary, '', ''],
      name: 'Articles', one: 'article', title: a => a.title, sub: a => a.summary, pic: a => a.image,
      blank: () => ({ id: '', title: '', summary: '', image: '', alt: '', product: '', date: today(), points: '', body: '' }),
      fields: () => [['title', 'Title', 'text', 'Write it the way a customer would search. For example: How much does a 3D printed statue cost?', 0], ['summary', 'Short summary', 'area', 'One or two sentences, up to 160 letters. Google often shows this under the title.', 0], ['image', 'Photo', 'pic', '', 0], ['alt', 'What the photo shows', 'text', 'For example: A white 3D printed statue. This helps people who cannot see it, and Google.', 0],
        ['points', 'Key points', 'area', 'Optional. Three or four short lines with the most important facts, one on each line. They are shown in a box at the top.', 1], ['body', 'Article', 'long', 'Leave an empty line between paragraphs. Start a line with # for a heading, with - for a list, or with > for a tip. A heading that ends with ? is also shown under Quick answers on the articles page.', 1], ['product', 'Product shown at the end', 'pick', [['', 'None'], ...doc.products.map(p => [p.id, p.name])], 2]],
      check: a => [!a.title.trim() && ['needs a title', 0], !a.summary.trim() && ['needs a short summary', 0], !a.image && ['needs a photo', 0], !a.body.trim() && ['needs the article text', 1]].filter(Boolean)
    },
    shop: { name: 'Shop', steps: ['Contact', 'Moving strip', 'About page', 'Backup'], need: ['whatsapp', 'instagram'] }
  };
  const SHOP = () => [[doc.store, 'whatsapp', 'WhatsApp number for orders', 'text', 'Every WhatsApp button uses this number. Country code first, digits only. For example 917397044104.', 0], [doc.store, 'phones', 'Phone numbers', 'phones', 'The first number is the one behind the Call button.', 0], [doc.store, 'instagram', 'Instagram link', 'text', '', 0],
    [doc.store, 'email', 'Email', 'text', 'Leave this empty if you do not want to show one.', 0], [doc.store, 'address', 'Town or full address', 'text', '', 0], [doc.store, 'map', 'Google Maps link', 'text', 'In Google Maps, open your shop, tap Share and copy the link. You can leave this empty.', 0], [doc.store, 'hours', 'Opening hours', 'lines', 'One on each line. For example: Monday to Saturday, 10 am to 7 pm. You can leave this empty.', 0],
    [doc, 'ticker', 'Words in the moving strip', 'lines', 'One on each line.', 1], [doc.about, 'title', 'About page heading', 'text', '', 2], [doc.about, 'text', 'About page text', 'lines', 'Each line becomes a paragraph.', 2]];
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  // Articles live in their own file, so the other pages do not have to load them. Here they are part of the same draft
  const join = (d, l) => { delete d.articles; d.articles = l; return d; };
  const fill = d => { d.about ||= { title: 'Sirpi means sculptor.', text: [] }; d.small ||= {}; const s = d.store; s.phones = (s.phones || []).map(p => typeof p === 'string' ? { number: p, name: '' } : p); s.email ??= ''; s.address ??= 'Pondicherry'; s.map ??= ''; s.hours ||= []; return d; };

  /* ---------- Changes ---------- */
  const flat = d => JSON.stringify(d);
  function changes() {
    const was = JSON.parse(base); let n = 0;
    for (const k of ['products', 'offers', 'testimonials', 'articles']) {
      const a = was[k].map(flat), b = doc[k].map(flat), fresh = b.filter(x => !a.includes(x)).length, gone = a.filter(x => !b.includes(x)).length;
      n += Math.max(fresh, gone) || (a.join() !== b.join() ? 1 : 0);
    }
    for (const k of ['store', 'ticker', 'about']) if (flat(was[k]) !== flat(doc[k])) n++;
    return n;
  }
  function state() {
    const n = changes(); $('state').textContent = n ? `${n} ${n === 1 ? 'change' : 'changes'} not published yet` : 'No unpublished changes';
    $('state').classList.toggle('on', n > 0); $('publish').classList.toggle('line', !n);
  }
  const changed = () => { state(); clearTimeout(saveWait); saveWait = setTimeout(flush, 250); };
  const flush = async () => { clearTimeout(saveWait); try { if (changes()) await keep('draft', { doc, base }); else await drop('draft'); } catch { toast('This browser could not save the draft. Publish or download it before closing.'); } };
  addEventListener('pagehide', flush);

  /* ---------- Screens ---------- */
  function draw() { tabs(); list(); edit(); state(); }
  const tabs = () => $('tabs').innerHTML = Object.entries(KINDS).map(([k, v]) => `<button data-tab="${k}"${k === tab || (tab === 'prices' && k === 'products') ? ' aria-current="page"' : ''}><i class="ad-i i-${k}" aria-hidden="true"></i><span>${v.name}</span>${doc[k] ? `<small>${doc[k].length}</small>` : ''}</button>`).join('') + '<a href="index.html" target="_blank" rel="noopener">Open the website ↗</a>';
  const img = u => u ? `<img src="${esc(u)}" alt="" loading="lazy">` : '<span class="no" aria-hidden="true">No photo</span>';
  function list() {
    const K = KINDS[tab], all = doc[tab]; $('main').classList.toggle('solo', !all); if (!all) { $('list').innerHTML = ''; return; }
    const hit = all.map((x, i) => [x, i]).filter(([x]) => (K.title(x) + ' ' + K.sub(x)).toLowerCase().includes(find.toLowerCase()));
    const row = ([x, i]) => {
      const bad = K.check(x)[0], name = esc(K.title(x) || 'No name yet');
      return `<li class="ad-row${i === at ? ' on' : ''}"><button data-open="${i}"${i === at ? ' aria-current="true"' : ''}>${img(K.pic(x))}<span><b>${name}</b><small${bad ? ' class="bad"' : ''}>${esc(bad ? bad[0][0].toUpperCase() + bad[0].slice(1) : K.sub(x))}</small></span>${arrange ? '' : '<i class="ad-ch" aria-hidden="true"></i>'}</button>
      ${arrange ? `<span class="ad-mv"><button data-mv="${i},-1" aria-label="Move ${name} up"${i ? '' : ' disabled'}>↑</button><button data-mv="${i},1" aria-label="Move ${name} down"${i < all.length - 1 ? '' : ' disabled'}>↓</button></span>` : ''}</li>`;
    };
    $('list').innerHTML = `<div class="ad-bar"><h2>${K.name}</h2><button class="btn" data-new>Add ${K.one}</button></div>
      <input id="find" type="search" placeholder="Search ${K.name.toLowerCase()}" aria-label="Search ${K.name.toLowerCase()}" value="${esc(find)}">
      <div class="ad-tools">${tab === 'products' ? '<button data-go="prices">Change all prices</button>' : ''}${all.length > 1 ? `<button data-act="arrange" aria-pressed="${arrange}">${arrange ? 'Done arranging' : 'Change the order'}</button>` : ''}</div>
      <ul>${hit.map(row).join('') || `<li class="ad-none">${find ? 'Nothing matches that search.' : `No ${K.name.toLowerCase()} yet. Press "Add ${K.one}".`}</li>`}</ul>`;
  }

  /* Home: the everyday jobs, what is still missing, and how changes reach the website */
  const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  function home() {
    const free = doc.products.filter(p => p.price == null).length, fake = doc.testimonials.filter(r => r.sample).length, bad = problems();
    const jobs = [['new:products', 'products', 'Add a product', 'Photos, name and price'], ['prices', 'offers', 'Change prices', 'All products on one screen'], ['products', 'products', 'Edit a product', 'Words, photos or order'], ['new:offers', 'offers', 'Add an offer', 'Shown on the home page'], ['new:testimonials', 'testimonials', 'Add a review', 'What a customer told you'], ['new:articles', 'articles', 'Write an article', 'Helps people find you on Google'], ['shop', 'shop', 'Phone and shop details', 'Numbers, links and About page']];
    const todo = [...bad.map(([k, i, m, st]) => [`data-jump="${k},${i},${st || 0}"`, m, 'Fix']), ...(free ? [['data-go="prices"', `${count(free, 'product has', 'products have')} no price`, 'Add prices']] : []), ...(fake ? [['data-go="testimonials"', `${count(fake, 'review is a sample', 'reviews are samples')}, not from real customers`, 'Replace']] : [])];
    return `<div class="ad-page"><h1>What do you want to do?</h1>
      <ul class="ad-jobs">${jobs.map(([g, i, t, d]) => `<li><button data-go="${g}"><i class="ad-i i-${i}" aria-hidden="true"></i><span><b>${t}</b><small>${d}</small></span></button></li>`).join('')}</ul>
      <div class="ad-split"><section><h2>Still to do</h2>${todo.length ? `<ul class="ad-todo">${todo.map(([a, t, b]) => `<li><span>${esc(t)}</span><button class="btn line" ${a} aria-label="${esc(b + ': ' + t)}">${b}</button></li>`).join('')}</ul>` : '<p>Nothing. Everything is filled in.</p>'}</section>
      <section><h2>How it works</h2><ol class="ad-how"><li><b>Change anything</b>It saves by itself on this device.</li><li><b>Preview</b>See your changes on the real pages. Only you can see them.</li><li><b>Publish</b>Everyone sees them in a minute or two.</li></ol></section></div></div>`;
  }
  const prices = () => `<div class="ad-page ad-narrow"><button class="ad-back" data-go="products">Products</button><h1>All prices</h1><p>A price that is empty or switched off shows as "Price on request".</p>
    <label class="ad-tick ad-all"><input type="checkbox" id="allPrices"${doc.store.hidePrices ? '' : ' checked'}><span>Show prices on the website<small>Turn this off to hide every product price at once. Offers have their own text.</small></span></label>
    <ul class="ad-prices">${doc.products.map((p, i) => `<li>${img(p.images?.[0] || p.image)}<div><label for="pr${i}">${esc(p.name || 'No name yet')}</label><label class="ad-see"><input type="checkbox" data-see="${i}"${p.hidePrice ? '' : ' checked'}${doc.store.hidePrices ? ' disabled' : ''} aria-label="Show the price of ${esc(p.name)}">Show</label></div><span>₹<input id="pr${i}" data-price="${i}" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="${p.price ?? ''}" placeholder="On request"></span></li>`).join('')}</ul>
    <div class="ad-next"><span></span><button class="btn" data-act="done">Done</button></div></div>`;
  const target = () => doc[tab]?.[at];
  const control = (o, [k, label, type, extra], id) => {
    const need = KINDS[tab].need.includes(k) ? ' <em>needed</em>' : '';
    const v = o[k], hint = extra && typeof extra === 'string' ? `<small id="${id}h">${esc(extra)}</small>` : '', d = `id="${id}" data-k="${id}"${hint ? ` aria-describedby="${id}h"` : ''}`;
    if (type === 'tick') return `<label class="ad-tick"><input type="checkbox" ${d}${v ? ' checked' : ''}>${esc(label)}</label>`;
    if (type === 'show') return `<label class="ad-tick"><input type="checkbox" ${d}${v ? '' : ' checked'}>${esc(label)}</label>${doc.store.hidePrices ? '<p class="ad-warn">All prices are switched off. Turn them on in "Change all prices".</p>' : ''}`;
    let html = '';
    if (type === 'text') html = `<input ${d} value="${esc(v)}">`;
    if (type === 'price') html = `<span class="ad-rs">₹<input ${d} inputmode="decimal" placeholder="On request" value="${v ?? ''}"></span>`;
    if (type === 'area') html = `<textarea ${d} rows="5">${esc(v)}</textarea>`;
    if (type === 'long') html = `<div class="ad-write"><button type="button" class="btn line" data-ins="# ">Heading</button><button type="button" class="btn line" data-ins="- ">List</button><button type="button" class="btn line" data-ins="> ">Tip</button></div><textarea ${d} rows="18">${esc(v)}</textarea>`;
    if (type === 'lines') html = `<textarea ${d} rows="${Math.max(4, Math.min(9, (v || []).length + 1))}">${esc((v || []).join('\n'))}</textarea>`;
    if (type === 'pick') html = `<select ${d}>${extra.map(([a, b]) => `<option value="${esc(a)}"${a === (v || '') ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    if (type === 'stars') html = `<div class="ad-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" class="${n <= v ? 'on' : ''}" aria-pressed="${n === v}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}</div>`;
    if (type === 'asks') html = `${(v || []).map((f, i) => `<div class="ad-ask"><input data-ask="${i},label" value="${esc(f.label)}" placeholder="Question" aria-label="Question ${i + 1}"><input data-ask="${i},hint" value="${esc(f.hint)}" placeholder="Example answer" aria-label="Example answer ${i + 1}"><button class="ad-x" data-unask="${i}" aria-label="Remove question ${i + 1}">✕</button></div>`).join('')}<button class="btn line" data-addask>Add a question</button>`;
    if (type === 'phones') html = `${v.map((p, i) => `<div class="ad-tel"><input data-tel="${i},number" type="tel" value="${esc(p.number)}" placeholder="+91 98765 43210" aria-label="Phone number ${i + 1}"><input data-tel="${i},name" value="${esc(p.name)}" placeholder="Name, for example Orders" aria-label="Name for number ${i + 1}">${p.number.replace(/\D/g, '').slice(-10) === doc.store.whatsapp.slice(-10) ? '<small>This is your WhatsApp number for orders</small>' : `<label class="ad-tick"><input type="checkbox" data-tel="${i},wa"${p.wa ? ' checked' : ''}>This number is on WhatsApp too</label>`}<span>${i ? `<button type="button" class="btn line" data-telup="${i}" aria-label="Move number ${i + 1} up">Move up</button>` : ''}<button type="button" class="btn line del" data-untel="${i}" aria-label="Remove number ${i + 1}">Remove</button></span></div>`).join('')}<button type="button" class="btn line" data-addtel>Add a phone number</button>`;
    if (type === 'pics' || type === 'pic') {
      const l = type === 'pics' ? v || [] : v ? [v] : [];
      html = `<div class="ad-pics">${l.map((s, i) => `<figure><img src="${esc(s)}" alt="Photo ${i + 1}"><figcaption>${type === 'pic' ? '' : i ? `<button data-main="${i}" aria-label="Make photo ${i + 1} the main one">Make main</button>` : '<span>Main photo</span>'}<button data-unpic="${i}" aria-label="Remove photo ${i + 1}">Remove</button></figcaption></figure>`).join('')}<label class="ad-add"><input type="file" accept="image/*" data-file="${k}"${type === 'pics' ? ' multiple' : ''}>${type === 'pic' && l.length ? 'Change photo' : 'Add photo'}</label></div>`;
    }
    const single = !['stars', 'asks', 'pics', 'pic', 'phones'].includes(type);
    return `<div class="ad-f">${single ? `<label for="${id}">${esc(label)}${need}</label>` : `<span class="l">${esc(label)}${need}</span>`}${html}${hint}</div>`;
  };
  let slots = [];
  // Which steps are filled in, and the small picture of the result beside the form
  const marks = () => { const o = target(), d = o && KINDS[tab].done(o); if (d) $('edit').querySelectorAll('.ad-steps button').forEach((b, i) => b.classList.toggle('ok', !!d[i])); };
  function look() {
    const o = target(), l = $('look'); if (!o || !l) return; const [pic, name, line, big, button] = KINDS[tab].look(o);
    l.innerHTML = `<h2>How it looks</h2><div>${pic ? `<img src="${esc(pic)}" alt="">` : o.names ? `<span class="no">${esc(o.names.join(', '))}</span>` : '<span class="no">No photo yet</span>'}<b>${esc(name)}</b>${line ? `<p>${esc(line)}</p>` : ''}${big ? `<strong>${esc(big)}</strong>` : ''}${button ? `<span class="btn">${esc(button)}</span>` : ''}</div>`;
  }
  const BACKUP = () => `<div class="ad-set"><p><b>Publishing key</b>${key.get() ? 'Connected to GitHub on this device.' : 'Not connected yet. You need it once, before you publish.'}</p><button class="btn line" data-act="key">${key.get() ? 'Change key' : 'Connect to GitHub'}</button></div>
    <div class="ad-set"><p><b>Save a copy</b>Keep a file with all products and details.</p><button class="btn line" data-act="download">Download a copy</button></div>
    <div class="ad-set"><p><b>Use a saved copy</b>It opens as a draft. Nothing changes on the website until you publish.</p><label class="btn line">Load a copy<input type="file" accept=".json" id="restore"></label></div>
    <div class="ad-set"><p><b>Start again</b>Go back to what is on the website now.</p><button class="btn line del" data-act="discard">Throw away my changes</button></div>`;
  function edit() {
    const box = $('edit'), K = KINDS[tab], shop = tab === 'shop', o = target(); slots = [];
    if (tab === 'start') { box.innerHTML = home(); return; }
    if (tab === 'prices') { box.innerHTML = prices(); return; }
    if (!o && !shop) { box.innerHTML = `<p class="ad-none">Choose a ${K.one} from the list, or add a new one.</p>`; return; }
    slots = shop ? SHOP().map(([o, ...f]) => [o, f]) : K.fields(o).map(f => [o, f]);
    const last = K.steps.length - 1, body = slots.map(([o, f], i) => f[4] === step ? control(o, f, 'f' + i) : '').join('');
    box.innerHTML = `<div class="ad-head">${shop ? '' : `<button class="ad-back" data-act="back">${K.name}</button>`}<h1 id="eh">${shop ? 'Shop details' : esc(K.title(o) || 'New ' + K.one)}</h1>${shop ? '' : `<button class="btn line del" data-act="delete">Delete</button>`}</div>
      <ol class="ad-steps">${K.steps.map((n, i) => `<li><button data-step="${i}"${i === step ? ' aria-current="step"' : ''}><i>${shop ? '' : i + 1}</i>${n}</button></li>`).join('')}</ol>
      <div class="ad-body"><div class="ad-form">${shop && step === last ? BACKUP() : body}</div>${shop ? '' : '<aside class="ad-look" id="look" aria-label="How it looks"></aside>'}</div>
      <div class="ad-next">${step ? `<button class="btn line" data-step="${step - 1}">Back</button>` : '<span></span>'}${step < last ? `<button class="btn" data-step="${step + 1}">Next: ${K.steps[step + 1]}</button>` : '<button class="btn" data-act="done">Done</button>'}</div>`;
    marks(); look();
  }
  const top = () => { scrollTo(0, 0); $('edit').scrollTop = 0; };
  // On a phone the editor covers the list, and the phone's own back button returns to the list
  const cover = on => { const m = $('main').classList; if (on && !m.contains('open') && phone.matches) history.pushState({ ed: 1 }, ''); m.toggle('open', on); document.body.classList.toggle('ad-in', on); };
  const leave = () => { if (phone.matches && history.state?.ed) history.back(); else closeUp(); };
  const closeUp = () => { cover(false); at = phone.matches ? -1 : at; arrange = false; list(); edit(); top(); };
  addEventListener('popstate', () => doc && $('main').classList.contains('open') && closeUp());
  phone.addEventListener('change', () => { if (!doc) return; if (!phone.matches && doc[tab]) at = Math.max(0, at); draw(); });
  function show(k, i = phone.matches ? -1 : 0, st = 0) { tab = k; at = i; step = st; find = ''; arrange = false; cover(i >= 0 && !!doc[k]); draw(); top(); }
  function add(k) { const x = KINDS[k].blank(); if (k === 'products' || k === 'articles') x.id = 'new-' + Date.now().toString(36); doc[k].unshift(x); show(k, 0); changed(); $('eh').tabIndex = -1; $('eh').focus({ preventScroll: true }); }
  function finished() {
    if (!changes()) return tab === 'shop' || tab === 'prices' ? show('start') : phone.matches ? leave() : toast('Nothing was changed.');
    const d = box('<h2>Saved on this device</h2><p>Visitors do not see it yet. Preview it first, or publish it now.</p><div class="ad-acts"><button class="btn" id="dpub">Publish</button><button class="btn line" id="dpre">Preview site</button><button class="btn line" data-shut>Keep editing</button></div>');
    d.querySelector('#dpub').onclick = () => { d.close(); $('publish').onclick(); }; d.querySelector('#dpre').onclick = () => { d.close(); $('preview').onclick(); };
  }

  /* ---------- Editing ---------- */
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'find') { find = t.value; const p = t.selectionStart; list(); $('find').focus(); $('find').setSelectionRange(p, p); return; }
    if (t.dataset.ask) { const [i, k] = t.dataset.ask.split(','); target().fields[i][k] = t.value; return changed(); }
    if (t.dataset.tel) { const [i, k] = t.dataset.tel.split(','), p = doc.store.phones[i]; if (k !== 'wa') p[k] = t.value; else if (t.checked) p.wa = true; else delete p.wa; return changed(); }
    if (t.id === 'allPrices') { if (t.checked) delete doc.store.hidePrices; else doc.store.hidePrices = true; edit(); $('allPrices').focus({ preventScroll: true }); return changed(); }
    if (t.dataset.see) { const p = doc.products[+t.dataset.see]; if (t.checked) delete p.hidePrice; else p.hidePrice = true; return changed(); }
    if (t.dataset.price) { const n = t.value.replace(/[^\d.]/g, ''); doc.products[+t.dataset.price].price = n && Number.isFinite(+n) ? +n : null; return changed(); }
    if (!t.dataset.k) return;
    const [o, [k, , type]] = slots[+t.dataset.k.slice(1)];
    if (type === 'price') { const n = t.value.replace(/[^\d.]/g, ''); o[k] = n && Number.isFinite(+n) ? +n : null; }
    else if (type === 'lines') o[k] = t.value.split('\n').map(s => s.trim()).filter(Boolean);
    else if (type === 'tick') { if (t.checked) o[k] = true; else delete o[k]; }
    else if (type === 'show') { if (t.checked) delete o[k]; else o[k] = true; list(); }
    else if (type === 'pick' && !t.value) delete o[k];
    else o[k] = k === 'whatsapp' ? t.value.replace(/\D/g, '') : t.value;
    if (tab === 'products' && k === 'make') { if (o.make) o.makeText ||= 'Design it in 3D'; else delete o.makeText; edit(); }
    if (tab === 'offers' && k === 'link') edit();
    if (tab === 'testimonials' && k === 'product') { const p = doc.products.find(p => p.id === o.product); if (p) { o.item = p.name; o.image = p.image; edit(); } }
    marks(); look();
    if (tab !== 'shop') { if ($('eh')) $('eh').textContent = KINDS[tab].title(o) || 'New ' + KINDS[tab].one; if (['name', 'title', 'price', 'text', 'product', 'summary', 'body'].includes(k)) list(); }
    changed();
  });
  const slug = (p, list = doc.products, other = 'product') => { const s = (p.name ?? p.title).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').slice(0, 70).replace(/^-|-$/g, '') || other; let id = s, n = 2; while (list.some(x => x !== p && x.id === id)) id = `${s}-${n++}`; return id; };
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
    if (t.id === 'restore' && t.files[0]) t.files[0].text().then(s => { const d = JSON.parse(s); if (!Array.isArray(d.products) || !d.store || !Array.isArray(d.offers) || !Array.isArray(d.testimonials) || !d.categories?.length) throw 0; doc = join(fill(d), Array.isArray(d.articles) ? d.articles : doc.articles); show('start'); changed(); toast('Copy loaded as a draft.'); }).catch(() => toast('That is not a Sirpi copy. Choose a file made with "Download a copy".'));
  });
  ['dragover', 'dragleave', 'drop'].forEach(n => document.addEventListener(n, e => {
    const a = e.target.closest?.('.ad-add'); if (n !== 'dragleave') e.preventDefault(); if (!a) return;
    a.classList.toggle('over', n === 'dragover'); if (n === 'drop') { const i = a.querySelector('input'), f = [...e.dataTransfer.files]; photos(i.multiple ? f : f.slice(0, 1), i.dataset.file); }
  }));

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !doc) return; const d = b.dataset, o = target();
    if (d.tab) { show(d.tab); $('tabs').querySelector('[aria-current]').focus({ preventScroll: true }); }
    else if (d.go) { const [a, k] = d.go.split(':'); a === 'new' ? add(k) : show(a); }
    else if (d.step) { step = +d.step; edit(); top(); $('edit').querySelector('[aria-current=step]').focus({ preventScroll: true }); }
    else if (d.open) { at = +d.open; step = 0; cover(true); list(); edit(); top(); if (!phone.matches) $('list').querySelector('[aria-current]')?.focus({ preventScroll: true }); }
    else if ('new' in d) add(tab);
    else if (d.mv) { const [i, by] = d.mv.split(',').map(Number), l = doc[tab], cur = l[at]; [l[i], l[i + by]] = [l[i + by], l[i]]; at = l.indexOf(cur); list(); $('list').querySelector(`[data-mv="${i + by},${by}"]:not(:disabled)`)?.focus(); changed(); }
    else if (d.star) { o.rating = +d.star; edit(); changed(); }
    else if (d.main) { o.images.unshift(o.images.splice(+d.main, 1)[0]); main(o); edit(); list(); changed(); }
    else if (d.unpic) { if (tab === 'products') { o.images.splice(+d.unpic, 1); main(o); } else o.image = ''; edit(); list(); changed(); }
    else if ('addtel' in d) { doc.store.phones.push({ number: '', name: '' }); edit(); changed(); const q = $('edit').querySelectorAll('[data-tel$=number]'); q[q.length - 1].focus(); }
    else if (d.untel) { doc.store.phones.splice(+d.untel, 1); edit(); changed(); $('edit').querySelector('[data-addtel]').focus(); }
    else if (d.telup) { const l = doc.store.phones, i = +d.telup; [l[i - 1], l[i]] = [l[i], l[i - 1]]; edit(); changed(); $('edit').querySelector(`[data-tel="${i - 1},number"]`).focus(); }
    else if ('addask' in d) { (o.fields ||= []).push({ label: '', hint: '', max: 40 }); edit(); changed(); const q = $('edit').querySelectorAll('[data-ask$=label]'); q[q.length - 1].focus(); }
    else if (d.unask) { o.fields.splice(+d.unask, 1); edit(); changed(); }
    else if (d.ins) { // puts # or - at the start of the line being written
      const t = $('edit').querySelector('.ad-write+textarea'), v = t.value, p = t.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1, line = v.slice(a).split('\n')[0], clean = line.replace(/^(#+|-)\s*/, ''), put = line.startsWith(d.ins) ? clean : d.ins + clean;
      t.setRangeText(put, a, a + line.length, 'end'); t.focus(); t.dispatchEvent(new Event('input', { bubbles: true }));
    }
    else if (d.act === 'back') leave();
    else if (d.act === 'done') finished();
    else if (d.act === 'arrange') { arrange = !arrange; find = ''; list(); $('list').querySelector('[data-act=arrange]').focus({ preventScroll: true }); }
    else if (d.act === 'delete') remove(o);
    else if (d.act === 'download') { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(ready(doc), null, 2)], { type: 'application/json' })), download: 'products.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    else if (d.act === 'key') connect();
    else if (d.act === 'discard') ask('Throw away your changes?', 'The draft goes back to what is published now.', 'Throw away changes', () => { doc = JSON.parse(base); show('start'); flush(); });
    else if (d.jump) { const [k, i, st] = d.jump.split(','); $('dlg').close(); show(k, +i, +st || 0); }
  });
  function remove(o) {
    const before = copy(doc), was = at, name = KINDS[tab].title(o) || 'New ' + KINDS[tab].one, t = tab;
    doc[tab].splice(at, 1);
    if (tab === 'products') { doc.testimonials.forEach(r => { if (r.product === o.id) delete r.product; }); doc.articles.forEach(a => { if (a.product === o.id) a.product = ''; }); }
    if (phone.matches) leave(); else { at = Math.min(at, doc[tab].length - 1); step = 0; } draw(); changed();
    const hero = tab === 'products' && ['murugan-statue', 'vivekananda-statue'].includes(o.id) ? ' The home page animation still links to it.' : '';
    toast(`${name} deleted.${hero}`, 'Undo', () => { doc = before; show(t, phone.matches ? -1 : was); changed(); });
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
    c.articles.forEach(a => { ['title', 'summary', 'body', 'alt', 'points'].forEach(k => a[k] = (a[k] || '').trim()); });
    const s = c.store; s.phones = s.phones.filter(p => p.number.trim()).map(p => ({ ...p, number: p.number.trim(), name: (p.name || '').trim() })); ['email', 'address', 'map', 'instagram'].forEach(k => s[k] = s[k].trim());
    return c;
  }
  const problems = () => [...['products', 'offers', 'testimonials', 'articles'].flatMap(k => doc[k].flatMap((x, i) => KINDS[k].check(x).map(m => [k, i, `${KINDS[k].title(x) || 'New ' + KINDS[k].one} ${m[0]}`, m[1]]))),
    ...(!doc.products.length ? [['products', 0, 'Keep at least one product']] : []), ...(!doc.offers.length ? [['offers', 0, 'Keep at least one offer']] : []),
    ...(/^\d{11,15}$/.test(doc.store.whatsapp) ? [] : [['shop', 0, 'The WhatsApp number needs the country code and digits only']]), ...(/^https:\/\/(www\.)?instagram\.com\//.test(doc.store.instagram) ? [] : [['shop', 0, 'The Instagram link should start with https://www.instagram.com/']]),
    ...doc.store.phones.filter(p => p.number.trim() && !/^\+?\d{10,15}$/.test(p.number.replace(/[\s()-]/g, ''))).map(p => ['shop', 0, `The phone number ${p.number} needs 10 to 15 digits`]),
    ...(!doc.store.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doc.store.email.trim()) ? [] : [['shop', 0, 'The email address does not look complete']]), ...(!doc.store.map.trim() || /^https:\/\//.test(doc.store.map.trim()) ? [] : [['shop', 0, 'The Google Maps link should start with https://']])];

  /* ---------- GitHub ---------- */
  async function gh(path, body, method) {
    const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: { Authorization: 'Bearer ' + key.get(), Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
    if (!r.ok) throw Object.assign(Error((await r.json().catch(() => ({}))).message || 'HTTP ' + r.status), { status: r.status });
    return r.json();
  }
  const text = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const repoFile = async (f, branch) => text((await gh(`/contents/${f}?ref=${branch}`)).content);
  const liveFile = async branch => { const [a, b] = await Promise.all([repoFile(FILE, branch), repoFile(WORDS, branch)]); return flat(join(fill(JSON.parse(a)), JSON.parse(b))); };
  const why = e => e.status === 401 ? 'GitHub did not accept the key. It may have expired. Make a new one and connect again.' : [403, 404].includes(e.status) ? 'This key cannot change the website. Give it "Contents: Read and write" for the website repository.' : [409, 422].includes(e.status) ? 'The website was changed at the same moment. Press Publish again.' : e.status ? `GitHub answered: ${e.message}` : 'GitHub could not be reached. Check the internet connection and try again.';
  function connect(then) {
    const d = box(`<h2>Connect to GitHub</h2><p>Publishing needs a key from the GitHub account that owns the website. You do this once.</p>
      <ol><li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub, new access token</a>.</li><li>Under Repository access, choose "Only select repositories" and pick <b>${esc(REPO.split('/')[1])}</b>.</li><li>Under Permissions, set <b>Contents</b> to <b>Read and write</b>.</li><li>Generate the token and paste it here.</li></ol>
      <div class="ad-f"><label for="tok">Access key</label><input id="tok" type="password" autocomplete="off" spellcheck="false"><small>The key stays in this browser and is only sent to GitHub. Never share it.</small></div>
      <label class="ad-tick"><input type="checkbox" id="stay">Remember it on this device</label><p class="err" id="terr" role="alert"></p>
      <div class="ad-acts"><button class="btn" id="tgo">Connect</button>${key.get() ? '<button class="btn line" id="tout">Disconnect</button>' : ''}<button class="btn line" data-shut>Cancel</button></div>`);
    if (key.get()) d.querySelector('#tout').onclick = () => { key.clear(); d.close(); if (tab === 'shop') edit(); toast('Disconnected from GitHub.'); };
    d.querySelector('#tgo').onclick = async e => {
      const v = $('tok').value.trim(); if (!v) { $('terr').textContent = 'Paste the key first.'; return $('tok').focus(); }
      const old = key.get(), stayed = !!localStorage.sirpiKey; e.target.disabled = true; key.set(v, $('stay').checked);
      try { const r = await gh(''); if (!r.permissions?.push) throw Object.assign(Error(), { status: 403 }); d.close(); toast('Connected to GitHub.'); if (tab === 'shop') edit(); then?.(); }
      catch (x) { if (old) key.set(old, stayed); else key.clear(); if ($('terr')) { $('terr').textContent = why(x); e.target.disabled = false; } }
    };
  }
  $('preview').onclick = async () => { const w = open('about:blank', '_blank'); await keep('preview', ready(doc)); if (w) w.location = 'index.html?preview=1'; else location = 'index.html?preview=1'; };
  $('publish').onclick = () => {
    if (!doc) return; if (!changes()) return toast('Nothing to publish. The website already has everything.');
    const bad = problems();
    if (bad.length) return box(`<h2>A few things are missing</h2><ul>${bad.map(([k, i, m, st]) => `<li><button data-jump="${k},${i},${st || 0}">${esc(m)}</button></li>`).join('')}</ul><div class="ad-acts"><button class="btn line" data-shut>Close</button></div>`);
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
      const now = await liveFile(heads[0][0]);
      if (!force && now !== base) {
        sending = false; $('dlg').close();
        const d = box(`<h2>The website was changed somewhere else</h2><p>Someone published from another device after you opened this draft. Publishing yours replaces their changes.</p><div class="ad-acts"><button class="btn" id="mine">Publish mine</button><button class="btn line" id="theirs">Use the published one</button><button class="btn line" data-shut>Cancel</button></div>`);
        d.querySelector('#mine').onclick = () => publish(true); d.querySelector('#theirs').onclick = () => { base = now; doc = JSON.parse(now); d.close(); show('start'); flush(); }; return;
      }
      // New photos become files; the list then points at them
      const out = ready(doc), files = [], done = new Map(), stamp = Date.now().toString(36);
      out.products.forEach(p => { if (/^new-/.test(p.id)) { const was = p.id; p.id = ''; p.id = slugIn(out, p); out.testimonials.forEach(r => { if (r.product === was) r.product = p.id; }); out.articles.forEach(a => { if (a.product === was) a.product = p.id; }); } });
      const before = JSON.parse(now).articles;
      out.articles.forEach(a => { if (/^new-/.test(a.id)) { a.id = ''; a.id = slug(a, out.articles, 'article'); } else { const old = before.find(b => b.id === a.id); if (old && flat(old) !== flat(a)) a.updated = today(); } });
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
      for (const a of out.articles) if (a.image) a.image = await swap(a.image, 'article');
      say('Saving the changes');
      const articles = out.articles, words = JSON.stringify(articles, null, 2) + '\n'; delete out.articles;
      const body = JSON.stringify(out, null, 2) + '\n', page = (path, content) => files.push({ path, mode: '100644', type: 'blob', content });
      // Every article becomes a real page, so Google can read it
      page(WORDS, words); Object.entries(ArticlePage.pages(articles, out, await repoFile('articles.html', heads[0][0]))).forEach(([f, t]) => page(f, t));
      before.filter(b => !articles.some(a => a.id === b.id)).forEach(b => files.push({ path: ArticlePage.url(b), mode: '100644', type: 'blob', sha: null }));
      for (const [b, sha] of heads) {
        const c = await gh('/git/commits/' + sha), tree = await gh('/git/trees', { base_tree: c.tree.sha, tree: [...files, { path: FILE, mode: '100644', type: 'blob', content: body }] });
        const next = await gh('/git/commits', { message: 'Update the website from the admin panel', tree: tree.sha, parents: [sha] });
        await gh('/git/refs/heads/' + b, { sha: next.sha }, 'PATCH');
      }
      // Photos stay visible here even before the website has finished updating
      doc = join(fill(JSON.parse(body)), JSON.parse(words)); base = flat(doc); at = Math.min(at, 0); if (at < 0 || !doc[tab]) cover(false); await drop('draft'); await keep('sent', { doc: base, when: Date.now() }); draw();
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
    try { if (!live) { const [a, b] = await Promise.all([FILE, WORDS].map(async f => (await fetch(f, { cache: 'no-store' })).json())); live = flat(join(fill(a), b)); } }
    catch { $('state').textContent = 'The product list did not load. Refresh the page.'; return; }
    const draft = await load('draft').catch(() => null), sent = await load('sent').catch(() => null);
    // The website needs a minute after publishing, so for a while the published copy kept here is newer
    if (!local && sent && Date.now() - sent.when < 6e5) live = sent.doc;
    base = draft ? draft.base : live; doc = draft ? fill(draft.doc) : JSON.parse(live);
    if (!doc.articles) { const l = JSON.parse(live).articles; join(doc, l); base = flat(join(JSON.parse(base), copy(l))); } // a draft from before articles existed
    history.replaceState(null, ''); if (phone.matches) at = -1;
    draw(); if (draft && changes()) toast('Your unfinished draft is back.');
  })();
}
