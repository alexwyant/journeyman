# House model

`house.json` and `house.bin` are built by `tools/build-house.mjs` from the Duplex Apartment architecture model.

Source: BSI (2020) "Duplex Apartment Test Files", buildingSMART International, CC BY 4.0.
https://github.com/buildingsmart-community/Community-Sample-Test-Files

Changes we made: converted to triangles for the web and recentred. Walls, floors, roof, rooms, doors, windows, stairs and furniture are from the model. Studs, wiring and pipes are not in the source model. The build script places them inside the model's stud walls by simple trade rules, and the page says so.
