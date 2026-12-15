// End-to-end application-model regression tests without external dependencies.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script,'inline application script exists');
new vm.Script(script,{filename:'tracker.js'});
const app=script.replace(/document\.getElementById\('tabs'\)\.addEventListener\([\s\S]*$/,'');
assert.ok(app.length<script.length,'startup event hook stripped for Node tests');
const storage=new Map();
let confirmation=true,toastMessage='',writeFails=false;
const elems=new Map();
function getEl(id){
 if(!elems.has(id))elems.set(id,{innerHTML:'',textContent:'',style:{},classList:{toggle(){}},clientWidth:360,clientHeight:360,getBoundingClientRect(){return {left:0,top:0}}});
 return elems.get(id);
}
const context=vm.createContext({
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>{if(writeFails)throw Error('QuotaExceededError');storage.set(k,String(v))}},
 document:{getElementById:getEl,querySelectorAll:()=>[],querySelector:()=>null},
 window:{scrollTo(){}},console,
 setTimeout:()=>1,clearTimeout(){},confirm:()=>confirmation,
 prompt:()=>null, Date, Blob, URL:{createObjectURL:()=>'',revokeObjectURL(){}},
});
vm.runInContext(app,context,{filename:'tracker.js'});
const run=(code)=>vm.runInContext(code,context);
const sources=run('SOURCES');
const upgrades=run('UPGRADES');
const clone=v=>JSON.parse(JSON.stringify(v));
const fresh=()=>run("store={farms:[makeFarm('My Farm')],current:0};selected=null;tab='map';region='All';southSubmap='South';filter='remaining';method='all';query='';draw()");
assert.equal(sources.length,69);
assert.equal(sources.reduce((n,d)=>n+d.count,0),130);
assert.equal(upgrades.length,11);
assert.equal(upgrades.reduce((n,d)=>n+d.cost,0),116);

// Every source can be marked and unmarked, with hard limits and exact total reconciliation.
fresh();
for(const d of sources){run(`updateCount(${d.id},999)`);assert.equal(run(`n(byId[${d.id}])`),d.count);}
assert.equal(run('collected()'),130);
for(const d of sources){run(`updateCount(${d.id},-2)`);assert.equal(run(`n(byId[${d.id}])`),0);}
assert.equal(run('collected()'),0);
run('updateCount(2,2.9)');
assert.equal(run('n(byId[2])'),2,'fractional entries normalized');
run('updateCount(2,Infinity)');
assert.equal(run('n(byId[2])'),0,'invalid numeric values rejected');
assert.ok(JSON.parse(storage.get('walnut-companion-v2')).farms.length===1,'progress saved to localStorage');

// Every upgrade can be funded after full progress; prerequisites must be satisfied.
fresh();
for(const d of sources)run(`updateCount(${d.id},${d.count})`);
for(const u of upgrades){
 for(const req of u.requires)if(!upgrades.some(x=>x.id===req))run(`setFlag('${req}',true)`);
}
for(const u of upgrades)run(`updatePurchase('${u.id}',true)`);
assert.equal(run('spent()'),116);
assert.equal(run('balance()'),14);
assert.ok(upgrades.every(u=>run(`has('${u.id}')`)));

// Undo a prerequisite cascades to its dependent purchases, including grandchildren.
run("updatePurchase('north',false)");
for(const u of upgrades.filter(x=>x.id!=='north')){
 if(['west','digsite','farmhouse','resort','trader','express','mailbox','obelisk','volcanobridge','volcanoexit'].includes(u.id))
  assert.equal(run(`has('${u.id}')`),false,'dependent upgrade reversed: '+u.id);
}
assert.equal(run('spent()'),0);
confirmation=false;
run("purchaseDialog('north')");
assert.equal(run("has('north')"),false,'purchase dialog respects declined confirmation');
confirmation=true;

// Independent farm profiles never share progress or purchases.
fresh();
run("store.farms.push(makeFarm('Second Farm'));store.current=1;updateCount(2,5)");
assert.equal(run('collected()'),5);
run('store.current=0;draw()');
assert.equal(run('collected()'),0);
run('store.current=1;draw()');
assert.equal(run('collected()'),5);

// Export payload and roundtrip restore all meaningful persisted fields.
run("farm().flags.rain=true;farm().skips[12]=true;farm().preps[29]=true;farm().hideDone=true;save()");
const original=clone(run('backupData()'));
const restored=clone(run('parseBackup(JSON.stringify(backupData()))'));
assert.equal(restored.farms.length,2);
assert.equal(restored.current,1);
assert.equal(restored.farms[1].progress['2'],5);
assert.equal(restored.farms[1].flags.rain,true);
assert.equal(restored.farms[1].skips['12'],true);
assert.equal(restored.farms[1].preps['29'],true);
assert.equal(restored.farms[1].hideDone,true);
assert.equal(original.app,'walnut-companion');
assert.equal(original.version,2);

// Invalid imports must be rejected before modifying any current profiles.
const saved=storage.get('walnut-companion-v2');
for(const invalid of [
 '{"app":"walnut-companion","version":3,"farms":[{"name":"Oops"}]}',
 '{"app":"walnut-companion","version":2,"farms":[null]}',
 '{"app":"walnut-companion","version":2,"farms":[]}',
 '{"app":"malicious","version":2,"farms":[{"name":"Oops"}]}',
 'invalid json',
]){
 assert.throws(()=>run(`parseBackup(${JSON.stringify(invalid)})`));
 assert.equal(storage.get('walnut-companion-v2'),saved);
}
const poisoned=run('sanitizeFarm({name:"Clean",progress:{"2":99},purchases:{north:"true"},flags:{rain:"true"},skips:{"999":true,"12":true}})');
assert.equal(poisoned.progress['2'],5);
assert.equal(poisoned.purchases.north,undefined);
assert.equal(poisoned.flags.rain,undefined);
assert.equal(poisoned.skips['999'],undefined);
assert.equal(poisoned.skips['12'],true);

// Execute the asynchronous import function with actual file-like objects and confirm.
const prior=JSON.stringify(original);
run("store={farms:[makeFarm('Temporary')],current:0};save()");
await context.importBackup({text:async()=>prior});
assert.equal(run('store.farms.length'),2);
assert.equal(run('farm().name'),'Second Farm');
const snapshot=storage.get('walnut-companion-v2');
await context.importBackup({text:async()=>'{bad json'});
assert.equal(storage.get('walnut-companion-v2'),snapshot);
confirmation=false;
await context.importBackup({text:async()=>prior});
assert.equal(storage.get('walnut-companion-v2'),snapshot);
confirmation=true;

// V4 Run 2: a dismissed native Files picker must not change any farm or selection.
const cancelPickerSnapshot=storage.get('walnut-companion-v2');
const cancelPickerStore=JSON.stringify(run('backupData()').farms);
const canceledPicker={files:[],value:'previous-choice.json'};
await context.restoreBackupFromPicker(canceledPicker);
assert.equal(canceledPicker.value,'','Canceled picker clears the file input for a subsequent choice');
assert.equal(storage.get('walnut-companion-v2'),cancelPickerSnapshot,'Canceled picker never writes saved farms');
assert.equal(JSON.stringify(run('backupData()').farms),cancelPickerStore,'Canceled picker leaves farm state unchanged');

// A full multi-farm recovery must preserve route cursors, pending work and bounded Undo.
fresh();
run("updateCount(3,1);farm().plannerRoute='custom';farm().customRoute=[3,4,65];farm().routeSessions.custom={currentId:4,active:true,skipped:[3]};farm().preps[4]=true;save()");
run("store.farms.push(makeFarm('Second recovery farm'));store.current=1;updateCount(65,1);farm().plannerRoute='wiki';farm().routeSessions.wiki={currentId:65,active:false,skipped:[]};save()");
const recoveryPayload=JSON.stringify(run('backupData()'));
const recoveryBefore=clone(run('sanitizeStore(store)'));
run("store={farms:[makeFarm('Disposable')],current:0};save()");
await context.importBackup({text:async()=>recoveryPayload});
assert.deepEqual(clone(run('sanitizeStore(store)')),recoveryBefore,'Restore preserves both farms, active selection, routes and history');
assert.equal(run('store.current'),1,'Restored active farm selection survives');
assert.equal(run('store.farms[0].routeSessions.custom.currentId'),4,'First farm guided cursor recovered');
assert.equal(run('store.farms[1].history.length'),1,'Second farm Undo history recovered');
assert.equal(run('backupData().version'),2,'Recovery does not change backup schema');

// V4 Run 3: grouped reminders persist until every related award is completed.
fresh();
run("farm().purchases.north=true;save()");
assert.ok(run("contextualReminderItems().some(item=>item.id==='volcano')"));
assert.ok(run("contextualReminderItems().some(item=>item.id==='fossils')"));
run("farm().progress[55]=byId[55].count;farm().progress[42]=byId[42].count;save()");
assert.ok(run("contextualReminderItems().some(item=>item.id==='volcano')"),'Volcano tip remains for unfinished monsters and crates');
assert.ok(run("contextualReminderItems().some(item=>item.id==='fossils')"),'Fossil tip remains for unfinished Field Office awards');
run("for(const id of [56,57,43,44,45])farm().progress[id]=byId[id].count;save()");
assert.equal(run("contextualReminderItems().some(item=>item.id==='volcano')"),false,'Completed Volcano group tip disappears');
assert.equal(run("contextualReminderItems().some(item=>item.id==='fossils')"),false,'Completed Field Office group tip disappears');

// Every unpinned fixed-source record is classified by verified collection mechanism.
const unmapped=sources.filter(d=>d.type==='location'&&!d.verifiedPin);
assert.equal(unmapped.length,18);
for(const d of unmapped)assert.ok(['puzzle','quest','interior','office','disputed'].includes(d.locationClass),'Explicit unpinned classification for '+d.id);
assert.equal(sources.filter(d=>d.verifiedPin?.status==='reviewed').length,39);
assert.equal(run('sourceLocationLabel(byId[14])'),'Interior guide');
assert.equal(run('sourceLocationLabel(byId[42])'),'Field Office reward');
assert.equal(run('sourceLocationLabel(byId[68])'),'Coordinates disputed');
assert.equal(sources.find(d=>d.id===14).verifiedTile.tileX,2);
assert.equal(sources.find(d=>d.id===68).verifiedPin,undefined,'Conflicting published tile coordinates remain withheld');
assert.ok(sources.find(d=>d.id===68).coordinateEvidence.includes('(5,39)'));
assert.ok(sources.find(d=>d.id===68).coordinateEvidence.includes('(5,30)'));
fresh();
run("updateCount(4,3)");
assert.equal(run('collected()'),3,'Banana shrine awards three walnuts atomically');
run("updateCount(4,0)");
assert.equal(run('collected()'),0,'Undoing shrine reward removes all three walnuts');
run("updateCount(42,6)");
assert.equal(run('collected()'),6,'Field Office large animal pays six walnuts');
run("updateCount(42,0)");
assert.equal(run('collected()'),0,'Field Office reward reversible');

// Each map's guide reflects its own ground locations, not every source in the region.
run("region='North';northSubmap='Caldera'");
assert.deepEqual(Array.from(run("mapRelevantSources('North')"),d=>d.id),[60,69]);
assert.equal(run("mapRelevantActivities('North').length"),0);
run("northSubmap='North'");
assert.ok(!Array.from(run("mapRelevantSources('North')"),d=>d.id).includes(60));
run("region='South';southSubmap='Southeast'");
assert.deepEqual(Array.from(run("mapRelevantSources('South')"),d=>d.id),[63,64]);
assert.deepEqual(Array.from(run("mapRelevantActivities('South')"),d=>d.id),[62]);
run("southSubmap='PirateCove'");
assert.deepEqual(Array.from(run("mapRelevantSources('South')"),d=>d.id),[66]);
assert.deepEqual(Array.from(run("mapRelevantActivities('South')"),d=>d.id),[65]);
run("southSubmap='South'");
assert.deepEqual(Array.from(run("mapRelevantSources('South')"),d=>d.id),[61]);

// Run 24: backup roundtrip and read-only device diagnostics never write or replace farm records.
fresh();
run("updateCount(65,1)");
run("farm().plannerRoute='custom';farm().customRoute=[3,4,65];farm().routeSessions.custom={currentId:4,active:true,skipped:[3]};save()");
const diagBefore=JSON.stringify(run('backupData()').farms),diagStored=storage.get('walnut-companion-v2');
assert.equal(run('diagnosticsSameStore(parseBackup(JSON.stringify(backupData())),store)'),true);
assert.equal(run('diagnosticsSameStore({farms:[]},store)'),false);
assert.equal(run('parseBackup(JSON.stringify(backupData())).farms[0].history.length'),1,'Diagnostic backup validation preserves undo history');
assert.equal(run('parseBackup(JSON.stringify(backupData())).farms[0].routeSessions.custom.currentId'),4,'Diagnostic backup validation preserves route cursor');
assert.throws(()=>run("parseBackup('{bad json')"),'Corrupt file does not import');
assert.equal(JSON.stringify(run('backupData()').farms),diagBefore,'Diagnostic calculations preserve farm records');
assert.equal(storage.get('walnut-companion-v2'),diagStored,'Diagnostic calculations do not write local storage');
const offlineHelp=run('showDiagnostics.toString()');
assert.ok(offlineHelp.includes('Run diagnostics')&&offlineHelp.includes('diagnosticsValidateFile'),'Device diagnostic UI provides no-import file validation');
assert.ok(run('diagnosticsCheck.toString()').includes('getItem(STORAGE_KEY)'),'Storage health check performs only a read');
assert.ok(run('diagnosticsCheck.toString()').includes('navigator.serviceWorker.getRegistration()'),'Worker inspection reads registration');
assert.ok(!run('diagnosticsCheck.toString()').includes('localStorage.setItem'),'Device diagnostics never overwrite local saved farms');

// Run 22: complete inventory, permission boundary, and local-only readiness.
fresh();
const assets=run('offlineAudit()');
assert.equal(assets.maps,8,'Every external game map accounted for');
assert.equal(assets.previews,53,'Distinct Wiki screenshot inventory');
assert.equal(assets.externals,61,'No remote image missing from audit');
assert.equal(assets.firstParty,5,'Only the app shell is eligible for explicit offline cache');
const offlineFiles=Array.from(run('OFFLINE_SHELL_FILES'));
assert.equal(offlineFiles.length,5);
assert.ok(offlineFiles.every(u=>u.startsWith('./')&&!u.includes('wiki')),'External game art never included in shell');
const noContentChanges=JSON.stringify(run('backupData()').farms);
const htmlOffline=run('showOfflineReadiness.toString()');
assert.ok(htmlOffline.includes('offlineStatus'),'Readiness screen refreshes status');
assert.equal(JSON.stringify(run('backupData()').farms),noContentChanges,'Offline audit does not change saved farm data');

// Run 22: simulate success, offline, and partial cache failure without touching farm data.
const offlineSavedState=JSON.stringify(run('backupData()').farms);
const simulatedCache=new Map(),failedOfflineUrls=new Set();
const previousURL=context.URL;
context.URL=URL;context.Request=Request;
context.location={protocol:'https:',href:'https://example.test/tracker/index.html'};
context.navigator={onLine:true,serviceWorker:{},storage:{estimate:async()=>({usage:1024,quota:10485760})}};
context.caches={open:async()=>({
 add:async req=>{if(failedOfflineUrls.has(req.url))throw Error('QuotaExceededError');simulatedCache.set(req.url,new Response('offline asset'))},
 match:async url=>simulatedCache.get(url)||null
})};
getEl('offlineProgress').setAttribute=()=>{};
assert.equal(run('offlineAvailable()'),true);
await context.offlinePrepare();
assert.equal(simulatedCache.size,5,'Only five same-origin assets were prepared');
assert.ok(getEl('offlineStatus').textContent.includes('shell ready for offline use'));
assert.equal(getEl('offlineProgress').value,5);
assert.equal(JSON.stringify(run('backupData()').farms),offlineSavedState,'Preparation never edits farm data');
const unavailableUrl='https://example.test/tracker/walnut-tilted-512-v21.png';
simulatedCache.clear();failedOfflineUrls.add(unavailableUrl);
await context.offlinePrepare();
assert.equal(simulatedCache.size,4,'Quota failure leaves already cached assets intact');
assert.ok(getEl('offlineStatus').textContent.includes('Incomplete preparation'),'Partial failure disclosed');
context.navigator.onLine=false;
await context.offlinePrepare();
assert.equal(simulatedCache.size,4,'Offline reconnection failure does not delete valid cache entries');
assert.ok(getEl('offlineStatus').textContent.includes('You are offline'));
assert.equal(JSON.stringify(run('backupData()').farms),offlineSavedState,'Failed setup cannot change farm state');
context.URL=previousURL;

// Run 21: each multi-source award is either atomic or earned one-by-one.
fresh();
const partialIDs=[2,8,13,55,56,57,65];
const multiIDs=sources.filter(d=>d.count>1).map(d=>d.id);
assert.equal(multiIDs.length,17,'All 17 multi-walnut sources audited');
assert.equal(multiIDs.filter(id=>run('partialReward(byId['+id+'])')).join(','),partialIDs.join(','),'Only independently earned sources have counters');
for(const id of multiIDs){
 const d=sources.find(x=>x.id===id);
 assert.equal(run('partialReward(byId['+id+'])'),partialIDs.includes(id),'Classification for '+d.title);
 assert.ok(run('rewardDescription(byId['+id+'])').includes(partialIDs.includes(id)?'Earned separately':'Awarded together'));
}
for(const id of [4,7,9,10,11,21,29,42,43,64])assert.equal(run('partialReward(byId['+id+'])'),false,'Atomic puzzle / quest reward '+id);
assert.equal(run('partialReward(byId[65])'),true,'Darts pays one walnut per victory');
assert.ok(run('checklistRow(byId[65])').includes('counter'),'Darts has counter in Checklist');
assert.ok(run('checklistRow(byId[4])').includes('checklist-check'),'Banana altar stays an atomic checkbox');

// Per-farm bounded history, undo, legacy import and multi-action purchase cascade.
fresh();
run('updateCount(65,1)');
assert.equal(run('farm().history.length'),1);
assert.equal(run('farm().history[0].kind'),'collection');
assert.equal(run('farm().history[0].before'),0);
assert.equal(run('farm().history[0].after'),1);
run('updateCount(65,2)');
assert.equal(run('farm().history.length'),2);
run('undoLastHistory()');
assert.equal(run('n(byId[65])'),1,'Undo restores preceding partial count');
assert.equal(run('farm().history.length'),1);
run('undoLastHistory()');
assert.equal(run('n(byId[65])'),0);
assert.equal(run('farm().history.length'),0);
for(let i=0;i<110;i++)run('updateCount(3,'+(i%2)+')');
assert.equal(run('farm().history.length'),100,'History bounded to last 100 changes');
const historyBackup=JSON.stringify(run('backupData()'));
const recovered=run('parseBackup('+JSON.stringify(historyBackup)+')');
assert.equal(recovered.farms[0].history.length,100,'History survives v2 backup roundtrip');
assert.equal(run("sanitizeFarm({name:'Prior farm',progress:{3:1}}).history.length"),0,'Old saved farms load without fabricated events');

// Purchase Undo restores the entire dependent purchase snapshot.
fresh();
run('updateCount(4,3)');
run("updatePurchase('north',true)");
assert.equal(run("has('north')"),true);
assert.equal(run('farm().history.at(-1).kind'),'purchase');
run('undoLastHistory()');
assert.equal(run("has('north')"),false,'Undo purchase restores previous ledger');
assert.equal(run('n(byId[4])'),3,'Purchase Undo does not remove collection progress');
run("updatePurchase('north',true)");
run("updateCount(7,5)");
run("updateCount(29,3)");
run("updatePurchase('west',true)");
assert.equal(run("has('west')"),true);
run("updatePurchase('north',false)");
assert.equal(run("has('west')"),false,'Removing prerequisite cascades');
run('undoLastHistory()');
assert.equal(run("has('west')"),true,'Undo of cascade restores dependent purchases');
assert.equal(run("has('north')"),true);

// Session completion creates history and Undo restores the current guided source.
fresh();
run("farm().purchases.north=true;plannerChooseRoute('salmence');routeStart()");
run('farm().routeSessions.salmence.currentId=34;save()');
run('routeCollect()');
assert.equal(run('routeSession().currentId'),35);
assert.equal(run('n(byId[34])'),1);
run('undoLastHistory()');
assert.equal(run('routeSession().currentId'),34,'Undo restores last guided position');
assert.equal(run('n(byId[34])'),0,'Undo restores guided collection count');
run("store.farms.push(makeFarm('Independent'));store.current=1;updateCount(3,1)");
assert.equal(run('farm().history.length'),1,'Second farm has its own events');
run('store.current=0');
assert.equal(run('farm().history.length'),0,'First farm history remains independent');
assert.equal(run('backupData().version'),2,'Run 21 does not change backup schema version');

// Run 20: Wiki-grounded hint buckets, unhinted exceptions, and read-only discrepancy logic.
fresh();
assert.equal(run("PARROT_HINTS.length"),24,'Wiki hint categories represented');
assert.equal(run("PARROT_UNHINTED.reduce((v,id)=>v+byId[id].count,0)"),8,'Eight unhinted walnuts preserved');
assert.equal(run("PARROT_UNHINTED.join(',')"),'4,6,14,65','Only Wiki-supported unhinted source IDs');
for(const hint of run('PARROT_HINTS')){
 assert.ok(hint[2].length,'Every hint bucket contains candidates');
 for(const id of hint[2])assert.ok(sources.find(d=>d.id===id),'Hint bucket has known source '+id);
}
const oldProgress=JSON.stringify(run("farm().progress")),oldPurchase=JSON.stringify(run("farm().purchases"));
run("parrotSetHint('mussels')");
assert.equal(run("parrotChoice"),'mussels');
assert.ok(run("parrotHintView().includes('Mussel nodes')"));
assert.ok(run("parrotHintView().includes('Walnuts without parrot hints')"));
assert.ok(run("parrotHintView().includes('Guide')"));
run("reconcileGameTotal='13';reconcileGameWallet='4'");
assert.equal(run('reconciliationCalculate().difference'),13);
assert.equal(run('reconciliationCalculate().walletDifference'),4);
assert.ok(run("reconciliationResults().includes('Game has 13 more')"));
run("reconcileGameTotal='131'");
assert.equal(run("reconciliationCalculate().valid"),false,'Reject impossible reported total');
run("reconcileGameTotal='2.5'");
assert.equal(run("reconciliationCalculate().valid"),false,'Reject fractional walnut count');
run("reconcileGameTotal='0';reconcileGameWallet=''");
assert.equal(run("reconciliationCalculate().difference"),0);
assert.equal(JSON.stringify(run("farm().progress")),oldProgress,'Hint and reconciliation features cannot change collected walnuts');
assert.equal(JSON.stringify(run("farm().purchases")),oldPurchase,'Read-only reviews cannot change purchases');
assert.equal(run('backupData().version'),2,'Backup format unchanged');

// Run 19 guided route sessions: persistent state, order, progress, blocked access, and backup.
fresh();
assert.equal(run('routeSession()'),null,'No session until started');
run('routeStart()');
assert.equal(run('routeSession().active'),true);
assert.equal(run('routeSession().currentId'),3,'Salmence begins in East chapter');
run('routeAdvance("skip")');
assert.equal(run('routeSession().currentId'),4,'Skip advances without collecting');
assert.ok(run('routeSession().skipped.includes(3)'),'Skip is session-local');
assert.equal(run('n(byId[3])'),0,'Skip does not mark collected');
assert.equal(run('plannerReady(byId[4])'),false,'Shrine is accessible but not ready without a banana');
run('routeCollect()');
assert.equal(run('n(byId[4])'),0,'Banana shrine cannot be auto-completed without player-confirmed banana');
run("setPreparationStage('banana','ready')");
assert.equal(run('collected()'),0,'Preparation alone never adds walnuts');
run('routeCollect()');
assert.equal(run('n(byId[4])'),3,'Fixed multi-walnut puzzle collected atomically');
assert.equal(run('routeSession().currentId'),5);
run('routeAdvance("next")');
assert.equal(run('routeSession().currentId'),6,'Next follows the documented route order');
assert.equal(run('n(byId[5])'),0,'Next does not award a walnut');
run("farm().purchases.north=true;farm().routeSessions.salmence.currentId=34;save()");
run('routeCollect()');
assert.equal(run('routeSession().currentId'),35,'Completing a mid-route walnut advances forward, not back to East');

run('routeRevisit()');
assert.equal(run('routeSession().skipped.length'),0);
const sessionBackup=JSON.stringify(run('backupData()'));
assert.equal(JSON.parse(sessionBackup).version,2,'Existing backup format retained');
assert.equal(run('parseBackup('+JSON.stringify(sessionBackup)+').farms[0].routeSessions.salmence.currentId'),35,'Route position survives backup');
run("store.farms.push(makeFarm('Second Session'));store.current=1;plannerChooseRoute('wiki');routeStart()");
assert.equal(run("routeSession().currentId"),3,'Second farm independently starts route');
run('routeAdvance("next")');
run('store.current=0');
assert.equal(run('routeSession().currentId'),35,'First farm route state isolated');
run('plannerChooseRoute("wiki");routeStart()');
assert.equal(run('routeSession().currentId'),3,'Separate route remembers its own step');
run('plannerChooseRoute("salmence")');
assert.equal(run('routeSession().currentId'),35,'Switching routes preserves previous step');
const cleanSession=run("sanitizeFarm({name:'Sanitize',routeSessions:{salmence:{currentId:999,active:true,skipped:[3,3,999,-1]}}})");
assert.equal(cleanSession.routeSessions.salmence.currentId,null);
assert.equal(cleanSession.routeSessions.salmence.skipped.join(','),'3');
assert.equal(run("sanitizeFarm({name:'Legacy'}).routeSessions.salmence"),undefined,'Older backup remains compatible');
assert.equal(run("sanitizeFarm({name:'Legacy'}).prepMilestones.banana"),undefined,'Legacy backups do not silently imply a banana');
assert.equal(run("sanitizeFarm({name:'Test',prepMilestones:{banana:'ready',melon:'ready',wheat:'ready',garlic:'ready',unknown:'ready'}}).prepMilestones.unknown"),undefined,'Preparation fields use a fixed whitelist');
assert.equal(run("plannerReady(byId[9])"),false,'Frog Melon requires repaired farmhouse and confirmed mature crop');
fresh();
run('plannerChooseRoute("wiki");routeStart()');
run('routeAdvance("accessible")');
assert.equal(run('routeSession().currentId'),5,'Accessible shortcut passes banana shrine until prepared');
run('updatePurchase("north",true)');
run('routeAdvance("accessible")');
assert.ok(run('available(byId[routeSession().currentId])'),'Find Next Accessible never selects blocked walnut');
fresh();
run('plannerChooseRoute("custom")');
run('farm().customRoute=[63,3,4,...SOURCES.filter(d=>![63,3,4].includes(d.id)).map(d=>d.id)];save();routeStart()');
assert.equal(run('routeSession().currentId'),63,'Custom route order preserved even when first step is blocked');
assert.ok(run('missing(byId[routeSession().currentId]).length')>0);
run('routeCollect()');
assert.equal(run('n(byId[63])'),0,'Blocked walnut cannot be collected through guided mode');
run('routeAdvance("accessible")');
assert.equal(run('routeSession().currentId'),3,'Accessible shortcut finds next valid source without changing custom sequence');
fresh();
run('plannerChooseRoute("wiki");routeStart()');
run('farm().routeSessions.wiki.currentId=2;save()');
run('routeCollect()');
assert.equal(run('n(byId[2])'),1,'Activity source increments one at a time');
assert.equal(run('routeSession().currentId'),2,'Partially complete activity stays current');
for(let i=0;i<4;i++)run('routeCollect()');
assert.equal(run('n(byId[2])'),5,'Activity count caps at source total');
assert.notEqual(run('routeSession().currentId'),2,'Finishing activity advances');

// Planner route sources, farm isolation, backup compatibility and custom ordering.
fresh();
assert.equal(run("farm().plannerRoute"),'salmence','Salmence default for a new farm');
assert.equal(run("plannerFullSequence().length"),69,'Salmence chapter route covers all 69 walnut sources');
assert.equal(run("plannerFullSequence()[0].region"),'East','Video begins in forest');
assert.equal(run("plannerFullSequence().filter(d=>salmenceSection(d)==='office').length"),6,'Field Office chapter is separate');
for(const preset of ['wiki','progression','adaptive'])assert.equal(run("plannerFullSequence('"+preset+"').length"),69,'Preset covers each source: '+preset);
run("plannerChooseRoute('wiki')");
assert.equal(run("farm().plannerRoute"),'wiki');
run("plannerCopyCustom()");
assert.equal(run("farm().plannerRoute"),'custom');
assert.equal(run("farm().customRoute.length"),69);
const originalFirst=run("farm().customRoute[0]"),originalSecond=run("farm().customRoute[1]");
run("plannerMoveCustom("+originalSecond+",-1)");
assert.equal(run("farm().customRoute[0]"),originalSecond,'Custom move rearranges source');
assert.equal(run("farm().customRoute[1]"),originalFirst);
assert.equal(run("plannerFullSequence()[0].id"),originalSecond);
run("updateCount("+originalSecond+",byId["+originalSecond+"].count)");
assert.equal(run("plannerFullSequence().filter(d=>n(d)<d.count)[0].id"),originalFirst,'Finished sources excluded from next steps');
const savedRoute=JSON.stringify(run("backupData()")),routeRecord=JSON.parse(savedRoute);
assert.equal(routeRecord.version,2,'Original backup version remains');
assert.equal(routeRecord.farms[0].plannerRoute,'custom');
assert.equal(routeRecord.farms[0].customRoute[0],originalSecond);
run("store.farms.push(makeFarm('Other Route'));store.current=1;plannerChooseRoute('adaptive')");
assert.equal(run("farm().plannerRoute"),'adaptive');
run("store.current=0");
assert.equal(run("farm().plannerRoute"),'custom','Choice belongs to its farm');
assert.equal(run("farm().customRoute[0]"),originalSecond);
const cleaned=run("sanitizeFarm({name:'Test',plannerRoute:'custom',customRoute:[3,3,999,-5,4,1.5]})");
assert.equal(cleaned.customRoute.join(','),'3,4','Reject duplicate and invalid custom IDs');
assert.equal(run("sanitizeFarm({name:'Old Save'}).plannerRoute"),'salmence','Legacy saved farm defaults safely');
assert.equal(run("sanitizeFarm({name:'Bad Route',plannerRoute:'bad'}).plannerRoute"),'salmence');
const importedRoute=run("parseBackup("+JSON.stringify(savedRoute)+")");
assert.equal(importedRoute.farms[0].customRoute[0],originalSecond,'Route restored from JSON backup');

// Planner, prerequisite filtering, deferred sources and map navigation.
fresh();
assert.equal(run('route().length'),69);
run("farm().skips[3]=true;save();draw()");
assert.ok(!run('route().some(d=>d.id===3)'));
run('delete farm().skips[3]');
assert.ok(run('route().some(d=>d.id===3)'));
assert.ok(run("missing(byId[63]).length")>=1,'Resort required before Southeast');
run("openOnMap(63)");
assert.equal(run('region'),'South');
assert.equal(run('southSubmap'),'Southeast');
assert.equal(run('tab'),'map');
run("openOnMap(66)");
assert.equal(run('southSubmap'),'PirateCove');
run("openOnMap(34)");
assert.equal(run('region'),'North');
assert.equal(run('tab'),'map');
run("changeRegion('West')");
assert.equal(run('region'),'West');

// Touch/zoom controls and cluster visibility exercised without physical Safari.
const stage=getEl('regionalMapStage'),viewport=getEl('regionalMapViewport');
run('mapZoom=1;zoomRegionalMap(1.5)');
assert.ok(run('mapZoom')>1);
assert.ok(stage.style.transform.includes('scale('));
run('resetRegionalMap()');
assert.equal(run('mapZoom'),1);
run("region='North';mapZoom=1");
const normal=run("verifiedMapPins('North')");
assert.ok(normal.includes('detail(')||normal.includes('openMapGroup('));
run('mapZoom=4');
const expanded=run("verifiedMapPins('North')");
assert.ok((expanded.match(/openMapGroup/g)||[]).length<=(normal.match(/openMapGroup/g)||[]).length);
assert.ok(/viewport-fit=cover/.test(html)||/name="viewport"/.test(html),'iPhone viewport configured');
assert.ok(/touch-action:none/.test(html),'Touch gestures scoped to map');
assert.ok(/max-width:390px/.test(html),'Narrow-screen style rules present');
// Failed storage writes must not create fake progress or report a successful import.
fresh();run('save()');
const persistedBeforeFailure=storage.get('walnut-companion-v2');
writeFails=true;
run('updateCount(3,1)');
assert.equal(run('collected()'),0,'Failed save rolls back progress immediately');
assert.equal(storage.get('walnut-companion-v2'),persistedBeforeFailure,'Failed write leaves persistent data intact');
assert.equal(run('storageHealth'),'unavailable');
await context.importBackup({text:async()=>JSON.stringify(original)});
assert.equal(storage.get('walnut-companion-v2'),persistedBeforeFailure,'Failed import does not overwrite storage');
assert.equal(run('collected()'),0,'Failed import rolls back the in-memory farm');
writeFails=false;
assert.equal(run('save()'),true,'Saving resumes when storage becomes available');
assert.equal(run('storageHealth'),'ok');

// Invalid saved JSON must not be silently destroyed on startup or later writes.
let overwrites=0;
const corruptStorage='{unreadable-user-progress';
const badContext=vm.createContext({
 localStorage:{getItem:()=>corruptStorage,setItem:()=>{overwrites++}},
 document:{getElementById:getEl,querySelectorAll:()=>[],querySelector:()=>null},
 window:{scrollTo(){}},console,setTimeout:()=>1,clearTimeout:()=>{},
 confirm:()=>true,Date,Blob,URL:{createObjectURL:()=>'',revokeObjectURL(){}},
});
vm.runInContext(app,badContext,{filename:'tracker-corrupt.js'});
assert.equal(vm.runInContext('storageHealth',badContext),'corrupt');
assert.equal(vm.runInContext('storageRecoveryRaw',badContext),corruptStorage);
assert.equal(vm.runInContext('save()',badContext),false);
assert.equal(overwrites,0,'Corrupted local save is protected from automatic overwrite');
assert.ok(vm.runInContext('stats()',badContext).includes('Download unreadable save'),'Recovery UI is visible');

console.log('PASS: E2E 69 sources / 130 walnuts; 11 upgrades; farm isolation; backup roundtrip/rejection; planner; maps; mobile contracts');
