"""Journeyman hardware, full assemblies v1. Units: mm.  Run: python3 cad/assembly.py   (needs: pip install cadquery trimesh)

Builds every part of the Clip, the Crown and Site Core as real solids (fillets, holes, bosses, ribs), then writes:
  out/<product>.glb        every part as its own named mesh, for the 3D viewer on the Hardware page
  out/<product>.json       part list: label, BOM row, material, explode direction
  out/<product>_<part>.step  each designed part, to edit in Fusion, Onshape or FreeCAD
Bought parts (cells, boards, modules, fans) are drawn at their datasheet sizes so the fit is real.
MEASURE WHAT YOU BUY before printing. Not checked: drops, water, heat, laser safety, the hat maker's rules.
Coordinates here: X = width, Y = front (negative) to back, Z = up. The viewer turns Z up into Y up.
"""
import os, json, math
import cadquery as cq
import trimesh, numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)
V = cq.Vector

# ---------------- helpers ----------------
def box(sx, sy, sz, at=(0, 0, 0)):
    return cq.Workplane('XY').box(sx, sy, sz).translate(at)

def rbox(sx, sy, sz, r, at=(0, 0, 0), edge='|Z', r2=0):
    w = cq.Workplane('XY').box(sx, sy, sz).edges(edge).fillet(r)
    if r2: w = w.edges('not ' + edge).fillet(r2)
    return w.translate(at)

def cyl(r, h, at, d=(0, 0, 1)):
    return cq.Workplane('XY').add(cq.Solid.makeCylinder(r, h, V(*at), V(*d)))

def cone(r1, r2, h, at, d=(0, 0, 1)):
    return cq.Workplane('XY').add(cq.Solid.makeCone(r1, r2, h, V(*at), V(*d)))

def U(*ws):
    a = ws[0]
    for w in ws[1:]: a = a.union(w)
    return a

class Asm:
    def __init__(s, name): s.name, s.parts = name, []
    def add(s, key, wp, label, mat, bom=None, ex=(0, 0, 0), step=False, group=None):
        s.parts.append(dict(key=key, wp=wp, label=label, mat=mat, bom=bom, ex=ex, step=step, group=group))
    def write(s):
        scene = trimesh.Scene(); meta = []
        rot = trimesh.transformations.rotation_matrix(-math.pi / 2, [1, 0, 0])  # Z up -> Y up, front (-Y) -> +Z
        for p in s.parts:
            shp = p['wp'].val() if len(p['wp'].vals()) == 1 else cq.Compound.makeCompound(p['wp'].vals())
            bb = shp.BoundingBox(); diag = math.sqrt(bb.xlen**2 + bb.ylen**2 + bb.zlen**2)
            vs, fs = shp.tessellate(max(0.02, diag * 0.0015), 0.18)
            m = trimesh.Trimesh(np.array([(v.x, v.y, v.z) for v in vs]), np.array(fs), process=False)
            m.apply_transform(rot)
            scene.add_geometry(m, node_name=p['key'], geom_name=p['key'])
            ex = p['ex']
            meta.append(dict(key=p['key'], label=p['label'], mat=p['mat'], bom=p['bom'], group=p['group'],
                             explode=[ex[0], ex[2], -ex[1]]))
            if p['step']: cq.exporters.export(p['wp'], os.path.join(OUT, f"{s.name}_{p['key']}.step"))
        scene.export(os.path.join(OUT, s.name + '.glb'))
        with open(os.path.join(OUT, s.name + '.json'), 'w') as f: json.dump({'units': 'mm', 'parts': meta}, f, indent=1)
        print(s.name, len(meta), 'parts')

# ================= CLIP =================
def clip():
    A = Asm('clip')
    W, H, D, WALL, R = 98.0, 82.0, 30.0, 2.4, 9.0
    yF, yB = -D / 2, D / 2                 # front and back faces
    LID = 3.0
    TOP = 19.0                             # electronics band (camera, depth, laser)
    # shell: open at the back
    sh = cq.Workplane('XY').box(W, D, H).edges('|Y').fillet(R).faces('<Y').edges().fillet(3.0)
    sh = sh.faces('>Y').shell(-WALL)
    # lid ledge so the back plate sits flush
    sh = sh.cut(rbox(W - 2 * WALL + 1.6, LID + 0.1, H - 2 * WALL + 1.6, R - WALL + 0.8, (0, yB - LID / 2 + 0.05, 0), edge='|Y'))
    # window recess and the holes behind it
    sh = sh.cut(rbox(74, 2.4, 21, 4.5, (0, yF, TOP), edge='|Y'))
    sh = sh.cut(cyl(4.6, 6, (-22, yF - 1, TOP), (0, 1, 0)))       # camera
    sh = sh.cut(box(8.6, 6, 5.6, (0, yF + 2, TOP)))                 # depth sensor
    sh = sh.cut(cyl(6.3, 6, (20, yF - 1, TOP), (0, 1, 0)))         # laser
    # speaker grille, mic holes, status light, label plate
    for i in range(-3, 4):
        for j in range(-3, 4):
            if i * i + j * j <= 10: sh = sh.cut(cyl(0.75, 6, (28 + i * 2.6, yF - 1, -22 + j * 2.6), (0, 1, 0)))
    for x in (-36, 36): sh = sh.cut(cyl(0.6, 6, (x, yF - 1, 2), (0, 1, 0)))
    sh = sh.cut(cyl(1.6, 6, (0, yF - 1, 2), (0, 1, 0)))
    sh = sh.cut(rbox(34, 1.2, 9, 2, (-20, yF + 0.2, -24), edge='|Y'))
    # power button on top, USB-C on the bottom
    sh = sh.cut(rbox(13, 6, 8, 2.9, (30, 2, H / 2), edge='|Z'))
    sh = sh.cut(rbox(9.4, 3.6, 8, 1.7, (-28, 2, -H / 2), edge='|Z').rotate((-28, 2, -H / 2), (-28, 3, -H / 2), 0))
    # grip grooves on both sides
    for z in (-24, -16, -8, 0, 8):
        for sx in (-1, 1): sh = sh.cut(rbox(1.6, 20, 2.2, 0.7, (sx * W / 2, 0, z), edge='|Y'))
    # screw bosses and a stiffening rib
    for sx in (-1, 1):
        for sz in (-1, 1):
            b = cyl(3.6, D - WALL - LID, (sx * (W / 2 - 9), yF + WALL - 0.2, sz * (H / 2 - 9)), (0, 1, 0))
            sh = sh.union(b).cut(cyl(1.9, 12, (sx * (W / 2 - 9), yB - LID - 10, sz * (H / 2 - 9)), (0, 1, 0)))
    sh = sh.union(box(W - 2 * WALL - 20, 6, 1.6, (0, yF + WALL + 3, 7)))
    A.add('shell', sh, 'Housing', 'shell', 'shell', (0, -10, 0), step=True, group='Housing')

    bump = rbox(W + 3.4, D * 0.62, H + 3.4, R + 1.7, (0, -1, 0), edge='|Y').cut(rbox(W - 0.2, D + 4, H - 0.2, R - 0.1, edge='|Y'))
    corners = U(*[box(26, D, 26, (sx * (W / 2 - 6), 0, sz * (H / 2 - 6))) for sx in (-1, 1) for sz in (-1, 1)])
    A.add('bumper', bump.intersect(corners), 'Rubber corner guards', 'rubberY', 'shell', (0, -10, 0), group='Housing')
    A.add('window', rbox(73.4, 1.2, 20.4, 4.2, (0, yF + 0.6, TOP), edge='|Y'), 'Front window', 'glass', 'shell', (0, -26, 0), group='Housing')
    A.add('label', rbox(33.4, 0.6, 8.4, 1.8, (-20, yF + 0.5, -24), edge='|Y'), 'Name plate', 'alu', None, (0, -22, 0), group='Housing')
    A.add('button', rbox(12.2, 5.2, 5, 2.5, (30, 2, H / 2 - 0.6), edge='|Z', r2=1), 'Power button', 'rubberDark', 'shell', (0, 0, 16), group='Housing')
    A.add('lightpipe', cyl(1.5, 8, (0, yF - 0.3, 2), (0, 1, 0)), 'Status light', 'ledGreen', None, (0, -18, 0), group='Housing')

    # back plate with swivel boss and magnet pocket
    lid = rbox(W - 2 * WALL + 1.2, LID, H - 2 * WALL + 1.2, R - WALL + 0.6, (0, yB - LID / 2, 0), edge='|Y')
    lid = lid.union(cyl(17, 2.5, (0, yB, 4), (0, 1, 0))).union(box(60, 1.4, 3, (0, yB + 0.6, -24)))
    lid = lid.cut(cyl(5.2, 20, (0, yB - 6, 4), (0, 1, 0)))           # 1/4-20 insert
    lid = lid.cut(cyl(10.2, 1.6, (0, yB + 1.0, -24), (0, 1, 0)))       # magnet
    for sx in (-1, 1):
        for sz in (-1, 1):
            lid = lid.cut(cyl(1.75, 10, (sx * (W / 2 - 9), yB - 6, sz * (H / 2 - 9)), (0, 1, 0)))
            lid = lid.cut(cyl(3.2, 2, (sx * (W / 2 - 9), yB - 1.4, sz * (H / 2 - 9)), (0, 1, 0)))
    A.add('back', lid, 'Back plate', 'shellDark', 'shell', (0, 18, 0), step=True, group='Housing')
    scr = U(*[cyl(2.9, 1.8, (sx * (W / 2 - 9), yB - 1.6, sz * (H / 2 - 9)), (0, 1, 0)).union(cyl(1.4, 10, (sx * (W / 2 - 9), yB - 11, sz * (H / 2 - 9)), (0, 1, 0))) for sx in (-1, 1) for sz in (-1, 1)])
    scr = scr.cut(U(*[box(3.6, 2, 0.6, (sx * (W / 2 - 9), yB - 0.2, sz * (H / 2 - 9))) for sx in (-1, 1) for sz in (-1, 1)]))
    A.add('screws', scr, 'M3 screws (4)', 'steel', 'shell', (0, 30, 0), group='Housing')
    A.add('magnet', cyl(10, 1.5, (0, yB + 0.2, -24), (0, 1, 0)), 'Magnet', 'steel', 'mount', (0, 36, 0), group='Mount')

    # swivel and spring steel belt clip
    sw = cyl(15, 3, (0, yB + 2.5, 4), (0, 1, 0)).cut(cyl(3.3, 10, (0, yB, 4), (0, 1, 0)))
    for a in range(0, 360, 30):
        sw = sw.cut(box(1.2, 1.2, 3, (12.6 * math.cos(math.radians(a)), yB + 5.5, 4 + 12.6 * math.sin(math.radians(a)))))
    A.add('swivel', sw, 'Swivel', 'alu', 'mount', (0, 40, 0), group='Mount')
    pts = [(yB + 5.5, 22), (yB + 5.5, -6), (yB + 7.5, -20), (yB + 7.5, -40), (yB + 6.5, -46), (yB + 4.2, -48)]
    t = 1.6; outer = [(y + t, z) for y, z in pts]
    prof = cq.Workplane('YZ').polyline(pts + outer[::-1]).close().extrude(28).translate((-14, 0, 0))
    try: prof = prof.edges('|X').fillet(0.5)
    except Exception: pass
    prof = prof.cut(cyl(3.4, 10, (0, yB + 4, 4), (0, 1, 0)))
    A.add('beltclip', prof, 'Belt clip, spring steel', 'steelBlack', 'mount', (0, 58, 0), step=True, group='Mount')
    A.add('screw14', cyl(5.8, 2.2, (0, yB + 7.6, 4), (0, 1, 0)).union(cyl(3.1, 9, (0, yB, 4), (0, 1, 0))), 'Swivel screw', 'steel', 'mount', (0, 70, 0), group='Mount')

    # inside: battery sled and two 18650 cells
    yc = yB - LID - 9.3 - 0.6
    sled = box(70, 21, 40, (0, yc + 0.4, -19.5)).cut(U(*[cyl(9.6, 72, (-36, yc, z), (1, 0, 0)) for z in (-29, -10)])).cut(box(60, 30, 50, (0, yc + 12, -19.5)))
    A.add('sled', sled, 'Battery sled', 'shellDark', 'batt', (0, 26, -10), group='Inside')
    cells = U(*[cyl(9.2, 65, (-32.5, yc, z), (1, 0, 0)).union(cyl(3, 1.2, (32.5, yc, z), (1, 0, 0))) for z in (-29, -10)])
    A.add('cells', cells, '18650 cells (2)', 'cellBlue', 'batt', (0, 38, -16), group='Inside')
    # main board, ESP32-S3 module, camera, depth sensor, laser
    yP = yB - LID - 2.2
    A.add('pcb', box(72, 1.6, 30, (0, yP, 18)).cut(U(*[cyl(1.6, 4, (sx * 32, yP - 2, 18 + sz * 11), (0, 1, 0)) for sx in (-1, 1) for sz in (-1, 1)])), 'Main board', 'pcb', 'brain', (0, 30, 14), group='Inside')
    A.add('esp', box(18, 3.1, 25.5, (-14, yP - 2.35, 18)).union(box(18, 0.8, 6, (-14, yP - 4.2, 28.5))), 'ESP32-S3 module', 'can', 'brain', (0, 22, 18), group='Inside')
    A.add('chips', U(box(7, 1, 7, (6, yP - 1.3, 12)), box(5, 1, 3, (6, yP - 1.3, 24)), box(3, 1.2, 2, (-30, yP - 1.4, 8)), box(10, 2.5, 6, (-28, yP - 2, 26))), 'Power and charging chips', 'chip', 'pwr', (0, 22, 18), group='Inside')
    A.add('usbc', box(9, 7.4, 3.2, (-28, 2, -H / 2 + WALL + 1.6)), 'USB-C port', 'steel', 'pwr', (0, 0, -14), group='Inside')
    cam = box(24, 1.2, 24, (-22, yF + 6.2, TOP)).union(box(8.5, 4, 8.5, (-22, yF + 4.2, TOP))).union(cyl(4.1, 4.2, (-22, yF + 0.6, TOP), (0, 1, 0)))
    A.add('cam', cam, 'Wide camera', 'camera', 'cam', (0, -6, 0), group='Inside')
    A.add('camlens', cyl(3.2, 0.6, (-22, yF + 0.4, TOP), (0, 1, 0)), 'Camera lens', 'lens', 'cam', (0, -9, 0), group='Inside')
    A.add('tof', box(12, 1.2, 9, (0, yF + 5.2, TOP)).union(box(4.4, 1.6, 2.4, (0, yF + 3.8, TOP))), 'Depth sensor', 'pcbBlack', 'tof', (0, -6, 0), group='Inside')
    las = cyl(6, 18, (20, yF + 1.2, TOP), (0, 1, 0)).union(cyl(5.2, 2.6, (20, yF + 0.8, TOP), (0, 1, 0))).cut(cyl(3.4, 2, (20, yF + 0.2, TOP), (0, 1, 0)))
    for k in range(6): las = las.cut(cyl(6.5, 0.5, (20, yF + 6 + k * 1.6, TOP), (0, 1, 0)).cut(cyl(5.6, 2, (20, yF + 5, TOP), (0, 1, 0))))
    A.add('laser', las, 'Laser projector', 'brass', 'proj', (0, -4, 0), group='Inside')
    A.add('laserlens', cyl(3.4, 0.6, (20, yF + 0.9, TOP), (0, 1, 0)), 'Pattern lens', 'lensGreen', 'proj', (0, -8, 0), group='Inside')
    A.add('imu', box(6, 1, 6, (24, yP - 1.3, 26)), 'Level sensor', 'chip', 'imu', (0, 22, 18), group='Inside')
    A.add('speaker', cyl(8, 3.2, (28, yF + 2.6, -22), (0, 1, 0)).union(cyl(5, 1.4, (28, yF + 5.8, -22), (0, 1, 0))), 'Speaker', 'speaker', 'audio', (0, -4, 0), group='Inside')
    A.add('mics', U(*[box(4, 1, 3, (x, yF + 3.2, 2)) for x in (-36, 36)]), 'Microphones (2)', 'chip', 'audio', (0, -4, 0), group='Inside')
    flex = box(6, 0.3, 26, (-22, yF + 9, TOP - 0)).union(box(6, yP - yF - 9, 0.3, (-22, (yF + 9 + yP) / 2, TOP + 13)))
    A.add('flex', flex, 'Camera cable', 'flex', 'cam', (0, 6, 6), group='Inside')
    A.write()

# ================= CROWN =================
def dome(a, b, c):
    zs = [0, .2, .4, .58, .72, .84, .92, .97, .995]
    w = cq.Workplane('XY'); prev = 0
    for k, zf in enumerate(zs):
        f = math.sqrt(max(1e-4, 1 - zf * zf))
        if k: w = w.workplane(offset=(zf - prev) * c)
        w = w.ellipse(a * f, b * f); prev = zf
    return w.loft(ruled=False)

def ellipsoid_shell(a, b, c, t):
    return dome(a, b, c).cut(dome(a - t, b - t, c - t).translate((0, 0, -0.01)))

def crown():
    A = Asm('crown')
    a, b, c, t = 108.0, 132.0, 132.0, 3.2
    hat = ellipsoid_shell(a, b, c, t)
    # raised ribs over the top
    for x in (-34, 0, 34):
        rib = ellipsoid_shell(a + 3, b + 3, c + 3, 6).intersect(box(9 if x == 0 else 7, 400, 400, (x, 0, 200)))
        hat = hat.union(rib)
    # front brim and the rim all round
    rim = cq.Workplane('XY').add(cq.Solid.makeCylinder(1, 3.2).transformGeometry(cq.Matrix([[a + 14, 0, 0, 0], [0, b + 14, 0, 0], [0, 0, 1, 0]])))
    brim = cq.Workplane('XY').add(cq.Solid.makeCylinder(1, 3.5).transformGeometry(cq.Matrix([[a + 22, 0, 0, 0], [0, b + 70, 0, 0], [0, 0, 1, 0]]))).intersect(box(400, 300, 20, (0, -150, 0)))
    hole = cq.Workplane('XY').add(cq.Solid.makeCylinder(1, 10).transformGeometry(cq.Matrix([[a - t, 0, 0, 0], [0, b - t, 0, 0], [0, 0, 1, -1]])))
    hat = hat.union(rim).union(brim).cut(hole)
    A.add('hat', hat, 'Hard hat (shown for scale)', 'hatYellow', None, (0, 0, 0), group='Hard hat')
    yE = -(b + 70)                       # front edge of the brim
    W, D, H, WALL = 72.0, 36.0, 27.0, 2.0
    z0 = 3.5
    y0 = yE + D / 2 + 3
    pod = rbox(W, D, H, 7, (0, y0, z0 + H / 2), r2=0).faces('<Y').edges().fillet(2.5)
    pod = pod.faces('>Z').shell(-WALL)
    pod = pod.cut(rbox(54, 2.2, 13, 3.5, (0, y0 - D / 2, z0 + H / 2), edge='|Y'))
    pod = pod.cut(cyl(4.4, 6, (-16, y0 - D / 2 - 1, z0 + H / 2), (0, 1, 0))).cut(cyl(6.3, 6, (15, y0 - D / 2 - 1, z0 + H / 2), (0, 1, 0))).cut(box(8.6, 6, 5.6, (0, y0 - D / 2 + 2, z0 + H / 2)))
    for x in (-30, 30): pod = pod.cut(cyl(0.6, 6, (x, y0 - D / 2 - 1, z0 + 6), (0, 1, 0)))
    for sx in (-1, 1):
        for k in range(5): pod = pod.cut(cyl(0.7, 6, (sx * (W / 2 + 1), y0 - 6 + k * 3, z0 + 13), (-sx, 0, 0)))
    pod = pod.cut(rbox(10, 5, 6, 2.4, (24, y0 + 6, z0 + H), edge='|Z'))
    # spring jaw that reaches under the brim
    jaw = rbox(34, 24, 2.2, 3, (0, yE + 12, -2.2 / 2)).union(box(34, 2.4, z0 + 2.2 + 1, (0, yE - 1.2, z0 / 2 - 1.1)).edges('|X').fillet(0.9))
    jaw = jaw.union(box(34, 3, 1.2, (0, yE + 22.5, -2.8)))
    A.add('pod', pod, 'Brim pod', 'shellDark', 'shell', (0, -20, 22), step=True, group='Pod')
    A.add('jaw', jaw, 'Brim clip, spring steel', 'steelBlack', 'shell', (0, -30, -20), step=True, group='Pod')
    A.add('lid', rbox(W - WALL - 0.5, D - WALL - 0.5, 2.4, 6, (0, y0, z0 + H + 0.4)).union(rbox(W - 4, D - 6, 1, 5, (0, y0 + 1, z0 + H + 1.9))), 'Pod lid', 'shell', 'shell', (0, 0, 40), step=True, group='Pod')
    A.add('window', rbox(53.4, 1.2, 12.4, 3.2, (0, y0 - D / 2 + 0.6, z0 + H / 2), edge='|Y'), 'Front window', 'glass', 'shell', (0, -40, 0), group='Pod')
    A.add('switch', rbox(9.4, 4.4, 4, 2, (25, y0 + 6, z0 + H + 0.4), edge='|Z').union(box(3, 2, 2, (23, y0 + 6, z0 + H + 2.6))), 'Privacy switch', 'red', 'priv', (0, 0, 50), group='Pod')
    zc = z0 + WALL + 5
    A.add('board', box(65, 30, 1.6, (0, y0 + 1, zc)).union(box(12, 12, 1.2, (-6, y0 + 1, zc + 1.4))).union(box(9, 7, 3, (-28, y0 + 8, zc + 2.3))), 'Raspberry Pi Zero 2 W', 'pcb', 'brain', (0, 0, 30), group='Inside')
    A.add('sd', box(15, 11, 1, (27, y0 + 8, zc - 1.3)), 'Storage card', 'chip', 'sd', (0, 0, 24), group='Inside')
    A.add('cam', box(24, 1.2, 12, (-16, y0 - D / 2 + 6, z0 + H / 2)).union(cyl(4.1, 4.6, (-16, y0 - D / 2 + 0.8, z0 + H / 2), (0, 1, 0))), 'Wide camera', 'camera', 'cam', (0, -10, 10), group='Inside')
    A.add('camlens', cyl(3.2, 0.6, (-16, y0 - D / 2 + 0.5, z0 + H / 2), (0, 1, 0)), 'Camera lens', 'lens', 'cam', (0, -14, 10), group='Inside')
    A.add('tof', box(12, 1.2, 9, (0, y0 - D / 2 + 5, z0 + H / 2)), 'Depth sensor', 'pcbBlack', 'tof', (0, -10, 10), group='Inside')
    A.add('laser', cyl(6, 20, (15, y0 - D / 2 + 1.2, z0 + H / 2), (0, 1, 0)).union(cyl(5.2, 2.6, (15, y0 - D / 2 + 0.8, z0 + H / 2), (0, 1, 0))), 'Laser projector', 'brass', 'proj', (0, -10, 10), group='Inside')
    A.add('laserlens', cyl(3.4, 0.6, (15, y0 - D / 2 + 0.9, z0 + H / 2), (0, 1, 0)), 'Pattern lens', 'lensGreen', 'proj', (0, -14, 10), group='Inside')
    A.add('imu', box(10, 10, 1.4, (14, y0 + 10, zc + 1.5)), 'Motion sensor', 'chip', 'imu', (0, 0, 34), group='Inside')
    A.add('mics', U(*[box(4, 3, 1, (x, y0 - D / 2 + 3, z0 + 6)) for x in (-30, 30)]).union(box(4, 3, 1, (0, y0 + 12, zc + 1.4))), 'Microphones (3)', 'chip', 'mics', (0, 0, 30), group='Inside')
    A.add('spk', U(*[cyl(7, 3, (sx * (W / 2 - WALL - 1.6), y0, z0 + 13), (-sx, 0, 0)) for sx in (-1, 1)]), 'Speakers (2)', 'speaker', 'spk', (0, 0, 26), group='Inside')
    # rear battery pod on the back rim, with the cable over the top
    yb = b + 8
    bp = rbox(66, 26, 44, 8, (0, yb + 4, 22), edge='|Y').faces('>Y').edges().fillet(4)
    bp = bp.cut(cyl(2.5, 10, (22, yb - 10, 40), (0, 1, 0)))
    A.add('battpod', bp, 'Rear battery pod', 'shellDark', 'batt', (0, 40, 0), step=True, group='Battery')
    A.add('cells', U(*[cyl(10.6, 40, (x, yb + 3, 2), (0, 0, 1)) for x in (-12, 12)]), '21700 cells (2)', 'cellBlue', 'batt', (0, 60, 0), group='Battery')
    path = cq.Workplane('YZ').spline([(yb - 6, 30), (b * 0.4, c * 0.98), (-b * 0.55, c * 0.86), (y0 + D / 2 + 2, z0 + 12)], includeCurrent=False)
    cable = cq.Workplane('XY').add(cq.Solid.makeSphere(2.4, V(0, 0, 0)))  # placeholder fallback
    try:
        sp = cq.Workplane('YZ').workplane(offset=22).spline([(yb - 6, 30), (b * 0.45, c * 1.0 + 3), (-b * 0.6, c * 0.84 + 3), (y0 + D / 2 + 2, z0 + 12)], includeCurrent=False).val()
        circ = cq.Wire.makeCircle(2.2, sp.startPoint(), sp.tangentAt(0))
        cable = cq.Workplane('XY').add(cq.Solid.sweep(circ, [], cq.Wire.assembleEdges([sp])))
    except Exception as e:
        print('cable sweep skipped', e)
    A.add('cable', cable, 'Power cable', 'rubberDark', 'batt', (0, 20, 30), group='Battery')
    A.write()

# ================= SITE CORE =================
def sitecore():
    A = Asm('core')
    W, D, HB, HL, WALL = 470.0, 360.0, 140.0, 52.0, 5.0
    base = rbox(W, D, HB, 22, (0, 0, HB / 2)).faces('<Z').edges().fillet(10).faces('>Z').shell(-WALL)
    base = base.union(rbox(W + 8, D + 8, 12, 25, (0, 0, HB - 6)).cut(rbox(W - 2, D - 2, 14, 21, (0, 0, HB - 6))))   # lip
    for x in (-150, -50, 50, 150):
        base = base.union(rbox(14, 6, HB - 30, 3, (x, -D / 2 - 2, HB / 2 - 5), edge='|Y'))                          # front ribs
    for sx in (-1, 1):
        base = base.cut(rbox(64, 70, 64, 6, (sx * W / 2, 40, 64), edge='|X'))                                            # vent pocket right, gland pocket left
        base = base.union(rbox(66, 74, 66, 8, (sx * (W / 2 - 1), 40, 64), edge='|X').cut(rbox(80, 64, 58, 5, (sx * W / 2, 40, 64), edge='|X')))
    base = base.cut(cyl(28, 20, (W / 2 - 12, 40, 64), (1, 0, 0)))
    for z in range(-20, 21, 6): base = base.union(box(8, 56, 2, (W / 2 - 3, 40, 64 + z)))
    A.add('base', base, 'Rugged case', 'caseBlack', 'case', (0, 0, -40), group='Case')
    lid = rbox(W, D, HL, 22, (0, 0, HB + HL / 2 + 0.5)).faces('>Z').edges().fillet(10).faces('<Z').shell(-WALL)
    lid = lid.union(rbox(W - 70, D - 70, 4, 18, (0, 0, HB + HL + 2))).cut(rbox(W - 90, D - 90, 6, 12, (0, 0, HB + HL + 3)))
    for y in (-60, 0, 60): lid = lid.union(rbox(W - 110, 10, 3, 4, (0, y, HB + HL + 1.5)))
    A.add('lid', lid, 'Case lid', 'caseBlack', 'case', (0, 0, 220), group='Case')
    latch = U(*[rbox(56, 16, 48, 5, (sx * 140, -D / 2 - 10, HB + 2), edge='|Y').cut(box(40, 10, 8, (sx * 140, -D / 2 - 18, HB + 14))) for sx in (-1, 1)])
    A.add('latches', latch, 'Latches (2)', 'latchYellow', 'case', (0, -40, 0), group='Case')
    handle = rbox(150, 26, 24, 11, (0, -D / 2 - 38, HB - 16), edge='|X').union(U(*[rbox(20, 34, 24, 6, (sx * 70, -D / 2 - 18, HB - 16), edge='|Z') for sx in (-1, 1)]))
    A.add('handle', handle, 'Handle', 'rubberDark', 'case', (0, -60, 0), group='Case')
    A.add('valve', cyl(16, 10, (0, -D / 2 - 6, HB + HL / 2), (0, -1, 0)).union(cyl(10, 4, (0, -D / 2 - 16, HB + HL / 2), (0, -1, 0))), 'Pressure valve', 'steelBlack', 'case', (0, -80, 30), group='Case')
    A.add('hinge', cyl(9, W - 80, (-(W - 80) / 2, D / 2 + 6, HB + 1), (1, 0, 0)), 'Hinge', 'caseBlack', 'case', (0, 40, 0), group='Case')
    A.add('feet', U(*[cyl(16, 4, (sx * 180, sy * 130, -3.5), (0, 0, 1)) for sx in (-1, 1) for sy in (-1, 1)]), 'Rubber feet', 'rubberDark', 'case', (0, 0, -70), group='Case')
    # antennas through the lid
    ants = U(*[cyl(9, 6, (sx * 170, 130, HB + HL), (0, 0, 1)).union(cyl(7.5, 18, (sx * 170, 130, HB + HL + 6), (0, 0, 1))).union(cyl(6.5, 120, (sx * 170, 130, HB + HL + 24), (0, 0, 1))).union(cyl(6.5, 0.1, (sx * 170, 130, HB + HL + 144))) for sx in (-1, 1)])
    ants = ants.edges(cq.selectors.RadiusNthSelector(0)).fillet(0.01) if False else ants
    A.add('antennas', ants, 'Antennas (2)', 'rubberDark', 'ant', (0, 0, 280), group='Case')
    # inside: mounting plate and parts
    zf = WALL + 2
    plate = rbox(W - 40, D - 40, 4, 16, (0, 0, zf + 2))
    for p in [(-100, 40), (100, 40), (100, -100), (-120, -110)]:
        plate = plate.cut(cyl(10, 10, (p[0], p[1], zf - 2)))
    A.add('plate', plate, 'Mounting plate', 'plateGray', 'case', (0, 0, 40), step=True, group='Inside')
    # battery with straps
    bx, by = -95, 40
    bat = rbox(210, 140, 92, 6, (bx, by, zf + 4 + 46)).union(U(*[cyl(7, 12, (bx + sx * 70, by - 30, zf + 96), (0, 0, 1)) for sx in (-1, 1)]))
    bat = bat.union(rbox(120, 30, 6, 3, (bx, by + 40, zf + 98)))
    A.add('battery', bat, 'Battery, 12 V LiFePO4', 'batteryBlue', 'batt', (0, 0, 160), group='Inside')
    A.add('terminals', U(*[cyl(4, 8, (bx + sx * 70, by - 30, zf + 108), (0, 0, 1)) for sx in (-1, 1)]), 'Battery terminals', 'copper', 'batt', (0, 0, 180), group='Inside')
    straps = U(*[box(28, 146, 2, (bx + sx * 55, by, zf + 97.5)).union(box(28, 2, 92, (bx + sx * 55, by + 72, zf + 50))).union(box(28, 2, 92, (bx + sx * 55, by - 72, zf + 50))) for sx in (-1, 1)])
    A.add('straps', straps, 'Battery straps', 'strap', 'batt', (0, 0, 170), group='Inside')
    # AI computer: carrier board, Orin NX module, heatsink, fan, NVMe
    cx, cy, zc = 105, 60, zf + 4 + 10
    A.add('carrier', box(100, 80, 1.6, (cx, cy, zc)).union(U(*[box(14, 16, 7, (cx + 47, cy - 30 + k * 20, zc + 4)) for k in range(3)])).union(box(16, 13, 12, (cx + 47, cy + 30, zc + 6))), 'Carrier board', 'pcb', 'brain', (0, 0, 120), group='Inside')
    A.add('standoffs', U(*[cyl(3, 10, (cx + sx * 43, cy + sy * 29, zf + 4), (0, 0, 1)) for sx in (-1, 1) for sy in (-1, 1)]), 'Standoffs', 'brass', 'brain', (0, 0, 100), group='Inside')
    A.add('nvme', box(80, 22, 2.2, (cx - 5, cy - 28, zc + 2)).union(box(30, 18, 1.4, (cx - 20, cy - 28, zc + 3.6))), 'NVMe drive, 2 TB', 'pcbBlack', 'ssd', (0, -40, 130), group='Inside')
    A.add('orin', box(69.6, 45, 1.2, (cx - 8, cy + 14, zc + 7)).union(box(30, 30, 1.8, (cx - 8, cy + 14, zc + 8.6))), 'Jetson Orin NX 16GB', 'pcb', 'brain', (0, 0, 150), group='Inside')
    hs = box(70, 46, 4, (cx - 8, cy + 14, zc + 12))
    for k in range(13): hs = hs.union(box(1.4, 46, 18, (cx - 8 - 33 + k * 5.5, cy + 14, zc + 23)))
    A.add('heatsink', hs, 'Heatsink', 'alu', 'fan', (0, 0, 180), group='Inside')
    fan = rbox(40, 40, 10, 3, (cx - 8, cy + 14, zc + 37)).cut(cyl(18, 12, (cx - 8, cy + 14, zc + 31)))
    blades = U(*[box(15, 4, 1.2, (cx - 8 + 9 * math.cos(math.radians(a)), cy + 14 + 9 * math.sin(math.radians(a)), zc + 37)).rotate((cx - 8, cy + 14, 0), (cx - 8, cy + 14, 1), a) for a in range(0, 360, 51)]).union(cyl(7, 8, (cx - 8, cy + 14, zc + 33)))
    A.add('fan', fan.union(blades), 'Computer fan', 'fanBlack', 'fan', (0, 0, 210), group='Inside')
    # Wi-Fi access point and LTE modem
    rx, ry = 110, -95
    rad = box(120, 80, 1.6, (rx, ry, zf + 14)).union(box(60, 50, 10, (rx - 20, ry, zf + 20))).union(U(*[box(4, 6, 6, (rx + 50, ry - 30 + k * 12, zf + 18)) for k in range(6)]))
    for k in range(8): rad = rad.union(box(1.4, 50, 8, (rx - 46 + k * 7, ry, zf + 29)))
    A.add('radio', rad, 'Wi-Fi 6 radio and LTE modem', 'pcb', 'radio', (0, -60, 120), group='Inside')
    coax = U(*[cyl(1.6, 180, (rx + 50, ry - 30 + k * 60, zf + 20), (0, 0, 1)) for k in range(2)])
    A.add('coax', coax, 'Antenna cables', 'rubberDark', 'ant', (0, -60, 160), group='Inside')
    # power board with fuse, intake fan and filter, cable glands
    px, py = -125, -110
    pb = box(60, 40, 1.6, (px, py, zf + 14)).union(box(22, 14, 18, (px - 12, py + 6, zf + 23))).union(box(12, 30, 10, (px + 22, py, zf + 20))).union(box(16, 8, 10, (px + 8, py - 14, zf + 20)))
    A.add('power', pb, 'Power board and fuse', 'pcb', 'pwr', (0, -60, 110), group='Inside')
    A.add('infan', rbox(15, 60, 60, 4, (W / 2 - WALL - 10, 40, 64), edge='|X').cut(cyl(27, 20, (W / 2 - 20, 40, 64), (1, 0, 0))).union(cyl(10, 15, (W / 2 - WALL - 17.5, 40, 64), (1, 0, 0))), 'Intake fan', 'fanBlack', 'fan', (80, 0, 0), group='Inside')
    A.add('filter', rbox(4, 54, 54, 3, (W / 2 - WALL - 21, 40, 64), edge='|X'), 'Dust filter', 'filter', 'fan', (60, 0, 0), group='Inside')
    gl = U(*[cyl(13, 14, (-W / 2 - 6, 30 + k * 30, 58 + (k % 2) * 4), (1, 0, 0)).union(cyl(9, 10, (-W / 2 - 16, 30 + k * 30, 58 + (k % 2) * 4), (1, 0, 0))) for k in range(2)])
    A.add('glands', gl, 'Cable glands and power in', 'steelBlack', 'pwr', (-80, 0, 0), group='Inside')
    A.write()

if __name__ == '__main__':
    import sys
    for f in (sys.argv[1:] or ['clip', 'crown', 'sitecore']): globals()[f]()
