/* Journeyman: one wall in 3D, built to real sizes. Used by genome.html (and rendered for the home page picture).
   Units are feet. x runs along the wall (0 to 12), y is up (0 to 8), z comes out of the wall toward you.
   The finished drywall face is z = 0; studs sit from 0.5 in to 4 in behind it.
   JMWall3D(el, ITEMS, TR, opts) -> {draw(state), onPick(fn), shot()}  state = {day, on, mode, tapAt, hits, see} */
(function(root){
'use strict';
const IN = 1/12;
function JMWall3D(el, ITEMS, TR, opts){
  opts = opts || {};
  const T = root.THREE;
  const cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:crosshair'; el.appendChild(cv);
  const R = new T.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true});
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(); S.background = new T.Color(0x2b2f34);
  try{ const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; }catch(e){}
  const cam = new T.PerspectiveCamera(34, 16/10, .05, 200);
  S.add(new T.HemisphereLight(0xfff8ee, 0x6b6156, .35));
  const sun = new T.DirectionalLight(0xfff2dd, .75); sun.position.set(2, 12, 9); sun.target.position.set(6, 3, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left:-9, right:9, top:9, bottom:-9, near:1, far:40}); sun.shadow.bias = -.0006; sun.shadow.radius = 3; S.add(sun, sun.target);

  // ---------- textures drawn in code ----------
  function tex(w, h, draw, rep){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; if(rep) t.repeat.set(rep[0], rep[1]); return t; }
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pine = tex(128, 1024, (g, w, h) => { g.fillStyle = '#dcbf8f'; g.fillRect(0, 0, w, h);
    for(let i = 0; i < 70; i++){ const x = rnd() * w, a = .05 + rnd() * .12; g.strokeStyle = `rgba(150,105,55,${a})`; g.lineWidth = .6 + rnd() * 2.2; g.beginPath(); g.moveTo(x, 0);
      for(let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y / (90 + rnd() * 60) + i) * 4, y); g.stroke(); }
    for(let k = 0; k < 2; k++){ const x = 20 + rnd() * 88, y = rnd() * h; const gr = g.createRadialGradient(x, y, 1, x, y, 9); gr.addColorStop(0, 'rgba(95,58,22,.85)'); gr.addColorStop(1, 'rgba(150,100,50,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 7, 11, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(40,40,120,.55)'; g.font = 'bold 13px sans-serif'; g.save(); g.translate(64, h * .42); g.rotate(-Math.PI / 2); g.fillText('SPF  No.2  KD-HT', -50, 4); g.restore(); });
  const paper = tex(512, 512, (g, w, h) => { g.fillStyle = '#efebe3'; g.fillRect(0, 0, w, h); const d = g.getImageData(0, 0, w, h);
    for(let i = 0; i < d.data.length; i += 4){ const n = (rnd() - .5) * 9; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); }, [3, 2]);
  const osb = tex(512, 512, (g, w, h) => { g.fillStyle = '#9c8463'; g.fillRect(0, 0, w, h);
    for(let i = 0; i < 900; i++){ g.fillStyle = `hsl(${30 + rnd() * 8},${18 + rnd() * 14}%,${36 + rnd() * 14}%)`; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 6.3); g.fillRect(-14, -4, 28 + rnd() * 20, 7 + rnd() * 6); g.restore(); } }, [3, 2]);
  const oak = tex(1024, 256, (g, w, h) => { for(let r = 0; r < 4; r++){ g.fillStyle = `hsl(32,${38 + r * 3}%,${52 - r * 3}%)`; g.fillRect(0, r * 64, w, 64);
      for(let i = 0; i < 30; i++){ g.strokeStyle = `rgba(90,55,25,${.06 + rnd() * .1})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const y = r * 64 + rnd() * 64; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 8 - 4, w * .6, y + rnd() * 8 - 4, w, y); g.stroke(); }
      g.fillStyle = 'rgba(40,25,10,.5)'; g.fillRect(0, r * 64, w, 2); g.fillRect(rnd() * w, r * 64, 2, 64); } }, [2, 4]);
  const batt = tex(256, 256, (g, w, h) => { g.fillStyle = '#f1c27a'; g.fillRect(0, 0, w, h);
    for(let i = 0; i < 1600; i++){ g.strokeStyle = `rgba(${200 + rnd() * 55},${150 + rnd() * 60},${90 + rnd() * 50},.5)`; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 20 - 10, y + rnd() * 20 - 10, x + rnd() * 30 - 15, y + rnd() * 30 - 15); g.stroke(); } }, [1, 4]);

  const mats = {};
  const M = (k, o) => mats[k] || (mats[k] = new T.MeshPhysicalMaterial(Object.assign({roughness:.6, metalness:0, envMapIntensity:.5}, o)));
  const mPine = () => M('pine', {map:pine, roughness:.75});
  const pvc = () => M('pvc', {color:0xf3f3ef, roughness:.35, clearcoat:.4});
  const pexR = () => M('pexR', {color:0xc8321f, roughness:.35, clearcoat:.5});
  const pexB = () => M('pexB', {color:0x1f5fbf, roughness:.35, clearcoat:.5});
  const nmY = () => M('nmY', {color:0xe9b827, roughness:.5});
  const nmW = () => M('nmW', {color:0xf0eee6, roughness:.5});
  const cat6 = () => M('cat6', {color:0x2f6fd8, roughness:.45});
  const boxBlue = () => M('boxBlue', {color:0x2f63c8, roughness:.4, clearcoat:.3});
  const steel = () => M('steel', {color:0xb8bec4, roughness:.3, metalness:.9});
  const chrome = () => M('chrome', {color:0xe6e9ec, roughness:.08, metalness:1});
  const galv = () => M('galv', {color:0xa9b0b6, roughness:.38, metalness:.85});
  const devW = () => M('devW', {color:0xf7f6f2, roughness:.35, clearcoat:.4});

  const W = 12, H = 8, groups = {};       // one group per item, keyed by index
  const scene = new T.Group(); S.add(scene);
  function add(g, mesh){ mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; }
  function bx(g, x0, x1, y0, y1, z0, z1, m){ const geo = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); const me = new T.Mesh(geo, m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return add(g, me); }
  function tube(g, pts, r, m, z){ const v = pts.map(p => new T.Vector3(p[0], p[1], z));
    for(let i = 1; i < v.length; i++){ const a = v[i - 1], b = v[i], len = a.distanceTo(b); const c = new T.Mesh(new T.CylinderGeometry(r, r, len, 20), m);
      c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); add(g, c);
      if(i < v.length - 1){ const s = new T.Mesh(new T.SphereGeometry(r, 20, 12), m); s.position.copy(b); add(g, s); } } }
  const zMid = -(0.5 + 1.75) * IN;          // middle of the stud bay
  const WIN = {x0:7.4, x1:10.0, y0:4.6, y1:6.6};

  // ---------- room: floor, back sheathing, window ----------
  const room = new T.Group(); scene.add(room);
  const fl = new T.Mesh(new T.PlaneGeometry(W + 6, 8), M('oak', {map:oak, roughness:.45, clearcoat:.25})); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, 3.5); fl.receiveShadow = true; room.add(fl);
  const sheath = new T.Group(); room.add(sheath);
  const shM = M('osb', {map:osb, roughness:.85});
  bx(sheath, 0, W, 0, WIN.y0, -4.5 * IN, -4 * IN, shM); bx(sheath, 0, W, WIN.y1, H, -4.5 * IN, -4 * IN, shM);
  bx(sheath, 0, WIN.x0, WIN.y0, WIN.y1, -4.5 * IN, -4 * IN, shM); bx(sheath, WIN.x1, W, WIN.y0, WIN.y1, -4.5 * IN, -4 * IN, shM);
  const winG = new T.Group(); room.add(winG); const vin = M('vinyl', {color:0xf4f4f0, roughness:.4});
  bx(winG, WIN.x0, WIN.x1, WIN.y0, WIN.y0 + .18, -4.6 * IN, -1 * IN, vin); bx(winG, WIN.x0, WIN.x1, WIN.y1 - .18, WIN.y1, -4.6 * IN, -1 * IN, vin);
  bx(winG, WIN.x0, WIN.x0 + .18, WIN.y0, WIN.y1, -4.6 * IN, -1 * IN, vin); bx(winG, WIN.x1 - .18, WIN.x1, WIN.y0, WIN.y1, -4.6 * IN, -1 * IN, vin);
  bx(winG, (WIN.x0 + WIN.x1) / 2 - .06, (WIN.x0 + WIN.x1) / 2 + .06, WIN.y0, WIN.y1, -4.4 * IN, -1.5 * IN, vin);
  const sky = new T.Mesh(new T.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), new T.MeshBasicMaterial({map:tex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fbfe8'); gr.addColorStop(.75, '#d6e8f4'); gr.addColorStop(1, '#7c9a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#6f8f5c'; for(let i = 0; i < 9; i++){ g.beginPath(); g.arc(rnd() * w, h * .82, 18 + rnd() * 26, 0, 7); g.fill(); } })}));
  sky.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, -4.55 * IN); room.add(sky);
  const glassM = new T.MeshPhysicalMaterial({color:0xdfefff, roughness:.02, transmission:0, transparent:true, opacity:.18, clearcoat:1}); const gl = new T.Mesh(new T.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), glassM); gl.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, -2.5 * IN); room.add(gl);

  // ---------- each item, built to size ----------
  ITEMS.forEach((it, i) => {
    const g = new T.Group(); g.userData.i = i; groups[i] = g; scene.add(g);
    if(it.k === 'stud'){ const x0 = it.x, x1 = it.x + 1.5 * IN, inWin = x1 > WIN.x0 && x0 < WIN.x1;
      if(inWin){ bx(g, x0, x1, 1.5 * IN, WIN.y0 - 1.5 * IN, -4 * IN, -.5 * IN, mPine()); bx(g, x0, x1, 7.6, H - 3 * IN, -4 * IN, -.5 * IN, mPine()); }
      else bx(g, x0, x1, 1.5 * IN, H - 3 * IN, -4 * IN, -.5 * IN, mPine()); }
    if(it.k === 'plate' && it.t === 'frame'){ if(it.y < 1) bx(g, 0, W, 0, 1.5 * IN, -4 * IN, -.5 * IN, mPine()); else { bx(g, 0, W, H - 3 * IN, H - 1.5 * IN, -4 * IN, -.5 * IN, mPine()); bx(g, 0, W, H - 1.5 * IN, H, -4 * IN, -.5 * IN, mPine()); } }
    if(it.k === 'header'){ bx(g, WIN.x0 - 1.5 * IN, WIN.x1 + 1.5 * IN, WIN.y1 + .02, WIN.y1 + .02 + 9.25 * IN, -4 * IN, -2.25 * IN, mPine()); bx(g, WIN.x0 - 1.5 * IN, WIN.x1 + 1.5 * IN, WIN.y1 + .02, WIN.y1 + .02 + 9.25 * IN, -2.25 * IN, -.5 * IN, mPine());
      bx(g, WIN.x0 - 1.5 * IN, WIN.x1 + 1.5 * IN, WIN.y0 - 1.5 * IN, WIN.y0, -4 * IN, -.5 * IN, mPine());
      bx(g, WIN.x0 - 1.5 * IN, WIN.x0, 1.5 * IN, WIN.y1 + .02, -4 * IN, -.5 * IN, mPine()); bx(g, WIN.x1, WIN.x1 + 1.5 * IN, 1.5 * IN, WIN.y1 + .02, -4 * IN, -.5 * IN, mPine()); }
    if(it.k === 'block') bx(g, it.x1 + 1.5 * IN, it.x2, it.y - .75 * IN, it.y + .75 * IN, -4 * IN, -.5 * IN, mPine());
    if(it.k === 'pipe'){ const big = it.w >= 20, mid = it.w >= 12; const r = (big ? 2.375 : mid ? 1.9 : .625) / 2 * IN; const m = big || mid ? pvc() : (it.col ? pexR() : pexB());
      tube(g, it.pts, r, m, zMid); if(big){ const p = it.pts[1]; const y = p[1]; tube(g, [[p[0], y], [p[0], y]], r, m, zMid);
        const san = new T.Mesh(new T.CylinderGeometry(r, r, 2.6 * IN, 20), m); san.rotation.x = Math.PI / 2; san.position.set(p[0], y - .1, zMid + 1.4 * IN); add(g, san);
        const cap = new T.Mesh(new T.CylinderGeometry(r * 1.15, r * 1.15, .6 * IN, 20), M('cap', {color:0xd9d9d4, roughness:.5})); cap.rotation.x = Math.PI / 2; cap.position.set(p[0], y - .1, 1.0 * IN); add(g, cap); }
      if(!big && !mid){ const top = it.pts[it.pts.length - 1]; const el = new T.Mesh(new T.CylinderGeometry(r, r, 3.4 * IN, 16), m); el.rotation.x = Math.PI / 2; el.position.set(top[0], top[1], zMid + 1.7 * IN); add(g, el);
        const v = new T.Group(); const body = new T.Mesh(new T.CylinderGeometry(.42 * IN, .42 * IN, 1.4 * IN, 20), chrome()); body.rotation.x = Math.PI / 2; body.position.z = .7 * IN; v.add(body);
        const knob = new T.Mesh(new T.CylinderGeometry(.6 * IN, .6 * IN, .5 * IN, 24), chrome()); knob.rotation.x = Math.PI / 2; knob.position.z = 1.6 * IN; v.add(knob);
        const out = new T.Mesh(new T.CylinderGeometry(.22 * IN, .22 * IN, 1.2 * IN, 12), chrome()); out.position.set(0, -.6 * IN, .7 * IN); v.add(out);
        v.position.set(top[0], top[1], 0); v.traverse(o => { if(o.isMesh){ o.castShadow = true; } }); g.add(v); }
      // strap at each stud it passes, and nail plates where it is close to the face
      it.pts.slice(0, -1).forEach((p, k) => { const q = it.pts[k + 1]; if(p[0] === q[0]){ for(let y = Math.min(p[1], q[1]) + .8; y < Math.max(p[1], q[1]) - .2; y += 2.2){ bx(g, p[0] - r - .2 * IN, p[0] + r + .2 * IN, y, y + .6 * IN, zMid - r - .05 * IN, zMid - r, galv()); } } }); }
    if(it.k === 'duct'){ const x0 = it.x1 + 1.5 * IN, x1 = it.x2; const gv = galv();
      bx(g, x0, x1, 1.5 * IN, H - 3 * IN, -.62 * IN, -.5 * IN, gv); bx(g, x0, x1, 1.5 * IN, H - 3 * IN, -4 * IN, -3.88 * IN, gv);
      for(let y = .6; y < H - .3; y += 1.2) bx(g, x0, x1, y, y + .03, -.64 * IN, -.6 * IN, M('seam', {color:0x8a9096, roughness:.4, metalness:.8})); }
    if(it.k === 'wire'){ const m = it.t === 'low' ? cat6() : (/^12/.test(it.label) ? nmY() : nmW()); const r = it.t === 'low' ? .14 * IN : .22 * IN;
      const z = it.label.includes('switch') || it.t === 'low' ? zMid + .3 * IN : zMid; tube(g, it.pts, r, m, z);
      // staples: within 8 in of each box and every few feet on studs
      const last = it.pts[it.pts.length - 1]; const prev = it.pts[it.pts.length - 2]; if(prev && prev[0] === last[0] && it.t !== 'low'){ const y = last[1] + (prev[1] > last[1] ? .55 : -.55); bx(g, last[0] - .35 * IN, last[0] + .35 * IN, y, y + .12 * IN, z + r, z + r + .05 * IN, steel()); } }
    if(it.k === 'box'){ const two = /2 gang/.test(it.label), wd = (two ? 4 : 2.25) * IN, ht = (it.label === 'Light box' ? 4 : 3.75) * IN;
      if(it.label === 'Light box'){ const c = new T.Mesh(new T.CylinderGeometry(2 * IN, 2 * IN, 2.5 * IN, 32, 1, true), boxBlue()); c.rotation.x = Math.PI / 2; c.position.set(it.x, it.y, -1.75 * IN); add(g, c); const back = new T.Mesh(new T.CircleGeometry(2 * IN, 32), boxBlue()); back.position.set(it.x, it.y, -3 * IN); add(g, back); }
      else { const m = it.t === 'low' ? M('ring', {color:0xe8611a, roughness:.5}) : boxBlue(); const d = it.t === 'low' ? .6 * IN : 2.8 * IN;
        bx(g, it.x - wd / 2, it.x + wd / 2, it.y - ht / 2, it.y + ht / 2, -.5 * IN - d, -.5 * IN - d + .12 * IN, m);
        bx(g, it.x - wd / 2, it.x - wd / 2 + .12 * IN, it.y - ht / 2, it.y + ht / 2, -.5 * IN - d, -.5 * IN, m); bx(g, it.x + wd / 2 - .12 * IN, it.x + wd / 2, it.y - ht / 2, it.y + ht / 2, -.5 * IN - d, -.5 * IN, m);
        bx(g, it.x - wd / 2, it.x + wd / 2, it.y - ht / 2, it.y - ht / 2 + .12 * IN, -.5 * IN - d, -.5 * IN, m); bx(g, it.x - wd / 2, it.x + wd / 2, it.y + ht / 2 - .12 * IN, it.y + ht / 2, -.5 * IN - d, -.5 * IN, m);
        if(it.t !== 'low') for(const s of [-1, 1]) bx(g, it.x - .3 * IN, it.x + .3 * IN, it.y + s * (ht / 2 - .5 * IN) - .3 * IN, it.y + s * (ht / 2 - .5 * IN) + .3 * IN, -.5 * IN - d + .12 * IN, -.5 * IN - .2 * IN, boxBlue()); }
      // the cover plate and device, seen once the wall is closed
      const cover = new T.Group(); cover.userData.cover = 1; g.add(cover);
      const pw = (two ? 4.56 : 2.75) * IN, ph = 4.5 * IN;
      if(it.label === 'Light box'){ const cap = new T.Mesh(new T.CylinderGeometry(2.6 * IN, 2.6 * IN, .3 * IN, 32), devW()); cap.rotation.x = Math.PI / 2; cap.position.set(it.x, it.y, .15 * IN); cover.add(cap); }
      else { const pl = new T.Mesh(new T.BoxGeometry(pw, ph, .22 * IN), devW()); pl.position.set(it.x, it.y, .11 * IN); cover.add(pl);
        const n = two ? 2 : 1; for(let k = 0; k < n; k++){ const cx = it.x + (n === 2 ? (k ? 1 : -1) * .95 * IN : 0);
          if(/Switch/.test(it.label)){ const pad = new T.Mesh(new T.BoxGeometry(1.3 * IN, 2.6 * IN, .2 * IN), devW()); pad.position.set(cx, it.y, .32 * IN); pad.rotation.x = .06; cover.add(pad); }
          else if(it.t === 'low'){ const j = new T.Mesh(new T.BoxGeometry(.7 * IN, .6 * IN, .1 * IN), M('jack', {color:0x222222, roughness:.4})); j.position.set(cx, it.y, .24 * IN); cover.add(j); }
          else { for(const s of [-1, 1]){ const f = new T.Mesh(new T.CylinderGeometry(.65 * IN, .65 * IN, .18 * IN, 28), devW()); f.rotation.x = Math.PI / 2; f.position.set(cx, it.y + s * .75 * IN, .3 * IN); cover.add(f);
            for(const sx of [-1, 1]){ const sl = new T.Mesh(new T.BoxGeometry(.07 * IN, .28 * IN, .05 * IN), M('slot', {color:0x202020})); sl.position.set(cx + sx * .22 * IN, it.y + s * .75 * IN + .03 * IN, .4 * IN); cover.add(sl); } } } } }
      cover.traverse(o => { if(o.isMesh) o.castShadow = true; }); }
    if(it.k === 'plate' && it.t === 'elec') bx(g, it.x - .1 * IN, it.x + 1.6 * IN, it.y - 1.5 * IN, it.y + 1.5 * IN, -.5 * IN - .06 * IN, -.5 * IN, steel());
    if(it.k === 'sheet'){ // insulation and drywall
      const ins = new T.Group(); ins.userData.ins = 1; g.add(ins); const bm = M('batt', {map:batt, roughness:1});
      const xs = ITEMS.filter(q => q.k === 'stud').map(q => q.x).concat([W]); xs.sort((a, b) => a - b);
      const duct = ITEMS.find(q => q.k === 'duct');
      for(let k = 0; k < xs.length - 1; k++){ const a = xs[k] + 1.5 * IN, b = xs[k + 1]; if(b - a < .1) continue; if(duct && a >= duct.x1 && b <= duct.x2 + .01) continue;
        const segs = a < WIN.x1 && b > WIN.x0 ? [[1.5 * IN, WIN.y0 - 1.5 * IN], [WIN.y1 + .8, H - 3 * IN]] : [[1.5 * IN, H - 3 * IN]];
        segs.forEach(sg => { const m = bx(ins, a, b, sg[0], sg[1], -3.9 * IN, -1.4 * IN, bm); m.castShadow = false; }); }
      const dw = new T.Group(); dw.userData.dry = 1; g.add(dw); const dm = M('drywall', {map:paper, roughness:.9, transparent:true, opacity:1});
      const holes = ITEMS.filter(q => q.k === 'box');
      // drywall as one sheet with the window cut out (boxes are covered by plates)
      bx(dw, 0, W, 0, WIN.y0, -.5 * IN, 0, dm); bx(dw, 0, W, WIN.y1, H, -.5 * IN, 0, dm); bx(dw, 0, WIN.x0, WIN.y0, WIN.y1, -.5 * IN, 0, dm); bx(dw, WIN.x1, W, WIN.y0, WIN.y1, -.5 * IN, 0, dm);
      const trimM = M('trim', {color:0xfbfaf6, roughness:.45});
      bx(dw, WIN.x0 - .25, WIN.x1 + .25, WIN.y0 - .3, WIN.y0, 0, 1.0 * IN, trimM); bx(dw, WIN.x0 - .28, WIN.x1 + .28, WIN.y0 - .04, WIN.y0 + .02, 0, 3 * IN, trimM);
      bx(dw, WIN.x0 - .25, WIN.x1 + .25, WIN.y1, WIN.y1 + .3, 0, .75 * IN, trimM); bx(dw, WIN.x0 - .25, WIN.x0, WIN.y0, WIN.y1, 0, .75 * IN, trimM); bx(dw, WIN.x1, WIN.x1 + .25, WIN.y0, WIN.y1, 0, .75 * IN, trimM);
      bx(dw, 0, W, 0, .38, 0, .6 * IN, trimM);
      const reg = new T.Group(); dw.add(reg); if(duct){ const cx = (duct.x1 + duct.x2) / 2 + .06; bx(reg, cx - .6, cx + .6, .7, 1.35, 0, .3 * IN, devW()); for(let k = 0; k < 7; k++) bx(reg, cx - .52, cx + .52, .76 + k * .08, .79 + k * .08, .3 * IN, .38 * IN, M('slat', {color:0xdedcd6, roughness:.4})); } }
  });

  // tap marker on the wall face
  const mark = new T.Group(); S.add(mark); mark.visible = false;
  const ring = new T.Mesh(new T.RingGeometry(.48, .5, 64), new T.MeshBasicMaterial({color:0x15171a, transparent:true, opacity:.85, depthTest:false})); ring.renderOrder = 9; mark.add(ring);
  const dot = new T.Mesh(new T.CircleGeometry(.07, 32), new T.MeshBasicMaterial({color:0xd23a22, depthTest:false})); dot.renderOrder = 10; dot.position.z = .002; mark.add(dot);
  const dotr = new T.Mesh(new T.RingGeometry(.07, .1, 32), new T.MeshBasicMaterial({color:0xffffff, depthTest:false})); dotr.renderOrder = 10; dotr.position.z = .003; mark.add(dotr);

  // ---------- camera: front 3/4 view, drag to turn a little, steady zoom ----------
  let yaw = opts.yaw != null ? opts.yaw : -.32, pitch = .08, dist = opts.dist || 15.5, yawTo = yaw, distTo = dist; const tgt = new T.Vector3(6, 3.9, 0);
  function size(){ const w = el.clientWidth, h = el.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }
  let dirty = true, pickFn = null, lastState = null;
  function place(){ cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(tgt); }
  const pts = new Map(); let moved = 0, lw = 0;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if(!p) return; const dx = e.clientX - p[0]; moved += Math.abs(dx) + Math.abs(e.clientY - p[1]); if(moved > 6){ yawTo = Math.max(-.85, Math.min(.85, yawTo - dx * .006)); } pts.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointerup', e => { const had = pts.delete(e.pointerId); if(had && moved < 6) pick(e); });
  cv.addEventListener('pointercancel', e => pts.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); const t = performance.now(); if(t - lw < 60) return; lw = t; distTo = Math.max(6, Math.min(22, distTo * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); }, {passive:false});
  const ray = new T.Raycaster(), facePlane = new T.Plane(new T.Vector3(0, 0, 1), 0);
  function pick(e){ const r = cv.getBoundingClientRect(); ray.setFromCamera({x:(e.clientX - r.left) / r.width * 2 - 1, y:-(e.clientY - r.top) / r.height * 2 + 1}, cam);
    const hits = ray.intersectObjects(Object.values(groups).filter(g => g.visible), true).filter(h => h.object.visible && h.object.material.opacity > .5 && !h.object.parent.userData.dry && !h.object.parent.userData.ins);
    const p = ray.ray.intersectPlane(facePlane, new T.Vector3());
    let item = null; for(const h of hits){ let o = h.object; while(o && o.userData.i == null) o = o.parent; if(o){ const it = ITEMS[o.userData.i]; if(it.k !== 'sheet'){ item = it; break; } } }
    if(pickFn && p) pickFn({fx:p.x, fy:p.y, item}); }
  function draw(st){ lastState = st; const see = st.see != null ? st.see : 1;
    const hitSet = new Set((st.hits || []).map(h => h.it));
    ITEMS.forEach((it, i) => { const g = groups[i]; let vis = it.day <= st.day && !!st.on[it.t];
      if(st.mode !== 'build') vis = true; else if(it.k === 'sheet') vis = !!st.on.dry && st.day >= it.day - 3;
      g.visible = vis;
      g.traverse(o => { if(!o.isMesh) return; const inner = !o.parent.userData.cover && !o.parent.userData.dry && !o.parent.userData.ins && !(o.parent.parent && o.parent.parent.userData.dry);
        const hl = hitSet.has(it) && inner;
        o.material = o.userData.base || (o.userData.base = o.material);
        if(hl){ if(!o.userData.hl){ o.userData.hl = o.material.clone(); o.userData.hl.emissive = new T.Color(0xffc400); o.userData.hl.emissiveIntensity = .55; o.userData.hl.depthTest = false; } o.material = o.userData.hl; o.renderOrder = 5; } else o.renderOrder = 0; });
      if(it.k === 'sheet'){ const closedDay = it.day; g.children.forEach(c => { if(c.userData.ins){ c.visible = st.mode === 'build' && st.day >= closedDay - 3; }
          if(c.userData.dry){ c.visible = st.mode !== 'build' || st.day >= closedDay; c.traverse(o => { if(o.isMesh && o.material === mats.drywall){ o.material.opacity = st.mode === 'cut' ? see : 1; o.material.depthWrite = (st.mode === 'cut' ? see : 1) > .98; } }); } }); }
      g.children.forEach(c => { if(c.userData.cover) c.visible = (st.mode !== 'build' || st.day >= 30) && (st.mode !== 'cut' || see > .35); }); });
    // in the cut view the drywall stays on; with "see through" low you can see what is behind
    if(st.mode !== 'build'){ const sh = groups[ITEMS.findIndex(q => q.k === 'sheet')]; sh.visible = true; }
    mark.visible = !!st.tapAt; if(st.tapAt) mark.position.set(st.tapAt.fx, st.tapAt.fy, .02);
    dirty = true; }
  function loop(){ requestAnimationFrame(loop); const d1 = yawTo - yaw, d2 = distTo - dist; if(Math.abs(d1) > 1e-4 || Math.abs(d2) > 1e-3){ yaw += d1 * .15; dist += d2 * .15; dirty = true; }
    if(!dirty) return; dirty = false; place(); R.render(S, cam); }
  window.addEventListener('resize', size); size(); place(); loop();
  return {draw, onPick:f => pickFn = f, zoom:f => { distTo = Math.max(6, Math.min(22, distTo * f)); }, turn:a => { yawTo = Math.max(-.85, Math.min(.85, yawTo + a)); }, reset:() => { yawTo = opts.yaw != null ? opts.yaw : -.32; distTo = opts.dist || 15.5; }, canvas:cv};
}
root.JMWall3D = JMWall3D;
})(this);
