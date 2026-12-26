// رفيق المشوار: يشغّل الصفحة والخرائط المحفوظة بدون إنترنت
const APP='rafiq-app-v14',TILES='rafiq-tiles-v1';
const PRE=['./','js/01-core.js','js/02-location.js','js/03-fuel-route.js','js/04-weather.js','js/05-drive.js','js/06-search-ai.js','js/07-voice.js','js/08-saved-barr.js','js/09-trip.js','js/10-compass-places.js','js/11-group.js','js/12-walkie.js','js/13-views.js','js/14-offline-gpx.js','js/15-settings-prayer.js','js/16-overlays.js','js/17-start.js','js/18-minimize.js','js/19-drag.js','js/20-menu.js','js/21-watch.js','js/22-map-credit.js','js/23-card-drag.js','js/24-quakes.js','js/25-shops-map.js','js/26-walkie-video.js','js/27-tour.js','js/28-clear-routes.js','js/29-near-marks.js','js/30-map-pick.js','js/31-keep.js','icon-192.png','icon-512.png','manifest.webmanifest','apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdn.jsdelivr.net/npm/mqtt@5.15.2/dist/mqtt.min.js'];
// لا تفعّل التحديث فوق جلسة رحلة مفتوحة. انتظر إغلاق العملاء القدامى.
self.addEventListener('install',e=>{
  const required=PRE.filter(u=>!/^https?:/.test(u));
  const optional=PRE.filter(u=>/^https?:/.test(u));
  e.waitUntil(caches.open(APP).then(async c=>{
    await c.addAll(required.map(u=>new Request(u,{cache:'reload'})));
    await Promise.allSettled(optional.map(u=>c.add(u)));
  }));
});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('rafiq-app-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const ASSET_HOSTS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  // صور الخريطة: المحفوظ أولاً، وإلا من الشبكة
  if(u.hostname==='server.arcgisonline.com'&&u.pathname.includes('/tile/')){
    e.respondWith(caches.open(TILES).then(c=>c.match(r.url)).then(m=>m||fetch(r)));return}
  const mine=u.origin===self.location.origin&&(u.pathname==='/'||u.pathname==='/index.html'||/\.(png|ico|webmanifest)$/.test(u.pathname)||/^\/js\/[\w.-]+\.js$/.test(u.pathname));
  if(!mine&&!ASSET_HOSTS.includes(u.hostname))return;
  // الصفحة والمكتبات: من الشبكة إذا فيه نت (عشان التحديثات)، ومن المحفوظ إذا ما فيه
  // no-cache: نتحقق من الخادم كل مرة عشان التحديثات تنزل على طول
  e.respondWith((mine?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r)).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(APP).then(c=>c.put(mine&&u.pathname==='/index.html'?'./':r,cp))}return res})
    .catch(()=>caches.open(APP).then(c=>c.match(r,{ignoreSearch:mine}).then(m=>m||(mine&&r.mode==='navigate'?c.match('./'):null))).then(m=>m||Response.error())))});

// إشعارات «مجموعتي»: دعوة الطلعة توصل حتى لو التطبيق مقفول، وضغطها يفتح رابط الرحلة
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={b:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.t||'رفيق المشوار',{body:d.b||'',icon:'icon-192.png',badge:'icon-192.png',dir:'rtl',lang:'ar',tag:'rafiq-'+(d.k||'inv'),renotify:true,requireInteraction:true,vibrate:[120,80,120],data:{u:d.u||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();let u=(e.notification.data&&e.notification.data.u)||'./';
  try{const x=new URL(u,self.location.origin);if(x.origin!==self.location.origin)u='./';else{x.searchParams.set('n',Date.now());u=x.href}}catch(_){u='./'}
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>new URL(c.url).origin===self.location.origin);
    if(c&&c.navigate)return c.navigate(u).then(w=>(w||c).focus()).catch(()=>self.clients.openWindow(u));return self.clients.openWindow(u)}))});
