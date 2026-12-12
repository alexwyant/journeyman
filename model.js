/* Journeyman five year model. Every number here is an assumption you can change on the Business page.
   Works in the browser (window.JM) and in Node (module.exports) so the pages and the checks use the same math. */
(function(root){
'use strict';
/* Cloud and site costs. PRICES were opened at the provider's own pricing page on Dec 12 2026 (links on architecture.html).
   USE is our own estimate of how much each worker uses. Change USE as soon as pilots give real numbers. */
const PRICES = {
  storeHot: 0.020,       // $ per GB a month, Google Cloud Storage Standard, US region
  storeArchive: 0.0012,  // $ per GB a month, Google Cloud Storage Archive
  egressSmall: 0.12,     // $ per GB out to the internet, North America, up to 1 TB a month
  egressLarge: 0.08,     // $ per GB out, above 10 TB a month
  gpuHour: 0.7068,       // $ per hour, g2-standard-4 with one NVIDIA L4, on demand
  gpuHourSpot: 0.4230,   // same machine, spot price
  dbNodeHour: 1.23,      // $ per node hour, Spanner Enterprise (regional, includes Spanner Graph)
  dbNodeHourMulti: 3.705,// $ per node hour, Spanner Enterprise Plus (multi region)
  cellSite: 45,          // $ per month, Verizon Business Plus Data Device line, 60 GB premium data
  jetson: 999,           // $ NVIDIA Jetson Orin NX 16GB module at 1,000 units, after the July 2026 price rise
};
const USE = {            // all estimates
  wearUpGB: 5,           // GB a Clip worker sends to the cloud each month (photos, depth key frames, wall point clouds). Raw video stays on Site Core.
  phoneUpGB: 1,          // GB a phone worker sends each month
  hotMonths: 3,          // months new data stays in hot storage before moving to archive
  keptMonths: 36,        // months of history on the books for an average worker (archive grows with time)
  viewGB: 2,             // GB each worker pulls down a month (plans, Genome views)
  wearGpuH: 2,           // cloud GPU hours a month per Clip worker (merging scans into the Genome)
  phoneGpuH: 1.5,        // cloud GPU hours a month per phone worker (plan answers, scan processing)
  otherSmall: 0.40,      // $ a month per worker for servers, search, logs and monitoring, small scale
  otherLarge: 0.25,      // same at large scale
  dbNodes: [0.1, 0.3, 1, 2, 4],      // database size each year in nodes (0.1 = 100 processing units)
  dbMulti: [0, 0, 1, 1, 1],          // 1 = multi region (from year 3)
  platformFixed: [6000, 12000, 36000, 60000, 100000], // $ a year: backups, security tools, staging, estimates
};
function cloud(large){
  const p = PRICES, u = USE, egress = large ? p.egressLarge : p.egressSmall, gpu = large ? p.gpuHourSpot : p.gpuHour, other = large ? u.otherLarge : u.otherSmall;
  const store = gb => gb * u.hotMonths * p.storeHot + gb * (u.keptMonths - u.hotMonths) * p.storeArchive;
  const part = (gb, gpuH) => ({storage: store(gb), egress: u.viewGB * egress, gpu: gpuH * gpu, other});
  const sum = o => o.storage + o.egress + o.gpu + o.other;
  const wear = part(u.wearUpGB, u.wearGpuH), phone = part(u.phoneUpGB, u.phoneGpuH);
  return {wear, phone, wearTotal: sum(wear), phoneTotal: sum(phone), site: p.cellSite};
}
function cloudFixed(){
  return USE.dbNodes.map((n, i)=> n * 730 * 12 * (USE.dbMulti[i] ? PRICES.dbNodeHourMulti : PRICES.dbNodeHour) + USE.platformFixed[i]);
}
const SMALL = cloud(false);
const r2 = v => Math.round(v * 100) / 100;
const DEFAULTS = {
  years: [2027, 2028, 2029, 2030, 2031],
  workers: [80, 900, 6000, 15000, 32000],      // paid workers at the end of each year
  wearShare: [0.25, 0.45, 0.6, 0.65, 0.7],      // share of paid workers on a wearable (rest on the phone plan)
  pricePhone: 29,        // $ per worker per month, phone plan
  priceWear: 49,         // $ per worker per month, Clip plan (hardware included)
  unitCost: 80,          // $ to build one Clip (about $98 in parts at one unit, about $58 at 1,000)
  priceSite: 149,        // $ per active job site per month for Site Core
  workersPerSite: 8,     // paid workers per active site, so sites = workers / 8
  siteCost: 1350,        // $ to build one Site Core (target at volume with the Jetson Orin NX 16GB at $999; the prototype is about $1,950)
  siteLife: 36,          // months a Site Core lasts
  unitLife: 24,          // months a wearable lasts in the field
  spares: 0.15,          // extra units for swaps and repairs
  cloudWear: r2(SMALL.wearTotal),   // $ per Clip worker per month, from cloud() at small scale prices (safe side)
  cloudPhone: r2(SMALL.phoneTotal), // $ per phone worker per month, same
  cloudFixed: cloudFixed(),         // $ per year: database and platform that does not grow with each worker
  siteNet: PRICES.cellSite,         // $ per active site per month: a cellular data line for Site Core
  siteMode: 'loan',      // how Site Core is paid for: 'loan' (box on loan), 'sell' (sold up front), 'fee' (loan plus a one time setup fee)
  sitePrice: 1950,       // $ sale price of a Site Core when sold (a guess)
  setupFee: 750,         // $ one time setup fee per new site in 'fee' mode (a guess)
  feesPct: 0.05,         // payments and support, share of revenue
  opex: [180000, 700000, 2200000, 5200000, 10500000], // people, office, sales and R&D per year
  exitMultiple: 5,       // company value as a multiple of annual recurring revenue
};
function run(a){
  a = Object.assign({}, DEFAULTS, a || {});
  const rows = []; let prevW = 0, prevWear = 0, prevSites = 0, cash = 0, low = 0, fleet = 0, siteFleet = 0;
  a.years.forEach((y, i)=>{
    const w = a.workers[i], ws = a.wearShare[i];
    const avg = (prevW + w) / 2, avgWear = (prevWear + w * ws) / 2, avgPhone = avg - avgWear;
    const avgSites = avg / a.workersPerSite, sitesEnd = w / a.workersPerSite;
    const recurring = 12 * (avgPhone * a.pricePhone + avgWear * a.priceWear + avgSites * a.priceSite);
    const wearEnd = w * ws;
    const need = Math.ceil(wearEnd * (1 + a.spares));
    const replaced = Math.round(fleet * Math.min(1, 12 / a.unitLife));
    const build = Math.max(0, need - fleet) + replaced;
    fleet = Math.max(fleet, need);
    const newSites = Math.max(0, Math.ceil(sitesEnd) - Math.ceil(prevSites));
    let siteBuild, siteHwCost, oneTime = 0;
    if(a.siteMode === 'sell'){
      // the customer buys the box; we build a few extra for warranty swaps. Replacing an old box is the owner's cost.
      siteBuild = Math.ceil(newSites * (1 + a.spares));
      siteHwCost = siteBuild * a.siteCost;
      oneTime = newSites * a.sitePrice;
    } else {
      const siteNeed = Math.ceil(sitesEnd * (1 + a.spares));
      siteBuild = Math.max(0, siteNeed - siteFleet) + Math.round(siteFleet * Math.min(1, 12 / a.siteLife));
      siteFleet = Math.max(siteFleet, siteNeed);
      siteHwCost = 12 * (1 + a.spares) * avgSites * a.siteCost / a.siteLife; // wear and tear, spread over each box's life
      if(a.siteMode === 'fee') oneTime = newSites * a.setupFee;
    }
    const revenue = recurring + oneTime;
    const hwCash = build * a.unitCost + siteBuild * a.siteCost;
    const hwCost = 12 * (1 + a.spares) * avgWear * a.unitCost / a.unitLife + siteHwCost;
    const cloud = 12 * (avgWear * a.cloudWear + avgPhone * a.cloudPhone + avgSites * a.siteNet) + a.cloudFixed[i];
    const fees = revenue * a.feesPct;
    const cogs = hwCost + cloud + fees;
    const gross = revenue - cogs;
    const opex = a.opex[i];
    const ebitda = gross - opex;
    cash += revenue - cloud - fees - hwCash - opex;
    low = Math.min(low, cash);
    const arr = 12 * (w * ((1 - ws) * a.pricePhone + ws * a.priceWear) + sitesEnd * a.priceSite);
    rows.push({year:y, workers:w, wearers:Math.round(wearEnd), sites:Math.round(sitesEnd), newSites, arr, revenue, oneTime, cogs, gross, margin: revenue ? gross / revenue : 0, opex, ebitda, unitsBuilt:build, sitesBuilt:siteBuild, hwCash, cloud, cash, value: arr * a.exitMultiple});
    prevW = w; prevWear = wearEnd; prevSites = sitesEnd;
  });
  const wearUnit = {price:a.priceWear, hw:a.unitCost / a.unitLife, cloud:a.cloudWear, fees:a.priceWear * a.feesPct};
  wearUnit.margin = wearUnit.price - wearUnit.hw - wearUnit.cloud - wearUnit.fees;
  const phoneUnit = {price:a.pricePhone, cloud:a.cloudPhone, fees:a.pricePhone * a.feesPct};
  phoneUnit.margin = phoneUnit.price - phoneUnit.cloud - phoneUnit.fees;
  const siteUnit = {price:a.priceSite, hw:a.siteMode === 'sell' ? 0 : a.siteCost * (1 + a.spares) / a.siteLife, net:a.siteNet, fees:a.priceSite * a.feesPct};
  siteUnit.margin = siteUnit.price - siteUnit.hw - siteUnit.net - siteUnit.fees;
  return {a, rows, peakCashNeed: -low, wearUnit, phoneUnit, siteUnit};
}
const money = (n, d)=>{ const v = Math.abs(n), s = n < 0 ? '-' : '';
  if(v >= 1e6) return s + '$' + (v / 1e6).toFixed(d == null ? 1 : d) + 'M';
  if(v >= 1e3) return s + '$' + Math.round(v / 1e3) + 'K';
  return s + '$' + Math.round(v); };
const api = {DEFAULTS, PRICES, USE, cloud, run, money};
if(typeof module === 'object' && module.exports) module.exports = api; else root.JM = api;
})(this);
