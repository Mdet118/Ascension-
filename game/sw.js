// Play without a connection. Always asks the network first, so a new release is never hidden; the copy is used only when the network does not answer.
const STORE='ascension-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k.startsWith('ascension-')&&k!==STORE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const key=u=>{const x=new URL(u);x.search='';x.hash='';return x.href};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range')||new URL(r.url).origin!==location.origin)return;
  // pages and scripts are always checked with the site, never taken from the ten-minute memory of the browser: old and new files must not mix
  const ask=/\.(html|js|css|json)$|\/$/.test(new URL(r.url).pathname)?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r);
  e.respondWith(ask.then(a=>{if(a.ok&&a.status===200&&a.type==='basic'){const c=a.clone();e.waitUntil(caches.open(STORE).then(s=>s.put(key(r.url),c)).catch(()=>{}))}return a}).catch(()=>caches.open(STORE).then(s=>s.match(key(r.url))).then(a=>a||Response.error())))});
