# CAD

Real CAD for the hardware, written as scripts so either of us (or either Claude) can change a number and rebuild.

- `clip.py` builds the Clip enclosure: body, back plate and belt clip.
- `crown.py` builds the Crown: a pod that clips on the front brim of a hard hat, plus its lid.
- `sitecore.py` builds the plate that holds the computer, radio, power board and battery inside a bought hard case. It prints in two halves on a 256 mm bed.
- Run any of them with `python3 cad/<name>.py` (needs `pip install cadquery`).
- `out/*.step` open in Fusion, Onshape or FreeCAD. `out/*.stl` go straight to the printer.

All three are version 0, made to check fit. Each script checks that its main parts do not hit the shell.

What they are not: the part sizes and hole patterns are typical values, not measured ones. Measure what you buy and change the numbers at the top of each script. Nothing here is tested for drops, water, heat or laser safety, and clipping anything to a hard hat needs the hat maker's rules checked first.

Still to model: Tool Link, and the Crown's rear battery pod.
