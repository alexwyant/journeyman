// Builds data/mep.json + data/mep.bin from the buildingSMART "Duplex Apartment" MEP model (CC BY 4.0).
// Run after build-house.mjs:  node tools/build-mep.mjs path/to/Duplex_MEP_20110907.ifc   (needs: npm i web-ifc)
// FROM THE MODEL, as drawn by its engineers: outlets, switches, lights, smoke alarms, panels, plumbing fixtures,
//   valves, radiators, boilers, pumps, every pipe run (cold, hot, waste, storm, heating) and conduit, with real sizes.
// ADDED BY RULE here (not in the model, and the page says so): cable runs from each real box to the real panel,
//   bored holes through the studs, and steel nail plates wherever a real pipe sits closer than 1 1/4 in to the stud face.
import * as WebIFC from 'web-ifc';
import fs from 'fs';
import path from 'path';
const src = process.argv[2]; const out = process.argv[3] || 'data';
const H = JSON.parse(fs.readFileSync(path.join(out, 'house.json')));
const api = new WebIFC.IfcAPI(); await api.Init();
const mid = api.OpenModel(new Uint8Array(fs.readFileSync(src)));
const CX = 4.4, CZ = 8.9, r3 = v => Math.round(v * 1000) / 1000, P3 = p => p.map(r3);
const tn = {};
for (const t of ['IFCFLOWTERMINAL', 'IFCFLOWCONTROLLER', 'IFCFLOWSEGMENT', 'IFCFLOWFITTING', 'IFCFLOWMOVINGDEVICE', 'IFCENERGYCONVERSIONDEVICE', 'IFCDISTRIBUTIONCONTROLELEMENT'])
  { const v = api.GetLineIDsWithType(mid, WebIFC[t]); for (let i = 0; i < v.size(); i++) tn[v.get(i)] = t; }
// what each model family is, in plain words, and which trade puts it in
const KIND = [
  [/Duplex Receptacle/, 'outlet', 'elec', 'Outlet'], [/Single Pole/, 'switch', 'elec', 'Light switch'], [/150W|100W/, 'light', 'elec', 'Ceiling light'],
  [/Smoke Detector/, 'smoke', 'elec', 'Smoke alarm'], [/^400 A$/, 'panel', 'elec', 'Electrical panel, 400 A'],
  [/6\.1 Lpf/, 'toilet', 'plumb', 'Toilet'], [/650 mmx485|535 mmx485|455 mmx455/, 'sink', 'plumb', 'Sink'], [/1525 mmx760/, 'tub', 'plumb', 'Bathtub'], [/865 mmx815/, 'shower', 'plumb', 'Shower'],
  [/^(50|25) mm$/, 'valve', 'plumb', 'Shutoff valve'],
  [/Readiator/, 'radiator', 'hvac', 'Radiator'], [/147 kW/, 'boiler', 'hvac', 'Boiler, 147 kW'], [/3\.9 LPS/, 'pump', 'hvac', 'Circulator pump'], [/Thermostat/, 'tstat', 'hvac', 'Thermostat']];
const SEG = [[/Cold Water/, 'cold'], [/Hot Water/, 'hot'], [/Waste/, 'waste'], [/Pipe Types:PVC/, 'storm'], [/Mechanical Pipe/, 'heat'], [/Conduit/, 'conduit']];
const items = [], segs = [], fits = [], chunks = []; let off = 0;
const put = (pos, idx) => { const v = new Int16Array(pos.map(p => Math.round(p * 1000))); const ix = new Uint32Array(idx); const o = { vo: off, vc: v.length }; chunks.push(Buffer.from(v.buffer)); off += v.byteLength; if (off % 4) { chunks.push(Buffer.alloc(2)); off += 2; } o.io = off; o.ic = ix.length; chunks.push(Buffer.from(ix.buffer)); off += ix.byteLength; return o; };
api.StreamAllMeshes(mid, m => {
  const t = tn[m.expressID]; if (!t) return;
  const line = api.GetLine(mid, m.expressID);
  const ot = (line.ObjectType?.value || line.Name?.value || '').replace(/:\d+$/, '');
  const pos = [], idx = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.geometries.size(); i++) {
    const pg = m.geometries.get(i), geo = api.GetGeometry(mid, pg.geometryExpressID), M = pg.flatTransformation;
    const v = api.GetVertexArray(geo.GetVertexData(), geo.GetVertexDataSize()), ix = api.GetIndexArray(geo.GetIndexData(), geo.GetIndexDataSize()), base = pos.length / 3;
    for (let k = 0; k < v.length; k += 6) { const x = v[k], y = v[k + 1], z = v[k + 2];
      const p = [M[0] * x + M[4] * y + M[8] * z + M[12] - CX, M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14] - CZ];
      pos.push(...p); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); } }
    for (let k = 0; k < ix.length; k++) idx.push(ix[k] + base); geo.delete();
  }
  if (!pos.length) return;
  const box = { c: mn.map((a, i) => r3((a + mx[i]) / 2)), s: mn.map((a, i) => r3(mx[i] - a)) };
  if (t === 'IFCFLOWSEGMENT') { const s = SEG.find(s => s[0].test(ot)); if (!s || /Elbow/.test(ot)) return;
    // centre line: the long axis of the box, ends = mean of the vertices at each end; size = widest distance from that line
    const ax = [0, 1, 2].sort((a, b) => box.s[b] - box.s[a])[0], lo = mn[ax], hi = mx[ax], e = Math.min(0.06, (hi - lo) / 3);
    const A = [0, 0, 0], B = [0, 0, 0]; let na = 0, nb = 0;
    for (let k = 0; k < pos.length; k += 3) { if (pos[k + ax] < lo + e) { for (let a = 0; a < 3; a++) A[a] += pos[k + a]; na++; } if (pos[k + ax] > hi - e) { for (let a = 0; a < 3; a++) B[a] += pos[k + a]; nb++; } }
    for (let a = 0; a < 3; a++) { A[a] /= na; B[a] /= nb; } A[ax] = lo; B[ax] = hi;
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d); let r = 0;
    for (let k = 0; k < pos.length; k += 3) { const w = [pos[k] - A[0], pos[k + 1] - A[1], pos[k + 2] - A[2]], tt = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / L; r = Math.max(r, Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - tt * tt))); }
    segs.push({ k: s[1], a: P3(A), b: P3(B), od: r3(2 * r), len: r3(L), gid: line.GlobalId?.value }); return; }
  if (t === 'IFCFLOWFITTING') { if (/Elbow|Tee|Transition|Bend|45/.test(ot)) fits.push({ mn, mx, ot }); return; }
  const kd = KIND.find(k => k[0].test(ot)); if (!kd) return;
  // small parts with heavy meshes (valves, pumps, lights, alarms) are drawn on the page as simple shapes at their real box
  items.push({ k: kd[1], tr: kd[2], n: kd[3], model: ot, gid: line.GlobalId?.value, ...box, ...(/valve|pump|light|smoke/.test(kd[1]) ? {} : put(pos, idx)) });
});
// ---------- where things are: level, room, host wall ----------
const lvlOf = y => y < -0.2 ? 0 : y < 2.9 ? 1 : 2;
const inBox = (p, b, pad) => p[0] > b.min[0] - pad && p[0] < b.max[0] + pad && p[1] > b.min[1] - pad && p[1] < b.max[1] + pad && p[2] > b.min[2] - pad && p[2] < b.max[2] + pad;
const roomAt = (p) => H.rooms.find(r => p[0] >= r.min[0] - .08 && p[0] <= r.max[0] + .08 && p[2] >= r.min[2] - .08 && p[2] <= r.max[2] + .08 && p[1] >= r.min[1] - .3 && p[1] <= r.max[1] + .2);
const wallAt = (p, pad = 0.02) => { const c = H.walls.filter(w => w.kind !== 'found' && inBox(p, w, pad)); return (c.find(w => w.kind === 'stud') || c[0])?.i ?? -1; };
const studDepth = w => Math.min(w.th - 0.026, 0.14);
items.forEach((it, i) => { it.id = i; it.lvl = lvlOf(it.c[1]); const rm = roomAt(it.c); it.room = rm?.id; it.w = ['outlet', 'switch', 'tstat', 'panel', 'valve'].includes(it.k) ? wallAt(it.c, 0.03) : -1; });
// pipes: host wall from the middle of the run
segs.forEach(s => { const m = s.a.map((v, i) => (v + s.b[i]) / 2); s.lvl = lvlOf(Math.min(s.a[1], s.b[1]) + 0.05); s.w = wallAt(m, 0.0); const rm = roomAt(m); s.room = rm?.id; });
// fittings become joints: the ends of the runs they join, and the point where those runs meet
const joints = [];
const near = (p, f, pad) => p[0] > f.mn[0] - pad && p[0] < f.mx[0] + pad && p[1] > f.mn[1] - pad && p[1] < f.mx[1] + pad && p[2] > f.mn[2] - pad && p[2] < f.mx[2] + pad;
for (const f of fits) {
  const ends = []; for (const s of segs) { if (near(s.a, f, 0.03)) ends.push({ p: s.a, q: s.b, s }); if (near(s.b, f, 0.03)) ends.push({ p: s.b, q: s.a, s }); }
  if (ends.length < 2) continue;
  // meeting point: closest point between each pair of non parallel runs, averaged; parallel runs meet halfway
  const pts = [];
  for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
    const a = ends[i], b = ends[j], u = a.p.map((v, k) => v - a.q[k]), v = b.p.map((x, k) => x - b.q[k]), w0 = a.p.map((x, k) => x - b.p[k]);
    const A = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, B = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], C = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, D = u[0] * w0[0] + u[1] * w0[1] + u[2] * w0[2], E = v[0] * w0[0] + v[1] * w0[1] + v[2] * w0[2], den = A * C - B * B;
    if (den < 1e-9 * A * C) { pts.push(a.p.map((x, k) => (x + b.p[k]) / 2)); continue; }
    const sc = (B * E - C * D) / den, tc = (A * E - B * D) / den; const p1 = a.p.map((x, k) => x + sc * u[k]), p2 = b.p.map((x, k) => x + tc * v[k]); pts.push(p1.map((x, k) => (x + p2[k]) / 2));
  }
  const p = [0, 1, 2].map(k => pts.reduce((s, q) => s + q[k], 0) / pts.length);
  if (ends.some(e => Math.hypot(...e.p.map((x, k) => x - p[k])) > 0.35)) continue;
  const big = ends.reduce((m, e) => e.s.od > m.s.od ? e : m, ends[0]).s;
  joints.push({ k: big.k, p: P3(p), e: ends.map(e => P3(e.p)), od: r3(Math.max(...ends.map(e => e.s.od))), w: big.w, lvl: big.lvl });
}
// ---------- by rule: cable from each real box to its unit's real panel ----------
const panels = items.filter(i => i.k === 'panel'); const panelFor = p => panels.reduce((m, q) => Math.abs(q.c[2] - p[2]) < Math.abs(m.c[2] - p[2]) ? q : m, panels[0]);
const cables = [], holes = {}, plates = [];
const along = (w, t, y, off = 0) => { const p = [0, y, 0]; p[w.ax] = t; p[2 - w.ax] = (w.min[2 - w.ax] + w.max[2 - w.ax]) / 2 + off; return P3(p); };
const studsOf = w => H.studs.filter(s => s[6] === w.i && s[4] > 0.5).map(s => s[w.ax]);
const lvlFloor = l => l === 2 ? 3.12 : l === 1 ? 0.02 : -1.5;
const joistY = l => l === 2 ? 3.0 : 2.92; // the floor space between floor 1 and floor 2, where home runs cross
for (const w of H.walls) {
  const bx = items.filter(i => i.w === w.i && (i.k === 'outlet' || i.k === 'switch' || i.k === 'tstat')); if (!bx.length) continue;
  const y0 = w.min[1], yb = y0 + 0.6, P = panelFor(bx[0].c), ts = bx.map(b => b.c[w.ax]).sort((a, b) => a - b);
  const toP = Math.abs(ts[0] - P.c[w.ax]) < Math.abs(ts[ts.length - 1] - P.c[w.ax]) ? 0 : 1, endT = toP ? ts[ts.length - 1] : ts[0], farT = toP ? ts[0] : ts[ts.length - 1];
  const run = [along(w, farT, yb), along(w, endT, yb)];
  const jy = joistY(w.lvl), top = along(w, endT, jy), Ptop = [P.c[0], P.c[1] + P.s[1] / 2, P.c[2]];
  run.push(top, [Ptop[0], jy, top[2]], [Ptop[0], jy, Ptop[2]].map(r3), P3(Ptop));
  cables.push({ w: w.i, k: 'home', pts: run, lvl: w.lvl });
  for (const b of bx) cables.push({ w: w.i, k: 'drop', box: b.id, pts: [P3([b.c[0], b.c[1] + b.s[1] / 2, b.c[2]]), along(w, b.c[w.ax], yb)], lvl: w.lvl });
  if (w.kind === 'stud') { const lo = Math.min(farT, endT), hi = Math.max(farT, endT); holes[w.i] = studsOf(w).filter(t => t > lo && t < hi).length + 2; }
}
// lights: from the nearest switch on the same floor, up into the ceiling and across to the light
for (const l of items.filter(i => i.k === 'light' || i.k === 'smoke')) {
  const sw = items.filter(i => i.k === 'switch' && i.lvl === l.lvl).sort((a, b) => Math.hypot(a.c[0] - l.c[0], a.c[2] - l.c[2]) - Math.hypot(b.c[0] - l.c[0], b.c[2] - l.c[2]))[0]; if (!sw) continue;
  const cy = l.c[1] + l.s[1] / 2 + 0.05; l.from = sw.id;
  cables.push({ k: 'light', box: l.id, lvl: l.lvl, w: sw.w, pts: [P3([sw.c[0], sw.c[1] + 0.06, sw.c[2]]), P3([sw.c[0], cy, sw.c[2]]), P3([l.c[0], cy, sw.c[2]]), P3([l.c[0], cy, l.c[2]])] });
}
// nail plates: a real pipe in a stud wall that sits closer than 1 1/4 in (32 mm) to either stud face gets a steel plate where it crosses framing
const IN = 0.0254, MIN = 1.25 * IN;
for (const s of segs.filter(s => s.w >= 0 && H.walls[s.w].kind === 'stud' && s.k !== 'conduit')) {
  const w = H.walls[s.w], oa = 2 - w.ax, ctr = (w.min[oa] + w.max[oa]) / 2, dep = studDepth(w), offc = Math.abs((s.a[oa] + s.b[oa]) / 2 - ctr);
  const clear = dep / 2 - offc - s.od / 2; s.clear = r3(clear);
  if (clear >= MIN) continue;
  const vert = Math.abs(s.b[1] - s.a[1]) > Math.abs(s.b[w.ax] - s.a[w.ax]);
  const side = ((s.a[oa] + s.b[oa]) / 2 - ctr) >= 0 ? 1 : -1, face = ctr + side * (dep / 2 + 0.002);
  const mk = (t, y) => { const p = [0, y, 0]; p[w.ax] = t; p[oa] = face; const sz = [0, vert ? 0.15 : 0.08, 0]; sz[w.ax] = vert ? 0.08 : 0.04; sz[oa] = 0.0016; plates.push({ p: P3(p), s: sz.map(r3), w: w.i, k: s.k, why: r3(clear / IN) }); };
  if (vert) { const lo = Math.min(s.a[1], s.b[1]), hi = Math.max(s.a[1], s.b[1]); for (const y of [w.min[1] + 0.06, w.max[1] - 0.08]) if (y > lo - 0.1 && y < hi + 0.1) mk((s.a[w.ax] + s.b[w.ax]) / 2, y); }
  else { const lo = Math.min(s.a[w.ax], s.b[w.ax]), hi = Math.max(s.a[w.ax], s.b[w.ax]); for (const t of studsOf(w)) if (t > lo && t < hi) mk(t, (s.a[1] + s.b[1]) / 2); }
}
const meta = {
  source: 'BSI (2020) "Duplex Apartment Test Files", buildingSMART International, CC BY 4.0. Duplex_MEP_20110907.ifc. https://github.com/buildingsmart-community/Community-Sample-Test-Files',
  changes: 'Converted to triangles and recentred like the house. Pipe runs reduced to centre lines with their drawn outside size; fittings drawn as joints. Cable runs, bored holes and nail plates are added by rule; they are not in the source model.',
  items: items.map(({ mn, mx, ...i }) => i), pipes: segs, joints, cables, plates, holes };
fs.writeFileSync(path.join(out, 'mep.bin'), Buffer.concat(chunks)); fs.writeFileSync(path.join(out, 'mep.json'), JSON.stringify(meta));
const cnt = o => Object.entries(o.reduce((m, x) => (m[x.k] = (m[x.k] || 0) + 1, m), {})).map(e => e.join(':')).join(' ');
console.log('items', cnt(items), '| pipes', cnt(segs), '| joints', joints.length, 'of', fits.length, '| cables', cables.length, '| plates', plates.length, '| bin', off, 'json', JSON.stringify(meta).length);
console.log('pipes in stud walls', segs.filter(s => s.w >= 0 && H.walls[s.w].kind === 'stud').length, 'items with wall', items.filter(i => i.w >= 0).length, 'no room', items.filter(i => !i.room).map(i => i.k).join(','));
const od = {}; segs.forEach(s => { const k = s.k + ' ' + Math.round(s.od / IN * 8) / 8; od[k] = (od[k] || 0) + 1; }); console.log(od);
