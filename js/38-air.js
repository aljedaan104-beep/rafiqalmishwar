// رفيق المشوار: الجو — الطائرات حولك، أقرب المطارات، تنبيه الدرون قرب المطارات، وأجواء الطيران الخفيف
// للاستمتاع والمعرفة فقط، مو للملاحة الجوية. مصادر: adsb.lol (ODbL)، OurAirports (ملكية عامة)، Open-Meteo.
(()=>{
'use strict';
if(typeof VIEWS!=='object'||VIEWS.air)return;
const AIR={ap:null,apP:null,ac:[],acAt:0,acErr:'',acBusy:false,show:false,layer:null,iv:0,wx:null,wxKey:'',wxAt:0};
const NM=1852,FT=.3048;
const gps=()=>typeof myAcc==='number'&&typeof rfFixStamp==='number'&&Number.isFinite(myAcc)&&Number.isFinite(rfFixStamp)&&RafiqProviders.freshFix(myPos,myAcc,rfFixStamp);
const spot=()=>gps()?myPos:(()=>{const c=map.getCenter();return[c.lat,c.lng]})();
async function airports(){if(AIR.ap)return AIR.ap;if(!AIR.apP)AIR.apP=fetch('data/airports-arab.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>AIR.ap=(j.a||[]).map(a=>({n:a[0],ar:a[1],iata:a[2],icao:a[3],ll:[a[4],a[5]],sz:a[6],cc:a[7],sch:a[8],city:a[9]}))).catch(e=>{AIR.apP=null;throw e});return AIR.apP}
const apName=a=>a.ar||a.n;
const SZ={3:'مطار دولي كبير',2:'مطار متوسط',1:'مطار صغير'};
function nearest(ll,n){return(AIR.ap||[]).map(a=>({a,d:hav(ll,a.ll)})).sort((x,y)=>x.d-y.d).slice(0,n)}
// ===== الطائرات حولك =====
let generation=0,nextFetch=0,activeRequest=null;
function clearTraffic(){AIR.ac=[];AIR.acAt=0;AIR.acErr=''}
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
      j={ac,source:i?'adsb.lol':x.src==='opendata.adsb.fi'?'adsb.fi':x.src==='api.adsb.lol'?'adsb.lol':'خادم رفيق'};break
    }catch(_){}finally{clearTimeout(timer);if(activeRequest===controller)activeRequest=null}
  }
  if(epoch!==generation)return;
  if(!j)throw new Error('air');
    AIR.source=j.source;AIR.ac=j.ac.map(a=>({id:a.hex,cs:String(a.flight||'').trim(),reg:a.r||'',type:a.t||'',ll:[a.lat,a.lon],alt:a.alt_baro==='ground'?0:(+a.alt_baro||+a.alt_geom||0),gs:+a.gs||0,trk:+a.track||0,gnd:a.alt_baro==='ground'}))
      .map(a=>({...a,d:hav(ll,a.ll)})).sort((x,y)=>x.d-y.d);AIR.acErr='';AIR.acAt=Date.now()}
  catch(e){clearTraffic();AIR.acErr='تعذّر تحديث الطائرات. بنحاول تلقائيًا خلال ١٥ ثانية ما دامت الخريطة مفتوحة.'}
  nextFetch=Date.now()+12000;AIR.acBusy=false;drawPlanes();if(view==='air')render()}
const PLANE='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2c.8 0 1.4.7 1.4 1.5V9l7.6 4.4v2L13.4 13v4.6l2.3 1.7V21L12 20l-3.7 1v-1.7l2.3-1.7V13L3 15.4v-2L10.6 9V3.5C10.6 2.7 11.2 2 12 2z" fill="#1d4f91" stroke="#fff" stroke-width="1.2"/></svg>';
function drawPlanes(){if(!AIR.show){if(AIR.layer){map.removeLayer(AIR.layer);AIR.layer=null}return}
  if(!AIR.layer)AIR.layer=L.layerGroup().addTo(map);AIR.layer.clearLayers();
  for(const a of AIR.ac.slice(0,80))L.marker(a.ll,{icon:L.divIcon({className:'',html:`<div class="airmk" style="transform:rotate(${Math.round(a.trk)}deg)">${PLANE}</div>`,iconSize:[24,24],iconAnchor:[12,12]}),zIndexOffset:650,title:a.cs||a.reg||a.id})
    .bindTooltip(`${esc(a.cs||a.reg||'طائرة')}${a.type?' · '+esc(a.type):''}<br>${a.gnd?'على الأرض':'ارتفاع '+Math.round(a.alt*FT).toLocaleString('en')+' م'}`,{direction:'top'}).addTo(AIR.layer);
  for(const x of nearest(spot(),40).filter(x=>x.a.sz>=2&&x.d<250000))L.marker(x.a.ll,{icon:L.divIcon({className:'',html:'<div class="apmk">🛫</div>',iconSize:[26,26],iconAnchor:[13,13]}),zIndexOffset:640,title:apName(x.a)}).bindTooltip(esc(apName(x.a))+(x.a.iata?' ('+x.a.iata+')':''),{direction:'top'}).addTo(AIR.layer)}
document.addEventListener('visibilitychange',()=>{
  if(!AIR.show||document.hidden)return;
  if(AIR.acAt&&Date.now()-AIR.acAt>30000){clearTraffic();drawPlanes()}
  loadPlanes();if(view==='air')render()
});
const driving=()=>{try{return !!window.__drvRef?.().on}catch(e){return false}};
function setShow(on){generation++;activeRequest?.abort();AIR.acBusy=false;clearTraffic();AIR.show=on;clearInterval(AIR.iv);if(on){AIR.iv=setInterval(()=>{if(!document.hidden&&!driving())loadPlanes()},15000);loadPlanes(true)}drawPlanes();
  const b=document.getElementById('fAir');if(b&&b.setAttribute)b.setAttribute('aria-pressed',on?'true':'false')}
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
VIEWS.air={
html(){const ll=spot(),here=gps()?'من موقعك':'من وسط الخريطة',ap=AIR.ap?nearest(ll,5):[],near=ap[0],w=AIR.wxKey===wxKey(ll)?AIR.wx:null,rate=droneRate(w);
  const close=near&&near.d<(near.a.sz>=2?10000:5000);
  return`<div class="v airv">
  <div class="thead"><div class="ttl2">✈️ الجو</div><button class="ib" id="airX" aria-label="إغلاق">${ico('x')}</button></div>
  <p class="sub">للمتعة والمعرفة، مو للملاحة الجوية. المسافات ${here}.${gps()?"":" موقع الجهاز غير متاح أو غير دقيق حاليًا."}</p>
  <h3>✈️ الطائرات حولك</h3>
  <button class="btn ${AIR.show?'':'pri'}" type="button" id="airShow">${AIR.show?'أخفِ الطائرات والمطارات من الخريطة':'اعرض الطائرات والمطارات على الخريطة'}</button>
  ${AIR.acErr?`<p class="empty">${AIR.acErr}</p>`:!AIR.acAt?`<p class="fine">${AIR.acBusy?'جاري التحميل…':'اضغط الزر عشان تشوف الطائرات خلال 110 كم تقريباً.'}</p>`
   :AIR.ac.length?AIR.ac.slice(0,8).map(a=>`<div class="ex airrow"><span><b>${esc(a.cs||a.reg||'طائرة')}</b><small>${a.type?esc(a.type)+' · ':''}${a.gnd?'على الأرض':'ارتفاع '+Math.round(a.alt*FT).toLocaleString('en')+' م · '+Math.round(a.gs*1.852)+' كم/س'}</small></span><b class="num">${fmtD(a.d)}</b></div>`).join('')+`<p class="fine">آخر استلام ${clock(AIR.acAt)} · ${AIR.ac.length} طائرة · المصدر ${AIR.source}</p>`
   :'<p class="fine">ما فيه طائرات ظاهرة حولك الحين، أو التغطية ضعيفة هنا.</p>'}
  <h3>🛫 أقرب المطارات</h3>
  ${!AIR.ap?'<p class="fine">جاري تحميل المطارات…</p>':ap.map((x,i)=>`<div class="ex"><span><b>${esc(apName(x.a))}${x.a.iata?' <small class="num">'+esc(x.a.iata)+'</small>':''}</b><small>${SZ[x.a.sz]||''}${x.a.city?' · '+esc(x.a.city):''}${x.a.sch?' · رحلات منتظمة':''}</small></span><span class="airgo"><b class="num">${fmtD(x.d)}</b><button type="button" class="btn sm" data-ap="${AIR.ap.indexOf(x.a)}">توجّه</button></span></div>`).join('')}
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
  if(!AIR.ap)airports().then(()=>{if(view==='air')render()}).catch(()=>toast('ما قدرت أحمّل المطارات'));
  loadWx();if(AIR.show)loadPlanes()}
};
window.rafiqAir={state:()=>AIR,airports,nearest,setShow};
})();
