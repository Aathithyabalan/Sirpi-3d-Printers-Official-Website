/* The same rack drawn without WebGL, for browsers where 3D graphics are blocked.
   Every wall is projected by hand onto a plain canvas; the cars are pictures of the 3D cars from nine angles. */
export async function start({ view, cv, slots, cars, paints, state, toggle, count, lite, calm }) {
  const W = 2.5, H = 1.26, D = 1.25, ANG = 9, SPAN = 1.2, FW = 184, FH = 88, UNIT = 80, PITCH = .16;
  const sheet = new Image(); sheet.src = 'assets/cars/turns.webp'; await sheet.decode();
  const g = cv.getContext('2d', { willReadFrequently: true }), arc = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a + (b - a) * i / n), cy + r * Math.sin(a + (b - a) * i / n)]);
  const bend = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]); });
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const oval = (w, h) => { const r = h / 2, x = w / 2 - r; return [...arc(x, 0, r, -Math.PI / 2, Math.PI / 2, 7), ...arc(-x, 0, r, Math.PI / 2, Math.PI * 1.5, 7)]; };
  const hex = (w, h) => { const x = w / 2, k = h * .42; return [[-x, 0], [-x + k, -h / 2], [x - k, -h / 2], [x, 0], [x - k, h / 2], [-x + k, h / 2]]; };
  const arch = (w, h) => { const x = w / 2, y = h / 2, r = Math.min(.62, h * .56); return [[-x, -y], [x, -y], ...bend([x, y - r], [x, y], [x - r * 1.25, y], 6), ...bend([-x + r * 1.25, y], [-x, y], [-x, y - r], 6)]; };
  const forms = { Arches: [rect, arch, W, H, W, .07], Tubes: [oval, oval, W + .32, H + .1, W + .27, .02], Honeycomb: [hex, hex, W + .75, H + .1, W + .75 - (H + .1) * .42, .02, true] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)))).join()})`;
  let list = [], outer, hole, box, floor, live = new Map(), yaw = -.42, vy = 0, dist = 20, F = 1, vw, vh, ca, sa, cp = Math.cos(PITCH), sp = Math.sin(PITCH), dirty = true, seen = false, id = 0, last = 0, drag = null, hot = -1, cur = null;

  const at = (x, y, z) => { // world to screen
    const a = x * ca - z * sa, b = x * sa + z * ca, up = y * cp - b * sp, dep = dist - (y * sp + b * cp), k = F / dep;
    return [vw / 2 + a * k, vh / 2 - up * k, k];
  };
  const trace = p => { p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  const poly = (p, fill) => { g.beginPath(); trace(p); g.fillStyle = g.strokeStyle = fill; g.fill(); g.stroke(); };
  function fit() {
    vw = view.clientWidth; vh = view.clientHeight; if (!vw || !vh) return;
    const r = Math.min(devicePixelRatio, 1.5); cv.width = vw * r; cv.height = vh * r; g.setTransform(r, 0, 0, r, 0, 0); g.lineWidth = .7; g.lineJoin = 'round';
    const t = Math.tan(13 * Math.PI / 180); F = vh / 2 / t; dist = Math.max((box.h + 1.5) / 2 / t, (box.w * .96 + 2) / 2 / t / (vw / vh)) + D; dirty = true;
  }
  function layout() {
    const [o, i, w, h, px, lift, shift] = forms[state.cell]; outer = o(w, h); hole = i(w - .15, h - .15); floor = -H / 2 + lift; list = slots(); hot = -1;
    list.forEach(s => { s.x = s.c * px; s.y = s.r * h + (shift && s.c % 2 ? h / 2 : 0); });
    const xs = list.map(s => s.x), ys = list.map(s => s.y), x0 = Math.min(...xs) - w / 2, x1 = Math.max(...xs) + w / 2, y0 = Math.min(...ys) - h / 2, y1 = Math.max(...ys) + h / 2;
    list.forEach(s => { s.x -= (x0 + x1) / 2; s.y -= (y0 + y1) / 2; }); box = { w: x1 - x0, h: y1 - y0 };
    live = new Map(); park(true); fit();
  }
  function park(now) {
    const keys = new Set(list.map(s => s.key));
    keys.forEach(k => { const o = live.get(k); if (cars.has(k)) { if (o) { o.to = 1; o.paint = cars.get(k); } else live.set(k, { v: now || calm ? 1 : 0, to: 1, paint: cars.get(k) }); } else if (o) { if (now || calm) live.delete(k); else o.to = 0; } });
    dirty = true;
  }
  function car(s, o) {
    const e = 1 - (1 - o.v) ** 3, z = (1 - e) * 4.2, tall = (s.c * 2 + s.r) % 3 === 1, cx = Math.sin(eye) * dist, cz = Math.cos(eye) * dist, look = Math.atan2(cx - s.x, cz - z) - (1 - e) * .8;
    const col = Math.max(0, Math.min(ANG - 1, Math.round((look + SPAN) / (2 * SPAN) * (ANG - 1)))), row = (tall ? paints.length : 0) + o.paint;
    const p = at(s.x, s.y + floor + Math.sin(Math.min(1, o.v) * Math.PI) * .16, z), k = p[2] / UNIT * (tall ? .96 : 1.06) * (.6 + .4 * Math.min(1, o.v * 3));
    g.globalAlpha = .3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(p[0], p[1], .95 * p[2] * Math.max(.5, Math.cos(look)), .13 * p[2], 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.drawImage(sheet, col * FW, row * FH, FW, FH, p[0] - FW / 2 * k, p[1] - (FH / 2 + .4 * cp * UNIT) * k, FW * k, FH * k);
  }
  let eye = yaw;
  function draw() {
    ca = Math.cos(eye); sa = Math.sin(eye); g.clearRect(0, 0, vw, vh);
    const c = rgb(state.tone[1]), pale = state.tone[0] === 'White', dark = state.tone[0] === 'Black', n = outer.length, m = hole.length;
    // soft shadow on the wall behind
    g.fillStyle = 'rgba(10,16,32,.13)'; g.beginPath(); list.forEach(s => trace(outer.map(p => at(s.x + p[0] + .28, s.y + p[1] - .34, -D / 2 - .12)))); g.fill();
    const back = pale ? '#dfe4f1' : css(c, dark ? 1.3 : 1.34);
    [...list].sort((a, b) => (eye < 0 ? b.c - a.c : a.c - b.c) || a.r - b.r).forEach(s => {
      const oF = outer.map(p => at(s.x + p[0], s.y + p[1], D / 2)), oB = outer.map(p => at(s.x + p[0], s.y + p[1], -D / 2)), hF = hole.map(p => at(s.x + p[0], s.y + p[1], D / 2)), hB = hole.map(p => at(s.x + p[0], s.y + p[1], -D / 2));
      const face = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      poly(hB, list[hot] === s ? '#ffb27d' : back);
      for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (face(hF[i], hF[j], hB[j]) > 0) continue; const dx = hole[j][0] - hole[i][0], dy = hole[j][1] - hole[i][1], l = Math.hypot(dx, dy) || 1; poly([hF[i], hF[j], hB[j], hB[i]], css(c, (pale ? .8 : .78) + .3 * dx / l + .12 * dy / l * -1)); }
      const o = live.get(s.key); if (o && o.v === 1) { g.save(); g.beginPath(); trace(hF); g.clip(); car(s, o); g.restore(); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (face(oF[i], oF[j], oB[j]) < 0) continue; const dx = outer[j][0] - outer[i][0], dy = outer[j][1] - outer[i][1], l = Math.hypot(dx, dy) || 1; poly([oF[i], oF[j], oB[j], oB[i]], css(c, .82 - .34 * dx / l)); }
      g.beginPath(); trace(oF); trace(hF); g.fillStyle = css(c, dark ? 1.04 : 1.03); g.fill('evenodd'); g.strokeStyle = css(c, pale ? .86 : dark ? 1.22 : 1.25); g.stroke();
    });
    list.forEach(s => { const o = live.get(s.key); if (o && o.v !== 1) car(s, o); });
  }
  function tick(t) {
    id = 0; if (!seen) return; const dt = Math.min(50, t - last || 16); last = t;
    live.forEach((o, k) => { if (o.v !== o.to) { o.v = o.to > o.v ? Math.min(1, o.v + dt / 620) : Math.max(0, o.v - dt / 380); dirty = true; if (!o.v) live.delete(k); } });
    if (!drag && Math.abs(vy) > .0002) { yaw += vy; vy *= .92; dirty = true; }
    yaw = Math.max(-1, Math.min(1, yaw));
    if (dirty && vw) { eye = yaw; dirty = false; draw(); }
    id = requestAnimationFrame(tick);
  }
  const pick = e => { // the front opening under the pointer
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return list.findIndex(s => { const p = outer.map(q => at(s.x + q[0], s.y + q[1], D / 2)); let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; return inside; });
  };
  const glow = i => { if (i !== hot) { hot = i; dirty = true; } };
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, m: 0 }; vy = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType === 'mouse') { const i = pick(e); glow(i); cv.style.cursor = i >= 0 ? 'pointer' : 'grab'; } return; }
    const dx = e.clientX - drag.x; drag.m += Math.abs(dx); if (drag.m < 6) return; vy = -dx * .006; yaw += vy; drag.x = e.clientX; dirty = true;
  });
  cv.addEventListener('pointerup', e => { const d = drag; drag = null; if (d && d.m < 6) { const i = pick(e); if (i >= 0) toggle(list[i].key); } });
  cv.addEventListener('pointercancel', () => drag = null); cv.addEventListener('pointerleave', () => glow(-1)); cv.addEventListener('blur', () => glow(-1));
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); cur = list.find(s => s.key === cur?.key) || list[0];
    if (d) { const c = Math.max(0, Math.min(list.at(-1).c, cur.c + d[0])), up = list.filter(s => s.c === c); cur = up[Math.max(0, Math.min(up.length - 1, cur.r + d[1]))]; } else toggle(cur.key);
    glow(list.indexOf(cur)); count.textContent = `Column ${cur.c + 1}, slot ${cur.r + 1}, ${cars.has(cur.key) ? 'car parked' : 'empty'}.`;
  });
  if (!calm) { vy = .035; yaw = -.85; } // a short turn on arrival shows that it can be moved
  layout(); const ro = new ResizeObserver(fit); ro.observe(view);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !id) { last = performance.now(); id = requestAnimationFrame(tick); } }); io.observe(view);
  view.classList.add('ready');
  return { stop: () => { seen = false; ro.disconnect(); io.disconnect(); }, layout, park: () => park(), tint: () => { dirty = true; } };
}
