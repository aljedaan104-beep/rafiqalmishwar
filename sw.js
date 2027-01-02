// Rafiq: coherent, version-specific application shell; explicit map cache is separate.
importScripts('./app-release.js');
const APP='rafiq-app-'+RAFIQ_RELEASE.id, TILES='rafiq-tiles-v1', ASSETS='rafiq-assets-v1';
const scope=new URL(self.registration.scope);
const absolute=p=>new URL(p,scope).href;
const local=new Map(RAFIQ_RELEASE.local.map(x=>[absolute(x.url),x.sha256]));
const remote=new Set(RAFIQ_RELEASE.remote);
const versionedPaths=new Set([...local.keys()].filter(u=>/\.(js|css)$/.test(new URL(u).pathname)).map(u=>new URL(u).pathname));
const ASSET_HOSTS=new Set(['cdnjs.cloudflare.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com']);
const ASSET_TYPES=new Set(['script','style','font','image']);
const ASSET_MAX=96;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function verifiedResponse(url){
  const hash=local.get(url);
  const res=await fetch(url,{cache:'no-store',credentials:hash?'same-origin':'omit',mode:hash?'same-origin':'cors',redirect:'error'});
  if(!res.ok||res.type==='opaque')throw new Error('asset unavailable');
  if(hash){
    const actual=hex(await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer()));
    if(actual!==hash)throw new Error('asset version mismatch');
  }
  return res;
}
async function installShell(){
  const cache=await caches.open(APP);
  try{
    // Wait for all in-flight cache writes before cleaning up a failed installation.
    const urls=[...local.keys(),...remote];
    for(let i=0;i<urls.length;i+=6){
      const batch=await Promise.allSettled(urls.slice(i,i+6).map(async url=>cache.put(url,await verifiedResponse(url))));
      if(batch.some(x=>x.status==='rejected'))throw new Error('incomplete app shell');
    }
  }catch(e){await caches.delete(APP);throw e}
}
// Do not force activation or reload: a trip may still be open in an old controlled tab.
self.addEventListener('install',e=>e.waitUntil(installShell()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rafiq-app-')&&k!==APP).map(k=>caches.delete(k))))));
const aliases=new Map([[scope.pathname,absolute('index.html')],[new URL('i/',scope).pathname,absolute('i/index.html')]]);
const navPaths=new Map([...local.keys()].filter(u=>new URL(u).pathname.endsWith('.html')).map(u=>[new URL(u).pathname,u]));
function unavailable(navigate){
  return navigate?new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>رفيق المشوار</title><body><main style="font:18px sans-serif;padding:24px"><h1>التطبيق غير متاح دون اتصال</h1><p>اتصل بالإنترنت لإكمال تحميل هذا الإصدار، ثم افتح التطبيق من جديد.</p></main></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}):new Response('',{status:503,headers:{'Cache-Control':'no-store'}});
}
async function shellResponse(key,navigate){
  let cache;
  try{cache=await caches.open(APP);const cached=await cache.match(key);if(cached)return cached}catch(_){}
  // If the browser evicted a file, recover only the precise verified bytes.
  try{const res=await verifiedResponse(key);try{await cache?.put(key,res.clone())}catch(_){}return res}catch(_){return unavailable(navigate)}
}
async function optionalAsset(req){
  let cache;try{cache=await caches.open(ASSETS);const cached=await cache.match(req);if(cached)return cached}catch(_){}
  const res=await fetch(req);
  if(cache&&(res.ok||res.type==='opaque')){
    try{
      await cache.put(req,res.clone());
      const keys=await cache.keys();
      for(const key of keys.slice(0,Math.max(0,keys.length-ASSET_MAX)))await cache.delete(key);
    }catch(_){} // Optional assets must not break online functionality when storage is full.
  }
  return res;
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url),mine=u.origin===scope.origin;
  // Only explicit map downloads populate TILES; online viewing never silently fills storage.
  if(u.hostname==='server.arcgisonline.com'&&u.pathname.includes('/tile/')){
    e.respondWith(caches.open(TILES).then(c=>c.match(r.url)).catch(()=>null).then(m=>m||fetch(r)));return;
  }
  const nav=r.mode==='navigate'&&mine?(aliases.get(u.pathname)||navPaths.get(u.pathname)):null;
  if(nav){e.respondWith(shellResponse(nav,true));return}
  if(local.has(u.href)||remote.has(u.href)){e.respondWith(shellResponse(u.href,false));return}
  // Exact version URLs only; never serve newer script or style bytes under an older version query.
  if(mine&&versionedPaths.has(u.pathname)){e.respondWith(Promise.resolve(unavailable(false)));return}
  if(!mine&&ASSET_HOSTS.has(u.hostname)&&ASSET_TYPES.has(r.destination))e.respondWith(optionalAsset(r));
});

// إشعارات «مجموعتي» والطلعة: الدعوة، والانضمام، والنداء، والفيديو، واللايف. توصل حتى لو التطبيق مقفول
// 35.6: رقم الإشعارات على أيقونة التطبيق (مثل الواتساب). العدد ينحفظ في كاش صغير rf-badge، وينصفر لما تفتح رفيق
const BADGE='/__rf_badge';
async function badgeAdd(n){try{const c=await caches.open('rf-badge'),r=await c.match(BADGE);let v=r?(parseInt(await r.text(),10)||0):0;v=n===0?0:Math.min(99,v+1);
  await c.put(BADGE,new Response(String(v)));if(self.navigator&&self.navigator.setAppBadge){v?await self.navigator.setAppBadge(v):await self.navigator.clearAppBadge()}}catch(_){}}
self.addEventListener('message',e=>{if(e.data&&e.data.rfBadge==='clear')e.waitUntil(badgeAdd(0))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={b:e.data?e.data.text():''}}
  e.waitUntil(badgeAdd(1));
  e.waitUntil(self.registration.showNotification(d.t||'رفيق المشوار',{body:d.b||'',icon:'icon-192.png',badge:'icon-192.png',dir:'rtl',lang:'ar',tag:'rafiq-'+(d.k||'inv'),renotify:true,requireInteraction:true,vibrate:/^(call|vid|live)$/.test(d.k)?[200,100,200,100,300]:[120,80,120],data:{u:d.u||'./',f:/^(call|vid|live|join)$/.test(d.k||'')?1:0}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();let u=(e.notification.data&&e.notification.data.u)||'./';
  try{const x=new URL(u,self.location.origin);if(x.origin!==self.location.origin)u='./';else{x.searchParams.set('n',Date.now());u=x.href}}catch(_){u='./'}
  const f=e.notification.data&&e.notification.data.f;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>new URL(c.url).origin===self.location.origin);
    // النداء واللايف: إذا رفيق مفتوح نرجّعه بدون ما نعيد تحميله عشان ما تنقطع الطلعة
    if(f&&c&&c.focus)return c.focus();
    if(c&&c.navigate)return c.navigate(u).then(w=>(w||c).focus()).catch(()=>self.clients.openWindow(u));return self.clients.openWindow(u)}))});

// An explicit tap initiates an update. Unknown or busy windows veto activation.
function queryWindow(client,requester){
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel();
    const finish=value=>{clearTimeout(timer);port1.close();resolve(value)};
    const timer=setTimeout(()=>finish('unknown'),2200);
    port1.onmessage=e=>finish(e.data?.safe===true?'idle':'busy');
    try{client.postMessage({type:'RAFIQ_IDLE_CHECK',requester},[port2])}
    catch{finish('unknown')}
  });
}
let switching=false;
async function applyRelease(source,protocol){
  const refuse=reason=>source.postMessage({type:'RAFIQ_OTHER_WINDOWS',reason});
  if(switching)return refuse('busy');
  switching=true;
  try{
    const list=()=>self.clients.matchAll({type:'window',includeUncontrolled:true});
    const windows=await list();
    if(!windows.some(c=>c.id===source.id))return refuse('unknown');
    // Older builds only support the original single-window update.
    if(protocol!==2&&windows.length!==1)return refuse('unknown');
    if(protocol===2){
      const others=windows.filter(c=>c.id!==source.id);
      const replies=await Promise.all(others.map(c=>queryWindow(c,false)));
      if(replies.includes('busy'))return refuse('busy');
      if(replies.includes('unknown'))return refuse('unknown');
      const requester=await queryWindow(source,true);
      if(requester!=='idle')return refuse(requester);
    }
    const final=await list();
    if(!final.some(c=>c.id===source.id)||final.some(c=>!windows.some(w=>w.id===c.id)))return refuse('unknown');
    await self.skipWaiting();
  }catch{refuse('unknown')}
  finally{switching=false}
}
self.addEventListener('message',event=>{
  if(event.data?.type!=='RAFIQ_APPLY'||!event.source?.id)return;
  event.waitUntil(applyRelease(event.source,event.data.protocol));
});
