export function wireOffline(root:HTMLElement) {
 root.innerHTML='<h3>Keep the tools handy</h3><p>Optional: save this site’s pages and tool code for offline use. Pasted text, images, and files are never included.</p><div class="tool-actions"><button type="button" data-offline="enable">Make tools available offline</button><button type="button" data-offline="remove" disabled>Remove offline copy</button><button type="button" data-offline="preferences">Clear saved favorites and recent tools</button></div><div class="offline-update" hidden><p>An updated offline copy is ready. Reloading clears unsaved tool inputs.</p><button type="button" data-offline="update">Reload to update</button></div><p class="offline-status" role="status">Offline storage is off until you enable it.</p>';
 const button=(action:string)=>root.querySelector<HTMLButtonElement>('[data-offline="'+action+'"]')!;
 const status=(text:string)=>{root.querySelector('.offline-status')!.textContent=text;};
 if(!('serviceWorker' in navigator)||!('caches' in window)||!window.isSecureContext){button('enable').disabled=true;status('Offline storage is unavailable in this browser. Tools still work while this page is open.');return;}
 let registration:ServiceWorkerRegistration|undefined,wantsReload=false,removed=false;
 const own=(r:ServiceWorkerRegistration)=>[r.active,r.waiting,r.installing].some(worker=>worker?.scriptURL===new URL('/sw.js',location.origin).href)||(!r.active&&!r.waiting&&!r.installing&&r.scope===new URL('/',location.origin).href);
 const ready=()=>{button('enable').textContent='Check for an offline update';button('remove').disabled=false;status('An offline copy is saved on this device. Remove it here at any time.');};
 const update=()=>{root.querySelector<HTMLElement>('.offline-update')!.hidden=!registration?.waiting;};
 function watch(r:ServiceWorkerRegistration){
  registration=r;button('remove').disabled=false;update();
  if(r.active)ready();
  const track=()=>{const worker=r.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant')status(r.active?'Update could not be saved. The previous offline copy is still available.':'Offline copy could not be saved. Check your connection and try again.');if(worker.state==='installed'){if(r.active){update();status('An updated copy is ready. Reload when you are finished with your current inputs.');}else ready();}});};
  r.addEventListener('updatefound',track);track();
 }
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(wantsReload)location.reload();else if(!removed)ready();});
 navigator.serviceWorker.getRegistration('/').then(r=>{if(r&&own(r)){watch(r);void r.update().catch(()=>status('Offline copy is saved. Update check will be available when you are online.'));}}).catch(()=>status('Offline storage could not be checked. You can try enabling it.'));
 button('enable').addEventListener('click',async()=>{
  button('enable').disabled=true;status('Saving the pages and tool code…');
  try{
   const existing=await navigator.serviceWorker.getRegistration('/');
   if(existing&&!own(existing))throw new Error('Another service worker already controls this site address.');
   removed=false;const r=await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});watch(r);await r.update();
   if(r.active)ready();update();
  }catch(error){status('Offline copy could not be saved. '+(error as Error).message);}
  finally{button('enable').disabled=false;}
 });
 button('update').addEventListener('click',()=>{if(registration?.waiting){wantsReload=true;registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});}});
 button('remove').addEventListener('click',async()=>{
  removed=true;button('remove').disabled=true;
  try{const r=await navigator.serviceWorker.getRegistration('/');if(r&&own(r)){r.active?.postMessage({type:'DISABLE_OFFLINE'});await r.unregister();}
   for(const key of await caches.keys())if(key.startsWith('portfolio-toolbox-'))await caches.delete(key);
   registration=undefined;root.querySelector<HTMLElement>('.offline-update')!.hidden=true;button('enable').textContent='Make tools available offline';
   status('Offline copy removed. This open tab may remain controlled until you close or reload it. Favorites and recent tools are unchanged.');
  }catch{status('Some offline data could not be removed. Try again or clear this site’s data in your browser.');button('remove').disabled=false;}
 });
 button('preferences').addEventListener('click',()=>{try{localStorage.removeItem('portfolio:tool-favorites');localStorage.removeItem('portfolio:tool-recent');}catch{/* state reset still works */}document.dispatchEvent(new Event('portfolio-clear-tool-preferences'));status('Saved favorites and recent tools cleared. Offline pages and your chosen theme are unchanged.');});
}
