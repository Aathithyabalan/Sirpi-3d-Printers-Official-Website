/* Contact: four questions that write the WhatsApp message while they are answered, and the shop's own contact details.
   Numbers, address, hours and the rest all come from data/products.json, which the admin page edits */
{
  const picks = [
    ['A statue', 'assets/town/statue-0.webp', '<img src="assets/town/statue-0.webp" alt="">', ['About 20 cm tall', 'Copper colour', 'For the pooja room', 'It is a gift']],
    ['Keychains', 'assets/products/small/name-keychains.webp', '<i class="mo5 mo5-name"></i>', ['With a name', 'With our logo', '10 or more pieces', 'It is a gift']],
    ['A rack', 'assets/town/rack-1.webp', '<i class="mo5 mo5-rack"></i>', ['For Hot Wheels cars', 'Black colour', 'To hang on a wall', 'It is a gift']],
    ['My own idea', 'assets/town/rocket-0.webp', '<img src="assets/town/rocket-0.webp" alt="">', ['I have a photo', 'I have a drawing', 'I have a 3D file', 'Please help with the design']]
  ];
  const times = ['No hurry', 'This week', 'This month', 'On a date'];
  let what = 0, when = -1, tried = false;
  const val = id => $(id).value.trim(), nozzle = document.querySelector('.prog svg').outerHTML;
  $('ctPick').innerHTML = picks.map(([n, , art], i) => `<label><input type="radio" name="what" value="${i}"${i ? '' : ' checked'}><span><b aria-hidden="true">${art}</b>${n}</span></label>`).join('');
  $('ctWhen').innerHTML = times.map((n, i) => `<label><input type="radio" name="when" value="${i}"><span>${n}</span></label>`).join('');
  const day = () => { const v = $('ctDate').value; return v ? new Date(v + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  const due = () => when < 0 ? '' : when === 3 ? day() && `Needed by: ${day()}` : when ? `Needed: ${times[when].toLowerCase()}` : 'No hurry';
  const lines = () => [`Hi Sirpi${val('ctName') ? `, this is ${val('ctName')}` : ''}.`, `I need: ${picks[what][0]}`, val('ctText'), due()].filter(Boolean);

  // Quick answers go in and out of the text box, so the customer can still change every word
  const has = t => val('ctText').split(/\s*[,\n]\s*/).includes(t);
  const taps = () => { $('ctTap').innerHTML = picks[what][3].map(t => `<button type="button" aria-pressed="${has(t)}">${t}</button>`).join(''); };
  $('ctTap').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const t = b.textContent, now = val('ctText');
    $('ctText').value = has(t) ? now.split('\n').map(l => l.split(/\s*,\s*/).filter(x => x !== t).join(', ')).filter(Boolean).join('\n') : now ? `${now}, ${t}` : t;
    show();
  });

  // The nozzle stands at the question being answered, and the line behind it is printed as answers come in
  const steps = [...$('cq').children], pen = Object.assign(document.createElement('i'), { className: 'cq-pen', innerHTML: nozzle }); let here = steps[0];
  pen.setAttribute('aria-hidden', 'true'); steps[0].before(pen);
  const stand = () => { pen.style.transform = `translateY(${here.offsetTop}px)`; };
  function show() {
    $('ctOut').textContent = lines().join('\n'); document.querySelector('.ct-chat').scrollTop = 9999; // a long message stays in view on the phone
    if (tried && val('ctText')) $('ctErr').textContent = '';
    [true, !!val('ctName'), !!val('ctText'), !!due()].forEach((on, i) => steps[i].classList.toggle('ok', on));
    [...$('ctTap').children].forEach(b => b.setAttribute('aria-pressed', has(b.textContent)));
    stand();
  }
  const go = e => { const li = e.target.closest('.cq>li'); if (li && li !== here) { here = li; steps.forEach(s => s.classList.toggle('at', s === li)); stand(); } };
  $('cq').addEventListener('focusin', go); $('cq').addEventListener('click', go); new ResizeObserver(stand).observe($('cq'));

  // The chosen piece prints itself on the little bed
  function print() {
    const im = $('ctPic'), l = $('ctLine'); im.src = picks[what][1]; im.classList.toggle('full', /^assets\/products\//.test(picks[what][1]) && !/-cut/.test(picks[what][1])); if (calm) return;
    const o = { duration: 1300, easing: 'linear' }, up = `translateY(${-im.offsetHeight}px)`;
    im.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], o);
    l.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: up, opacity: 1, offset: .97 }, { transform: up, opacity: 0 }], o);
  }
  $('ctForm').addEventListener('input', show);
  $('ctPick').addEventListener('change', e => { what = +e.target.value; taps(); print(); show(); });
  $('ctWhen').addEventListener('change', e => { when = +e.target.value; $('ctDay').hidden = when !== 3; show(); });
  { const n = new Date(); $('ctDate').min = new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  $('ctForm').addEventListener('submit', e => {
    e.preventDefault(); tried = true;
    if (!val('ctText')) { $('ctErr').textContent = 'Add a line about the piece, or tap one of the quick answers.'; $('ctText').focus(); return; }
    open(waLink(lines().join('\n')), '_blank', 'noopener');
  });
  { const n = new Date(), t = `${n.getHours() % 12 || 12}:${String(n.getMinutes()).padStart(2, '0')}`; document.querySelectorAll('[data-now]').forEach(e => e.textContent = t + (e.closest('.ct-chat') ? n.getHours() < 12 ? ' am' : ' pm' : '')); }
  taps(); show(); print();

  /* The shop's details. A number that is on WhatsApp gets a chat button, and anything left empty in the admin page is not shown */
  const digits = n => n.replace(/\D/g, ''), same = (a, b) => digits(a).slice(-10) === digits(b).slice(-10);
  const icon = n => `<img src="assets/ui/${n}" alt="" width="34" height="34">`;
  store.then(({ store: s }) => {
    const list = s.phones.map(p => ({ ...p, chat: p.wa || same(p.number, s.whatsapp) }));
    if (!list.some(p => same(p.number, s.whatsapp))) list.unshift({ number: '+' + s.whatsapp.replace(/^(91)(\d{5})(\d{5})$/, '$1 $2 $3'), name: 'WhatsApp', chat: true, only: true });
    const chat = p => same(p.number, s.whatsapp) ? waLink('Hi Sirpi') : `https://wa.me/${digits(p.number).length === 10 ? '91' : ''}${digits(p.number)}?text=${encodeURIComponent('Hi Sirpi')}`;
    $('cwNums').innerHTML = list.map(p => {
      const tel = 'tel:' + p.number.replace(/[^\d+]/g, ''), n = esc(p.number.trim());
      return `<li><p>${esc(p.name || 'Phone')}</p><a class="cw-n" href="${esc(p.only ? chat(p) : tel)}"${p.only ? ' target="_blank" rel="noopener"' : ''}><span>${n}</span></a>
        <div>${p.only ? '' : `<a href="${esc(tel)}" aria-label="Call ${n}">${icon('call.webp?3')}Call</a>`}${p.chat ? `<a href="${esc(chat(p))}" target="_blank" rel="noopener" aria-label="WhatsApp ${n}">${icon('whatsapp.webp?3')}WhatsApp</a>` : ''}<button type="button" data-copy="${n}" aria-label="Copy ${n}">Copy</button></div></li>`;
    }).join('');
    const map = s.map || (/[\d,]/.test(s.address || '') ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Sirpi 3D Printers, ' + s.address)}` : '');
    const tile = (name, text, link, go) => text ? `<${link ? `a href="${esc(link)}"${/^http/.test(link) ? ' target="_blank" rel="noopener"' : ''}` : 'div'}><small>${name}</small><b>${text}</b>${link ? `<span>${go}</span>` : ''}</${link ? 'a' : 'div'}>` : '';
    $('cwMore').innerHTML = `<a class="cw-ig" href="${esc(s.instagram)}" target="_blank" rel="noopener"><img src="assets/ui/insta.webp?2" alt="" width="96" height="96"><div><small>Instagram</small><b>@${esc(handle(s.instagram))}</b></div><span>Visit<em>our Instagram</em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></a>` + tile('Email', esc(s.email), s.email && 'mailto:' + s.email, 'Write to us')
      + tile('We are in', esc(s.address), map, 'Open the map') + tile('Open', (s.hours || []).map(esc).join('<br>'));
    if (!calm) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      $('cwNums').querySelectorAll('.cw-n').forEach((a, i) => { // each number is printed from left to right
        const w = a.firstElementChild.offsetWidth, t = { duration: 1100, delay: i * 420, easing: 'linear', fill: 'backwards' }, z = Object.assign(document.createElement('i'), { innerHTML: nozzle }); a.append(z);
        a.firstElementChild.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], t);
        z.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${w}px)`, opacity: 1, offset: .9 }, { transform: `translate(${w}px,-60px)`, opacity: 0 }], { ...t, duration: 1220 }).onfinish = () => z.remove();
      });
    }, { threshold: .25 }).observe($('cwNums'));
  }, () => { $('cwSay').textContent = loadError(); });
  $('cwNums').addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; $('cwSay').textContent = `${b.dataset.copy} copied`; } catch { b.textContent = 'Press and hold the number'; }
    clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Copy'; $('cwSay').textContent = ''; }, 2200);
  });
}
