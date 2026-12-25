/* Five makers: name keychain, logo keychain, keyboard stand, team batch, Hot Wheels rack */
{
  const studio = $('studio');
  const openTab = t => {
    const btn = $('stabs').querySelector(`[data-t="${t}"]`); if (!btn) return;
    studio.dataset.tab = t; choose($('stabs'), btn);
    $('stabs').scrollLeft = btn.offsetLeft - $('stabs').offsetLeft - 60;
    studio.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== t);
  };
  $('stabs').addEventListener('click', e => e.target.dataset.t && openTab(e.target.dataset.t));
  // Links such as #studio-batch open the right maker
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#studio-"]'); if (!a) return;
    if (a.id === 'pSpin') { $('nm').value = $('pName').value; build(); }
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
  const palette = [['White', '#ffffff'], ['Gold', '#e3b341'], ['Orange', '#ff6b1a'], ['Cyan', '#19c3dc'], ['Red', '#e0252b'], ['Black', '#1d2130']];

  /* ----- Name keychain ----- */
  const pick = { text: palette[0], base: palette[5], font: 'Chunky', shape: 'None' };
  const kc = $('kc'), bench = $('bench');
  function build() {
    const raw = $('nm').value.trim() || 'Name', p = keychainParts(raw, pick);
    const layer = (z, body) => `<svg viewBox="${p.viewBox}" style="transform:translateZ(${z}px)" aria-hidden="true">${body}</svg>`;
    const mix = (c, n) => `color-mix(in srgb, ${c} ${n}%, #000)`;
    let html = '';
    const s = lite ? 4 : 2; // phones draw half the layers
    for (let i = 0; i <= 16 / s; i++) html += layer(i * s - 14, p.base(i === 16 / s || i === 0 ? pick.base[1] : mix(pick.base[1], i % 2 ? 58 : 70)));
    for (let i = 0; i <= (lite ? 2 : 5); i++) html += layer(4 + i * (lite ? 5 : 2), p.face(i === (lite ? 2 : 5) ? pick.text[1] : mix(pick.text[1], i % 2 ? 72 : 62)));
    kc.innerHTML = html;
    kc.style.maxWidth = Math.min(720, p.width * 1.7) + 'px';
    kc.setAttribute('aria-label', `${pick.text[0]} keychain on a ${pick.base[0].toLowerCase()} base with the name ${raw}`);
    setWa($('kcOrder'), `Hi Sirpi, I would like a name keychain.\nName: ${raw}\nLetters: ${pick.text[0]}\nBase: ${pick.base[0]}\nLettering: ${pick.font}\nShape: ${pick.shape}`);
  }
  $('nm').addEventListener('input', build);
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
    // Clears a plain background by flooding in from the edges
    function cutOut(img) {
      const k = 380 / Math.max(img.naturalWidth || 380, img.naturalHeight || 380);
      const w = Math.max(20, Math.round((img.naturalWidth || 380) * k)), h = Math.max(20, Math.round((img.naturalHeight || 380) * k));
      const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h), d = px.data;
      if (d[3] > 200) {
        const ref = [d[0], d[1], d[2]], seen = new Uint8Array(w * h), todo = [];
        const near = i => Math.hypot(d[i * 4] - ref[0], d[i * 4 + 1] - ref[1], d[i * 4 + 2] - ref[2]) < 48;
        const add = i => { if (!seen[i] && near(i)) { seen[i] = 1; todo.push(i); } };
        for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
        while (todo.length) {
          const i = todo.pop(), x = i % w; d[i * 4 + 3] = 0;
          if (x) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < w * (h - 1)) add(i + w);
        }
        g.putImageData(px, 0, 0);
      }
      return c;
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
      setWa($('lOrder'), `Hi Sirpi, I would like a logo keychain. I will attach my picture here.\nPicture: ${label}\nBase: ${base[0]}\nThickness: ${thick}`);
    }
    const load = (src, done) => {
      const img = new Image();
      img.onload = () => { art = cutOut(img); buildLogo(); done?.(); };
      img.onerror = () => $('lNote').textContent = 'That file did not open. Try a PNG or JPG picture.';
      img.src = src;
    };
    $('lNote').textContent = 'Showing the Sirpi logo for now.';
    load('assets/logo.svg');
    $('lFile').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      label = file.name; const url = URL.createObjectURL(file);
      load(url, () => { URL.revokeObjectURL(url); $('lNote').textContent = 'Best with a plain background, which is cut away for you.'; });
    });
    swatchRow($('lBase'), palette, 0, c => { base = c; buildLogo(); });
    optionRow($('lThick'), Object.keys(depth), t => { thick = t; buildLogo(); });
    $('lThick').children[1].click();
    store.then(buildLogo, () => {});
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
    stand(); store.then(stand, () => {});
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

  /* ----- Hot Wheels rack ----- */
  const outlines = {
    Skyline: (c, n, max) => Math.max(1, Math.round(max * [.6, .75, 1, .85, .55, .9, .65, .8][c % 8])),
    Straight: (c, n, max) => max,
    Steps: (c, n, max) => Math.max(1, Math.round(max * (c + 1) / n))
  };
  const paints = ['#c8373c', '#e3b341', '#4a78c8', '#e8823a', '#ffffff', '#5b6478'];
  let outline = 'Skyline';
  const cars = new Map([['0-1', 0], ['1-0', 1], ['1-3', 4], ['2-2', 3], ['2-5', 2], ['3-1', 5], ['3-3', 0], ['4-0', 2], ['4-2', 1]]);
  const car = c => `<g fill="${c}"><path stroke="#1d2130" stroke-width="1.500" d="M25 37v-7q1-4 9-5l8-1 9-7q3-2 8-2h10q6 0 11 4l6 5 8 2q4 1 4 5v6z"/><path d="M48 24l7-5h8v5zM66 19h5q4 0 8 5H66z" fill="#151a33"/><circle cx="40" cy="38" r="6.500" fill="#151a33"/><circle cx="83" cy="38" r="6.500" fill="#151a33"/><circle cx="40" cy="38" r="2.500" fill="#c9cce0"/><circle cx="83" cy="38" r="2.500" fill="#c9cce0"/></g>`;
  function rack(focusKey) {
    const cols = +$('rCols').value, rows = +$('rRows').value; let html = '', slots = 0, parked = 0;
    for (let c = 0; c < cols; c++) {
      const h = outlines[outline](c, cols, rows);
      for (let r = 0; r < h; r++) {
        const key = `${c}-${r}`, has = cars.has(key); slots++; if (has) parked++;
        html += `<g class="slot" tabindex="0" role="button" aria-pressed="${has}" aria-label="Column ${c + 1}, slot ${r + 1}" data-k="${key}" transform="translate(${c * 100} ${(rows - 1 - r) * 54 + (c % 2 ? 0 : 27)})"><path class="cell" d="M24 0H98L122 27 98 54H24L0 27Z"/>${has ? car(paints[cars.get(key)]) : ''}</g>`;
      }
    }
    $('rack').innerHTML = html;
    $('rack').setAttribute('viewBox', `-5 -5 ${cols * 100 + 32} ${rows * 54 + 37}`);
    $('oCols').textContent = cols; $('oRows').textContent = rows + ' slots';
    $('rCount').textContent = `Holds ${slots} cars. ${parked} parked.`;
    setWa($('rOrder'), `Hi Sirpi, I would like a Hot Wheels rack.\nColumns: ${cols}\nTallest column: ${rows} slots\nOutline: ${outline}\nHolds: ${slots} cars`);
    if (focusKey) $('rack').querySelector(`[data-k="${focusKey}"]`)?.focus({ preventScroll: true });
  }
  const park = e => {
    const k = e.target.closest('.slot')?.dataset.k; if (!k) return;
    cars.has(k) ? cars.delete(k) : cars.set(k, Math.floor(Math.random() * paints.length));
    rack(k);
  };
  $('rack').addEventListener('click', park);
  $('rack').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); park(e); } });
  ['rCols', 'rRows'].forEach(id => $(id).addEventListener('input', () => rack()));
  optionRow($('rShape'), Object.keys(outlines), o => { outline = o; rack(); });

  const all = () => { build(); batch(); rack(); };
  all(); fontsReady.then(all); store.then(all, () => {});
}
