/* From chat to doorstep, in 3D pictures on one canvas: messages land on the phone, one flies to the printer, the statue
   prints, gets boxed, rides the truck and ends up in the doorway. One clock drives it all; each step can be pressed. */
{
  // where each picture sits around its own standing point: left, top, width, height
  const AT = {"box":[-69.5,-227.4,138.0,237.0],"bub1":[-47.0,-257.4,101.0,106.0],"bub2":[-71.0,-148.4,95.5,48.5],"bub3":[-18.5,-91.9,72.5,51.0],"cloud":[-127.5,-70.9,264.5,80.5],"door0":[-57.0,-249.4,115.5,237.0],"door1":[-58.0,-249.4,100.5,241.5],"door2":[-58.5,-249.4,76.5,245.0],"door3":[-59.0,-248.9,46.5,247.0],"door4":[-63.5,-248.9,17.0,247.5],"door5":[-93.5,-248.9,41.5,247.5],"door6":[-121.0,-248.9,68.5,245.5],"house":[-180.0,-406.9,388.0,427.5],"oback":[-108.0,-262.4,190.5,266.5],"ofront":[-83.0,-222.4,192.5,232.0],"pback":[-179.0,-424.9,358.0,448.5],"pbar":[-134.0,-59.4,280.5,44.5],"pfront":[-167.5,-325.4,271.5,305.0],"phead":[-27.0,-61.4,54.0,62.0],"phone":[-80.0,-302.9,160.0,309.0],"tape":[-26.5,-226.4,53.0,77.0],"truck":[-185.0,-181.4,378.5,197.0]};
  const cv = $('trip'), g = cv.getContext('2d'), legs = [...$('legs').querySelectorAll('button')];
  const T = 15.4, MARK = [0, 3.6, 7.4, T], W = 1640, H = 540, G = 430, ROAD = 502, PHONE = 190, PRINT = 640, OUT = 1010, HOME = 1400, DOOR = 1384;
  const bits = ['#2142d6', '#f0782a', '#ffb27d', '#1fa35c', '#f2b31b'], cloth = document.createElement('canvas'), b = cloth.getContext('2d');
  // How full each box is, tied to the real moment in the scene: the message landing, the printer's own percentage, the statue left standing
  const FILL = [[.3, 3.6], [4.1, 7], [7.4, 14.05]];
  const SAY = [t => t < 2.6 ? 'Writing' : t < 3.6 ? 'Sending' : 'Sent', t => t < 3.6 ? 'Waiting' : t < 4.1 ? 'Getting ready' : t < 7 ? Math.round((t - 4.1) / 2.9 * 100) + '% printed' : 'Printed',
    t => t < 7.4 ? 'Waiting' : t < 9.6 ? 'Packing' : t < 10.3 ? 'Loading' : t < 11.6 ? 'On the way' : t < 12.8 ? 'Arriving' : t < 14.05 ? 'Unboxing' : 'Delivered'];
  // Each box fills its own way: a chat bubble slides in, print layers stack up, a truck drives across
  const LAY = 14, fill = (e, i, f) => {
    if (i !== 1) { e.style.transform = `translateX(${(f - 1) * 101}%)`; return; }
    const n = Math.ceil(f * LAY), x = f * LAY % 1;
    e.style.transform = `translateY(${(1 - n / LAY) * 101}%)`; e.firstChild.style.transform = `translateX(${(n % 2 ? x : 1 - x) * 86}%)`;
  };
  const cl = v => Math.min(1, Math.max(0, v)), at = (t, a, b) => cl((t - a) / (b - a)), ease = v => v * v * (3 - 2 * v), mix = (a, b, v) => a + (b - a) * v;
  const pop = v => v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.exp(-6 * v) * Math.cos(9 * v) * (1 - v), arc = v => Math.sin(v * Math.PI);
  let pic, k = 1, cam = 0, wide = W, fine = weak ? 1 : lite ? 1.5 : 2, t = calm ? 14.3 : 0, held = false;

  const stand = (x, y, sx = 1, sy = sx, deg = 0, a = 1) => { g.setTransform(k, 0, 0, k, -cam * k, 0); g.translate(x, y); if (deg) g.rotate(deg * Math.PI / 180); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.globalAlpha = a; };
  const put = n => { const [x, y, w, h] = AT[n]; g.drawImage(pic[n], x, y, w, h); };
  const draw = (n, ...where) => { stand(...where); put(n); };
  // the statue, or only its lower part while it prints
  const man = (part = 1) => { const i = pic.man; if (part > 0) g.drawImage(i, 0, i.height * (1 - part), i.width, i.height * part, -38.5, 3 - 206 * part, 77, 206 * part); };

  // Everything that never moves is painted once and reused
  function scenery() {
    cloth.width = Math.round(W * k); cloth.height = Math.round(H * k); b.setTransform(k, 0, 0, k, 0, 0);
    const fill = (c, d) => { b.fillStyle = c; b.fill(new Path2D(d)); };
    fill('#c3d2ff', `M0 372C150 300 320 318 470 356S800 300 960 336s300 40 420 0 190-30 260-10V${H}H0Z`); fill('#eef2ff', `M0 404C260 366 520 400 820 392s560-26 820 4V${H}H0Z`);
    [[48, 402, 96, 0], [372, 398, 74, 1], [420, 408, 104, 0], [866, 400, 84, 0], [1168, 404, 100, 0], [1120, 398, 66, 1], [1618, 410, 92, 0]].forEach(([x, y, h, v]) => b.drawImage(pic['tree' + v], x - h * .37, y - h, h * .74, h));
    b.fillStyle = '#141b30'; b.fillRect(0, 472, W, 68); b.fillStyle = '#f0782a'; b.fillRect(0, 470, W, 4); b.fillStyle = '#d0d3dc'; for (let x = 0; x < W; x += 60) b.fillRect(x, 506, 34, 4);
    [['pback', PRINT, G + 10], ['house', HOME, G + 14]].forEach(([n, x, y]) => b.drawImage(pic[n], x + AT[n][0], y + AT[n][1], AT[n][2], AT[n][3]));
  }
  function fit() {
    const w = cv.clientWidth; if (!w || !pic) return;
    wide = innerWidth <= 860 ? 540 : W; k = Math.min(w * Math.min(devicePixelRatio, fine) / wide, 1.7);
    cv.width = Math.round(wide * k); cv.height = Math.round(H * k); scenery(); frame(t);
  }
  function frame(t) {
    const bye = 1 - ease(at(t, T - .55, T - .05)), a = t / T * Math.PI * 2, go = ease(at(t, 7.4, 8.1)), ride = ease(at(t, 10.3, 11.5));
    // on phones the picture follows the action
    cam = wide === W ? 0 : Math.max(0, Math.min(W - wide, mix(mix(mix(PHONE, PRINT, ease(at(t, 2.6, 3.6))), OUT, ease(at(t, 7.4, 8.2))), DOOR, ride) - wide / 2));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#dbe5ff'; g.fillRect(0, 0, cv.width, cv.height);
    draw('cloud', 330 + Math.sin(a) * 40, 130, .62); draw('cloud', 930 - Math.sin(a) * 30, 96, .42); draw('cloud', 1190 + Math.sin(a + 1) * 26, 176, .5);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(cloth, -Math.round(cam * k), 0);
    const seen = (x, r) => x + r > cam && x - r < cam + wide;
    // chat
    if (seen(PHONE, 130)) {
      const grow = [0, 1, 2].map(i => pop(at(t, .3 + i * .75, .9 + i * .75)) * bye), buzz = [0, 1, 2].reduce((s, i) => s + arc(at(t, .3 + i * .75, .6 + i * .75)), 0), y = G + 12 - buzz * 5, tilt = Math.sin(t * 50) * buzz * 1.3;
      draw('phone', PHONE, y, 1, 1, tilt);
      [[0, -205], [-30, -125], [18, -67]].forEach(([ox, oy], i) => { const v = grow[i]; if (v < .01) return; stand(PHONE + ox * (1 - v), y + oy * (1 - v), v, v, tilt); put('bub' + (i + 1)); if (!i) g.drawImage(pic.man, -13, -238, 21, 56); });
    }
    const m = at(t, 2.6, 3.6), e = ease(m);
    // printing
    const p = at(t, 4.1, 7), bed = G - 42, y = bed - p * 203, run = t > 4.1 && p < 1, up = ease(at(t, 7, 7.4)), top = t < 4.1 ? mix(bed - 236, bed, ease(at(t, 3.5, 4.1))) : mix(y, bed - 236, up), sx = run ? Math.sin(t * 15) * 40 : 0;
    if (seen(PRINT, 190)) {
      stand(PRINT + 41, G + 10, 1, 1, 3); g.fillStyle = '#ffb27d'; g.font = '600 17px "Host Grotesk",sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(p * 100) + '%', 0, 6);
      if (t > 3.6 && t < 7.1) { stand(PRINT, bed, 1, 1, 0, .16); man(); }
      if (t > 4.1 && t < 7.4) { stand(PRINT, bed); man(p); }
    }
    const late = t > 12.8, S = .8, ground = G + 16, step = G + 6;
    if (t >= 7.4 && t < 8.66) { stand(mix(PRINT, OUT, go), mix(bed, ground, go) - arc(go) * 40); man(); }
    // door
    if (seen(HOME, 230)) {
      const d = Math.min(ease(at(t, 12.1, 12.75)), bye);
      if (d > 0) { stand(HOME, G + 14, 1, 1, 0, d * .5); g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(-62, -2); g.lineTo(58, 4); g.lineTo(92, 28); g.lineTo(-108, 28); g.fill(); }
      draw('door' + Math.round(d * 6), HOME, G + 14);
    }
    // the statue comes out of its box and is left standing in the doorway
    const drop = at(t, 11.6, 12.15), size = mix(1, S, ease(drop));
    if (late) {
      const open = at(t, 12.8, 13.05), shed = ease(at(t, 13.7, 14.05)), rise = pop(at(t, 12.95, 13.6)), f = size * (1 + arc(open) * .08), box = n => shed < 1 && draw(n, DOOR, step + shed * 26, f, f * (1 - shed * .9), 0, 1 - shed);
      box('oback'); stand(DOOR, step - 104 * rise * (1 - shed) - 2, S * .98, S * .98, 0, bye); man(); box('ofront');
    }
    if (seen(PRINT, 190)) {
      draw('pbar', PRINT, top - 14);
      if (run) { stand(PRINT + sx * .5, y); g.fillStyle = '#ff7a1f'; g.beginPath(); g.ellipse(0, 0, 30, 4, 0, 0, 7); g.fill(); g.fillStyle = '#ffe0b0'; g.beginPath(); g.ellipse(0, 0, 13, 2.5, 0, 0, 7); g.fill(); }
      draw('phead', PRINT + sx, top + sx * .053); draw('pfront', PRINT, G + 10);
    }
    if (m > 0 && m < 1) { const s = m > .8 ? (1 - m) * 5 : 1 + arc(m) * .35; stand(mix(PHONE + 18, PRINT, e), mix(G - 55, G - 190, e) - arc(e) * 130, s, s, arc(m) * -14); g.translate(-18, 67); put('bub3'); }
    // boxed, loaded, driven and set down
    if (t > 8.2 && !late) {
      const fall = at(t, 8.2, 8.65), hit = arc(at(t, 8.65, 8.95)) * .05, load = at(t, 9.6, 10.15), x = mix(mix(OUT, DOOR - 2, ride), DOOR, drop);
      const by = t < 9.6 ? ground - (1 - fall * fall) * 520 : t < 11.6 ? mix(ground, ROAD - 60, load) - arc(load) * 95 - (ride > 0 && ride < 1 ? Math.abs(Math.sin(t * 16)) * 2.5 : 0) : mix(ROAD - 60, step, drop) - arc(drop) * 90;
      stand(x, by, size * (1 + hit), size * (1 - hit)); put('box'); g.globalAlpha = at(t, 8.95, 9.25); put('tape');
    }
    if (t > 7.3 && t < 13.7) {
      const come = 1 - (1 - at(t, 7.3, 9.4)) ** 2, leave = at(t, 12.3, 13.7) ** 2, tx = mix(mix(-260, OUT + 60, come), DOOR + 58, ride) + leave * 620, rolling = (come > 0 && come < .97) || (ride > 0 && ride < 1) || leave > 0;
      if (seen(tx, 200)) { stand(tx, ROAD + (rolling ? Math.abs(Math.sin(t * 16)) * -2.5 : 0) + arc(at(t, 10.1, 10.35)) * 5, 1, 1, 0, .3); g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, 14, 180, 11, 0, 0, 7); g.fill(); g.globalAlpha = 1; put('truck'); }
    }
    const c = at(t, 13, 14.6);
    if (c > 0 && c < 1) for (let i = 0; i < 22; i++) { const q = (i * 137.5 % 100) / 100 - .5, s = c * 1.6; stand(DOOR + q * 330 * s, step - 190 - (190 + i % 5 * 34) * s + 250 * s * s, 1, 1, i * 40 + s * 420, cl((1 - c) * 3)); g.fillStyle = bits[i % 5]; g.fillRect(-5, -3, i % 3 ? 10 : 16, 6); }
    legs.forEach((l, i) => {
      const f = at(t, ...FILL[i]).toFixed(3), say = SAY[i](t), on = t >= MARK[i] && t < MARK[i + 1];
      if (l.f !== f) { l.f = f; fill(l.firstChild, i, +f); l.firstChild.classList.toggle('off', !+f); l.classList.toggle('full', f >= 1); }
      if (l.say !== say) l.children[2].textContent = l.say = say;
      if (l.on !== on) { l.on = on; l.classList.toggle('on', on); if (on) $('legSay').textContent = l.lastChild.textContent; }
    });
  }
  window.tripAt = v => { held = true; frame(v); };
  legs.forEach((l, i) => l.addEventListener('click', () => { t = calm ? [2.4, 6.9, 14.3][i] : MARK[i]; if (pic) frame(t); }));
  // Pictures are fetched only when the section is close
  near(cv, async () => {
    pic = await sprites({ man: 'assets/town/statue-0.webp', tree0: 'assets/town/tree-0.webp', tree1: 'assets/town/tree-1.webp', ...Object.fromEntries(Object.keys(AT).map(n => [n, `assets/trip/${n}.webp`])) });
    fit(); new ResizeObserver(fit).observe(cv);
    if (!calm) animate(cv, dt => { if (held) return; t = (t + dt / 1000) % T; frame(t); }, () => { if (fine > 1) { fine = Math.max(1, fine - .5); fit(); } });
  });
}
