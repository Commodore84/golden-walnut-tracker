import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const file=p=>readFileSync(new URL('../'+p,import.meta.url));
const at=p=>file(p).toString('utf8');
const html=at('index.html'),manifest=JSON.parse(at('manifest.webmanifest')),sw=at('sw.js');
const icon=file('golden-walnut-180.png');
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.scope,'./');
assert.ok(manifest.icons.some(icon=>icon.type==='image/svg+xml'));
assert.ok(manifest.icons.some(icon=>icon.type==='image/png'&&icon.sizes==='180x180'));
assert.equal(icon.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Apple icon is an actual PNG');
assert.equal(icon.readUInt32BE(16),180);assert.equal(icon.readUInt32BE(20),180);
assert.match(html,/apple-mobile-web-app-capable/);
assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\.\/golden-walnut-180.png"/);
assert.match(html,/updateViaCache:'none'/);assert.match(html,/visibilitychange/);
assert.match(html,/addEventListener\('online',check\)/);assert.match(html,/Update app/);
assert.match(html,/change reverted/);assert.match(html,/Progress is not saving/);
assert.match(html,/const STORAGE_KEY='walnut-companion-v2'/);
assert.match(sw,/golden-walnut-shell-v19/);assert.match(sw,/SKIP_WAITING/);
const scope='https://example.test/tracker/';
const listeners={},removed=[],installed=[],cached=new Map();
let skipCalls=0,claimCalls=0,networkOn=true;
const activeKeys=['golden-walnut-shell-v1','golden-walnut-shell-v12b','golden-walnut-shell-v19','unrelated-cache'];
const expectedShell=['index.html','manifest.webmanifest','golden-walnut.svg','golden-walnut-180.png'].map(p=>scope+p);
const cache={
 addAll:async urls=>{installed.push(...urls);for(const url of urls)cached.set(url,new Response('installed'))},
 match:async url=>cached.get(url)?.clone()||null,
 put:async(url,response)=>{cached.set(url,response.clone())}
};
const sandbox={URL,Response,Promise,console,
 self:{registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{claimCalls++}},skipWaiting:()=>{skipCalls++},addEventListener:(name,fn)=>listeners[name]=fn},
 caches:{keys:async()=>activeKeys,delete:async key=>{removed.push(key);return true},open:async()=>cache},
 fetch:async()=>{if(!networkOn)throw Error('offline');return new Response('<!doctype html><title>New version</title>',{status:200,headers:{'Content-Type':'text/html'}})}
};
vm.runInNewContext(sw,sandbox);
const wait=async(type,arg={})=>{let pending;listeners[type]({...arg,waitUntil:p=>{pending=p}});await pending};
await wait('install');
assert.deepEqual(installed,expectedShell,'All shell assets pre-cached at installation');
assert.equal(skipCalls,0,'Update does not automatically replace the controlling service worker');
await wait('activate');
assert.deepEqual(removed,['golden-walnut-shell-v1','golden-walnut-shell-v12b'],'Only obsolete tracker cache removed');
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
assert.equal(await navigate('https://another.test/index.html'),null,'Other origins are not intercepted');
assert.equal(cached.has(scope+'golden-walnut-180.png'),true,'Install asset remains cached offline');
console.log('PASS: PWA installation assets, PNG signature/dimensions, explicit worker activation, version cache replacement, online/offline navigation and isolated farm storage');
