// Brum Dai Festival: keeps the guide available without signal.
const PAGES="pages-v1",FILES="files-v1";
const SAVE=["/offline.html","/manifest.webmanifest","/img/logo.webp","/img/cover-2-small.webp","/img/chief-minister-3.webp","/img/deputy-speaker-2.webp","/brum-dai-games-rules.pdf"];
self.addEventListener("install",e=>e.waitUntil((async()=>{
  await (await caches.open(PAGES)).add(new Request("/",{cache:"reload"}));
  const c=await caches.open(FILES);
  await Promise.allSettled(SAVE.map(u=>c.add(u)));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==PAGES&&k!==FILES)await caches.delete(k);
  await self.clients.claim();
})()));
// Pages: newest version first, saved copy when there is no signal.
async function page(e){
  const c=await caches.open(PAGES),key=new URL(e.request.url).pathname.replace(/index\.html$/,"");
  const net=fetch(e.request).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  const saved=await c.match(key);
  try{
    if(!saved)return await net;
    return await Promise.race([net,new Promise((_,no)=>setTimeout(no,5000))]);
  }catch(_){return saved||await caches.match("/offline.html")||Response.error()}
}
// Pictures, fonts, PDFs: saved copy first, refreshed quietly.
async function file(e){
  const c=await caches.open(FILES),saved=await c.match(e.request);
  const net=fetch(e.request).then(async r=>{if(r.status===200||r.type==="opaque")await c.put(e.request,r.clone()).catch(()=>{});return r});
  if(saved){e.waitUntil(net.catch(()=>{}));return saved}
  return net;
}
self.addEventListener("fetch",e=>{
  const q=e.request,u=new URL(q.url),own=u.origin===location.origin;
  if(q.method!=="GET"||q.headers.has("range")||u.pathname.endsWith(".mp4"))return;
  if(own&&q.mode==="navigate"&&!/\.(pdf|webp|png|jpg|xml|txt)$/.test(u.pathname))return e.respondWith(page(e));
  if((own&&/\.(webp|png|jpg|pdf|webmanifest)$/.test(u.pathname))||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(file(e));
});
