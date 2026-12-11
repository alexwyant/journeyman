# CAD

Real CAD for the hardware, written as scripts so either of us (or either Claude) can change a number and rebuild.

- `clip.py` builds the Clip enclosure, version 0. Run `python3 cad/clip.py` (needs `pip install cadquery`).
- `out/*.step` open in Fusion, Onshape or FreeCAD. `out/*.stl` go straight to the printer. `clip_assembly.step` shows the parts together.

What v0 is: a printable shell sized around off the shelf parts (two 18650 cells, a 12 mm laser module up to 23 mm long, a camera board bay, a depth sensor window, USB-C, M3 heat set inserts, a tripod insert, a belt clip). The script checks that the cells and laser do not hit the shell.

What v0 is not: the part sizes are from typical parts, not measured ones. Measure what you buy and change the numbers at the top. Nothing here is tested for drops, water, heat or laser safety.

Still to model: Crown brim pod, Site Core case, Tool Link.
