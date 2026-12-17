// Saves the app's files so it opens without internet. Change the number when you upload new files.
const V='lifewheel-3',FILES=['./','index.html','store.js','manifest.webmanifest','figtree.woff2','newsreader.woff2','newsreader-italic.woff2','icon-192.png','icon-512.png','icon-maskable.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lifewheel-')&&x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||!r.url.startsWith(registration.scope))return;
 e.respondWith(caches.open(V).then(async c=>(await c.match(r,{ignoreSearch:true}))||(r.mode=='navigate'&&await c.match('index.html'))||fetch(r)))});
