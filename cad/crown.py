"""Journeyman Crown, brim pod v0 (fit check). Units: mm.  Run: python3 cad/crown.py   (needs: pip install cadquery)
A small pod that clips on the front brim of a hard hat like a headlamp. The battery rides in a second pod at the back.
Sizes that depend on parts are parameters. MEASURE THE REAL PARTS and your hat's brim before printing.
Not checked yet: whether clipping anything to a hard hat is allowed by the hat maker and site rules, drops, sealing, laser safety.
"""
import cadquery as cq
from cadquery import exporters
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); os.makedirs(OUT, exist_ok=True)

BOARD_W, BOARD_D = 52.0, 22.0      # compute board bay (width, front to back)
CAM_D, LASER_D = 8.5, 12.2         # camera lens hole, 12 mm laser module
TOF_W, TOF_H = 8.0, 5.0            # depth sensor window
BRIM_T = 3.5                       # brim thickness at the front edge. Measure your hat.
BRIM_GRIP = 22.0                   # how far the jaws reach onto the brim
INSERT_D, SCREW_D = 3.2, 2.7       # M2.5 heat set insert, M2.5 clearance
WALL, FIT = 2.0, 0.25
W, H, D = 70.0, 26.0, 30.0         # pod outside: width, height, front to back
LID = 2.4

def pod():
    outer = cq.Workplane('XY').box(W, D, H, centered=(True, True, False)).edges('|Z').fillet(7).faces('<Z').edges().fillet(1.5)
    inner = cq.Workplane('XY').workplane(offset=WALL).box(W - 2*WALL, D - 2*WALL, H, centered=(True, True, False)).edges('|Z').fillet(5)
    b = outer.cut(inner)                                   # open on top, front face is at -Y
    b = b.cut(cq.Workplane('XY').workplane(offset=H - LID).box(W - WALL, D - WALL, LID + 1, centered=(True, True, False)).edges('|Z').fillet(6))
    for sx in (-1, 1):                                     # two lid screw bosses
        b = b.union(cq.Workplane('XY').workplane(offset=WALL).center(sx*(W/2 - 6), D/2 - 6).circle(3.2).extrude(H - LID - WALL))
        b = b.cut(cq.Workplane('XY').workplane(offset=H - LID - 6).center(sx*(W/2 - 6), D/2 - 6).circle(INSERT_D/2).extrude(7))
    front = cq.Workplane('XZ').workplane(offset=D/2 - WALL - 1)   # looking at the front wall
    b = b.cut(front.center(-20, H/2).circle(LASER_D/2).extrude(WALL + 2))
    b = b.cut(front.center(2, H/2).circle(CAM_D/2).extrude(WALL + 2))
    b = b.cut(front.center(22, H/2).rect(TOF_W, TOF_H).extrude(WALL + 2))
    # brim clip under the pod: a fixed upper jaw (the pod floor) and a sprung lower jaw
    jaw = cq.Workplane('XY').workplane(offset=-BRIM_T - 2.2).center(0, D/2 - BRIM_GRIP/2 - 4).box(30, BRIM_GRIP, 2.2, centered=(True, True, False)).edges('|Z').fillet(3)
    web = cq.Workplane('XY').workplane(offset=-BRIM_T - 2.2).center(0, -D/2 + 3 + 1.2).box(30, 2.4, BRIM_T + 2.2 + 1, centered=(True, True, False))
    return b.union(jaw).union(web)

def lid():
    l = cq.Workplane('XY').box(W - WALL - 2*FIT, D - WALL - 2*FIT, LID, centered=(True, True, False)).edges('|Z').fillet(6 - FIT)
    return l.faces('>Z').workplane().pushPoints([(sx*(W/2 - 6), D/2 - 6) for sx in (-1, 1)]).cboreHole(SCREW_D, 5.0, 1.2)

parts = {'crown_pod': pod(), 'crown_lid': lid()}
board = cq.Workplane('XY').workplane(offset=WALL + 3).center(0, 2).box(BOARD_W, BOARD_D, 1.6, centered=(True, True, False))
laser = cq.Workplane('XZ').workplane(offset=D/2 - 1).center(-20, H/2).circle(LASER_D/2 - 0.2).extrude(-(D - 2*WALL - 1))
for label, dummy in (('board', board), ('laser', laser)):
    hit = dummy.intersect(parts['crown_pod']); v = hit.val().Volume() if hit.vals() else 0
    assert v < 1.0, f'{label} hits the pod: {v:.1f} mm3'
print('fit check passed: the board bay and a laser up to %d mm long clear the pod' % (D - 2*WALL - 1))
for name, p in parts.items():
    s = p.val(); assert s.isValid(), name; bb = s.BoundingBox()
    exporters.export(p, os.path.join(OUT, name + '.step')); exporters.export(p, os.path.join(OUT, name + '.stl'), tolerance=0.05, angularTolerance=0.15)
    print(f'{name}: {bb.xlen:.1f} x {bb.ylen:.1f} x {bb.zlen:.1f} mm, {s.Volume()/1000:.1f} cm3 of plastic')
