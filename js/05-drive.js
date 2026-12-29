// رفيق المشوار: السيارة ووضع القيادة واتجاه السير
// ================= السيارة: المسار، حدود السرعة، كاميرات ساهر، وضع القيادة =================
// البيانات من OpenStreetMap عبر Overpass: الكاميرات (highway=speed_camera) وحدود السرعة (maxspeed).
// تُكمَّل بكاميرات يضيفها المستخدم بنفسه وتُحفظ في جهازه.
const camLayer=L.layerGroup().addTo(map);
const camIcon=L.divIcon({className:'',html:'<div class="cam"><svg viewBox="0 0 24 24"><path d="M3 8h11l2 3h3a2 2 0 0 1 2 2v4H3z"/><circle cx="9" cy="13" r="2.4"/></svg></div>',iconSize:[28,28],iconAnchor:[14,14]});
const myCams=()=>LSj('rafiq.mycams',[]);
const toRad=x=>x*Math.PI/180;
function brg(a,b){const y=Math.sin(toRad(b[1]-a[1]))*Math.cos(toRad(b[0])),x=Math.cos(toRad(a[0]))*Math.sin(toRad(b[0]))-Math.sin(toRad(a[0]))*Math.cos(toRad(b[0]))*Math.cos(toRad(b[1]-a[1]));return(Math.atan2(y,x)*180/Math.PI+360)%360}
const adiff=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d};
function segDist(p,a,b){// بعد نقطة عن قطعة بالمتر (إسقاط مسطح يكفي للمسافات القصيرة)
  const k=Math.cos(toRad(p[0]))*111320,m=110540,ax=(a[1]-p[1])*k,ay=(a[0]-p[0])*m,bx=(b[1]-p[1])*k,by=(b[0]-p[0])*m,dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
  let t=L2?-(ax*dx+ay*dy)/L2:0;t=Math.max(0,Math.min(1,t));return Math.hypot(ax+t*dx,ay+t*dy)}
const parseMax=v=>{const m=String(v||'').match(/\d+/);if(!m)return null;let n=+m[0];if(/mph/i.test(v))n=Math.round(n*1.609);return n>4&&n<200?n:null};
// طلبات Overpass تمشي وحدة وحدة: الخادم يسمح بطلبين فقط في نفس الوقت، والأسماء والرمال والكاميرات كانت تتزاحم وترجع 429
let ovq=Promise.resolve();const wait=ms=>new Promise(r=>setTimeout(r,ms));
function overpass(q){const run=async()=>{for(const u of [...OVERPASS]){for(let t=0;t<2;t++){
      // مهلة 22 ثانية لكل خادم: بعض الخوادم تعلق بدون رد، فننتقل للي بعده بدل ما نعلق
      const c=new AbortController(),tm=setTimeout(()=>c.abort(),22000);
      try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q),signal:c.signal});clearTimeout(tm);
      if(r.status===429||r.status===504){await wait(1200*(t+1));continue}if(!r.ok)break;const j=await r.json();if(j.remark&&/runtime error|out of memory|timed out/i.test(j.remark)&&!(j.elements||[]).length)break;
      if(OVERPASS[0]!==u){OVERPASS=[u,...OVERPASS.filter(x=>x!==u)];LS.set('rafiq.ovp',u)}return j.elements||[]}catch(e){clearTimeout(tm);break}}}try{errLog('net','overpass: كل الخوادم فشلت')}catch(_){}return null};
  const p=ovq.then(run,run);ovq=p.catch(()=>{});return p}
// طبقة GIS Cloud الخاصة (كاميرات ونقاط تفتيش يحررها صاحب التطبيق) عبر الوسيط، مع نسخة محفوظة للعمل بدون نت
const gisPts=async()=>{if(!AI_URL)return [];const now=Date.now();if(gisPts.v&&now-gisPts.at<300000)return gisPts.v;if(gisPts.p)return gisPts.p;
  gisPts.p=(async()=>{try{const r=await RafiqConfig.workerFetch('/gis',{cache:'no-cache'});if(!r.ok)throw 0;const j=await r.json();gisPts.v=j.points||[];gisPts.at=Date.now();LS.set('rafiq.gis',JSON.stringify(gisPts.v))}
    catch(e){if(!gisPts.v){gisPts.v=LSj('rafiq.gis',[]);gisPts.at=Date.now()-240000}}gisPts.p=null;return gisPts.v})();return gisPts.p};
// يشارك الكاميرا اللي أضافها المستخدم مع كل مستخدمي التطبيق عبر طبقة GIS Cloud
async function shareCam(c,k){if(!AI_URL)return toast("حُفظ البلاغ محليًا فقط");try{const r=await RafiqConfig.workerFetch('/gis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({k:k||'cam',p:c.p,s:c.max||null})});
  const j=await r.json().catch(()=>({}));if(r.ok){gisPts.at=0;toast(j.dup?'الكاميرا مسجّلة عند الربع من قبل 👍':'📡 وصلت الكاميرا للربع، وبتظهر لهم خلال دقائق')}else if(r.status===429)toast('أرسلت بلاغات كثيرة، حفظتها في جوالك وتقدر ترسل بعد ساعة')}catch(e){}}
const inBox=(p,b)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
async function fetchCams(box){// box=[s,w,n,e]
  const[osm,g]=await Promise.all([fetchCamsOSM(box),gisPts()]);const extra=(g||[]).filter(x=>x.k==='cam'&&inBox(x.p,box)).map(x=>({id:'g'+x.id,p:x.p,max:x.s,dir:null,gis:true,n:x.n,note:x.note}));
  if(!osm)return extra.length?extra:null;return osm.filter(c=>!extra.some(x=>hav(x.p,c.p)<40)).concat(extra)}
async function fetchCamsOSM(box){
  // كل طرق تسجيل الكاميرات في OpenStreetMap: عقدة الكاميرا، أو وسم enforcement، أو علاقة enforcement وجهازها، أو كاميرات المراقبة المرورية
  const b=box.map(x=>x.toFixed(4)).join(',');
  const els=await overpass(`[out:json][timeout:25];(node["highway"="speed_camera"](${b});node["enforcement"~"^(maxspeed|traffic_signals|average_speed|mindistance)$"](${b});node["highway"="traffic_signals"]["enforcement"](${b});node["man_made"="surveillance"]["surveillance:zone"="traffic"](${b});node["man_made"="surveillance"]["surveillance:type"="ALPR"](${b});)->.a;relation["type"="enforcement"](${b})->.r;node(r.r:"device")->.d;(.a;.d;);out 800;.r out tags;`);
  if(!els)return null;
  const rel={};els.filter(e=>e.type==='relation').forEach(r=>{const t=r.tags||{},dev=(r.members||[]).find(m=>m.role==='device');if(dev)rel[dev.ref]={max:parseMax(t.maxspeed),kind:t.enforcement}});
  const seen=[],a=[];for(const e of els){if(e.type!=='node'||e.lat==null)continue;const t=e.tags||{},r=rel[e.id]||{},p=[e.lat,e.lon];
    if(seen.some(q=>hav(q,p)<25))continue;seen.push(p);const kind=r.kind||t.enforcement||(t.highway==='traffic_signals'?'traffic_signals':'maxspeed');
    a.push({id:'o'+e.id,p,max:parseMax(t.maxspeed)||r.max||null,dir:/^\d+(\.\d+)?$/.test(t.direction||'')?+t.direction:null,red:kind==='traffic_signals'})}
  return a.concat(myCams().filter(c=>c.p[0]>=box[0]&&c.p[0]<=box[2]&&c.p[1]>=box[1]&&c.p[1]<=box[3]))}
function drawCams(list){camLayer.clearLayers();(list||[]).forEach(c=>L.marker(c.p,{icon:camIcon,zIndexOffset:500,interactive:true}).bindTooltip('كاميرا ساهر'+(c.max?' · '+c.max+' كم/س':'')+(c.mine?' (أضفتها أنت)':''),{direction:'top'}).addTo(camLayer))}
async function camsOnRoute(geo){// الكاميرات القريبة من خط المسار (40 م)
  if(geo.length<2)return[];let s=90,w=180,n=-90,e=-180;geo.forEach(p=>{s=Math.min(s,p[0]);n=Math.max(n,p[0]);w=Math.min(w,p[1]);e=Math.max(e,p[1])});
  if((n-s)*(e-w)>4)return null;// مسار طويل جداً: نتركها لوضع القيادة
  const all=await fetchCams([s-.005,w-.005,n+.005,e+.005]);if(!all)return null;
  return all.filter(c=>{for(let i=1;i<geo.length;i++)if(segDist(c.p,geo[i-1],geo[i])<40)return true;return false})}

// ---------- وضع القيادة ----------
window.__drvRef=()=>drv;const drv={on:false,mute:LS.get('rafiq.mute','0')==='1',spd:0,head:null,last:null,cams:[],camBox:null,ways:[],wayBox:null,loadingW:false,loadingC:false,
  limit:null,road:'',warned:{},overT:0,follow:0,wake:null,ac:null};
const drvEl=()=>$('drive');
function beep(kind){if(drv.mute)return;try{drv.ac=drv.ac||new(window.AudioContext||window.webkitAudioContext)();const ac=drv.ac,t=ac.currentTime;
  const seq=kind==='over'?[[880,0],[880,.22]]:kind==='near'?[[988,0],[1319,.16],[988,.32]]:[[784,0],[1047,.18]];
  seq.forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.35,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.18);o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.2)})}catch(e){}}
function say(t){if(drv.mute||!('speechSynthesis' in window))return;try{if(window.vmStop)vmStop();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=1.02;u.onend=u.onerror=()=>{if(window.vmLater)vmLater(700)};const v=speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
async function needWays(p){// شبكة الطرق بحدود سرعتها حول السيارة (مربع ~1.6 كم)
  const b=drv.wayBox;if(b&&p[0]>b[0]+.003&&p[0]<b[2]-.003&&p[1]>b[1]+.003&&p[1]<b[3]-.003)return;
  if(drv.loadingW)return;drv.loadingW=true;const d=.008,box=[p[0]-d,p[1]-d,p[0]+d,p[1]+d];
  const els=await overpass(`[out:json][timeout:25];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|living_street|service)$"](${box.map(x=>x.toFixed(4)).join(',')});out tags geom;`);
  drv.loadingW=false;if(!els)return;drv.wayBox=box;
  drv.ways=els.filter(e=>e.geometry&&e.geometry.length>1).map(e=>{const t=e.tags||{};return{g:e.geometry.map(x=>[x.lat,x.lon]),max:parseMax(t['maxspeed:forward']||t.maxspeed),name:t['name:ar']||t.name||t.ref||'',hw:t.highway,ow:t.oneway==='yes'}})}
async function needCams(p){const b=drv.camBox;if(b&&p[0]>b[0]+.03&&p[0]<b[2]-.03&&p[1]>b[1]+.03&&p[1]<b[3]-.03)return;
  if(drv.loadingC)return;drv.loadingC=true;const d=.12,box=[p[0]-d,p[1]-d,p[0]+d,p[1]+d];const a=await fetchCams(box);drv.loadingC=false;
  if(!a)return;drv.camBox=box;drv.cams=a;drawCams(a);paint()}
function matchRoad(p){let best=null,bs=1e9;
  for(const w of drv.ways)for(let i=1;i<w.g.length;i++){const d=segDist(p,w.g[i-1],w.g[i]);if(d>40)continue;
    let sc=d;if(drv.head!=null&&drv.spd>12){const sb=brg(w.g[i-1],w.g[i]),df=adiff(sb,drv.head);sc+=Math.min(df,180-df)/4;if(w.ow&&df>100)sc+=30}
    if(w.hw==='service')sc+=12;if(sc<bs){bs=sc;best=w}}
  drv.limit=best?best.max:null;drv.road=best?best.name:''}
function nextCam(p){let best=null;
  for(const c of drv.cams){const d=hav(p,c.p);if(d>2500)continue;
    if(drv.head!=null&&drv.spd>8){if(adiff(brg(p,c.p),drv.head)>(d<120?70:35))continue;if(c.dir!=null&&adiff(c.dir,drv.head)>75&&adiff((c.dir+180)%360,drv.head)>75)continue}
    if(!best||d<best.d)best={c,d}}
  return best}
function drvPos(pos){const c=pos.coords,p=[c.latitude,c.longitude],now=pos.timestamp||Date.now();
  guideDrive(p,c,pos.timestamp);
  let v=c.speed!=null&&c.speed>=0&&!isNaN(c.speed)?c.speed*3.6:null;
  // احتياط إذا الجهاز ما يعطي السرعة: نحسبها من آخر 1-6 ثواني
  const h=drv.hist=(drv.hist||[]).filter(x=>now-x.t<6000);h.push({p,t:now});
  const ref=h.find(x=>now-x.t>=1000);
  if(ref){let len=0;for(let i=h.indexOf(ref)+1;i<h.length;i++)len+=hav(h[i-1].p,h[i].p);if(v==null)v=len/((now-ref.t)/1000)*3.6;
    if(hav(ref.p,p)>8)drv.head=c.heading!=null&&!isNaN(c.heading)&&c.speed>2?c.heading:brg(ref.p,p)}
  else if(c.heading!=null&&!isNaN(c.heading)&&c.speed>2)drv.head=c.heading;
  drv.spd=v==null?drv.spd:(drv.spd*.35+v*.65);if(drv.spd<3)drv.spd=0;
  needWays(p);needCams(p);matchRoad(p);
  // كاميرا قادمة
  const nc=nextCam(p);drv.nc=nc;
  if(nc){const id=nc.c.id,w=drv.warned[id]||0,d=nc.d;
    const lim=nc.c.max||drv.limit,limTxt=lim?'، السرعة '+lim:'';
    if(d<900&&w<1){drv.warned[id]=1;beep('cam');buzz([120,80,120]);say('كاميرا ساهر بعد '+(d>650?'ثمانمية':'خمسمية')+' متر'+limTxt)}
    else if(d<350&&w<2){drv.warned[id]=2;beep('cam');buzz([150,90,150]);say('كاميرا ساهر بعد ثلاثمية متر'+limTxt)}
    else if(d<120&&w<3){drv.warned[id]=3;beep('near');buzz([300,100,300]);if(lim&&drv.spd>lim+2)say('خفّف السرعة الحين')}}
  for(const k in drv.warned){const cm=drv.cams.find(x=>x.id===k);if(!cm||hav(p,cm.p)>1500)delete drv.warned[k]}
  // تجاوز السرعة
  const lim=drv.limit;drv.over=!!(lim&&drv.spd>lim+3);
  if(drv.over&&now-drv.overT>15000){drv.overT=now;beep('over');buzz([200,100,200]);say('انتبه، تجاوزت حد السرعة '+lim)}
  if(Date.now()>drv.follow)map.setView(p,Math.max(map.getZoom(),16),{animate:true});
  hupApply();paint()}
function paint(){const el=drvEl();if(!el||!drv.on)return;
  const s=Math.round(drv.spd),lim=drv.limit,nc=drv.nc;
  el.classList.toggle('over',!!drv.over);
  {const kn=seaUnits();$('dvSpd').textContent=kn?Math.round(drv.spd/1.852):s;const u=$('dvSpd').nextElementSibling;if(u)u.textContent=kn?'عقدة':'كم/س'}
  $('dvLim').innerHTML=lim?`<b>${lim}</b>`:'<b class="q">؟</b>';
  $('dvLimL').textContent=lim?'حد السرعة':'حد السرعة غير مسجّل';
  $('dvRoad').textContent=drv.road||(myPos?'':geoMsg());
  const cw=$('dvCam');
  if(nc){const d=nc.d,pc=Math.max(0,Math.min(100,100-d/900*100));cw.className='dvcam on'+(d<350?' hot':'');
    cw.innerHTML=`<div class="ci"><svg viewBox="0 0 24 24"><path d="M3 8h11l2 3h3a2 2 0 0 1 2 2v4H3z"/><circle cx="9" cy="13" r="2.4"/></svg></div><div class="ct"><small>كاميرا ساهر قادمة${nc.c.max?' · '+nc.c.max+' كم/س':''}</small><b>${d<1000?Math.round(d/10)*10+' م':(d/1000).toFixed(1)+' كم'}</b><div class="bar"><i style="width:${pc}%"></i></div></div>`}
  else{cw.className='dvcam';cw.innerHTML=`<div class="ct"><small>${drv.cams.length?'لا توجد كاميرا أمامك قريبة':(drv.camBox?'لا توجد كاميرات مسجّلة حولك':'جاري تحميل الكاميرات…')}</small></div>`}
  $('dvMute').innerHTML=drv.mute?'🔇 الصوت':'🔊 الصوت'}
let driveWakePending=false,driveWakeEpoch=0;
async function driveWake(){if(!drv.on||!('wakeLock' in navigator)||document.visibilityState!=='visible'||driveWakePending||(drv.wake&&!drv.wake.released))return;
 const epoch=driveWakeEpoch;driveWakePending=true;
 try{const w=await navigator.wakeLock.request('screen');if(epoch!==driveWakeEpoch||!drv.on||document.visibilityState!=='visible'){await w.release();return}
 drv.wake=w;w.addEventListener('release',()=>{if(drv.wake===w)drv.wake=null})}catch(_){}finally{driveWakePending=false;if(epoch!==driveWakeEpoch&&drv.on)driveWake()}}

document.addEventListener('visibilitychange',driveWake);
// ===== الخريطة باتجاه السير: ندوّر حاوية الخريطة عكس اتجاه السيارة (ونكبّرها عشان ما تبين الزوايا) =====
drv.hup=LS.get('rafiq.hup','1')==='1';drv.rot=0;
function hupSize(){
 const frame=document.getElementById('mapFrame');
 const side=Math.ceil(Math.hypot(frame.clientWidth,frame.clientHeight))+8;
 document.documentElement.style.setProperty('--md',side+'px');
}
(function watchMapFrame(){
 const frame=document.getElementById('mapFrame');
 let task=0;
 function schedule(){
  if(task)return;
  task=requestAnimationFrame(()=>{
   task=0;
   if(!frame.clientWidth||!frame.clientHeight)return;
   if(document.body.classList.contains('hup'))hupSize();
   const el=document.getElementById('map'),size=map.getSize();
   if(size.x===el.clientWidth&&size.y===el.clientHeight)return;
   map.invalidateSize({animate:false,pan:true,debounceMoveend:true});
  });
 }
 if(window.ResizeObserver)new ResizeObserver(schedule).observe(frame);
 window.visualViewport?.addEventListener('resize',schedule);
 window.addEventListener('pageshow',schedule);
 window.addEventListener('resize',schedule);
})();

// الخريطة مع اتجاه السير حتى بدون وضع القيادة: إذا تتحرك بالسيارة في الرئيسية أو الطلعة
const mv={hist:[],spd:0,on:false,still:0,pause:0};
const mvView=()=>view==='home'||view==='trip';
function mvPos(pos){const c=pos.coords,p=[c.latitude,c.longitude],now=pos.timestamp||Date.now();
  let v=c.speed!=null&&c.speed>=0&&!isNaN(c.speed)?c.speed*3.6:null;const h=mv.hist=mv.hist.filter(x=>now-x.t<8000);h.push({p,t:now});
  const ref=h.find(x=>now-x.t>=1500);if(ref){let len=0;for(let i=h.indexOf(ref)+1;i<h.length;i++)len+=hav(h[i-1].p,h[i].p);if(v==null)v=len/((now-ref.t)/1000)*3.6;
    if(hav(ref.p,p)>10)drv.head=c.heading!=null&&!isNaN(c.heading)&&c.speed>2?c.heading:brg(ref.p,p)}
  else if(c.heading!=null&&!isNaN(c.heading)&&c.speed>2)drv.head=c.heading;
  if(v!=null)mv.spd=mv.spd*.4+v*.6;const was=mv.on;
  if(mv.spd>12){mv.on=true;mv.still=0}else if(mv.spd<5){if(!mv.still)mv.still=now;else if(now-mv.still>20000)mv.on=false}
  if(mv.on&&mvView()&&Date.now()>mv.pause)map.setView(p,Math.max(map.getZoom(),15),{animate:true});
  hupApply();if(mv.on&&!was&&drv.hup&&mvView())toast('🧭 الخريطة صارت مع اتجاه سيرك. المس الخريطة إذا تبي تحركها',4500)}
function hupApply(){const on=drv.hup&&(drv.on||(mv.on&&mvView()&&Date.now()>mv.pause));const was=document.body.classList.contains('hup');
  if(on!==was){document.body.classList.toggle('hup',on);if(on){hupSize();map.dragging.disable();const at=document.querySelector('.leaflet-control-attribution');$('hupAttr').innerHTML=at?at.innerHTML:'© OpenStreetMap'}else{drv.rot=0;document.documentElement.style.setProperty('--mr','0deg');map.dragging.enable()}
    const c=map.getCenter();map.invalidateSize({pan:false});map.setView(c,map.getZoom(),{animate:false})}
  if(on&&drv.head!=null&&isFinite(drv.head)){let t=-drv.head,d=((t-drv.rot)%360+540)%360-180;if(Math.abs(d)>2){drv.rot+=d;document.documentElement.style.setProperty('--mr',drv.rot+'deg')}}
  const b=$('dvHup');if(b)b.textContent=drv.hup?'🧭 السير':'⬆ الشمال'}
document.getElementById('map').addEventListener('pointerdown',()=>{if(!drv.on&&mv.on){mv.pause=Date.now()+25000;if(document.body.classList.contains('hup'))hupApply()}},true);
addEventListener('resize',()=>{if(document.body.classList.contains('hup')){hupSize();const c=map.getCenter();map.invalidateSize({pan:false});map.setView(c,map.getZoom(),{animate:false})}});
function startDrive(){if(drv.on)return;use('drive');drv.on=true;drv.warned={};drv.hist=[];drv.spd=0;drv.follow=0;
  try{drv.ac=drv.ac||new(window.AudioContext||window.webkitAudioContext)();drv.ac.resume()}catch(e){}
  drvEl().hidden=false;document.body.classList.add('driving');startGeo(true);driveWake();{applyTheme(true)}
  if(myPos){map.setView(myPos,16);needWays(myPos);needCams(myPos)}
  beep('cam');say('تم تشغيل وضع القيادة. بنبهك قبل كاميرات ساهر وعند تجاوز السرعة');$('dvVoice').hidden=false;hupApply();paint()}
function stopDrive(){driveWakeEpoch++;rfAdvice.end();resetGuide();drv.on=false;drvEl().hidden=true;$('dvVoice').hidden=!VM.on;document.body.classList.remove('driving');hupApply();applyTheme(true);try{speechSynthesis.cancel()}catch(e){}
  if(drv.wake){drv.wake.release().catch(()=>{});drv.wake=null}}
map.on('dragstart',()=>{if(drv.on)drv.follow=Date.now()+10000});
$('dvEnd').onclick=stopDrive;$('cmpX').onclick=cmpClose;$('dvVoice').onclick=()=>voiceOnce();{const D=$('drive');drv.mini=LS.get('rafiq.dvmini','0')==='1';D.classList.toggle('dvmini',drv.mini);
  const setMini=m=>{drv.mini=m;D.classList.toggle('dvmini',m);LS.set('rafiq.dvmini',m?'1':'0')};
  $('dvMin').onclick=e=>{e.stopPropagation();setMini(true)};
  D.addEventListener('click',e=>{if(drv.mini){e.preventDefault();e.stopPropagation();setMini(false)}},true)}$('dvHup').onclick=()=>{drv.hup=!drv.hup;LS.set('rafiq.hup',drv.hup?'1':'0');hupApply();toast(drv.hup?'🧭 الخريطة تدور مع اتجاه سيرك':'⬆ الشمال فوق دائماً')};$('fDrive').onclick=()=>drv.on?stopDrive():startDrive();
// خيار: بطاقة المسار تظهر أثناء القيادة (يتذكّره)
drv.card=LS.get('rafiq.dvcard','1')==='1';

;const rfAdvice=(()=>{
 const options=[['prayer','اقتراح مسجد قبل الأذان'],['break','اقتراح محطات للاستراحة']];
 const prefix='rafiq.advice.',enabled={};
 let quietUntil=0;
 const unsaved=new Set();
 function read(k){
  try{return localStorage.getItem(prefix+k)!=='0'}catch{return true}
 }
 for(const [k] of options)enabled[k]=read(k);
 const intervals=new Map([['60','٦٠'],['90','٩٠'],['120','١٢٠']]);
 let minutes='90',early=read('early');
 try{const stored=localStorage.getItem(prefix+'minutes');if(intervals.has(stored))minutes=stored}catch{}
 const failure='تعذّر حفظ التغيير على الجهاز. يسري حتى إعادة تحميل الصفحة.';
 function settings(){
  return '<h3 class="sh">الرفيق الاستباقي</h3>'+options.map(([k,label])=>
   '<label class="tgl"><input type="checkbox" id="rfTip-'+k+'"'+(enabled[k]?' checked':'')+'> '+label+'</label>').join('')+
   '<fieldset id="rfRestOptions" style="border:0;margin:0;min-width:0;padding:6px 0"'+(enabled.break?'':' disabled')+'>'+
   '<label for="rfRestMinutes">اقترح الاستراحة بعد حركة لمدة</label><select class="in" id="rfRestMinutes">'+
   Array.from(intervals,([value,label])=>'<option value="'+value+'"'+(value===minutes?' selected':'')+'>'+label+' دقيقة'+(value==='90'?' (الافتراضي)':'')+'</option>').join('')+
   '</select><label class="tgl"><input type="checkbox" id="rfRestEarly"'+(early?' checked':'')+'> اقترح محطة أيضًا إذا بقيت ساعتان أو أكثر على الوصول</label></fieldset>'+
   '<p class="sub">تظهر الاقتراحات بصمت عند التوقف. يُحسب وقت الحركة أثناء التوجيه فقط. يبدأ العد من جديد بعد توقف متواصل ١٥ دقيقة أو إنهاء القيادة. تغيير المدة يحفظ وقت الحركة المحتسب.</p>'+
   '<p class="sub">عند التجاهل لن يتكرر الاقتراح على المسار نفسه، وتتوقف الاقتراحات لمدة ١٥ دقيقة أو حتى إنهاء القيادة. تنبيهات الطريق والصلاة مستقلة.</p>'+
   '<p class="sub" role="status" id="rfTipStatus"'+(unsaved.size?'':' hidden')+'>'+failure+'</p>'
 }
 function saveChoice(k,value){
  const msg=$('rfTipStatus');
  try{localStorage.setItem(prefix+k,value);unsaved.delete(k)}
  catch{unsaved.add(k)}
  if(msg){msg.textContent=failure;msg.hidden=!unsaved.size}
  last=null;hide()
 }
 function bind(){
  const group=$('rfRestOptions'),select=$('rfRestMinutes'),extra=$('rfRestEarly');
  if(group)group.disabled=!enabled.break;
  if(select){
   select.value=minutes;
   select.onchange=()=>{
    if(!enabled.break||!intervals.has(select.value)){select.value=minutes;return}
    minutes=select.value;saveChoice('minutes',minutes)
   }
  }
  if(extra){
   extra.checked=early;
   extra.onchange=()=>{
    if(!enabled.break){extra.checked=early;return}
    early=extra.checked;saveChoice('early',early?'1':'0')
   }
  }
  for(const [k] of options){
   const input=$('rfTip-'+k);
   if(!input)continue;
   input.checked=enabled[k];
   input.onchange=()=>{
    enabled[k]=input.checked;
    if(k==='break'){
     if(group)group.disabled=!input.checked;
     if(!input.checked)clearMotion()
    }
    saveChoice(k,enabled[k]?'1':'0')
   }
  }
 }
 // Count adjacent reliable fixes only. No coordinates or trip history are stored.
 const cap=120*60000,restAfter=15*60000;
 let movingMs=0,stoppedMs=0,previous=null;
 function interrupt(){previous=null;stoppedMs=0}
 function clearMotion(){movingMs=0;interrupt()}
 function end(){quietUntil=0;clearMotion();reset()}
 function measure(time,speed){
  if(!enabled.break||!drv.on){clearMotion();return}
  const dt=previous?time-previous.time:0;
  const moving=speed>=1.5,stopped=speed<=0.1;
  if(dt>0&&dt<10000&&previous.stopped&&stopped){
   stoppedMs+=dt;
   if(stoppedMs>=restAfter)movingMs=0
  }else stoppedMs=0;
  if(dt>0&&dt<10000&&previous.moving&&moving)movingMs=Math.min(cap,movingMs+dt);
  previous={time,moving,stopped}
 }
 let last=null,shown=null;
 const hide=()=>{const box=$('dvAdvice');if(box)box.hidden=true;shown=null};
 function reset(){interrupt();last=null;hide()}
 function accept(state,p,c,time,fix){
  const now=Date.now();
  if(
     !Number.isFinite(time)||time>now||now-time>=10000||!Number.isFinite(c.speed)||c.speed<0||
     !Number.isFinite(c.accuracy)||c.accuracy<=0||c.accuracy>25||document.hidden)return reset();
  if(fix?.off||fix?.weak)return reset();
  measure(time,c.speed);
  if(c.speed>0.1){last=null;hide();return}
  // The route tracker deliberately skips fixes less than two seconds apart.
  if(!fix)return;
  if(!Number.isFinite(fix.seconds)||fix.seconds<300)return reset();
  const same=last&&last.state===state&&time>=last.time&&time-last.time<10000&&hav(last.anchor,p)<=12;
  if(!same)hide();
  last={state,p,time,seconds:fix.seconds,since:same?last.since:time,anchor:same?last.anchor:p};
 }
 function pick(){
  const now=Date.now(),v=last;
  if(now<quietUntil||(!enabled.prayer&&!enabled.break)||!v||!drv.on||drv.mini||document.hidden||navigator.onLine===false||drv.over||drv.spd>0||
    drv.nc?.d<900||!$('dvTurn').hidden||v.state!==drv.guide||mode!=='car'||cur?.routes?.[cur.sel||0]!==v.state.route||
    now<v.time||now-v.time>=10000||v.time-v.since<5000||$('q').value.trim()||!$('res').hidden)return;
  const eta=v.time+v.seconds*1000;
  let prayer;
  try{if(enabled.prayer)prayer=prNext(v.p,now)}catch{}
  if(prayer?.n&&Number.isFinite(prayer.t)&&prayer.t>now&&prayer.t<=eta&&prayer.t-now<=1800000){
   return {key:'prayer:'+prayer.k,query:'مسجد على طريقي قبل الأذان',text:'أذان '+prayer.n+' خلال نحو '+Math.ceil((prayer.t-now)/60000)+' د · ابحث عن مسجد على الطريق'};
  }
  if(enabled.break&&movingMs>=Number(minutes)*60000)return {key:'break',query:'محطة وقود على طريقي',text:'نحو '+intervals.get(minutes)+' دقيقة أو أكثر من الحركة · ابحث عن محطة للاستراحة'};
  if(enabled.break&&early&&v.seconds>=7200&&stoppedMs<restAfter)return {key:'break',query:'محطة وقود على طريقي',text:'باقي ساعتان أو أكثر · ابحث عن محطة للتوقف'};
 }
 function paint(){
  const box=$('dvAdvice');if(!box)return;
  const tip=pick();
  if(!tip||last.state.dismissedTips?.has(tip.key))return hide();
  shown={...tip,state:last.state};
  const action=$('dvAdviceGo');
  if(action.textContent!==tip.text)action.textContent=tip.text;
  box.hidden=false;
 }
 function act(search){
  const tip=pick();
  if(!tip||!shown||shown.state!==last.state||tip.key!==shown.key)return hide();
  if(!search)quietUntil=Date.now()+900000;
  (last.state.dismissedTips??=new Set()).add(tip.key);
  hide();
  if(search){
   $('q').value=tip.query;
   $('dvMin').click();
   $('fSearch').requestSubmit()
  }
 }
 const go=$('dvAdviceGo'),skip=$('dvAdviceSkip');
 if(go&&skip){
  go.onclick=()=>act(true);skip.onclick=()=>act(false);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('pagehide',reset)
 }
 return {accept,paint,reset,settings,bind,end}
})();
function dvCardSync(){rfAdvice.paint();const has=typeof pts!=='undefined'&&pts.length>1,b=$('dvCard');if(b){b.hidden=!has;b.textContent='🗺️ مسار';b.setAttribute('aria-pressed',drv.card?'true':'false')}const on=drv.on&&has&&drv.card&&view==='measure',was=document.body.classList.contains('dvcard');document.body.classList.toggle('dvcard',on);
  // في الجوال: نبيّن المسافة والوقت أول ما تظهر البطاقة
  if(on&&!was&&innerWidth<=700)setTimeout(()=>{try{const c=$('card'),h=$('hint');if(c&&h)c.scrollTop+=h.getBoundingClientRect().top-c.getBoundingClientRect().top-90}catch(e){}},250)}
$('dvCard').onclick=e=>{e.stopPropagation();drv.card=!drv.card;LS.set('rafiq.dvcard',drv.card?'1':'0');if(drv.card&&view!=='measure'&&pts.length>1)setView('measure',false);dvCardSync()};
(function visiblePulse(draw,delay){
 let timer=null;
 function pause(){if(timer!==null)clearInterval(timer);timer=null}
 function sync(){
  if(document.hidden){pause();return}
  if(timer!==null)return;
  timer=setInterval(draw,delay);draw()
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',pause);
 window.addEventListener('pageshow',sync);
 if(!document.hidden)timer=setInterval(draw,delay)
})(dvCardSync,1000);
$('dvMute').onclick=()=>{drv.mute=!drv.mute;LS.set('rafiq.mute',drv.mute?'1':'0');if(drv.mute)try{speechSynthesis.cancel()}catch(e){};paint()};
$('dvMe').onclick=()=>{drv.follow=0;if(myPos)map.setView(myPos,16)};
$('dvNight').onclick=()=>themeSet(drv.night?'day':'night');
$('dvAdd').onclick=()=>{if(!myPos)return toast('ما تحدد موقعك للحين');const b=$('dvAdd');
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط مرة ثانية للتأكيد';setTimeout(()=>{b.dataset.sure='';b.textContent='📷 أضف كاميرا هنا'},4000);return}
  b.dataset.sure='';b.textContent='📷 أضف كاميرا هنا';const c={id:'m'+Date.now(),p:[+myPos[0].toFixed(6),+myPos[1].toFixed(6)],max:drv.limit||null,dir:drv.spd>8?Math.round(drv.head):null,mine:true};
  const a=myCams();a.push(c);LS.set('rafiq.mycams',JSON.stringify(a));drv.cams.push(c);drv.warned[c.id]=3;drawCams(drv.cams);toast('أضفت الكاميرا، وبنبهك عندها المرة الجاية');paint();shareCam(c)};


function cancelGuideRequest(state){
  if(!state?.pending)return;
  clearTimeout(state.pending.timer);
  state.pending.controller.abort();
  state.pending=null;
}
function resetGuide(){rfAdvice.reset();
  cancelGuideRequest(drv.guide);
  clearTimeout(drv.guide?.expiry);
  drv.guide=null;
  $('dvTurn').hidden=true;
  $('dvGuide').hidden=true;
}

function guideDrive(p,c,time){
  const r=mode==='car'&&cur.routes?.[cur.sel||0],el=$('dvGuide');
  if(!r?.dur||!r.dist||r.geo.length<2){if(drv.guide)resetGuide();return}
  if(drv.guide?.route!==r){
    resetGuide();
    drv.guide={route:r,track:RafiqGuide.tracker(r,hav),next:RafiqTurns.nextFor(r)};
  }
  const state=drv.guide,online=navigator.onLine!==false;
  const ready=!!state.started&&online&&!state.pending&&pts.length===2;
  const now=Date.now(),fix=state.track(p,c.accuracy,time,now,ready);
  rfAdvice.accept(state,p,c,time,fix);
  if(!fix)return;
  el.hidden=false;
  clearTimeout(state.expiry);
  $('dvTurn').hidden=true;
  if(!fix.off||!online)cancelGuideRequest(state);
  if(fix.weak){el.textContent='دقة الموقع منخفضة • التوجيه متوقف مؤقتًا';return}
  state.expiry=setTimeout(()=>{
    if(drv.guide!==state)return;
    cancelGuideRequest(state);
    $('dvTurn').hidden=true;
    el.textContent='بانتظار تحديث الموقع';
  },Math.max(0,10000-Math.max(0,now-time)));
  if(!fix.off){
    state.started=true;
    el.textContent='متبقي '+fmtD(fix.meters)+' · الوصول تقريبًا '+clock(now+fix.seconds*1000);
    const turn=c.accuracy<=25&&state.next(fix.meters,!drv.mute&&!globalThis.speechSynthesis?.speaking);
    if(turn){
      $('dvArrow').textContent=turn.arrow;
      $('dvAction').textContent=turn.label;
      $('dvStreet').textContent=turn.street;
      $('dvThen').textContent=turn.then;
      $('dvDistance').textContent=fmtD(turn.d);
      $('dvTurn').hidden=false;
      if(turn.voice)say(turn.voice);
    }else if(fix.announce&&c.accuracy<=25)say('اقتربت من وجهتك');
    return;
  }
  el.textContent=!state.started?'اقترب من المسار لبدء التوجيه':
    pts.length!==2?'خارج المسار • المحطات محفوظة':
    !online?'خارج المسار • بانتظار الاتصال':
    state.pending?'جارٍ حساب الطريق':'بعيد عن المسار';
  if(fix.retry)refreshDriveRoute(state,p,el);
}

async function refreshDriveRoute(state,p,el){
  const revision=tok,request=[p.slice(),pts[1].slice()];
  const job=state.pending={controller:new AbortController()};
  const current=()=>drv.on&&drv.guide===state&&state.pending===job&&revision===tok&&
    mode==='car'&&cur.routes?.[cur.sel||0]===state.route&&pts.length===2&&
    pts[1].every((v,i)=>v===request[1][i]);
  job.timer=setTimeout(()=>{
    if(current())el.textContent='انتهت مهلة الاتصال • احتفظنا بالمسار';
    if(state.pending===job)cancelGuideRequest(state);
  },12000);
  el.textContent='جارٍ حساب الطريق';
  say('ابتعدت عن المسار، جارٍ حساب طريق جديد');
  try{
    let routes=await ttRoutes(request,job.controller.signal);
    if(!current())return;
    if(!routes?.length)routes=await osrmCar(request,job.controller.signal);
    if(!current())return;
    routes=routes?.filter(r=>Number.isFinite(r?.dist)&&r.dist>0&&Number.isFinite(r.dur)&&r.dur>0&&
      Array.isArray(r.geo)&&r.geo.length>1&&r.geo.every(a=>Array.isArray(a)&&a.length===2&&
        a.every(Number.isFinite)&&Math.abs(a[0])<=90&&Math.abs(a[1])<=180));
    if(!routes?.length)throw Error();
    clearTimeout(job.timer);
    state.pending=null;
    pts=request;cur={line:lineLen(pts),routes,sel:0};drv.routeCams=null;
    drawMarks();S('sLine',fmtD(cur.line));
    await selRoute(0,++tok);
  }catch{
    if(current())el.textContent='تعذر تحديث الطريق • احتفظنا بالمسار';
  }finally{
    clearTimeout(job.timer);
    if(state.pending===job)state.pending=null;
  }
}
