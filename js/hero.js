/* The statue, the big word and the nozzle follow one number: progress.
   Everything that moves uses transforms only, and sizes are measured once per resize. */
{
  const statues = {
    murugan: { name: 'Murugan statue', id: 'murugan-statue', own: 'Copper', fil: '#a8573a', light: 2.5 },
    vivekananda: { name: 'Swami Vivekananda', id: 'vivekananda-statue', own: 'Saffron', fil: '#e8823a', light: 1.55 }
  };
  const filaments = [{ name: 'As photographed' }, { name: 'Gold', fil: '#e3b341' }, { name: 'White', fil: '#f4f4f2' }, { name: 'Peach', fil: '#ffb48a' }];
  const stage = $('stage'), figure = $('figure'), rail = $('rail');
  const el = { swin: $('swin'), statue: $('statue'), ghost: $('ghost'), wwin: $('wwin'), wsolid: $('wsolid'), hot: $('hotline'), nozzle: $('nozzle'), pct: $('pct') };
  let who = 'murugan', fi = 0, lang = 'ta', progress = calm ? 1 : .35, printing = false, dragging = false, visible = true;
  let last = 0, phase = 0, tour = !calm, timer = 0, shown = -1;
  let geo = { H: 1, W: 1, top: 0, left: 0, stage: 1 };
  const art = {}; // finished pictures, made once for each statue and colour

  $('fil').innerHTML = filaments.map((f, i) => `<button aria-label="${f.name}" title="${f.name}" aria-pressed="${!i}" data-i="${i}" style="background:${f.fil || statues[who].fil}"></button>`).join('');

  const loadStatue = key => art[key] ||= new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const h = lite ? 800 : 1300, w = Math.round(h * img.naturalWidth / img.naturalHeight);
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
      g.drawImage(img, 0, 0, w, h);
      // Where the statue starts and ends on each row, read from a tiny copy
      const sw = 100, sh = 250, tiny = Object.assign(document.createElement('canvas'), { width: sw, height: sh }), m = tiny.getContext('2d', { willReadFrequently: true });
      m.drawImage(c, 0, 0, sw, sh); const px = m.getImageData(0, 0, sw, sh).data, edges = [];
      for (let y = 0; y < sh; y++) {
        let a = -1, b = -1;
        for (let x = 0; x < sw; x++) if (px[(y * sw + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x + 1; }
        edges.push(a < 0 ? [.45, .55] : [a / sw, b / sw]);
      }
      const ghost = Object.assign(document.createElement('canvas'), { width: w, height: h }), q = ghost.getContext('2d');
      q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#17309f'; q.fillRect(0, 0, w, h);
      ok({ w, h, edges, ghost, plain: c, tints: {} });
    };
    img.onerror = no; img.src = `assets/hero/${key}.webp`;
  });
  function tinted(a, hex, light) {
    if (!hex) return a.plain;
    if (a.tints[hex]) return a.tints[hex];
    const c = Object.assign(document.createElement('canvas'), { width: a.w, height: a.h }), g = c.getContext('2d');
    // Grey it, brighten it, then multiply by the filament colour, all on the graphics canvas
    const lay = (mode, fill) => { g.globalCompositeOperation = mode; g.fillStyle = fill; g.fillRect(0, 0, a.w, a.h); };
    g.drawImage(a.plain, 0, 0); lay('saturation', '#808080');
    if (light > 1) { const v = Math.round(255 * (1 - 1 / light)); lay('color-dodge', `rgb(${v},${v},${v})`); }
    lay('multiply', hex); g.globalCompositeOperation = 'destination-in'; g.drawImage(a.plain, 0, 0);
    return a.tints[hex] = c;
  }
  const copy = (to, from) => { to.width = from.width; to.height = from.height; to.getContext('2d').drawImage(from, 0, 0); };

  let edges = null;
  function draw() {
    const y = (1 - progress) * geo.H, done = progress > .995;
    const [a, b] = edges ? edges[Math.min(249, Math.floor((1 - progress) * 250))] : [.2, .8];
    el.swin.style.transform = `translate3d(0,${y}px,0)`; el.statue.style.transform = `translate3d(0,${-y}px,0)`;
    const wy = done ? 0 : geo.top + y;
    el.wwin.style.transform = `translate3d(0,${wy}px,0)`; el.wsolid.style.transform = `translate3d(0,${-wy}px,0)`;
    el.hot.style.transform = `translate3d(${a * geo.W}px,${y}px,0) scaleX(${b - a})`; el.hot.style.opacity = done ? 0 : 1;
    rail.style.transform = `translate3d(0,${geo.top + y}px,0)`;
    el.nozzle.style.transform = `translate3d(${geo.left + ((a + b) / 2 + (b - a) / 2 * Math.sin(phase)) * geo.W}px,0,0)`;
    const pct = Math.round(progress * 100);
    if (pct !== shown) { shown = pct; el.pct.textContent = pct + '%'; rail.setAttribute('aria-valuenow', pct); }
  }
  function tick(t) {
    if (!printing) return;
    if (!visible) { printing = false; return; } // picks up again when back on screen
    const dt = Math.min(50, t - (last || t)); last = t;
    progress = Math.min(1, progress + dt / 6500); phase += dt / 110;
    if (progress === 1) { printing = false; phase = 0; if (tour) timer = setTimeout(nextOnTour, 3000); }
    draw();
    if (printing) requestAnimationFrame(tick);
  }
  const run = () => { if (!calm && !printing && progress < 1 && visible && !dragging) { printing = true; last = 0; requestAnimationFrame(tick); } };
  let held = false; // true once someone sets the height by hand

  function fitWord() {
    let left = 0;
    document.querySelectorAll('.word svg').forEach(s => {
      for (const g of s.children) g.style.display = g.dataset.w === lang ? '' : 'none';
      const [t1, t2] = s.querySelector(`[data-w=${lang}]`).children, ta = lang === 'ta', a = t1.getBBox(), b = t2.getBBox();
      const share = Math.min(.45, geo.W * (ta ? .98 : 1.12) / Math.max(1, s.clientWidth)), gap = (a.width + b.width) * share / (1 - share);
      t2.setAttribute('transform', `translate(${a.x + a.width + gap - b.x} 0)`);
      const w = a.width + gap + b.width;
      const vb = ta ? [a.x, a.y + a.height * .14, w, a.height * .72] : [a.x, a.y, w, a.height * 1.1];
      s.setAttribute('viewBox', vb.join(' ')); s.setAttribute('preserveAspectRatio', lite ? 'xMidYMid meet' : 'xMidYMax meet'); // on phones the word stands level with the middle of the statue
      const k = Math.min(s.clientWidth / vb[2], s.clientHeight / vb[3]), pad = (geo.stage - s.clientWidth) / 2;
      left = pad + (s.clientWidth - vb[2] * k) / 2 + (a.x + a.width + gap / 2 - vb[0]) * k;
    });
    geo.left = left - geo.W / 2;
    figure.style.transform = `translate3d(${geo.left}px,0,0)`;    stage.classList.add('laid'); // the word stays hidden until it has been placed
  }
  let sized = '', lettersIn = false;
  async function layout() {
    const a = await loadStatue(who);
    // Measuring the big word is slow, so it is only done again when something about it has changed
    const now = [who, lang, stage.clientWidth, stage.clientHeight, lettersIn].join(); if (now === sized) return draw(); sized = now;
    geo.stage = stage.clientWidth; geo.H = stage.clientHeight - 104; geo.W = geo.H * a.w / a.h; geo.top = 104;
    figure.style.width = geo.W + 'px'; figure.style.height = geo.H + 'px';
    fitWord(); draw();
  }
  async function show(statue, filament, from = .02) {
    clearTimeout(timer);
    who = statue; fi = filament; lang = lang === 'ta' ? 'en' : 'ta'; printing = false; held = false;
    const s = statues[who], f = filaments[fi], a = await loadStatue(statue);
    if (who !== statue || fi !== filament) return;
    edges = a.edges; copy(el.ghost, a.ghost); copy(el.statue, tinted(a, f.fil, s.light));
    document.documentElement.style.setProperty('--fil', f.fil || s.fil);
    el.statue.setAttribute('aria-label', `3D printed ${s.name}`);
    $('jobName').textContent = s.name; $('jobFil').textContent = f.fil ? f.name : s.own; $('jobLink').href = `product.html?id=${s.id}`;
    choose($('fil'), $('fil').children[fi]); $('fil').children[0].style.backgroundColor = s.fil;
    choose($('pick'), $('pick').querySelector(`[data-s=${who}]`));
    progress = calm ? 1 : from; await layout(); run();
  }
  function nextOnTour() {
    if (!tour) return;
    if (!visible) return timer = setTimeout(nextOnTour, 1500);
    const n = (fi + 1) % filaments.length;
    show(n ? who : who === 'murugan' ? 'vivekananda' : 'murugan', n);
  }
  const stopTour = () => { tour = false; clearTimeout(timer); };

  let box; // where the statue is on screen, read once when a drag starts
  const setFromPointer = e => {
    const next = Math.max(.01, Math.min(1, 1 - (e.clientY - box.top) / box.height));
    phase += Math.abs(next - progress) * 25; progress = next; draw();
  };
  const grab = e => { stopTour(); dragging = held = true; printing = false; box = figure.getBoundingClientRect(); stage.setPointerCapture(e.pointerId); };
  stage.addEventListener('pointerdown', e => {
    if (rail.contains(e.target)) grab(e); else if (e.pointerType === 'mouse') { grab(e); setFromPointer(e); }
  });
  stage.addEventListener('pointermove', e => dragging && setFromPointer(e));
  ['pointerup', 'pointercancel'].forEach(n => stage.addEventListener(n, () => dragging = false));
  rail.addEventListener('keydown', e => {
    const step = { ArrowUp: .03, ArrowRight: .03, ArrowDown: -.03, ArrowLeft: -.03, Home: -1, End: 1 }[e.key];
    if (!step) return;
    e.preventDefault(); stopTour(); printing = false; held = true; phase += .6;
    progress = Math.max(.01, Math.min(1, progress + step)); draw();
  });
  $('pick').addEventListener('click', e => { if (e.target.dataset.s) { stopTour(); show(e.target.dataset.s, 0); } });
  $('fil').addEventListener('click', e => { if (e.target.dataset.i) { stopTour(); show(who, +e.target.dataset.i); } });

  lang = 'en'; (window.opened || Promise.resolve()).then(() => show('murugan', 0, .35)); // show() swaps the language, so the first print is Tamil
  fontsReady.then(() => { lettersIn = true; layout(); });
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !held) run(); }).observe(stage);
}
