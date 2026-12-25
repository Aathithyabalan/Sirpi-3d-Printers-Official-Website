/* Hot Wheels rack in real 3D. The 3D library is only fetched when this maker is opened.
   If the browser cannot do WebGL, rack-lite.js draws the same rack without it (add ?rack=lite to see that one). */
{
  let cv = $('rack');
  const view = $('garage'), panel = view.closest('[data-panel]');
  const outlines = {
    Skyline: (c, n, max) => Math.max(1, Math.round(max * [.6, .75, 1, .85, .55, .9, .65, .8][c % 8])),
    Straight: (c, n, max) => max,
    Steps: (c, n, max) => Math.max(1, Math.round(max * (c + 1) / n))
  };
  const tones = [['Black', '#20263a'], ['Blue', '#2142d6'], ['White', '#f3f4f7'], ['Orange', '#ee7a2c']];
  const paints = ['#d3202a', '#f2b31b', '#1f55d8', '#f06a1d', '#f4f5f7', '#16945f', '#7a2fd0', '#15b5cf'];
  let cell = 'Arches', outline = 'Skyline', tone = tones[0], scene3d = null, cur = null;
  const cars = new Map([['0-1', 0], ['0-3', 7], ['1-0', 1], ['1-2', 4], ['2-1', 2], ['2-4', 3], ['3-0', 5], ['3-3', 0], ['4-1', 1], ['4-2', 6]]); // slot -> paint
  const slots = () => {
    const cols = +$('rCols').value, rows = +$('rRows').value, list = [];
    for (let c = 0; c < cols; c++) for (let r = 0, h = outlines[outline](c, cols, rows); r < h; r++) list.push({ c, r, key: `${c}-${r}` });
    return list;
  };
  function words() {
    const cols = +$('rCols').value, rows = +$('rRows').value, list = slots(), parked = list.filter(s => cars.has(s.key)).length;
    $('oCols').textContent = cols; $('oRows').textContent = rows + ' slots';
    $('rCount').textContent = `Holds ${list.length} cars. ${parked} parked.`;
    setWa($('rOrder'), `Hi Sirpi, I would like a Hot Wheels rack.\nSlot shape: ${cell}\nColour: ${tone[0]}\nColumns: ${cols}\nTallest column: ${rows} slots\nOutline: ${outline}\nHolds: ${list.length} cars`);
  }
  const refresh = () => { words(); scene3d?.layout(); };
  const toggle = key => { cars.has(key) ? cars.delete(key) : cars.set(key, Math.floor(Math.random() * paints.length)); words(); scene3d?.park(); };

  const opts = (el, names, pick) => {
    el.innerHTML = names.map((n, i) => `<button type="button" aria-pressed="${!i}">${n}</button>`).join('');
    el.addEventListener('click', e => { if (e.target.matches('button')) { choose(el, e.target); pick(e.target.textContent); refresh(); } });
  };
  opts($('rCell'), ['Arches', 'Tubes', 'Honeycomb'], n => cell = n);
  opts($('rShape'), Object.keys(outlines), n => outline = n);
  $('rTone').innerHTML = tones.map((t, i) => `<button type="button" aria-label="${t[0]}" title="${t[0]}" aria-pressed="${!i}" data-i="${i}" style="background:${t[1]}"></button>`).join('');
  $('rTone').addEventListener('click', e => { const i = e.target.dataset.i; if (i) { choose($('rTone'), e.target); tone = tones[i]; words(); scene3d?.tint(); } });
  ['rCols', 'rRows'].forEach(id => $(id).addEventListener('input', refresh));
  $('rFill').addEventListener('click', () => { const l = slots(), full = l.every(s => cars.has(s.key)); l.forEach((s, i) => full ? cars.delete(s.key) : cars.has(s.key) || cars.set(s.key, (s.c * 3 + s.r * 5 + i) % paints.length)); words(); scene3d?.park(); });
  // Reset and Undo in the maker: the parked cars go back too
  const asBuilt = [...cars], refill = l => { cars.clear(); l.forEach(([k, v]) => cars.set(k, v)); words(); scene3d?.park(); };
  panel.addEventListener('restart', e => { e.detail.cars = [...cars]; refill(asBuilt); });
  panel.addEventListener('restore', e => refill(e.detail.cars));
  words(); store.then(words, () => {});

  async function start() {
    const T = await import('./vendor/three.module.min.js');
    const W = 2.5, H = 1.26, D = 1.25, V = (x, y, z) => new T.Vector3(x, y, z);
    let gl; // some computers refuse the smooth-edged version but allow the plain one
    try { gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { fresh(); gl = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: true }); }
    let lost = false; cv.addEventListener('webglcontextlost', () => { if (!lost) { lost = true; scene3d = null; plain(); } });
    gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.6 : 2)); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 200), rig = new T.Group(); scene.add(rig);

    // A small light studio, so the paint has something to reflect
    { const room = new T.Scene(), box = (c, i, s, p) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); room.add(m); };
      box('#8fa2d8', .55, [30, 30, 30], [0, 0, 0]); box('#ffffff', 9, [9, .2, 5], [0, 9, 3]); box('#ffffff', 5, [.2, 7, 4], [-10, 2, 5]); box('#ffe2c8', 4, [.2, 5, 4], [10, 1, 6]);
      const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .03).texture; scene.environmentIntensity = .75; pm.dispose(); }
    const sun = new T.DirectionalLight('#fff4e6', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 4; scene.add(sun, sun.target);

    // Join several shapes into one, so each part of every car is a single draw
    const join = list => { const pos = [], nor = []; list.forEach(g => { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return o; };
    const slab = (shape, depth, bevel, seg = 3) => new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 14 }).translate(0, 0, -(depth - bevel * 2) / 2);
    const path = f => { const s = new T.Shape(); f(s); return s; };
    const lower = top => path(s => { s.moveTo(-.95, .15); s.lineTo(-.8, .15); s.absarc(-.6, .15, .2, Math.PI, 0, true); s.lineTo(.4, .15); s.absarc(.6, .15, .2, Math.PI, 0, true); s.lineTo(.95, .15); top(s); s.closePath(); });
    const kinds = [
      { // low sports car
        body: join([slab(lower(s => { s.quadraticCurveTo(1.0, .34, .93, .43); s.lineTo(.6, .46); s.lineTo(-.3, .43); s.quadraticCurveTo(-.8, .38, -.97, .25); }), .84, .05),
          slab(path(s => { s.moveTo(-.12, .585); s.quadraticCurveTo(.1, .65, .34, .6); s.lineTo(.36, .63); s.quadraticCurveTo(.1, .69, -.14, .615); s.closePath(); }), .6, .012),
          new T.BoxGeometry(.16, .025, .8).translate(.88, .57, 0), new T.BoxGeometry(.05, .13, .04).translate(.87, .5, .28), new T.BoxGeometry(.05, .13, .04).translate(.87, .5, -.28)]),
        glass: slab(path(s => { s.moveTo(-.42, .4); s.quadraticCurveTo(-.2, .6, -.05, .615); s.quadraticCurveTo(.15, .66, .36, .605); s.lineTo(.72, .43); s.closePath(); }), .66, .05) },
      { // tall off-roader
        body: join([slab(lower(s => { s.lineTo(.96, .5); s.lineTo(-.4, .5); s.lineTo(-.9, .46); s.quadraticCurveTo(-.97, .4, -.96, .25); }), .84, .045),
          slab(path(s => { s.moveTo(-.27, .76); s.lineTo(.87, .77); s.lineTo(.87, .83); s.lineTo(-.24, .82); s.closePath(); }), .72, .02), new T.CylinderGeometry(.15, .15, .1, 20).rotateZ(Math.PI / 2).translate(1.0, .48, 0)]),
        glass: slab(path(s => { s.moveTo(-.42, .47); s.lineTo(-.24, .77); s.lineTo(.84, .78); s.lineTo(.88, .47); s.closePath(); }), .7, .04) }
    ];
    const wheel = (r, w, off) => join([-.6, .6].flatMap(x => [-1, 1].map(z => new T.CylinderGeometry(r, r, w, 22).rotateX(Math.PI / 2).translate(x, .16, z * off))));
    const extras = { tyre: [wheel(.16, .17, .35), new T.MeshStandardMaterial({ color: '#15171d', roughness: .75 })], hub: [wheel(.092, .02, .44), new T.MeshStandardMaterial({ color: '#e8ebf2', metalness: .9, roughness: .22 })],
      lamp: [join([-1, 1].map(z => new T.BoxGeometry(.05, .07, .17).translate(-.925, .315, z * .27))), new T.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff2c4', emissiveIntensity: .9 })],
      tail: [join([-1, 1].map(z => new T.BoxGeometry(.03, .06, .2).translate(.955, .36, z * .27))), new T.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#d00000', emissiveIntensity: .7 })] };
    const MAX = 72, inst = (g, m, cast = true) => { const o = new T.InstancedMesh(g, m, MAX); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; rig.add(o); return o; };
    const paint = new T.MeshPhysicalMaterial({ roughness: .32, metalness: .12, clearcoat: 1, clearcoatRoughness: .08 }), glassM = new T.MeshPhysicalMaterial({ color: '#141b2c', roughness: .08, metalness: .3, clearcoat: 1 });
    const bodies = kinds.map(k => inst(k.body, paint)), glasses = kinds.map(k => inst(k.glass, glassM)), bits = Object.values(extras).map(e => inst(e[0], e[1]));

    // Slot shapes: outer edge, hole, and how the columns fit together
    const oval = (s, w, h) => { const r = h / 2, x = w / 2 - r; s.moveTo(-x, -r); s.lineTo(x, -r); s.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-x, r); s.absarc(-x, 0, r, Math.PI / 2, Math.PI * 1.5, false); };
    const hex = (s, w, h) => { const x = w / 2, k = h * .42; s.moveTo(-x, 0); s.lineTo(-x + k, -h / 2); s.lineTo(x - k, -h / 2); s.lineTo(x, 0); s.lineTo(x - k, h / 2); s.lineTo(-x + k, h / 2); s.closePath(); };
    const arch = (s, w, h) => { const x = w / 2, y = h / 2, r = Math.min(.62, h * .56); s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r * 1.25, y); s.lineTo(-x + r * 1.25, y); s.quadraticCurveTo(-x, y, -x, y - r); s.closePath(); };
    const rect = (s, w, h) => { s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath(); };
    const forms = { Arches: { out: rect, hole: arch, w: W, h: H, px: W, floor: -H / 2 + .07 }, Tubes: { out: oval, hole: oval, w: W + .32, h: H + .1, px: W + .27, floor: -H / 2 + .02 }, Honeycomb: { out: hex, hole: hex, w: W + .75, h: H + .1, px: W + .75 - (H + .1) * .42, floor: -H / 2 + .02, shift: true } };
    const shell = new T.MeshStandardMaterial({ roughness: .55, metalness: .05 }), backM = new T.MeshStandardMaterial({ roughness: .8 });
    let rings, backs, list = [], live = new Map(), box = { w: 1, h: 1 };
    const hit = inst(new T.BoxGeometry(W, H, D), new T.MeshBasicMaterial({ visible: false }), false); hit.receiveShadow = false;
    const wall = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ opacity: .2 })); wall.position.z = -D / 2 - .12; wall.receiveShadow = true; scene.add(wall);

    const m4 = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Euler(), col = new T.Color();
    const spot = s => { const f = forms[cell]; return [s.c * f.px, s.r * f.h + (f.shift && s.c % 2 ? f.h / 2 : 0)]; };
    function tint() {
      const t = new T.Color(tone[1]); shell.color.copy(t); backM.color.copy(t).lerp(new T.Color(tone[0] === 'White' ? '#c9d2ea' : '#ffffff'), tone[0] === 'Black' ? .22 : .3); dirty = true;
    }
    function layout() {
      const f = forms[cell];
      [rings, backs].forEach(o => { if (o) { rig.remove(o); o.geometry.dispose(); o.dispose(); } });
      const shape = path(s => f.out(s, f.w, f.h)), hole = new T.Path(); f.hole(hole, f.w - .15, f.h - .15); shape.holes.push(hole);
      const ring = new T.ExtrudeGeometry(shape, { depth: D - .04, bevelEnabled: true, bevelSize: .018, bevelThickness: .02, bevelOffset: -.018, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, -D / 2 + .02);
      rings = inst(ring, shell); backs = inst(slab(path(s => f.out(s, f.w - .02, f.h - .02)), .05, 0).translate(0, 0, -D / 2), backM);
      list = slots(); rings.count = backs.count = hit.count = list.length;
      let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9;
      list.forEach((s, i) => { [s.x, s.y] = spot(s); m4.makeTranslation(s.x, s.y, 0); rings.setMatrixAt(i, m4); backs.setMatrixAt(i, m4); hit.setMatrixAt(i, m4); backs.setColorAt(i, col.set('#ffffff')); x0 = Math.min(x0, s.x - f.w / 2); x1 = Math.max(x1, s.x + f.w / 2); y0 = Math.min(y0, s.y - f.h / 2); y1 = Math.max(y1, s.y + f.h / 2); });
      hit.instanceMatrix.needsUpdate = true; hit.computeBoundingSphere();
      box = { w: x1 - x0, h: y1 - y0 }; rig.children.forEach(o => o.position.set(-(x0 + x1) / 2, -(y0 + y1) / 2, 0));
      const R = Math.max(box.w, box.h) * .75 + 2; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 5 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(-R * .55, R * .95, R * 1.5);
      tint(); park(true); frameUp();
    }
    // Cars glide in from the front and settle; leaving is the same in reverse
    function park(now) {
      const want = new Set(list.filter(s => cars.has(s.key)).map(s => s.key));
      want.forEach(k => { const o = live.get(k); if (!o) live.set(k, { v: now || calm ? 1 : 0, to: 1, paint: cars.get(k) }); else { o.to = 1; o.paint = cars.get(k); } });
      live.forEach((o, k) => { if (!want.has(k)) { if (now || calm || !list.some(s => s.key === k)) live.delete(k); else o.to = 0; } });
      moving = true;
    }
    function drawCars(dt) {
      const f = forms[cell], n = kinds.map(() => 0); let i = 0, busy = false;
      const at = new Map(list.map(s => [s.key, s]));
      live.forEach((o, k) => {
        if (o.v !== o.to) { o.v = o.to > o.v ? Math.min(1, o.v + dt / 620) : Math.max(0, o.v - dt / 380); busy = true; if (o.v === 0) { live.delete(k); return; } }
        const s = at.get(k); if (!s || i >= MAX) return;
        const e = 1 - (1 - o.v) ** 3, kind = (s.c * 2 + s.r) % 3 === 1 ? 1 : 0, hop = Math.sin(Math.min(1, o.v) * Math.PI) * .16;
        q.setFromEuler(e3.set(0, (1 - e) * 1.1 + ((s.c * 7 + s.r * 3) % 5 - 2) * .035, 0));
        const z = kind ? .96 : 1.06, sc = z * (.6 + .4 * Math.min(1, o.v * 3));
        m4.compose(V(s.x, s.y + f.floor + hop, .02 + (1 - e) * 4.2), q, V(sc, sc, sc));
        bodies[kind].setMatrixAt(n[kind], m4); bodies[kind].setColorAt(n[kind], col.set(paints[o.paint])); glasses[kind].setMatrixAt(n[kind], m4); n[kind]++;
        bits.forEach(b => b.setMatrixAt(i, m4)); i++;
      });
      kinds.forEach((_, k) => { bodies[k].count = glasses[k].count = n[k]; bodies[k].instanceMatrix.needsUpdate = glasses[k].instanceMatrix.needsUpdate = true; if (bodies[k].instanceColor) bodies[k].instanceColor.needsUpdate = true; });
      bits.forEach(b => { b.count = i; b.instanceMatrix.needsUpdate = true; });
      gl.shadowMap.needsUpdate = true; dirty = true; return busy;
    }

    let yaw = -.42, pitch = .16, vy = 0, dist = 20, moving = true, dirty = true, seen = false, id = 0, last = 0, drag = null, hot = -1;
    function frameUp() {
      const w = view.clientWidth, h = view.clientHeight; if (!w || !h || lost) return;
      gl.setSize(w, h, false); cam.aspect = w / h;
      const t = Math.tan(cam.fov * Math.PI / 360); dist = Math.max((box.h + 1.5) / 2 / t, (box.w * .96 + 2) / 2 / t / cam.aspect) + D; cam.updateProjectionMatrix(); dirty = true;
    }
    const glow = i => { if (i === hot) return; if (hot >= 0 && hot < list.length) backs.setColorAt(hot, col.set('#ffffff')); hot = i; if (i >= 0) backs.setColorAt(i, col.set('#ffb27d').multiplyScalar(2.2)); backs.instanceColor.needsUpdate = true; dirty = true; };
    function tick(t) {
      id = 0; if (!seen || lost) return; const dt = Math.min(50, t - last || 16); last = t;
      if (moving) moving = drawCars(dt);
      if (!drag && Math.abs(vy) > .0002) { yaw += vy; vy *= .92; dirty = true; }
      yaw = Math.max(-1.05, Math.min(1.05, yaw));
      const sway = drag || calm || hot >= 0 ? 0 : 1; swing += (sway - swing) * .04; if (swing > .01) dirty = true;
      if (dirty) { const y = yaw + Math.sin(t / 2100) * .13 * swing; cam.position.set(Math.sin(y) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(y) * Math.cos(pitch) * dist); cam.lookAt(0, 0, 0); dirty = false; gl.render(scene, cam); }
      id = requestAnimationFrame(tick);
    }
    let swing = 0;
    const ray = new T.Raycaster(), pick = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); hit.material.visible = true; const h = ray.intersectObject(hit)[0]; hit.material.visible = false; return h ? h.instanceId : -1; };
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; vy = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!drag) { if (e.pointerType === 'mouse') { const i = pick(e); glow(i); cv.style.cursor = i >= 0 ? 'pointer' : 'grab'; } return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m < 6) return;
      vy = -dx * .006; yaw += vy; if (e.pointerType === 'mouse') pitch = Math.max(-.25, Math.min(.7, pitch + dy * .004)); drag.x = e.clientX; drag.y = e.clientY; dirty = true;
    });
    cv.addEventListener('pointerup', e => { const d = drag; drag = null; if (d && d.m < 6) { const i = pick(e); if (i >= 0) toggle(list[i].key); } });
    cv.addEventListener('pointercancel', () => drag = null); cv.addEventListener('pointerleave', () => glow(-1));
    cv.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], go = e.key === 'Enter' || e.key === ' ';
      if (!d && !go) return; e.preventDefault(); cur = list.find(s => s.key === cur?.key) || list[0];
      if (d) { const c = Math.max(0, Math.min(list.at(-1).c, cur.c + d[0])), col = list.filter(s => s.c === c); cur = col[Math.max(0, Math.min(col.length - 1, cur.r + d[1]))]; } else toggle(cur.key);
      glow(list.indexOf(cur)); $('rCount').textContent = `Column ${cur.c + 1}, slot ${cur.r + 1}, ${cars.has(cur.key) ? 'car parked' : 'empty'}.`;
    });
    cv.addEventListener('blur', () => glow(-1));
    scene3d = { layout: () => { hot = -1; layout(); }, park: () => park(), tint: () => tint() };
    layout(); new ResizeObserver(frameUp).observe(view);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !id) { last = performance.now(); id = requestAnimationFrame(tick); } }).observe(view);
    view.classList.add('ready');
  }
  // A canvas that failed once cannot be reused, so put a new one in its place
  const fresh = () => { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; };
  async function plain() {
    fresh();
    try {
      const { start: draw } = await import('./rack-lite.js');
      scene3d = await draw({ view, cv, slots, cars, paints, toggle, lite, calm, count: $('rCount'), state: { get cell() { return cell; }, get tone() { return tone; } } });
    } catch (e) { console.error(e); view.classList.add('flat'); }
    if (tries++ < 6) setTimeout(again, 2500);
  }
  // The full 3D version comes back by itself as soon as the browser allows WebGL again
  let tries = 0;
  async function again() {
    if (asked === 'lite') return;
    const test = document.createElement('canvas').getContext('webgl2');
    if (!test || test.isContextLost()) { if (tries++ < 40) setTimeout(again, 4000); return; }
    test.getExtension('WEBGL_lose_context')?.loseContext();
    const old = scene3d; old?.stop?.(); fresh();
    try { await start(); view.classList.remove('flat'); } catch (e) { console.warn(e); tries = 99; plain(); }
  }
  const asked = new URLSearchParams(location.search).get('rack');
  let begun = false;
  const begin = () => {
    if (begun || panel.hidden) return; begun = true;
    if (asked === 'lite') plain(); else start().catch(e => { console.warn('No WebGL here, using the plain 3D rack.', e); plain(); });
  };
  new MutationObserver(begin).observe(panel, { attributes: true, attributeFilter: ['hidden'] }); begin();
}
