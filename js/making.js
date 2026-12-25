/* "How we made this": one canvas shows the statue at whichever step is being read */
{
  const cv = $('mk'), g = cv.getContext('2d'), steps = [...$('mkSteps').children], wipe = $('mkWipe'), stage = $('mkStage');
  const R = [0.196, 0.0382, 0.636, 0.9302]; // where the cutout sits inside the photo: left, top, width, height
  const COLS = [['Copper, as photographed'], ['Gold', '#e3b341'], ['White', '#f4f4f2'], ['Peach', '#ffb48a']];
  let W = 1, H = 1, k = 1, step = 0, since = performance.now(), pics, edges = [], shadow, tints = [], col = 1, box, cb;
  const ease = v => v * v * (3 - 2 * v), cl = v => Math.max(0, Math.min(1, v));
  const layer = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: w < 200 })]; };

  function prepare() {
    const c = pics.cut, w = 420, h = Math.round(w * c.height / c.width);
    const [tiny, t] = layer(100, 250); t.drawImage(c, 0, 0, 100, 250); const d = t.getImageData(0, 0, 100, 250).data;
    for (let y = 0; y < 250; y++) { let a = -1, b = -1; for (let x = 0; x < 100; x++) if (d[(y * 100 + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x + 1; } edges.push(a < 0 ? [.45, .55] : [a / 100, b / 100]); }
    let s; [shadow, s] = layer(w, h); s.drawImage(c, 0, 0, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#17309f'; s.fillRect(0, 0, w, h);
    tints = COLS.map(([, hex]) => {
      const [o, q] = layer(w * 2, h * 2), lay = (m, f) => { q.globalCompositeOperation = m; q.fillStyle = f; q.fillRect(0, 0, w * 2, h * 2); };
      q.drawImage(c, 0, 0, w * 2, h * 2); if (!hex) return o;
      lay('saturation', '#808080'); lay('color-dodge', 'rgb(153,153,153)'); lay('multiply', hex); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0, w * 2, h * 2); return o;
    });
  }
  function fit() {
    W = cv.clientWidth; H = cv.clientHeight; k = Math.min(devicePixelRatio, lite ? 1.5 : 2); cv.width = W * k; cv.height = H * k;
    const r = pics.after.width / pics.after.height, room = H - (lite ? 66 : 84), h = Math.min(room * .96, W * .86 / r), w = h * r; box = [(W - w) / 2, (room - h) / 2 + 6, w, h];
    cb = [box[0] + R[0] * w, box[1] + R[1] * h, R[2] * w, R[3] * h]; draw();
  }
  const label = (t, x, y, right) => { g.font = '500 15px "Host Grotesk",sans-serif'; const w = g.measureText(t).width + 20; if (right) x -= w; g.fillStyle = '#0a1020'; g.fillRect(x, y, w, 30); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(t, x + 10, y + 20); };
  // The big photo zooms in on the face for the first two steps, where the difference in sharpness shows
  const zoomed = (img, z) => { const cx = .47, cy = .2, s = 1 / z, sx = (cx - s / 2) * ease(cl((z - 1) / 1.6)), sy = Math.max(0, cy - s / 2) * ease(cl((z - 1) / 1.6)); g.drawImage(img, sx * img.width, sy * img.height, img.width * s, img.height * s, ...box); };
  function draw() {
    if (!pics || !box) return; const t = calm ? 99 : (performance.now() - since) / 1000, [bx, by, bw, bh] = box, [x, y, w, h] = cb;
    g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    if (step === 0) {
      const z = 1 + 1.6 * ease(cl((t - 1.6) / 1.8)); g.imageSmoothingEnabled = z < 1.02; zoomed(pics.before, z); g.imageSmoothingEnabled = true; label('360 x 640, from Instagram', bx, by + bh - 30);
    } else if (step === 1) {
      const cut = bx + bw * wipe.value / 100; zoomed(pics.after, 2.6);
      g.save(); g.beginPath(); g.rect(bx, by, cut - bx, bh); g.clip(); g.imageSmoothingEnabled = false; zoomed(pics.before, 2.6); g.restore();
      g.fillStyle = '#fff'; g.fillRect(cut - 1.5, by, 3, bh); g.beginPath(); g.arc(cut, by + bh * .55, 15, 0, 7); g.fill(); g.fillStyle = '#0a1020'; g.textAlign = 'center'; g.font = '500 16px sans-serif'; g.fillText('\u2194', cut, by + bh * .55 + 6);
      label('Before', bx, by); label('After', bx + bw, by, true);
    } else if (step === 2) {
      const v = ease(cl((t - .5) / 1.8)); g.globalAlpha = 1 - v; g.drawImage(pics.after, ...box); g.globalAlpha = 1;
      if (v < 1) { g.save(); g.shadowColor = '#fff'; g.shadowBlur = 14 * k * Math.sin(v * Math.PI); g.drawImage(pics.cut, ...cb); g.restore(); } else g.drawImage(pics.cut, ...cb);
    } else if (step === 3) {
      g.drawImage(shadow, ...cb); const n = 250 * cl(t / 3.2); g.fillStyle = '#ffb27d';
      for (let i = 0; i < n; i += 5) { const [a, b] = edges[249 - Math.floor(i)], yy = y + h * (1 - i / 250); g.globalAlpha = .55; g.fillRect(x + a * w, yy - 1, (b - a) * w, 1.2); g.globalAlpha = 1; g.fillRect(x + a * w - 3, yy - 2.500, 5, 4); g.fillRect(x + b * w - 2, yy - 2.500, 5, 4); }
    } else {
      const p = step === 5 && calm ? 1 : calm ? .62 : cl(t % 9 / 7), top = y + h * (1 - p), art = step === 5 ? tints[col] : tints[0], [a, b] = edges[Math.min(249, Math.floor((1 - p) * 250))];
      if (step === 5) g.drawImage(tints[0], ...cb); else g.drawImage(shadow, ...cb);
      if (p > 0) g.drawImage(art, 0, art.height * (1 - p), art.width, art.height * p, x, top, w, h * p);
      if (p < 1) {
        g.fillStyle = '#ffb27d'; g.fillRect(x + a * w, top - 2, (b - a) * w, 4);
        const nx = x + ((a + b) / 2 + (b - a) / 2 * Math.sin(t * 9)) * w, s = 78; g.fillStyle = COLS[step === 5 ? col : 0][1] || '#a8573a'; g.fillRect(nx - 1.5, 0, 3, Math.max(0, top - s)); if (pics.noz) g.drawImage(pics.noz, nx - s * .255, top - s, s * .51, s);
      }
    }
  }
  const go = i => {
    if (i === step && stage.dataset.on) return; step = i; stage.dataset.on = 1; since = performance.now(); steps.forEach((s, n) => s.classList.toggle('on', n === i));
    $('mkDrag').hidden = i !== 1; $('mkCols').hidden = i !== 5; draw();
  };
  $('mkCols').innerHTML = COLS.slice(1).map(([n, h], i) => `<button type="button" data-i="${i + 1}" aria-label="${n}" title="${n}" aria-pressed="${!i}" style="background:${h}"></button>`).join('');
  $('mkCols').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; col = +b.dataset.i; choose($('mkCols'), b); since = performance.now(); draw(); });
  wipe.addEventListener('input', draw);
  let grab = false; const slide = e => { const r = cv.getBoundingClientRect(); wipe.value = cl((e.clientX - r.left - box[0]) / box[2]) * 100; draw(); };
  cv.addEventListener('pointerdown', e => { if (step === 1 && box) { grab = true; cv.setPointerCapture(e.pointerId); slide(e); } }); cv.addEventListener('pointermove', e => grab && slide(e)); ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => grab = false));
  // The step nearest the reading line is the active one
  const pick = () => { const line = innerHeight * (lite ? .72 : .5); let best = 0, far = 1e9; steps.forEach((s, i) => { const r = s.getBoundingClientRect(), d = r.top > line ? r.top - line : r.bottom < line ? line - r.bottom : 0; if (d < far) { far = d; best = i; } }); go(best); };
  let wait = 0; addEventListener('scroll', () => { wait ||= requestAnimationFrame(() => { wait = 0; pick(); }); }, { passive: true });
  const noz = 'data:image/svg+xml,' + encodeURIComponent(document.querySelector('.prog svg').outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="82" height="161"').replaceAll('var(--ink)', '#0a1020').replaceAll('var(--fil)', '#a8573a'));
  const picture = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  Promise.all([sprites({ before: 'assets/making/before.png', after: 'assets/making/after.webp', cut: 'assets/products/murugan-cut.webp' }), picture(noz)]).then(([p, n]) => { pics = { ...p, noz: n }; prepare(); pick(); new ResizeObserver(fit).observe(cv); fit(); if (!calm) animate(cv, draw); });
}
