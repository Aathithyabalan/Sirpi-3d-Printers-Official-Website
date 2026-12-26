/* Article pages are finished HTML. This only adds movement, and shows the owner's unpublished articles in a preview */
{
  // One line of filament leaves the spool and passes every article. It is laid as the page is scrolled, and each piece prints when the line reaches it.
  // Every stretch is its own small drawing, so only the one being laid is painted again
  function thread(main, items) {
    const NS = 'http://www.w3.org/2000/svg', box = Object.assign(document.createElement('div'), { className: 'gu-line' }), tip = Object.assign(document.createElement('b'), { className: 'gu-tip' });
    box.setAttribute('aria-hidden', 'true'); main.prepend(box); let segs = [], pts = [], total = 0, now = 0, top = 0, wide = 0, tall = 0, run = 0, last = 0;
    function build() {
      const m = main.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(); return [r.left - m.left + r.width / 2, r.top - m.top + r.height / 2, r.height / 2]; };
      wide = m.width; tall = m.height; top = m.top + scrollY; segs = []; pts = []; total = 0; box.textContent = '';
      const spots = [at(main.querySelector('.gu-spool')), ...items.map(l => at(l.querySelector('.gu-disc')))], rows = items.map(l => l.getBoundingClientRect().top - m.top);
      for (let i = 1; i < spots.length; i++) {
        const [x1, c1, r1] = spots[i - 1], [x2, y2, r2] = spots[i], y1 = i === 1 ? c1 + r1 * .9 : c1, far = Math.abs(x2 - x1) > 60; let d = `M${x1} ${y1}`;
        if (far) { const b = Math.min(rows[i - 1] + 24, y2 - r2), a = Math.max(b - 170, y1); d += `V${a}C${x1} ${b} ${x2} ${a} ${x2} ${b}V${y2}`; }
        else { const a = c1 + r1, b = y2 - r2, n = Math.max(2, Math.round((b - a) / 120)), h = (b - a) / n; d += `V${a}`; for (let k = 0; k < n; k++) { const p = k ? x1 + (k % 2 ? -22 : 22) : x1, q = k === n - 1 ? x2 : x1 + (k % 2 ? 22 : -22), y = a + h * k; d += `C${p} ${y + h / 2} ${q} ${y + h / 2} ${q} ${y + h}`; } d += `V${y2}`; }
        const L = Math.min(x1, x2) - 34, svg = document.createElementNS(NS, 'svg'), W = Math.abs(x2 - x1) + 68, H = y2 - y1 + 12;
        svg.setAttribute('viewBox', `${L} ${y1 - 6} ${W} ${H}`); svg.style.cssText = `left:${L}px;top:${y1 - 6}px;width:${W}px;height:${H}px`; svg.innerHTML = `<path d="${d}"/><path d="${d}"/>`; box.append(svg);
        const p = svg.lastChild, len = p.getTotalLength(); p.style.strokeDasharray = `${len} ${len + 9}`;
        for (let s = 0; s < len; s += 10) { const q = p.getPointAtLength(s); pts.push([total + s, q.x, q.y]); }
        segs.push({ p, len, from: total, was: -1 }); total += len; pts.push([total, x2, y2]);
      }
      box.append(tip); paint();
    }
    const find = (v, k) => { let a = 0, b = pts.length - 1; while (a < b) { const c = a + b >> 1; if (pts[c][k] < v) a = c + 1; else b = c; } return a; };
    const goal = () => { const y = scrollY + innerHeight * .62 - top; return y >= pts[pts.length - 1][2] ? total : pts[find(y, 2)][0]; };
    function paint() {
      for (const s of segs) { const v = Math.max(0, Math.min(s.len, now - s.from)); if (v !== s.was) { s.was = v; s.p.style.strokeDashoffset = s.len - v; s.p.style.visibility = v ? '' : 'hidden'; } }
      segs.forEach((s, i) => { if (now >= s.from + s.len - 60) items[i].classList.add('on'); });
      const i = find(now, 0), b = pts[i], a = pts[i - 1] || b, f = b[0] > a[0] ? (now - a[0]) / (b[0] - a[0]) : 0;
      tip.style.transform = `translate(${a[1] + (b[1] - a[1]) * f}px,${a[2] + (b[2] - a[2]) * f}px)`;
    }
    const step = t => { const to = goal(), k = 1 - Math.exp(-Math.min(50, t - last || 16) / 130); last = t; now += (to - now) * k; if (Math.abs(to - now) < .6) { now = to; run = 0; } else run = requestAnimationFrame(step); paint(); };
    const wake = () => { if (!run && segs.length) { last = performance.now(); run = requestAnimationFrame(step); } };
    new ResizeObserver(() => { const m = main.getBoundingClientRect(); if (Math.abs(m.width - wide) > 1 || Math.abs(m.height - tall) > 1) { build(); now = Math.min(now, total); wake(); } }).observe(main);
    addEventListener('scroll', wake, { passive: true });
  }
  const move = () => {
    const main = document.querySelector('.gu-main'), items = [...document.querySelectorAll('.gu-list>li')];
    if (main && !calm) thread(main, items);
    else { const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .2 }); items.forEach(l => io.observe(l)); }
    // The contents list marks the part being read. On a wide screen it stays open beside the text
    const toc = document.querySelector('.ar-toc'), links = [...document.querySelectorAll('.ar-toc a')], heads = [...document.querySelectorAll('.ar-text h2:not(.notes)')];
    const share = document.querySelector('[data-share]');
    if (share) share.onclick = async () => { try { await navigator.clipboard.writeText(share.dataset.share); share.textContent = 'Link copied'; } catch { share.textContent = 'Could not copy'; } setTimeout(() => { share.textContent = 'Copy link'; }, 2000); };
    if (!links.length) return;
    const wide = matchMedia('(min-width:1000px)'), fit = () => { toc.open = wide.matches; }; fit(); wide.addEventListener('change', fit);
    toc.addEventListener('click', e => { if (wide.matches) { if (e.target.closest('summary')) e.preventDefault(); } else if (e.target.closest('a')) toc.open = false; });
    let wait = false; const mark = () => { wait = false; let n = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .35) n = i; }); links.forEach((a, i) => { if (i !== n) a.removeAttribute('aria-current'); else if (!a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); }); };
    if (wide.matches) { addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(mark); } }, { passive: true }); mark(); }
  };
  if (!previewing) move();
  else store.then(d => new Promise((ok, no) => {
    if (!d.articles) return ok();
    const s = Object.assign(document.createElement('script'), { src: 'js/article-page.js' }); s.onerror = no; document.body.append(s);
    s.onload = () => {
      const all = d.articles, link = a => 'articles.html?read=' + encodeURIComponent(a.id), id = new URLSearchParams(location.search).get('read') || location.pathname.match(/articles\/(.+)\.html$/)?.[1], a = all.find(a => a.id === id);
      $('main').innerHTML = a ? ArticlePage.articleMain(a, all, d.products, link, link(a)) : ArticlePage.listMain(all, link); if (numbered) wire(); ok();
    };
  })).catch(console.error).then(move);
}
