// Browser-level PWA shell caching and offline reload verification on a real HTTP origin.
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const engine=process.env.QA_ENGINE||'chromium';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const allowed=new Map([
 ['/', ['index.html','text/html']],['/index.html',['index.html','text/html']],
 ['/sw.js',['sw.js','text/javascript']],['/manifest.webmanifest',['manifest.webmanifest','application/manifest+json']],['/walnut-tilted-180-v21.png',['walnut-tilted-180-v21.png','image/png']],['/walnut-tilted-192-v21.png',['walnut-tilted-192-v21.png','image/png']],['/walnut-tilted-512-v21.png',['walnut-tilted-512-v21.png','image/png']]
]);
let failNavigation=false;
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=allowed.get(pathname);
 if(!file){res.writeHead(404);res.end('Not found');return}
 if(failNavigation&&(pathname==='/'||pathname==='/index.html')){res.writeHead(503);res.end('Temporary server outage');return}
 try{
  const bytes=await readFile(path.join(root,file[0]));
  res.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8','Cache-Control':'no-cache'});
  res.end(bytes);
 }catch{res.writeHead(500);res.end('Unavailable')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port;
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox']}:{})});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let page=await context.newPage();
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 const site='http://127.0.0.1:'+port+'/index.html';
 await page.goto(site,{waitUntil:'domcontentloaded'});
 assert.equal(await page.title(),'Golden Walnut Tracker');
 assert.equal(await page.evaluate(()=>window.matchMedia('(display-mode: standalone)').matches),false,'Browser visit is not a native installed PWA');
 const manifest=await page.locator('link[rel="manifest"]').getAttribute('href');
 assert.equal(manifest,'./manifest.webmanifest');
 await page.evaluate(async()=>{
  await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
 });
 assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),true,'Service worker controls the page');
 await page.evaluate(()=>{updateCount(3,1);updateCount(4,3)});
 assert.equal(await page.evaluate(()=>collected()),4);
 const shellCached=await page.evaluate(async()=>{
  const cache=await caches.open('golden-walnut-shell-v23');
  const response=await cache.match(new URL('./index.html',location.href).href);
  return !!response&&response.ok;
 });
 assert.equal(shellCached,true,'Application shell is cached after worker installation');
 // Real HTTP-origin readiness: can recheck the five first-party assets without
 // requesting copyrighted third-party images.
 await page.evaluate(()=>showOfflineReadiness());
 const initialCheck=await page.evaluate(async()=>{
  await offlineStatus();
  const cache=await caches.open('golden-walnut-shell-v23');
  return {status:document.getElementById('offlineStatus')?.textContent,
   urls:await Promise.all(OFFLINE_SHELL_FILES.map(async rel=>[rel,!!(await cache.match(new URL(rel,location.href).href))])),
   origin:location.origin,available:offlineAvailable()};
 });
 console.log('OFFLINE_READINESS_DIAGNOSTIC',JSON.stringify(initialCheck));
 assert.match(initialCheck.status||'',/shell ready for offline use/,'All first-party shell entries must be recognized as ready');
 assert.equal(await page.evaluate(()=>offlineAudit().externals),61);
 assert.equal(await page.locator('#offlineProgress').evaluate(el=>el.value),5);
 const priorSave=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
 await page.getByRole('button',{name:'Prepare for Offline Play'}).click();
 await page.waitForFunction(()=>document.getElementById('offlineStatus')?.textContent.includes('shell ready for offline use'));
 assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),priorSave,'Preparation does not alter farm save');
 await page.keyboard.press('Escape');

 // Run 24: inspect a real service-worker-controlled HTTP origin, without writes.
 const diagnosticsSnapshot=await page.evaluate(()=>localStorage.getItem('walnut-companion-v2'));
 await page.evaluate(()=>showDiagnostics());
 await page.waitForFunction(()=>document.getElementById('diagnostics-integrity')?.textContent.startsWith('PASS:'));
 const diag=await page.evaluate(()=>Object.fromEntries(['install','worker','cache','storage','update','backup','integrity'].map(k=>[k,document.getElementById('diagnostics-'+k)?.textContent])));
 assert.match(diag.worker,/PASS: Active worker controls this page/);
 assert.match(diag.cache,/PASS: 5 shell files cached/);
 assert.match(diag.storage,/PASS: Saved farm snapshot is readable/);
 assert.match(diag.backup,/PASS: 1 farm profile/);
 assert.match(diag.integrity,/PASS: Farm data unchanged/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('walnut-companion-v2')),diagnosticsSnapshot,'HTTP-origin diagnostics never change saved farm');
 await page.keyboard.press('Escape');

 // Intermittent HTTP 503 must use the previously cached shell.
 failNavigation=true;
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await page.title(),'Golden Walnut Tracker','503 served cached app');
 assert.equal(await page.evaluate(()=>collected()),4,'Network outage preserves progress');
 failNavigation=false;

 await context.setOffline(true);
 if(engine==='webkit'){
  // Linux Playwright WebKit crashes internally on both offline reload() and
  // offline new-page navigation. Validate storage and cache without falsely
  // claiming offline launch passed on physical iOS.
  await page.evaluate(()=>updateCount(5,1));
  assert.equal(await page.evaluate(()=>collected()),5,'Progress can change in an open offline WebKit page');
  await context.setOffline(false);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>collected()),5,'WebKit offline edits survive online restart');
  console.log('PARTIAL: WebKit SW shell cache and offline progress passed; fresh offline launch UNVERIFIED (Linux Playwright WebKit internal navigation error)');
 }else{
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.title(),'Golden Walnut Tracker','Offline service-worker reload works');
  assert.equal(await page.evaluate(()=>collected()),4,'Progress survives offline startup');
  assert.equal(await page.evaluate(()=>SOURCES.length),69);
  assert.equal(await page.evaluate(()=>SOURCES.reduce((n,d)=>n+d.count,0)),130);
  await page.evaluate(()=>{tab='map';region='East';draw()});
  await page.waitForSelector('.detail-map-pin');
  const fallback=page.locator('.map-missing');
  await page.waitForFunction(()=>document.querySelector('.map-missing')?.hidden===false);
  assert.ok(await fallback.getByRole('link').isVisible(),'Offline map retains Wiki source link');
  const geometry=await page.locator('.detail-image-shell').evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height}));
  assert.ok(geometry.w>0&&geometry.h>0,'Coordinate grid remains present offline');
  // Evicted HTML shell: fail safely offline, then recover when back online.
  await page.evaluate(async()=>{
   const c=await caches.open('golden-walnut-shell-v23');
   await c.delete(new URL('./index.html',location.href).href);
  });
  assert.equal(await page.evaluate(async()=>!!(await (await caches.open('golden-walnut-shell-v23')).match(new URL('./index.html',location.href).href))),false,'Shell eviction was actually applied');
  const emptyShell=await page.reload({waitUntil:'domcontentloaded'});
  assert.ok([200,503].includes(emptyShell.status()),'Eviction produces either browser-managed HTTP-cache recovery or explicit 503 fallback');
  if(emptyShell.status()===200){
   assert.equal(await page.evaluate(()=>collected()),4,'Browser HTTP cache recovery preserves saved walnuts');
  }else{
   assert.match(await page.locator('body').textContent(),/Reconnect and open Golden Walnut Tracker/,'Offline cache-loss guidance visible');
  }
  await context.setOffline(false);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>collected()),4,'Progress survives online recovery from evicted cache');
  assert.equal(await page.evaluate(async()=>!!(await (await caches.open('golden-walnut-shell-v23')).match(new URL('./index.html',location.href).href))),true,'Online reload restores shell cache');
  console.log('PASS: Chromium offline launch, saved walnuts, Wiki fallback and reconnection');
 }
 assert.equal(errors.length,0,'No JavaScript errors: '+errors.join(';'));
 await context.close();
}finally{
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
