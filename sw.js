/* Le carnet s'ouvre sans réseau : la copie gardée d'abord, la nouvelle version en arrière-plan pour la fois suivante. */
const C='carnet-2',F=['./','manifest.webmanifest','icone-180.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
/* à la mise à jour, les pages ouvertes se rechargent : une seule ouverture suffit */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(async k=>{const v=k.filter(n=>n.startsWith('carnet-')&&n!==C);await Promise.all(v.map(n=>caches.delete(n)));await self.clients.claim();if(v.length)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const k=r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(k),net=fetch(k,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(k,x.clone());return x});if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}))});
