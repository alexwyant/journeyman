/* One menu and one footer for every page, so everything links to everything.
   Each page has <nav class="nav"> with <div class="links" id="links"></div>, and <footer id="foot"></footer>.
   Add a new page to PAGES and it shows up everywhere. */
(function(){
// Site version: bump on every change that goes to main (see AGENTS.md). Shown in the menu bar and the footer.
const VERSION = '1.6.1', UPDATED = 'Dec 12, 2026';
'use strict';
const PAGES = [
  {f:'index.html', t:'Home', d:'The pitch in one page', top:1},
  {f:'product.html', t:'Products', d:'Every product and what it does', top:1},
  {f:'hardware.html', t:'Hardware', d:'3D models with every part and cost', top:1},
  {f:'trades.html', t:'Trades', d:'A tool for each trade that checks the work', top:1},
  {f:'demos.html', t:'Demos', d:'Everything you can click through', top:1},
  {f:'genome.html', t:'Building Genome', d:'See inside a finished wall', demo:1},
  {f:'site.html', t:'Live job site', d:'Site Core and a whole crew, live', demo:1},
  {f:'app.html', t:'Worker and foreman app', d:'Phone and foreman screen, in sync', demo:1},
  {f:'demo.html', t:'Projector on a wall', d:'The layout projector, in 3D', demo:1},
  {f:'savings.html', t:'Savings calculator', d:'What a crew gets back, line by line', demo:1},
  {f:'business.html', t:'Business', d:'Pricing, unit economics, five year model', top:1},
  {f:'investors.html', t:'Investors', d:'The whole case on one page, with sources', top:1},
  {f:'plan.html', t:'Plan', d:'The full plan, start to a large outcome'},
  {f:'architecture.html', t:'Architecture', d:'How the data works, security and costs'},
];
const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
const cur = PAGES.find(p=>p.f===here);
const inDemos = cur && cur.demo;
const logo = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 44c0-14 10-26 24-26s24 12 24 26z" fill="#FFC400"/><rect x="4" y="44" width="56" height="7" rx="3" fill="#FFC400"/><rect x="26" y="24" width="12" height="6" rx="2" fill="#15171A"/><rect x="10" y="56" width="44" height="4" fill="#16B862"/></svg>';
const brand = document.querySelector('.nav .brand');
if(brand && !brand.querySelector('svg')) brand.insertAdjacentHTML('afterbegin', logo);
const links = document.getElementById('links');
if(links){
  links.innerHTML = PAGES.filter(p=>p.top).map(p=>`<a href="${p.f}"${p.f===here || (p.f==='demos.html' && inDemos) ? ' aria-current="page"' : ''}>${p.t}</a>`).join('')
    + `<a class="btn y" href="genome.html" style="min-height:40px;margin-left:8px">See the Genome</a>`;
  let menu = document.querySelector('.nav .menu');
  if(!menu){
    menu = document.createElement('button'); menu.className = 'menu'; menu.type = 'button'; menu.textContent = 'Menu'; menu.setAttribute('aria-controls','links'); menu.setAttribute('aria-expanded','false');
    links.parentNode.insertBefore(menu, links);
    menu.addEventListener('click', ()=>{ const o = links.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  }
}
// "Next" link at the bottom of each demo page, so you can walk through them in order
const demos = PAGES.filter(p=>p.demo), di = demos.findIndex(p=>p.f===here);
const foot = document.getElementById('foot');
if(foot){
  const next = di>=0 ? demos[(di+1)%demos.length] : null;
  foot.innerHTML = `<div class="wrap fnav">
    ${next?`<a class="fnext" href="${next.f}"><small>Next demo</small><b>${next.t}</b><span>${next.d}</span></a>`:''}
    <div class="fgrid">${PAGES.map(p=>`<a href="${p.f}"${p.f===here?' aria-current="page"':''}><b>${p.t}</b><span>${p.d}</span></a>`).join('')}</div>
    <p class="fsmall"><b>Version ${VERSION}</b> · updated ${UPDATED}. Concept stage. Nothing here is for sale yet, and figures marked as estimates are not measured.</p></div>`;
}
const navEl = document.querySelector('.nav');
if(navEl && !navEl.querySelector('.ver')) (navEl.querySelector('.brand') || navEl).insertAdjacentHTML('beforeend', `<span class="ver" title="Site version, updated ${UPDATED}">v${VERSION}</span>`);
window.JM_VERSION = VERSION;
const st = document.createElement('style');
st.textContent = `
.fnav{display:flex!important;flex-direction:column;flex-wrap:nowrap!important;justify-content:flex-start!important;gap:18px;padding-top:28px;border-top:1px solid var(--line)}
.fnext{display:flex;flex-direction:column;gap:2px;padding:18px 20px;border-radius:12px;background:var(--ink);color:#fff;text-decoration:none;max-width:420px}
.fnext small{color:var(--hat);font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12px}.fnext b{font:800 26px var(--display);text-transform:uppercase}.fnext span{opacity:.75;font-size:14px}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;align-items:start;width:100%}
.fgrid a{display:flex;flex-direction:column;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);text-decoration:none;color:var(--ink)}
.fgrid a[aria-current]{border-color:var(--ink)}.fgrid b{font-size:15px}.fgrid span{font-size:13px;color:var(--quiet)}
.fsmall{font-size:13px;color:var(--quiet);margin:0}
.nav .ver{font:700 11px var(--body);letter-spacing:.04em;color:var(--quiet);border:1px solid var(--line);border-radius:999px;padding:3px 8px;margin-left:8px;white-space:nowrap;align-self:center}
@media(max-width:600px){.fgrid{grid-template-columns:1fr 1fr}.fgrid span{display:none}}`;
document.head.appendChild(st);
window.JM_PAGES = PAGES;
})();
