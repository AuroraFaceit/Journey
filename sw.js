/* Journey 静态图片缓存
   只缓存无版本参数的图片，不缓存 HTML/JS，保证站点更新立刻可见。 */
const CACHE='journey-img-v2';
const IMG=/\.(jpe?g|png|webp|gif|svg)$/i;
self.addEventListener('install',e=>{e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>{
  e.waitUntil(self.clients.claim());
  caches.keys().then(ks=>ks.filter(k=>k!==CACHE).forEach(k=>caches.delete(k))).catch(()=>{});
});
async function trimCache(cache){
  const keys=await cache.keys();
  if(keys.length>160){for(const k of keys.slice(0,keys.length-160))await cache.delete(k)}
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin!==self.location.origin)return;
  if(u.search||!IMG.test(u.pathname))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(req);
    if(hit){
      fetch(req).then(r=>{if(r&&r.ok)return cache.put(req,r.clone())}).catch(()=>{});
      return hit;
    }
    try{
      const r=await fetch(req);
      if(r&&r.ok&&r.type==='basic'){cache.put(req,r.clone());trimCache(cache)}
      return r;
    }catch(err){return Response.error()}
  })());
});
