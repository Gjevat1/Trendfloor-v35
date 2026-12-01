const V='trendfloor-071';
const FILES=['./','index.html','zeit.js','kontakt.js','material.js','regie.js','todo.js','fahrt.js','ki-assistent.js','erinnerung.js','fahrt.html','jspdf.min.js','manifest.webmanifest','icon-192.png','icon-512.png','logo.jpg','zeit.png','mat.png','regie.png','fahrt.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match('index.html'))));});
self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('⏰ Stunden eintragen',{body:'Heute sind noch keine Stunden in der Zeiterfassung eingetragen.',icon:'icon-192.png',badge:'icon-192.png',tag:'stunden',renotify:true}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus();}return self.clients.openWindow('./');}));});
