/* Opening animation, two styles. 1: the nozzle prints the logo row by row. 6: it stacks up in 3D layers.
   Change STYLE to pick one; add ?loader=1 or ?loader=6 to the address to compare them.
   Plays on arrival and on refresh; a click, key or scroll skips it. Add ?loader to the address to see it again.
   Motion is worked out up front and handed to the browser, so it stays smooth while the page loads. */
window.opened = (() => {
  let seen = false;
  try { seen = sessionStorage.sirpiSeen; sessionStorage.sirpiSeen = 1; } catch {}
  // Shown on arrival and on every refresh; skipped only when moving between pages of the site
  const STYLE = 1, asked = new URLSearchParams(location.search).get('loader'), style = asked === '6' || asked === '1' ? +asked : STYLE;
  const again = new URLSearchParams(location.search).has('loader') || performance.getEntriesByType('navigation')[0]?.type === 'reload';
  if (window.top !== window || matchMedia('(prefers-reduced-motion: reduce)').matches || (seen && !again) || !Element.prototype.animate) return Promise.resolve();

  const WORD = '<path d="M392 372H158a58.5 58.5 0 0 0 0 117H326a58.5 58.5 0 0 1 0 117H88" fill="none" stroke="currentColor" stroke-width="35"/><path d="M480 354h36v270h-36zM1336 417h36v207h-36zM611 354V487L646 462V389H810a47 47 0 0 1 0 95H650L611 518V624H646V519H810a82.5 82.5 0 0 0 0-165ZM972 354V487L1007 462V389H1171a47 47 0 0 1 0 95H1011L972 518V624H1007V519H1171a82.5 82.5 0 0 0 0-165ZM728 500H785L892 624H845Z"/>';
  const NOZ = '<path d="M1316 131V104q0-16 16-16h40q16 0 16 16v27" fill="none" stroke="#050c22" stroke-width="13"/><path d="M1336 104h32v20h-32z" fill="#050c22" opacity=".35"/><path d="M1281 139h143v26h-10v114h10v20h-143v-20h10V165h-10z" fill="#fff" stroke="#050c22" stroke-width="12" stroke-linejoin="round"/><path d="M1291 171h42v106h-42zM1371 171h42v106h-42z" fill="#050c22"/><path d="M1301 171v106M1403 171v106" stroke="#fff" stroke-width="5" opacity=".55"/><path d="M1311 311h82v34l-36 47h-10l-36-47z" fill="#c9a227" stroke="#050c22" stroke-width="12" stroke-linejoin="round"/>';
  const N = 3, MS = style === 1 ? 1250 : 2200, STEPS = 50;
  const svg = (body, color) => `<svg viewBox="0 20 1460 640" fill="currentColor" style="color:${color}">${body}</svg>`;
  const veil = document.createElement('div');
  veil.className = style === 1 ? 'veil quick' : 'veil'; veil.setAttribute('aria-hidden', 'true');
  const stack = () => { veil.innerHTML = `<div>${Array.from({ length: N }, (_, i) => svg(WORD, i === N - 1 ? '#050c22' : i % 2 ? '#e58a3c' : '#f3b27a')).join('')}${svg(NOZ, '#050c22')}</div>`; };
  const ROWS = 6, TOP = 350, BOT = 626, DEEP = (BOT - TOP) / ROWS;
  const rows = () => { veil.innerHTML = `<div>${svg(WORD, '#dfe5f2')}${Array.from({ length: ROWS }, (_, i) => { const t = (BOT - (i + 1) * DEEP - 20) / 6.4, h = DEEP / 6.4 + .25; return `<p style="top:${t}%;height:${h}%"><s><i style="height:${10000 / h}%;top:${-t / h * 100}%">${svg(WORD, '#050c22')}${svg(WORD, '#ff7a1f')}</i></s></p>`; }).join('')}${svg(NOZ, '#050c22')}</div>`; };
  style === 1 ? rows() : stack();
  document.body.prepend(veil);

  const cl = v => Math.min(1, Math.max(0, v)), part = (p, a, b) => cl((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t) * (1 - t);
  const play = (el, at) => el.animate(Array.from({ length: STEPS + 1 }, (_, i) => at(i / STEPS)), { duration: MS, fill: 'both' });
  let last;
  if (style === 1) {
    // Each row slides open while its picture slides the other way, so nothing has to be redrawn.
    // It comes out hot orange, cools to navy, and every row is quicker than the one before
    const deck = veil.firstChild, nozzle = deck.lastChild, PRINT = .76;
    const pace = Array.from({ length: ROWS }, (_, i) => 1.5 - i * .17), sum = pace.reduce((a, b) => a + b), way = [];
    const at = (x, y, offset, easing = 'linear') => ({ transform: `translate(${(x - 1352) / 14.6}%,${(y - 392) / 6.4}%)`, offset, easing });
    let t = 0;
    deck.classList.add('flat');
    [...deck.querySelectorAll('p')].forEach((r, i) => {
      const from = i % 2 ? 100 : -100, span = pace[i] / sum * PRINT, o = { duration: span * MS, delay: t * MS, fill: 'both' }, mask = r.firstChild, pic = mask.firstChild, y = BOT - (i + 1) * DEEP, ends = i % 2 ? [1460, 0] : [0, 1460];
      mask.animate([{ transform: `translateX(${from}%)` }, { transform: 'none' }], o);
      pic.animate([{ transform: `translateX(${-from}%)` }, { transform: 'none' }], o);
      pic.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: (t + span * .7) * MS, fill: 'both', easing: 'ease-in' });
      way.push(at(ends[0], y, t + (i ? .004 : 0)), at(ends[1], y, t += span, i === ROWS - 1 ? 'cubic-bezier(.3,0,.5,1)' : 'linear'));
    });
    // The nozzle hops across and lands as the dot of the i; the logo gives a little under it
    way.push(at(1400, 292, .84, 'cubic-bezier(.5,0,1,.6)'), at(1352, 404, .93, 'ease-out'), at(1352, 392, 1));
    last = nozzle.animate(way, { duration: MS, fill: 'both' });
    deck.animate([{ transform: 'none' }, { transform: 'translateY(2.2%) scale(1.012,.97)', offset: .4 }, { transform: 'none' }], { duration: 230, delay: MS * .92, easing: 'ease-out' });
  } else {
    const gap = p => mix(18, 0, ease(part(p, .8, .94)));
    const deck = veil.firstChild, parts = [...deck.children], nozzle = parts.pop();
    play(deck, p => { const e = ease(part(p, .58, .92)); return { transform: `rotateX(${mix(56, 0, e)}deg) rotateZ(${mix(-26, 0, e)}deg) scale(${mix(.86, 1, e)})` }; });
    parts.forEach((s, i) => play(s, p => { const t = 1 - (1 - part(p, .02 + i * .16, .22 + i * .16)) ** 3; return { transform: `translateZ(${i * gap(p) + (1 - t) * 170}px)`, opacity: cl(t * 1.6) }; }));
    last = play(nozzle, p => ({ transform: `translate3d(0,${(1 - spring(part(p, .8, 1))) * -60}%,${N * gap(p)}px)`, opacity: part(p, .8, .86) }));
  }

  return new Promise(done => {
    let gone = false;
    const lift = () => {
      if (gone) return; gone = true;
      skips.forEach(k => removeEventListener(k, lift));
      veil.classList.add('up'); done();
      setTimeout(() => veil.remove(), 800);
    };
    const skips = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    skips.forEach(k => addEventListener(k, lift, { passive: true }));
    last.finished.then(() => setTimeout(lift, style === 1 ? 70 : 280), lift);
    setTimeout(lift, MS + 1500); // never keep anyone waiting if something goes wrong
  });
})();
