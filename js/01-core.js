// رفيق المشوار: أدوات عامة، العداد، البطاقة، الخريطة والطبقات
// ================= أدوات عامة =================
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k);return true}catch(e){return false}}};
const LSj=(k,d)=>{try{const v=JSON.parse(LS.get(k,'null'));return v==null?d:v}catch(e){return d}};
// ===== عداد استخدام المزايا عبر بوابة رفيق =====
function use(k){RafiqIngest.record(k)}
function useFlush(force){return RafiqIngest.flush(force)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)useFlush()});
addEventListener('online',()=>useFlush(true));
function toast(m,ms){try{if(VM&&VM.on&&!/^🎙/.test(m))speakQ(m)}catch(e){}const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),ms||2800)}
const seaUnits=()=>document.body&&document.body.dataset.base==='sea';
const wsp=v=>seaUnits()?Math.round(v/1.852)+' عقدة':Math.round(v)+' كم/س';
const fmtD=m=>!m?'—':seaUnits()?(m<370?Math.round(m)+' م':(m/1852).toFixed(m<18520?2:1)+' ميل بحري'):m<1000?Math.round(m)+' م':(m/1000).toFixed(m<10000?2:1)+' كم';
const fmtDh=m=>{const t=fmtD(m).split(' ');return esc(t[0])+(t[1]?'<small> '+esc(t[1])+'</small>':'')};
function fmtT(s){if(!s)return'—';const mi=Math.round(s/60);if(mi<60)return mi+' د';const h=Math.floor(mi/60),r=mi%60;return h+' س'+(r?' '+r+' د':'')}
function ago(t){const s=Math.max(0,(Date.now()-t)/1000);if(s<30)return'الحين';if(s<90)return'قبل دقيقة';if(s<3600)return'قبل '+Math.round(s/60)+' د';return'قبل '+Math.round(s/3600)+' س'}
function hav(a,b){const R=6371000,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
function bearing(a,b){const r=x=>x*Math.PI/180,y=Math.sin(r(b[1]-a[1]))*Math.cos(r(b[0])),x=Math.cos(r(a[0]))*Math.sin(r(b[0]))-Math.sin(r(a[0]))*Math.cos(r(b[0]))*Math.cos(r(b[1]-a[1]));const d=(Math.atan2(y,x)*180/Math.PI+360)%360;return['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'][Math.round(d/45)%8]}
const lineLen=p=>p.reduce((s,x,i)=>i?s+hav(p[i-1],x):0,0);
const WALK=1.3;
const loadJS=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
function loadCSS(h){const l=document.createElement('link');l.rel='stylesheet';l.href=h;document.head.appendChild(l)}
const wide=()=>matchMedia('(min-width:900px)').matches;
const isPhone=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const typing=()=>{const a=document.activeElement;return a&&/INPUT|TEXTAREA/.test(a.tagName)&&$('cv').contains(a)};
const nameOk=v=>/\p{L}/u.test(String(v||''));const myName=()=>{const v=LS.get('rafiq.name','');return nameOk(v)?v:''};
const nameBad=()=>toast('الاسم لازم يكون فيه حروف. يمكن لوحة المفاتيح على الإنجليزي، حوّلها للعربي',5000);

// ================= البطاقة السفلية =================
const card=$('card');
new ResizeObserver(()=>document.documentElement.style.setProperty('--ch',(wide()||document.body.classList.contains('asking')?0:card.offsetHeight)+'px')).observe(card);
const isMob=()=>true; // الرئيسية صارت شريط اختصارات في كل الشاشات
$('grab').onclick=()=>{if(isMob()&&view==='home')return card.classList.remove('open');card.classList.toggle('open')};
$('mWx').onclick=()=>{if(view!=='home')setView('home');wxOpen()};


// ================= الخريطة والطبقات =================
const map=L.map('map',{zoomControl:false}).setView([24.7136,46.6753],11);
// أي تقريب على مسار أو مكان يحسب حساب الأشياء اللي فوق الخريطة (اللوحة، شريط الطبقات، شريط البحث، الأزرار) عشان ما يختفي شي تحتها
{const fb=map.fitBounds.bind(map);map.fitBounds=(b,o)=>{o=o||{};if(o.paddingTopLeft||o.paddingBottomRight)return fb(b,o);
  const W=innerWidth,H=innerHeight,r=e=>{const el=typeof e==='string'?document.querySelector(e):e;if(!el||el.hidden||!el.offsetParent&&getComputedStyle(el).position!=='fixed')return null;const b=el.getBoundingClientRect();return b.width&&b.height?b:null};
  const ov=r('#ovBar'),tp=r('.top'),cd=r('#card'),fa=r('.fabs'),m=12;
  let T=(ov?ov.bottom:0)+m,B=m,L0=(fa?fa.right:0)+m,R=m;if(tp){if(tp.top<H/2)T=Math.max(T,tp.bottom+m);else B=Math.max(B,H-tp.top+m)}
  if(cd){if(wide()){if(cd.left>W/2)R=Math.max(R,W-cd.left+m);else L0=Math.max(L0,cd.right+m)}else B=Math.max(B,H-cd.top+m)}
  T=Math.min(T,H*.3);B=Math.min(B,H*.55);
  return fb(b,Object.assign({},o,{paddingTopLeft:[L0,T],paddingBottomRight:[R,B]}))}}
map.attributionControl.setPrefix(false);map.attributionControl.setPosition('bottomleft');
if(wide())L.control.zoom({position:'bottomleft'}).addTo(map);
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/';
const ESRI_I='https://ibasemaps-api.arcgis.com/arcgis/rest/services/',ESRI_S='https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/',
  ESRI_ATT='Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>';
let esriTok='';
const sat=L.layerGroup([L.tileLayer(ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'&copy; Esri'}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);
// Only mark a map ready after an actual viewport tile has loaded.
let activeBase='',mapStatusState='',mapStatusKind='';
function mapStatus(kind,state){
  mapStatusKind=kind;mapStatusState=state;
  const el=$('mapStatus'),msg=$('mapStatusText');
  if(!el||!msg)return;
  el.hidden=!state;
  msg.textContent=state==='partial'?'بعض أجزاء الخريطة لم تظهر. أعد المحاولة أو اختر خريطة أخرى.':state==='loading'?'جاري تحميل الخريطة…':state==='error'?'تعذّر تحميل صور الخريطة. تحقق من الاتصال أو اختر نوعًا آخر.':'';
  $('mapRetry').hidden=state!=='error'&&state!=='partial';
}
function rasterShown(kind){return activeBase===kind||(kind==='gen'&&activeBase==='vec'&&map.hasLayer(generic))}
// TomTom يوقف 6 ساعات إذا فشل، عشان ما نعيد المحاولة مع كل تحريك
function ttOK(){return !!RafiqConfig.workerUrl&&Date.now()-(+LS.get('rafiq.ttbad','0')||0)>216e5}
function makeRaster(kind,provider){
  const primary=provider==='primary',gen=kind==='gen';
  const opts=primary?(gen?{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}:{subdomains:'abc',maxNativeZoom:17,maxZoom:19,attribution:'&copy; OpenStreetMap, SRTM | OpenTopoMap'}):{maxZoom:19,attribution:'&copy; Esri'};
  const url=primary?(gen?'https://tile.openstreetmap.org/{z}/{x}/{y}.png':'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'):ESRI+(gen?'World_Street_Map':'World_Topo_Map')+'/MapServer/tile/{z}/{y}/{x}';
  // «عامة»: من Esri بالمفتاح المرخّص إذا موجود، وسيرفر OpenStreetMap التطوعي بس احتياط قبل ما يوصل المفتاح
  // «عامة»: خريطة TomTom بالعربي عن طريق الخادم أول شي، وإذا ما ردّ نرجع لـ Esri
  const tt=gen&&primary&&ttOK();
  const l=tt?L.tileLayer(RafiqConfig.workerUrl+'/tt?z={z}&x={x}&y={y}',{tileSize:512,zoomOffset:-1,maxZoom:19,crossOrigin:'anonymous',attribution:'&copy; TomTom'}):(!primary||gen)&&esriTok?esriStatic(gen?'streets':'outdoor',{maxZoom:19,attribution:ESRI_ATT+' | Esri وموفّرو البيانات'}):L.tileLayer(url,opts);
  l.rafiqProvider=provider;l.rafiqTT=tt;
  return RafiqMapRuntime.watchRaster(l,{
    active:()=>map.hasLayer(l)&&rasterShown(kind),
    loading:()=>{if(mapStatusState==='error'||mapStatusKind!==kind||!l.rafiqReady)mapStatus(kind,'loading')},
    success:()=>{l.rafiqReady=true;if(mapStatusKind===kind)mapStatus(kind,'')},
    partial:()=>mapStatus(kind,'partial'),
    failure:()=>{l.rafiqReady=false;
      if(tt)LS.set('rafiq.ttbad',String(Date.now()));
      if(primary){setTimeout(()=>{if(map.hasLayer(l)&&rasterShown(kind)&&!l.rafiqReady)replaceRaster(kind,'esri')},0);return}
      mapStatus(kind,'error')
    }
  });
}
let generic=makeRaster('gen',LS.get('rafiq.esri','')==='1'?'esri':'primary');
let topo=makeRaster('topo',LS.get('rafiq.esri','')==='1'?'esri':'primary');
function replaceRaster(kind,provider){
  const old=kind==='gen'?generic:topo;
  const l=makeRaster(kind,provider),on=map.hasLayer(old);
  if(kind==='gen')generic=l;else topo=l;
  if(on){mapStatus(kind,'loading');l.addTo(map).bringToBack();map.removeLayer(old)}
  return l;
}
// تضاريس مجانية: تضاريس Esri مع الطرق والأسماء فوقها
const ter=L.layerGroup([L.tileLayer(ESRI+'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:13,maxZoom:19,attribution:'&copy; Esri, USGS'}),
  L.tileLayer(ESRI+'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,opacity:.85}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);
// خرائط قوقل الرسمية (Map Tiles API): تحتاج مفتاح مقيّد على نطاق الموقع
const GKEY=RafiqConfig.googleKey;// مقيّد على rafiqalmishwar.com وعلى Map Tiles API فقط
// مفتاح قوقل من الخادم (Secret باسم GOOGLE_TILES_KEY، مقيّد على نطاق الموقع وعلى Map Tiles API)، ونحفظه عشان يشتغل من أول لحظة في المرة الجاية
let gKey=GKEY||LS.get('rafiq.gk','')||(RafiqConfig.manualMapKeys?LS.get('rafiq.mapsKey',''):''),gType=LS.get('rafiq.gtype','roadmap'),gLayer=L.layerGroup(),gLogo=null;
const googleSessions=RafiqMapRuntime.sessionRequests({request:async(key,t,signal)=>{
  const body={mapType:t,language:'ar',region:'SA'};if(t!=='roadmap')body.layerTypes=['layerRoadmap'];
  const r=await fetch('https://tile.googleapis.com/v1/createSession?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
  if(!r.ok)throw new Error(r.status===400||r.status===403?'key':'net');
  const j=await r.json();if(typeof j.session!=='string'||!j.session||!Number.isFinite(+j.expiry)||+j.expiry*1000<=Date.now())throw new Error('session-invalid');
  return {s:j.session,exp:+j.expiry,k:key};
}});
async function gSession(t){const key=gKey,c=LSj('rafiq.gsess.'+t,null);if(c&&c.k===key&&typeof c.s==='string'&&c.s&&c.exp*1000>Date.now()+36e5)return c.s;
  const session=await googleSessions.get(key,t);if(key!==gKey)throw new Error('session-key-changed');
  LS.set('rafiq.gsess.'+t,JSON.stringify(session));return session.s}
let gSess=null,gAttrT=null;
async function useGoogle(t){if(!gKey){$('gooBox').hidden=false;$('gooKey').focus();return false}toast('جاري تحميل خرائط قوقل…');
  try{gSess=await gSession(t);gType=t;LS.set('rafiq.gtype',t);gLayer.clearLayers();
    {const tl=L.tileLayer(`https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${gSess}&key=${encodeURIComponent(gKey)}`,{maxNativeZoom:t==='terrain'?15:20,maxZoom:21,attribution:'Google'});
     // إذا خرائط قوقل وقفت (الحد اليومي أو انتهت الجلسة) نشغّل الخريطة الحديثة بدل ما تطلع الشاشة فاضية
     let errs=[];tl.on('tileerror',()=>{const now=Date.now();errs=errs.filter(x=>now-x<15000);errs.push(now);if(errs.length>=6&&map.hasLayer(gLayer)){errs=[];showBase('vec');toast('خرائط قوقل ما ردّت، شغّلت الخريطة الحديثة مؤقتاً',6000)}});
     gLayer.addLayer(tl)}
    if(!gLogo){gLogo=document.createElement('img');gLogo.className='glogo';gLogo.alt='Google';gLogo.src='https://maps.gstatic.com/mapfiles/api-3/images/google_white5.png';document.getElementById('map').appendChild(gLogo)}gLogo.hidden=false;
    $('gooBox').hidden=true;$('gSeg').hidden=false;$('gSeg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gt===t));setTimeout(gAttr,400);return true}
  catch(e){toast(e.message==='key'?'مفتاح قوقل غير صحيح أو غير مفعّل له Map Tiles API':'تعذّر تحميل خرائط قوقل');$('gooBox').hidden=false;return false}}
async function gAttr(){if(!gSess||!map.hasLayer(gLayer))return;const b=map.getBounds();
  try{const r=await fetch(`https://tile.googleapis.com/tile/v1/viewport?session=${gSess}&key=${encodeURIComponent(gKey)}&zoom=${Math.round(map.getZoom())}&north=${b.getNorth()}&south=${b.getSouth()}&east=${b.getEast()}&west=${b.getWest()}`);
    if(r.ok){const j=await r.json();map.attributionControl.removeAttribution(gAttr.last||'');gAttr.last=esc(j.copyright||'Google');map.attributionControl.addAttribution(gAttr.last)}}catch(e){}}
map.on('moveend',()=>{clearTimeout(gAttrT);gAttrT=setTimeout(gAttr,800)});
// خريطة «حديثة»: خريطة متجهية من OpenFreeMap (مجانية بدون مفتاح) بأسماء عربية وكتابة حادة بأي تقريب
// One bounded library load is shared by concurrent map selections.
let glFlight=null;
function mapScript(url){return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=url;script.async=true;
  const finish=err=>{clearTimeout(timer);script.onload=script.onerror=null;if(err){script.remove();reject(err)}else resolve()};
  const timer=setTimeout(()=>finish(new Error('map-library-timeout')),7000);
  script.onload=()=>finish();script.onerror=()=>finish(new Error('map-library-error'));
  document.head.appendChild(script)
})}
function mapCSS(){if(!document.querySelector('link[data-rafiq-gl]')){const link=document.createElement('link');link.rel='stylesheet';link.href='https://cdn.jsdelivr.net/npm/maplibre-gl@5.23.0/dist/maplibre-gl.css';link.dataset.rafiqGl='1';document.head.appendChild(link)}}
function glLibs(){
  if(glFlight)return glFlight;
  glFlight=(async()=>{
    if(!window.maplibregl){mapCSS();await mapScript('https://cdn.jsdelivr.net/npm/maplibre-gl@5.23.0/dist/maplibre-gl.js')}
    if(typeof maplibregl.supported==='function'&&!maplibregl.supported())throw new Error('webgl-unavailable');
    if(!glLibs.rtl){glLibs.rtl=1;try{await Promise.race([Promise.resolve(maplibregl.setRTLTextPlugin('https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',false)),new Promise(z=>setTimeout(z,3000))])}catch(_){}}
    if(!L.maplibreGL)await mapScript('https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.3/leaflet-maplibre-gl.js')
  })().finally(()=>{glFlight=null});
  return glFlight
}
const vec=L.layerGroup();
const vector=RafiqMapRuntime.vectorController({
  prepare:glLibs,
  attach(job,{ready,fail}){
    const layer=RafiqMapRuntime.guardGL(L.maplibreGL({style:'https://tiles.openfreemap.org/styles/liberty',padding:.4,attribution:'الخريطة: <a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; OpenMapTiles · بيانات &copy; OpenStreetMap'}));
    vec.gl=layer;
    vec.addTo(map);vec.addLayer(layer);
    const m=layer.getMaplibreMap();
    if(!m)throw new Error('vector-init');
    const container=m.getContainer();container.style.visibility='hidden';
    const lost=()=>fail(new Error('webgl-context-lost'));
    const loaded=()=>ready();
    m.on('webglcontextlost',lost);m.on('load',loaded);
    job.container=container;job.renderer=m;
    if(m.loaded())queueMicrotask(loaded);
    return ()=>{m.off('load',loaded);m.off('webglcontextlost',lost)}
  },
  promote(job){
    const m=job.renderer;
    for(const l of m.getStyle().layers||[]){const t=l.layout&&l.layout['text-field'];if(t&&/name/.test(JSON.stringify(t))&&!/name:ar/.test(JSON.stringify(t)))try{m.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:ar'],['get','name']])}catch(_){}}
    job.container.style.visibility='';publishBase('vec');
    if(map.hasLayer(generic))map.removeLayer(generic);
    mapStatus('','');mapPal(true)
  },
  dispose(){
    // The guarded adapter cannot block removal even if WebGL construction failed.
    if(map.hasLayer(vec))map.removeLayer(vec);
    vec.clearLayers();vec.gl=null
  },
  failure(){
    activateBase('gen');
    toast('تعذّرت الخريطة الحديثة؛ اخترنا الخريطة العامة بدلًا منها')
  }
});
// الخريطة «البحرية»: أساس المحيطات من Esri (العمق ملوّن) + العلامات البحرية من OpenSeaMap. للاسترشاد فقط
const sea=L.layerGroup([L.tileLayer(ESRI+'Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:13,maxZoom:18,attribution:'&copy; Esri, GEBCO · للاسترشاد فقط'}),
  L.tileLayer(ESRI+'Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:13,maxZoom:18}),
  L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openseamap.org" target="_blank" rel="noopener">OpenSeaMap</a> CC BY-SA'})]);
// خرائط Esri المرخّصة: المفتاح ESRI_KEY في الخادم (مقيّد على نطاق الموقع وعلى خرائط الأساس فقط).
// قبل ما يوصل المفتاح تبقى الطبقات القديمة. الشرط: نكتب «Powered by Esri» ومصادر البيانات تحت الخريطة
function esriTiles(path,o){return L.tileLayer(ESRI_I+path+'/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(esriTok),o)}
// أسماء الشوارع والأماكن بالعربي (language=ar). إذا رفضت الخدمة الطلب نرجع للأسماء الافتراضية بدون ما تختفي الخريطة
function esriStatic(style,o){const base=ESRI_S+style+'/static/tile/{z}/{y}/{x}?token='+encodeURIComponent(esriTok),
  l=L.tileLayer(base+'&language=ar',Object.assign({tileSize:512,zoomOffset:-1},o));let bad=0,good=0;
  l.on('tileload',()=>{good++});l.on('tileerror',()=>{if(++bad>=3&&!good&&l._url.includes('language=')){l.setUrl(base)}});return l}
function esriLicensed(tok){
  tok=String(tok||'').trim();if(!tok||tok===esriTok||!/^[A-Za-z0-9._-]{20,2000}$/.test(tok))return;esriTok=tok;
  const swap=(g,ls)=>{g.clearLayers();ls.forEach(l=>g.addLayer(l))},sm=sea.getLayers().find(l=>/openseamap/.test(l._url||''));
  swap(sat,[esriTiles('World_Imagery',{maxZoom:19,attribution:ESRI_ATT+' | Esri, Vantor, Earthstar Geographics'}),esriStatic('imagery/labels',{maxZoom:19})]);
  swap(ter,[esriStatic('outdoor',{maxZoom:19,attribution:ESRI_ATT+' | Esri وموفّرو البيانات'})]);
  swap(sea,[esriTiles('Ocean/World_Ocean_Base',{maxNativeZoom:13,maxZoom:18,attribution:ESRI_ATT+' | Esri, GEBCO · للاسترشاد فقط'}),esriStatic('oceans/labels',{maxZoom:18}),...(sm?[sm]:[])]);
  if(!generic.rafiqTT)replaceRaster('gen',generic.rafiqProvider);if(topo.rafiqProvider==='esri')replaceRaster('topo','esri');
}
try{esriLicensed(LS.get('rafiq.esriK',''))}catch(e){}
setTimeout(()=>{RafiqConfig.workerFetch('/esri',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.key){LS.set('rafiq.esriK',j.key);esriLicensed(j.key)}}).catch(()=>{})},800);
const bases={vec:()=>vec,gen:()=>generic,sat:()=>sat,topo:()=>topo,ter:()=>ter,sea:()=>sea,goo:()=>gLayer};
let hudLayer=null,hudKey=RafiqConfig.manualMapKeys?LS.get('rafiq.hudhud',''):'';
function setBase(b){for(const[k,id]of[['hud','tHud'],['gen','tGen'],['sat','tSat'],['topo','tTopo'],['ter','tTer'],['sea','tSea'],['goo','tGoo'],['vec','tVec']])$(id).setAttribute('aria-pressed',b===k);if(b!=='goo'){$('gSeg').hidden=true;$('gooBox').hidden=true;if(gLogo)gLogo.hidden=true;if(gAttr.last){map.attributionControl.removeAttribution(gAttr.last);gAttr.last=''}}}
function publishBase(b){activeBase=b;setBase(b);LS.set('rafiq.base',b);document.body.dataset.base=b;setTimeout(()=>{try{lastBox='';loadNames()}catch(e){}},0)
  const mz=BASE_MAXZ[b]||19;map.setMaxZoom(mz);if(map.getZoom()>mz){map.setZoom(mz);toast('هذي أقصى دقة لهالخريطة. للتفاصيل الأدق اختر «عامة» أو «فضائية»')}}
function activateBase(b){
  const l=bases[b](),already=map.hasLayer(l);
  activeBase=b;
  if(!already){
    mapStatus(b,b==='gen'||b==='topo'?'loading':'');
    if(b==='gen'||b==='topo')l.rafiqReady=false;
    l.addTo(map)
  }else if(mapStatusKind!==b&&(b==='gen'||b==='topo'))mapStatus(b,l.rafiqReady?'':'loading');
  else if(b!=='gen'&&b!=='topo')mapStatus('','');
  if(l.bringToBack)l.bringToBack();
  if(hudLayer){map.removeLayer(hudLayer);hudLayer=null}
  for(const k in bases){const other=bases[k]();if(k!==b&&map.hasLayer(other))map.removeLayer(other)}
  publishBase(b)
}
let startupGooglePending=false;
function showBase(b){
  startupGooglePending=false;
  if(!bases[b])return;
  if(b==='vec'&&vector.active())return;
  // Add a working raster base before a risky renderer is removed or started.
  activateBase(b==='vec'?'gen':b);
  vector.cancel();
  if(b==='vec')vector.start()
}
$('mapRetry').onclick=()=>{const kind=mapStatusKind;if(kind!=='gen'&&kind!=='topo')return;const old=bases[kind]();replaceRaster(kind,old.rafiqProvider)};
const BASE_MAXZ={vec:20,topo:17,ter:15,gen:19,sat:19,sea:18,goo:21,hud:20};
async function useHudhud(key){startupGooglePending=false;if(!RafiqConfig.manualMapKeys)return toast('هدهد غير متاح في بيئة المعاينة');toast('جاري تحميل خريطة هدهد…');
  const url=`https://b.hudhud.sa/v1/maps/styles?variant=${typeof themeNight==='function'&&themeNight()?'dark':'light'}&lang=ar&api_key=${encodeURIComponent(key)}`;
  try{const r=await fetch(url);if(!r.ok)throw new Error(r.status===401||r.status===403?'key':'net');
    await glLibs();
    vector.cancel();if(hudLayer)map.removeLayer(hudLayer);hudLayer=RafiqMapRuntime.guardGL(L.maplibreGL({style:url,attribution:'&copy; خرائط هدهد'}));hudLayer.addTo(map);
    for(const k in bases){const l=bases[k]();if(map.hasLayer(l))map.removeLayer(l)}
    activeBase='hud';mapStatus('','');LS.set('rafiq.hudhud',key);LS.set('rafiq.base','hud');hudKey=key;setBase('hud');document.body.dataset.base='hud';try{lastBox='';loadNames()}catch(e){}$('hudBox').hidden=true;toast('تم تشغيل خريطة هدهد');
  }catch(e){if(hudLayer){map.removeLayer(hudLayer);hudLayer=null}if(!Object.values(bases).some(f=>map.hasLayer(f())))showBase('topo');$('hudBox').hidden=false;toast(e.message==='key'?'مفتاح هدهد غير صحيح':'تعذّر تحميل خريطة هدهد')}}
$('hudKey').value=hudKey;
$('tHud').onclick=()=>{if(!RafiqConfig.manualMapKeys)return toast('هدهد غير متاح في بيئة المعاينة');if(hudKey)useHudhud(hudKey);else{$('hudBox').hidden=false;$('hudKey').focus()}};
$('bHud').onclick=()=>{const k=$('hudKey').value.trim();if(!k)return toast('الصق المفتاح أولاً');useHudhud(k)};
for(const[k,id]of[['vec','tVec'],['gen','tGen'],['sat','tSat'],['topo','tTopo'],['ter','tTer'],['sea','tSea']])$(id).onclick=()=>{$('hudBox').hidden=true;showBase(k);if(k==='sea')toast('⚓ الخريطة البحرية للاسترشاد فقط: العمق تقريبي والشعاب الصغيرة ما تبان. مو بديل عن الخرائط الملاحية الرسمية',7000)};
$('tGoo').onclick=async()=>{startupGooglePending=false;$('hudBox').hidden=true;if(!gKey){$('lay').hidden=true;gEmbed('m');return}if(await useGoogle(gType))showBase('goo');else{$('gooBox').hidden=true;$('lay').hidden=true;toast('تعذّر تشغيل قوقل كخريطة أساسية، فتحتها لك كنافذة');gEmbed('m')}};
// عرض خرائط قوقل بدون مفتاح: نافذة قوقل الرسمية للتضمين على نفس المكان
let gvT='m';
function gEmbed(t){gvT=t||gvT;const c=map.getCenter(),z=Math.min(21,Math.max(3,Math.round(map.getZoom())));
  $('gFrame').src=`https://maps.google.com/maps?ll=${c.lat.toFixed(6)},${c.lng.toFixed(6)}&z=${z}&t=${gvT}&hl=ar&output=embed`;
  $('gView').hidden=false;document.body.classList.add('gmode');$('gView').querySelectorAll('[data-gv]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gv===gvT))}
$('gBack').onclick=()=>{$('gView').hidden=true;document.body.classList.remove('gmode');$('gFrame').src='about:blank'};
$('gView').querySelectorAll('[data-gv]').forEach(b=>b.onclick=()=>gEmbed(b.dataset.gv));
$('bGoo').onclick=async()=>{startupGooglePending=false;if(!RafiqConfig.manualMapKeys)return toast('مفاتيح الخرائط غير متاحة في بيئة المعاينة');const k=$('gooKey').value.trim();if(!k)return toast('الصق المفتاح أولاً');gKey=k;LS.set('rafiq.mapsKey',k);if(await useGoogle(gType))showBase('goo');else{gKey=GKEY;LS.set('rafiq.mapsKey','')}};
$('gSeg').querySelectorAll('button').forEach(b=>b.onclick=async()=>{startupGooglePending=false;if(await useGoogle(b.dataset.gt))showBase('goo')});
{
 const panel=$('lay'),toggle=$('fLay');
 const sync=()=>toggle.setAttribute('aria-expanded',String(!panel.hidden));
 new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
 toggle.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)panel.scrollTop=0};
 panel.querySelector('.map-actions').addEventListener('click',e=>{
   if(e.target.closest('button')){panel.hidden=true;toggle.focus({preventScroll:true})}
 },true);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;toggle.focus({preventScroll:true})}
 });
 document.addEventListener('click',e=>{
   if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))panel.hidden=true;
 });
}
// Keep the saved preference independent of provider discovery.
// المستخدم الجديد يبدأ على «عامة» (TomTom بالعربي، وإذا ما ردّ Esri)، واللي اختار خريطة قبل يبقى عليها
// مجمّد (31.7): الخريطة البحرية مخفية، فمن كانت قاعدته «بحرية» يرجع لـ«عامة»
if(LS.get('rafiq.base','')==='sea')LS.set('rafiq.base','gen');
const startupBase=RafiqMapRuntime.preferredBase(LS.get('rafiq.base',''),[...Object.keys(bases),'hud'],'gen');
startupGooglePending=startupBase==='goo';
if(startupBase==='hud'&&hudKey)useHudhud(hudKey);
else if(startupBase==='goo'){
  showBase('vec');startupGooglePending=true;
  if(gKey){startupGooglePending=false;useGoogle(gType).then(ok=>ok&&showBase('goo'))}
}else showBase(startupBase==='hud'?'vec':startupBase);
// TomTom availability probe; never changes the selected base.
setTimeout(()=>{if(!RafiqConfig.workerUrl)return;RafiqConfig.workerFetch('/tt?z=5&x=20&y=13',{cache:'no-store'}).then(r=>{
  if(!r.ok){LS.set('rafiq.ttbad',String(Date.now()));if(generic.rafiqTT)replaceRaster('gen','esri');return}
  // الخادم صار يعطي الصور (مثلاً انحدّث بعد ما فشل): نلغي الإيقاف ونرجّع «عامة» لـ TomTom على طول
  if(LS.get('rafiq.ttbad','')){LS.set('rafiq.ttbad','');if(!generic.rafiqTT)replaceRaster('gen','primary')}
}).catch(()=>{})},1000);
// Discover credentials without automatically selecting Google.
setTimeout(()=>{RafiqConfig.workerFetch('/gtiles',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(!j)return;
  const k=typeof j.key==='string'&&/^AIza[0-9A-Za-z_-]{30,60}$/.test(j.key.trim())?j.key.trim():'';
  if(!k){if(LS.get('rafiq.gk','')){LS.set('rafiq.gk','');if(gKey&&!GKEY)gKey=''}return}
  const changed=k!==gKey;LS.set('rafiq.gk',k);if(changed)gKey=k;
  if(startupGooglePending){startupGooglePending=false;useGoogle(gType).then(ok=>{if(ok)showBase('goo')})}
}).catch(()=>{})},900);


