/* Spielzettel – Service Worker: App offline startbar; index.html zuerst aus dem Netz, damit Updates sofort ankommen,
   aber höchstens NETZ_MS warten: bei schwachem Hallen-Netz startet die App aus dem Cache und das Netz füllt den Cache im Hintergrund. */
const NETZ_MS=3000;
const CACHE='spielzettel-20261222-113842';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./docs/musterspiel.spielzettel.json'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  if(url.origin!==location.origin) return;
  const page=e.request.mode==='navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if(page){
    const netz=fetch(e.request).then(res=>{ if(res&&res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put('./index.html',copy)); } return res; });
    const netzOderCache=netz.catch(()=>caches.match('./index.html'));
    const zeit=new Promise(r=>setTimeout(()=>r(null),NETZ_MS)).then(()=>caches.match('./index.html'));
    e.respondWith(Promise.race([netzOderCache,zeit]).then(res=>res||netzOderCache));
    e.waitUntil(netz.catch(()=>{}));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
    if(res&&res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); }
    return res;
  })));
});
