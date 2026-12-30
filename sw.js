// Garde la page sur le téléphone : elle s'ouvre même sans réseau.
const C='muscu-20261230154400',F=['./','index.html','pont.js','config.js','manifest.webmanifest','icone-180.png','icone-192.png','icone-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('muscu-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.origin===location.origin)e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});if(!g)return net;net.catch(()=>{});
  return Promise.race([net.catch(()=>g),new Promise(r=>setTimeout(()=>r(g),2500))])})());
 else if(/^fonts\./.test(u.hostname))e.respondWith(caches.open(C).then(async c=>(await c.match(e.request))||fetch(e.request).then(r=>{c.put(e.request,r.clone());return r})))});
