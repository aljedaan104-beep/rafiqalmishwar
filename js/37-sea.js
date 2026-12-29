// رفيق المشوار: أدوات البحر — مرساي والرجوع له، تنبيه انجراف المرساة، أماكن الصيد
// تظهر من زر «⚓ البحر» في أدوات الخريطة لما تكون الخريطة البحرية شغّالة. كل شي محفوظ في الجوال فقط.
(()=>{
'use strict';
if(typeof VIEWS!=='object'||VIEWS.sea)return;
if(typeof PCAT==='object'){PCAT.fish=PCAT.fish||['🎣','صيد'];PCAT.port=PCAT.port||['⚓','مرسى']}
const MAR_ID='marina';
const marina=()=>BS.pts.find(p=>p.id===MAR_ID&&p.c==='port')||null;
function setMarina(ll,auto){if(!ll)return false;BS.pts=BS.pts.filter(p=>p.id!==MAR_ID);
  BS.pts.unshift({id:MAR_ID,n:'مرساي',ll:[+(+ll[0]).toFixed(6),+(+ll[1]).toFixed(6)],c:'port',t:Date.now()});bsSave();ptMarks();
  toast(auto?'⚓ حفظت مكان انطلاقك «مرساي». من «⚓ البحر» تقدر ترجع له بالبوصلة':'⚓ حفظت «مرساي» هنا',auto?6000:3000);return true}
// ===== تنبيه انجراف المرساة =====
const ANC={on:false,ll:null,r:+LS.get('rafiq.ancR','50')||50,out:0,alarm:false,iv:0,beepT:0,ac:null,wake:null,mk:null,last:0,d:null,lost:false,wakePending:false,epoch:0};
if(![30,50,100,200].includes(ANC.r))ANC.r=50;
const ancPill=()=>{let b=document.getElementById('ancBar');if(!b){b=document.createElement('button');b.type='button';b.id='ancBar';b.className='ancbar';b.onclick=()=>setView('sea',true);document.body.appendChild(b)}return b};
// Anchor monitoring requires a recent fix whose uncertainty is small relative to the radius.
const validFix=(r=ANC.r)=>RafiqProviders.freshFix(myPos,myAcc,rfFixStamp,Date.now())&&Number.isFinite(myAcc)&&myAcc<=Math.min(25,r/2)&&Number.isFinite(rfFixStamp)&&Date.now()-rfFixStamp<=15000;
const ancStatus=()=>ANC.alarm?'🚨 انجرف القارب!':ANC.lost?'⚠️ الموقع غير موثوق — المراقبة متوقفة مؤقتاً':'⚓ شغّال';
function ancPaint(){const b=ancPill();b.hidden=!ANC.on||view==='sea';b.classList.toggle('bad',ANC.alarm||ANC.lost);
  b.textContent=ANC.alarm?'🚨 انجرف القارب!':ANC.lost?'⚠️ موقع غير موثوق':`⚓ ${ANC.d!=null?fmtD(ANC.d):'…'} من ${fmtD(ANC.r)}`;
  b.setAttribute('aria-label',ancStatus()+'، افتح أدوات البحر');
  const status=document.getElementById('seaAncStatus'),dist=document.getElementById('seaAnc');
  if(status){status.textContent=ancStatus();status.parentElement.classList.toggle('bad',ANC.alarm||ANC.lost)}
  if(dist)dist.textContent=ANC.d!=null?fmtD(ANC.d):'…';
}
function ancBeep(){try{ANC.ac=ANC.ac||new(window.AudioContext||window.webkitAudioContext)();const ac=ANC.ac,t=ac.currentTime;ac.resume&&ac.resume();
  for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=i%2?880:1320;g.gain.setValueAtTime(.0001,t+i*.22);g.gain.exponentialRampToValueAtTime(.35,t+i*.22+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.22+.18);o.connect(g).connect(ac.destination);o.start(t+i*.22);o.stop(t+i*.22+.2)}}catch(_){}
  try{navigator.vibrate&&navigator.vibrate([400,150,400])}catch(_){}}
function ancTick(){if(!ANC.on)return;
  if(!validFix()){if(!ANC.lost){ANC.lost=true;ANC.out=0;toast('⚠️ موقع المرساة غير موثوق، لا تعتمد على التنبيه حتى يرجع الموقع',8000);ancBeep()}ANC.d=null}
  else{if(ANC.lost){ANC.lost=false;ANC.out=0;toast('رجع الموقع، استأنفنا مراقبة المرساة')}
    ANC.d=hav(myPos,ANC.ll);const tol=Math.max(myAcc,8);
    if(rfFixStamp>ANC.last){ANC.last=rfFixStamp;ANC.out=ANC.d>ANC.r+tol?ANC.out+1:0}
    if(ANC.out>=2&&!ANC.alarm){ANC.alarm=true;toast('🚨 القارب انجرف عن المرساة!',8000)}}
  if(ANC.alarm&&Date.now()-ANC.beepT>1500){ANC.beepT=Date.now();ancBeep()}
  ancPaint();}
function ancWake(){if(!ANC.on||ANC.wakePending||ANC.wake&&!ANC.wake.released||document.hidden||!('wakeLock' in navigator))return;
  const epoch=ANC.epoch;ANC.wakePending=true;
  Promise.resolve().then(()=>navigator.wakeLock.request('screen')).then(w=>{if(!ANC.on||epoch!==ANC.epoch||document.hidden){return w.release()}ANC.wake=w}).catch(()=>{}).finally(()=>{ANC.wakePending=false;if(ANC.on&&epoch!==ANC.epoch)ancWake()})}
document.addEventListener('visibilitychange',()=>{if(ANC.on&&!document.hidden){ancTick();ancWake()}});
function ancStart(){if(ANC.on)return true;if(!validFix()){if(typeof startGeo==='function')startGeo(true);toast('أحتاج موقع حديث ودقيق قبل تشغيل تنبيه المرساة');return false}
  ANC.epoch++;ANC.on=true;ANC.ll=[myPos[0],myPos[1]];ANC.out=0;ANC.alarm=false;ANC.lost=false;ANC.d=0;ANC.last=rfFixStamp;ANC.beepT=0;
  try{ANC.ac=ANC.ac||new(window.AudioContext||window.webkitAudioContext)();ANC.ac.resume()}catch(_){}
  if(ANC.mk)map.removeLayer(ANC.mk);ANC.mk=L.circle(ANC.ll,{radius:ANC.r,color:'#2f8fd0',weight:2,dashArray:'6 6',fillOpacity:.06,interactive:false}).addTo(map);
  clearInterval(ANC.iv);ANC.iv=setInterval(ancTick,1000);ancWake();ancPaint();return true}
function ancStop(){ANC.epoch++;ANC.on=false;ANC.alarm=false;ANC.lost=false;ANC.out=0;ANC.d=null;clearInterval(ANC.iv);if(ANC.mk){map.removeLayer(ANC.mk);ANC.mk=null}if(ANC.wake){ANC.wake.release().catch(()=>{});ANC.wake=null}try{navigator.vibrate&&navigator.vibrate(0)}catch(_){}ancPaint()}
// ===== «مرساي» تلقائياً: أول ما تتحرك بالقارب والخريطة البحرية شغّالة، نحفظ آخر مكان كنت واقف فيه =====
let still=null,wasMoving=false;
setInterval(()=>{try{if(!myPos||typeof mv==='undefined')return;const moving=!!mv.on;
  if(!moving)still=[myPos[0],myPos[1]];
  if(moving&&!wasMoving&&seaUnits()&&still){const m=marina();if(!m||Date.now()-m.t>12*3600e3||hav(m.ll,still)>500)setMarina(still,true)}
  wasMoving=moving}catch(_){}},2000);
// ===== الشاشة =====
VIEWS.sea={
html(){const m=marina(),fish=BS.pts.filter(p=>p.c==='fish'),me=myPos;
  return`<div class="v seav">
  <div class="thead"><div class="ttl2">⚓ البحر</div><button class="ib" id="seaX" aria-label="إغلاق">${ico('x')}</button></div>
  <h3>⚓ مرساي</h3>
  ${m?`<p class="sub">محفوظ ${esc(new Date(m.t).toLocaleString('ar-SA-u-nu-latn',{weekday:'short',hour:'numeric',minute:'2-digit'}))}${me?' · يبعد عنك '+fmtD(hav(me,m.ll)):''}</p>
  <div class="grid2"><button class="btn pri" type="button" id="seaBack">🧭 ارجع لمرساي</button><button class="btn" type="button" id="seaHere">حطه هنا</button></div>`
  :`<p class="sub">ينحفظ تلقائياً أول ما تتحرك بالقارب والخريطة البحرية شغّالة. أو حطه بنفسك.</p><button class="btn pri" type="button" id="seaHere">⚓ حط مرساي هنا</button>`}
  <h3>🔔 تنبيه انجراف المرساة</h3>
  <p class="sub">إذا رسيت وابتعد القارب أكثر من المسافة اللي تختارها، الجوال يصفّر ويهتز.</p>
  <div class="seg sset" id="seaR">${[30,50,100,200].map(r=>`<button type="button" data-r="${r}" aria-pressed="${ANC.r===r}" class="${ANC.r===r?'on':''}">${fmtD(r)}</button>`).join('')}</div>
  ${ANC.on?`<div class="seast ${ANC.alarm||ANC.lost?'bad':''}"><span id="seaAncStatus">${ancStatus()}</span> · المسافة من المرساة <b id="seaAnc" class="num">${ANC.d!=null?fmtD(ANC.d):'…'}</b></div>
  <button class="btn ${ANC.alarm?'pri':''}" type="button" id="seaAncOff">${ANC.alarm?'أوقف الصوت وأطفئ التنبيه':'أطفئ التنبيه'}</button>`
  :`<button class="btn pri" type="button" id="seaAncOn">⚓ رسيت هنا، شغّل التنبيه</button>`}
  <p class="fine">خل التطبيق مفتوح والشاشة شغّالة. الجوال ما يقدر ينبهك إذا التطبيق مقفول، ودقة الموقع تتأثر بالجو. التنبيه مساعد فقط وليس بديلاً عن مراقبة المرساة.</p>
  <h3>🎣 أماكن الصيد${fish.length?' ('+fish.length+')':''}</h3>
  <button class="btn" type="button" id="seaFish">🎣 احفظ مكان صيد هنا</button>
  ${fish.map(p=>`<div class="ex"><span><b>${esc(p.n)}</b><small>${esc(new Date(p.t).toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'short'}))}${me?' · '+fmtD(hav(me,p.ll)):''}</small></span><button type="button" class="btn sm" data-go="${esc(p.id)}">🧭 توجّه</button></div>`).join('')}
  <p class="fine">أماكن الصيد ومرساي تطلع كمان في «أماكني» وعلى الخريطة.</p>
  </div>`},
bind(){const $=id=>document.getElementById(id);
  $('seaX').onclick=goBack;
  const here=()=>{if(!myPos){if(typeof startGeo==='function')startGeo(true);toast('أحتاج موقعك أول');return null}return myPos};
  if($('seaBack'))$('seaBack').onclick=()=>{const m=marina();if(!m)return;bsTarget(m.ll,'مرساي','pt');setView('bsl',true)};
  $('seaHere').onclick=()=>{const p=here();if(p&&setMarina(p,false))render()};
  $('seaR').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;ANC.r=+b.dataset.r;LS.set('rafiq.ancR',String(ANC.r));if(ANC.mk)ANC.mk.setRadius(ANC.r);ANC.out=0;ancTick();render()};
  if($('seaAncOn'))$('seaAncOn').onclick=()=>{if(ancStart())toast('⚓ التنبيه شغّال على '+fmtD(ANC.r));render()};
  if($('seaAncOff'))$('seaAncOff').onclick=()=>{ancStop();toast('أطفأت تنبيه المرساة');render()};
  $('seaFish').onclick=()=>{const p=here();if(!p)return;const n='🎣 صيد '+(BS.pts.filter(x=>x.c==='fish').length+1);
    BS.pts.unshift({id:rnd(8),n,ll:[+p[0].toFixed(6),+p[1].toFixed(6)],c:'fish',t:Date.now()});bsSave();ptMarks();toast('🎣 حفظت «'+n+'»');render()};
  document.querySelectorAll('.seav [data-go]').forEach(b=>b.onclick=()=>{const p=BS.pts.find(x=>x.id===b.dataset.go);if(!p)return;bsTarget(p.ll,p.n,'pt');setView('bsl',true)});
}};
window.rafiqAnchor={start:ancStart,stop:ancStop,state:()=>({...ANC,mk:undefined,ac:undefined,wake:undefined})};
})();
