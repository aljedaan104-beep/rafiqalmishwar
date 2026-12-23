// رفيق المشوار: أدوات عامة، العداد، البطاقة، الخريطة والطبقات
// ================= أدوات عامة =================
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const LSj=(k,d)=>{try{const v=JSON.parse(LS.get(k,'null'));return v==null?d:v}catch(e){return d}};
// ===== عداد استخدام المزايا: أرقام بس، بدون أسماء ولا مواقع ولا أرقام جوالات =====
var SBU='https://gjxdervzhoyekezwequb.supabase.co/rest/v1/',SBK='sb_publishable_2P4DrLKr9TDb1nYkIVV7YQ_7t79TrLL';
function use(k){try{k=String(k).slice(0,40);const o=JSON.parse(localStorage.getItem('rafiq.use')||'{}');const d=new Date().toISOString().slice(0,10);
  if(!o.d)o.d=d;if(o.d!==d){useFlush(true);return use(k)}o.c=o.c||{};o.c[k]=(o.c[k]||0)+1;localStorage.setItem('rafiq.use',JSON.stringify(o))}catch(e){}}
function useFlush(force){try{const o=JSON.parse(localStorage.getItem('rafiq.use')||'{}');if(!o.c||!Object.keys(o.c).length)return;
  const last=+localStorage.getItem('rafiq.usef')||0;if(!force&&Date.now()-last<10*60e3)return;
  let dev=localStorage.getItem('rafiq.anon')||'';if(!/^[a-z0-9]{12}$/.test(dev))return;
  localStorage.setItem('rafiq.use',JSON.stringify({d:new Date().toISOString().slice(0,10),c:{}}));localStorage.setItem('rafiq.usef',String(Date.now()));
  fetch(SBU+'rafiq_usage',{method:'POST',keepalive:true,headers:{apikey:SBK,Authorization:'Bearer '+SBK,'Content-Type':'application/json',Prefer:'return=minimal'},
    body:JSON.stringify({day:o.d,dev,c:o.c,v:'web-1'})}).catch(()=>{})}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)useFlush()});
function toast(m,ms){try{if(VM&&VM.on&&!/^🎙/.test(m))speakQ(m)}catch(e){}const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),ms||2800)}
const fmtD=m=>!m?'—':m<1000?Math.round(m)+' م':(m/1000).toFixed(m<10000?2:1)+' كم';
const fmtDh=m=>{const t=fmtD(m).split(' ');return esc(t[0])+(t[1]?'<small> '+esc(t[1])+'</small>':'')};
function fmtT(s){if(!s)return'—';const mi=Math.round(s/60);if(mi<60)return mi+' د';const h=Math.floor(mi/60),r=mi%60;return h+' س'+(r?' '+r+' د':'')}
function ago(t){const s=Math.max(0,(Date.now()-t)/1000);if(s<30)return'الحين';if(s<90)return'قبل دقيقة';if(s<3600)return'قبل '+Math.round(s/60)+' د';return'قبل '+Math.round(s/3600)+' س'}
function hav(a,b){const R=6371000,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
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
const sat=L.layerGroup([L.tileLayer(ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'&copy; Esri'}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);
let generic=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'});
let gErr=0;generic.on('tileerror',()=>{if(++gErr===6){const on=map.hasLayer(generic);if(on)map.removeLayer(generic);generic=L.tileLayer(ESRI+'World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'&copy; Esri'});if(on)generic.addTo(map).bringToBack()}});
let topo=L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{subdomains:'abc',maxNativeZoom:17,maxZoom:19,attribution:'&copy; OpenStreetMap, SRTM | OpenTopoMap'});
let tErr=0;topo.on('tileerror',()=>{if(++tErr===6){const on=map.hasLayer(topo);if(on)map.removeLayer(topo);topo=L.tileLayer(ESRI+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'&copy; Esri'});if(on)topo.addTo(map).bringToBack()}});
// تضاريس مجانية: تضاريس Esri مع الطرق والأسماء فوقها
const ter=L.layerGroup([L.tileLayer(ESRI+'World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:13,maxZoom:19,attribution:'&copy; Esri, USGS'}),
  L.tileLayer(ESRI+'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,opacity:.85}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);
// خرائط قوقل الرسمية (Map Tiles API): تحتاج مفتاح مقيّد على نطاق الموقع
const GKEY='AIzaSyAFL8ELIKhUGZN5HtRWCx2gEaQNtgQA6bU';// مقيّد على rafiqalmishwar.com وعلى Map Tiles API فقط
let gKey=GKEY||LS.get('rafiq.gkey',''),gType=LS.get('rafiq.gtype','roadmap'),gLayer=L.layerGroup(),gLogo=null;
async function gSession(t){const c=LSj('rafiq.gsess.'+t,null);if(c&&c.k===gKey&&c.exp*1000>Date.now()+36e5)return c.s;
  const body={mapType:t,language:'ar',region:'SA'};if(t!=='roadmap')body.layerTypes=['layerRoadmap'];
  const r=await fetch('https://tile.googleapis.com/v1/createSession?key='+encodeURIComponent(gKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok)throw new Error(r.status===400||r.status===403?'key':'net');const j=await r.json();LS.set('rafiq.gsess.'+t,JSON.stringify({s:j.session,exp:+j.expiry,k:gKey}));return j.session}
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
async function glLibs(){if(!window.maplibregl){loadCSS('https://cdn.jsdelivr.net/npm/maplibre-gl@5.23.0/dist/maplibre-gl.css');await loadJS('https://cdn.jsdelivr.net/npm/maplibre-gl@5.23.0/dist/maplibre-gl.js')}
  // تشكيل الحروف العربية في الخرائط المتجهية
  // نحمّل أداة تشكيل الحروف قبل ما تنرسم الخريطة (التحميل المتأخر كان يخلي بعض الأسماء حروف مقطعة)
  if(!glLibs.rtl){glLibs.rtl=1;try{await Promise.race([Promise.resolve(maplibregl.setRTLTextPlugin('https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',false)),new Promise(z=>setTimeout(z,6000))])}catch(e){}}
  if(!L.maplibreGL)await loadJS('https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.3/leaflet-maplibre-gl.js')}
const vec=L.layerGroup();
vec.on('add',async()=>{try{await glLibs();if(!map.hasLayer(vec))return;
  if(!vec.gl){vec.gl=L.maplibreGL({style:'https://tiles.openfreemap.org/styles/liberty',padding:.4,attribution:'الخريطة: <a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; OpenMapTiles · بيانات &copy; OpenStreetMap'});
    const ar=()=>{const m=vec.gl.getMaplibreMap();for(const l of m.getStyle().layers||[]){const t=l.layout&&l.layout['text-field'];if(t&&/name/.test(JSON.stringify(t))&&!/name:ar/.test(JSON.stringify(t)))try{m.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:ar'],['get','name']])}catch(e){}}};
    vec.gl.on('add',()=>{const m=vec.gl.getMaplibreMap();const go=()=>{ar();mapPal()};if(m.isStyleLoaded())go();m.once('load',go)})}
  vec.addLayer(vec.gl)}catch(e){if(map.hasLayer(vec)){toast('تعذّر تحميل الخريطة الحديثة، شغّلت الخريطة العامة');showBase('gen')}}});
const bases={vec:()=>vec,gen:()=>generic,sat:()=>sat,topo:()=>topo,ter:()=>ter,goo:()=>gLayer};
let hudLayer=null,hudKey=LS.get('rafiq.hudhud','');
function setBase(b){for(const[k,id]of[['hud','tHud'],['gen','tGen'],['sat','tSat'],['topo','tTopo'],['ter','tTer'],['goo','tGoo'],['vec','tVec']])$(id).setAttribute('aria-pressed',b===k);if(b!=='goo'){$('gSeg').hidden=true;$('gooBox').hidden=true;if(gLogo)gLogo.hidden=true;if(gAttr.last){map.attributionControl.removeAttribution(gAttr.last);gAttr.last=''}}}
function showBase(b){if(hudLayer){map.removeLayer(hudLayer);hudLayer=null}
  for(const k in bases){const l=bases[k]();if(k!==b&&map.hasLayer(l))map.removeLayer(l)}
  const l=bases[b]();if(!map.hasLayer(l))l.addTo(map);if(l.bringToBack)l.bringToBack();setBase(b);LS.set('rafiq.base',b);document.body.dataset.base=b;setTimeout(()=>{try{lastBox='';loadNames()}catch(e){}},0)
  // ما نسمح بالتقريب أكثر من دقة الخريطة نفسها، عشان الكتابة ما تصير باهتة ومكبّرة
  const mz=BASE_MAXZ[b]||19;map.setMaxZoom(mz);if(map.getZoom()>mz){map.setZoom(mz);toast('هذي أقصى دقة لهالخريطة. للتفاصيل الأدق اختر «عامة» أو «فضائية»')}}
const BASE_MAXZ={vec:20,topo:17,ter:15,gen:19,sat:19,goo:21,hud:20};
async function useHudhud(key){toast('جاري تحميل خريطة هدهد…');
  const url=`https://b.hudhud.sa/v1/maps/styles?variant=${matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}&lang=ar&api_key=${encodeURIComponent(key)}`;
  try{const r=await fetch(url);if(!r.ok)throw new Error(r.status===401||r.status===403?'key':'net');
    await glLibs();
    if(hudLayer)map.removeLayer(hudLayer);hudLayer=L.maplibreGL({style:url,attribution:'&copy; خرائط هدهد'}).addTo(map);
    for(const k in bases){const l=bases[k]();if(map.hasLayer(l))map.removeLayer(l)}
    LS.set('rafiq.hudhud',key);LS.set('rafiq.base','hud');hudKey=key;setBase('hud');document.body.dataset.base='hud';try{lastBox='';loadNames()}catch(e){}$('hudBox').hidden=true;toast('تم تشغيل خريطة هدهد');
  }catch(e){if(!Object.values(bases).some(f=>map.hasLayer(f())))showBase('topo');$('hudBox').hidden=false;toast(e.message==='key'?'مفتاح هدهد غير صحيح':'تعذّر تحميل خريطة هدهد')}}
$('hudKey').value=hudKey;
$('tHud').onclick=()=>{if(hudKey)useHudhud(hudKey);else{$('hudBox').hidden=false;$('hudKey').focus()}};
$('bHud').onclick=()=>{const k=$('hudKey').value.trim();if(!k)return toast('الصق المفتاح أولاً');useHudhud(k)};
for(const[k,id]of[['vec','tVec'],['gen','tGen'],['sat','tSat'],['topo','tTopo'],['ter','tTer']])$(id).onclick=()=>{$('hudBox').hidden=true;showBase(k)};
$('tGoo').onclick=async()=>{$('hudBox').hidden=true;if(!gKey){$('lay').hidden=true;gEmbed('m');return}if(await useGoogle(gType))showBase('goo');else{$('gooBox').hidden=true;$('lay').hidden=true;toast('تعذّر تشغيل قوقل كخريطة أساسية، فتحتها لك كنافذة');gEmbed('m')}};
// عرض خرائط قوقل بدون مفتاح: نافذة قوقل الرسمية للتضمين على نفس المكان
let gvT='m';
function gEmbed(t){gvT=t||gvT;const c=map.getCenter(),z=Math.min(21,Math.max(3,Math.round(map.getZoom())));
  $('gFrame').src=`https://maps.google.com/maps?ll=${c.lat.toFixed(6)},${c.lng.toFixed(6)}&z=${z}&t=${gvT}&hl=ar&output=embed`;
  $('gView').hidden=false;document.body.classList.add('gmode');$('gView').querySelectorAll('[data-gv]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gv===gvT))}
$('gBack').onclick=()=>{$('gView').hidden=true;document.body.classList.remove('gmode');$('gFrame').src='about:blank'};
$('gView').querySelectorAll('[data-gv]').forEach(b=>b.onclick=()=>gEmbed(b.dataset.gv));
$('bGoo').onclick=async()=>{const k=$('gooKey').value.trim();if(!k)return toast('الصق المفتاح أولاً');gKey=k;LS.set('rafiq.gkey',k);if(await useGoogle(gType))showBase('goo');else{gKey=GKEY;LS.set('rafiq.gkey','')}};
$('gSeg').querySelectorAll('button').forEach(b=>b.onclick=async()=>{if(await useGoogle(b.dataset.gt))showBase('goo')});
$('fLay').onclick=()=>{$('lay').hidden=!$('lay').hidden};
{if(!LS.get('rafiq.d2','')){LS.set('rafiq.d2','1');if(LS.get('rafiq.base','topo')==='topo')LS.set('rafiq.base','vec')}if(!LS.get('rafiq.d3','')){LS.set('rafiq.d3','1');if(LS.get('rafiq.base','vec')==='vec'&&gKey)LS.set('rafiq.base','goo')}const b=LS.get('rafiq.base','vec');if(b==='hud'&&hudKey)useHudhud(hudKey);else if(b==='goo'){showBase('vec');if(gKey)useGoogle(gType).then(ok=>ok&&showBase('goo'))}else showBase(bases[b]?b:'topo')}

