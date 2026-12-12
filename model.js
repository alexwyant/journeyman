/* Journeyman five year model. Every number here is an assumption you can change on the Business page.
   Works in the browser (window.JM) and in Node (module.exports) so the pages and the checks use the same math. */
(function(root){
'use strict';
const DEFAULTS = {
  years: [2027, 2028, 2029, 2030, 2031],
  workers: [80, 900, 6000, 15000, 32000],      // paid workers at the end of each year
  wearShare: [0.25, 0.45, 0.6, 0.65, 0.7],      // share of paid workers on a wearable (rest on the phone plan)
  pricePhone: 29,        // $ per worker per month, phone plan
  priceWear: 49,         // $ per worker per month, Clip plan (hardware included)
  unitCost: 80,          // $ to build one Clip (about $98 in parts at one unit, about $58 at 1,000)
  priceSite: 149,        // $ per active job site per month for Site Core (box on loan)
  workersPerSite: 8,     // paid workers per active site, so sites = workers / 8
  siteCost: 1350,        // $ to build one Site Core (target at volume with the Jetson Orin NX 16GB at $999; the prototype is about $1,950)
  siteLife: 36,          // months a Site Core lasts
  unitLife: 24,          // months a wearable lasts in the field
  spares: 0.15,          // extra units for swaps and repairs
  cloudWear: 4,          // $ per Clip worker per month: storage and AI (Site Core does the heavy work on site)
  cloudPhone: 2,         // $ per phone worker per month: AI
  feesPct: 0.05,         // payments and support, share of revenue
  opex: [180000, 700000, 2200000, 5200000, 10500000], // people, office, sales and R&D per year
  exitMultiple: 5,       // company value as a multiple of annual recurring revenue
};
function run(a){
  a = Object.assign({}, DEFAULTS, a || {});
  const rows = []; let prevW = 0, prevWear = 0, cash = 0, low = 0, fleet = 0, siteFleet = 0;
  a.years.forEach((y, i)=>{
    const w = a.workers[i], ws = a.wearShare[i];
    const avg = (prevW + w) / 2, avgWear = (prevWear + w * ws) / 2, avgPhone = avg - avgWear;
    const avgSites = avg / a.workersPerSite, sitesEnd = w / a.workersPerSite;
    const revenue = 12 * (avgPhone * a.pricePhone + avgWear * a.priceWear + avgSites * a.priceSite);
    const wearEnd = w * ws;
    const need = Math.ceil(wearEnd * (1 + a.spares));
    const replaced = Math.round(fleet * Math.min(1, 12 / a.unitLife));
    const build = Math.max(0, need - fleet) + replaced;
    fleet = Math.max(fleet, need);
    const siteNeed = Math.ceil(sitesEnd * (1 + a.spares));
    const siteBuild = Math.max(0, siteNeed - siteFleet) + Math.round(siteFleet * Math.min(1, 12 / a.siteLife));
    siteFleet = Math.max(siteFleet, siteNeed);
    const hwCash = build * a.unitCost + siteBuild * a.siteCost;
    const hwCost = 12 * (1 + a.spares) * (avgWear * a.unitCost / a.unitLife + avgSites * a.siteCost / a.siteLife); // wear and tear, spread over each unit's life
    const cloud = 12 * (avgWear * a.cloudWear + avgPhone * a.cloudPhone);
    const fees = revenue * a.feesPct;
    const cogs = hwCost + cloud + fees;
    const gross = revenue - cogs;
    const opex = a.opex[i];
    const ebitda = gross - opex;
    cash += revenue - cloud - fees - hwCash - opex;
    low = Math.min(low, cash);
    const arr = 12 * (w * ((1 - ws) * a.pricePhone + ws * a.priceWear) + sitesEnd * a.priceSite);
    rows.push({year:y, workers:w, wearers:Math.round(wearEnd), sites:Math.round(sitesEnd), arr, revenue, cogs, gross, margin: revenue ? gross / revenue : 0, opex, ebitda, unitsBuilt:build, hwCash, cash, value: arr * a.exitMultiple});
    prevW = w; prevWear = wearEnd;
  });
  const wearUnit = {price:a.priceWear, hw:a.unitCost / a.unitLife, cloud:a.cloudWear, fees:a.priceWear * a.feesPct};
  wearUnit.margin = wearUnit.price - wearUnit.hw - wearUnit.cloud - wearUnit.fees;
  const phoneUnit = {price:a.pricePhone, cloud:a.cloudPhone, fees:a.pricePhone * a.feesPct};
  phoneUnit.margin = phoneUnit.price - phoneUnit.cloud - phoneUnit.fees;
  return {a, rows, peakCashNeed: -low, wearUnit, phoneUnit};
}
const money = (n, d)=>{ const v = Math.abs(n), s = n < 0 ? '-' : '';
  if(v >= 1e6) return s + '$' + (v / 1e6).toFixed(d == null ? 1 : d) + 'M';
  if(v >= 1e3) return s + '$' + Math.round(v / 1e3) + 'K';
  return s + '$' + Math.round(v); };
const api = {DEFAULTS, run, money};
if(typeof module === 'object' && module.exports) module.exports = api; else root.JM = api;
})(this);
