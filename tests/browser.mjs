// Chromium mobile-browser QA for Golden Walnut Tracker.
// Runs against the local working tree, not the user's saved data.
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const appUrl='file://'+path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../index.html');
const screenshotDir=path.resolve('browser-qa');
await fs.mkdir(screenshotDir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const summary=[];
try {
 for(const width of [320,390,402]){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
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
  assert.equal(await page.locator('#stats').isVisible(),true);
  const header=await page.locator('header').textContent();
  assert.ok(header.includes('Golden Walnut Tracker'));

  await page.locator('button.chip').filter({hasText:'North'}).first().click();
  await page.waitForSelector('#regionalMapViewport');
  assert.equal(await page.evaluate(()=>SOURCES.filter(d=>d.verifiedPin?.map==='North').length),16,'Sixteen underlying North coordinates');
  assert.ok(await page.locator('.detail-map-pin').count()>=5,'Clickable North markers/clusters rendered');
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
  await page.locator('button.chip').filter({hasText:'Island overview'}).first().click();
  await page.locator('button.chip').filter({hasText:'East'}).first().click();
  await page.getByRole('button',{name:/Banana shrine/}).first().click();
  const banana=page.getByRole('checkbox',{name:/Mark Banana shrine collected/});
  await banana.check();
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Three-walnut puzzle marks entire reward');
  await page.keyboard.press('Escape');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>n(byId[4])),3,'Completion survives browser reload');
  await page.getByRole('button',{name:/Banana shrine/}).first().click();
  await page.getByRole('checkbox',{name:/Mark Banana shrine collected/}).uncheck();
  assert.equal(await page.evaluate(()=>n(byId[4])),0,'Undo restores entire puzzle reward');
  await page.keyboard.press('Escape');
  await page.locator('button.chip').filter({hasText:'North'}).first().click();

  await page.getByRole('button',{name:'Zoom in'}).click();
  const scale=await page.locator('#regionalMapStage').evaluate(el=>el.style.transform);
  assert.ok(scale.includes('scale(1.5)'),'Zoom in transforms stage');
  await page.getByRole('button',{name:'Reset map zoom'}).click();
  const reset=await page.locator('#regionalMapStage').evaluate(el=>el.style.transform);
  assert.ok(reset.includes('scale(1)'),'Reset map zoom');

  // Simulated two-finger gesture through Chromium's mobile input protocol.
  const cdp=await context.newCDPSession(page);
  const box=await page.locator('#regionalMapViewport').boundingBox();
  assert.ok(box,'Map viewport rendered');
  const x=box.x+box.width/2,y=box.y+Math.min(box.height/2,180);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-20,y},{x:x+20,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-50,y},{x:x+50,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const touchZoom=await page.evaluate(()=>mapZoom);
  assert.ok(touchZoom>1,'Pinch gesture changes zoom');

  await page.getByRole('button',{name:'Volcano Forge',exact:true}).click();
  assert.ok(await page.locator('.detail-map-pin').count()>=2,'Caldera has two Forge pins');
  await page.screenshot({path:path.join(screenshotDir,'forge-'+width+'.png'),fullPage:true});
  await page.locator('button.chip').filter({hasText:'Island overview'}).first().click();
  await page.locator('button.chip').filter({hasText:'South'}).first().click();
  await page.getByRole('button',{name:'Pirate Cove',exact:true}).click();
  assert.ok(await page.locator('.detail-map-pin').count()>=1,'Pirate Cove coordinate marker rendered');
  await page.screenshot({path:path.join(screenshotDir,'pirate-cove-'+width+'.png'),fullPage:true});
  await page.locator('button.chip').filter({hasText:'Island overview'}).first().click();
  await page.locator('button.chip').filter({hasText:'East'}).first().click();
  assert.ok(await page.locator('.detail-map-pin').count()>=2,'East jungle markers rendered');
  await page.screenshot({path:path.join(screenshotDir,'east-'+width+'.png'),fullPage:true});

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

  assert.equal(jsErrors.length,0,'No uncaught page errors at '+width+': '+jsErrors.join(';'));
  summary.push({width,overflow:extent.documentWidth>extent.viewport,pinchZoom:touchZoom,wikiMap:mapImageState,wikiPreview:previewState,jsErrors});
  await context.close();
 }
 console.log('PASS: Browser QA, widths 320/390/402, navigation, pin modal, pinch/reset, submaps, image fallback');
 console.log(JSON.stringify(summary));
} finally{await browser.close();}
