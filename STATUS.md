# Where we are

Updated 2026-12-12. Whoever works on this (a person or their AI helper) updates this file at the end of every session.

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
