# Working on this repo

Alex and his brother are building this together, each with their own Claude. This file is the shared brief, so either Claude can pick up where the other left off.

- Read `STATUS.md` first. Update it at the end of every session: what changed, what's next, any decision made. Keep it short.
- The site is plain HTML, CSS and JavaScript. No build step. It publishes from `main` to GitHub Pages, so anything pushed to `main` is public. Business numbers on the pages are public too.
- Work on a branch and open a pull request for anything big, so the other person can look first. Small fixes can go straight to `main`.
- Pages: `index.html` home, `product.html` products, `hardware.html` 3D models with parts and costs, `genome.html` Building Genome demo, `app.html` worker and foreman app demo, `demo.html` 3D hard hat demo, `business.html` model, `plan.html` plan and roadmap. `app-demo.html` is the older app demo.
- 3D uses three.js r128 from cdnjs. Keep each page self contained.
- Writing style: plain English, short, no jargon, no dashes as punctuation in page copy. Numbers that are guesses must say so.
- Nothing here should hold secrets, API keys or anyone's personal info.
