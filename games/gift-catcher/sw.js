const CACHE='gift-catcher-v3';
const ASSETS=["./", "index.html", "game.js", "kit.js", "reg.js", "brand.js", "manifest.webmanifest", "privacy.html", "icons/icon-192.png", "icons/icon-512-maskable.png", "icons/icon-512.png", "icons/tile-150.png", "icons/tile-310.png", "icons/tile-44.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res;}).catch(()=>caches.match('index.html'))));});
