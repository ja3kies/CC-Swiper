const CACHE='oobega-static-v8';
const ASSETS=['./','./index.html','./assets/styles.css','./assets/app.js',...Array.from({length:6},(_,i)=>`./assets/catalogue-${String(i+1).padStart(2,'0')}.ndjson`),'./manifest.webmanifest','./assets/preview-index.ndjson','./assets/brand/oobega-logo-source.png','./assets/brand/oobega-icon-192.png','./assets/brand/oobega-icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(url.origin!==location.origin) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try {
      const fresh=await fetch(request);
      if(fresh.ok) await cache.put(request,fresh.clone());
      return fresh;
    } catch(error) {
      const cached=await cache.match(request);
      if(cached) return cached;
      throw error;
    }
  })());
});