"""Crown fit test kit. Units: mm. Run: python3 cad/crown_test.py
Prints a quick brim gauge first (5 clips, gaps 2.5 to 4.5 mm), then the test pod with the clip built in.
1. Print gauge.stl (about 10 min). Push each clip onto the front edge of your hard hat brim. The one that slides on
   with a firm push and does not wiggle is your gap.
2. Set GAP below to that number, rerun, print pod_test.stl and lid_test.stl.
Outputs go to cad/out/print/. Print in PETG or PLA, 0.2 mm, 3 walls. Gauge and lid need no supports. The pod prints upright with tree supports
(build plate only) under the clip.
This is a fit test only: no electronics, not drop or heat tested.
"""
import os
import cadquery as cq

GAP = 3.5          # brim thickness you measured with the gauge
JAW = 22.0         # how far the clip reaches under the brim
T = 2.4            # clip wall
W, D, H, WALL = 72.0, 36.0, 27.0, 2.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'print')
os.makedirs(OUT, exist_ok=True)

def c_profile(gap, jaw, width, top=0.0):
    """C clip seen from the side (Y = back, Z = up), brim top at z = 0, brim front edge at y = 0."""
    pts = [(-T, top), (-T, -gap - T), (jaw, -gap - T), (jaw, -gap + 0.6), (jaw - 2.5, -gap), (0, -gap), (0, 0), (0, top)]
    if top == 0.0:
        pts = [(-T, T), (-T, -gap - T), (jaw, -gap - T), (jaw, -gap + 0.6), (jaw - 2.5, -gap), (0, -gap), (0, 0), (jaw * 0.6, 0), (jaw * 0.6, T)]
    return cq.Workplane('YZ').polyline(pts).close().extrude(width).translate((-width / 2, 0, 0))

def gauge():
    parts = None
    for i, g in enumerate([2.5, 3.0, 3.5, 4.0, 4.5]):
        c = c_profile(g, 14.0, 16.0).translate((0, i * 30.0, 0))
        try:
            c = c.union(cq.Workplane('XY').text(f'{g}', 5, 0.8, font='Sans').rotate((0, 0, 0), (1, 0, 0), 0).translate((0, i * 30.0 + 7, T + 0.35)))
        except Exception:
            for k in range(int(round((g - 2.0) * 2))):   # fallback: notches count the half millimetres
                c = c.cut(cq.Workplane('XY').box(1.2, 2, 2).translate((-6 + k * 2.4, i * 30.0 + 10, T)))
        parts = c if parts is None else parts.union(c)
    return parts

def pod():
    y0 = D / 2 + 0.0                   # pod sits on the brim, its front face flush with the brim edge
    body = cq.Workplane('XY').box(W, D, H).edges('|Z').fillet(7).faces('<Y').edges().fillet(2.5).translate((0, y0, H / 2))
    body = body.faces('>Z').shell(-WALL)
    body = body.cut(cq.Workplane('XY').box(54, 2.2, 13).edges('|Y').fillet(3.5).translate((0, 0, H / 2)))
    body = body.cut(cq.Workplane('XZ').circle(4.4).extrude(-8).translate((-16, -2, H / 2)))
    body = body.cut(cq.Workplane('XZ').circle(6.3).extrude(-8).translate((15, -2, H / 2)))
    body = body.cut(cq.Workplane('XY').box(8.6, 8, 5.6).translate((0, 2, H / 2)))
    for x in (-30, 30): body = body.cut(cq.Workplane('XZ').circle(0.6).extrude(-8).translate((x, -2, 6)))
    body = body.cut(cq.Workplane('XY').box(10, 5, 8).edges('|Z').fillet(2.4).translate((24, y0 + 6, H)))
    for sx in (-1, 1):                   # lid screw bosses
        for sy in (-1, 1):
            b = cq.Workplane('XY').circle(3.2).extrude(H - 3).translate((sx * (W / 2 - 7), y0 + sy * (D / 2 - 7), 0))
            body = body.union(b).cut(cq.Workplane('XY').circle(1.25).extrude(10).translate((sx * (W / 2 - 7), y0 + sy * (D / 2 - 7), H - 10)))
    clip = c_profile(GAP, JAW, 40.0, top=WALL)
    return body.union(clip)

def lid():
    l = cq.Workplane('XY').box(W, D, 2.4).edges('|Z').fillet(7)
    for sx in (-1, 1):
        for sy in (-1, 1):
            l = l.cut(cq.Workplane('XY').circle(1.7).extrude(5).translate((sx * (W / 2 - 7), sy * (D / 2 - 7), -2.5)))
    return l.cut(cq.Workplane('XY').box(10.6, 5.6, 5).edges('|Z').fillet(2.6).translate((24, 6, 0)))

if __name__ == '__main__':
    # lay the clip parts on their side (the C profile flat on the plate) so nothing needs supports
    cq.exporters.export(gauge().rotate((0, 0, 0), (0, 1, 0), 90), os.path.join(OUT, 'gauge.stl'))
    cq.exporters.export(pod(), os.path.join(OUT, 'pod_test.stl'))   # upright; turn on tree supports (build plate only) for the clip
    cq.exporters.export(lid(), os.path.join(OUT, 'lid_test.stl'))
    print('wrote', sorted(os.listdir(OUT)))
