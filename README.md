# Journeyman

Tools for trade crews. The first product is **Crown**, a module that clips on a hard hat: it answers questions out loud from the job's own plans, projects the layout on the wall, records what goes inside every wall and checks the work before inspection. Everything feeds one record of the job, the **Site Brain** app.

Working name. Name shortlist: Chalkline (pick), Sightline, Trueline, Brim, Topout.

## The site

Plain HTML, CSS and JavaScript. No build step, no installs.

| Page | What it is |
| --- | --- |
| `index.html` | The pitch: problem, what it does, products, where we fit, the business in one look |
| `product.html` | Every product, what the software adds, prototype parts, privacy rules, roadmap |
| `demo.html` | Interactive 3D simulation of the hard hat on a framed wall (three.js) |
| `business.html` | Customer, pricing, unit economics, five year model with sliders, go to market, risks, funding, team, names |
| `model.js` | The model math, shared by the pages |
| `style.css` | Shared look |

Open `index.html` in a browser to view it locally.

## Publish with GitHub Pages

Settings > Pages > Deploy from a branch > `main` / root. The site appears at `https://alexwyant.github.io/journeyman/`.

## Status, December 2026

- Concept stage. The 3D demo is a simulation drawn to scale. The projector and the see through view are not built.
- Site Brain app v0.4 runs locally (worker and foreman screens, answers from plan PDFs, photo checks, issues, daily report).
- Next: 15 crew interviews, phone pilots with 5 crews, first prototype hat (about $187 in parts).
- Every financial number is an assumption until crews pay.
