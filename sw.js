/* Le carnet s'ouvre aussi sans réseau, grâce à une copie gardée sur l'appareil. */
const C='carnet-4',F=['./','nutrition.js','aliments.json','manifest.webmanifest','icone-180.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
/* à la mise à jour, les pages ouvertes se rechargent : une seule ouverture suffit */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(async k=>{const v=k.filter(n=>n.startsWith('carnet-')&&n!==C);await Promise.all(v.map(n=>caches.delete(n)));await self.clients.claim();if(v.length)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const k=r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  /* avec du réseau : toujours la dernière version ; sans réponse en 2,5 s ou hors ligne : la copie gardée */
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(k),net=fetch(k,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(k,x.clone());return x});if(!hit)return net;e.waitUntil(net.catch(()=>{}));return Promise.race([net.then(x=>x.ok?x:hit,()=>hit),new Promise(r=>setTimeout(()=>r(hit),2500))])}));
});
