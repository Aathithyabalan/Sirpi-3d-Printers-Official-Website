/* Footer town, on one canvas: a nozzle prints a road and 3D printed pieces along it, and little vehicles follow behind.
   On every later lap the nozzle reprints each piece in another material. Moves only while on screen. */
{
  const dir = 'assets/town/', el = document.createElement('canvas'), g = el.getContext('2d');
  // name, width / height, height against the strip, which pieces stay when there is little room (low = first)
  const PIECES = [['tree', .742, .42, 7], ['lighthouse', .568, .56, 2], ['rack', .963, .44, 5], ['statue', .374, .58, 1], ['hill', 2.447, .42, 8, true], ['vase', .753, .38, 6], ['temple', .805, .6, 3], ['rocket', .574, .54, 4], ['bulb', .668, .42, 9], ['tree', .742, .36, 10]];
  const RIDES = [['assets/cars/red.webp', 2.116, 1], [dir + 'auto.webp', 1.347, .74], [dir + 'truck.webp', 1.621, 1.02], ['assets/cars/blue.webp', 2.116, 1], ['assets/cars/orange.webp', 2.116, 1]];
  const NOZ = `<svg xmlns="http://www.w3.org/2000/svg" width="82" height="161" viewBox="1270 80 164 322"><path d="M1316 131V104q0-16 16-16h40q16 0 16 16v27" fill="none" stroke="#0a1020" stroke-width="13"/><path d="M1281 139h143v26h-10v114h10v20h-143v-20h10V165h-10z" fill="#fff" stroke="#0a1020" stroke-width="14"/><path d="M1291 171h42v106h-42zM1371 171h42v106h-42z" fill="#0a1020"/><path d="M1311 311h82v34l-36 47h-10l-36-47z" fill="#ffb27d" stroke="#0a1020" stroke-width="14"/></svg>`;
  el.className = 'road'; el.setAttribute('aria-hidden', 'true'); document.querySelector('body > footer').append(el);
  const road = document.createElement('canvas'), rg = road.getContext('2d'), art = {};
  const image = src => { if (!art[src]) { const i = art[src] = Object.assign(new Image(), { src }); i.decode().then(() => { i.ok = true; if (calm) draw(); }, () => {}); } return art[src]; }, ready = i => i.ok;
  let W = 0, H, k, fine = weak ? 1 : lite ? 1.5 : 2, cw, tw, th, pieces = [], line = [], x = -40, ny = 0, lap = 0, job = null;
  const y = v => H * .83 - H * .045 * (Math.sin(v / 130) + Math.sin(v / 57 + 1) * .5), look = p => image(`${dir}${p.name}-${p.v % 3}.webp`);

  function size() {
    const w = el.clientWidth; if (!w) return; const same = w === W;
    W = w; H = el.clientHeight; k = Math.min(devicePixelRatio, fine); el.width = W * k; el.height = H * k; road.width = el.width; road.height = el.height;
    rg.setTransform(k, 0, 0, k, 0, 0); rg.beginPath(); for (let v = -12; v <= W + 12; v += 6) rg.lineTo(v, y(v));
    rg.lineWidth = 15; rg.strokeStyle = '#0a1020'; const shape = new Path2D(); for (let v = -12; v <= W + 12; v += 6) shape.lineTo(v, y(v)); const land = new Path2D(shape); land.lineTo(W + 12, H); land.lineTo(-12, H);
    rg.fillStyle = '#e3eafd'; rg.fill(land); rg.stroke(shape); rg.lineWidth = 1.6; rg.strokeStyle = '#fff'; rg.setLineDash([10, 9]); rg.stroke(shape); rg.setLineDash([]);
    if (same) return draw();
    th = H * .31; tw = th * 164 / 322; cw = Math.max(44, Math.min(60, W * .044)); job = null;
    const n = Math.max(3, Math.min(PIECES.length, Math.floor(W / 128))), list = PIECES.filter(p => p[3] <= n);
    pieces = list.map(([name, ratio, tall, , front], i) => {
      const at = W * (i + .5) / list.length, h = H * tall, p = { name, at, w: h * ratio, h, front, base: front ? y(at) + 11 : y(at) - 5, v: i, now: null, lap: -1 };
      if (calm || lap || at < x) { p.now = look(p); p.v++; p.lap = lap; } look(p); return p;
    });
    const m = W < 700 ? 3 : 5;
    line = RIDES.slice(0, m).map((r, i) => ({ pic: image(r[0]), w: cw * r[2], h: cw * r[2] / r[1], v: calm ? W * (.9 - i * .8 / m) : line[i]?.v ?? -cw * (1 + i * 1.5) }));
    draw();
  }
  const piece = p => {
    if (p.now && ready(p.now)) g.drawImage(p.now, p.at - p.w / 2, p.base - p.h, p.w, p.h);
    if (job?.p === p) { const i = look(p), q = job.k; if (q > 0 && ready(i)) g.drawImage(i, 0, i.naturalHeight * (1 - q), i.naturalWidth, i.naturalHeight * q, p.at - p.w / 2, p.base - p.h * q, p.w, p.h * q); }
  };
  function draw() {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    pieces.forEach(p => p.front || piece(p));
    const shown = calm || lap ? W : Math.max(0, Math.min(W, x)); if (shown > 0) g.drawImage(road, 0, 0, shown * k, H * k, 0, 0, shown, H);
    line.forEach(r => { if (r.v < -r.w || r.v > W + r.w || !ready(r.pic)) return; const q = r.w * .3, a = y(r.v - q), b = y(r.v + q); g.save(); g.translate(r.v, (a + b) / 2 + 3); g.rotate(Math.atan2(b - a, 2 * q)); g.drawImage(r.pic, -r.w / 2, -r.h, r.w, r.h); g.restore(); });
    pieces.forEach(p => p.front && piece(p));
    const tip = image(nozzle); if (!calm && ready(tip)) g.drawImage(tip, x + (job ? Math.sin(job.t / 38) * job.p.w * .34 : 0) - tw / 2, ny - th, tw, th);
  }
  const nozzle = 'data:image/svg+xml,' + encodeURIComponent(NOZ);
  function step(dt) {
    let aim = lap ? y(x) - H * .34 : y(x) - 7;
    if (job) {
      const p = job.p; job.k = Math.min(1, (job.t += dt) / (420 + p.h * 9)); aim = p.base - job.k * p.h;
      if (job.k === 1) { p.now = look(p); p.v++; look(p); p.lap = lap; job = null; }
    } else {
      const to = pieces.find(p => p.lap < lap && p.at >= x - 1), go = x + dt * (.13 + W * .00011);
      if (to && go >= to.at && ready(look(to))) { x = to.at; job = { p: to, t: 0, k: 0 }; } else x = go;
      if (x > W + 50) { x = -40; lap++; }
    }
    ny += (aim - ny) * (1 - Math.exp(-dt / (job ? 45 : 110)));
    // Vehicles keep their distance, and never leave the road that is already printed
    const v = .05 + W * .00004;
    line.forEach((r, i) => { const front = i ? line[i - 1].v - (line[i - 1].w + r.w) / 2 - 10 : lap ? 1e9 : x - r.w * .5 - 14; r.v += v * dt * Math.max(0, Math.min(1, (front - r.v) / 34)); });
    if (line[0].v > W + cw) { const r = line.shift(); r.v = Math.min(-cw, line.at(-1).v - cw * 1.5); line.push(r); }
  }
  // Pictures are only fetched when the footer is close
  near(el, () => {
    image(nozzle); size(); new ResizeObserver(size).observe(el);
    if (!calm) animate(el, dt => { step(dt); draw(); }, () => { if (fine > 1) { fine = Math.max(1, fine - .5); size(); } });
  }, 600);
}
