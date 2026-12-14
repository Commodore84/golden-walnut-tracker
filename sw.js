/* Golden Walnut Tracker application-shell cache.
   Save data remains only in localStorage; third-party Wiki artwork is never cached. */
const SHELL_CACHE='golden-walnut-shell-v1';
const APP_URL=new URL('./index.html',self.registration.scope).href;
const OFFLINE_FILES=[APP_URL,new URL('./manifest.webmanifest',self.registration.scope).href];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(OFFLINE_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(Promise.all([
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('golden-walnut-shell-')&&key!==SHELL_CACHE).map(key=>caches.delete(key)))),
  self.clients.claim()
 ]));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||new URL(req.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL_CACHE);
  try{
   const response=await fetch(req);
   if(response.ok)await cache.put(APP_URL,response.clone());
   return response;
  }catch{
   const cached=await cache.match(APP_URL);
   return cached||new Response('Golden Walnut Tracker cannot start offline until it has been opened online.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
