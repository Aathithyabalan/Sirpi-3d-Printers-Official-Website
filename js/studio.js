/* Makers: name keychain, logo keychain, keyboard stand and team batch (the rack lives in rack.js) */
{
  const studio = $('studio');
  const makers = {}, made = new Set();
  // The first keychain only waits for its own lettering, not for every font
  const chunky = fontSheet.then(() => document.fonts.load('800 100px "Luckiest Guy"', 'Aa'));
  const make = t => { if (made.has(t)) return; made.add(t); Promise.allSettled(t === 'name' ? [chunky] : [fontsReady, store]).then(() => makers[t]?.()); };
  const opened = new Set(['name']);
  const openTab = t => {
    make(t);
    const btn = $('stabs').querySelector(`[data-t="${t}"]`); if (!btn) return;
    studio.dataset.tab = t; choose($('stabs'), btn);
    studio.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== t);
    opened.add(t); const after = btn.nextElementSibling || btn.parentElement.firstElementChild;
    $('nextup').dataset.to = after.dataset.t; $('nextup').querySelector('b').textContent = after.getAttribute('aria-label'); $('nextup').firstElementChild.className = 'mo5 mo5-' + after.dataset.t;
  };
  $('stabs').addEventListener('click', e => e.target.dataset.t && openTab(e.target.dataset.t));
  // As soon as the options come into view a nozzle runs along them and prints their pictures. After that the ones
  // nobody has opened yet jump up in turn: two rounds at most, and never while someone is busy in the maker
  if (!calm) {
    const row = $('stabs'), all = [...row.children], pen = Object.assign(document.createElement('i'), { className: 'pen', innerHTML: $('rvNoz').innerHTML }); let i = 0, left = 0, timer, wait = 0, printed = false;
    const stop = () => all.forEach(b => b.classList.remove('look'));
    const next = () => {
      if (document.hidden || performance.now() < wait) return;
      stop(); const todo = all.filter(b => !opened.has(b.dataset.t));
      if (!todo.length || left-- <= 0) return clearInterval(timer);
      do i = (i + 1) % all.length; while (!todo.includes(all[i]));
      all[i].classList.add('look');
    };
    ['pointerdown', 'input', 'keydown'].forEach(n => studio.addEventListener(n, () => { wait = performance.now() + 6000; stop(); }, { passive: true }));
    new IntersectionObserver(([e]) => {
      clearInterval(timer); stop(); if (!e.isIntersecting) return;
      left = (all.length - 1) * 2; const go = () => { next(); timer = setInterval(next, 1500); };
      if (printed) return go();
      printed = true; row.after(pen); row.classList.add('print');
      timer = setTimeout(() => { row.classList.remove('print'); pen.remove(); go(); }, 1900);
    }, { threshold: .4 }).observe(row);
  }
  // The bar under the maker leads to the next one
  $('nextup').querySelector('.pen').innerHTML = $('rvNoz').innerHTML;
  $('nextup').addEventListener('click', e => { openTab(e.currentTarget.dataset.to); $('stabs').parentElement.scrollIntoView(); });
  // Links such as #studio-batch open the right maker
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#studio-"]'); if (!a) return;
    e.preventDefault(); openTab(a.hash.slice(8)); studio.scrollIntoView();
  });

  if (location.hash.startsWith('#studio-')) { openTab(location.hash.slice(8)); store.then(() => setTimeout(() => studio.scrollIntoView(), 60)); }

  const optionRow = (el, names, onPick) => {
    el.innerHTML = names.map((n, i) => `<button type="button" aria-pressed="${!i}">${n}</button>`).join('');
    el.addEventListener('click', e => { if (e.target.matches('button')) { choose(el, e.target); onPick(e.target.textContent); } });
  };
  const swatchRow = (el, list, start, onPick) => {
    el.innerHTML = list.map(([n, h], i) => `<button type="button" aria-label="${n}" title="${n}" aria-pressed="${i === start}" data-i="${i}" style="background:${h}"></button>`).join('');
    el.addEventListener('click', e => { if (e.target.dataset.i) { choose(el, e.target); onPick(list[e.target.dataset.i]); } });
  };

  // The order buttons play their click hint only while in view
  [...studio.querySelectorAll('.tapme'), $('seeAll'), $('nextup')].forEach(b => new IntersectionObserver(([e]) => b.classList.toggle('hint', e.isIntersecting)).observe(b));

  // Reset puts one maker back to how it first opened; "Undo" brings the visitor's own version back
  const state = p => [...p.querySelectorAll('.sw,.opts')].map(g => [...g.children].findIndex(b => b.getAttribute('aria-pressed') === 'true'));
  const apply = (p, picks, values) => {
    p.querySelectorAll('input:not([type=file]),textarea').forEach((el, i) => { if (el.value !== values[i]) { el.value = values[i]; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    p.querySelectorAll('.sw,.opts').forEach((g, i) => { const b = g.children[picks[i]]; if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); });
  };
  const first = {}, vals = p => [...p.querySelectorAll('input:not([type=file]),textarea')].map(el => el.value);
  studio.querySelectorAll('[data-reset]').forEach(r => {
    const p = r.closest('[data-panel]'), word = r.lastChild; let back = null, wait;
    const plain = () => { back = null; word.data = 'Reset'; clearTimeout(wait); };
    addEventListener('DOMContentLoaded', () => first[p.dataset.panel] = state(p)); // every maker's script has run by then
    r.addEventListener('click', () => {
      if (back) { const b = back; plain(); p.dispatchEvent(new CustomEvent('restore', { detail: b.extra })); apply(p, b.picks, b.values); }
      else {
        const keep = { picks: state(p), values: vals(p), extra: {} };
        p.dispatchEvent(new CustomEvent('restart', { detail: keep.extra }));
        apply(p, first[p.dataset.panel] || keep.picks, [...p.querySelectorAll('input:not([type=file]),textarea')].map(el => el.defaultValue));
        back = keep; word.data = 'Undo'; wait = setTimeout(plain, 8000);
      }
      if (!calm) r.firstChild.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }], { duration: 500, easing: 'ease-out' });
    });
    p.addEventListener('input', e => e.isTrusted && back && plain()); p.addEventListener('click', e => e.isTrusted && back && !r.contains(e.target) && e.target.matches('.sw button,.opts button') && plain());
  });

  /* ----- Name keychain ----- */
  const pick = design;
  const kc = $('kc'), bench = $('bench');
  function build(quiet) {
    const raw = pick.name = $('nm').value.trim() || 'Name', p = solidKeychain(raw, pick);
    kc.innerHTML = p.html;
    kc.style.maxWidth = Math.min(720, p.width * 1.7) + 'px';
    kc.setAttribute('aria-label', `${pick.text[0]} keychain on a ${pick.base[0].toLowerCase()} base with the name ${raw}`);
    setWa($('kcOrder'), `Hi Sirpi, I would like a name keychain.\nName: ${raw}\nLetters: ${pick.text[0]}\nBase: ${pick.base[0]}\nLettering: ${pick.font}\nShape: ${pick.shape}`);
    if (quiet !== true) document.dispatchEvent(new CustomEvent('design', { detail: 'maker' }));
  }
  document.addEventListener('design', e => { if (e.detail !== 'printer') return; $('nm').value = pick.name; choose($('cText'), $('cText').children[palette.indexOf(pick.text)]); choose($('cBase'), $('cBase').children[palette.indexOf(pick.base)]); if (made.has('name')) build(true); });
  $('nm').addEventListener('input', () => build());
  swatchRow($('cText'), palette, 0, c => { pick.text = c; build(); });
  swatchRow($('cBase'), palette, 5, c => { pick.base = c; build(); });
  optionRow($('cFont'), Object.keys(fonts), f => { pick.font = f; build(); });
  optionRow($('cSym'), Object.keys(shapes), s => { pick.shape = s; build(); });

  // Drag to spin, with a little momentum and a slow idle sway
  function spinner(bench, obj, { ry = -24, rx = -14, rz = 0, limit = 999, fit = 0 } = {}) {
    let vy = 0, held = null, seen = false, running = false;
    const pose = t => {
      const k = fit ? Math.min(1.15, bench.clientWidth / fit) : 1;
      const sway = held || calm ? 0 : Math.sin(t / 1400) * 7;
      obj.style.transform = `scale(${k.toFixed(3)}) rotateX(${rx.toFixed(1)}deg) rotateY(${(ry + sway).toFixed(1)}deg) rotateZ(${rz}deg)`;
    };
    const frame = t => {
      if (!seen) { running = false; return; }
      if (!held) { ry += vy; vy *= .95; }
      if (limit < 999) ry = Math.max(-limit, Math.min(limit, ry));
      pose(t); requestAnimationFrame(frame);
    };
    bench.addEventListener('pointerdown', e => { held = { x: e.clientX, y: e.clientY }; vy = 0; bench.setPointerCapture(e.pointerId); });
    bench.addEventListener('pointermove', e => {
      if (!held) return;
      vy = (e.clientX - held.x) * .5; ry += vy;
      rx = Math.max(-60, Math.min(60, rx - (e.clientY - held.y) * .35));
      held = { x: e.clientX, y: e.clientY };
    });
    ['pointerup', 'pointercancel'].forEach(n => bench.addEventListener(n, () => { held = null; if (calm) vy = 0; }));
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !running) { running = true; requestAnimationFrame(frame); } }).observe(bench);
  }
  spinner(bench, kc, { rx: 22, rz: -4 });

  /* ----- Logo keychain: any picture becomes a stack of cut layers ----- */
  {
    const obj = $('lObj'), depth = { Slim: 5, Standard: 9, Thick: 14 };
    let base = palette[0], thick = 'Standard', art = null, label = 'my logo';
    spinner($('lBench'), obj, { ry: -28, rx: 14, fit: 560 });

    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    let facts = null, mode = 'Cut out';
    const setMode = m => { mode = m; choose($('lShape'), [...$('lShape').children].find(b => b.textContent === m)); $('lCutRow').hidden = m !== 'Cut out' || !facts || facts.ready; };
    // Turn the picture into the keychain shape; a poor cut falls back to the whole picture
    function shapeIt(first) {
      if (!facts) return;
      if (mode === 'Cut out') {
        const r = cutout.cut(facts, +$('lCut').value);
        if (first && !r.good) { setMode('Whole picture'); $('lNote').textContent = 'This background is hard to remove, so we kept the whole picture. You can still try Cut out.'; }
        else art = cutout.trim(r.art);
      }
      if (mode !== 'Cut out') art = cutout.trim(cutout.whole(facts, mode === 'Round'));
      buildLogo();
    }
    function buildLogo() {
      if (!art) return;
      const pad = 26, top = 58, w = art.width + pad * 2, h = art.height + pad + top;
      const b = canvas(w, h), g = b.getContext('2d');
      for (let r = 16; r > 0; r -= 5) for (let a = 0; a < 6.28; a += .2) g.drawImage(art, pad + Math.cos(a) * r, top + Math.sin(a) * r);
      // Seat the ring on the highest edge near the middle of the shape
      const band = art.getContext('2d').getImageData(0, 0, art.width, art.height).data;
      let rx = art.width / 2, best = 1e9;
      for (let x = Math.floor(art.width * .2); x < art.width * .8; x += 2) for (let y = 0; y < art.height; y++) if (band[(y * art.width + x) * 4 + 3] > 120) {
        const cost = y + Math.abs(x - art.width / 2) * .6; if (cost < best) { best = cost; rx = x; var ty = y; } break;
      }
      const cx = pad + rx, cy = top + (ty ?? 0) - 30;
      g.globalCompositeOperation = 'source-in'; g.fillStyle = base[1]; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = base[1]; g.lineWidth = 11;
      g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.stroke();
      const f = canvas(w, h); f.getContext('2d').drawImage(art, pad, top);
      const n = depth[thick];
      // Shades are baked into the pictures: live filters on 3D layers are slow on phones
      const shade = (src, k) => { const c = canvas(w, h), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(0,0,0,${k})`; x.fillRect(0, 0, w, h); return c.toDataURL(); };
      const bs = { 1: b.toDataURL(), .74: shade(b, .26), .82: shade(b, .18) }, fs = { 1: f.toDataURL(), .8: shade(f, .2) };
      const layer = (set, z, light) => `<img src="${set[light]}" alt="" draggable="false" style="transform:translateZ(${z}px)">`;
      let html = '';
      for (let i = 0; i < n; i++) html += layer(bs, i * 2 - n, i === 0 || i === n - 1 ? 1 : i % 2 ? .74 : .82);
      for (let i = 0; i < 3; i++) html += layer(fs, n + i * 1.5, i === 2 ? 1 : .8);
      obj.style.width = w + 'px'; obj.style.height = h + 'px'; obj.innerHTML = html;
      setWa($('lOrder'), `Hi Sirpi, I would like a logo keychain. I will attach my picture here.\nPicture: ${label}\nShape: ${mode}\nBase: ${base[0]}\nThickness: ${thick}`);
    }
    const load = (src, done) => {
      const img = new Image();
      img.onload = () => { facts = cutout.study(img); $('lCut').value = 50; setMode('Cut out'); done?.(); shapeIt(true); };
      img.onerror = () => $('lNote').textContent = 'That file did not open. Try a PNG or JPG picture.';
      img.src = src;
    };
    $('lNote').textContent = 'Showing the Sirpi logo for now.';
    optionRow($('lShape'), ['Cut out', 'Whole picture', 'Round'], m => {
      setMode(m); shapeIt();
      $('lNote').textContent = m !== 'Cut out' ? 'Keeping the background.' : facts?.ready ? 'Your picture already has a clear background.' : 'Background removed. Not quite right? Adjust it below.';
    });
    let cutWait;
    $('lCut').addEventListener('input', () => { cancelAnimationFrame(cutWait); cutWait = requestAnimationFrame(() => shapeIt()); });
    makers.logo = () => load('assets/logo.svg');
    const panel = $('lObj').closest('[data-panel]');
    panel.addEventListener('restart', e => {
      Object.assign(e.detail, { facts, mode, label, note: $('lNote').textContent, cut: $('lCut').value });
      $('lFile').value = ''; label = 'my logo'; $('lNote').textContent = 'Showing the Sirpi logo for now.'; load('assets/logo.svg');
    });
    panel.addEventListener('restore', ({ detail: d }) => { facts = d.facts; label = d.label; $('lCut').value = d.cut; setMode(d.mode); shapeIt(); $('lNote').textContent = d.note; });
    $('lFile').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      label = file.name; const url = URL.createObjectURL(file);
      load(url, () => { URL.revokeObjectURL(url); $('lNote').textContent = 'Background removed. Not quite right? Adjust it below.'; });
    });
    swatchRow($('lBase'), palette, 0, c => { base = c; buildLogo(); });
    optionRow($('lThick'), Object.keys(depth), t => { thick = t; buildLogo(); });
    $('lThick').children[1].click();
  }

  /* ----- Keyboard wall stand, modelled in 3D ----- */
  {
    const obj = $('sObj'), W = 460, D = 150;
    let col = palette[5], off = false;
    spinner($('sBench'), obj, { ry: -34, rx: -16, limit: 80, fit: 640 });

    const rows = [Array(14).fill(1), [1.5, ...Array(11).fill(1), 1.5], [1.8, ...Array(10).fill(1), 2.2], [2.3, ...Array(9).fill(1), 2.7], [1.3, 1.3, 1.3, 6.2, 1.3, 1.3, 1.3]];
    const keys = (fill, accent) => rows.map((r, y) => {
      let x = 10; const u = (W - 20) / 14;
      return r.map((w, i) => { const s = `<rect x="${x + 2}" y="${11 + y * 26}" width="${w * u - 4}" height="22" rx="4" fill="${(y === 0 && !i) || (y === 2 && i === r.length - 1) ? accent : fill}"/>`; x += w * u; return s; }).join('');
    }).join('');
    function stand() {
      const t = +$('sTilt').value, a = t * Math.PI / 180, L = D + 16;
      const ex = L * Math.cos(a), ey = L * Math.sin(a), H = ey + 95;
      const lip = `L${ex + 30 * Math.sin(a)} ${ey - 30 * Math.cos(a)}`;
      const shade = i => i === 0 || i === 10 ? col[1] : `color-mix(in srgb, ${col[1]} ${i % 2 ? 78 : 88}%, #000)`;
      let html = '<div class="wallp"></div>';
      for (const x of [-W * .32, W * .32]) for (let i = 0; i < 11; i += lite ? 2 : 1)
        html += `<svg class="abs" width="260" height="320" viewBox="-10 -40 260 320" style="transform:translate3d(${x + i * 2 - 10}px,-40px,-10px) rotateY(-90deg)"><path d="M5 0V${H}L${ex} ${ey}${lip}M5 0L${ex} ${ey}" fill="none" stroke="${shade(i)}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
      let kb = '';
      for (let i = 0; i < 8; i++) kb += `<div class="slab" style="transform:translateZ(${8 + i * 2}px);background:${i === 7 ? '#eceef2' : i % 2 ? '#b9bec9' : '#c6cad4'}"></div>`;
      [['#a9afbc', '#a8831f'], ['#bfc4cf', '#bd9426'], ['#ffffff', '#e3b341']].forEach(([f, g], i) => kb += `<svg class="abs" width="${W}" height="${D}" style="transform:translateZ(${24 + i * 2.5}px)">${keys(f, g)}</svg>`);
      html += `<div class="kbd${off ? ' off' : ''}" style="width:${W}px;height:${D}px;--a:${90 - t}deg">${kb}</div>`;
      obj.innerHTML = html;
      $('oTilt').textContent = t + '°';
      setWa($('sOrder'), `Hi Sirpi, I would like a keyboard wall stand.\nColour: ${col[0]}\nAngle: about ${t} degrees`);
    }
    $('sTilt').addEventListener('input', stand);
    swatchRow($('sCol'), palette, 5, c => { col = c; stand(); });
    $('sLift').addEventListener('click', () => {
      off = !off;
      obj.querySelector('.kbd').classList.toggle('off', off);
      $('sLift').textContent = off ? 'Put the keyboard back' : 'Lift the keyboard off';
      $('sLift').setAttribute('aria-pressed', off);
    });
    makers.stand = stand;
    obj.closest('[data-panel]').addEventListener('restart', () => off && $('sLift').click());
  }

  /* ----- Team batch ----- */
  const mixes = { 'White': [0], 'Gold and white': [1, 0], 'Orange and cyan': [2, 3], 'All colours': [0, 1, 2, 3, 4] };
  let mix = 'White';
  function batch() {
    const all = $('names').value.split(/[\n,]+/).map(s => s.trim().slice(0, 14)).filter(Boolean), n = all.length;
    $('wall').innerHTML = all.slice(0, 40).map((name, i) => flatKeychain(name, palette[mixes[mix][i % mixes[mix].length]][1])).join('')
      + (n > 40 ? `<p>and ${n - 40} more</p>` : '');
    $('bCount').textContent = n >= 10 ? `${n} names. You can ask for the bulk offer.`
      : `${n} ${n === 1 ? 'name' : 'names'}. Add ${10 - n} more to ask for the bulk offer.`;
    setWa($('bOrder'), `Hi Sirpi, I would like ${n} name keychains.\nColours: ${mix}\nNames:\n${all.join('\n')}`);
  }
  $('names').addEventListener('input', batch);
  optionRow($('bMix'), Object.keys(mixes), m => { mix = m; batch(); });

  makers.name = () => { build(true); fontsReady.then(() => build(true)); }; makers.batch = batch;
  near(studio, () => make(studio.dataset.tab));
}
