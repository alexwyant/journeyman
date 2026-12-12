# What makes the house demo legit

Notes from Dec 12, 2026. Short, with sources. Everything below was opened at its source that day.

## 1. Real building models with real MEP

- **buildingSMART Duplex Apartment** (CC BY 4.0). The repo has the architecture model plus separate engineering models: `Duplex_MEP_20110907.ifc` (17.9 MB), `Duplex_Electrical_20121207.ifc` (1.6 MB) and `Duplex_Plumbing_20121113.ifc` (31.6 MB). The README asks for the credit line "BSI (2020) "Duplex Apartment Test Files," buildingSMART International" plus the repo URL, and a note of what we changed. Source: https://github.com/buildingsmart-community/Community-Sample-Test-Files (folder `IFC 2.3.0.1 (IFC 2x3)/Duplex Apartment`).
- The files are stored with Git LFS, so a plain clone only gets pointers. They **do** download from `media.githubusercontent.com/media/buildingsmart-community/Community-Sample-Test-Files/main/...`. That is how this build got them.
- What is in `Duplex_MEP_20110907.ifc` (counted with web-ifc): 47 outlets, 14 switches, 14 ceiling lights, 6 smoke alarms, 2 panels (400 A), 4 toilets, 8 sinks, 2 tubs, 2 showers, 8 valves, 14 radiators, 2 boilers, 2 pumps, 2 thermostats; 427 pipe and conduit runs (cold, hot, waste, roof drain, heating, EMT conduit) and 358 fittings. It lines up with the architecture model exactly (same origin): outlets sit inside the model's walls.
- What is **not** in any Duplex file: the wire. There are boxes and a panel but no cable runs, and no studs. Those stay rule placed and labelled as sample data.
- Other candidates not used yet: the Schependomlaan model and the IfcOpenShell test files. Neither was needed once the Duplex MEP loaded. A wood framed US house with real NM cable runs would be the next step up; none was found under an open license.

## 2. How real products show "what's inside the wall"

Buyers already know these, so the demo uses the same ideas: a record made before drywall, tied to the plan, checked later.

- **Matterport** sells a "permanent, pre-drywall 3D record of every mechanical, wire, and duct" to home builders, to "reduce warranty disputes" with "proof of what's behind the wall." https://matterport.com/industries/residential-building-construction
- **OpenSpace**: walk the site with a 360 camera; images map to floor plans and BIM automatically; Reveal Mode compares "what's there now with what was, revealing what's covered or built over." https://openspace.ai/products
- **Avvir**: laser scans compared with the BIM; out of tolerance elements show where the model says vs where it was built; progress per trade. https://www.geoweeknews.com/news/avvirs-construction-verification-solution-pushes-the-as-built-to-the-bim
- Our difference: those capture the whole site with a camera or scanner after the fact. Journeyman saves each item as the trade installs it, with who, when and depth, and the "before you cut" check reads that.
- Not checked this session: StructionSite, DroneDeploy, Procore BIM. Do not quote them until opened.

## 3. Trade rules used for the sample parts

- Cable through bored holes: NEC 300.4(A)(1) wants 1 1/4 in from the hole to the nearest edge of the stud, or a steel plate at least 1/16 in thick. https://www.ecmag.com/magazine/articles/article-detail/residential-protection-bored-holes-preventing-physical-damage-wiring-dwelling-units
- Pipe: the common trigger for a shield plate is a pipe less than 1 1/4 in from the edge of the framing (IRC P2603.2.1; check the adopted text and local amendments). https://www.jaspector.com/codes/irc-2021/ch26-general-plumbing/protect-pipes-from-nails-and-screws/
- The build applies that rule to the **real** pipe positions: 67 places in the Duplex where a modelled pipe sits closer than 1 1/4 in to a stud face get a nail plate.

## 4. Making it feel live

- Built: a job that plays day by day (frame, drains, water, heat, boxes, wire, drywall, trim). Each item is saved by a named crew member from a phone or Clip at a time, Site Core shows it arrive, and walls close room by room. The page says it is a simulation with sample crew and times.
- Built: the "photo" on each wall card is a render of that wall at rough in, made from the record and labelled as a render.
- Built: "Scan this wall" opens the back camera and draws the wall's record over it. It says plainly the overlay is not lined up (no tracking), and falls back to plain drywall if there is no camera.
- Not done: real rough in photos. Wikimedia Commons could not be reached from the build machine. If Alex wants real photos, drop 3 to 5 CC BY or CC0 rough in photos (electrical, PEX, drain) with their Commons page links into chat.
