// رفيق المشوار: تنبيهات وضع القيادة الآني — المطبات، إشارات المرور، نقاط التفتيش، والزحمة قدّامك
// الكاميرات وحد السرعة في 05-drive. هنا نضيف الباقي فوقها بدون ما نلمس منطقها.
(()=>{
'use strict';
if(typeof drvPos!=='function'||typeof drv==='undefined')return;
const $i=id=>document.getElementById(id);
const safe=f=>{try{return f()}catch(_){return undefined}};
const HZ={box:null,loading:false,list:[],warned:{},flowT:0,flowWarn:0,flow:null,trfWas:null};
window.__hz=HZ;
const KIND={
 bump:{ic:'🔺',n:'مطب',far:260,near:110,say:d=>'مطب بعد '+(d>180?'مية وخمسين':'مية')+' متر'},
 sig:{ic:'🚦',n:'إشارة مرور',far:320,near:0,say:()=>'إشارة مرور قدّام'},
 chk:{ic:'🛑',n:'نقطة تفتيش',far:1500,near:450,say:d=>d>800?'نقطة تفتيش بعد كيلو تقريباً، خفّف وجهّز الهوية':'نقطة تفتيش قريبة، خفّف السرعة'}
};
// ---------- جلب النقاط حول الموقع (OpenStreetMap + طبقة التفتيش الخاصة) ----------
async function load(p){
 if(HZ.loading)return;const b=HZ.box;
 if(b&&p[0]>b[0]+.01&&p[0]<b[2]-.01&&p[1]>b[1]+.01&&p[1]<b[3]-.01)return;
 HZ.loading=true;const box=[p[0]-.035,p[1]-.035,p[0]+.035,p[1]+.035],bs=box.map(x=>x.toFixed(4)).join(',');
 try{
  const[els,g]=await Promise.all([overpass(`[out:json][timeout:25];(node["traffic_calming"~"^(bump|hump|table|cushion|yes|rumble_strip)$"](${bs});node["highway"="speed_bump"](${bs});node["highway"="traffic_signals"](${bs});node["barrier"="checkpoint"](${bs});node["police"="checkpoint"](${bs});node["military"="checkpoint"](${bs}););out 1500;`),safe(()=>gisPts())]);
  if(els){const a=[];
   for(const e of els){if(e.lat==null)continue;const t=e.tags||{},q=[e.lat,e.lon];
    const k=t.highway==='traffic_signals'?'sig':(t.barrier==='checkpoint'||t.police==='checkpoint'||t.military==='checkpoint')?'chk':'bump';
    // الإشارات في التقاطع الواحد كثيرة: نخليها وحدة لكل 70 متر
    if(k==='sig'&&a.some(x=>x.k==='sig'&&hav(x.p,q)<70))continue;
    a.push({id:'o'+e.id,k,p:q})}
   ((await g)||[]).forEach(x=>{if(x.k==='chk'&&x.p&&hav(x.p,p)<6000)a.push({id:'g'+x.id,k:'chk',p:x.p})});
   HZ.list=a;HZ.box=box}
 }catch(_){}
 HZ.loading=false}
// ---------- أقرب شي قدّامك ----------
function ahead(p){if(!HZ.list.length)return null;let best=null;
 for(const h of HZ.list){const K=KIND[h.k],d=hav(p,h.p);if(d>K.far+200)continue;
  if(drv.head!=null&&drv.spd>8){if(d>40&&adiff(brg(p,h.p),drv.head)>(d<120?55:30))continue}else if(drv.spd<=8)continue;
  if(!best||d<best.d)best={h,d}}
 return best}
// ---------- الزحمة: نسأل عن سرعة الطريق بعد كيلو قدّامك ----------
function project(p,deg,m){const R=6371e3,r=Math.PI/180,b=deg*r,la=p[0]*r,lo=p[1]*r,dr=m/R;
 const la2=Math.asin(Math.sin(la)*Math.cos(dr)+Math.cos(la)*Math.sin(dr)*Math.cos(b));
 const lo2=lo+Math.atan2(Math.sin(b)*Math.sin(dr)*Math.cos(la),Math.cos(dr)-Math.sin(la)*Math.sin(la2));return[la2/r,lo2/r]}
function onRouteAhead(p,m){return safe(()=>{const g=drv.guide&&drv.guide.route&&drv.guide.route.geo;if(!g||g.length<2)return null;
 let k=0,md=1e9;for(let i=0;i<g.length;i++){const d=hav(p,g[i]);if(d<md){md=d;k=i}}if(md>300)return null;
 let acc=0;for(let i=k+1;i<g.length;i++){acc+=hav(g[i-1],g[i]);if(acc>=m)return g[i]}return null})}
async function flow(p){const now=Date.now();
 if(now-HZ.flowT<60000||drv.spd<15||drv.head==null||typeof RafiqConfig==='undefined'||!RafiqConfig.workerUrl)return;HZ.flowT=now;
 const q=onRouteAhead(p,1200)||project(p,drv.head,1200);
 try{const r=await RafiqConfig.workerFetch('/flow?lat='+q[0].toFixed(4)+'&lng='+q[1].toFixed(4));if(!r.ok)return;const f=await r.json();
  HZ.flow={...f,at:Date.now()};
  const jam=f.closed||(f.free>=30&&f.cur>0&&f.cur<f.free*.5&&f.conf>=.5);
  if(jam&&Date.now()-HZ.flowWarn>300000){HZ.flowWarn=Date.now();beep('cam');buzz([120,80,120]);
   say(f.closed?'انتبه، الطريق قدّامك مسكّر':'زحمة قدّام بعد كيلو تقريباً، السرعة هناك '+f.cur+' كيلو')}
 }catch(_){}}
// ---------- اللوحة ----------
function chip(){let el=$i('dvHaz');const host=$i('dvCam');if(!host)return null;
 if(!el){el=document.createElement('div');el.id='dvHaz';el.className='dvhaz';el.setAttribute('aria-live','polite');host.after(el)}return el}
function paintHaz(a){const el=chip();if(!el)return;const parts=[];
 if(a){const K=KIND[a.h.k],d=a.d;parts.push(`<span class="hz ${a.d<(K.near||200)?'hot':''}">${K.ic} ${K.n} <b>${d<1000?Math.round(d/10)*10+' م':(d/1000).toFixed(1)+' كم'}</b></span>`)}
 const f=HZ.flow;if(f&&Date.now()-f.at<150000&&f.free){const jam=f.closed||(f.cur<f.free*.5);parts.push(`<span class="hz ${jam?'hot':'ok'}">🚗 ${f.closed?'الطريق قدّام مسكّر':jam?'زحمة قدّام · '+f.cur+' كم/س':'الطريق قدّام ماشي'}</span>`)}
 el.innerHTML=parts.join('');el.hidden=!parts.length}
function tick(p){if(!drv.on)return;load(p);const a=ahead(p);
 if(a){const id=a.h.id,K=KIND[a.h.k],w=HZ.warned[id]||0;
  if(a.d<K.far&&w<1){HZ.warned[id]=1;beep(a.h.k==='sig'?'near':'cam');if(a.h.k!=='sig')buzz([120,80,120]);say(K.say(a.d))}
  else if(K.near&&a.d<K.near&&w<2){HZ.warned[id]=2;beep('near');buzz([200,90,200]);if(a.h.k==='bump'&&drv.spd>30)say('خفّف، المطب قريب');else if(a.h.k==='chk')say(K.say(a.d))}}
 for(const k in HZ.warned){const h=HZ.list.find(x=>x.id===k);if(!h||hav(p,h.p)>1800)delete HZ.warned[k]}
 flow(p);paintHaz(a)}
// نركّب فوق drvPos: كل تحديث موقع وقت القيادة يمر على تنبيهاتنا بعد الكاميرات
const orig=drvPos;
drvPos=function(pos){const r=orig.apply(this,arguments);try{tick([pos.coords.latitude,pos.coords.longitude])}catch(_){}return r};
window.__hzTick=tick;
// تشغيل وإيقاف: الزحمة تبان على الخريطة طول القيادة وترجع مثل ما كانت بعدها
const oStart=startDrive,oStop=stopDrive;
startDrive=function(){const was=drv.on,r=oStart.apply(this,arguments);if(!was&&drv.on){HZ.warned={};HZ.flow=null;HZ.flowT=0;
 safe(()=>{if(trfOK()&&!OV.traffic){HZ.trfWas=false;OV.traffic=true;ovApply()}});
 setTimeout(()=>{if(drv.on)say('وبنبهك على المطبات والإشارات ونقاط التفتيش والزحمة قدّامك')},4500);
 if(myPos)load(myPos)}return r};
stopDrive=function(){const r=oStop.apply(this,arguments);safe(()=>{if(HZ.trfWas===false){OV.traffic=false;ovApply();HZ.trfWas=null}});const el=$i('dvHaz');if(el)el.hidden=true;document.body.classList.remove('dvq');return r};
// ---------- حد السرعة من TomTom لما OpenStreetMap ما فيه الحد (أغلب شوارع المملكة) ----------
const LIM={at:null,h:null,v:null,street:'',t:0,busy:false};window.__lim=LIM;
// نسأل كل 300 م تقريباً أو لما تلف (أقل شي 5 ثواني بين سؤال وسؤال)، والحد يبقى لين يجينا غيره
const same=p=>LIM.at&&(drv.head==null||LIM.h==null||adiff(LIM.h,drv.head)<40);
async function limFetch(p){const now=Date.now();if(LIM.busy||now-LIM.t<5000||typeof RafiqConfig==='undefined'||!RafiqConfig.workerUrl)return;
 if(same(p)&&hav(LIM.at,p)<300)return;
 LIM.busy=true;LIM.t=now;const h=drv.head!=null&&drv.spd>8?Math.round(drv.head):'';
 try{const r=await RafiqConfig.workerFetch('/limit?lat='+p[0].toFixed(5)+'&lng='+p[1].toFixed(5)+'&h='+h);if(r.ok){const j=await r.json();Object.assign(LIM,{at:p,h:h===''?null:h,v:j.limit||null,street:j.street||''});paint()}}catch(_){}
 LIM.busy=false}
if(typeof matchRoad==='function'){const oMR=matchRoad;
 matchRoad=function(p){const r=oMR.apply(this,arguments);
  if(drv.on){if(drv.limit==null){limFetch(p);if(LIM.v&&same(p)&&hav(LIM.at,p)<700){drv.limit=LIM.v;drv.limSrc='tt'}}else drv.limSrc='osm';
   if(!drv.road&&LIM.street&&same(p)&&hav(LIM.at,p)<700)drv.road=LIM.street}
  return r}}
// ---------- سرعتك على السيارة المتحركة ----------
setInterval(()=>{if(document.hidden||!drv.on&&!document.querySelector('.mespd'))return;const car=document.querySelector('.mecar'),host=car&&car.parentElement;let t=document.querySelector('.mespd');
 if(!drv.on||!host){if(t)t.remove();return}
 if(!t||t.parentElement!==host){if(t)t.remove();t=document.createElement('span');t.className='mespd';t.setAttribute('aria-hidden','true');host.appendChild(t)}
 const v=Math.round(drv.spd||0);if(t.textContent!==String(v))t.textContent=v;t.classList.toggle('over',!!drv.over)},500);
// أزرار مربوطة بالدالة القديمة مباشرة: نربطها بالجديدة
{const e=$i('dvEnd');if(e)e.onclick=()=>stopDrive()}
// ---------- «وين رايح؟» وقت القيادة: يبحث ويرسم كل الطرق المؤدية للوجهة ----------
let wantDest=false;
function askDest(){wantDest=true;document.body.classList.add('dvq');const q=$i('q');if(q){q.value='';q.focus()}}
if(typeof placeSheet==='function'){const oPS=placeSheet;
 placeSheet=function(lat,lng,name){if(drv.on&&wantDest&&myPos){wantDest=false;document.body.classList.remove('dvq');
   safe(()=>{$i('res').hidden=true;$i('q').blur()});drv.follow=Date.now()+20000;
   routeTo(myPos,[lat,lng],'الطريق إلى '+(name||'الوجهة'));
   setTimeout(()=>{const c=$i('dvCard');if(c&&!c.hidden&&c.getAttribute('aria-pressed')!=='true')c.click()},900);
   say('رسمت لك الطرق إلى '+(name||'الوجهة')+'. اختر اللي يناسبك');return}
  return oPS.apply(this,arguments)}}
// ---------- وضع القيادة الخفيف (34.0): بدون لوحة كبيرة ----------
// اللوحة القديمة #drive تبقى مخفية تماماً، ونكمّل نستخدم عناصرها (05-drive يحدّثها) ونعرض المهم بس:
//  فوق: تعليمات اللف لو فيه مسار، وتحتها شريط تنبيه يطلع بس لما يقرب شي (كاميرا، مطب، إشارة، تفتيش، زحمة)
//  تحت: إنهاء، الصوت، وين رايح، المزيد. وعلى الخريطة: السيارة وسرعتك، ودائرة حد السرعة فوق زر الطبقات
(()=>{const P=$i('drive');if(!P)return;
 const T=document.createElement('div');T.id='dvLean';T.hidden=true;T.setAttribute('aria-live','polite');document.body.appendChild(T);
 // نقل عناصر اللف والاقتراح من اللوحة (نفس العناصر، فتبقى تشتغل مثل قبل)
 ['dvTurn','dvAdvice'].forEach(id=>{const e=$i(id);if(e)T.appendChild(e)});
 const A=document.createElement('div');A.id='dvAlert';A.className='dvalert';A.hidden=true;T.appendChild(A);
 const B=document.createElement('nav');B.id='dvBar';B.className='dvbar';B.hidden=true;B.setAttribute('aria-label','أزرار القيادة');
 B.innerHTML=`<button type="button" data-k="end">✕ <span>إنهاء</span></button><button type="button" data-k="mute" id="dvBarMute">🔊 <span>الصوت</span></button><button type="button" data-k="dest" class="pri">📍 <span>وين رايح؟</span></button><button type="button" data-k="more" aria-expanded="false" aria-controls="dvMore">⋯ <span>المزيد</span></button>`;
 document.body.appendChild(B);
 const M=document.createElement('div');M.id='dvMore';M.className='dvmore';M.hidden=true;M.setAttribute('role','menu');document.body.appendChild(M);
 const more=on=>{M.hidden=!on;B.querySelector('[data-k=more]').setAttribute('aria-expanded',String(on));
  if(on){const c=$i('dvCard');M.innerHTML=[c&&!c.hidden?['card','🗺️ بطاقة المسار']:null,['night',($i('dvNight')||{}).textContent||'🌙 ليلي'],['hup',($i('dvHup')||{}).textContent||'🧭 السير'],['me','◎ موقعي'],['add','📷 أضف كاميرا هنا']].filter(Boolean).map(([k,t])=>`<button type="button" role="menuitem" data-k="${k}">${t}</button>`).join('');M.querySelector('button')?.focus()}};
 const click=id=>{const e=$i(id);if(e)e.click()};
 B.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
  if(k==='end'){more(false);return stopDrive()}if(k==='mute'){click('dvMute');return paintBar()}if(k==='dest'){more(false);return askDest()}if(k==='more')return more(M.hidden)});
 M.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;more(false);
  ({card:()=>click('dvCard'),night:()=>click('dvNight'),hup:()=>click('dvHup'),me:()=>click('dvMe'),add:()=>click('dvAdd')})[k]?.()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!M.hidden){more(false);B.querySelector('[data-k=more]').focus()}});
 document.addEventListener('pointerdown',e=>{if(!M.hidden&&!M.contains(e.target)&&!e.target.closest('#dvBar [data-k=more]'))more(false)},true);
 function paintBar(){const m=$i('dvBarMute');if(m)m.innerHTML=drv.mute?'🔇 <span>الصوت</span>':'🔊 <span>الصوت</span>'}
 // دائرة حد السرعة: فوق زر الطبقات، فاضية لو ما عرفنا الحد. ما تنضغط (معلومة بس)
 const sh=document.createElement('div');sh.id='dvShow';sh.className='dvshow';sh.hidden=true;sh.setAttribute('role','img');document.body.appendChild(sh);
 const shPlace=()=>{const f=$i('fLay'),r=f&&f.getBoundingClientRect();if(!r||!r.width)return;
  const t=document.querySelector('.top'),tb=t&&getComputedStyle(t).display!=='none'?t.getBoundingClientRect().bottom:0,ln=T.hidden?0:T.getBoundingClientRect().bottom,S=58,cx=r.left+r.width/2;
  let y=r.top-S-10;if(y<Math.max(tb,ln)+6)y=r.bottom+10;sh.style.setProperty('left',Math.round(cx-S/2)+'px','important');sh.style.setProperty('top',Math.round(y)+'px','important')};
 function alertNow(){const p=myPos;if(!p)return null;
  const nc=drv.nc;if(nc&&nc.d<1000&&!(drv.spd<5&&nc.d<60))return{hot:nc.d<350,ic:nc.c.red?'🚦':'📷',t:(nc.c.red?'كاميرا إشارة':'كاميرا ساهر')+(nc.c.max?' · '+nc.c.max+' كم/س':''),d:nc.d};
  const a=safe(()=>ahead(p));if(a){const K=KIND[a.h.k];return{hot:a.d<(K.near||200),ic:K.ic,t:K.n,d:a.d}}
  const f=HZ.flow;if(f&&Date.now()-f.at<150000&&f.free&&(f.closed||f.cur<f.free*.5))return{hot:true,ic:'🚗',t:f.closed?'الطريق قدّام مسكّر':'زحمة قدّام · '+f.cur+' كم/س',d:null};
  return null}
 const fmt=d=>d<1000?Math.round(d/10)*10+' م':(d/1000).toFixed(1)+' كم';
 let iv=0;function tickUI(){if(!drv.on)return;
  const l=($i('dvLim')||{}).textContent||'',n=/\d+/.test(l)?l.match(/\d+/)[0]:'';
  sh.innerHTML=n?'<b>'+n+'</b>':'';sh.setAttribute('aria-label',n?'حد السرعة '+n+' كم/س':'حد السرعة لهذا الطريق غير معروف');sh.classList.toggle('over',!!drv.over);
  const a=alertNow();A.hidden=!a;if(a){A.className='dvalert'+(a.hot?' hot':'');A.innerHTML=`<span class="ic" aria-hidden="true">${a.ic}</span><span class="tx">${a.t}</span>${a.d!=null?`<b>${fmt(a.d)}</b>`:''}`}
  const turn=$i('dvTurn'),adv=$i('dvAdvice');T.hidden=!(a||(turn&&!turn.hidden)||(adv&&!adv.hidden))||document.body.classList.contains('dvq');
  paintBar();shPlace()}
 function on(v){T.hidden=B.hidden=sh.hidden=!v;more(false);clearInterval(iv);document.body.classList.toggle('dvlean',v);
  if(v){P.classList.remove('dvmini');try{localStorage.setItem('rafiq.dvmini','0')}catch(_){}tickUI();iv=setInterval(tickUI,700)}}
 new MutationObserver(()=>on(!P.hidden&&drv.on)).observe(P,{attributes:true,attributeFilter:['hidden']});on(!P.hidden&&drv.on);
 addEventListener('resize',()=>{if(drv.on)shPlace()});window.__dvLean=tickUI})();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('dvq')){wantDest=false;document.body.classList.remove('dvq')}});
const q=$i('q');if(q)q.addEventListener('blur',()=>setTimeout(()=>{if(wantDest&&document.activeElement!==q&&($i('res')||{}).hidden!==false){wantDest=false;document.body.classList.remove('dvq')}},400));
})();
