/* "Draw your idea": whatever is sketched on the bed rises into a layered 3D print.
   Until someone draws, the nozzle sketches a few ideas of its own. */
{
  const pad = $('pad'), bed = $('padBed'), noz = $('padNoz'), touch = matchMedia('(pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = lite ? 5 : 10, W = lite ? 450 : 900, H = W * .6, K = W / 900, GAP = lite ? 6 : 5;
  const stack = Array.from({ length: N }, (_, i) => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    c.style.setProperty('--z', i * GAP + 'px'); c.style.setProperty('--d', i * 45 + 'ms'); bed.append(c); return c;
  });
  const top = stack[N - 1], ink = top.getContext('2d');
  let mine = false, drawing = false, visible = false, run = 0, lift, last;

  const pen = () => { ink.lineCap = ink.lineJoin = 'round'; ink.lineWidth = 28 * K; ink.strokeStyle = '#ffb27d'; };
  const clear = () => stack.forEach(c => c.getContext('2d').clearRect(0, 0, W, H));
  const nozzle = (x, y) => { noz.style.transform = `translate3d(${x / 900 * pad.clientWidth}px,${y / 540 * pad.clientHeight}px,0)`; };
  const line = (x, y) => { ink.beginPath(); ink.moveTo(last[0] * K, last[1] * K); ink.lineTo(x * K, y * K); ink.stroke(); last = [x, y]; nozzle(x, y); };
  const flat = () => { clearTimeout(lift); pad.classList.remove('up'); stack.slice(0, -1).forEach(c => c.getContext('2d').clearRect(0, 0, W, H)); };
  // Copy the sketch into every layer, then let the layers rise one after another
  function rise() {
    stack.slice(0, -1).forEach((c, i) => {
      const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(top, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = i % 2 ? '#e58a3c' : '#c56a22'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    });
    pad.classList.add('up');
  }

  const ideas = [
    ['M400 372C400 322 336 292 336 214A114 114 0 0 1 564 214C564 292 500 322 500 372Z', 'M408 414H492', 'M424 452H476'],
    ['M450 430C300 330 262 260 282 190C304 118 404 106 450 190C496 106 596 118 618 190C638 260 600 330 450 430Z'],
    ['M450 90L502 210L632 222L534 308L564 436L450 368L336 436L366 308L268 222L398 210Z'],
    ['M300 440V250L450 120L600 250V440Z', 'M414 440V330H486V440']
  ].map(set => set.map(d => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return p; }));
  // Points along each line are worked out once, not on every frame
  const dots = p => { if (!p.pts) { p.len = p.getTotalLength(); p.pts = []; for (let d = 0; d <= p.len + 8; d += 9) { const q = p.getPointAtLength(Math.min(d, p.len)); p.pts.push([q.x, q.y]); } } return p.pts; };
  const rest = ms => new Promise(r => setTimeout(r, ms));
  async function demo() {
    const id = ++run, on = () => id === run && visible && !mine;
    for (let k = 0; on(); k = (k + 1) % ideas.length) {
      flat(); await rest(500); if (!on()) return; clear(); pen(); pad.classList.add('busy');
      for (const p of ideas[k]) {
        const pts = dots(p), t0 = performance.now(), ms = p.len * (calm ? 0 : 1.25); last = pts[0];
        for (let i = 1; i < pts.length;) {
          await new Promise(requestAnimationFrame); if (!on()) return;
          const to = ms ? Math.min(pts.length, Math.ceil((performance.now() - t0) / ms * pts.length)) : pts.length;
          if (to > i) { ink.beginPath(); ink.moveTo(last[0] * K, last[1] * K); for (; i < to; i++) { last = pts[i]; ink.lineTo(last[0] * K, last[1] * K); } ink.stroke(); nozzle(last[0], last[1]); }
        }
      }
      pad.classList.remove('busy'); rise(); if (calm) return;
      await rest(3600);
    }
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !mine) demo(); else if (!visible && !mine) run++; }, { threshold: .25 }).observe(pad);

  const send = $('padSend'), wipe = $('padClear'), start = $('padStart'), note = $('padNote');
  const at = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 900, (e.clientY - r.top) / r.height * 540]; };
  function begin() {
    if (mine) return; mine = true; run++; flat(); clear(); pad.classList.remove('busy'); pad.classList.add('mine');
    start.hidden = true; wipe.hidden = false;
  }
  start.hidden = !touch; // on touch screens the page must still scroll over the bed, so drawing is switched on first
  start.addEventListener('click', () => { begin(); note.textContent = 'Draw with your finger.'; });
  pad.addEventListener('pointerdown', e => {
    if (e.button || e.target === start || (e.pointerType !== 'mouse' && !mine)) return;
    begin(); flat(); pen(); drawing = true; pad.setPointerCapture(e.pointerId); pad.classList.add('busy'); last = at(e); line(last[0] + .1, last[1]); e.preventDefault();
  });
  pad.addEventListener('pointermove', e => {
    if (drawing) (e.getCoalescedEvents?.() || [e]).concat(e).forEach(q => line(...at(q)));
    else if (mine && e.pointerType === 'mouse') nozzle(...at(e));
  });
  const end = () => {
    if (!drawing) return; drawing = false; pad.classList.remove('busy');
    clearTimeout(lift); lift = setTimeout(rise, 800);
    send.textContent = 'Send my drawing'; note.textContent = 'Keep drawing, or send it to us.';
  };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  wipe.addEventListener('click', () => {
    clearTimeout(lift); flat(); clear(); mine = false; pad.classList.remove('mine'); wipe.hidden = true; start.hidden = !touch;
    send.textContent = 'Start a WhatsApp chat'; note.textContent = ''; if (visible) demo();
  });

  // Phones can hand the picture straight to WhatsApp; elsewhere it is saved to attach by hand
  send.addEventListener('click', e => {
    if (!mine || send.textContent !== 'Send my drawing') return;
    const text = 'Hi Sirpi, I drew an idea on your website. Can you print this?';
    const pic = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = pic.getContext('2d');
    g.fillStyle = '#0a1020'; g.fillRect(0, 0, W, H); g.drawImage(top, 0, 0);
    const raw = atob(pic.toDataURL('image/png').split(',')[1]), file = new File([Uint8Array.from(raw, c => c.charCodeAt(0))], 'my-sirpi-idea.png', { type: 'image/png' });
    if (touch && navigator.canShare?.({ files: [file] })) { e.preventDefault(); navigator.share({ files: [file], text }).catch(() => {}); return; }
    setWa(send, text + ' I will attach the picture here.');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    note.textContent = 'Your drawing is saved as my-sirpi-idea.png. Attach it in the chat.';
  });
}
