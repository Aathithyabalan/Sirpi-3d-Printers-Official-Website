/* Watch your name get printed: turns lettering into printer moves and draws them.
   Each frame only adds the newest bit of filament, so it stays light on any device. */
{
  const bed = $('bed'), cv = $('bedCanvas'), g = cv.getContext('2d'), tip = $('tip'), gantry = $('gantry'), input = $('pName');
  const cols = [['Copper', '#e8823a'], ['Blue', '#4f74ff'], ['Gold', '#e3b341'], ['White', '#ffffff']];
  const BASE = 5, TOP = 6, LAYERS = BASE + TOP, SECONDS = 15;
  let col = cols[0][1], plan = [], total = 1, view, at = 0, move = 0, seg = 0, into = 0, going = false, visible = false, last = 0, layerShown = -1;

  $('pCol').innerHTML = cols.map(([n, h], i) => `<button aria-label="${n}" title="${n}" aria-pressed="${!i}" data-i="${i}" style="background:${h}"></button>`).join('');

  // Lettering to a grid of filled cells, once wide for the base and once plain for the letters
  function masks(name) {
    const f = fonts.Chunky, text = name.toLocaleUpperCase(), w = Math.ceil(measure(text, f.css)) + 100, h = 150;
    const paint = base => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
      x.font = `800 100px ${f.css},sans-serif`; x.lineJoin = 'round'; x.lineWidth = 28;
      x.fillText(text, 78, 108);
      if (base) { x.strokeText(text, 78, 108); x.lineWidth = 13; x.beginPath(); x.arc(36, 74, 20, 0, 7); x.stroke(); }
      const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
      return m;
    };
    return { w, h, base: paint(true), face: paint(false) };
  }
  // Walk around every edge of the shape
  function outlines(m, w, h) {
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x], used = new Set(), loops = [];
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!on(x, y) || on(x, y - 1) || used.has(y * w + x)) continue;
      let px = x, py = y, d = 0, pts = [], guard = 0;
      do {
        if (d === 0) used.add(py * w + px);
        pts.push([px, py]); px += dirs[d][0]; py += dirs[d][1];
        // cells ahead-left and ahead-right of the walker, solid kept on the right
        const L = [[px, py - 1], [px, py], [px - 1, py], [px - 1, py - 1]][d], R = [[px, py], [px - 1, py], [px - 1, py - 1], [px, py - 1]][d];
        if (on(...L)) d = (d + 3) % 4; else if (!on(...R)) d = (d + 1) % 4;
      } while ((px !== x || py !== y || d !== 0) && ++guard < 20000);
      if (pts.length < 12) continue;
      const s = []; // smooth the stair steps
      for (let i = 0; i < pts.length; i += 3) { let a = 0, b = 0; for (let k = -3; k <= 3; k++) { const p = pts[(i + k + pts.length) % pts.length]; a += p[0]; b += p[1]; } s.push([a / 7, b / 7]); }
      s.push(s[0]); loops.push(s);
    }
    return loops;
  }
  // Diagonal back-and-forth lines inside the shape
  function fill(m, w, h, gap, flip) {
    const out = []; let turn = false;
    for (let c = -h; c < w + h; c += gap) {
      const runs = []; let from = null;
      for (let y = 0; y <= h; y += 2) {
        const x = Math.round(flip ? c + y : c + h - y), ins = y < h && x >= 0 && x < w && m[y * w + x];
        if (ins && !from) from = [x, y]; else if (!ins && from) { const e = [flip ? x - 2 : x + 2, y - 2]; if (y - from[1] > 5) runs.push([from, e]); from = null; }
      }
      if (turn) runs.reverse().forEach(r => r.reverse());
      turn = !turn; out.push(...runs);
    }
    return out;
  }
  const tone = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join()})`;

  const A = -.2, cosA = Math.cos(A), sinA = Math.sin(A), TILT = .66, RISE = 3.1;
  const flat = (x, y, z) => [x * cosA - y * sinA, (x * sinA + y * cosA) * TILT - z * RISE];
  const at2d = (p, z) => { const q = flat(p[0], p[1], z); return [q[0] * view.k + view.x, q[1] * view.k + view.y]; };

  // Planning is split into small steps with a breath between, so typing and scrolling stay smooth
  const breathe = () => new Promise(r => setTimeout(r));
  let job = 0;
  async function prepare() {
    const mine = ++job, stale = () => mine !== job;
    const m = masks(input.value.trim() || 'Sirpi'); await breathe(); if (stale()) return false;
    const parts = { base: outlines(m.base, m.w, m.h) }; await breathe(); if (stale()) return false;
    parts.face = outlines(m.face, m.w, m.h); await breathe(); if (stale()) return false;
    const fills = {}, next = []; let sum = 0;
    for (let z = 0; z < LAYERS; z++) {
      const letters = z >= BASE, solid = z === BASE - 1 || z === LAYERS - 1, mask = letters ? m.face : m.base;
      const c = letters ? col : '#dfe5f7', k = z % 2 ? .84 : .94, key = [letters, solid, z % 2].join();
      const push = (pts, edge) => {
        let len = 0; const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        next.push({ pts, cum, len, z, color: tone(c, edge ? (solid ? 1 : k) : solid ? .97 : k * .8), wide: edge ? 4.4 : solid ? 4.6 : 2.6 }); sum += len;
      };
      // The outline is drawn after the fill so it stays crisp
      (fills[key] ||= fill(mask, m.w, m.h, solid ? 5 : 13, z % 2)).forEach(l => push(l, false));
      parts[letters ? 'face' : 'base'].forEach(l => push(l, true));
      await breathe(); if (stale()) return false;
    }
    plan = next; total = sum; size(m); return true;
  }
  let shape;
  function size(m = shape) {
    shape = m; if (!m) return;
    const W = bed.clientWidth, H = bed.clientHeight, dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
    cv.width = W * dpr; cv.height = H * dpr;
    const cs = [[0, 0], [m.w, 0], [0, m.h], [m.w, m.h]].flatMap(p => [flat(p[0], p[1], 0), flat(p[0], p[1], LAYERS)]);
    const x0 = Math.min(...cs.map(c => c[0])), x1 = Math.max(...cs.map(c => c[0])), y0 = Math.min(...cs.map(c => c[1])), y1 = Math.max(...cs.map(c => c[1]));
    const head = lite ? 74 : 100, k = Math.min((W - 40) / (x1 - x0), (H - head - 40) / (y1 - y0), 2.4);
    view = { k, x: (W - (x0 + x1) * k) / 2, y: head + (H - head - 24 - (y1 - y0) * k) / 2 - y0 * k };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
    // The print bed
    g.strokeStyle = '#26314f'; g.lineWidth = 1; g.beginPath();
    for (let x = -60; x <= m.w + 60; x += 30) { const a = at2d([x, -40], 0), b = at2d([x, m.h + 40], 0); g.moveTo(...a); g.lineTo(...b); }
    for (let y = -40; y <= m.h + 40; y += 30) { const a = at2d([-60, y], 0), b = at2d([m.w + 60, y], 0); g.moveTo(...a); g.lineTo(...b); }
    g.stroke();
  }
  function restart(upTo = 0) { at = move = into = 0; seg = 1; layerShown = -1; if (upTo) advance(upTo); place(); }

  function place() {
    const p = plan[Math.min(move, plan.length - 1)]; if (!p) return;
    const i = Math.min(seg, p.pts.length - 1), a = p.pts[i - 1], b = p.pts[i], span = p.cum[i] - p.cum[i - 1] || 1, f = Math.min(1, Math.max(0, (into - p.cum[i - 1]) / span));
    const q = at2d([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], p.z + .6);
    tip.style.transform = `translate3d(${q[0]}px,${q[1]}px,0)`; gantry.style.transform = `translate3d(0,${q[1]}px,0)`;
    if (p.z !== layerShown) { layerShown = p.z; $('pLayer').textContent = `${p.z + 1} of ${LAYERS}`; }
  }
  // Lay down `dist` more filament
  function advance(dist) {
    while (dist > 1e-6 && move < plan.length) {
      const p = plan[move], end = Math.min(p.len, into + dist);
      g.strokeStyle = p.color; g.lineWidth = p.wide * view.k; g.beginPath();
      const spot = d => { const i = seg, t = (d - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1] || 1), a = p.pts[i - 1], b = p.pts[i]; return at2d([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p.z); };
      g.moveTo(...spot(into));
      while (p.cum[seg] < end && seg < p.pts.length - 1) { g.lineTo(...at2d(p.pts[seg], p.z)); seg++; }
      g.lineTo(...spot(end)); g.stroke();
      dist -= end - into; at += end - into; into = end;
      if (into >= p.len - 1e-6) { move++; seg = 1; into = 0; }
    }
  }
  function tick(t) {
    if (!going) return;
    if (!visible) { going = false; return; }
    const dt = Math.min(50, t - (last || t)); last = t;
    advance(total * dt / 1000 / SECONDS); place();
    if (move >= plan.length) { going = false; bed.classList.add('done'); return; }
    requestAnimationFrame(tick);
  }
  const run = () => { if (!going && visible && !calm && move < plan.length) { going = true; last = 0; requestAnimationFrame(tick); } };
  async function begin() {
    going = false; if (!await prepare()) return;
    bed.classList.remove('done'); restart(calm ? Infinity : 0);
    if (calm) bed.classList.add('done'); run();
  }
  let wait;
  input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(begin, 350); });
  $('pCol').addEventListener('click', e => { if (e.target.dataset.i) { choose($('pCol'), e.target); col = cols[e.target.dataset.i][1]; begin(); } });
  $('pAgain').addEventListener('click', begin);
  let w0 = 0;
  new ResizeObserver(() => { if (!shape || bed.clientWidth === w0) return; w0 = bed.clientWidth; const was = at; size(); restart(was); run(); }).observe(bed);
  let ready = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !ready) { ready = true; fontsReady.then(begin); } else if (visible) run();
  }, { threshold: .15 }).observe(bed);
}
