"""Journeyman Clip, enclosure v0 (fit check). Units: mm.  Run: python3 cad/clip.py   (needs: pip install cadquery)
Writes STEP (edit in Fusion, Onshape, FreeCAD) and STL (print) to cad/out/.

This is a first printable shell sized around off the shelf parts, so a prototype has a body to go in.
Every size that depends on a part is a parameter below. MEASURE THE REAL PARTS and change the numbers before printing.
Not checked yet: drop strength, sealing, heat, laser safety class, antenna placement.
"""
import cadquery as cq
from cadquery import exporters
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)

# ---- parts this is sized around (change to match what you buy) ----
CELL_D, CELL_L = 18.6, 65.5        # 18650 cell with a little room
BOARD_W, BOARD_H = 30.0, 26.0      # camera and brain board bay (ESP32-S3 camera board)
CAM_D = 8.5                        # camera lens hole
TOF_W, TOF_H = 8.0, 5.0            # depth sensor window
LASER_D = 12.2                     # 12 mm laser module barrel
USB_W, USB_H = 9.4, 3.6            # USB-C opening
INSERT_D = 4.0                     # M3 heat set insert hole
SCREW_D = 3.4                      # M3 clearance
TRIPOD_D = 8.0                     # 1/4-20 heat set insert hole (check your insert)
BELT_T = 6.0                       # thickest belt the clip takes

# ---- body ----
WALL = 2.4
W, H, D = 98.0, 82.0, 30.0         # outside width, height, depth (front to back)
TOP = 19.0                         # centre height of the electronics zone (laser, camera, depth sensor)
BAT = -H/2 + WALL + CELL_D + 0.8   # centre height of the battery zone: two cells side by side, lying along the width
R = 9.0                            # corner radius
LID = 3.0                          # back plate thickness
FIT = 0.25                         # print clearance
LASER_MAX_L = D - WALL - LID - 1.0 # longest laser module that fits front to back. Raise D for a longer one.

def tub():
    outer = cq.Workplane('XY').box(W, H, D, centered=(True, True, False)).edges('|Z').fillet(R).faces('<Z').edges().fillet(2.0)
    inner = cq.Workplane('XY').workplane(offset=WALL).box(W - 2*WALL, H - 2*WALL, D, centered=(True, True, False)).edges('|Z').fillet(R - WALL)
    body = outer.cut(inner)                       # open at +Z (the back). Front face is at Z=0.
    # lid seat
    seat = cq.Workplane('XY').workplane(offset=D - LID).box(W - WALL, H - WALL, LID + 1, centered=(True, True, False)).edges('|Z').fillet(R - WALL/2)
    body = body.cut(seat)
    # screw bosses in the four corners, with insert holes
    bx, by = W/2 - 8.5, H/2 - 8.5
    for sx in (-1, 1):
        for sy in (-1, 1):
            boss = cq.Workplane('XY').workplane(offset=WALL).center(sx*bx, sy*by).circle(4.2).extrude(D - LID - WALL)
            body = body.union(boss).cut(cq.Workplane('XY').workplane(offset=D - LID - 7).center(sx*bx, sy*by).circle(INSERT_D/2).extrude(8))
    # front windows: laser on the left, camera middle, depth sensor right
    front = cq.Workplane('XY')
    body = body.cut(front.center(-27, TOP).circle(LASER_D/2).extrude(WALL + 1))
    body = body.cut(front.center(6, TOP).circle(CAM_D/2).extrude(WALL + 1))
    body = body.cut(front.center(30, TOP).rect(TOF_W, TOF_H).extrude(WALL + 1))
    for i in range(3):                             # mic holes
        body = body.cut(front.center(2 + i*4, TOP - BOARD_H/2 - 4).circle(0.6).extrude(WALL + 1))
    # laser cradle and board posts inside
    cradle = cq.Workplane('XY').workplane(offset=WALL).center(-27, TOP).rect(LASER_D + 5, LASER_D + 5).extrude(14).cut(
        cq.Workplane('XY').workplane(offset=WALL).center(-27, TOP).circle(LASER_D/2).extrude(15))
    body = body.union(cradle)
    for px, py in [(6 + sx*(BOARD_W/2 - 2.5), TOP + sy*(BOARD_H/2 - 2.5)) for sx in (-1, 1) for sy in (-1, 1)]:
        post = cq.Workplane('XY').workplane(offset=WALL).center(px, py).circle(2.4).extrude(5).cut(cq.Workplane('XY').workplane(offset=WALL + 1).center(px, py).circle(0.9).extrude(5))
        body = body.union(post)
    # battery bay: end ribs hold the two cells, a shelf separates them from the electronics
    for x in (-CELL_L/2 - 1.2, CELL_L/2 + 1.2):
        body = body.union(cq.Workplane('XY').workplane(offset=WALL).center(x, BAT).rect(1.6, 2*CELL_D).extrude(CELL_D * 0.7))
    body = body.union(cq.Workplane('XY').workplane(offset=WALL).center(0, BAT + CELL_D + 1.6).rect(CELL_L + 4, 1.6).extrude(CELL_D * 0.7))
    # USB-C on the right side, speaker slots on the left side
    body = body.cut(cq.Workplane('YZ').workplane(offset=W/2 - WALL - 1).center(TOP - 12, D/2).rect(USB_W, USB_H).extrude(WALL + 2))
    for i in range(5):
        body = body.cut(cq.Workplane('YZ').workplane(offset=-W/2 - 1).center(TOP - 6 + i*3.2, D/2).rect(1.4, 12).extrude(WALL + 2))
    return body

def back():
    lid = cq.Workplane('XY').box(W - WALL - 2*FIT, H - WALL - 2*FIT, LID, centered=(True, True, False)).edges('|Z').fillet(R - WALL/2 - FIT)
    bx, by = W/2 - 8.5, H/2 - 8.5
    lid = lid.faces('>Z').workplane().pushPoints([(sx*bx, sy*by) for sx in (-1, 1) for sy in (-1, 1)]).cboreHole(SCREW_D, 6.0, 1.6)
    # boss for the tripod insert and two holes for the belt clip
    lid = lid.union(cq.Workplane('XY').workplane(offset=-6).center(0, TOP + 8).circle(7).extrude(6))
    lid = lid.cut(cq.Workplane('XY').workplane(offset=-6).center(0, TOP + 8).circle(TRIPOD_D/2).extrude(LID + 6))
    for x in (-14, 14):
        lid = lid.union(cq.Workplane('XY').workplane(offset=-3).center(x, TOP - 8).circle(3.8).extrude(3))
        lid = lid.cut(cq.Workplane('XY').workplane(offset=-3).center(x, TOP - 8).circle(INSERT_D/2).extrude(LID + 3))
    return lid

def belt_clip():
    t = 2.6                                         # print in PETG, on its side, for spring
    plate = cq.Workplane('XY').box(40, 22, t, centered=(True, True, False)).edges('|Z').fillet(4)
    plate = plate.faces('>Z').workplane().pushPoints([(-14, 0), (14, 0)]).cboreHole(SCREW_D, 6.0, 1.4)
    bridge = cq.Workplane('XY').workplane(offset=0).center(0, -11 - t/2).box(30, t, BELT_T + 2*t, centered=(True, True, False))
    tongue = cq.Workplane('XY').workplane(offset=BELT_T + t).center(0, -11 - 46/2).box(30, 46, t, centered=(True, True, False)).edges('|Z').fillet(6)
    lip = cq.Workplane('XY').workplane(offset=BELT_T + t - 1.6).center(0, -11 - 46 + 4).box(30, 5, 1.6, centered=(True, True, False))
    return plate.union(bridge).union(tongue).union(lip)

parts = {'clip_body': tub(), 'clip_back': back(), 'clip_belt_clip': belt_clip()}
# fit check: two 18650 cells and a 12 mm laser must not touch the body or the back plate
cells = [cq.Workplane('YZ').workplane(offset=-CELL_L/2).center(BAT + sy*(CELL_D/2 + 0.2), WALL + CELL_D/2 + 0.3).circle(CELL_D/2 - 0.3).extrude(CELL_L - 1) for sy in (-1, 1)]
laser = cq.Workplane('XY').workplane(offset=0.5).center(-27, TOP).circle(LASER_D/2 - 0.2).extrude(LASER_MAX_L)
lid_placed = parts['clip_back'].translate((0, 0, D - LID))
for label, dummy in (('cell 1', cells[0]), ('cell 2', cells[1]), ('laser', laser)):
    for other_name, other in (('body', parts['clip_body']), ('back', lid_placed)):
        v = dummy.intersect(other).val().Volume() if dummy.intersect(other).vals() else 0
        assert v < 1.0, f'{label} hits the {other_name}: {v:.1f} mm3'
print(f'fit check passed: two 18650 cells and a laser up to {LASER_MAX_L:.0f} mm long clear the body and back')
for name, p in parts.items():
    s = p.val()
    assert s.isValid(), name
    bb = s.BoundingBox()
    exporters.export(p, os.path.join(OUT, name + '.step'))
    exporters.export(p, os.path.join(OUT, name + '.stl'), tolerance=0.05, angularTolerance=0.15)
    print(f'{name}: {bb.xlen:.1f} x {bb.ylen:.1f} x {bb.zlen:.1f} mm, {s.Volume()/1000:.1f} cm3 of plastic')
asm = cq.Assembly()
asm.add(parts['clip_body'], name='body', color=cq.Color(0.12, 0.13, 0.14))
asm.add(parts['clip_back'], name='back', loc=cq.Location(cq.Vector(0, 0, D - LID)), color=cq.Color(0.9, 0.65, 0.0))
asm.add(parts['clip_belt_clip'], name='belt_clip', loc=cq.Location(cq.Vector(0, TOP - 8, D)), color=cq.Color(0.6, 0.62, 0.65))
asm.save(os.path.join(OUT, 'clip_assembly.step'))
exporters.export(parts['clip_body'], os.path.join(OUT, 'clip_body.svg'), opt={'projectionDir': (0.6, -0.5, -0.8), 'showHidden': False, 'width': 900, 'height': 600})
exporters.export(parts['clip_body'], os.path.join(OUT, 'clip_body_inside.svg'), opt={'projectionDir': (0.5, -0.6, 0.8), 'showHidden': False, 'width': 900, 'height': 600})
print('wrote', sorted(os.listdir(OUT)))
