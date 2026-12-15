import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {inflateSync} from 'node:zlib';
const file=p=>readFileSync(new URL('../'+p,import.meta.url));
const at=p=>file(p).toString('utf8');
const html=at('index.html'),manifest=JSON.parse(at('manifest.webmanifest')),sw=at('sw.js');
const icon=file('walnut-tilted-180-v21.png');
for(const size of [180,192,512]){const path=`walnut-tilted-${size}-v21.png`;const bytes=file(path);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size)}
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.scope,'./');
assert.ok(manifest.icons.some(icon=>icon.type==='image/png'&&icon.sizes==='192x192'));
assert.ok(manifest.icons.some(icon=>icon.type==='image/png'&&icon.sizes==='512x512'));
assert.ok(manifest.icons.some(icon=>icon.type==='image/png'&&icon.sizes==='180x180'));
assert.equal(icon.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Apple icon is an actual PNG');
assert.equal(icon.readUInt32BE(16),180);assert.equal(icon.readUInt32BE(20),180);
// Decode every PNG chunk and verify its CRC and pixel stream. Header-only checks missed corrupted icons.
const crcBytes=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=c&1?(c>>>1)^0xedb88320:c>>>1}return (c^0xffffffff)>>>0};
let offset=8,idat=[],sawEnd=false;
while(offset<icon.length){
 const n=icon.readUInt32BE(offset),kind=icon.toString('ascii',offset+4,offset+8);
 assert.ok(offset+12+n<=icon.length,'PNG chunk is complete');
 const payload=icon.subarray(offset+8,offset+8+n);
 assert.equal(crcBytes(icon.subarray(offset+4,offset+8+n)),icon.readUInt32BE(offset+8+n),'PNG '+kind+' CRC');
 if(kind==='IDAT')idat.push(payload);
 offset+=12+n;
 if(kind==='IEND'){sawEnd=true;break}
}
assert.ok(sawEnd&&offset===icon.length,'PNG complete and free of extra/corrupt bytes');
const channels=icon[25]===3?1:icon[25]===2?3:icon[25]===6?4:0;
assert.ok(channels,'Supported PNG color type');
const rowBytes=Math.ceil(180*channels*icon[24]/8);
assert.equal(inflateSync(Buffer.concat(idat)).length,180*(rowBytes+1),'PNG pixel stream decompresses at source bit depth');

assert.match(html,/apple-mobile-web-app-capable/);
assert.match(html, /<meta name="apple-mobile-web-app-status-bar-style" content="default">/,'Opaque iOS status bar');
assert.match(html, /@media\s*\(display-mode:\s*standalone\)\s*and\s*\(max-width:\s*600px\)/,'Standalone-only iPhone safe-area adjustment');
assert.match(html, /html,body\{background:#15372d\}/,'Solid green standalone background');
assert.match(html, /<div class="ios-status-surface" aria-hidden="true"><\/div>/,'Opaque status surface is present at first paint');
assert.match(html, /\.ios-status-surface\{[\s\S]*?position:fixed;[\s\S]*?top:0;left:0;right:0;[\s\S]*?background-color:#15372d;/,'Full-width fixed opaque top color extension');
assert.match(html, /padding-top:calc\(max\(44px, env\(safe-area-inset-top, 0px\)\) \+ 13px\)/,'Header below fixed status surface');
assert.match(html, /padding-bottom:calc\(max\(34px, env\(safe-area-inset-bottom, 0px\)\) \+ 38px\)/,'Bottom home-indicator clearance');

assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\.\/walnut-tilted-180-v21.png"/);
assert.match(html,/updateViaCache:'none'/);assert.match(html,/visibilitychange/);
assert.match(html,/addEventListener\('online',check\)/);assert.match(html,/Update app/);
assert.match(html,/change reverted/);assert.match(html,/Progress is not saving/);
assert.match(html,/const STORAGE_KEY='walnut-companion-v2'/);
assert.match(sw,/golden-walnut-shell-v23/);assert.match(sw,/SKIP_WAITING/);
assert.match(html,/function offlinePrepare\(/,'Opt-in preparation has a dedicated operation');
assert.match(html,/OFFLINE_SHELL_FILES=\[/,'Eligible first-party shell explicitly scoped');
assert.match(html,/const OFFLINE_SHELL_CACHE='golden-walnut-shell-v23'/,'Preparation uses active service-worker cache');
assert.match(html,/Cache Storage|CacheStorage|offlineAvailable/,'Storage readiness detection exists');
assert.match(html,/Wiki game maps and/,'External game images explicitly excluded');
assert.doesNotMatch(sw,/stardewvalleywiki\.com/,'Worker does not cache third-party game art');

const scope='https://example.test/tracker/';
const listeners={},removed=[],installed=[],cached=new Map();
let skipCalls=0,claimCalls=0,networkOn=true,networkFailureMode='offline',cacheWriteFails=false;
const activeKeys=['golden-walnut-shell-v1','golden-walnut-shell-v12b','golden-walnut-shell-v19','golden-walnut-shell-v20','golden-walnut-shell-v21','golden-walnut-shell-v23','unrelated-cache'];
const expectedShell=['index.html','manifest.webmanifest','walnut-tilted-180-v21.png','walnut-tilted-192-v21.png','walnut-tilted-512-v21.png'].map(p=>scope+p);
const cache={
 addAll:async urls=>{installed.push(...urls);for(const url of urls)cached.set(url,new Response('installed'))},
 match:async url=>cached.get(url)?.clone()||null,
 put:async(url,response)=>{if(cacheWriteFails)throw Error('QuotaExceededError');cached.set(url,response.clone())}
};
const sandbox={URL,Response,Promise,console,setTimeout,clearTimeout,AbortController,
 self:{registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{claimCalls++}},skipWaiting:()=>{skipCalls++},addEventListener:(name,fn)=>listeners[name]=fn},
 caches:{keys:async()=>activeKeys,delete:async key=>{removed.push(key);return true},open:async()=>cache},
 fetch:async()=>{if(!networkOn){if(networkFailureMode==='server')return new Response('Unavailable',{status:503});throw Error('offline')}return new Response('<!doctype html><title>New version</title>',{status:200,headers:{'Content-Type':'text/html'}})}
};
vm.runInNewContext(sw,sandbox);
const wait=async(type,arg={})=>{let pending;listeners[type]({...arg,waitUntil:p=>{pending=p}});await pending};
await wait('install');
assert.deepEqual(installed,expectedShell,'All shell assets pre-cached at installation');
assert.equal(skipCalls,0,'Update does not automatically replace the controlling service worker');
await wait('activate');
assert.deepEqual(removed,['golden-walnut-shell-v1','golden-walnut-shell-v12b','golden-walnut-shell-v19','golden-walnut-shell-v20','golden-walnut-shell-v21'],'Only obsolete tracker cache removed');
assert.equal(claimCalls,1);
listeners.message({data:{type:'UNRELATED'}});
assert.equal(skipCalls,0);
listeners.message({data:{type:'SKIP_WAITING'}});
assert.equal(skipCalls,1,'Explicit user update activates waiting worker');
const navigate=async url=>{
 let pending;
 listeners.fetch({request:{mode:'navigate',url},respondWith:p=>{pending=p}});
 return pending?await pending:null;
};
const online=await navigate(scope+'index.html');
assert.equal(online.status,200);
assert.match(await (await cache.match(scope+'index.html')).text(),/New version/,'Network result replaces cached shell');
networkOn=false;
const offline=await navigate(scope+'index.html');
assert.equal(offline.status,200);
assert.match(await offline.text(),/New version/,'Offline navigation serves updated shell');
networkFailureMode='server';
const degraded=await navigate(scope+'index.html');
assert.equal(degraded.status,200,'HTTP 503 does not displace existing cached app');
networkFailureMode='offline';
networkOn=true;cacheWriteFails=true;
const quotaFallback=await navigate(scope+'index.html');
assert.equal(quotaFallback.status,200,'Cache quota failure does not block online app');
cacheWriteFails=false;networkOn=false;
const cachedIndex=cached.get(scope+'index.html');cached.delete(scope+'index.html');
const coldWithoutCache=await navigate(scope+'index.html');
assert.equal(coldWithoutCache.status,503,'Evicted shell returns actionable 503 instead of crashing');
assert.match(await coldWithoutCache.text(),/Reconnect and open Golden Walnut Tracker/);
cached.set(scope+'index.html',cachedIndex);
assert.equal(await navigate('https://another.test/index.html'),null,'Other origins are not intercepted');
for(const name of ['walnut-tilted-180-v21.png','walnut-tilted-192-v21.png','walnut-tilted-512-v21.png'])assert.equal(cached.has(scope+name),true,name+' cached offline');

// Failed update installs remove only the new incomplete cache and never delete
// the older worker's working version.
{
 const failed={},deleted=[],keys=['golden-walnut-shell-v21','golden-walnut-shell-v23'];
 const localSandbox={URL,Response,Promise,console,setTimeout,clearTimeout,AbortController,
  self:{registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{}},
   skipWaiting:()=>{},addEventListener:(n,fn)=>failed[n]=fn},
  caches:{open:async()=>({addAll:async()=>{throw Error('QuotaExceededError')},match:async()=>null}),
   delete:async k=>{deleted.push(k);return true},keys:async()=>keys},
  fetch:async()=>new Response('live')};
 vm.runInNewContext(sw,localSandbox);
 let installPromise;
 failed.install({waitUntil:p=>installPromise=p});
 await assert.rejects(installPromise,/QuotaExceededError/);
 assert.deepEqual(deleted,['golden-walnut-shell-v23'],'Only failed new cache is discarded');
 let activatePromise;
 failed.activate({waitUntil:p=>activatePromise=p});
 await assert.rejects(activatePromise,/New shell missing/);
 assert.deepEqual(deleted,['golden-walnut-shell-v23'],'Failed activation leaves older shell cache intact');
}
// A hanging network navigation must fall back instead of waiting indefinitely.
{
 const stalled={},content=new Response('Previous cached shell');
 const localSandbox={URL,Response,Promise,console,AbortController,clearTimeout:()=>{},
  setTimeout:fn=>{queueMicrotask(fn);return 1},
  self:{registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{}},
   skipWaiting:()=>{},addEventListener:(n,fn)=>stalled[n]=fn},
  caches:{open:async()=>({match:async()=>content.clone(),put:async()=>{}})},
  fetch:async(_req,options)=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))};
 vm.runInNewContext(sw,localSandbox);
 let answer;
 stalled.fetch({request:{mode:'navigate',url:scope+'index.html'},respondWith:p=>answer=p});
 const recovered=await answer;
 assert.equal(await recovered.text(),'Previous cached shell','Stalled network served known-good shell');
}

console.log('PASS: PWA installation assets, PNG signature/dimensions, explicit worker activation, version cache replacement, online/offline navigation and isolated farm storage');
