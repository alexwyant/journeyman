# Where we are

Updated 2026-12-12 (version 1.7). Whoever works on this (a person or their AI helper) updates this file at the end of every session.

**Where it stands:** Ready to show. Demos page walks through five demos in order (Genome, live job site, app, projector, savings calculator). Hardware page has 3D models and parts lists for the Clip, Crown, Tester Link, Site Core and Room Harness. Every page shares one menu and a footer that links to every page.

**New Dec 11:** Trades page: a different direction from cameras and projectors. Small modules on tools crews already own (Tool Link battery adapter, Nail Check for framers, Torque Record for electricians, Press Proof for plumbers, Charge Record for HVAC) that check the work and save it to the Genome. Recommended start: Tool Link plus Nail Check.

**Cleanup Dec 11 (afternoon):** Home and Products pages rewritten short around Genome, Site Core and the Clip. Hardware models rebuilt to look like real products. Business model now uses the current prices and includes Site Core revenue (year 5: about $23.7M recurring, 82% gross margin, $1.3M peak cash, all assumptions). Plan and Trades pages trimmed.

**Investor pass Dec 11 (later):** New `investors.html`: the whole case on one page with stage stated plainly (concept, no prototype, no customers), bottom up market, model table, competition, raise plan, risks and sources. Every outside number was re-checked at its source; the unverified "81%" stat is gone. Name ideas and open questions were moved off public pages. `tools/check.py` is the bar for "ready" (see the brief). Old `app-demo.html` removed.

**Job site demo rebuilt:** `site.html` is now a real two family house in 3D (the buildingSMART Duplex Apartment model, CC BY 4.0). Stages: framing, rough in, closed up, see through. Tap a wall to see what is in it. Studs, wiring and pipes are sample data placed by rule inside the model's real stud walls; the page says so.

**Not done yet:** deeper hardware models (insides, exploded views). No ducts in the house demo (the Duplex heats with radiators).

**Name ideas (not public):** Sightline, Trueline, Topout and others were listed on the site before; pick one, then check trademark and domain.

**Evening Dec 11:** Lineup cut after Alex's review: Tester Link dropped as hardware (the Clip or a phone reads any meter instead) and Room Harness parked until he has watched how electricians pull wire. Hardware page now shows Clip, Crown and Site Core only. Crown is a small pod on the brim, not a module in the hat. The house demo got brick, wood and concrete textures, cover plates and workers that look like people. First real CAD is in `cad/` (Clip, Crown pod, Site Core plate), all version 0 for fit checks.

**Alex's direction:** one device every trade can use comes first. Get the design solid before building a prototype.

**Next:** Show it to your brother and get his read on the numbers. Pick a name. Talk to 2 or 3 electricians about the Clip and the Genome before building hardware.

**Night Dec 11 (walkthrough fixes, PR "Real CAD, 3D wall, product cards"):** Hardware page now loads real CadQuery assemblies (`cad/assembly.py` writes `cad/out/clip|crown|core.glb` + `.json`): tap a part to highlight and focus, dots to hide parts, Pull apart, See inside, Cut in half, Front/Side/Top views, zoom and turn buttons, steady scroll zoom. Site Core moved to Jetson Orin NX 16GB ($999 list at 1,000 units after NVIDIA's July 2026 price rise), so Site Core build cost in `model.js` went from $450 to $1,350 and the model's peak cash need rose from about $1.2M to about $4.3M. Decide: charge a setup fee, sell the box, or keep it on loan. Genome demo is now a 3D wall built to real sizes (`wall3d.js`). Home page uses a render of it (`img/wall-see-through.jpg`); product pictures in `img/` are renders of the CAD. Products page is cards. Trades page rewritten around what the worker gets; Tool Link parked as a nice to have.
**Next:** Alex reviews the PR and merges. Then: better materials and details on the CAD, insulation and HVAC in the 3D wall.

**Live house demo, Dec 12 (PR "Live house demo, real MEP, worker first copy"):** `site.html` now uses the Duplex's real engineering model (`Duplex_MEP_20110907.ifc`, via `tools/build-mep.mjs` into `data/mep.*`): 47 outlets, 14 switches, lights, panels, fixtures, valves, radiators, boilers and 427 real pipe and conduit runs with 337 fittings, in their modelled places and sizes. Still sample data by rule: studs, cable runs, bored holes, and nail plates (placed where a real pipe sits within 1 1/4 in of a stud face). The job plays over 8 days (frame, drains, water, heat, boxes, wire, drywall, trim); each item is saved by a named crew member with phone or Clip and time. Tap a wall: it opens up, the card says what is inside, who, when and how deep, with a render of the wall before drywall. Before you cut, Owner view with systems and shutoff pins, and Scan this wall (camera overlay, not tracked, falls back with no camera). Research notes in `docs/research-live-demo.md`.
**Worker first copy, Dec 12:** Home, Products and Investors now lead with what the worker gets (find what's in the wall, layout without a tape, answers hands free, proof of his own work on callbacks), and say plainly it is a tool for him, not a camera on him. A worker buying the $29 app himself is listed as an untested idea. Prices unchanged.
**Next for the demo:** real CC rough in photos pinned to walls (Commons was blocked from the build machine; drop 3 to 5 with their links), real cable runs if an open model with NM cable turns up, a tracked AR version of Scan this wall on a phone.
**Business plan branch, Dec 12 (PR "Business plan, architecture and Site Core switch"):**
- New `architecture.html`: data flow (phone, Clip, Crown > Site Core > cloud > people), Site Core offline first, Google Cloud as the one provider (Spanner Graph for the Genome, Cloud Storage with archive, L4 GPUs), Genome record model, security, privacy (faces blurred, no scoring, worker owns his log), compliance path, and real costs. Prices were opened at Google, Verizon and Notebookcheck (Jetson) on Dec 12 and live in `JM.PRICES` in `model.js`; usage per worker is an estimate in `JM.USE`.
- `model.js`: cloud costs now come from those prices: $2.55 per Clip worker and $1.80 per phone worker a month (small scale, used every year to stay safe; large scale is $1.75 and $1.14), plus database and platform ($7K a year in year 1, $230K in year 5) and a $45 a month cell line per site. This drops year 5 gross margin to 68% and raises peak cash (box on loan) from $4.3M to $6.8M. The cell line is the biggest new cost; sites with their own internet would save it.
- `business.html`: Site Core switch (loan, sell, loan plus setup fee) with sale price and setup fee as guess inputs, plus a per site unit economics card. Defaults ($1,950 sale, $750 fee): peak cash $6.8M loan, $1.0M sell, $4.0M fee. On loan, cash is still falling at the end of 2031.
- `plan.html` rewritten: problem worker first, five phases with go or stop gates, go to market (Hudson Valley electricians, unions and trade schools, supply houses), hiring order, funding (bootstrap, $1.5M seed, about $8M Series A, estimate), risks, and the $30M plus outcome with PlanGrid, Levelset and Samsara as comparables.
- For whoever edits `investors.html`: BLS now shows 821,000 electricians (2025), not 818,700 (2024). Its model numbers update on their own from `model.js`.
- **Decide:** how Site Core is paid for. Selling it cuts peak cash the most.

**Walking crews, Dec 12 (PR "Walking crews on the live job site", version 1.6):** `site.html` now has people walking the house. Each worker is a low poly person built in code (hard hat in the trade colour, tool belt, boots, a tool in hand at work) with a walk cycle; name tag shows on hover or tap. Paths come from the real walls: each floor is sliced 50 cm up into a 10 cm grid, so people go through doorways and up the real stairs, and from one unit to the other they walk outside. Each day the plan sends a worker from the van to stop after stop (nearest first), they face the wall and work (kneel for low boxes, reach up for lights) while items appear, a line flies to Site Core as each item is saved, and they walk back out the front door when done (plumbers leave mid morning on wire day). More crew: Omar (heating helper), Nate (electrician), Rosa (painter, day 8); busy days have up to 8 people. Tap a worker or their name in On site today: card with what they are doing, items saved today and their device; the camera follows them until you drag. Clock runs 7 job minutes a second (was 26) so walking reads as walking; Fast is 4x. Rendering stops when the tab is hidden or the demo is scrolled off screen.
**Next for the demo:** more natural people (a rigged model with real animation), carry things (sheets of drywall, pipe), ladders for ceiling work, people avoid each other.

**Name ideas (Dec 12, not public).** Quick web checks only, no trademark search yet.
1. Witnessmark: the mark a tradesman leaves so the next person knows where things go. No construction tech hit.
2. Lath: the strips behind old plaster; what is behind the wall. No hit.
3. Wallsight: says what it does, see into the wall. No hit.
4. Marrow: what is inside the bones of a building. No hit.
5. Keelson: the inner backbone of a ship. No hit, a bit obscure.
6. Studbook: a breeding record for horses, fits the Genome idea. No hit.
7. Truewall: plain and honest. Close to TRUFAST Walls, a wall panel maker.
8. Inwall: short. A stud finder app called insideWall exists.
9. Lintel: the beam over an opening. Lintelic, a construction app, is close.
10. Kerf: the width of a saw cut. A woodworking cut list app uses it.
Ruled out after checks: Joist (contractor invoicing app), Datum (DATUM+ Field OS), Housebook (construction documentation app), Keel (pre development platform), Truss (YC company), Sightline (sounds like Siteline, construction billing), Trueline, Roughin (blueprint app).
**Top 3:** Witnessmark, Lath, Wallsight.

**The app, full of data, Dec 12 (PR "The app with a full job in it", version 1.7, includes the siding change):** `app.html` is rebuilt as the shipped app on the finished Duplex, in a phone frame or a tablet layout (same app, wider screen; on a real phone it fills the screen). Screens: Job home (100% recorded, counts by system, trades, open flags, today's saves), Find (search with answers, e.g. "shutoff kitchen", "circuit 7", "drain bath 2"), Rooms and walls (floor plan, room plan, each wall drawn to true scale with studs, boxes, pipes, cable, nail plates, holes and dimensions; tap anything for its card), Before you cut (tap a spot: safe, careful or stop with distances), Owner record (systems, shutoffs and panels, panel directory, inspection and warranty dates marked sample), Crew (each person's day). Data comes from `jobdata.js`, a shared module that builds the record from `data/house.json` and `data/mep.json`. Real: rooms, walls, every MEP item and pipe run. Sample: studs, cables, holes, nail plates, circuits, crew, times, dates, flags. "Scan this wall" (camera overlay) is gone from `site.html`; the wall card now has "Open this wall in the app" (`app.html#wall=N&room=ID`). The old worker and foreman sync demo is replaced. Product picture `img/app.png` is a screenshot of the new app.
**Next for the app:** `site.html` still keeps its own crew and times, so the same wall can show different times in the two demos; move site.html onto `jobdata.js`. Real photos pinned to walls. Pinch zoom on the wall drawing. A print or PDF of the owner record.

## Decisions so far
- The big bet is **Building Genome**: a permanent record of everything inside a building's walls, added by every trade while they work, that goes with the building when it's sold.
- **Site Core** is the job site box that runs the AI for every phone and hat on site and builds the Genome. Pitched at about $1,200, or $149 a month.
- Phone apps come first to win crews and collect data, then our own hardware.
- The **Clip** on the work belt is the main device for every trade (not everyone wears a hard hat). Crown is the hard hat version.
- Planned prices (untested): Site Core $149 per site a month, Clip $49 per worker a month with hardware, phone app $29 per user a month.
- Electricians are the first trade to test with; the product has to work for every trade.
- Name: Journeyman is a working name. Chalkline was turned down. New ideas still needed.

## Open questions
- Start with Tool Link plus Nail Check, or the Clip?
- Which electricians or contractors will test it this winter?
- New construction first, or remodel and service?
- The name.
