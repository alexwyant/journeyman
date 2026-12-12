# House model

`house.json` and `house.bin` are built by `tools/build-house.mjs` from the Duplex Apartment architecture model (`Duplex_A_20110907.ifc`).
`mep.json` and `mep.bin` are built by `tools/build-mep.mjs` from the same project's engineering model (`Duplex_MEP_20110907.ifc`).

Source: BSI (2020) "Duplex Apartment Test Files", buildingSMART International, CC BY 4.0.
https://github.com/buildingsmart-community/Community-Sample-Test-Files
The IFC files are in Git LFS; download them from `https://media.githubusercontent.com/media/buildingsmart-community/Community-Sample-Test-Files/main/IFC%202.3.0.1%20(IFC%202x3)/Duplex%20Apartment/<file>`.

Changes we made: converted to triangles for the web and recentred. Pipe runs are reduced to centre lines at their modelled outside size, and fittings are drawn as joints between them. Valves, pumps, lights and smoke alarms are drawn as simple shapes at their real position and size.

From the models: walls, floors, roof, rooms, doors, windows, stairs, furniture, outlets, switches, lights, smoke alarms, panels, plumbing fixtures, valves, radiators, boilers, pumps, and every pipe and conduit run.
Added by rule (not in the models, and the page says so): studs, cable runs from each real box to the real panel, bored holes, and nail plates where a real pipe sits within 1 1/4 in of a stud face. The `boxes`, `cables` and `pipes` arrays in `house.json` are the older rule placed sample and are no longer used by `site.html`.
