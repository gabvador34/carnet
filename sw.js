/* Le carnet s'ouvre aussi sans réseau, grâce à une copie gardée sur l'appareil. */
const C='carnet-6',F=['./','nutrition.js','tension.js','escalade.js','aliments.json','manifest.webmanifest','icone-180.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
/* à la mise à jour, les pages ouvertes se rechargent : une seule ouverture suffit */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(async k=>{const v=k.filter(n=>n.startsWith('carnet-')&&n!==C);await Promise.all(v.map(n=>caches.delete(n)));await self.clients.claim();if(v.length)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const k=r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  /* avec du réseau : toujours la dernière version ; sans réponse en 2,5 s ou hors ligne : la copie gardée */
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(k),net=fetch(k,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(k,x.clone());return x});if(!hit)return net;e.waitUntil(net.catch(()=>{}));return Promise.race([net.then(x=>x.ok?x:hit,()=>hit),new Promise(r=>setTimeout(()=>r(hit),2500))])}));
});
/* notifications de repos envoyées par le serveur (dossier serveur/) quand le téléphone est verrouillé. Safari affiche lui-même celles qu'il a déjà lues (e.notification) */
self.addEventListener('push',e=>{if(e.notification)return;let n={};try{n=e.data?.json()?.notification||{}}catch{}e.waitUntil(self.registration.showNotification(n.title||'Fais ta série !',{body:n.body||'',tag:'repos',renotify:true,icon:'icone-180.png',lang:'fr',data:{u:n.navigate}}))});
/* un appui ramène au carnet déjà ouvert, sinon l'ouvre */
self.addEventListener('notificationclick',e=>{e.notification.close();const b=self.registration.scope,u=String(e.notification.data?.u||'').startsWith(b)?e.notification.data.u:b;e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{const c=L.find(c=>c.url.startsWith(b));return c?c.focus():self.clients.openWindow(u)}))});
