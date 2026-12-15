// Chromium mobile-browser QA for Golden Walnut Tracker.
// Runs against the local working tree, not the user's saved data.
import {chromium, webkit} from 'playwright';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const appUrl='file://'+path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../index.html');
const screenshotDir=path.resolve('browser-qa',process.env.QA_ENGINE||'chromium');
await fs.mkdir(screenshotDir,{recursive:true});
const engine=process.env.QA_ENGINE||'chromium';
assert.ok(['chromium','webkit'].includes(engine),'Supported browser engine');
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox']}:{})});
const summary=[];
// Screenshots must reflect a settled Wiki image or a visible fallback, not the transient blank grid.
async function captureMap(page,filename){
 await page.waitForFunction(()=>{
  const img=document.querySelector('.detail-map-image');
  if(!img)return false;
  return (img.complete&&img.naturalWidth>0)||document.querySelector('.map-missing')?.hidden===false;
 },null,{timeout:20000});
 await page.screenshot({path:path.join(screenshotDir,filename),fullPage:true});
}
try {
 for(const width of [320,390,402]){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
  const page=await context.newPage();
  const jsErrors=[];
  page.on('pageerror',e=>jsErrors.push(e.message));
  await page.goto(appUrl,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#body .actualmap',{timeout:15000});
  if(width===320){
   const inventory=await page.evaluate(async()=>{
    const urls=[
     ...Object.entries(MAP_IMAGES).map(([name,src])=>({name:'map:'+name,src})),
     ...Object.keys(WIKI_IMAGE_HASHES).map(name=>({name:'preview:'+name,src:wikiImageUrl(name)}))
    ];
    const results=[];
    async function check(entry){
     return await new Promise(resolve=>{
      const img=new Image();
      const tm=setTimeout(()=>resolve({name:entry.name,loaded:false,reason:'timeout'}),8000);
      img.onload=()=>{clearTimeout(tm);resolve({name:entry.name,loaded:true,width:img.naturalWidth})};
      img.onerror=()=>{clearTimeout(tm);resolve({name:entry.name,loaded:false,reason:'load-error'})};
      img.src=entry.src;
     });
    }
    for(let i=0;i<urls.length;i+=6)results.push(...await Promise.all(urls.slice(i,i+6).map(check)));
    return results;
   });
   const failed=inventory.filter(a=>!a.loaded);
   const maps=inventory.filter(a=>a.name.startsWith('map:'));
   const previews=inventory.filter(a=>a.name.startsWith('preview:'));
   console.log('WIKI_ASSET_AUDIT '+JSON.stringify({total:inventory.length,mapsLoaded:maps.filter(x=>x.loaded).length,mapsTotal:maps.length,previewsLoaded:previews.filter(x=>x.loaded).length,previewsTotal:previews.length,failures:failed}));
   // Remote assets are externally hosted; the app has links and a tile-grid fallback if any become unavailable.
  }

  const extent=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
  assert.ok(extent.documentWidth<=extent.viewport+2,'Horizontal overflow on '+width+': '+JSON.stringify(extent));
  const shellSpacing=await page.locator('.app').evaluate(el=>{
    const css=getComputedStyle(el);
    return {top:parseFloat(css.paddingTop),bottom:parseFloat(css.paddingBottom)};
  });
  assert.ok(shellSpacing.top>=10,'Mobile shell has additional top clearance at '+width);
  assert.ok(shellSpacing.bottom>=50,'Mobile shell preserves Home-indicator scroll clearance at '+width);
  assert.equal(await page.locator('#stats').isVisible(),true);
  const header=await page.locator('header').textContent();
  assert.ok(header.includes('Golden Walnuts'));
  assert.equal(await page.locator('nav.tabs [data-tab]').count(),3,'Only Map, Checklist and Planner are primary tabs');
  assert.equal(await page.locator('.compact-header .header-farm').count(),1,'Farm profile is in compact header');
  assert.equal(await page.locator('#stats .progress-summary').count(),1,'Progress has one compact summary');
  assert.equal(await page.getByRole('button',{name:'About and help'}).count(),1,'Help and attribution remain reachable');
  assert.equal(await page.locator('.region-choices').count(),0,'Overview has no duplicate region buttons');
  assert.ok(await page.getByRole('heading',{name:'Ginger Island'}).isVisible(),'Overview has map title');
  assert.equal(await page.locator('.map-overview-hint').count(),0,'Persistent instruction removed');
  assert.equal(await page.locator('.actualmap-region path').count(),0,'No dashed overlapping region outlines');
  assert.equal(await page.locator('.actualmap-region .region-name').count(),4,'Only four names are displayed on map');
  assert.equal(await page.locator('.overview-region-tile').count(),5,'All four regions and island-wide sources have compact summary tiles');
  assert.equal(await page.locator('.overview-region-row,.overview-region-details').count(),0,'Map overview no longer repeats Checklist expanders');
  const overviewGrid=await page.locator('.overview-region-grid').evaluate(el=>{
    const tiles=[...el.querySelectorAll('.overview-region-tile')].map(t=>t.getBoundingClientRect());
    const parent=el.getBoundingClientRect();
    return {width:parent.width,height:parent.height,tileWidths:tiles.map(t=>t.width),
      maxRight:Math.max(...tiles.map(t=>t.right)),parentRight:parent.right,
      labels:[...el.querySelectorAll('.overview-region-tile-name')].map(t=>t.textContent),
      totals:[...el.querySelectorAll('.overview-region-tile-count')].map(t=>t.textContent.replace(/\s/g,''))};
  });
  assert.deepEqual(overviewGrid.labels,['North','West','East','South','Island-wide']);
  assert.deepEqual(overviewGrid.totals,['0/49','0/52','0/11','0/12','0/6'],'Region totals remain accurate');
  assert.ok(overviewGrid.maxRight<=overviewGrid.parentRight+1,'All tiles fit without horizontal overflow');
  assert.ok(overviewGrid.height<175,'Balanced two-row cards stay compact at mobile width');
  const cardGeometry=await page.locator('.overview-region-tile').evaluateAll(els=>
    els.map(el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height}}));
  assert.equal(new Set(cardGeometry.map(r=>Math.round(r.y))).size,2,'Five cards use exactly two rows');
  assert.ok(cardGeometry[3].width>cardGeometry[0].width,'Second row has two wider cards, not an empty square');
  assert.ok(Math.abs(cardGeometry[3].width-cardGeometry[4].width)<2,'Second row is balanced');
  // Checklist: one-tap fixed rewards, guide access, region groups, and activity counters.
  await page.locator('nav.tabs [data-tab="list"]').click();
  assert.equal(await page.locator('.checklist-region-toggle').count(),5,'Checklist retains five source groups');
  assert.ok(await page.getByRole('button',{name:'Filter by walnut method'}).isVisible());
  assert.equal(await page.locator('.checklist-methods').count(),0,'Advanced method filters hidden initially');
  assert.ok(await page.locator('.checklist-region-content .checklist-row').count()>=4,'East sources open by default');
  const countBefore=await page.evaluate(()=>collected());
  await page.locator('.checklist-check').first().click();
  assert.ok((await page.evaluate(()=>collected()))>countBefore,'Tap directly marks fixed source complete');
  await page.locator('.checklist-filters button').filter({hasText:'Completed'}).click();
  assert.equal(await page.locator('.checklist-check.checked').count(),1,'Completed filter shows marked source');
  await page.locator('.checklist-check.checked').first().click();
  assert.equal(await page.evaluate(()=>collected()),countBefore,'Tap again undoes completion');
  await page.locator('.checklist-filters button').filter({hasText:'Remaining'}).click();
  await page.getByRole('button',{name:'Filter by walnut method'}).click();
  await page.getByRole('button',{name:'Activities',exact:true}).click();
  await page.getByRole('button',{name:/Island-wide/}).last().click();
  assert.ok(await page.locator('.checklist-region-content .counter').count()>0,'Activity sources expose one-tap counters in Checklist');
  await page.locator('.checklist-region-content .counter button:not([disabled])').first().click();
  assert.ok((await page.evaluate(()=>collected()))>countBefore,'Activity counter increments progress');
  await page.evaluate(()=>{for(const d of SOURCES.filter(d=>d.type==='activity'))farm().progress[d.id]=0;save()});
  await page.locator('nav.tabs [data-tab="plan"]').click();
  assert.ok(await page.getByRole('heading',{name:'Your Next Steps'}).isVisible());
  assert.equal(await page.locator('#plannerRouteChoice').inputValue(),'salmence','Salmence is the default guided route');
  const contextTips=page.locator('details.planner-contextual');
  assert.ok(await contextTips.isVisible(),'While Youre Here reminders render on Planner');
  assert.match(await contextTips.locator('summary').innerText(),/2 tips/,'Only early-region tips appear before unlocks');
  await contextTips.locator('summary').click();
  assert.equal(await contextTips.locator('.planner-contextual-item').count(),2);
  const beforeReminder=await page.evaluate(()=>collected());
  await contextTips.locator('input[type="checkbox"]').first().check();
  assert.ok(await page.locator('details.planner-contextual').evaluate(el=>el.open),'Context stays expanded after changing Started');
  assert.equal(await page.evaluate(()=>collected()),beforeReminder,'Reminder preparation does not collect a walnut');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('walnut-companion-v2')).farms[0].preps[2]),true);
  await page.evaluate(()=>{farm().purchases.north=true;farm().purchases.west=true;save();draw()});
  assert.ok(await page.locator('details.planner-contextual').evaluate(el=>el.open),'Context stays expanded through unlock');
  assert.ok(await page.getByText('Start Birdie’s quest early').isVisible(),'West reminder appears on unlock');
  assert.ok(await page.getByText('Gather fossils as you explore').isVisible(),'North reminder appears on unlock');

  await page.getByRole('button',{name:'Start Route'}).click();
  assert.equal(await page.evaluate(()=>routeSession().currentId),3,'Guided route starts at first Salmence source');
  await page.getByRole('button',{name:'Skip for Now'}).click();
  assert.equal(await page.evaluate(()=>routeSession().currentId),4,'Skip advances without collecting');
  assert.equal(await page.evaluate(()=>n(byId[3])),0);
  assert.ok(await page.getByRole('button',{name:'Collected',exact:true}).isDisabled(),'Banana shrine blocked without confirmed banana');
  assert.ok(await page.getByText('Preparation needed — not yet ready').isVisible(),'Planner explains banana blocker');
  await page.getByRole('combobox',{name:'banana preparation status'}).selectOption('ready');
  assert.equal(await page.evaluate(()=>collected()),0,'Preparation never changes walnut total');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('walnut-companion-v2')).farms[0].prepMilestones.banana),'ready','Banana readiness saved');
  await page.getByRole('button',{name:'Collected',exact:true}).click();
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Fixed reward collected atomically');
  assert.equal(await page.evaluate(()=>routeSession().currentId),5,'Completion advances session');
  assert.ok(await page.getByRole('button',{name:'Resume'}).isVisible(),'Resume remains available');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('walnut-companion-v2')).farms[0].routeSessions.salmence.currentId),5,'Session persisted');
  // A blocked custom-route step must be visible, never falsely collectible.
  await page.evaluate(()=>{farm().customRoute=[63,3,...SOURCES.filter(d=>![63,3].includes(d.id)).map(d=>d.id)];farm().plannerRoute='custom';save();draw()});
  await page.getByRole('button',{name:'Start Route'}).click();
  assert.equal(await page.evaluate(()=>routeSession().currentId),63,'Custom session follows its first blocked step');
  assert.ok(await page.getByText('Blocked — not accessible yet').isVisible(),'Blockers are disclosed in session');
  assert.ok(await page.getByRole('button',{name:'Collected',exact:true}).isDisabled(),'Blocked step cannot be marked collected');
  await page.getByRole('button',{name:'Find Next Ready'}).click();
  assert.equal(await page.evaluate(()=>routeSession().currentId),3,'Accessible shortcut keeps custom route ordering');
  await page.evaluate(()=>{farm().progress[4]=0;farm().routeSessions={};farm().plannerRoute='salmence';farm().customRoute=[];save();draw()});
  assert.ok(await page.locator('.planner-chapter a').first().getAttribute('href').then(url=>url.includes('lSg8eBIfmuk')),'Salmence chapter link is anchored to published video');
  await page.locator('#plannerRouteChoice').selectOption('wiki');
  assert.equal(await page.evaluate(()=>farm().plannerRoute),'wiki','Wiki area route selectable');
  await page.locator('#plannerRouteChoice').selectOption('progression');
  assert.equal(await page.evaluate(()=>farm().plannerRoute),'progression','Unlock-first alternative selectable');
  await page.locator('#plannerRouteChoice').selectOption('adaptive');
  assert.equal(await page.evaluate(()=>farm().plannerRoute),'adaptive','Original adaptive route selectable');
  await page.getByRole('button',{name:'Customize this route'}).click();
  assert.equal(await page.locator('.planner-custom-row').count(),69,'Custom editor covers all source records');
  const startOrder=await page.locator('.planner-custom-name b').first().textContent();
  await page.locator('.planner-custom-row').first().locator('button').last().click();
  assert.notEqual(await page.locator('.planner-custom-name b').first().textContent(),startOrder,'Up/down changes custom route');
  await page.getByRole('button',{name:'Done'}).click();
  assert.equal(await page.locator('#plannerRouteChoice').inputValue(),'custom','Custom route stays selected');
  const savedCustom=await page.evaluate(()=>JSON.parse(localStorage.getItem('walnut-companion-v2')).farms[0].customRoute);
  assert.equal(savedCustom.length,69,'Custom ordering persists to existing v2 storage');
  await page.locator('#plannerRouteChoice').selectOption('salmence');
  await page.locator('#plannerRouteChoice').selectOption('custom');
  assert.deepEqual(await page.evaluate(()=>farm().customRoute),savedCustom,'Switching routes preserves custom order');

  assert.ok(await page.locator('.planner-recommend').count()<=3,'Planner initially shows top three');
  assert.equal(await page.locator('.planner-collapse-toggle').count(),7,'Planner secondary sections include source tools and history');
  if(await page.locator('.planner-recommend').count()){
   await page.locator('.planner-recommend').first().click();
   assert.ok(await page.getByRole('button',{name:'Defer recommendation'}).isVisible(),'Defer moved into recommendation details');
   await page.getByRole('button',{name:'Defer recommendation'}).click();
   await page.locator('.planner-collapse-toggle').filter({hasText:'Deferred'}).click();
   assert.ok(await page.getByRole('button',{name:'Restore'}).count()>0,'Deferred task remains recoverable');
   await page.getByRole('button',{name:'Restore'}).first().click();
  }
  // Run 20: both reviews remain read-only even when game count differs.
  const beforeHint=await page.evaluate(()=>JSON.stringify(farm().progress));
  await page.locator('.planner-collapse-toggle').filter({hasText:'Parrot Hint Solver'}).click();
  await page.getByRole('button',{name:'Open Hint Solver'}).click();
  assert.equal(await page.locator('#hintPick option').count(),25,'Hint themes and placeholder available');
  await page.locator('#hintPick').selectOption('mussels');
  assert.ok(await page.getByText('Mussel nodes',{exact:true}).count()>0,'Mussel clue gives source-backed candidate');
  assert.ok(await page.getByRole('heading',{name:/Walnuts without parrot hints/}).isVisible());
  assert.equal(await page.evaluate(()=>PARROT_UNHINTED.reduce((n,id)=>n+byId[id].count,0)),8,'Eight walnut exceptions match Wiki');
  await page.getByRole('button',{name:'Back to Planner'}).click();
  await page.locator('.planner-collapse-toggle').filter({hasText:'Game Count Check'}).click();
  await page.getByRole('button',{name:'Compare Counts'}).click();
  await page.getByRole('spinbutton',{name:'Game total found'}).fill('9');
  assert.ok(await page.getByText('Game has 9 more collected walnuts than the tracker.').isVisible());
  await page.getByRole('spinbutton',{name:'Game unspent walnuts'}).fill('2');
  assert.ok(await page.getByText(/Unspent-wallet difference/).isVisible());
  assert.equal(await page.evaluate(()=>JSON.stringify(farm().progress)),beforeHint,'Tools must not alter recorded walnut progress');
  await page.getByRole('button',{name:'Back to Planner'}).click();
  // Run 21: the darts source is incrementally earned, with an undoable farm history.
  await page.evaluate(()=>{tab='list';filter='all';method='activities';checklistExpandedRegion='South';draw()});
  const dartRow=page.locator('.checklist-row').filter({hasText:'Pirate Cove darts'});
  assert.ok(await dartRow.locator('.counter').isVisible(),'Darts has an individual counter');
  await dartRow.getByRole('button',{name:'Add one walnut to Pirate Cove darts'}).click();
  assert.equal(await page.evaluate(()=>n(byId[65])),1,'Darts adds just one walnut');
  await page.locator('nav.tabs [data-tab="plan"]').click();
  await page.locator('.planner-collapse-toggle').filter({hasText:'Changes & Undo'}).click();
  assert.ok(await page.getByText('Pirate Cove darts',{exact:true}).count()>0,'Change history names the source');
  await page.getByRole('button',{name:'Undo last change'}).click();
  assert.equal(await page.evaluate(()=>n(byId[65])),0,'Undo restores one-walnut change');
  await page.evaluate(()=>{tab='list';method='all';filter='all';checklistExpandedRegion='East';draw()});
  const bananaRow=page.locator('.checklist-row').filter({hasText:'Banana shrine'});
  assert.equal(await bananaRow.locator('.counter').count(),0,'Atomic banana reward has no incremental counter');
  await bananaRow.getByRole('button',{name:'Mark Banana shrine collected'}).click();
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Banana shrine is awarded together');
  await page.locator('nav.tabs [data-tab="plan"]').click();
  const historyToggle=page.locator('.planner-collapse-toggle').filter({hasText:'Changes & Undo'});
  if(await historyToggle.getAttribute('aria-expanded')==='false')await historyToggle.click();
  await page.getByRole('button',{name:'Undo last change'}).click();
  assert.equal(await page.evaluate(()=>n(byId[4])),0,'Undo restores atomic puzzle to uncollected');
  await page.locator('nav.tabs [data-tab="map"]').click();

  assert.deepEqual((await page.locator('.overview-region-tile-count').allTextContents()).map(v=>v.replace(/\s/g,'')),['0/49','0/52','0/11','0/12','0/6']);
  assert.equal(await page.locator('.overview-region-row,#overview-sources-All,#overview-sources-East').count(),0,'Map summary has no duplicated expanders');
  await page.locator('nav.tabs [data-tab="list"]').click();
  assert.equal(await page.locator('.checklist-region-toggle').count(),5,'Checklist retains five expandable groups');
  const islandToggle=page.locator('.checklist-region-toggle').filter({hasText:'Island-wide'});
  if(await islandToggle.getAttribute('aria-expanded')!=='true')await islandToggle.click();
  assert.equal(await page.locator('.checklist-region-content .checklist-row').count(),2,'Island-wide detail remains in Checklist');
  const eastToggle=page.locator('.checklist-region-toggle').filter({hasText:'East'});
  if(await eastToggle.getAttribute('aria-expanded')!=='true')await eastToggle.click();
  assert.equal(await page.locator('.checklist-region-content .checklist-row').count(),5,'East detail remains in Checklist');
  await page.locator('nav.tabs [data-tab="map"]').click();

  await page.getByRole('button',{name:'About and help'}).click();
  assert.ok(await page.getByRole('dialog').isVisible(),'Help remains reachable from header');
  await page.keyboard.press('Escape');

  await page.locator('.actualmap-region[aria-label^="Open Island East"]').click();
  assert.ok(await page.locator('.region-choices').isVisible(),'Region switching remains available inside regional maps');
  assert.equal(await page.locator('.compact-source').count(),3,'Map shows three location rows by default');
  assert.equal(await page.getByRole('button',{name:/Show all .* locations/}).count(),1,'Full regional destination list remains accessible');
  assert.equal(await page.getByText('Island-wide fishing').count(),0,'Duplicated global fishing panel removed from Map');
  assert.equal(await page.getByText('Actual in-game map imagery').count(),0,'Long map explanation removed from Map');
  assert.equal(await page.locator('.map-extra').count(),1,'Map options available collapsed');
  await page.getByRole('button',{name:/Show all .* locations/}).click();
  assert.ok(await page.locator('.compact-source').count()>3,'Expanded location list shows all');
  await page.getByRole('button',{name:'Show fewer'}).click();
  assert.equal(await page.locator('.compact-source').count(),3,'Location list collapses');
  await page.locator('button.chip').filter({hasText:'North'}).first().click();
  await page.waitForSelector('#regionalMapViewport');
  assert.equal(await page.evaluate(()=>SOURCES.filter(d=>d.verifiedPin?.map==='North').length),16,'Sixteen underlying North coordinates');
  assert.ok(await page.locator('.detail-map-pin').count()>=5,'Clickable North markers/clusters rendered');
  const walnutMarker=await page.locator('.detail-map-pin:not(.cluster)').first().evaluate(el=>{
    const symbol=getComputedStyle(el,'::before');
    return {
      visibleSize:parseFloat(symbol.width),
      hitSize:el.getBoundingClientRect().width,
      background:symbol.backgroundColor,
      halo:symbol.boxShadow,
      border:symbol.borderColor
    };
  });
  assert.ok(walnutMarker.visibleSize>=10&&walnutMarker.visibleSize<=15,'Walnut markers have readable mobile size');
  assert.ok(walnutMarker.hitSize>=30,'Larger visible markers preserve generous tap targets');
  assert.ok(walnutMarker.halo.includes('rgb(')&&walnutMarker.halo.split('rgb(').length>=3,'Walnut marker has contrasting layered halo');
  assert.ok(walnutMarker.background!=='rgba(0, 0, 0, 0)','Gold marker background remains visible');
  assert.ok(await page.locator('.detail-map-pin.cluster').count()>0,'Nearby North walnuts remain clustered rather than obscuring the map');
  const clusterOutline=await page.locator('.detail-map-pin.cluster').first().evaluate(el=>getComputedStyle(el).boxShadow);
  assert.notEqual(clusterOutline,'none','Cluster markers also have a visible contrasting outline');
  await page.locator('.detail-map-pin').first().click();
  assert.ok(await page.getByRole('dialog').isVisible(),'Pin opens detail modal');
  await page.getByRole('dialog').locator('button').first().click();

  // Keyboard access: dialog receives focus and Escape returns to its originating map marker.
  const entry=page.locator('.detail-map-pin').first();
  await entry.focus();
  await entry.press('Enter');
  assert.ok(await page.getByRole('dialog').isVisible(),'Keyboard activates map location');
  assert.equal(await page.getByRole('dialog').evaluate(el=>document.activeElement===el),true,'Modal receives keyboard focus');
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(),0,'Escape closes the detail dialog');
  assert.equal(await entry.evaluate(el=>document.activeElement===el),true,'Focus returns to the source pin');

  // Detail checkbox and counter changes update actual totals and survive a reload.
  await page.locator('button.chip').filter({hasText:'Overview'}).first().click();
  await page.locator('.actualmap-region[aria-label^="Open Island East"]').click();
  await page.evaluate(()=>{region='East';tab='map';draw();detail(4)});
  const banana=page.getByRole('checkbox',{name:/Mark Banana shrine collected/});
  await banana.check();
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Three-walnut puzzle marks entire reward');
  await page.keyboard.press('Escape');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Completion survives browser reload');
  await page.evaluate(()=>{region='East';tab='map';draw();detail(4)});
  await page.getByRole('checkbox',{name:/Mark Banana shrine collected/}).uncheck();
  assert.equal(await page.evaluate(()=>n(byId[4])),0,'Undo restores entire puzzle reward');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.compact-source').count(),3,'Map shows three location rows by default');
  assert.equal(await page.getByRole('button',{name:/Show all .* locations/}).count(),1,'Full regional destination list remains accessible');
  assert.equal(await page.getByText('Island-wide fishing').count(),0,'Duplicated global fishing panel removed from Map');
  assert.equal(await page.getByText('Actual in-game map imagery').count(),0,'Long map explanation removed from Map');
  assert.equal(await page.locator('.map-extra').count(),1,'Map options available collapsed');
  await page.getByRole('button',{name:/Show all .* locations/}).click();
  assert.ok(await page.locator('.compact-source').count()>3,'Expanded location list shows all');
  await page.getByRole('button',{name:'Show fewer'}).click();
  assert.equal(await page.locator('.compact-source').count(),3,'Location list collapses');
  await page.locator('button.chip').filter({hasText:'North'}).first().click();

  await page.getByRole('button',{name:'Zoom in'}).click();
  const scale=await page.locator('#regionalMapStage').evaluate(el=>el.style.transform);
  assert.ok(scale.includes('scale(1.5)'),'Zoom in transforms stage');
  await page.getByRole('button',{name:'Reset map zoom'}).click();
  const reset=await page.locator('#regionalMapStage').evaluate(el=>el.style.transform);
  assert.ok(reset.includes('scale(1)'),'Reset map zoom');

  // Simulated two-finger gesture through Chromium's mobile input protocol.
  const box=await page.locator('#regionalMapViewport').boundingBox();
  assert.ok(box,'Map viewport rendered');
  const x=box.x+box.width/2,y=box.y+Math.min(box.height/2,180);
  if(engine==='chromium'){
   const cdp=await context.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-20,y},{x:x+20,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-50,y},{x:x+50,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   // CDP does not work in WebKit. Dispatch touch-shaped DOM events to exercise
   // the app's WebKit event handlers, not native multitouch hardware behavior.
   await page.locator('#regionalMapViewport').evaluate((el,xy)=>{
    const point=(id,x)=>({identifier:id,target:el,clientX:x,clientY:xy.y,screenX:x,screenY:xy.y,pageX:x,pageY:xy.y});
    const fire=(type,dist)=>{
     const touches=type==='touchend'?[]:[point(1,xy.x-dist),point(2,xy.x+dist)];
     const event=new Event(type,{bubbles:true,cancelable:true});
     Object.defineProperty(event,'touches',{value:touches});
     Object.defineProperty(event,'targetTouches',{value:touches});
     Object.defineProperty(event,'changedTouches',{value:touches});
     el.dispatchEvent(event);
    };
    fire('touchstart',20);fire('touchmove',50);fire('touchend',50);
   },{x,y});
  }
  const touchZoom=await page.evaluate(()=>mapZoom);
  assert.ok(touchZoom>1,'Pinch gesture changes zoom');

  await page.getByRole('button',{name:'Volcano Forge',exact:true}).click();
  assert.ok(await page.locator('.detail-map-pin').count()>=2,'Caldera has two Forge pins');
  await captureMap(page,'forge-'+width+'.png');
  await page.locator('button.chip').filter({hasText:'Overview'}).first().click();
  await page.locator('.actualmap-region[aria-label^="Open Island South"]').click();
  await page.getByRole('button',{name:'Pirate Cove',exact:true}).click();
  assert.ok(await page.locator('.detail-map-pin').count()>=1,'Pirate Cove coordinate marker rendered');
  await captureMap(page,'pirate-cove-'+width+'.png');
  await page.locator('button.chip').filter({hasText:'Overview'}).first().click();
  await page.locator('.actualmap-region[aria-label^="Open Island East"]').click();
  assert.ok(await page.locator('.detail-map-pin').count()>=2,'East jungle markers rendered');
  await captureMap(page,'east-'+width+'.png');

  // Inspect actual Wiki-hosted image loading rather than assuming the network permits it.
  const mapImageState=await page.locator('.detail-map-image').evaluate(async img=>{
   if(!img.complete)await Promise.race([new Promise(resolve=>img.addEventListener('load',resolve,{once:true})),new Promise(resolve=>img.addEventListener('error',resolve,{once:true})),new Promise(resolve=>setTimeout(resolve,7000))]);
   return {loaded:img.complete&&img.naturalWidth>0,naturalWidth:img.naturalWidth,source:img.currentSrc};
  });
  await page.locator('.detail-map-pin').first().click();
  const preview=page.locator('[role="dialog"] .gallery-image-link img').first();
  let previewState={available:false,loaded:false};
  if(await preview.count()){
   await preview.scrollIntoViewIfNeeded();
   previewState=await preview.evaluate(async img=>{
    if(!img.complete)await Promise.race([new Promise(resolve=>img.addEventListener('load',resolve,{once:true})),new Promise(resolve=>img.addEventListener('error',resolve,{once:true})),new Promise(resolve=>setTimeout(resolve,7000))]);
    return {available:true,loaded:img.complete&&img.naturalWidth>0,naturalWidth:img.naturalWidth};
   });
   // If an image preview fails, the original Wiki file link remains usable.
   await preview.evaluate(img=>{img.src='file:///missing-wiki-preview.png'});
   await page.waitForFunction(()=>document.querySelector('[role="dialog"] .gallery-image-link img')?.hidden);
   assert.ok((await page.locator('[role="dialog"] .gallery-image-link').first().getAttribute('href')).includes('stardewvalleywiki.com/File:'));
  }
  await page.getByRole('dialog').locator('button').first().click();

  // Deliberate image failure should expose a usable Wiki fallback.
  await page.locator('.detail-map-image').evaluate(img=>{img.src='file:///invalid-missing-image.png'});
  await page.waitForFunction(()=>!document.querySelector('.map-missing')?.hidden);
  assert.ok(await page.locator('.map-missing a').isVisible());
  const grid=await page.locator('.detail-image-shell').evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,bg:getComputedStyle(el).backgroundImage}));
  assert.ok(grid.w>0&&grid.h>0,'Fallback tile-grid keeps nonzero dimensions');
  assert.ok(Math.abs(grid.h/grid.w-60/43)<.02,'East fallback preserves original 43x60 map geometry');
  assert.ok(grid.bg.includes('linear-gradient'),'Fallback grid has schematic tile markings');
  assert.ok(await page.locator('.detail-map-pin').count()>=2,'Pins remain accessible when Wiki map image fails');

  if(width===390){
   // Map-specific guides should not repeat all North destinations on the two-pin Forge map.
   await page.evaluate(()=>{region='North';northSubmap='Caldera';tab='map';draw()});
   assert.deepEqual(await page.evaluate(()=>mapRelevantSources('North').map(d=>d.id)),[60,69],'Forge guide only includes its two bush walnuts');
   assert.equal(await page.evaluate(()=>mapRelevantActivities('North').length),0,'No unrelated North activity counters in Forge');
   const forgePanel=page.locator('.panel').filter({has:page.getByText('Walnut locations')});
   assert.equal(await forgePanel.locator('.compact-source-list > button').count(),2,'Forge destination guide is compact');
   assert.ok(await page.getByRole('button',{name:'All North sources'}).isVisible(),'Full North checklist is still reachable');
   await page.getByRole('button',{name:'All North sources'}).click();
   assert.equal(await page.evaluate(()=>tab),'list');
   assert.equal(await page.evaluate(()=>filter),'all');

   await page.evaluate(()=>{region='South';southSubmap='Southeast';tab='map';draw()});
   assert.deepEqual(await page.evaluate(()=>mapRelevantSources('South').map(d=>d.id)),[63,64]);
   assert.deepEqual(await page.evaluate(()=>mapRelevantActivities('South').map(d=>d.id)),[62]);
   await page.getByRole('button',{name:'Pirate Cove',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>mapRelevantSources('South').map(d=>d.id)),[66]);
   assert.deepEqual(await page.evaluate(()=>mapRelevantActivities('South').map(d=>d.id)),[65]);

   // All dialogs should announce their own accessible heading, not a generic walnut label.
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   assert.equal(await page.getByRole('dialog').getAttribute('aria-labelledby'),'active-modal-heading');
   assert.equal(await page.getByRole('dialog').locator('#active-modal-heading').textContent(),'Farm profiles & backups');
   page.once('dialog',dialog=>dialog.accept('QA Test Farm'));
   await page.getByRole('button',{name:'+ New farm'}).click();
   assert.equal(await page.evaluate(()=>farm().name),'QA Test Farm');
   assert.equal(await page.evaluate(()=>collected()),0);
   await page.evaluate(()=>detail(3));
   await page.getByRole('checkbox',{name:'Mark Jungle path bush collected'}).check();
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>collected()),1);
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   await page.getByRole('button',{name:'Switch',exact:true}).click();
   assert.equal(await page.evaluate(()=>farm().name),'My Farm');
   assert.equal(await page.evaluate(()=>collected()),0,'Farm profiles cannot share progress');
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   await page.getByRole('button',{name:'Switch',exact:true}).click();
   assert.equal(await page.evaluate(()=>farm().name),'QA Test Farm');
   assert.equal(await page.evaluate(()=>collected()),1);

   // Run 24: diagnostics are read-only in both mobile browser engines.
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   const beforeDiagnosis=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
   await page.getByRole('button',{name:'On-Device Diagnostics'}).click();
   assert.ok(await page.getByRole('heading',{name:'On-Device Diagnostics'}).isVisible());
   await page.waitForFunction(()=>document.getElementById('diagnostics-integrity')?.textContent.includes('PASS:'));
   assert.ok(await page.getByText(/Not running in detected standalone mode/).isVisible(),'Browser tab is not misidentified as installed iPhone app');
   assert.ok(await page.getByText(/Service Worker or secure origin unavailable/).isVisible(),'Local file preview diagnostics show worker limitations');
   assert.ok(await page.getByText(/JSON backup v2/).isVisible(),'Current backup compatibility checked');
   assert.ok(await page.getByText(/Farm data unchanged by checks/).isVisible(),'Read-only status displayed');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),beforeDiagnosis,'Diagnostics do not mutate storage');
   await page.getByRole('button',{name:'Run diagnostics'}).click();
   await page.waitForFunction(()=>document.getElementById('diagnostics-integrity')?.textContent.includes('PASS:'));
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),beforeDiagnosis,'Repeated diagnostics remain read-only');
   await page.locator('#diagnosticsFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('not json')});
   await page.waitForFunction(()=>document.getElementById('diagnostics-file-result')?.textContent.includes('Backup not valid'));
   assert.ok(await page.getByText(/Backup not valid/).isVisible(),'Invalid backup rejected without import');
   const fileBackup=await page.evaluate(()=>JSON.stringify(backupData()));
   await page.locator('#diagnosticsFile').setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(fileBackup)});
   await page.waitForFunction(()=>document.getElementById('diagnostics-file-result')?.textContent.includes('Valid backup v2'));
   assert.ok(await page.getByText(/Valid backup v2/).isVisible(),'Valid backup inspected without importing');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),beforeDiagnosis,'Backup validation leaves farms intact');
   await page.keyboard.press('Escape');
   // Run 22: offline setup is honest on local previews and does not touch farms.
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   await page.getByRole('button',{name:'Offline readiness'}).click();
   assert.ok(await page.getByRole('heading',{name:'Prepare for Offline Play'}).isVisible(),'Offline readiness reachable from farm management');
   assert.ok(await page.getByText('8 Wiki game maps and 53 Wiki guide screenshots: online-only').isVisible(),'All remote images disclosed as online-only');
   assert.ok(await page.getByText(/requires the installed HTTPS app/).isVisible(),'Local preview is not misidentified as offline-ready');
   assert.equal(await page.evaluate(()=>offlineAudit().externals),61);
   assert.equal(await page.evaluate(()=>offlineAudit().firstParty),5);
   assert.equal(await page.evaluate(()=>collected()),1,'Inspection does not change active farm progress');
   const beforeOfflineCheck=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
   await page.getByRole('button',{name:'Prepare for Offline Play'}).click();
   assert.ok(await page.getByText(/Offline preparation unavailable in this browser or local file preview/).isVisible(),'Unsupported local caching fails visibly');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),beforeOfflineCheck,'Failed readiness preparation never changes farm data');
   await page.keyboard.press('Escape');
   // Native file share uses the unchanged v2 format and cannot mutate progress.
   const shareBefore=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
   const shared=await page.evaluate(async()=>{
     const prevShare=Object.getOwnPropertyDescriptor(navigator,'share');
     const prevCanShare=Object.getOwnPropertyDescriptor(navigator,'canShare');
     let captured=null;
     Object.defineProperty(navigator,'canShare',{configurable:true,value:({files})=>files?.length===1});
     Object.defineProperty(navigator,'share',{configurable:true,value:async ({files})=>{
       captured={name:files[0].name,type:files[0].type,text:await files[0].text()};
     }});
     try{await shareBackup();return captured}
     finally{
       if(prevShare)Object.defineProperty(navigator,'share',prevShare);else delete navigator.share;
       if(prevCanShare)Object.defineProperty(navigator,'canShare',prevCanShare);else delete navigator.canShare;
     }
   });
   assert.equal(shared.name,'ginger-island-walnut-backup.json');
   assert.equal(shared.type,'application/json');
   assert.equal(JSON.parse(shared.text).version,2);
   assert.equal(JSON.parse(shared.text).farms.length,2);
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),shareBefore,'Share does not modify farms');
   const [shareFallback]=await Promise.all([
     page.waitForEvent('download'),
     page.evaluate(async()=>{
       const prior=Object.getOwnPropertyDescriptor(navigator,'canShare');
       Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false});
       try{await shareBackup()}finally{if(prior)Object.defineProperty(navigator,'canShare',prior);else delete navigator.canShare}
     })
   ]);
   assert.equal(shareFallback.suggestedFilename(),'ginger-island-walnut-backup.json');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),shareBefore,'Fallback does not modify farms');
   // An unsupported canShare implementation may throw. It must still download safely.
   const [throwsFallback]=await Promise.all([
     page.waitForEvent('download'),
     page.evaluate(async()=>{
       const prior=Object.getOwnPropertyDescriptor(navigator,'canShare');
       Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>{throw new TypeError('unsupported file sharing')}});
       try{await shareBackup()}finally{if(prior)Object.defineProperty(navigator,'canShare',prior);else delete navigator.canShare}
     })
   ]);
   assert.equal(throwsFallback.suggestedFilename(),'ginger-island-walnut-backup.json');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),shareBefore,'Thrown canShare does not mutate farm state');
   // User-cancelled Share Sheets must not silently create a download.
   const cancel=await page.evaluate(async()=>{
     const s=Object.getOwnPropertyDescriptor(navigator,'share'),c=Object.getOwnPropertyDescriptor(navigator,'canShare');
     Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
     Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('cancelled','AbortError')}});
     try{await shareBackup();return true}
     finally{
       if(s)Object.defineProperty(navigator,'share',s);else delete navigator.share;
       if(c)Object.defineProperty(navigator,'canShare',c);else delete navigator.canShare;
     }
   });
   assert.equal(cancel,true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),shareBefore,'Cancel does not modify progress');
   // Exercise the complete existing farm save model, not just a single walnut.
   await page.evaluate(()=>{
     farm().plannerRoute='custom';
     farm().customRoute=[3,4,65];
     farm().routeSessions.custom={currentId:4,skipped:[3],active:true};
     farm().flags.rain=true;
     farm().preps[29]=true;
     farm().skips[12]=true;
     farm().history.push({kind:'collection',id:3,before:0,after:1,label:'QA progress',at:Date.now()});
     save();
   });
   const completeBackup=await page.evaluate(()=>JSON.stringify(backupData()));
   await page.evaluate(()=>{
     farm().plannerRoute='wiki';farm().customRoute=[];farm().routeSessions={};
     farm().flags.rain=false;farm().preps[29]=false;farm().skips[12]=false;farm().history=[];
     save();
   });
   page.once('dialog',dialog=>dialog.accept());
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   await page.locator('#backupinput').setInputFiles({name:'complete-backup.json',mimeType:'application/json',buffer:Buffer.from(completeBackup)});
   await page.waitForFunction(()=>farm().plannerRoute==='custom');
   const restoredFull=await page.evaluate(()=>({
     farms:store.farms.length,route:farm().plannerRoute,custom:farm().customRoute,
     session:farm().routeSessions.custom,flag:farm().flags.rain,
     preparation:farm().preps[29],skip:farm().skips[12],history:farm().history.length
   }));
   assert.equal(restoredFull.farms,2);
   assert.equal(restoredFull.route,'custom');
   assert.deepEqual(restoredFull.custom,[3,4,65]);
   assert.deepEqual(restoredFull.session,{currentId:4,skipped:[3],active:true});
   assert.equal(restoredFull.flag,true);
   assert.equal(restoredFull.preparation,true);
   assert.equal(restoredFull.skip,true);
   assert.ok(restoredFull.history>0);
   // Genuine browser download and file-input restore, not model-only simulated functions.
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   assert.ok(await page.getByRole('button',{name:'Restore Backup'}).isVisible(),'Restore is a semantic button rather than an unfocusable label');
   const [download]=await Promise.all([
     page.waitForEvent('download'),
     page.getByRole('button',{name:'Export all profiles'}).click()
   ]);
   assert.ok(download.suggestedFilename().endsWith('.json'),'Export provides JSON file');
   const backupText=await fs.readFile(await download.path(),'utf8');
   const backup=JSON.parse(backupText);
   assert.equal(backup.farms.length,2);
   assert.equal(backup.farms[backup.current].name,'QA Test Farm');
   assert.equal(backup.farms[backup.current].progress['3'],1);
   await page.keyboard.press('Escape');
   await page.evaluate(()=>updateCount(3,0));
   assert.equal(await page.evaluate(()=>collected()),0);
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   page.once('dialog',dialog=>dialog.accept());
   const [restorePicker]=await Promise.all([
     page.waitForEvent('filechooser'),
     page.getByRole('button',{name:'Restore Backup'}).click()
   ]);
   await restorePicker.setFiles({name:'good-backup.json',mimeType:'application/json',buffer:Buffer.from(backupText)});
   await page.waitForFunction(()=>collected()===1);
   assert.equal(await page.locator('#backupinput').count(),0,'Successful restore closes and removes the file picker');
   assert.ok(await page.getByRole('button',{name:'Switch or manage farm profile'}).isVisible(),'Restore closes dialog on success');
   assert.equal(await page.evaluate(()=>store.farms.length),2,'Import restores farm list');
   const snapshot=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
   await page.getByRole('button',{name:'Switch or manage farm profile'}).click();
   page.once('dialog',dialog=>dialog.dismiss());
   await page.locator('#backupinput').setInputFiles({name:'good-backup.json',mimeType:'application/json',buffer:Buffer.from(backupText)});
   await page.waitForFunction(()=>document.querySelector('#backupinput')?.value==='');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),snapshot,'Declined restore leaves farms intact');
   await page.locator('#backupinput').setInputFiles({name:'invalid-backup.json',mimeType:'application/json',buffer:Buffer.from('{"app":"walnut-companion","version":3,"farms":[]}')});
   await page.waitForFunction(()=>document.querySelector('#backupinput')?.value==='');
   assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),snapshot,'Invalid backup preserves progress');
   await page.keyboard.press('Escape');
   await page.screenshot({path:path.join(screenshotDir,'farm-backup-390.png'),fullPage:true});
  }
  assert.equal(jsErrors.length,0,'No uncaught page errors at '+width+': '+jsErrors.join(';'));
  summary.push({width,overflow:extent.documentWidth>extent.viewport,pinchZoom:touchZoom,wikiMap:mapImageState,wikiPreview:previewState,jsErrors});
  await context.close();
 }
 console.log('PASS: '+engine+' Browser QA, widths 320/390/402, navigation, pin modal, pinch/reset, submaps, image fallback');
 console.log(JSON.stringify({engine,summary}));
} finally{await browser.close();}
