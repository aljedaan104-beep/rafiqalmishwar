// رفيق المشوار: الجو — الطائرات حولك، أقرب المطارات، تنبيه الدرون قرب المطارات، وأجواء الطيران الخفيف
// للاستمتاع والمعرفة فقط، مو للملاحة الجوية. مصادر: adsb.lol (ODbL)، OurAirports (ملكية عامة)، Open-Meteo.
(()=>{
'use strict';
if(typeof VIEWS!=='object'||VIEWS.air)return;
const AIR={ap:null,apP:null,ac:[],acAt:0,acErr:'',acBusy:false,show:false,layer:null,iv:0,wx:null,wxKey:'',wxAt:0};
const NM=1852,FT=.3048;
const gps=()=>typeof myAcc==='number'&&typeof rfFixStamp==='number'&&Number.isFinite(myAcc)&&Number.isFinite(rfFixStamp)&&RafiqProviders.freshFix(myPos,myAcc,rfFixStamp);
const fr24Url=ll=>`https://www.flightradar24.com/${(+ll[0]).toFixed(2)},${(+ll[1]).toFixed(2)}/9`;
const spot=()=>gps()?myPos:(()=>{const c=map.getCenter();return[c.lat,c.lng]})();
async function airports(){
  if(AIR.ap)return AIR.ap;
  if(!AIR.apP){
    AIR.apError=false;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    AIR.apP=Promise.resolve().then(()=>fetch('data/airports-arab.json',{signal:controller.signal})).then(r=>{if(!r.ok)throw new Error('airports');return r.json()}).then(j=>{if(!Array.isArray(j?.a))throw new Error('airports');return AIR.ap=j.a.map(a=>({n:a[0],ar:a[1],iata:a[2],icao:a[3],ll:[a[4],a[5]],sz:a[6],cc:a[7],sch:a[8],city:a[9]}))}).catch(e=>{AIR.apError=true;throw e}).finally(()=>{clearTimeout(timer);AIR.apP=null});
  }
  return AIR.apP;
}
function airportStatus(){
  if(AIR.apError)return `<p class="fine" role="status">${navigator.onLine===false?'لا يوجد اتصال بالإنترنت.':'تعذّر تحميل المطارات.'}</p><button type="button" class="btn sm" id="airRetryAp">أعد المحاولة</button>`;
  if(!AIR.ap)return '<p class="fine" role="status">جاري تحميل المطارات…</p>';
  return AIR.ap.length?'':'<p class="fine" role="status">لا توجد بيانات مطارات متاحة.</p>';
}
const apName=a=>a.ar||a.n;
const SZ={3:'مطار دولي كبير',2:'مطار متوسط',1:'مطار صغير'};
function nearest(ll,n){
  if(n<=0)return [];
  const best=[];
  for(const a of AIR.ap||[]){
    const d=hav(ll,a.ll);
    if(best.length===n&&d>=best[n-1].d)continue;
    let lo=0,hi=best.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(best[mid].d<=d)lo=mid+1;else hi=mid}
    best.splice(lo,0,{a,d});if(best.length>n)best.pop();
  }
  return best;
}
// ===== الطائرات حولك =====
let generation=0,nextFetch=0,activeRequest=null;
function clearTraffic(){AIR.ac=[];AIR.acAt=0;AIR.acErr='';AIR.acCenter=null}
function trafficStale(){return !!AIR.acAt&&(!!AIR.acErr||Date.now()-AIR.acAt>30000)}
function trafficStatus(){return trafficStale()?`<p class="fine" role="status">⚠️ بيانات سابقة وليست لحظية · آخر استلام ${clock(AIR.acAt)}</p>`:''}
function retainTraffic(ll){return AIR.acAt&&AIR.acCenter&&Date.now()-AIR.acAt<=120000&&hav(ll,AIR.acCenter)<=20000}
async function loadPlanes(force){
  if(!AIR.show||AIR.acBusy||(!force&&Date.now()<nextFetch))return;
  const epoch=generation,ll=spot();AIR.acBusy=true;
  // عن طريق خادم رفيق أول (المتصفح ما يوصل للمصدر مباشرة غالباً)، وبعدها مباشرة كاحتياط
  const q=`lat=${ll[0].toFixed(3)}&lon=${ll[1].toFixed(3)}&dist=60`,tries=[signal=>RafiqConfig.workerFetch('/air?'+q,{signal,cache:'no-store'}),signal=>fetch(`https://api.adsb.lol/v2/lat/${ll[0].toFixed(3)}/lon/${ll[1].toFixed(3)}/dist/60`,{signal,cache:'no-store'})];
  try{let j=null;for(const [i,t] of tries.entries()){
    if(epoch!==generation)return;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
    try{
      activeRequest=controller;const r=await t(controller.signal);if(!r?.ok)continue;
      const x=await r.json();if(!Array.isArray(x?.ac))continue;
      const ac=x.ac.filter(a=>Number.isFinite(a?.lat)&&Math.abs(a.lat)<=90&&Number.isFinite(a.lon)&&Math.abs(a.lon)<=180);
      if(x.ac.length&&!ac.length)continue;
      j={ac,source:i?'adsb.lol':String(x.src||'').includes('+')?'adsb.lol و adsb.fi':x.src==='opendata.adsb.fi'?'adsb.fi':x.src==='api.adsb.lol'?'adsb.lol':'خادم رفيق'};break
    }catch(_){}finally{clearTimeout(timer);if(activeRequest===controller)activeRequest=null}
  }
  if(epoch!==generation)return;
  if(!j)throw new Error('air');
    AIR.source=j.source;AIR.ac=j.ac.map(a=>({id:a.hex,cs:String(a.flight||'').trim(),reg:a.r||'',type:a.t||'',ll:[a.lat,a.lon],alt:a.alt_baro==='ground'?0:(+a.alt_baro||+a.alt_geom||0),gs:+a.gs||0,trk:+a.track||0,gnd:a.alt_baro==='ground',vr:Number.isFinite(+a.baro_rate)&&a.baro_rate!=null?+a.baro_rate:(Number.isFinite(+a.geom_rate)&&a.geom_rate!=null?+a.geom_rate:null),sq:String(a.squawk||''),em:a.emergency&&a.emergency!=='none'?String(a.emergency):'',cat:String(a.category||''),mil:!!((+a.dbFlags||0)&1)}))
      .map(a=>({...a,d:hav(ll,a.ll)})).sort((x,y)=>x.d-y.d);AIR.acErr='';AIR.acAt=Date.now();AIR.acCenter=ll.slice()}
  catch(e){if(epoch!==generation)return;if(!retainTraffic(ll))clearTraffic();AIR.acErr='تعذّر تحديث الطائرات. بنحاول تلقائيًا خلال ١٥ ثانية ما دامت الخريطة مفتوحة.'}
  if(epoch!==generation)return;
  nextFetch=Date.now()+12000;AIR.acBusy=false;if(!trafficStale())selTick();drawPlanes();if(view==='air'||view==='plane')render()}
const PLANE='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2c.8 0 1.4.7 1.4 1.5V9l7.6 4.4v2L13.4 13v4.6l2.3 1.7V21L12 20l-3.7 1v-1.7l2.3-1.7V13L3 15.4v-2L10.6 9V3.5C10.6 2.7 11.2 2 12 2z" fill="#1d4f91" stroke="#fff" stroke-width="1.2"/></svg>';
let airportLayer=null,airportSignature=null;
function drawPlanes(){if(!AIR.show){if(AIR.layer){map.removeLayer(AIR.layer);AIR.layer=null}if(airportLayer){map.removeLayer(airportLayer);airportLayer=null}airportSignature=null;return}
  if(!AIR.layer)AIR.layer=L.layerGroup().addTo(map);AIR.layer.clearLayers();
  const tr=AIR.sel&&AIR.trail[AIR.sel];if(tr&&tr.length>1)L.polyline(tr,{color:'#d4a017',weight:3,opacity:.9,dashArray:'6 6',interactive:false}).addTo(AIR.layer);
  for(const a of AIR.ac.slice(0,80))L.marker(a.ll,{icon:L.divIcon({className:'',html:`<div class="airmk${a.id===AIR.sel?' sel':''}${emg(a)?' emg':''}" style="transform:rotate(${Math.round(a.trk)}deg)">${PLANE}${trafficStale()?'<span style="position:absolute;top:0;right:0;color:#b45309;background:white;border-radius:50%">!</span>':''}</div>`,iconSize:[24,24],iconAnchor:[12,12]}),opacity:trafficStale()?.55:1,zIndexOffset:a.id===AIR.sel?700:650,title:(trafficStale()?'بيانات سابقة · ':'')+(a.cs||a.reg||a.id)}).on('click',()=>openPlane(a.id))
    .bindTooltip(`${esc(a.cs||a.reg||'طائرة')}${a.type?' · '+esc(a.type):''}<br>${trafficStale()?'بيانات سابقة · آخر استلام '+clock(AIR.acAt)+'<br>':''}${a.gnd?'على الأرض':'ارتفاع '+Math.round(a.alt*FT).toLocaleString('en')+' م'}`,{direction:'top'}).addTo(AIR.layer);
  const airportsVisible=nearest(spot(),40).filter(x=>x.a.sz>=2&&x.d<250000);
  const signature=JSON.stringify(airportsVisible.map(({a})=>[a.ll,apName(a),a.iata]));
  if(signature===airportSignature)return;
  if(!airportLayer)airportLayer=L.layerGroup().addTo(map);else airportLayer.clearLayers();
  for(const {a} of airportsVisible)L.marker(a.ll,{icon:L.divIcon({className:'',html:'<div class="apmk">🛫</div>',iconSize:[26,26],iconAnchor:[13,13]}),zIndexOffset:640,title:apName(a)}).bindTooltip(esc(apName(a))+(a.iata?' ('+a.iata+')':''),{direction:'top'}).addTo(airportLayer);
  airportSignature=signature;
}
const driving=()=>{try{return !!window.__drvRef?.().on}catch(e){return false}};
function stopPolling(){clearInterval(AIR.iv);AIR.iv=0;generation++;activeRequest?.abort();activeRequest=null;AIR.acBusy=false}
function startPolling(){if(!AIR.show||document.hidden||AIR.iv)return;AIR.iv=setInterval(()=>{if(!document.hidden&&!driving())loadPlanes()},15000)}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopPolling();return}
  if(!AIR.show)return;
  if(AIR.acAt){if(!retainTraffic(spot()))clearTraffic();drawPlanes()}
  startPolling();if(!driving())loadPlanes();if(view==='air')render()
});
window.addEventListener?.('online',()=>{if(AIR.show&&!document.hidden&&!driving())loadPlanes(true)});
function setShow(on){stopPolling();clearTraffic();AIR.show=on;if(on&&!document.hidden){startPolling();loadPlanes(true)}drawPlanes();
  // الزر يولّع بس لما المستخدم شغّلها، مو أثناء التعريف أول الفتح
  const b=document.getElementById('fAir');if(b&&b.setAttribute)b.setAttribute('aria-pressed',on&&!AIR.intro?'true':'false')}
// زر ✈️ جنب الطبقات: ضغطة تشغّل الطائرات وتطفيها (ويتذكّرها)، وضغطة مطوّلة تفتح المطارات والدرون والأجواء.
// عند كل فتح للتطبيق تطلع الطائرات 5 ثواني كتعريف «رفيق معك في البر والبحر والجو» وبعدها تختفي
(()=>{const fabs=typeof document.querySelector==='function'&&document.querySelector('.fabs');if(!fabs||document.getElementById('fAir'))return;
  const b=document.createElement('button');b.type='button';b.className='fab glass';b.id='fAir';b.setAttribute('aria-pressed','false');
  b.setAttribute('aria-label','الطائرات حولك');b.title='الطائرات حولك · اضغط مطوّل للمطارات والدرون والأجواء';
  b.innerHTML='<svg class="i"><use href="#i-plane"/></svg>';fabs.appendChild(b);
  let held=0,long=false,intro=0;
  const stopIntro=()=>{clearTimeout(intro);intro=0};
  b.addEventListener('pointerdown',()=>{long=false;clearTimeout(held);held=setTimeout(()=>{long=true;stopIntro();if(navigator.vibrate)navigator.vibrate(15);setView('air',true)},550)});
  for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>clearTimeout(held));
  b.addEventListener('contextmenu',e=>{e.preventDefault()});
  b.addEventListener('click',()=>{if(long){long=false;return}stopIntro();const on=!AIR.show||AIR.intro;AIR.intro=false;setShow(on);LS.set('rafiq.airOn',on?'1':'0');
    toast(on?'✈️ الطائرات ظاهرة. اضغط مطوّل على الزر للمطارات والدرون والأجواء':'أخفينا الطائرات',on?4500:2000)});
  setTimeout(()=>{if(AIR.show)return;
    if(LS.get('rafiq.airOn','')==='1'){setShow(true);return}
    AIR.intro=true;setShow(true);toast('✈️ رفيق معك في البر والبحر والجو. اضغط الطيارة جنب الطبقات تشوف الطائرات',5000);
    const t0=Date.now(),wait=()=>{if(!AIR.intro)return;if(!AIR.acAt&&!AIR.acErr&&Date.now()-t0<8000){intro=setTimeout(wait,300);return}
      intro=setTimeout(()=>{if(AIR.intro){AIR.intro=false;setShow(false)}},5000)};wait()},3500);
})();
// ===== أجواء الطيران الخفيف =====
const WXV='wind_speed_10m,wind_direction_10m,wind_gusts_10m,wind_speed_80m,wind_speed_120m,wind_speed_180m,wind_direction_120m,wind_speed_850hPa,temperature_2m,dew_point_2m,cloud_cover_low,visibility';
const wxKey=ll=>ll.map(v=>v.toFixed(2)).join(',');
let wxSeq=0;
async function loadWx(){const ll=spot(),k=wxKey(ll);
  if(AIR.wxKey===k&&(AIR.wxBusy||Date.now()-AIR.wxAt<(AIR.wx?1200000:60000)))return;
  const seq=++wxSeq;AIR.wxBusy=true;AIR.wx=null;AIR.wxError=false;
  AIR.wxKey=k;AIR.wxAt=Date.now();
  try{const j=await wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${ll[0].toFixed(3)}&longitude=${ll[1].toFixed(3)}&hourly=${WXV}&timeformat=unixtime&timezone=auto&forecast_hours=6`);
    if(seq!==wxSeq)return;const h=j&&j.hourly;if(!h||!Array.isArray(h.time)||!h.time.length)throw 0;const now=Date.now()/1e3;let i=h.time.findIndex(t=>t>now-1800);if(i<0)i=0;
    const g=k=>Array.isArray(h[k])&&h[k][i]!=null?+h[k][i]:null;AIR.wx={at:h.time[i]*1e3,w10:g('wind_speed_10m'),d10:g('wind_direction_10m'),gu:g('wind_gusts_10m'),w80:g('wind_speed_80m'),w120:g('wind_speed_120m'),d120:g('wind_direction_120m'),w180:g('wind_speed_180m'),w1500:g('wind_speed_850hPa'),t:g('temperature_2m'),td:g('dew_point_2m'),low:g('cloud_cover_low'),vis:g('visibility')}}
  catch(_){if(seq!==wxSeq)return;AIR.wx=null;AIR.wxError=true}
  AIR.wxBusy=false;AIR.wxAt=Date.now();
  if(view==='air')render()}
function droneRate(w){const x=w&&(w.w120??w.w80??w.w10),gu=w&&w.gu;if(x==null)return null;const m=Math.max(x,gu?gu*.8:0);
  return m<20?['مؤشر الرياح منخفض · لا يحدد صلاحية الطيران','ok']:m<35?['متوسط: الدرون الصغير يتعب، انتبه','warn']:['رياح قوية: ما يُنصح بالطيران','bad']}
// ===== الشاشة =====
// ===== بطاقة الطائرة: تضغط على أي طائرة وتطلع معلوماتها =====
// الشركة من أول 3 حروف في رمز النداء (ICAO). المسار من خادم رفيق (adsb.lol routeset). ADS-B ما يرسل المواعيد ولا البوابات
const AL={SVA:'الخطوط السعودية',FAD:'طيران أديل',KNE:'طيران ناس',RSI:'طيران الرياض',UAE:'طيران الإمارات',ETD:'الاتحاد للطيران',QTR:'الخطوط القطرية',GFA:'طيران الخليج',KAC:'الخطوط الكويتية',JZR:'طيران الجزيرة',OMA:'الطيران العُماني',OMS:'طيران السلام',FDB:'فلاي دبي',ABY:'العربية للطيران',RJA:'الملكية الأردنية',MEA:'طيران الشرق الأوسط',MSR:'مصر للطيران',RAM:'الخطوط الملكية المغربية',DAH:'الخطوط الجوية الجزائرية',TAR:'الخطوط التونسية',IAW:'الخطوط الجوية العراقية',SYR:'السورية للطيران',IYE:'اليمنية',SUD:'الخطوط السودانية',LAA:'الخطوط الليبية',NAS:'ناس للطيران',SVS:'الخطوط السعودية الخاصة',THY:'الخطوط التركية',PGT:'طيران بيغاسوس',BAW:'الخطوط البريطانية',AFR:'الخطوط الفرنسية',DLH:'لوفتهانزا',KLM:'الخطوط الملكية الهولندية',SWR:'السويسرية',AUA:'النمساوية',ITY:'إيتا الإيطالية',IBE:'إيبيريا',AIC:'طيران الهند',IGO:'إنديغو',AXB:'طيران الهند إكسبريس',PIA:'الخطوط الباكستانية',ALK:'سريلانكا للطيران',BBC:'بيمان بنغلاديش',SIA:'الخطوط السنغافورية',MAS:'الخطوط الماليزية',GIA:'غارودا الإندونيسية',CPA:'كاثاي باسيفيك',CCA:'طيران الصين',CES:'الصينية الشرقية',CSN:'الصينية الجنوبية',KAL:'الكورية',JAL:'اليابانية',ANA:'أول نيبون',ETH:'الإثيوبية',KQA:'الكينية',SAA:'جنوب أفريقيا',ACA:'طيران كندا',AAL:'الأمريكية',UAL:'يونايتد',DAL:'دلتا',AFL:'أيروفلوت',IRA:'إيران إير',UZB:'الخطوط الأوزبكية',PAL:'الخطوط الفلبينية',THA:'الخطوط التايلندية',VIR:'فيرجن أتلانتك',FDX:'فيديكس للشحن',UPS:'يو بي إس للشحن',GTI:'أطلس للشحن',CLX:'كارجولوكس للشحن',RSAF:'القوات الجوية الملكية السعودية'};
const TY={A319:'إيرباص A319',A320:'إيرباص A320',A20N:'إيرباص A320neo',A321:'إيرباص A321',A21N:'إيرباص A321neo',A332:'إيرباص A330-200',A333:'إيرباص A330-300',A339:'إيرباص A330-900neo',A343:'إيرباص A340-300',A346:'إيرباص A340-600',A359:'إيرباص A350-900',A35K:'إيرباص A350-1000',A388:'إيرباص A380',B737:'بوينغ 737-700',B738:'بوينغ 737-800',B739:'بوينغ 737-900',B38M:'بوينغ 737 MAX 8',B39M:'بوينغ 737 MAX 9',B744:'بوينغ 747-400',B748:'بوينغ 747-8',B752:'بوينغ 757-200',B763:'بوينغ 767-300',B772:'بوينغ 777-200',B77L:'بوينغ 777-200LR',B77W:'بوينغ 777-300ER',B778:'بوينغ 777-8',B779:'بوينغ 777-9',B788:'بوينغ 787-8 دريملاينر',B789:'بوينغ 787-9 دريملاينر',B78X:'بوينغ 787-10 دريملاينر',E170:'إمبراير 170',E190:'إمبراير 190',E195:'إمبراير 195',E290:'إمبراير E190-E2',E295:'إمبراير E195-E2',AT72:'إيه تي آر 72',AT76:'إيه تي آر 72-600',DH8D:'داش 8 Q400',CRJ9:'بومباردييه CRJ900',BCS3:'إيرباص A220-300',C130:'لوكهيد C-130 هيركوليز',C30J:'لوكهيد C-130J',C17:'بوينغ C-17',A400:'إيرباص A400M',K35R:'بوينغ KC-135',A330:'إيرباص A330',MRTT:'إيرباص A330 MRTT',GLF6:'غلف ستريم G650',GLF5:'غلف ستريم G550',GL7T:'بومباردييه غلوبال 7500',GLEX:'بومباردييه غلوبال إكسبريس',CL60:'بومباردييه تشالنجر',C68A:'سيسنا لاتيتيود',PC12:'بيلاتوس PC-12',B350:'كينغ إير 350',BE20:'كينغ إير 200',C172:'سيسنا 172',C208:'سيسنا كرافان',A139:'مروحية AW139',S76:'مروحية S-76',EC35:'مروحية H135',H60:'مروحية بلاك هوك',AS65:'مروحية دوفان'};
const emg=a=>!!(a.em||a.sq==='7700'||a.sq==='7600'||a.sq==='7500');
const EMG={'7700':'طوارئ عامة','7600':'عطل في الاتصال اللاسلكي','7500':'تدخل غير مشروع'};
AIR.sel='';AIR.follow=false;AIR.trail=Object.create(null);AIR.routes=Object.create(null);
const ROUTE_LIMIT=64;
function trimRoutes(){const keys=Object.keys(AIR.routes);for(const k of keys){if(Object.keys(AIR.routes).length<=ROUTE_LIMIT)break;if(!AIR.routes[k].busy)delete AIR.routes[k]}}
function selTick(){const a=AIR.sel&&AIR.ac.find(x=>x.id===AIR.sel);if(!a)return;const t=AIR.trail[a.id]||(AIR.trail[a.id]=[]),last=t[t.length-1];
  if(!last||last[0]!==a.ll[0]||last[1]!==a.ll[1])t.push(a.ll);if(t.length>240)t.shift();if(AIR.follow)map.panTo(a.ll,{animate:true})}
async function planeRoute(a){const cs=(a.cs||'').toUpperCase();if(!/^[A-Z0-9]{3,8}$/.test(cs)||AIR.routes[cs])return;trimRoutes();if(Object.keys(AIR.routes).length>=ROUTE_LIMIT){const old=Object.keys(AIR.routes).find(k=>!AIR.routes[k].busy);if(!old)return;delete AIR.routes[old]}AIR.routes[cs]={busy:true};
  try{const r=await RafiqConfig.workerFetch(`/airroute?cs=${encodeURIComponent(cs)}&lat=${a.ll[0].toFixed(3)}&lon=${a.ll[1].toFixed(3)}`,{cache:'no-store'});
    AIR.routes[cs]=r.ok?await r.json():{err:1}}catch(e){AIR.routes[cs]={err:1}}if(view==='plane')render()}
function openPlane(id){const a=AIR.ac.find(x=>x.id===id);if(!a)return;if(AIR.sel!==id){AIR.sel=id;AIR.follow=false;AIR.trail=Object.create(null);AIR.trail[id]=[a.ll]}
  if(AIR.intro){AIR.intro=false}airports().then(()=>{if(view==='plane')render()}).catch(()=>{});planeRoute(a);drawPlanes();setView('plane',true)}
const apAr=x=>{const m=x&&AIR.ap&&AIR.ap.find(p=>p.icao===x.icao);return m?(m.ar||m.city||m.n):(x.city||x.name||x.icao)};
VIEWS.plane={
html(){const a=AIR.ac.find(x=>x.id===AIR.sel),ll=spot();
  if(!a)return`<div class="v plv"><div class="thead"><div class="ttl2">✈️ الطائرة</div><button class="ib" id="plX" aria-label="إغلاق">${ico('x')}</button></div><p class="empty">الطائرة طلعت من التغطية أو من محيط الخريطة. افتح الطائرات واختر طائرة ثانية.</p></div>`;
  const pre=(a.cs.match(/^[A-Z]{3}(?=\d)/)||[])[0]||'',al=AL[pre]||'',r=AIR.routes[a.cs.toUpperCase()],rt=r&&Array.isArray(r.route)&&r.route.length>=2?r.route:null,
    ft=Math.round(a.alt),m=Math.round(a.alt*FT),kmh=Math.round(a.gs*1.852),vr=a.vr,
    vtxt=a.gnd?'على الأرض':vr==null?'—':vr>300?`↗ صاعدة ${Math.round(vr).toLocaleString('en')} قدم/دقيقة`:vr<-300?`↘ نازلة ${Math.round(-vr).toLocaleString('en')} قدم/دقيقة`:'→ مستوية',
    dest=rt&&rt[rt.length-1],dd=dest&&Number.isFinite(dest.lat)?hav(a.ll,[dest.lat,dest.lon]):null,eta=dd&&a.gs>80&&!a.gnd?Math.round(dd/(a.gs*0.5144)/60):null;
  const row=(k,v)=>v?`<div class="ex"><span>${k}</span><b class="num">${v}</b></div>`:'';
  return`<div class="v plv">
  <div class="thead"><div class="ttl2">✈️ ${esc(a.cs||a.reg||'طائرة')}</div><button class="ib" id="plX" aria-label="إغلاق">${ico('x')}</button></div>
  ${trafficStatus()}
  ${emg(a)?`<div class="seast bad">🚨 ${a.sq&&EMG[a.sq]?'الطائرة تبث رمز '+esc(a.sq)+': '+EMG[a.sq]:'الطائرة تبث حالة طوارئ'}</div>`:''}
  <p class="sub"><b>${al?esc(al):a.mil?'طائرة عسكرية':'شركة غير معروفة'}</b>${r&&r.number&&al?' · رحلة '+esc(r.number):''}${a.mil&&al?' · عسكرية':''}</p>
  ${rt?`<div class="plroute"><div><b>${esc(apAr(rt[0]))}</b><small class="num">${esc(rt[0].iata||rt[0].icao)}</small></div><span aria-hidden="true">←</span><div><b>${esc(apAr(dest))}</b><small class="num">${esc(dest.iata||dest.icao)}</small></div></div>
    ${rt.length>2?`<p class="fine">مروراً بـ ${rt.slice(1,-1).map(x=>esc(apAr(x))).join('، ')}</p>`:''}${r.plausible?'':'<p class="fine">⚠️ المسار تقديري وممكن ما يطابق رحلة اليوم.</p>'}`
   :r&&r.busy?'<p class="fine">جاري جلب المسار…</p>':a.cs?'<p class="fine">المسار غير معروف لهذي الرحلة.</p>':''}
  ${row('الطائرة',esc(TY[a.type]||a.type||'').replace(/([0-9A-Z][0-9A-Za-z\- ]*[0-9A-Za-z])/,'\u2066$1\u2069')+(a.cat==='A7'&&!TY[a.type]?' (مروحية)':''))}
  ${row('التسجيل',esc(a.reg))}
  ${row('الارتفاع',a.gnd?'على الأرض':`${m.toLocaleString('en')} م · ${ft.toLocaleString('en')} قدم`)}
  ${row('السرعة',kmh?`${kmh.toLocaleString('en')} كم/س · ${Math.round(a.gs)} عقدة`:'')}
  ${row('الحالة',vtxt)}
  ${row('الاتجاه',a.gnd?'':`${dir8(a.trk)} (${Math.round(a.trk)}°)`)}
  ${row('تبعد عنك',fmtD(hav(ll,a.ll)))}
  ${dd!=null?row('باقي للوجهة',fmtD(dd)+(eta!=null?` · تقريباً ${eta<60?eta+' دقيقة':Math.floor(eta/60)+' س '+(eta%60)+' د'}`:'')):''}
  ${row('رمز المرسل',esc(a.sq))}
  <div class="grid2"><button class="btn ${AIR.follow?'':'pri'}" type="button" id="plFollow">${AIR.follow?'وقّف التتبّع':'📍 تتبّع الطائرة'}</button>
  ${a.reg?`<a class="btn" href="https://www.planespotters.net/search?q=${encodeURIComponent(a.reg)}" target="_blank" rel="noopener">📷 صور الطائرة</a>`:''}</div>
  <p class="fine">آخر تحديث ${clock(AIR.acAt)}. البيانات من ${esc(AIR.source||'adsb.lol')}، والمسارات من adsb.lol (ODbL) أو adsbdb. مواعيد الإقلاع والوصول والتأخير ما تنبث من الطائرة فما نعرضها. للمتعة والمعرفة فقط.</p>
  </div>`},
bind(){const $=id=>document.getElementById(id);
  $('plX').onclick=()=>{AIR.sel='';AIR.follow=false;drawPlanes();goBack()};
  if($('plFollow'))$('plFollow').onclick=()=>{AIR.follow=!AIR.follow;const a=AIR.ac.find(x=>x.id===AIR.sel);if(AIR.follow&&a)map.setView(a.ll,Math.max(map.getZoom(),9));render()};
  if(!AIR.show){setShow(true)}}
};
VIEWS.air={
html(){const ll=spot(),here=gps()?'من موقعك':'من وسط الخريطة',ap=AIR.ap?nearest(ll,5):[],near=ap[0],w=AIR.wxKey===wxKey(ll)?AIR.wx:null,rate=droneRate(w);
  const close=near&&near.d<(near.a.sz>=2?10000:5000);
  return`<div class="v airv">
  <div class="thead"><div class="ttl2">✈️ الجو</div><button class="ib" id="airX" aria-label="إغلاق">${ico('x')}</button></div>
  <p class="sub">للمتعة والمعرفة، مو للملاحة الجوية. المسافات ${here}.${gps()?"":" موقع الجهاز غير متاح أو غير دقيق حاليًا."}</p>
  <h3>✈️ الطائرات حولك</h3>
  <button class="btn ${AIR.show?'':'pri'}" type="button" id="airShow">${AIR.show?'أخفِ الطائرات والمطارات من الخريطة':'اعرض الطائرات والمطارات على الخريطة'}</button>
  ${trafficStatus()}
  ${AIR.acErr?`<p class="empty" role="status">${AIR.acErr}</p>`:''}
  ${!AIR.acAt?`<p class="fine">${AIR.acBusy?'جاري التحميل…':'اضغط الزر عشان تشوف الطائرات خلال 110 كم تقريباً.'}</p>`
   :AIR.ac.length?AIR.ac.slice(0,8).map(a=>`<div class="ex airrow" role="button" tabindex="0" data-pl="${esc(a.id)}"><span><b>${esc(a.cs||a.reg||'طائرة')}</b><small>${a.type?esc(a.type)+' · ':''}${a.gnd?'على الأرض':'ارتفاع '+Math.round(a.alt*FT).toLocaleString('en')+' م · '+Math.round(a.gs*1.852)+' كم/س'}</small></span><b class="num">${fmtD(a.d)}</b></div>`).join('')+`<p class="fine">آخر استلام ${clock(AIR.acAt)} · ${AIR.ac.length} طائرة · المصدر ${AIR.source}</p>`
   :`<p class="fine">${trafficStale()?'لم تظهر طائرات في آخر استلام.':'ما فيه طائرات ظاهرة حولك الحين، أو التغطية ضعيفة هنا.'}</p>`}
  <a class="btn ghost" id="airFr24" href="${fr24Url(ll)}" target="_blank" rel="noopener">كل الطائرات في Flightradar24</a>
  <p class="fine">يفتح تطبيقهم إن كان عندك، أو موقعهم، على نفس المكان. تغطيتهم أوسع في المنطقة.</p>
  <h3>🛫 أقرب المطارات</h3>
  ${!AIR.ap?.length?airportStatus():ap.map((x,i)=>`<div class="ex"><span><b>${esc(apName(x.a))}${x.a.iata?' <small class="num">'+esc(x.a.iata)+'</small>':''}</b><small>${SZ[x.a.sz]||''}${x.a.city?' · '+esc(x.a.city):''}${x.a.sch?' · رحلات منتظمة':''}</small></span><span class="airgo"><b class="num">${fmtD(x.d)}</b><button type="button" class="btn sm" data-ap="${AIR.ap.indexOf(x.a)}">توجّه</button></span></div>`).join('')}
  <h3>🛸 الدرون</h3>
  ${near?`<div class="seast ${close?'bad':''}">${close?`⛔ ${gps()?"أنت":"وسط الخريطة"} قريب من ${esc(apName(near.a))} (${fmtD(near.d)}). الطيران قرب المطارات خطر ويحتاج تصريح خاص.`:`أقرب مطار يبعد ${fmtD(near.d)}.`}</div>`:''}
  <p class="sub">حسب الهيئة العامة للطيران المدني: سجّل الدرون واطلع تصريح التشغيل من منصتها قبل ما تطيّر. الهواة يطيّرون في نوادي الطيران المرخصة، والطيران فوق البيوت والأحياء ممنوع بدون تصريح.</p>
  <h3>🌬️ أجواء الطيران الخفيف</h3>
  ${!w?(AIR.wxError&&AIR.wxKey===wxKey(ll)?'<button class="btn sm" id="airRetryWx">تعذّر تحميل الأجواء · أعد المحاولة</button>':'<p class="fine">جاري تحميل الأجواء…</p>'):`${rate?`<div class="seast ${rate[1]}">${rate[0]}</div>`:''}
  <table class="airt"><tbody>
  ${[['قرب الأرض (10 م)',w.w10],['80 م',w.w80],['120 م (حد الدرون عادة)',w.w120],['180 م',w.w180],['1.5 كم تقريباً',w.w1500]].filter(r=>r[1]!=null).map(r=>`<tr><td>${r[0]}</td><td class="num">${wsp(r[1])}</td></tr>`).join('')}
  ${w.gu!=null?`<tr><td>الهبّات</td><td class="num">${wsp(w.gu)}</td></tr>`:''}
  ${w.t!=null&&w.td!=null?`<tr><td>قاعدة السحب التقديرية</td><td class="num">${Math.max(0,Math.round((w.t-w.td)*125/50)*50).toLocaleString('en')} م</td></tr>`:''}
  ${w.low!=null?`<tr><td>غيوم منخفضة</td><td class="num">${Math.round(w.low)}%</td></tr>`:''}
  ${w.vis!=null?`<tr><td>مدى الرؤية</td><td class="num">${w.vis>=10000?'+10 كم':fmtD(w.vis)}</td></tr>`:''}
  </tbody></table>
  <p class="fine">توقعات Open-Meteo للساعة الجاية${w.d120!=null?'، والريح على 120 م جاية من '+dir8(w.d120):''}. قاعدة السحب تقدير من الحرارة ونقطة الندى.</p>`}
  <p class="fine">بيانات المطارات من OurAirports، والطائرات من adsb.lol (ODbL) أو adsb.fi.</p>
  </div>`},
bind(){const $=id=>document.getElementById(id);
  $('airX').onclick=goBack;
  if($('airRetryWx'))$('airRetryWx').onclick=()=>{AIR.wxKey='';loadWx();render()};
  $('airShow').onclick=()=>{const on=!AIR.show||AIR.intro;AIR.intro=false;setShow(on);LS.set('rafiq.airOn',on?'1':'0');if(AIR.show&&!map.getBounds().contains(spot()))map.setView(spot(),9);render()};
  document.querySelectorAll('.airv [data-ap]').forEach(b=>b.onclick=()=>{const a=AIR.ap?.[+b.dataset.ap];if(!a)return;const nm=apName(a);gps()?routeTo(myPos,a.ll,nm):bsTarget(a.ll,nm,'pt')});
  const requestAp=()=>airports().then(()=>{if(view==='air')render()}).catch(()=>{if(view==='air')render()});
  if($('airRetryAp'))$('airRetryAp').onclick=()=>{requestAp();render()};
  if(!AIR.ap&&!AIR.apP&&!AIR.apError)requestAp();
  document.querySelectorAll('.airv [data-pl]').forEach(b=>{
    b.onclick=()=>openPlane(b.dataset.pl);
    b.onkeydown=e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(!e.repeat)b.click()};
  });
  loadWx();if(AIR.show)loadPlanes()}
};
window.rafiqAir={state:()=>AIR,airports,nearest,setShow};
})();
