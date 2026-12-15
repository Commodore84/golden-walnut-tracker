// Full 130-walnut acceptance simulation across all five planner route modes.
// The progression model uses explicit milestone flags when their in-game event
// would have occurred. This is not a claim of a shortest physical route.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(source,'Application script exists');
const app=source.replace(/document\.getElementById\('tabs'\)\.addEventListener\([\s\S]*$/,'');
assert.ok(app.length<source.length,'App test extraction stops before browser startup hook');
const dbStart=html.indexOf('const DB=')+9,dbEnd=html.indexOf(';\n',dbStart);
const {sources,upgrades}=JSON.parse(html.slice(dbStart,dbEnd));
const expectedRegions={All:[2,6],East:[5,11],West:[26,52],North:[30,49],South:[6,12]};
assert.equal(sources.length,69);
assert.equal(new Set(sources.map(s=>s.id)).size,69,'Every source has a unique ID');
assert.equal(sources.reduce((n,s)=>n+s.count,0),130);
assert.deepEqual(Object.keys(expectedRegions).sort(),[...new Set(sources.map(s=>s.region))].sort());
for(const [region,[entries,total]] of Object.entries(expectedRegions)){
 const inRegion=sources.filter(s=>s.region===region);
 assert.equal(inRegion.length,entries,region+' source count');
 assert.equal(inRegion.reduce((n,s)=>n+s.count,0),total,region+' walnut total');
}
assert.equal(upgrades.length,11);
assert.equal(upgrades.reduce((n,u)=>n+u.cost,0),116);
const validFlags=new Set(['snail','scrap4','scrap6','scrap10','forge','rain','pirates']);
const upgradeIds=new Set(upgrades.map(u=>u.id));
for(const s of sources){
 assert.ok(s.title&&s.detail&&s.wiki?.startsWith('https://stardewvalleywiki.com/'),s.id+' has Wiki-backed details');
 assert.ok(Number.isInteger(s.count)&&s.count>0,s.id+' award count');
 assert.ok(Array.isArray(s.requires)&&s.requires.every(k=>upgradeIds.has(k)||validFlags.has(k)),s.id+' prerequisites known');
 if(s.type==='location')assert.ok(s.locationNote?.length>10,s.id+' physical/puzzle directions');
 assert.equal(s.pos,undefined,'Do not render synthetic prototype positions: '+s.id);
}
const pins=sources.filter(s=>s.verifiedPin),unmapped=sources.filter(s=>s.type==='location'&&!s.verifiedPin);
assert.equal(pins.length,39);
assert.equal(unmapped.length,18);
for(const s of pins){
 const p=s.verifiedPin;
 assert.equal(p.status,'reviewed',s.id+' reviewed coordinate');
 assert.ok(p.coordinateSource?.startsWith('https://')&&p.mapGeometrySource?.startsWith('https://'),s.id+' coordinate provenance');
 assert.ok(p.mapTiles?.length===2,s.id+' native tile grid');
 if(p.mapImagePixels!==undefined)assert.ok(p.mapImagePixels.length===2&&p.mapImagePixels.every(v=>v>0),s.id+' optional image dimensions');
 assert.ok(p.tileX>=0&&p.tileX<p.mapTiles[0]&&p.tileY>=0&&p.tileY<p.mapTiles[1],s.id+' tile within map');
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/p.mapTiles[0])<=0.001,s.id+' x transform');
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/p.mapTiles[1])<=0.001,s.id+' y transform');
 assert.ok(s.type==='location',s.id+' pin only for fixed location');
}
for(const s of unmapped){
 assert.ok(['puzzle','quest','interior','office','disputed'].includes(s.locationClass),s.id+' unpinned reason');
 assert.ok(s.coordinateEvidence?.length>20,s.id+' evidence note');
}
const disputed=sources.find(s=>s.id===68);
assert.equal(disputed.verifiedPin,undefined,'Disputed lava bush stays unpinned');
assert.match(disputed.coordinateEvidence,/5,30/);
assert.match(disputed.coordinateEvidence,/5,39/);
const individuallyEarned=new Set([2,8,13,55,56,57,65]);
assert.equal(sources.filter(s=>s.count>1&&!individuallyEarned.has(s.id)).length,10,'Ten atomic multiple-walnut sources');
const elems=new Map(),storage=new Map();
const elem=id=>{
 if(!elems.has(id))elems.set(id,{innerHTML:'',textContent:'',style:{},classList:{toggle(){}},clientWidth:360,clientHeight:360,getBoundingClientRect(){return {left:0,top:0}}});
 return elems.get(id);
};
const ctx=vm.createContext({
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},
 document:{getElementById:elem,querySelectorAll:()=>[],querySelector:()=>null},
 window:{scrollTo(){}},console,setTimeout:()=>1,clearTimeout(){},
 confirm:()=>true,prompt:()=>null,Date,Blob,URL:{createObjectURL:()=>'',revokeObjectURL(){}}
});
vm.runInContext(app,ctx,{filename:'tracker.js'});
const run=t=>vm.runInContext(t,ctx);
// Contextual rules rely on recorded unlocks; existing v2-preps remain separate.
run("store={farms:[makeFarm('Context Farm')],current:0};save()");
assert.deepEqual(Array.from(run("contextualReminderItems().map(x=>x.id)")),['fishing','gem-birds']);
const contextInitial=JSON.stringify(run('plannerFullSequence().map(x=>x.id)'));
run("farm().preps[2]=true;save()");
assert.equal(run('collected()'),0);
assert.equal(run('parseBackup(JSON.stringify(backupData())).farms[0].preps[2]'),true);
run("farm().purchases.north=true;save()");
assert.ok(run("contextualReminderItems().some(x=>x.id==='volcano')"));
assert.ok(run("contextualReminderItems().some(x=>x.id==='fossils')"));
run("farm().purchases.west=true;save()");
for(const key of ['mussels','birdie','mermaid'])assert.ok(run("contextualReminderItems().some(x=>x.id==="+JSON.stringify(key)+")"));
assert.equal(run("contextualReminderItems().some(x=>x.id==='pirates')"),false);
run("farm().purchases.resort=true;save()");
assert.ok(run("contextualReminderItems().some(x=>x.id==='pirates')"));
run("farm().progress[21]=5;save()");
assert.equal(run("contextualReminderItems().some(x=>x.id==='birdie')"),false);
assert.equal(JSON.stringify(run('plannerFullSequence().map(x=>x.id)')),contextInitial);
assert.equal(run('collected()'),5);
run("store={farms:[makeFarm('UX')],current:0};save()");
assert.match(run('plannerPreparationView()'),/Get a banana/);
assert.doesNotMatch(run('plannerPreparationView()'),/Plant Island West crops early/);
assert.match(run('planView()'),/Other Tasks in Progress/);
assert.match(run('routeSessionCard()'),/ready by saved status/);
run("farm().purchases.north=true;farm().purchases.west=true;save()");
assert.match(run('plannerPreparationView()'),/Plant Island West crops early/);
assert.match(run('plannerPreparationView()'),/Gourmand Frog crops/);
run("farm().progress[8]=5;save()");
assert.doesNotMatch(run('plannerPreparationView()'),/Plant Island West crops early/);
const fullRouteNames=['salmence','wiki','progression','adaptive','custom'];
const essential=['north','west','digsite','farmhouse','resort'];
const optional=['trader','express','mailbox','obelisk','volcanobridge','volcanoexit'];
const events=['rain','scrap6','scrap4','snail','scrap10','forge','pirates'];
for(const route of fullRouteNames){
 run("store={farms:[makeFarm('Fresh Farm')],current:0};save();draw()");
 assert.equal(run('collected()'),0,'Fresh farm is empty');
 run('plannerChooseRoute('+JSON.stringify(route)+')');
 if(route==='custom'){
  // Explicitly start with a blocked Southeast walnut and test the shortcut.
  run("farm().customRoute=[63,...SOURCES.filter(d=>d.id!==63).map(d=>d.id)];save()");
 }
 // Preparation status is not a walnut reward. Fresh farms must not claim
 // a banana is already available. Older v2 backups default safely.
 assert.equal(run("preparationStage('banana')"),'not-started');
 assert.equal(run('plannerReady(byId[4])'),false,'Banana Shrine requires a banana');
 assert.equal(run('collected()'),0,'Preparing does not award walnuts');
 run("farm().prepMilestones.banana='ready';save()");
 const ids=run('plannerFullSequence().map(d=>d.id)');
 assert.equal(ids.length,69,route+' route includes every source');
 assert.equal(new Set(ids).size,69,route+' no duplicates');
 run('routeStart()');
 if(route==='custom'){
  assert.equal(run('routeSession().currentId'),63);
  run('routeCollect()');
  assert.equal(run('collected()'),0,'Blocked custom route pickup is refused');
  run("routeAdvance('accessible')");
  assert.ok(run('available(byId[routeSession().currentId])'),'Shortcut finds accessible location');
 }
 let progress=0;
 for(let attempts=0;attempts<1400;attempts++){
  if(run('collected()')===130)break;
  if(run('collected()')>0&& !run("farm().flags.rain")){
   run("for(const k of "+JSON.stringify(events)+")farm().flags[k]=true;save()");
  }
  for(const id of essential){
   if(!run('has('+JSON.stringify(id)+')')){
    const can=run("upgradeById["+JSON.stringify(id)+"].requires.every(r=>upgradeById[r]?has(r):ready(r))&&balance()>=upgradeById["+JSON.stringify(id)+"].cost");
    if(can)run('updatePurchase('+JSON.stringify(id)+',true)');
   }
  }
  if(run("has('west')")){
   run("for(const k of ['fieldCrops','melon','wheat','garlic'])farm().prepMilestones[k]=k==='fieldCrops'?'planted':'ready';save()");
  }
  const before=run('collected()');
  if(!run('routeSession()?.active'))run('routeResume()');
  if(!run('routeSession()?.active'))run('routeStart()');
  if(run('routeSession()?.active')){
   const can=run('available(byId[routeSession().currentId])&&n(byId[routeSession().currentId])<byId[routeSession().currentId].count');
   if(can)run('routeCollect()');else run("routeAdvance('accessible')");
  }
  if(run('collected()')>before)progress++;
  if(attempts===1399)throw Error('Route '+route+' stalled at '+run('collected()')+' walnuts; '+JSON.stringify(run('routeSession()')));
 }
 assert.equal(run('collected()'),130,route+' fresh-farm completion');
 assert.equal(run('spent()'),61,route+' essential upgrade costs');
 assert.ok(progress>=69,route+' all source rewards collected');
 for(const id of optional)run('updatePurchase('+JSON.stringify(id)+',true)');
 assert.equal(run('spent()'),116,route+' all 11 upgrades accounted');
 assert.equal(run('balance()'),14,route+' full completion wallet');
 const previous=run('store.farms[0].history.length');
 assert.ok(previous>0&&previous<=100,route+' bounded history');
 const snapshot=JSON.stringify(run('backupData()'));
 const parsed=run('parseBackup('+JSON.stringify(snapshot)+')');
 assert.equal(parsed.farms[0].plannerRoute,route,route+' route preserved in v2 backup');
 assert.equal(parsed.farms[0].history.length,previous,route+' history restored');
 assert.equal(parsed.farms[0].purchases.resort,true,route+' purchases restored');
 assert.equal(parsed.farms[0].prepMilestones.banana,'ready',route+' banana readiness backed up');
 assert.equal(parsed.farms[0].prepMilestones.melon,'ready',route+' crop readiness backed up');
 assert.equal(Object.values(parsed.farms[0].progress).reduce((a,b)=>a+b,0),130,route+' all walnuts restored');
 if(route==='custom')assert.equal(parsed.farms[0].customRoute[0],63,'Custom ordering restored');
 // Undo is bounded to most recent change and must not mutate a different farm.
 run("updateCount(3,0)");
 assert.equal(run('collected()'),129,route+' collection reversible');
 run('undoLastHistory()');
 assert.equal(run('collected()'),130,route+' Undo restores latest collection');
 run("store.farms.push(makeFarm('Other Farm'));store.current=1;save()");
 assert.equal(run('collected()'),0,route+' other farm isolated');
 assert.equal(run("farm().plannerRoute"),'salmence',route+' no planner leak');
 run('store.current=0;save()');
 assert.equal(run('collected()'),130,route+' returning to farm retains totals');
 assert.equal(run('farm().plannerRoute'),route,route+' farm route remains');
}
console.log('PASS: full 69-source/130-walnut completion on all five routes, 39 map pins, 18 explained unpinned sources, all 11 purchases/116 spending, planner sessions, farm isolation, Undo and v2 backup round-trip');
