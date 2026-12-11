"""Journeyman Site Core, inside mounting plate v0. Units: mm.  Run: python3 cad/sitecore.py   (needs: pip install cadquery)
Site Core goes in a bought waterproof hard case, so the part to design is the plate that holds everything inside it.
The plate prints in two halves on a 256 mm printer bed. Hole patterns are parameters: MEASURE YOUR BOARDS AND CASE first.
Not checked yet: heat with the lid shut, battery restraint in a drop, cable glands.
"""
import cadquery as cq
from cadquery import exporters
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); os.makedirs(OUT, exist_ok=True)

PLATE_W, PLATE_D, PLATE_T = 360.0, 240.0, 4.0     # inside floor of the case. Measure your case.
JETSON = (86.0, 58.0)       # AI computer carrier board hole pattern (x, y). Measure your board.
RADIO = (120.0, 80.0)       # Wi-Fi access point hole pattern
PWR = (60.0, 40.0)          # power board hole pattern
BATT = (200.0, 130.0)       # battery footprint (12 V LiFePO4), held by two straps
STANDOFF_H, INSERT_D = 8.0, 4.0                   # M3 heat set inserts in the standoffs
STRAP_W, STRAP_T = 28.0, 4.0

def standoffs(wp, centre, pattern):
    pts = [(centre[0] + sx*pattern[0]/2, centre[1] + sy*pattern[1]/2) for sx in (-1, 1) for sy in (-1, 1)]
    posts = cq.Workplane('XY').workplane(offset=PLATE_T).pushPoints(pts).circle(4.5).extrude(STANDOFF_H)
    holes = cq.Workplane('XY').workplane(offset=PLATE_T + STANDOFF_H - 6).pushPoints(pts).circle(INSERT_D/2).extrude(7)
    return wp.union(posts).cut(holes)

plate = cq.Workplane('XY').box(PLATE_W, PLATE_D, PLATE_T, centered=(True, True, False)).edges('|Z').fillet(12)
bc = (-PLATE_W/2 + BATT[0]/2 + 14, 0)             # battery on the left
for sx in (-1, 1):                                # corner fences and strap slots for the battery
    for sy in (-1, 1):
        plate = plate.union(cq.Workplane('XY').workplane(offset=PLATE_T).center(bc[0] + sx*(BATT[0]/2 + 2), bc[1] + sy*(BATT[1]/2 - 14)).box(4, 24, 14, centered=(True, True, False)))
    plate = plate.cut(cq.Workplane('XY').center(bc[0] + sx*BATT[0]/4, bc[1] + BATT[1]/2 + 8).box(STRAP_W, STRAP_T, PLATE_T*3))
    plate = plate.cut(cq.Workplane('XY').center(bc[0] + sx*BATT[0]/4, bc[1] - BATT[1]/2 - 8).box(STRAP_W, STRAP_T, PLATE_T*3))
rx = PLATE_W/2 - 75
plate = standoffs(plate, (rx, 62), JETSON)
plate = standoffs(plate, (rx, -52), RADIO)
plate = standoffs(plate, (rx - 0, 6), PWR) if False else standoffs(plate, (bc[0] + BATT[0]/2 + 46, 88), PWR)
vent = [(rx - 30 + i*10, 62) for i in range(7)]   # air path under the computer
plate = plate.cut(cq.Workplane('XY').pushPoints(vent).slot2D(34, 4, 90).extrude(PLATE_T))
for x in (-PLATE_W/2 + 14, PLATE_W/2 - 14):       # four screws into the case floor
    for y in (-PLATE_D/2 + 14, PLATE_D/2 - 14):
        plate = plate.cut(cq.Workplane('XY').center(x, y).circle(2.3).extrude(PLATE_T))
s = plate.val(); assert s.isValid()
left = plate.intersect(cq.Workplane('XY').center(-PLATE_W/4, 0).box(PLATE_W/2, PLATE_D + 2, 60))
right = plate.intersect(cq.Workplane('XY').center(PLATE_W/4, 0).box(PLATE_W/2, PLATE_D + 2, 60))
for name, p in (('sitecore_plate', plate), ('sitecore_plate_left', left), ('sitecore_plate_right', right)):
    v = p.val(); assert v.isValid(), name; bb = v.BoundingBox()
    exporters.export(p, os.path.join(OUT, name + '.step')); exporters.export(p, os.path.join(OUT, name + '.stl'), tolerance=0.08, angularTolerance=0.2)
    print(f'{name}: {bb.xlen:.1f} x {bb.ylen:.1f} x {bb.zlen:.1f} mm, {v.Volume()/1000:.1f} cm3 of plastic')
assert max(left.val().BoundingBox().xlen, left.val().BoundingBox().ylen) <= 250, 'half does not fit a 256 mm bed'
print('each half fits a 256 mm printer bed')
