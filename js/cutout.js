/* Finds the subject of a picture and clears the background, even a shaded or glowing one.
   It learns the background colours from the picture's edges, learns the subject from what is left,
   then clears only the areas that look like background and connect to the edge. */
const cutout = (() => {
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c => c.getContext('2d', { willReadFrequently: true });

  function scaled(img, size = 380) {
    const W = img.naturalWidth || size, H = img.naturalHeight || size, k = size / Math.max(W, H);
    const c = make(Math.max(20, Math.round(W * k)), Math.max(20, Math.round(H * k))), g = ctx(c);
    g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  // Brightness and two colour axes; brightness counts for less because shading varies
  function features(d, n) {
    const f = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      f[i * 3] = (r * .3 + g * .59 + b * .11) * .6; f[i * 3 + 1] = (r - g) * .7; f[i * 3 + 2] = (b - (r + g) / 2) * .7;
    }
    return f;
  }
  // A handful of typical colours with their spread
  function learn(f, idx, k) {
    if (!idx.length) return [];
    const mid = [idx[0]];
    const dist = (a, b) => (f[a * 3] - f[b * 3]) ** 2 + (f[a * 3 + 1] - f[b * 3 + 1]) ** 2 + (f[a * 3 + 2] - f[b * 3 + 2]) ** 2;
    while (mid.length < k) { let far = -1, best = 60; for (const i of idx) { let m = 1e9; for (const j of mid) m = Math.min(m, dist(i, j)); if (m > best) { best = m; far = i; } } if (far < 0) break; mid.push(far); }
    let c = mid.map(i => ({ m: [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]] }));
    for (let t = 0; t < 6; t++) {
      const s = c.map(() => [0, 0, 0, 0, 0, 0, 0]);
      for (const i of idx) {
        let b = 0, bd = 1e9; c.forEach((q, j) => { const e = (f[i * 3] - q.m[0]) ** 2 + (f[i * 3 + 1] - q.m[1]) ** 2 + (f[i * 3 + 2] - q.m[2]) ** 2; if (e < bd) { bd = e; b = j; } });
        const a = s[b]; a[0]++; for (let z = 0; z < 3; z++) { const v = f[i * 3 + z]; a[z + 1] += v; a[z + 4] += v * v; }
      }
      c = s.filter(a => a[0]).map(a => {
        const m = [1, 2, 3].map(z => a[z] / a[0]), v = [0, 1, 2].map(z => Math.max(0, a[z + 4] / a[0] - m[z] ** 2) + 14);
        return { m, v, w: Math.log(v[0] * v[1] * v[2]) / 2 - Math.log(a[0] / idx.length) };
      });
    }
    return c;
  }
  const cost = (c, f, i) => { let b = 1e9; for (const q of c) { const e = ((f[i * 3] - q.m[0]) ** 2 / q.v[0] + (f[i * 3 + 1] - q.m[1]) ** 2 / q.v[1] + (f[i * 3 + 2] - q.m[2]) ** 2 / q.v[2]) / 2 + q.w; if (e < b) b = e; } return b; };
  function blur(a, w, h, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length), n = r * 2 + 1;
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += a[y * w + Math.min(w - 1, x + r)]; if (x - r - 1 >= -r) s -= a[y * w + Math.max(0, x - r - 1)]; else if (x < 0) { if (x === -r) s = a[y * w] * r + a[y * w + Math.min(w - 1, 0)]; } if (x >= 0) t[y * w + x] = s / n; } }
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(h - 1, Math.max(0, y + k)) * w + x]; o[y * w + x] = s / n; }
    return o;
  }
  // Areas matching `test`, reached from the picture's edge
  function flood(w, h, test) {
    const hit = new Uint8Array(w * h), todo = [], add = i => { if (!hit[i] && test(i)) { hit[i] = 1; todo.push(i); } };
    for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
    while (todo.length) { const i = todo.pop(), x = i % w; if (x) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < w * (h - 1)) add(i + w); }
    return hit;
  }
  // Read the picture once; cutting again at another strength is then quick
  function study(img) {
    const c = scaled(img), w = c.width, h = c.height, n = w * h, d = ctx(c).getImageData(0, 0, w, h).data;
    let clear = 0; for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 40) clear++;
    if (clear > n * .02) return { c, w, h, ready: true };
    const f = features(d, n), band = Math.max(3, Math.round(Math.min(w, h) * .035)), edge = [], inner = [];
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) (x < band || y < band || x >= w - band || y >= h - band ? edge : inner).push(y * w + x);
    let bg = learn(f, edge, 5);
    // First guess at the subject: whatever the edge colours explain worst
    const odd = inner.map(i => [cost(bg, f, i), i]).sort((a, b) => b[0] - a[0]);
    let fg = learn(f, odd.slice(0, Math.max(40, odd.length * .16)).map(o => o[1]), 5);
    for (let t = 0; t < 4; t++) {
      const a = [], b = edge.slice();
      for (const i of inner) (cost(fg, f, i) < cost(bg, f, i) ? a : b).push(i);
      if (a.length < 40) break;
      fg = learn(f, a, 5); bg = learn(f, b, 6);
    }
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) raw[i] = Math.max(-9, Math.min(9, cost(bg, f, i) - cost(fg, f, i))); // above zero: subject
    return { c, w, h, d, score: blur(raw, w, h, 1) };
  }
  function cut(s, strength = 50) {
    if (s.ready) return { art: s.c, good: true };
    const { w, h, score } = s, n = w * h, line = (strength - 50) / 9;
    const out = flood(w, h, i => score[i] < line);
    // Drop loose specks: keep pieces at least 4% the size of the biggest one
    const tag = new Int32Array(n), size = [0];
    for (let i = 0; i < n; i++) if (!out[i] && !tag[i]) {
      const id = size.length, todo = [i]; tag[i] = id; let count = 0;
      while (todo.length) { const p = todo.pop(), x = p % w; count++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !out[q] && !tag[q]) { tag[q] = id; todo.push(q); } }
      size.push(count);
    }
    const top = Math.max(...size); let area = 0; const m = new Float32Array(n);
    for (let i = 0; i < n; i++) if (tag[i] && size[tag[i]] >= top * .04) { m[i] = 1; area++; }
    // Smooth the edge and pull it in slightly so no background colour is left around it
    const soft = blur(m, w, h, 2), art = make(w, h), g = ctx(art), px = ctx(s.c).getImageData(0, 0, w, h);
    let rim = 0; for (let x = 0; x < w; x++) rim += m[x] + m[(h - 1) * w + x]; for (let y = 0; y < h; y++) rim += m[y * w] + m[y * w + w - 1];
    for (let i = 0; i < n; i++) px.data[i * 4 + 3] = Math.max(0, Math.min(1, (soft[i] - .5) * 3.2)) * 255;
    g.putImageData(px, 0, 0);
    return { art, good: area > n * .03 && area < n * .92 && rim < (w + h) * .7 };
  }
  // Keep the whole picture, with round corners or as a disc
  function whole(s, round) {
    const { w, h } = s, side = Math.min(w, h), W = round ? side : w, H = round ? side : h, art = make(W, H), g = ctx(art), r = round ? side / 2 : side * .11;
    g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.closePath(); g.clip();
    g.drawImage(s.c, (W - w) / 2, (H - h) / 2);
    return art;
  }
  // Trim empty space so the keychain fills the view
  function trim(c) {
    const w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data; let a = w, b = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < a) a = x; if (x > x1) x1 = x; if (y < b) b = y; if (y > y1) y1 = y; }
    if (x1 <= a || y1 <= b) return c;
    const k = 380 / Math.max(x1 - a + 1, y1 - b + 1), o = make(Math.round((x1 - a + 1) * k), Math.round((y1 - b + 1) * k)), g = ctx(o);
    g.imageSmoothingQuality = 'high'; g.drawImage(c, a, b, x1 - a + 1, y1 - b + 1, 0, 0, o.width, o.height);
    return o;
  }
  return { study, cut, whole, trim };
})();
