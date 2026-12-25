/* Two showcases: a magnifier over the statue, and names swinging on a rail */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Runs `frame` only while the section is on screen
  const whileSeen = (el, frame) => {
    let on = false, id = 0, last = 0;
    const tick = t => { id = 0; if (!on) return; if (frame(t, Math.min(40, t - last || 16)) !== false) id = requestAnimationFrame(tick); last = t; };
    const wake = () => { if (on && !id) { last = performance.now(); id = requestAnimationFrame(tick); } };
    new IntersectionObserver(([e]) => { on = e.intersectionRatio > .02; wake(); }, { threshold: [0, .03, .1] }).observe(el);
    return wake;
  };

  /* Magnifier: drifts over the best details until a pointer takes hold of it */
  {
    const sec = $('macro'), idol = $('idol'), lens = $('loupe'), pic = lens.firstElementChild, Z = 2.3;
    const spots = [[.42, .07], [.42, .24], [.44, .4], [.78, .22], [.6, .56], [.42, .92], [.16, .34]];
    let w, h, size, x = .42, y = .07, held = false, tx = x, ty = y;
    const fit = () => { w = idol.clientWidth; h = idol.clientHeight; size = lens.offsetWidth; pic.style.width = w * Z + 'px'; pic.style.height = h * Z + 'px'; place(); };
    const place = () => {
      lens.style.transform = `translate3d(${x * w - size / 2}px,${y * h - size / 2}px,0)`;
      pic.style.transform = `translate3d(${size / 2 - x * w * Z}px,${size / 2 - y * h * Z}px,0)`;
    };
    new ResizeObserver(fit).observe(idol); fit();
    whileSeen(sec, (t, dt) => {
      if (!held && !calm) { const s = spots[Math.floor(t / 2600) % spots.length]; tx = s[0]; ty = s[1]; }
      const k = 1 - Math.exp(-dt * (held ? .02 : .0035)); x += (tx - x) * k; y += (ty - y) * k; place();
    });
    const take = e => { const r = idol.getBoundingClientRect(); held = true; tx = Math.max(-.1, Math.min(1.1, (e.clientX - r.left) / w)); ty = Math.max(.02, Math.min(.98, (e.clientY - r.top) / h)); };
    sec.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') take(e); });
    sec.addEventListener('pointerdown', take);
    sec.addEventListener('pointerleave', () => held = false);
  }

  /* Names on a rail: each is a pendulum, pushed by the pointer and by scrolling */
  {
    const rod = $('rod'), all = [['Kavin', '#ffb27d'], ['பிரியா', '#ffffff'], ['Arun', '#c9d6ff'], ['Meena', '#ffb27d'], ['சிற்பி', '#ffffff'], ['Divya', '#ffb27d'], ['Ravi', '#c9d6ff'], ['Nila', '#ffffff']];
    let set = [];
    const build = () => {
      const n = Math.max(4, Math.min(8, Math.round(rod.clientWidth / 165)));
      if (set.length !== n) {
        rod.innerHTML = all.slice(0, n).map((a, i) => `<div class="hang" style="--s:${[34, 78, 20, 58][i % 4]}px;--k:${lite ? 62 : 84}px">${flatKeychain(a[0], a[1])}</div>`).join('');
        set = [...rod.children].map((el, i) => ({ el, a: 0, v: (i % 2 ? 1 : -1) * .5, x: 0 }));
      }
      const r = rod.getBoundingClientRect(); set.forEach(s => s.x = s.el.offsetLeft + 35); left = r.left;
    };
    let left = 0, sy = scrollY;
    near(rod, () => fontsReady.then(() => { build(); new ResizeObserver(build).observe(rod); }));
    whileSeen(rod, (t, dt) => {
      const push = Math.max(-1, Math.min(1, (scrollY - sy) / 60)); sy = scrollY;
      set.forEach((s, i) => {
        s.v += push * (i % 2 ? .22 : -.22) + (calm ? 0 : Math.sin(t / 900 + i * 1.7) * .012);
        s.v += -s.a * 9 * dt / 1000 * 2; s.v *= Math.exp(-dt * .0011); s.a = Math.max(-.7, Math.min(.7, s.a + s.v * dt / 1000 * 2));
        s.el.style.transform = `rotate(${(calm ? 0 : s.a).toFixed(4)}rad)`;
      });
    });
    let px = null;
    rod.addEventListener('pointermove', e => {
      const x = e.clientX - left; if (px === null) { px = x; return; }
      const move = Math.max(-60, Math.min(60, x - px)); px = x;
      set.forEach(s => { const d = Math.abs(x - s.x); if (d < 90) s.v -= move * .022 * (1 - d / 90); });
    });
    rod.addEventListener('pointerleave', () => px = null);
    rod.addEventListener('pointerdown', e => { const x = e.clientX - left; set.forEach(s => { const d = x - s.x; if (Math.abs(d) < 110) s.v += d > 0 ? 1.6 : -1.6; }); });
  }
}
