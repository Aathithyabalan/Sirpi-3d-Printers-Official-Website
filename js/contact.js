/* Contact: a short form that writes the WhatsApp message while you fill it in */
{
  const picks = [['A statue', 'assets/town/statue-0.webp'], ['Keychains', 'assets/products/small/name-keychains.webp'], ['A rack', 'assets/town/rack-1.webp'], ['My own idea', 'assets/town/rocket-0.webp']];
  let what = 0, tried = false;
  const val = id => $(id).value.trim();
  $('ctPick').innerHTML = picks.map(([n], i) => `<label><input type="radio" name="what" value="${i}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('');
  const lines = () => [`Hi Sirpi${val('ctName') ? `, this is ${val('ctName')}` : ''}.`, `I need: ${picks[what][0]}`, val('ctText'), val('ctWhen') && `Needed by: ${val('ctWhen')}`].filter(Boolean);
  function show() {
    $('ctOut').textContent = lines().join('\n');
    if (tried && val('ctText')) $('ctErr').textContent = '';
  }
  // The chosen piece prints itself on the little bed
  function print() {
    const im = $('ctPic'), l = $('ctLine'); im.src = picks[what][1]; if (calm) return;
    const o = { duration: 1300, easing: 'linear' };
    im.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], o);
    l.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-130px)', opacity: 1, offset: .97 }, { transform: 'translateY(-130px)', opacity: 0 }], o);
  }
  $('ctForm').addEventListener('input', show);
  $('ctPick').addEventListener('change', e => { what = +e.target.value; print(); });
  $('ctForm').addEventListener('submit', e => {
    e.preventDefault(); tried = true;
    if (!val('ctText')) { $('ctErr').textContent = 'Add a line about the piece, so we can answer properly.'; $('ctText').focus(); return; }
    open(waLink(lines().join('\n')), '_blank', 'noopener');
  });
  show(); print();
  store.then(d => {
    const at = d.store.instagram.replace(/\/+$/, '').split('/').pop();
    $('ctWays').innerHTML = `<a href="${esc(waLink('Hi Sirpi'))}" target="_blank" rel="noopener"><small>WhatsApp</small><b>+${esc(d.store.whatsapp.replace(/^(91)(\d{5})(\d{5})$/, '$1 $2 $3'))}</b></a>`
      + d.store.phones.map(n => `<a href="tel:${esc(n.replace(/\s/g, ''))}"><small>Call</small><b>${esc(n)}</b></a>`).join('')
      + `<a href="${esc(d.store.instagram)}" target="_blank" rel="noopener"><small>Instagram</small><b>@${esc(at)}</b></a><div><small>We are in</small><b>Pondicherry</b></div>`;
  }, () => { $('ctWays').textContent = loadError(); });
}
