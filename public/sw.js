/* Cache small runtime dependencies; model weights are managed by Diffusers.js
   in IndexedDB. Offline lock blocks every external browser request intercepted
   by this worker. A cache miss is deliberately not hidden. */
const CACHE='local-ai-studio-runtime-v1', LOCK='/__local_offline_lock__', LIMIT=16*1024*1024;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function locked(){return Boolean(await (await caches.open(CACHE)).match(LOCK));}
self.addEventListener('message',e=>{
  if(e.data?.type==='SET_OFFLINE') e.waitUntil((async()=>{
    try {
      const c=await caches.open(CACHE);
      if(e.data.value) await c.put(LOCK,new Response('true')); else await c.delete(LOCK);
      e.ports[0]?.postMessage({ok:true,offline:await locked()});
    } catch(err){e.ports[0]?.postMessage({ok:false,error:String(err)});}
  })());
  if(e.data?.type==='GET_OFFLINE') e.waitUntil((async()=>e.ports[0]?.postMessage({ok:true,offline:await locked()}))());
});
function keyFor(req){
  const key=new URL('/__runtime_cache__',self.location.origin);
  key.searchParams.set('url',req.url);
  key.searchParams.set('method',req.method);
  if(req.headers.has('range'))key.searchParams.set('range',req.headers.get('range'));
  return new Request(key);
}
function restore(req,stored){
  const headers=new Headers(stored.headers);
  const status=Number(headers.get('x-local-status')||200);
  headers.delete('x-local-status');
  return new Response(req.method==='HEAD'?null:stored.body,{status,headers});
}
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(url.origin===self.location.origin || !['http:','https:'].includes(url.protocol))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE), offline=await locked();
    const eligible=['GET','HEAD'].includes(req.method)&&!req.headers.has('authorization');
    const key=eligible?keyFor(req):null;
    const cached=key?await cache.match(key):null;
    if(cached)return restore(req,cached);
    if(offline)return new Response('Offline cache miss: '+url.hostname+url.pathname,{status:503,statusText:'Offline cache miss',headers:{'content-type':'text/plain'}});
    const res=await fetch(req);
    const len=Number(res.headers.get('content-length')||0);
    const smallPath=/\.(json|js|mjs|wgsl|wasm|txt|tiktoken|model)(\?|$)/i.test(url.pathname);
    if(eligible && res.ok && res.type!=='opaque' && (req.method==='HEAD'||(len>0&&len<=LIMIT)||(len===0&&smallPath))){
      try {
        const copy=res.clone(), h=new Headers(copy.headers);
        h.set('x-local-status',String(copy.status));
        // CacheStorage rejects 206 responses: store as 200 and restore status on replay.
        e.waitUntil(cache.put(key,new Response(req.method==='HEAD'?null:copy.body,{status:200,headers:h})).catch(()=>{}));
      } catch {}
    }
    return res;
  })());
});
