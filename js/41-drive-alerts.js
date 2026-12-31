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
 dest();if(myPos)load(myPos)}return r};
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
setInterval(()=>{const car=document.querySelector('.mecar'),host=car&&car.parentElement;let t=document.querySelector('.mespd');
 if(!drv.on||!host){if(t)t.remove();return}
 if(!t||t.parentElement!==host){if(t)t.remove();t=document.createElement('span');t.className='mespd';t.setAttribute('aria-hidden','true');host.appendChild(t)}
 const v=Math.round(drv.spd||0);if(t.textContent!==String(v))t.textContent=v;t.classList.toggle('over',!!drv.over)},500);
// أزرار مربوطة بالدالة القديمة مباشرة: نربطها بالجديدة
{const e=$i('dvEnd');if(e)e.onclick=()=>stopDrive()}
// ---------- «وين رايح؟» وقت القيادة: يبحث ويرسم كل الطرق المؤدية للوجهة ----------
let wantDest=false;
function dest(){const host=$i('dvCam');if(!host||$i('dvDest'))return;
 const b=document.createElement('button');b.id='dvDest';b.className='dvdest';b.type='button';b.textContent='📍 وين رايح؟ ارسم لي الطرق';
 b.onclick=()=>{wantDest=true;document.body.classList.add('dvq');const q=$i('q');if(q){q.value='';q.focus()}};
 (($i('dvHaz'))||host).after(b)}
if(typeof placeSheet==='function'){const oPS=placeSheet;
 placeSheet=function(lat,lng,name){if(drv.on&&wantDest&&myPos){wantDest=false;document.body.classList.remove('dvq');
   safe(()=>{$i('res').hidden=true;$i('q').blur()});drv.follow=Date.now()+20000;
   routeTo(myPos,[lat,lng],'الطريق إلى '+(name||'الوجهة'));
   setTimeout(()=>{const c=$i('dvCard');if(c&&!c.hidden&&c.getAttribute('aria-pressed')!=='true')c.click()},900);
   say('رسمت لك الطرق إلى '+(name||'الوجهة')+'. اختر اللي يناسبك');return}
  return oPS.apply(this,arguments)}}
// ---------- لوحة القيادة تتحرك: اسحبها من المقبض (أو من أي مكان وهي مصغّرة)، ومكانها ينحفظ ----------
(()=>{const P=$i('drive');if(!P)return;
 const g=document.createElement('button');g.type='button';g.className='dvgrip';g.setAttribute('aria-label','حرّك لوحة القيادة: اسحبها، أو استخدم الأسهم. ضغطتين ترجعها مكانها');g.title='اسحب لتحريك اللوحة';g.innerHTML='<i></i>';
 P.prepend(g);
 // زر «إخفاء»: يخفي اللوحة كلها ويخلي زر صغير فيه السرعة يرجّعها
 const hb=document.createElement('button');hb.type='button';hb.id='dvHide';hb.className='dvhide';hb.setAttribute('aria-label','أخفِ لوحة القيادة');hb.innerHTML='إخفاء <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';P.prepend(hb);
 const sh=document.createElement('button');sh.type='button';sh.id='dvShow';sh.className='dvshow';sh.hidden=true;sh.setAttribute('aria-label','أظهر لوحة القيادة');document.body.appendChild(sh);
 // وهي مخفية: شارة حد السرعة فوق زر الطبقات، والضغط عليها يرجّع اللوحة (السرعة نفسها على السيارة)
 let shT=0;const shPaint=()=>{const l=($i('dvLim')||{}).textContent||'';const n=/\d+/.test(l)?l.match(/\d+/)[0]:'؟';
  // إذا ما عرفنا حد الطريق تبقى الدائرة فاضية
  const hid=P.classList.contains('dvhid');sh.innerHTML=n==='؟'?'':'<b>'+n+'</b>';sh.classList.toggle('empty',n==='؟');sh.setAttribute('aria-label',(n==='؟'?'حد السرعة لهذا الطريق غير معروف':'حد السرعة '+n+' كم/س')+(hid?'، اضغط لإظهار لوحة القيادة':'، اضغط لإخفاء لوحة القيادة'));sh.classList.toggle('over',P.classList.contains('over'));shPlace()};
 const shPlace=()=>{const f=$i('fLay'),r=f&&f.getBoundingClientRect();if(!r||!r.width){sh.style.removeProperty('top');sh.style.removeProperty('left');return}
  const t=document.querySelector('.top'),tb=t&&getComputedStyle(t).display!=='none'?t.getBoundingClientRect().bottom:0,S=58,cx=r.left+r.width/2;
  let y=r.top-S-10;if(y<tb+6)y=r.bottom+10;sh.style.setProperty('left',Math.round(cx-S/2)+'px','important');sh.style.setProperty('top',Math.round(y)+'px','important')};
 addEventListener('resize',()=>{if(!sh.hidden)shPlace()});
 // الدائرة الحمراء تبان طول القيادة (اللوحة ظاهرة أو مخفية)، والضغط عليها يخفي اللوحة أو يرجّعها
 const shOn=()=>{const on=!P.hidden&&drv.on;sh.hidden=!on;clearInterval(shT);if(on){shPaint();shT=setInterval(shPaint,1000)}};
 const hide=on=>{P.classList.toggle('dvhid',on);shOn();topFree()};
 // 05-drive يكبّر اللوحة المصغّرة بأي ضغطة عليها (مستمع capture)، فنمسك زر الإخفاء قبله على مستوى الصفحة
 document.addEventListener('click',e=>{if(e.target.closest('#dvHide')){e.preventDefault();e.stopPropagation();hide(true);sh.focus()}},true);
 sh.addEventListener('click',()=>{const h=!P.classList.contains('dvhid');hide(h);if(!h)hb.focus()});
 new MutationObserver(()=>{if(P.hidden)P.classList.remove('dvhid');shOn()}).observe(P,{attributes:true,attributeFilter:['hidden']});shOn();
 // شريط البحث فوق: إذا اللوحة المصغّرة مو في أعلى الشاشة (أو مخفية) يطلع الشريط لأعلى بدل ما ينزل تحتها
 function topFree(){const r=P.getBoundingClientRect(),free=P.hidden||P.classList.contains('dvhid')||r.top>140;document.body.classList.toggle('dvTopFree',free)}
 window.__dvTopFree=topFree;
 const get=()=>{try{return JSON.parse(localStorage.getItem('rafiq.dvpos')||'null')}catch(_){return null}};
 const save=v=>{try{v?localStorage.setItem('rafiq.dvpos',JSON.stringify(v)):localStorage.removeItem('rafiq.dvpos')}catch(_){}};
 const clamp=(x,y)=>{const r=P.getBoundingClientRect(),m=6;return[Math.round(Math.min(Math.max(m,x),innerWidth-r.width-m)),Math.round(Math.min(Math.max(m,y),innerHeight-Math.min(r.height,innerHeight)-m))]};
 function put(x,y){const r=P.getBoundingClientRect();if(!P.classList.contains('dvmoved')){P.style.width=Math.round(r.width)+'px';P.classList.add('dvmoved')}
  const[cx,cy]=clamp(x,y);pos(cx,cy);topFree();return[cx,cy]}
 const fullW=()=>{const v=get();return Math.min(v&&v.w||520,innerWidth-20)};
 const pos=(x,y)=>{P.style.setProperty('left',x+'px','important');P.style.setProperty('top',y+'px','important')};
 function reset(){P.classList.remove('dvmoved');P.style.removeProperty('left');P.style.removeProperty('top');P.style.width='';save(null);topFree()}
 function restore(){const v=get();if(!v||P.hidden)return;P.style.width=P.classList.contains('dvmini')?'':fullW()+'px';P.classList.add('dvmoved');const[cx,cy]=clamp(v.x,v.y);pos(cx,cy)}
 let st=null,moved=false;
 P.addEventListener('pointerdown',e=>{const mini=P.classList.contains('dvmini');if(e.button>0)return;if(!(e.target.closest('.dvgrip')||(mini&&!e.target.closest('button:not(.dvgrip),a,input'))))return;
  const r=P.getBoundingClientRect();st={dx:e.clientX-r.left,dy:e.clientY-r.top,x0:e.clientX,y0:e.clientY,id:e.pointerId};moved=false;st.grip=!!e.target.closest('.dvgrip');
  try{P.setPointerCapture(e.pointerId)}catch(_){}});
 P.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;if(!moved&&Math.hypot(e.clientX-st.x0,e.clientY-st.y0)<6)return;
  if(!moved){moved=true;P.classList.add('dvdrag')}e.preventDefault();put(e.clientX-st.dx,e.clientY-st.dy)});
 let lastTap=0;
 const end=e=>{if(!st||(e&&e.pointerId!==st.id))return;const wasGrip=st.grip;st=null;P.classList.remove('dvdrag');
  // ضغطتين سريعة على المقبض ترجّع اللوحة مكانها الأصلي
  if(!moved&&wasGrip&&e&&e.type==='pointerup'){const t=Date.now();if(t-lastTap<400){lastTap=0;reset();return}lastTap=t}
  if(moved){const r=P.getBoundingClientRect();save({x:r.left,y:r.top,w:P.classList.contains('dvmini')?(get()||{}).w||0:Math.round(r.width)});
   // السحب ما يحسب ضغطة (اللوحة المصغّرة تتكبّر لو انضغطت)
   const stop=ev=>{ev.stopPropagation();ev.preventDefault()};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,{capture:true}),300)}};
 P.addEventListener('pointerup',end);P.addEventListener('pointercancel',end);
 g.addEventListener('keydown',e=>{const k={ArrowUp:[0,-24],ArrowDown:[0,24],ArrowLeft:[-24,0],ArrowRight:[24,0]}[e.key];
  if(k){e.preventDefault();const r=P.getBoundingClientRect(),[x,y]=put(r.left+k[0],r.top+k[1]);save({x,y,w:P.classList.contains('dvmini')?(get()||{}).w||0:Math.round(r.width)})}
  else if(e.key==='Home'){e.preventDefault();reset()}});
 // لما تتصغّر أو تتكبّر أو يتغيّر حجم الشاشة: نخليها داخل الشاشة
 const fit=()=>{if(!P.classList.contains('dvmoved')||P.hidden)return;if(P.classList.contains('dvmini'))P.style.width='';else P.style.width=fullW()+'px';const r=P.getBoundingClientRect(),[cx,cy]=clamp(r.left,r.top);pos(cx,cy);topFree()};
 new MutationObserver(()=>{if(!P.hidden&&!P.classList.contains('dvmoved'))restore();fit();topFree()}).observe(P,{attributes:true,attributeFilter:['hidden','class']});
 addEventListener('resize',fit);restore()})();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('dvq')){wantDest=false;document.body.classList.remove('dvq')}});
const q=$i('q');if(q)q.addEventListener('blur',()=>setTimeout(()=>{if(wantDest&&document.activeElement!==q&&($i('res')||{}).hidden!==false){wantDest=false;document.body.classList.remove('dvq')}},400));
})();
