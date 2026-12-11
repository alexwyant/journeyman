// Builds data/house.json + data/house.bin from the buildingSMART "Duplex Apartment" architecture model (CC BY 4.0).
// Run: node tools/build-house.mjs path/to/Duplex_A_20110907.ifc   (needs: npm i web-ifc)
// The house (walls, floors, roof, doors, windows, stairs, rooms, furniture) comes from the model as is.
// Studs, wiring and pipes are NOT in the architecture model. They are placed here by simple trade rules
// inside the model's real stud walls, and the page says so.
import * as WebIFC from 'web-ifc';
import fs from 'fs';
import path from 'path';
const src = process.argv[2]; const out = process.argv[3] || 'data';
const api = new WebIFC.IfcAPI(); await api.Init();
const mid = api.OpenModel(new Uint8Array(fs.readFileSync(src)));
const CX = 4.4, CZ = 8.9;
const r3 = v => Math.round(v * 1000) / 1000;
const typeName = {};
for (const t of ['IFCWALLSTANDARDCASE','IFCWALL','IFCSLAB','IFCROOF','IFCDOOR','IFCWINDOW','IFCSTAIR','IFCSTAIRFLIGHT','IFCRAILING','IFCFURNISHINGELEMENT','IFCSPACE','IFCCOVERING','IFCBEAM','IFCFOOTING','IFCMEMBER'])
  { const v = api.GetLineIDsWithType(mid, WebIFC[t]); for (let i = 0; i < v.size(); i++) typeName[v.get(i)] = t; }
const groups = {}; const walls = []; const spaces = []; const doors = []; const windows = [];
const G = k => groups[k] || (groups[k] = { k, pos: [], idx: [] });
function classify(t, ot) {
  if (t === 'IFCSLAB') { if (/Finish Floor - Wood/.test(ot)) return 'wood'; if (/Tile/.test(ot)) return 'tile'; if (/Roof/.test(ot)) return 'roof'; if (/Exterior/.test(ot)) return 'patio'; return 'slab'; }
  return { IFCROOF: 'roof', IFCDOOR: 'door', IFCWINDOW: 'window', IFCSTAIR: 'stair', IFCSTAIRFLIGHT: 'stair', IFCRAILING: 'rail', IFCFURNISHINGELEMENT: 'furn', IFCCOVERING: 'ceiling', IFCBEAM: 'beam', IFCFOOTING: 'footing', IFCMEMBER: 'beam' }[t] || 'other';
}
api.StreamAllMeshes(mid, m => {
  const t = typeName[m.expressID]; if (!t) return;
  const line = api.GetLine(mid, m.expressID);
  const ot = (line.ObjectType?.value || line.Name?.value || '').replace(/:\d+$/, '');
  const pos = [], idx = [], glassPos = [], glassIdx = [];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.geometries.size(); i++) {
    const pg = m.geometries.get(i); const geo = api.GetGeometry(mid, pg.geometryExpressID);
    const v = api.GetVertexArray(geo.GetVertexData(), geo.GetVertexDataSize());
    const ix = api.GetIndexArray(geo.GetIndexData(), geo.GetIndexDataSize());
    const M = pg.flatTransformation; const glass = t === 'IFCWINDOW' && pg.color.w < 0.9 || (t === 'IFCDOOR' && pg.color.w < 0.9);
    const P = glass ? glassPos : pos, I = glass ? glassIdx : idx; const base = P.length / 3;
    for (let k = 0; k < v.length; k += 6) {
      const x = v[k], y = v[k + 1], z = v[k + 2];
      const p = [M[0] * x + M[4] * y + M[8] * z + M[12] - CX, M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14] - CZ];
      P.push(p[0], p[1], p[2]); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); }
    }
    for (let k = 0; k < ix.length; k++) I.push(ix[k] + base);
    geo.delete();
  }
  const box = { min: mn.map(r3), max: mx.map(r3) };
  if (t === 'IFCSPACE') { spaces.push({ id: line.Name?.value, name: line.LongName?.value, ...box }); return; }
  if (t === 'IFCWALLSTANDARDCASE' || t === 'IFCWALL') {
    const kind = /Stud/.test(ot) ? 'stud' : /Party/.test(ot) ? 'party' : /Foundation/.test(ot) ? 'found' : 'ext';
    walls.push({ type: ot.replace('Basic Wall:', ''), kind, wet: /Plumbing/.test(ot), ...box, pos, idx }); return;
  }
  if (t === 'IFCDOOR') doors.push(box); if (t === 'IFCWINDOW') windows.push(box);
  const add = (g, P, I) => { const b = g.pos.length / 3; for (const q of P) g.pos.push(q); for (const q of I) g.idx.push(q + b); };
  if (pos.length) add(G(classify(t, ot)), pos, idx); if (glassPos.length) add(G('glass'), glassPos, glassIdx);
});
// rooms: spaces are not in the mesh stream, read them one by one
{ const v = api.GetLineIDsWithType(mid, WebIFC.IFCSPACE);
  for (let i = 0; i < v.size(); i++) { const line = api.GetLine(mid, v.get(i)); const fm = api.GetFlatMesh(mid, v.get(i)); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let j = 0; j < fm.geometries.size(); j++) { const pg = fm.geometries.get(j), geo = api.GetGeometry(mid, pg.geometryExpressID), vv = api.GetVertexArray(geo.GetVertexData(), geo.GetVertexDataSize()), M = pg.flatTransformation;
      for (let k = 0; k < vv.length; k += 6) { const x = vv[k], y = vv[k + 1], z = vv[k + 2]; const q = [M[0] * x + M[4] * y + M[8] * z + M[12] - CX, M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14] - CZ]; for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], q[a]); mx[a] = Math.max(mx[a], q[a]); } } geo.delete(); }
    if (mn[0] < 1e8) spaces.push({ id: line.Name?.value, name: line.LongName?.value, min: mn.map(r3), max: mx.map(r3) }); } }
// ---------- rule based rough in, inside the model's real stud walls ----------
const lvlOf = y => y < -0.2 ? 0 : y < 2.9 ? 1 : 2;
const partyZ = (() => { const p = walls.filter(w => w.kind === 'party'); return p.reduce((s, w) => s + (w.min[2] + w.max[2]) / 2, 0) / p.length; })();
walls.forEach((w, i) => { w.i = i; w.ax = (w.max[0] - w.min[0]) > (w.max[2] - w.min[2]) ? 0 : 2; w.len = r3(w.max[w.ax] - w.min[w.ax]); w.th = r3(w.ax === 0 ? w.max[2] - w.min[2] : w.max[0] - w.min[0]); w.lvl = lvlOf(w.min[1] + 0.3); w.unit = (w.min[2] + w.max[2]) / 2 < partyZ ? 'A' : 'B'; w.items = []; });
spaces.forEach(s => { s.lvl = lvlOf(s.min[1] + 0.3); s.unit = s.id[0]; });
const rooms = spaces.filter(s => s.name !== 'Roof');
const inOpening = (w, t, y, list, pad) => list.some(o => { const c = [(o.min[0] + o.max[0]) / 2, 0, (o.min[2] + o.max[2]) / 2]; const oa = 2 - w.ax;
  return Math.abs(c[oa] - (w.min[oa] + w.max[oa]) / 2) < w.th / 2 + 0.25 && t > o.min[w.ax] - pad && t < o.max[w.ax] + pad && y > o.min[1] - 0.05 && y < o.max[1] + 0.05; });
const studs = [], boxes = [], cables = [], pipes = [];
const at = (w, t, y, off = 0) => { const p = [0, y, 0]; p[w.ax] = t; p[2 - w.ax] = (w.min[2 - w.ax] + w.max[2 - w.ax]) / 2 + off; return p.map(r3); };
for (const w of walls.filter(w => w.kind === 'stud')) {
  const y0 = w.min[1], y1 = w.max[1], d = Math.min(w.th - 0.026, 0.14), ctr = at(w, 0, 0);
  const plate = (y) => { const c = at(w, (w.min[w.ax] + w.max[w.ax]) / 2, y); const s = [0, 0.038, 0]; s[w.ax] = w.len; s[2 - w.ax] = d; studs.push([...c, ...s.map(r3), w.i]); };
  plate(y0 + 0.019); plate(y1 - 0.019); plate(y1 - 0.057);
  let n = 0;
  for (let t = w.min[w.ax] + 0.019; t <= w.max[w.ax] - 0.018; t += 0.406) {
    const yMid = (y0 + y1) / 2; let a = y0 + 0.038, b = y1 - 0.076;
    const door = inOpening(w, t, y0 + 1.0, doors, 0.04), win = inOpening(w, t, y0 + 1.4, windows, 0.04);
    if (door) a = y0 + 2.15; // cripple above the header
    if (win && !door) { const c1 = at(w, t, (y0 + 0.038 + y0 + 0.85) / 2); const s1 = [0, 0.85 - 0.038, 0]; s1[w.ax] = 0.038; s1[2 - w.ax] = d; studs.push([...c1, ...s1.map(r3), w.i]); a = y0 + 2.15; }
    if (b - a < 0.1) continue;
    const c = at(w, t, (a + b) / 2); const s = [0, b - a, 0]; s[w.ax] = 0.038; s[2 - w.ax] = d; studs.push([...c, ...s.map(r3), w.i]); n++;
  }
  // headers over openings
  for (const o of [...doors, ...windows]) { const mid = (o.min[w.ax] + o.max[w.ax]) / 2; if (!inOpening(w, mid, (o.min[1] + o.max[1]) / 2, [o], 0)) continue; if (mid < w.min[w.ax] || mid > w.max[w.ax]) continue;
    const c = at(w, mid, y0 + 2.08 + 0.07); const s = [0, 0.14, 0]; s[w.ax] = o.max[w.ax] - o.min[w.ax] + 0.15; s[2 - w.ax] = d; studs.push([...c, ...s.map(r3), w.i]); }
  w.items.push({ k: 'stud', n });
}
// outlets on every stud wall that borders a room, about every 3 m (rule of thumb: no point on a wall more than 6 ft from one)
const panel = {};
for (const u of ['A', 'B']) { const s = rooms.find(s => s.unit === u && s.name === 'Utility') || rooms.find(s => s.unit === u); panel[u] = [r3(s.min[0] + 0.3), r3(s.min[1] + 1.5), r3((s.min[2] + s.max[2]) / 2)]; }
for (const w of walls.filter(w => w.kind === 'stud')) {
  const y0 = w.min[1], pts = [];
  for (const s of rooms.filter(s => s.lvl === w.lvl)) {
    const oa = 2 - w.ax, wc = (w.min[oa] + w.max[oa]) / 2;
    const side = Math.abs(wc - s.min[oa]) < 0.3 ? 1 : Math.abs(wc - s.max[oa]) < 0.3 ? -1 : 0; if (!side) continue;
    const a = Math.max(w.min[w.ax], s.min[w.ax]) + 0.5, b = Math.min(w.max[w.ax], s.max[w.ax]) - 0.5; if (b - a < 0.4) continue;
    const wetRoom = /Bath|Kitchen/.test(s.name);
    for (let t = a; t <= b + 0.01; t += Math.min(3.0, Math.max(b - a, 0.5))) {
      const h = wetRoom ? 1.07 : 0.40; if (inOpening(w, t, y0 + h, doors, 0.25) || inOpening(w, t, y0 + h, windows, 0.05)) { if (b - a < 0.5) break; continue; }
      boxes.push({ p: at(w, t, y0 + h, side * (w.th / 2 - 0.02)), t: wetRoom ? 'gfci' : 'outlet', w: w.i, room: s.id, side }); pts.push(t); if (b - a < 0.5) break;
    }
  }
  // a switch beside each door in this wall
  for (const o of doors) { const mid = (o.min[w.ax] + o.max[w.ax]) / 2; if (!inOpening(w, mid, y0 + 1, [o], 0) || mid < w.min[w.ax] || mid > w.max[w.ax]) continue;
    let t = o.max[w.ax] + 0.2; if (t > w.max[w.ax] - 0.1) t = o.min[w.ax] - 0.2; if (t < w.min[w.ax] + 0.1) continue;
    boxes.push({ p: at(w, t, y0 + 1.22, w.th / 2 - 0.02), t: 'switch', w: w.i, side: 1 }); pts.push(t); }
  if (!pts.length) continue; pts.sort((a, b) => a - b);
  // cable: drilled through the studs at 0.65 m, one riser to the ceiling, then across the joists to the unit panel
  const P = panel[w.unit], yc = w.max[1] - 0.1, run = [];
  const endT = Math.abs(pts[0] - P[w.ax]) < Math.abs(pts[pts.length - 1] - P[w.ax]) ? pts[0] : pts[pts.length - 1];
  const far = endT === pts[0] ? pts[pts.length - 1] : pts[0];
  run.push(at(w, far, y0 + 0.65), at(w, endT, y0 + 0.65), at(w, endT, yc));
  const top = at(w, endT, yc), py = Math.max(yc, P[1]);
  if (w.lvl === 1) run.push([top[0], yc, P[2]], [P[0], yc, P[2]], [P[0], P[1], P[2]]); else run.push([top[0], yc, P[2]], [P[0], yc, P[2]], [P[0], P[1], P[2]]);
  cables.push({ w: w.i, pts: run.map(p => p.map(r3)) });
  for (const b of boxes.filter(b => b.w === w.i)) cables.push({ w: w.i, pts: [b.p, [b.p[0], y0 + 0.65, b.p[2]]].map(p => p.map(r3)), drop: 1 });
  w.items.push({ k: 'box', n: boxes.filter(b => b.w === w.i).length }, { k: 'cable', m: r3(Math.abs(far - endT) + (yc - y0 - 0.65)) });
}
// plumbing: a drain and vent stack with hot and cold lines in each wet wall, stub outs at kitchens
const stacks = [];
for (const w of walls.filter(w => w.wet)) {
  const t = (w.min[w.ax] + w.max[w.ax]) / 2, p = at(w, t, 0);
  if (!stacks.some(s => Math.hypot(s[0] - p[0], s[2] - p[2]) < 0.5)) { stacks.push(p); pipes.push({ a: [p[0], -0.9, p[2]], b: [p[0], 6.55, p[2]], r: 0.045, t: 'drain', w: w.i }); }
  for (const dy of [0.5, 0.56]) { const a = at(w, w.min[w.ax] + 0.15, w.min[1] + dy, dy === 0.5 ? -0.03 : 0.03), b = at(w, w.max[w.ax] - 0.15, w.min[1] + dy, dy === 0.5 ? -0.03 : 0.03); pipes.push({ a, b, r: 0.011, t: dy === 0.5 ? 'cold' : 'hot', w: w.i }); }
  for (const k of [0.25, 0.5, 0.75]) { const tt = w.min[w.ax] + w.len * k; pipes.push({ a: at(w, tt, w.min[1] + 0.3), b: at(w, tt, w.min[1] + 1.1), r: 0.02, t: 'drain', w: w.i }); }
  w.items.push({ k: 'drain', n: 1 }, { k: 'water', m: r3(w.len * 2) });
}
for (const s of rooms.filter(s => s.name === 'Kitchen')) {
  const w = walls.filter(w => w.kind === 'stud' && w.lvl === s.lvl && !w.wet).map(w => { const oa = 2 - w.ax, wc = (w.min[oa] + w.max[oa]) / 2; const near = Math.min(Math.abs(wc - s.min[oa]), Math.abs(wc - s.max[oa])); const ov = Math.min(w.max[w.ax], s.max[w.ax]) - Math.max(w.min[w.ax], s.min[w.ax]); return { w, near, ov }; }).filter(o => o.near < 0.3 && o.ov > 1.2).sort((a, b) => b.ov - a.ov)[0]?.w;
  if (!w) continue; const t = Math.max(w.min[w.ax], s.min[w.ax]) + 1.0;
  pipes.push({ a: at(w, t, w.min[1] + 0.05), b: at(w, t, w.min[1] + 1.3), r: 0.025, t: 'drain', w: w.i }, { a: at(w, t - 0.12, w.min[1] + 0.05, -0.03), b: at(w, t - 0.12, w.min[1] + 0.55, -0.03), r: 0.011, t: 'cold', w: w.i }, { a: at(w, t + 0.12, w.min[1] + 0.05, 0.03), b: at(w, t + 0.12, w.min[1] + 0.55, 0.03), r: 0.011, t: 'hot', w: w.i });
  w.items.push({ k: 'drain', n: 1 }, { k: 'water', m: 1 });
}
if (stacks.length) { const zs = stacks.map(s => s[2]); pipes.push({ a: [stacks[0][0], -0.9, Math.min(...zs) - 1.5], b: [stacks[0][0], -0.9, Math.max(...zs)], r: 0.05, t: 'drain' }); }
// ---------- write ----------
const chunks = []; let off = 0;
const put = (pos, idx) => { const v = new Int16Array(pos.map(p => Math.round(p * 1000))); const ix = new Uint32Array(idx); const o = { vo: off, vc: v.length }; chunks.push(Buffer.from(v.buffer)); off += v.byteLength; if (off % 4) { chunks.push(Buffer.alloc(2)); off += 2; } o.io = off; o.ic = ix.length; chunks.push(Buffer.from(ix.buffer)); off += ix.byteLength; return o; };
const meta = { source: 'BSI (2020) "Duplex Apartment Test Files", buildingSMART International, CC BY 4.0. https://github.com/buildingsmart-community/Community-Sample-Test-Files', changes: 'Converted to triangles, recentred. Studs, wiring and pipes added by rule; they are not part of the source model.', partyZ: r3(partyZ), panel,
  groups: Object.values(groups).map(g => ({ k: g.k, ...put(g.pos, g.idx) })),
  walls: walls.map(w => ({ i: w.i, type: w.type, kind: w.kind, wet: w.wet || undefined, lvl: w.lvl, unit: w.unit, ax: w.ax, len: w.len, th: w.th, min: w.min, max: w.max, items: w.items, ...put(w.pos, w.idx) })),
  rooms: rooms.map(s => ({ id: s.id, name: s.name, lvl: s.lvl, unit: s.unit, min: s.min, max: s.max })), studs, boxes, cables, pipes };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'house.bin'), Buffer.concat(chunks)); fs.writeFileSync(path.join(out, 'house.json'), JSON.stringify(meta));
console.log('groups', meta.groups.map(g => g.k + ':' + g.ic / 3).join(' '), '| walls', walls.length, 'stud walls', walls.filter(w => w.kind === 'stud').length, '| rooms', rooms.length, '| studs', studs.length, 'boxes', boxes.length, 'cables', cables.length, 'pipes', pipes.length, '| bin', off, 'json', JSON.stringify(meta).length, 'partyZ', partyZ.toFixed(2));
