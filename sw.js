/* Golden Walnut Tracker Run 23: versioned, self-contained, first-party shell.
   Farm saves remain in localStorage, not service-worker caches. */
const SHELL_CACHE='golden-walnut-shell-v23';
const SCOPE=self.registration.scope;
const APP_URL=new URL('./index.html',SCOPE).href;
const OFFLINE_FILES=[APP_URL,
 new URL('./manifest.webmanifest',SCOPE).href,
 new URL('./walnut-tilted-180-v21.png',SCOPE).href,
 new URL('./walnut-tilted-192-v21.png',SCOPE).href,
 new URL('./walnut-tilted-512-v21.png',SCOPE).href];
const NAV_TIMEOUT_MS=4000;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(SHELL_CACHE);
  // Atomic installation: an incomplete new shell never replaces the old one.
  try{await cache.addAll(OFFLINE_FILES)}
  catch(error){await caches.delete(SHELL_CACHE);throw error}
 })());
});
self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  // An activated worker has already installed its full new shell successfully.
  const own=await caches.open(SHELL_CACHE);
  if(!(await own.match(APP_URL)))throw Error('New shell missing; previous cache retained');
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('golden-walnut-shell-')&&k!==SHELL_CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||new URL(req.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL_CACHE);
  const cached=()=>cache.match(APP_URL);
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),NAV_TIMEOUT_MS);
  try{
   const live=await fetch(req,{signal:ctrl.signal});
   // Service outages and upstream errors should not displace a known-good shell.
   if(!live.ok){
    const backup=await cached();
    return backup||live;
   }
   if(new URL(req.url).pathname===new URL(APP_URL).pathname){
    try{await cache.put(APP_URL,live.clone())}catch{/* cache quota failure cannot block online navigation */}
   }
   return live;
  }catch{
   const backup=await cached();
   return backup||new Response('The offline app shell is unavailable. Reconnect and open Golden Walnut Tracker once to restore it. Your farm data may still exist in browser storage.',{
    status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}
   });
  }finally{clearTimeout(timer)}
 })());
});
