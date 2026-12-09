const CACHE=__CACHE__,FILES=__FILES__,ALLOWED=new Set(FILES);let disabled=false;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();if(event.data?.type==='DISABLE_OFFLINE')disabled=true;});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=(await caches.keys()).filter(name=>name.startsWith('portfolio-toolbox-'));
 const keep=new Set([CACHE,...names.filter(name=>name!==CACHE).slice(-1)]);
 await Promise.all(names.filter(name=>!keep.has(name)).map(name=>caches.delete(name)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(disabled)return;const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  const path=url.pathname.endsWith('/')?url.pathname:url.pathname+'/';
  if(!ALLOWED.has(path))return;
  event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok)return response;}catch{}
   const cache=await caches.open(CACHE);return await cache.match(path)??await cache.match('/')??Response.error();
  })());return;
 }
 if(!ALLOWED.has(url.pathname)&&!url.pathname.startsWith('/assets/'))return;
 event.respondWith((async()=>{
  const current=await caches.open(CACHE),hit=await current.match(url.pathname);if(hit)return hit;
  for(const name of (await caches.keys()).filter(name=>name.startsWith('portfolio-toolbox-'))){const match=await(await caches.open(name)).match(url.pathname);if(match)return match;}
  return fetch(request);
 })());
});
