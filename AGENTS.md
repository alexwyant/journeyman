# Working on this repo

Alex and his brother are building this together, each with their own AI helper. This file is the shared brief, so either helper can pick up where the other left off.

- Read `STATUS.md` first. Update it at the end of every session: what changed, what's next, any decision made. Keep it short.
- The site is plain HTML, CSS and JavaScript. No build step. It publishes from `main` to GitHub Pages, so anything pushed to `main` is public. Business numbers on the pages are public too.
- Every change goes through a pull request: make a branch, push it, open a pull request, and let the other person look before it is merged. Nothing is pushed straight to `main`. The pull request form lists what to check first.
- Pages: `index.html` home, `product.html` products, `hardware.html` 3D models with parts and costs, `demos.html` hub for the demos, `genome.html` Building Genome demo, `site.html` live job site in 3D on a real house model (data in `data/`, built by `tools/build-house.mjs`, credit line on the page must stay), `app.html` the app on the finished house (phone and tablet layout, data built by `jobdata.js` from `data/`), `demo.html` 3D projector demo, `savings.html` savings calculator, `business.html` model, `investors.html` investor brief (the whole case on one page, every outside number linked to its source), `plan.html` plan and roadmap, `trades.html` tool modules for each trade (Tool Link, Nail Check, Torque Record, Press Proof).
- `cad/` holds real CAD as CadQuery scripts (`clip.py`, `crown.py`, `sitecore.py`) with STEP and STL output in `cad/out/`. Change a number at the top and rerun. They are version 0 fit checks, not tested parts.
- Lineup: Clip, Crown, Site Core, plus Tool Link ideas on the Trades page. Tester Link and Room Harness were cut on Dec 11; do not bring them back without Alex asking.
- Every change that goes to `main` bumps `VERSION` (and `UPDATED`) at the top of `nav.js`: 1.5 then 1.6 and so on, or 1.5.1 for a tiny fix. It shows as a small pill in the menu bar and in the footer so anyone can tell which version they are looking at.
- `nav.js` builds the menu and footer on every page. Add a new page to `PAGES` there and it links from everywhere.
- 3D uses three.js r128 from cdnjs. Keep each page self contained.
- Keep pages short. Alex wants clean pages with few words: one idea per section, one or two lines per card.
- `model.js` is the five year model behind `business.html`: Clip $49 per worker, phone $29, Site Core $149 per site at one site per 8 workers. Keep prices the same on every page.
- Writing style: plain English, short, no jargon, no dashes as punctuation in page copy. Numbers that are guesses must say so.
- Nothing here should hold secrets, API keys or anyone's personal info.

## What "ready" means

A page is ready only when all of these are true. Do not tell Alex or his brother something is ready before then.

- `python3 tools/check.py` passes: links work, menu and footer on every page, word budgets, no retired names or prices, every headline statistic has a source link or says it is an estimate.
- Every outside number was opened at its source in this session, and the page links that source. If you could not confirm it, remove it.
- Every page was looked at on a phone (390 wide) and a desktop (1440 wide): no errors, no sideways scroll, nothing overlapping.
- The stage is stated honestly: concept, no prototype, no customers. No page may imply otherwise.
- No internal notes on public pages (name ideas, open questions, things to decide). Those go in `STATUS.md`.
