/* Journey 静态图片缓存
   只缓存无版本参数的图片，不缓存 HTML/JS，保证站点更新立刻可见。 */
const CACHE='journey-img-v1';
const IMG=/\.(jpe?g|png|webp|gif|svg)$/i;
self.addEventListener('install',()=>{self.skipWaiting()});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys()){if(k!==CACHE)await caches.delete(k)}
    await self.clients.claim();
  })());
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
  if(u.search||!IMG.test(u.pathname))return;   // 带 ?v= 的资源（头像）走网络，保证能穿透更新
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
