/* Application shell v12b. Saved farm progress remains in localStorage, not CacheStorage. */
const SHELL_CACHE='golden-walnut-shell-v21';
const APP_URL=new URL('./index.html',self.registration.scope).href;
const OFFLINE_FILES=[APP_URL,new URL('./manifest.webmanifest',self.registration.scope).href,new URL('./walnut-tilted-180-v21.png',self.registration.scope).href,new URL('./walnut-tilted-192-v21.png',self.registration.scope).href,new URL('./walnut-tilted-512-v21.png',self.registration.scope).href];
self.addEventListener('install',event=>{event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(OFFLINE_FILES)))});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('golden-walnut-shell-')&&key!==SHELL_CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||new URL(req.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL_CACHE);
  try{
   const response=await fetch(req);
   if(response.ok&&new URL(req.url).pathname===new URL(APP_URL).pathname)await cache.put(APP_URL,response.clone());
   return response;
  }catch{
   return (await cache.match(APP_URL))||new Response('Open Golden Walnut Tracker online once to enable offline use.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
