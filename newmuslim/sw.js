const CACHE='nme-v1';
const SHELL=['index.html','curriculum.html','lesson.html','search.html','audio.html','style.css','app.js?v=9','manifest.json','icon-192.png','icon-512.png','meta.json'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;           // media host: let the network handle it
  const isData=/\.(json)$/.test(url.pathname)||/lessons-[a-z]+-l\d+\.json$/.test(url.pathname);
  if(isData){
    e.respondWith(caches.open(CACHE).then(c=>c.match(req).then(hit=>{
      const net=fetch(req).then(r=>{ if(r.ok) c.put(req,r.clone()); return r; }).catch(()=>hit);
      return hit||net;
    })));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c=>c.match(req).then(hit=>hit||fetch(req).then(r=>{
    if(r.ok && (url.pathname.endsWith('.html')||/\.(css|js|png)$/.test(url.pathname))) c.put(req,r.clone());
    return r;
  }).catch(()=>hit))));
});
