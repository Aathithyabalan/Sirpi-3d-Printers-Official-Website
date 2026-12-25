/* About: a statue drawn as separate printed layers that can be pulled apart, and what we make, from the product list */
{
  const cv = $('layers'), g = cv.getContext('2d'), pull = $('pull'), N = lite ? 26 : 38;
  let pic, W = 1, H = 1, k = 1, open = calm ? 0 : 1, goal = 0, raf = 0;
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (!pic) return;
    // The stack is as tall as the frame when fully open, and settles into a solid statue when closed
    const full = H * .93, body = full * (1 - .3 * open), gap = (full - body) / N, w = full * .7 * pic.width / pic.height * (1 / .7) * (1 - .3 * open), x0 = (W - w) / 2, y0 = (H - full) / 2, sh = pic.height / N;
    g.setTransform(k, 0, 0, k, 0, 0);
    for (let i = N - 1; i >= 0; i--) {
      const x = x0 + Math.sin(i * .55) * open * W * .13, y = y0 + i * (body / N + gap), h = body / N;
      if (open > .02) { g.globalAlpha = open * .35; g.fillStyle = '#ffb27d'; g.fillRect(x + w * .12, y + h, w * .76, 1.5); g.globalAlpha = 1; }
      g.drawImage(pic, 0, i * sh, pic.width, sh, x, y, w, h + (open < .02 ? .6 : 0));
    }
  }
  const step = () => { raf = 0; open += (goal - open) * .085; if (Math.abs(goal - open) < .002) open = goal; draw(); if (open !== goal) raf = requestAnimationFrame(step); };
  const to = v => { goal = v; if (calm) { open = v; draw(); } else raf ||= requestAnimationFrame(step); };
  const fit = () => { W = cv.clientWidth; H = cv.clientHeight; k = Math.min(devicePixelRatio, lite ? 1.5 : 2); cv.width = W * k; cv.height = H * k; draw(); };
  sprite('assets/hero/murugan.webp').then(i => { pic = i; fit(); new ResizeObserver(fit).observe(cv); setTimeout(() => to(0), 350); });
  pull.addEventListener('input', () => to(pull.value / 100));

  store.then(d => {
    if (d.about) { $('abTitle').textContent = d.about.title; $('abText').innerHTML = d.about.text.map(t => `<p>${esc(t)}</p>`).join(''); }
    // Each line opens to show its pieces
    $('abMake').innerHTML = d.categories.map(c => {
      const l = d.products.filter(p => p.category === c.id); if (!l.length) return '';
      return `<a href="products.html?category=${encodeURIComponent(c.id)}"><b>${esc(c.name)}</b><span>${l.length} ${l.length === 1 ? 'piece' : 'pieces'}</span><i>${l.slice(0, 4).map(p => `<img src="${esc(photo(p.image))}" alt="" loading="lazy" decoding="async">`).join('')}</i></a>`;
    }).join('') + '<a href="index.html#studio"><b>Your own design</b><span>5 makers to try</span><i><img src="assets/town/statue-1.webp" alt="" loading="lazy" class="c"><img src="assets/town/rocket-0.webp" alt="" loading="lazy" class="c"></i></a>';
  }, () => { $('abText').innerHTML = `<p>${esc(loadError())}</p>`; });
}
