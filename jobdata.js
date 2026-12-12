/* The job record for the Duplex, shared by the live job site and the app.
   Real: rooms, walls and every outlet, switch, light, panel, fixture, valve, radiator, pipe and conduit run (data/mep.json, from the house's engineering model).
   Sample, placed by rule: studs, cable runs, bored holes, nail plates, crew, times, circuits, flags and dates. */
(function(root){
'use strict';
const IN=.0254;
// crew: first name, trade, device, colour. Names are made up.
const CREW={F1:{nm:'Mike',n:'Framer',d:'phone',c:0xE07A1F,tr:'frame'},F2:{nm:'Dave',n:'Framer',d:'phone',c:0xE07A1F,tr:'frame'},
  P1:{nm:'Luis',n:'Plumber',d:'phone',c:0x1F6FD1,tr:'plumb'},P2:{nm:'Tom',n:'Plumber helper',d:'phone',c:0x1F6FD1,tr:'plumb'},
  H1:{nm:'Carla',n:'Heating tech',d:'Clip',c:0xC2362B,tr:'hvac'},H2:{nm:'Omar',n:'Heating helper',d:'Clip',c:0xC2362B,tr:'hvac'},
  E1:{nm:'Sam',n:'Electrician',d:'Clip',c:0xF2C200,tr:'elec'},E2:{nm:'Jake',n:'Apprentice',d:'Clip',c:0xF2C200,tr:'elec'},E3:{nm:'Nate',n:'Electrician',d:'Clip',c:0xF2C200,tr:'elec'},
  D1:{nm:'Ray',n:'Drywall',d:'phone',c:0x7A5BC7,tr:'dry'},D2:{nm:'Ana',n:'Drywall',d:'phone',c:0x7A5BC7,tr:'dry'},
  R1:{nm:'Rosa',n:'Painter',d:'phone',c:0x2FA39A,tr:'paint'},L1:{nm:'Pat',n:'Foreman',d:'phone',c:0x15171A,tr:'lead'}};
const DAYS=[{n:'Frame',crew:['F1','F2','L1']},{n:'Drains',crew:['P1','P2']},{n:'Water',crew:['P1','P2']},{n:'Heat',crew:['H1','H2','L1']},{n:'Boxes',crew:['E1','E2','E3']},{n:'Wire',crew:['E1','E2','E3','P1','P2','L1']},{n:'Drywall',crew:['D1','D2']},{n:'Trim',crew:['P1','P2','E1','E2','H1','H2','R1','L1']}];
// work days of the sample job (a Monday start, weekend skipped)
const DATES=['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06','2026-11-09','2026-11-10','2026-11-11'];
const TYPE={'Interior - Partition (92mm Stud)':'Interior wall, 2x4 studs','Interior - Plumbing (152mm Stud)':'Plumbing wall, 2x6 studs','Interior - Furring (152 mm Stud)':'Wet wall, 2x6 studs','Interior - Furring (38 mm Stud)':'Furring wall','Exterior - Brick on Block':'Outside wall, 2x6 studs with lap siding','Party Wall - CMU Residential Unit Dimising Wall':'Party wall, block','Foundation - Concrete (417mm)':'Foundation, concrete','Foundation - Concrete (435mm)':'Foundation, concrete'};
const SYS={cold:'Cold water',hot:'Hot water',waste:'Drain',storm:'Roof drain',heat:'Heating pipe',conduit:'Conduit'};
const COL={lumber:0xd9b27c,box:0x2b6fd6,cable:0xf2c200,plate:0x7d858c,cold:0x2a78d6,hot:0xd93a2b,waste:0x8f8a7c,storm:0x9fb0bd,heat:0xc27a3a,conduit:0x8d969e};
const TRADES={frame:'Framing',plumb:'Plumbing',hvac:'Heating',elec:'Electrical',dry:'Drywall',paint:'Paint',lead:'Foreman'};

const inch=m=>{const q=Math.max(0,Math.round(m/IN*8)/8),w=Math.floor(q),f=q-w,F={.125:'1/8',.25:'1/4',.375:'3/8',.5:'1/2',.625:'5/8',.75:'3/4',.875:'7/8'}[f];return (w?w:'')+(F?(w?' ':'')+F:(w?'':'0'))+' in';};
const ft=m=>{const t=Math.round(m*39.3701);const f=Math.floor(t/12),i=t%12;return f?(i?f+' ft '+i+' in':f+' ft'):i+' in';};
const hm=m=>{const h=Math.floor(m/60),mm=Math.floor(m%60);return (h>12?h-12:h||12)+':'+String(mm).padStart(2,'0')+(h>=12?' pm':' am');};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WK=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const dateOf=day=>{const d=new Date(DATES[day-1]+'T12:00:00');return d;};
const dlabel=day=>{const d=dateOf(day);return WK[d.getDay()]+' '+MON[d.getMonth()]+' '+d.getDate();};
const when=(day,m)=>dlabel(day)+', '+hm(m);
function rnd(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}

function build(H,E){
  const J={H,E,rooms:[],walls:[],segs:[],recs:[],ents:[],circuits:[],flags:[],feed:[]};
  const rooms=H.rooms.map(r=>Object.assign({},r,{name:r.name==='Room'?'Stair':r.name}));
  rooms.forEach(r=>{r.label=r.name+', unit '+r.unit;r.floor=r.min[1];r.ceil=Math.min(r.max[1],r.min[1]+2.62);r.segs=[];r.loose=[];});
  const room=id=>rooms.find(r=>r.id===id);J.room=room;J.rooms=rooms;
  const roomNear=(p,lvl)=>{let b=null,bd=1e9;rooms.forEach(r=>{if(r.lvl!==lvl)return;const d=Math.max(0,r.min[0]-p[0],p[0]-r.max[0])+Math.max(0,r.min[2]-p[2],p[2]-r.max[2]);if(d<bd){bd=d;b=r;}});return b;};
  J.roomNear=roomNear;
  const walls=H.walls.filter(w=>/stud|ext|party/.test(w.kind)&&w.max[1]-w.min[1]>1.2);J.walls=walls;
  // a wall seen from one room: the part of the wall inside that room, drawn as the person in the room sees it
  rooms.forEach(r=>walls.forEach(w=>{const ax=w.ax,oa=2-ax;
    if(Math.min(w.max[1],r.max[1])-Math.max(w.min[1],r.min[1])<1.5)return;
    const d1=Math.abs(w.max[oa]-r.min[oa]),d2=Math.abs(w.min[oa]-r.max[oa]);if(Math.min(d1,d2)>.2)return;
    const lo=Math.max(w.min[ax],r.min[ax]),hi=Math.min(w.max[ax],r.max[ax]);if(hi-lo<.45)return;
    const sgn=d1<d2?1:-1,flip=(ax===0&&sgn<0)||(ax===2&&sgn>0);
    const s={id:r.id+'-'+w.i,room:r,w,ax,oa,sgn,lo,hi,flip,len:hi-lo,floor:Math.max(r.floor,w.min[1]),ctr:(w.min[oa]+w.max[oa])/2,th:w.th};
    s.top=Math.min(r.ceil,w.max[1]);s.ht=s.top-s.floor;
    s.face=s.ctr+sgn*w.th/2;
    J.segs.push(s);r.segs.push(s);}));
  J.segs.forEach(s=>{const other=J.segs.find(o=>o.w===s.w&&o.sgn!==s.sgn&&Math.min(o.hi,s.hi)-Math.max(o.lo,s.lo)>.3);
    s.other=other?other.room:null;
    s.name=s.w.kind==='ext'?'Outside wall':s.w.kind==='party'?'Party wall to unit '+(s.room.unit==='A'?'B':'A'):other?'Wall to '+(other.room.name==='Stair'?'the stair':other.room.name):'Inside wall';
    s.type=TYPE[s.w.type]||s.w.type;});
  // letters A, B, C... going round each room
  rooms.forEach(r=>{const c=[(r.min[0]+r.max[0])/2,(r.min[2]+r.max[2])/2];r.segs.forEach(s=>{const m=s.ax===0?[(s.lo+s.hi)/2,s.ctr]:[s.ctr,(s.lo+s.hi)/2];s.ang=Math.atan2(m[1]-c[1],m[0]-c[0]);});r.segs.sort((a,b)=>a.ang-b.ang);
    const seen={};r.segs.forEach((s,i)=>{s.tag=String.fromCharCode(65+i);seen[s.name]=(seen[s.name]||0)+1;});
    });
  J.seg=id=>J.segs.find(s=>s.id===id);

  // ---------- records: every piece, the day it went in, who saved it ----------
  const recs=J.recs,add=r=>{r.id=recs.length;recs.push(r);return r;};
  const unitOf=(rid,p,lvl)=>{const r=rid&&room(rid);if(r)return r.unit;const n=roomNear(p,Math.max(lvl,1));return n?n.unit:'A';};
  const IDAY={tub:2,shower:2,valve:3,boiler:4,pump:4,panel:5,outlet:5,switch:5,tstat:5,radiator:8,toilet:8,sink:8,light:8,smoke:8};
  E.items.forEach((it,i)=>{const r=it.room||(roomNear(it.c,Math.max(it.lvl,1))||{}).id;add({L:'item',i,it,k:it.k,tr:it.tr,day:IDAY[it.k],w:it.w,room:r,unit:unitOf(r,it.c,it.lvl),lvl:it.lvl});});
  // pipes become runs: one per system, room and wall
  const runs={};E.pipes.forEach((p,i)=>{const mid=p.a.map((v,k)=>(v+p.b[k])/2),lv=Math.max(p.lvl,1),r=p.room||(roomNear(mid,lv)||{}).id,key=p.k+'|'+r+'|'+p.w+'|'+p.lvl;
    (runs[key]=runs[key]||{k:p.k,room:r,w:p.w,lvl:p.lvl,ps:[],len:0,od:0}).ps.push(i);runs[key].len+=p.len;runs[key].od=Math.max(runs[key].od,p.od);});
  Object.values(runs).forEach(u=>{const fits=E.joints.filter(j=>j.k===u.k&&u.ps.some(i=>{const p=E.pipes[i];return Math.hypot(...j.p.map((v,k)=>v-p.a[k]))<.08||Math.hypot(...j.p.map((v,k)=>v-p.b[k]))<.08;})).length;
    add({L:'run',k:u.k,tr:u.k==='heat'?'hvac':u.k==='conduit'?'elec':'plumb',day:{waste:2,storm:2,cold:3,hot:3,heat:4,conduit:5}[u.k],w:u.w,room:u.room,unit:unitOf(u.room,E.pipes[u.ps[0]].a,u.lvl),lvl:u.lvl,ps:u.ps,len:u.len,od:u.od,fits,below:u.lvl<1});});
  E.cables.forEach((c,i)=>{let len=0;for(let k=1;k<c.pts.length;k++)len+=Math.hypot(...c.pts[k].map((v,j)=>v-c.pts[k-1][j]));const rm=roomNear(c.pts[0],Math.max(c.lvl,1));
    add({L:'cable',i,c,k:c.k,tr:'elec',day:6,w:c.w,room:rm&&rm.id,unit:rm?rm.unit:'A',lvl:c.lvl,len});});
  E.plates.forEach((p,i)=>{const w=H.walls[p.w],rm=roomNear(p.p,w.lvl);add({L:'plate',i,p,k:'plate',tr:'plumb',day:6,w:p.w,room:rm&&rm.id,unit:rm?rm.unit:'A',lvl:w.lvl});});
  const studWalls=H.walls.filter(w=>w.kind==='stud'&&w.max[1]-w.min[1]>1.2);
  studWalls.forEach(w=>{const c=[(w.min[0]+w.max[0])/2,w.min[1]+1,(w.min[2]+w.max[2])/2],rm=roomNear(c,w.lvl),n=H.studs.filter(s=>s[6]===w.i&&s[4]>.5).length;
    add({L:'stud',k:'stud',tr:'frame',day:1,w:w.i,room:rm&&rm.id,unit:rm?rm.unit:w.unit,lvl:w.lvl,n});
    add({L:'dry',k:'dry',tr:'dry',day:7,w:w.i,room:rm&&rm.id,unit:rm?rm.unit:w.unit,lvl:w.lvl});});
  // trim: devices and cover plates go on the boxes set on day 5
  recs.filter(r=>r.L==='item'&&/outlet|switch/.test(r.k)).forEach(r=>{add({L:'trim',k:'trim',of:r.id,tr:'elec',day:8,w:r.w,room:r.room,unit:r.unit,lvl:r.lvl});});
  rooms.filter(r=>r.name!=='Stair').forEach(r=>{add({L:'paint',k:'paint',tr:'paint',day:8,room:r.id,unit:r.unit,lvl:r.lvl,w:-1});
    [1,4,6].forEach(d=>{if(rnd(r.id.charCodeAt(3)*3+d)>.45)add({L:'check',k:'check',tr:'lead',day:d,room:r.id,unit:r.unit,lvl:r.lvl,w:-1});});});

  // circuits (sample): a panel per unit, numbered the way an electrician would lay it out
  ['A','B'].forEach(u=>{const P=recs.find(r=>r.k==='panel'&&r.unit===u);let n=0;const mk=(name,amp,list)=>{if(!list.length)return;n++;const c={unit:u,no:n,name,amp,ids:list.map(r=>r.id),panel:P&&P.id};J.circuits.push(c);list.forEach(r=>r.circ=c);};
    const its=k=>recs.filter(r=>r.L==='item'&&r.unit===u&&r.k===k);
    mk('Boiler and pump',15,recs.filter(r=>r.L==='item'&&r.unit===u&&/boiler|pump|tstat/.test(r.k)));
    rooms.filter(r=>r.unit===u).sort((a,b)=>a.lvl-b.lvl||a.name.localeCompare(b.name)).forEach(r=>{const os=its('outlet').filter(o=>o.room===r.id);if(!os.length)return;
      if(r.name==='Kitchen'&&os.length>2){const h=Math.ceil(os.length/2);mk('Kitchen counter, left',20,os.slice(0,h));mk('Kitchen counter, right',20,os.slice(h));}
      else mk(r.name+(r.lvl===2?'':', floor 1')+' outlets',/Bath|Kitchen/.test(r.name)?20:15,os);});
    [1,2].forEach(l=>mk('Floor '+l+' lights and switches',15,recs.filter(r=>r.L==='item'&&r.unit===u&&r.lvl===l&&/light|switch|smoke/.test(r.k))));});
  recs.filter(r=>r.L==='trim').forEach(r=>{r.circ=recs[r.of].circ;});
  recs.filter(r=>r.L==='cable').forEach(r=>{let b=r.c.box!=null?recs.find(q=>q.L==='item'&&q.it.id===r.c.box):null;if(!b||!b.circ){let bd=1e9;recs.forEach(q=>{if(q.L!=='item'||!q.circ||q.unit!==r.unit)return;const d=Math.hypot(...q.it.c.map((v,k)=>v-r.c.pts[0][k]));if(d<bd){bd=d;b=q;}});}if(b)r.circ=b.circ;});

  // who and when: each day's work split between that day's crew, room by room, through the day
  DAYS.forEach((D,di)=>{const day=di+1,list=recs.filter(r=>r.day===day);const crews=D.crew;
    const byT={};list.forEach(r=>{(byT[r.tr]=byT[r.tr]||[]).push(r);});
    Object.entries(byT).forEach(([tr,rs])=>{let cs=crews.filter(c=>CREW[c].tr===tr);if(!cs.length)cs=crews.filter(c=>c!=='L1').slice(0,1);
      const split=cs.length>=3?r=>r.unit==='B'?1:(r.lvl===2?2:0):r=>(cs.length>1&&r.unit!=='A')?1:0;
      cs.forEach((c,ci)=>{const mine=rs.filter(r=>split(r)%cs.length===ci).sort((a,b)=>a.unit.localeCompare(b.unit)||a.lvl-b.lvl||String(a.room).localeCompare(String(b.room))||a.L.localeCompare(b.L));
        const start=7*60+10+ci*6+(tr==='plumb'&&day===8?0:0),end=(day===6&&tr==='plumb')?11*60+20:15*60+15,span=end-start-30,n=mine.length;
        mine.forEach((r,k)=>{let m=start+span*(k+.5)/n+(rnd(r.id)-.5)*Math.min(4,span/n*.6);if(m>=12*60)m+=30;r.m=Math.round(m);r.by=c;r.dev=CREW[c].d;});});});});
  recs.forEach(r=>{r.t=(r.day-1)*1440+r.m;});

  // flags and checks (sample)
  const find=(f)=>recs.find(f);
  const sw=find(r=>r.L==='item'&&r.k==='switch'&&r.unit==='B');
  const op=recs.filter(r=>r.L==='item'&&r.k==='outlet'&&r.unit==='B'&&room(r.room)&&room(r.room).name==='Kitchen')[1];
  const rad=find(r=>r.L==='item'&&r.k==='radiator'&&r.unit==='A'&&room(r.room)&&room(r.room).lvl===2);
  const sm=find(r=>r.L==='item'&&r.k==='smoke'&&r.unit==='B');
  const pl=find(r=>r.L==='plate');
  J.flags=[
    sw&&{open:false,rec:sw,by:'E1',day:5,m:sw.m+40,t:'Switch box 2 in off the plan',d:'Moved to the plan height before drywall.',closed:{by:'E2',day:5,m:sw.m+95}},
    pl&&{open:false,rec:pl,by:'P1',day:6,m:pl.m+5,t:'Pipe within 1 1/4 in of the stud face',d:'Nail plate added and saved.',closed:{by:'P1',day:6,m:pl.m+12}},
    op&&{open:true,rec:op,by:'L1',day:8,m:14*60+38,t:'Cover plate cracked',d:'Swap before the final inspection.'},
    rad&&{open:true,rec:rad,by:'H1',day:8,m:14*60+5,t:'Bleed this radiator after the first fill',d:'Air in the top of the loop.'},
    sm&&{open:true,rec:sm,by:'L1',day:8,m:15*60+2,t:'Test with the inspector',d:'Smoke alarms are wired together. Push test at final.'}].filter(Boolean);
  J.inspect=[{n:'Framing',day:6,m:9*60,ok:true},{n:'Rough plumbing and heating',day:6,m:13*60+30,ok:true},{n:'Rough electrical',day:6,m:14*60+15,ok:true},{n:'Insulation',day:7,m:7*60+30,ok:true},{n:'Final',date:'Wed Nov 18',ok:null}];
  J.roughDay=6;

  // ---------- names and search words ----------
  const NAME={outlet:'Outlet',switch:'Light switch',light:'Ceiling light',smoke:'Smoke alarm',panel:'Electrical panel',tstat:'Thermostat',valve:'Shutoff valve',sink:'Sink',toilet:'Toilet',tub:'Bathtub',shower:'Shower',radiator:'Radiator',boiler:'Boiler',pump:'Circulator pump'};
  const WORDS={outlet:'outlet receptacle plug socket power',switch:'switch light',light:'light ceiling fixture',smoke:'smoke alarm detector',panel:'panel breaker electrical service main',tstat:'thermostat heat',valve:'shutoff shut off valve water stop main',sink:'sink water drain fixture',toilet:'toilet wc drain fixture',tub:'tub bathtub bath drain fixture',shower:'shower drain fixture',radiator:'radiator heat heating',boiler:'boiler heat heating',pump:'pump circulator heat heating',
    cold:'cold water supply line pipe',hot:'hot water supply line pipe',waste:'drain waste sewer pipe',storm:'roof drain storm pipe',heat:'heating heat pipe loop',conduit:'conduit electrical pipe',cable:'cable wire romex nm electrical',plate:'nail plate steel protect',stud:'stud studs framing',trim:'',dry:'drywall',paint:'paint',check:'check'};
  const roomWords=r=>{const R=r&&room(r);return R?(R.name+' unit '+R.unit+' floor '+R.lvl+(R.name.startsWith('Bath')?' bath':'')+(R.name==='Living Room'?' livingroom':'')+(R.name==='Hallway'?' hall':'')):'';};
  recs.forEach(r=>{
    if(r.L==='item'){r.name=NAME[r.k]||r.it.n;if(r.k==='valve'){const mm=parseInt(r.it.model);r.name+=', '+(mm>=50?'2 in':mm>=32?'1 1/4 in':mm>=25?'1 in':'3/4 in');}}
    else if(r.L==='run')r.name=SYS[r.k]+(r.k==='conduit'?'':' line');
    else if(r.L==='cable')r.name=r.k==='home'?'Home run to the panel':r.k==='drop'?'Cable to a box':'Switch leg to a light';
    else if(r.L==='plate')r.name='Nail plate';
    else if(r.L==='stud')r.name='Studs, '+r.n;
    else if(r.L==='dry')r.name='Drywall closed';
    else if(r.L==='trim')r.name=recs[r.of].k==='outlet'?'Outlet and cover plate set':'Switch and cover plate set';
    else if(r.L==='paint')r.name='Walls painted';
    else if(r.L==='check')r.name='Foreman walk through';
    const R=r.room&&room(r.room);r.where=r.below?'Below the floor, unit '+r.unit:R?R.label:'Unit '+r.unit;
    r.words=(r.name+' '+(WORDS[r.k]||'')+' '+roomWords(r.room)+(r.below?' basement below floor':'')+' unit '+r.unit+(r.circ?' circuit '+r.circ.no+' panel '+r.circ.unit:'')+' '+CREW[r.by].nm+' '+(TRADES[r.tr]||'')).toLowerCase();
  });
  J.circuits.forEach(c=>{c.words=('circuit '+c.no+' panel '+c.unit+' unit '+c.unit+' '+c.name+' breaker '+c.amp+' amp').toLowerCase();});

  // ---------- the feed: saves grouped by person and room ----------
  const sorted=recs.slice().sort((a,b)=>a.t-b.t);let cur=null;
  sorted.forEach(r=>{if(cur&&cur.by===r.by&&cur.room===r.room&&cur.L===r.L&&cur.k===r.k&&r.t-cur.t1<45){cur.n++;cur.t1=r.t;cur.m=r.m;cur.ids.push(r.id);return;}
    cur={by:r.by,room:r.room,L:r.L,k:r.k,n:1,t0:r.t,t1:r.t,day:r.day,m:r.m,ids:[r.id],dev:r.dev,name:r.name,where:r.where};J.feed.push(cur);});
  return J;
}

// ---------- one wall from one room, in metres: x from the left corner, y from the floor ----------
function wallView(J,s){
  const H=J.H,E=J.E,w=s.w,ax=s.ax,oa=s.oa,X=u=>s.flip?s.hi-u:u-s.lo,Y=y=>y-s.floor,inU=u=>u>=s.lo-.01&&u<=s.hi+.01;
  const V={s,len:s.len,ht:s.ht,studs:[],plates:[],pipes:[],cables:[],boxes:[],nails:[],holes:[],near:[]};
  const recOf=(L,f)=>J.recs.find(r=>r.L===L&&f(r));
  // studs: from the model's stud walls, or every 16 in by rule for outside walls
  let st=H.studs.filter(q=>q[6]===w.i);
  if(!st.length&&w.kind==='ext'){const d=.0889*1.55;for(let u=w.min[ax]+.019;u<=w.max[ax];u+=.4064){const q=[0,0,0,0,0,0,w.i];q[ax]=u;q[1]=w.min[1]+(w.max[1]-w.min[1])/2;q[oa]=(w.min[oa]+w.max[oa])/2;const sz=[0,0,0];sz[ax]=.038;sz[1]=w.max[1]-w.min[1]-.11;sz[oa]=d;st.push(q.slice(0,3).concat(sz,[w.i]));}
    [w.min[1]+.019,w.max[1]-.019,w.max[1]-.057].forEach(y=>{const q=[0,y,0],sz=[0,.038,0];q[ax]=(w.min[ax]+w.max[ax])/2;sz[ax]=w.max[ax]-w.min[ax];st.push(q.concat(sz,[w.i]));});}
  st.forEach(q=>{const sz=q[3+ax],h=q[4];if(h>.5){if(!inU(q[ax]))return;V.studs.push({x:X(q[ax]),w:sz,y0:Y(q[1]-h/2),y1:Y(q[1]+h/2)});}
    else{const a=Math.max(q[ax]-sz/2,s.lo),b=Math.min(q[ax]+sz/2,s.hi);if(b<=a)return;if(Y(q[1])>s.ht-.02||Y(q[1])<-.05)return;const x0=X(a),x1=X(b);V.plates.push({x:Math.min(x0,x1),w:Math.abs(x1-x0),y:Y(q[1]),h});}});
  V.studs.sort((a,b)=>a.x-b.x);
  const studR=recOf('stud',r=>r.w===w.i);V.studRec=studR;
  // pipes in this wall
  J.recs.filter(r=>r.L==='run'&&r.w===w.i).forEach(r=>r.ps.forEach(i=>{const p=E.pipes[i];let a=p.a.slice(),b=p.b.slice();
    // clip to this room's part of the wall
    const ua=a[ax],ub=b[ax];if(Math.max(ua,ub)<s.lo-.01||Math.min(ua,ub)>s.hi+.01)return;
    if(ua!==ub){const c=(u,from,to)=>{const t=(u-from[ax])/(to[ax]-from[ax]);return from.map((v,k)=>v+(to[k]-v)*t);};if(a[ax]<s.lo)a=c(s.lo,a,b);if(a[ax]>s.hi)a=c(s.hi,a,b);if(b[ax]<s.lo)b=c(s.lo,b,a);if(b[ax]>s.hi)b=c(s.hi,b,a);}
    const y0=Math.max(s.floor-.2,Math.min(a[1],b[1])),y1=Math.min(s.top+.2,Math.max(a[1],b[1]));if(y1<y0-.001&&a[1]!==b[1])return;
    const cl=y=>Math.max(0,Math.min(s.ht,Y(y)));
    const mid=(a[oa]+b[oa])/2,depth=Math.max(0,w.th/2-s.sgn*(mid-s.ctr)-p.od/2);
    V.pipes.push({x1:X(a[ax]),y1:cl(a[1]),x2:X(b[ax]),y2:cl(b[1]),od:p.od,k:p.k,depth,rec:r,thru:Math.hypot(a[ax]-b[ax],a[1]-b[1])<p.od});}));
  // cable runs: only the parts inside this wall
  const inW=p=>p[0]>=w.min[0]-.03&&p[0]<=w.max[0]+.03&&p[1]>=w.min[1]-.03&&p[1]<=w.max[1]+.03&&p[2]>=w.min[2]-.03&&p[2]<=w.max[2]+.03;
  J.recs.filter(r=>r.L==='cable').forEach(r=>{const P=r.c.pts;for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1];if(!inW(a)||!inW(b))continue;if(!inU(a[ax])&&!inU(b[ax]))continue;
    const ca=Math.max(s.lo,Math.min(s.hi,a[ax])),cb=Math.max(s.lo,Math.min(s.hi,b[ax]));if(a[ax]!==b[ax]&&Math.abs(ca-cb)<.01)continue;
    V.cables.push({x1:X(ca),y1:Math.min(s.ht,Y(a[1])),x2:X(cb),y2:Math.min(s.ht,Y(b[1])),rec:r,depth:Math.max(0,w.th/2-.03)});}});
  // boxes and devices set in the wall; ones on the far side are shown dashed
  J.recs.filter(r=>r.L==='item'&&r.it.w===w.i).forEach(r=>{const it=r.it;if(!inU(it.c[ax]))return;const off=it.c[oa]-s.ctr,back=Math.abs(off)>.004&&Math.sign(off)!==s.sgn;
    V.boxes.push({x:X(it.c[ax]),y:Y(it.c[1]),w:it.s[ax],h:it.s[1],k:it.k,rec:r,back});});
  // things in the room standing at this wall (sinks, toilets, radiators, valves)
  J.recs.filter(r=>r.L==='item'&&r.it.w<0&&r.room===s.room.id).forEach(r=>{const it=r.it,gap=s.sgn*(it.c[oa]-s.face)-it.s[oa]/2;if(gap>.7||gap<-.2||!inU(it.c[ax]))return;if(/light|smoke/.test(it.k))return;
    V.near.push({x:X(it.c[ax]),y:Y(it.c[1]),w:it.s[ax],h:it.s[1],k:it.k,rec:r,gap});});
  // nail plates
  J.recs.filter(r=>r.L==='plate'&&r.w===w.i).forEach(r=>{const p=r.p.p;if(!inU(p[ax])||Y(p[1])>s.ht-.02||Y(p[1])<.02)return;V.nails.push({x:X(p[ax]),y:Y(p[1]),w:.038,h:.076,rec:r});});
  // bored holes where a level run crosses a stud (by rule)
  const lev=[...V.cables.map(c=>({c,od:.019})),...V.pipes.filter(p=>!p.thru).map(c=>({c,od:c.od+.006}))];
  lev.forEach(({c,od})=>{if(Math.abs(c.y1-c.y2)>.01)return;const a=Math.min(c.x1,c.x2),b=Math.max(c.x1,c.x2);V.studs.forEach(q=>{if(q.x>a+.01&&q.x<b-.01&&c.y1>q.y0+.05&&c.y1<q.y1-.05)V.holes.push({x:q.x,y:c.y1,r:od/2});});});
  return V;
}

// ---------- before you cut: what is near a point on the wall ----------
function cutCheck(V,x,y){
  const out=[],seg=(x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/L));return Math.hypot(x-x1-t*dx,y-y1-t*dy);};
  V.cables.forEach(c=>out.push({d:Math.max(0,seg(c.x1,c.y1,c.x2,c.y2)-.006),k:'cable',t:'Live cable',rec:c.rec,depth:c.depth}));
  V.pipes.forEach(p=>out.push({d:Math.max(0,seg(p.x1,p.y1,p.x2,p.y2)-p.od/2),k:p.k,t:SYS[p.k],rec:p.rec,depth:p.depth,od:p.od}));
  V.boxes.forEach(b=>out.push({d:Math.max(0,Math.abs(b.x-x)-b.w/2,Math.abs(b.y-y)-b.h/2),k:'box',t:(b.back?'Box on the other side: ':'')+b.rec.name,rec:b.rec,depth:0,back:b.back}));
  const best={};out.forEach(o=>{const key=o.rec.id;if(!best[key]||best[key].d>o.d)best[key]=o;});
  const list=Object.values(best).filter(o=>o.d<.1524).sort((a,b)=>a.d-b.d);
  const stud=V.studs.find(q=>Math.abs(q.x-x)<q.w/2+.005&&y>q.y0&&y<q.y1);
  const live=list.some(o=>o.k==='cable'&&o.d<.05),pipe=list.some(o=>SYS[o.k]&&o.k!=='conduit'&&o.d<.05),box=list.some(o=>o.k==='box'&&o.d<.01&&!o.back);
  const v=live?['stop','Stop. Live cable here']:pipe?['stop','Stop. Pipe here']:box?['stop','Stop. Box here']:list.length?['careful','Careful. Something close']:['safe','Safe to cut'];
  return {v:v[0],say:v[1],list:list.slice(0,5),stud};
}

async function load(base){base=base||'';const [H,E]=await Promise.all([fetch(base+'data/house.json').then(r=>r.json()),fetch(base+'data/mep.json').then(r=>r.json())]);return build(H,E);}
root.JD={IN,CREW,DAYS,DATES,TYPE,SYS,COL,TRADES,inch,ft,hm,dlabel,when,rnd,build,wallView,cutCheck,load};
})(typeof window!=='undefined'?window:globalThis);
