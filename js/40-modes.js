// رفيق المشوار: شاشة المبتدئ — ثلاث أوضاع (بر / سفر / مشوار) وبطاقة ذكية وحدة فوق الشريط
(()=>{
'use strict';
const body=document.body,$i=id=>document.getElementById(id);
if(!$i('map')||$i('rfMC'))return;
const MODES={
 barr:{n:'طلعة بر',s:'بر',ic:'dune',d:'خرائط بدون نت، البوصلة للمخيم، الربع، وارجع من نفس طريقك'},
 safar:{n:'سفر بين المدن',s:'سفر',ic:'nav',d:'الصلاة على طريقك، المحطات قبل الانقطاع، ساهر والطقس'},
 mashwar:{n:'مشوار في المدينة',s:'مشوار',ic:'traffic',d:'الزحمة، أقرب مسجد، المحطات والمطاعم حولك'}
};
const I=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,d)=>{try{return localStorage.getItem(k)??d}catch(_){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
let M=get('rafiq.mode','');if(!MODES[M])M='';
let mini=get('rafiq.mcmin','')==='1';
let off=get('rafiq.mcoff','')==='1';// المستخدم سكّر البطاقة: ترجع لما يختار وضع من «المزيد ← غيّر الوضع»
let auto=false;// تتصغّر لحالها أول ما تحرّك الخريطة، وترجع لما تضغطها
const safe=f=>{try{return f()}catch(_){return undefined}};
const here=()=>safe(()=>typeof myPos!=='undefined'&&myPos?myPos:null);
const spot=()=>here()||safe(()=>{const c=map.getCenter();return[c.lat,c.lng]});
const left=ms=>{const m=Math.max(1,Math.round(ms/60000));if(m<60)return m+' د';return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
function nextPr(){return safe(()=>{const ll=spot(),nx=prNext(ll,Date.now());return{...nx,ms:nx.t-Date.now()}})}
function maghrib(){return safe(()=>{const ll=spot(),now=Date.now(),p=prayers(ll[0],ll[1],now);return p.maghrib>now?{n:'المغرب',ms:p.maghrib-now}:{n:'الفجر',ms:prayers(ll[0],ll[1],now+864e5).fajr-now}})}
function deg(a,b){const r=Math.PI/180,y=Math.sin((b[1]-a[1])*r)*Math.cos(b[0]*r),x=Math.cos(a[0]*r)*Math.sin(b[0]*r)-Math.sin(a[0]*r)*Math.cos(b[0]*r)*Math.cos((b[1]-a[1])*r);return(Math.atan2(y,x)/r+360)%360}
function nearQ(q){const f=$i('q'),s=$i('fSearch');if(!f||!s)return;const p=here();if(p)safe(()=>map.setView(p,Math.max(map.getZoom(),14)));f.value=q;s.requestSubmit?s.requestSubmit():s.dispatchEvent(new Event('submit',{cancelable:true}))}
function hasRoute(){return safe(()=>pts.length>1&&(cur.dist||cur.line))}
function routeAt(f){return safe(()=>{const g=routeGeo();if(!g||g.length<2)return null;let tot=0;const seg=[];for(let i=1;i<g.length;i++){const d=hav(g[i-1],g[i]);seg.push(d);tot+=d}let want=tot*Math.max(0,Math.min(1,f));for(let i=0;i<seg.length;i++){if(want<=seg[i])return g[i+1];want-=seg[i]}return g[g.length-1]})}

// ===== محتوى البطاقة حسب الوضع =====
function stat(lbl,val,act){return`<button type="button" class="mcStat" data-a="${act}"><small>${lbl}</small><b>${val}</b></button>`}
function barr(){
 const p=here(),camp=safe(()=>BS.camp&&BS.camp.ll),mg=maghrib(),rng=safe(()=>fuRange())||0,n=safe(()=>live.joined?live.members.size+1:0)||0;
 let head;
 if(camp&&p){const d=hav(p,camp);head=`<button type="button" class="mcCmp" data-a="bsl" aria-label="افتح البوصلة للمخيم"><i style="transform:rotate(${Math.round(deg(p,camp))}deg)">${I('nav')}</i></button>
   <div class="mcMain"><small>إلى المخيم</small><b>${E(fmtD(d))}</b><small>${E(safe(()=>bearing(p,camp))||'')}${d>200?' · مشي تقريباً '+left(d/1.25*1000):''}</small></div>`}
 else if(camp){head=`<div class="mcMain"><small>مخيمك محفوظ</small><b>شغّل الموقع</b><small>عشان نحسب لك المسافة والاتجاه</small></div><button type="button" class="mcGo" data-a="bsl">البوصلة</button>`}
 else head=`<div class="mcMain"><small>أول شي في الطلعة</small><b>احفظ مكان مخيمك</b><small>وترجع له بالبوصلة حتى بدون نت</small></div><button type="button" class="mcGo" data-a="camp">احفظه</button>`;
 return`<div class="mcRow">${head}</div>
  <div class="mcStats">${stat('الوقود يكفي',rng?rng+' كم':'حدّده','fuel')}${stat('الربع',n?n+' معك':'ابدأ طلعة','trip')}${stat(mg?mg.n:'الصلاة',mg?'بعد '+left(mg.ms):'—','pray')}</div>
  <div class="mcBtns"><button type="button" class="pri" data-a="back">ارجع من نفس طريقك</button><button type="button" data-a="myloc">شارك موقعي</button></div>`}
function safar(){
 const nx=nextPr();
 if(!hasRoute())return`<div class="mcRow"><div class="mcMain"><small>سفر بين المدن</small><b>وين رايح؟</b><small>حط وجهتك ونقولك وين تدركك الصلاة، والمحطات على طريقك</small></div></div>
  <div class="mcBtns"><button type="button" class="pri" data-a="search">ابحث عن وجهتك</button><button type="button" data-a="route">خطط طريق</button></div>
  ${nx?`<div class="mcList"><button type="button" data-a="pray"><span>${E(nx.n)}</span><b>بعد ${left(nx.ms)}</b></button></div>`:''}`;
 const dist=safe(()=>cur.dist||cur.line)||0,dur=safe(()=>cur.dur)||0,from=safe(()=>endName('a'))||'موقعك',to=safe(()=>endName('b'))||'الوجهة';
 let pr='';
 if(nx&&dur&&nx.ms<dur*1000){const f=nx.ms/(dur*1000),km=Math.round(dist*f/1000);pr=`<div class="mcRow"><div class="mcMain"><small>${E(nx.n)} يدركك على الطريق</small><b>بعد ${km} كم تقريباً</b><small>بعد ${left(nx.ms)} من الحين</small></div><button type="button" class="mcGo" data-a="prspot" data-f="${f.toFixed(4)}">ورّني</button></div>`}
 else if(nx)pr=`<div class="mcRow"><div class="mcMain"><small>${E(from)} ← ${E(to)}</small><b>${E(fmtD(dist))}${dur?' · '+E(fmtT(dur)):''}</b><small>توصل قبل ${E(nx.n)}${dur?'':' (تقريباً)'}</small></div></div>`;
 const cams=safe(()=>OV.cams);
 return`${pr}
  <div class="mcList"><button type="button" data-a="fuel"><span>⛽ المحطات على طريقك ووين آخر وحدة</span><b>افتح</b></button>
  <button type="button" data-a="cams" aria-pressed="${!!cams}"><span>📷 كاميرات ساهر على الخريطة</span><b>${cams?'ظاهرة':'أظهرها'}</b></button>
  <button type="button" data-a="wx"><span>🌤️ الطقس والغبار</span><b>افتح</b></button></div>`}
function mashwar(){
 const nx=nextPr(),t=safe(()=>OV.traffic),ok=safe(()=>trfOK());
 const near=[['مسجد','أقرب مسجد','flag'],['محطة','أقرب محطة بنزين','car'],['مطعم','أقرب مطعم','loc'],['صيدلية','أقرب صيدلية','shield']];
 return`<div class="mcHd2"><b>وش تبي قريب منك؟</b>${ok?`<button type="button" class="mcChip${t?' on':''}" data-a="traffic" aria-pressed="${!!t}">🚦 الزحمة ${t?'شغّالة':'مطفية'}</button>`:''}</div>
  <div class="mcNear">${near.map(([l,q,ic])=>`<button type="button" data-a="near" data-q="${E(q)}">${I(ic)}<span>${l}</span></button>`).join('')}</div>
  ${nx?`<div class="mcBar"><span>${E(nx.n)} بعد <b>${left(nx.ms)}</b></span><button type="button" data-a="near" data-q="أقرب مسجد">أقرب مسجد</button></div>`:''}`}
function summary(){if(M==='barr'){const p=here(),c=safe(()=>BS.camp&&BS.camp.ll);return p&&c?'المخيم '+fmtD(hav(p,c)):'احفظ مخيمك'}
 if(M==='safar')return hasRoute()?safe(()=>fmtD(cur.dist||cur.line))||'':'وين رايح؟';const nx=nextPr();return nx?nx.n+' بعد '+left(nx.ms):''}

// ===== البطاقة =====
const C=document.createElement('section');C.id='rfMC';C.setAttribute('aria-label','بطاقة الوضع');C.hidden=true;document.body.appendChild(C);
function paint(){if(!M){C.hidden=true;return}const m=MODES[M],mini=small();
 if(C.classList.contains('mini')!==mini)C.classList.toggle('mini',mini);
 C.innerHTML=`<div class="mcTop"><button type="button" class="mcMode" data-a="pick" aria-label="غيّر الوضع، الحالي ${m.n}">${I(m.ic)}<b>${m.s}</b><svg class="mcCh" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
  ${mini?`<button type="button" class="mcSum" data-a="open" aria-label="افتح البطاقة">${E(summary())}</button>`:''}<button type="button" class="mcMin" data-a="min" aria-expanded="${!mini}" aria-label="${mini?'كبّر البطاقة':'صغّر البطاقة'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${mini?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg></button><button type="button" class="mcMin mcX" data-a="close" aria-label="سكّر البطاقة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  ${mini?'':`<div class="mcBody">${M==='barr'?barr():M==='safar'?safar():mashwar()}</div>`}`;
 place()}
function blocked(){const v=body.dataset.view||'home',cd=$i('card');
 return v!=='home'||body.classList.contains('hmOpen')||['driving','touring','gmode','tourOn'].some(k=>body.classList.contains(k))||(cd&&cd.classList.contains('open')&&v!=='home')||!!$i('rfModePick')||!!$i('wel')||(()=>{const r=$i('res');return!!r&&!r.hidden&&r.offsetHeight>0})()||(document.activeElement===$i('q')&&innerWidth<700)}
function small(){return mini||auto}
function place(){const show=!!M&&!off&&!blocked();if(C.hidden!==!show)C.hidden=!show;
 // نغيّر بس لو فيه فرق فعلي، عشان ما ندخل في حلقة مع مراقبات الصفحة الثانية
 if(!show){if(body.classList.contains('rfMC'))body.classList.remove('rfMC');if(body.style.getPropertyValue('--mcH'))body.style.removeProperty('--mcH');return}
 // نحسب من حدود الحاوية الفعلية (قد تكون أقصر من الشاشة) عشان ما تغطي البطاقة الشريط ولا زر الموقع
 const t=$i('tabs'),tb=t&&getComputedStyle(t).display!=='none'?t.getBoundingClientRect():null,cb0=C.getBoundingClientRect().bottom+(parseFloat(C.style.bottom)||0);
 const line=tb&&tb.top>innerHeight/2?tb.top:innerHeight;const nbv=Math.max(8,Math.round(cb0-(line-8)))+'px';if(C.style.bottom!==nbv)C.style.bottom=nbv;
 const r=C.getBoundingClientRect(),cb=r.bottom+(parseFloat(C.style.bottom)||0);const hv=Math.round(cb-r.top+8)+'px';if(body.style.getPropertyValue('--mcH')!==hv)body.style.setProperty('--mcH',hv);
 // نرفع زر موقعي بس لو البطاقة فوقه فعلاً (في الجوال)، وفي الشاشة العريضة يبقى مكانه
 const lf=document.querySelector('.locfab'),lr=lf&&lf.getBoundingClientRect();const up=!!lr&&lr.width>0&&lr.left<r.right&&lr.right>r.left;if(up!==body.classList.contains('rfMC'))body.classList.toggle('rfMC',up)}
function act(a,el){
 switch(a){
  case'pick':return pick(true,true);
  case'min':if(auto){auto=false;return paint()}mini=!mini;put('rafiq.mcmin',mini?'1':'');return paint();
  case'close':off=true;put('rafiq.mcoff','1');place();return toast('سكّرت البطاقة. ترجّعها من «المزيد» ← «غيّر الوضع»',5000);
  case'open':auto=false;mini=false;put('rafiq.mcmin','');return paint();
  case'bsl':return setView('bsl',true);
  case'camp':return campSave();
  case'fuel':safe(()=>{fu.open=true});if(!hasRoute())toast('حط وجهتك أول، وبعدها حدّد كم يمشي فيك البنزين',5000);return setView('measure',false);
  case'trip':return openTripEntry();
  case'pray':return setView('pray',true);
  case'back':return setView('back',true);
  case'myloc':return sendMyLoc();
  case'search':{const q=$i('q');if(q){q.focus();q.select&&q.select()}return}
  case'route':return setView('measure',false);
  case'prspot':{const ll=routeAt(+el.dataset.f);if(ll)map.setView(ll,12);return}
  case'cams':OV.cams=!OV.cams;ovSave();ovApply();return paint();
  case'traffic':OV.traffic=!OV.traffic;ovSave();ovApply();if(OV.traffic&&map.getZoom()<7)toast('🚦 قرّب على مدينة عشان تشوف الزحمة');return paint();
  case'wx':return wxOpen();
  case'near':return nearQ(el.dataset.q)
 }}
C.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;safe(()=>use('mc_'+b.dataset.a));try{act(b.dataset.a,b)}catch(err){console.error(err)}});

// ===== اختيار الوضع =====
const DRIVE={n:'قيادة الآن',s:'قيادة',ic:'car',d:'سيارتك على الطريق، وتنبيهات الزحمة والإشارات والمطبات والكاميرات ونقاط التفتيش'};
function pick(force,quick){
 if($i('rfModePick'))return;
 let sel=M||'barr';const list=quick?{...MODES,drive:DRIVE}:MODES;
 const W=document.createElement('div');W.id='rfModePick';W.setAttribute('role','dialog');W.setAttribute('aria-modal','true');W.setAttribute('aria-labelledby','rfMPh');
 const draw=()=>{W.innerHTML=`<div class="mpIn"><svg class="mpPin" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c-11 0-20 9-20 20 0 15 20 36 20 36s20-21 20-36C52 13 43 4 32 4z"/><circle cx="32" cy="24" r="8"/></svg>
  <h2 id="rfMPh">${quick?'اختر الوضع':'وش طلعتك اليوم؟'}</h2><p>${quick?'رفيق يجهّز لك الشاشة على قدّ مشوارك':'اختر وحدة، ورفيق يجهّز لك الشاشة على قدّها. تقدر تغيّرها بأي وقت.'}</p>
  <div class="mpList" role="radiogroup" aria-label="الوضع">${Object.entries(list).map(([k,m])=>`<button type="button" role="radio" aria-checked="${k===sel}" data-m="${k}"${k===sel?' class="on"':''}><span class="mpIc">${I(m.ic)}</span><span class="mpTx"><b>${m.n}</b><small>${m.d}</small></span><span class="mpOk" aria-hidden="true">${k===sel?'✓':''}</span></button>`).join('')}</div>
  ${quick?'<button type="button" class="mpGo mpCancel" id="rfMPx">رجوع للخريطة</button>':'<button type="button" class="mpGo" id="rfMPgo">يلا نبدأ</button>'}
  <p class="mpFine">الأدوات الباقية في «المزيد» لمن يبيها</p></div>`;
  W.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{sel=b.dataset.m;if(quick)return done();draw();W.querySelector('[data-m="'+sel+'"]').focus()});
  if(quick)W.querySelector('#rfMPx').onclick=()=>close();else W.querySelector('#rfMPgo').onclick=done};
 const close=()=>{W.remove();paint();document.removeEventListener('keydown',esc,true)};
 const done=()=>{if(sel==='drive'){close();safe(()=>use('mode_drive'));return safe(()=>startDrive())}M=sel;put('rafiq.mode',M);off=false;put('rafiq.mcoff','');put('rafiq.welcome','1');safe(()=>use('mode_'+M));W.remove();paint();document.removeEventListener('keydown',esc,true)};
 const esc=e=>{if(e.key==='Escape'&&(M||quick)){e.preventDefault();close()}};
 document.addEventListener('keydown',esc,true);
 document.body.appendChild(W);draw();place();setTimeout(()=>{const b=W.querySelector('[aria-checked="true"]');b&&b.focus()},50)}
window.rfModePick=q=>pick(true,!!q);
window.rfModeGet=()=>M;

// أول فتحة: نسأل عن الوضع بدل شاشة الترحيب (والترحيب يبقى في الإعدادات)
const deep=/[#&](g|G|c|k|trip|import)=|RM1:|#install/.test(location.hash);
// نخلي صقر الافتتاح يطير أول (يبدأ بعد التحميل بـ 0.9 ث)، وبعدها نسأل
const bird=()=>!!document.querySelector('img[src="falcon-wide.svg"]');
function askWhenFree(n){if(M||$i('wel'))return;if((bird()||n<4)&&n<26)return setTimeout(()=>askWhenFree(n+1),300);pick(false)}
if(!M&&!deep&&!navigator.webdriver){if(document.readyState==='complete')askWhenFree(0);else addEventListener('load',()=>askWhenFree(0),{once:true})}
else if(!M&&navigator.webdriver){M='';}
paint();
new MutationObserver(()=>place()).observe(body,{attributes:true,attributeFilter:['data-view','class']});
const cd=$i('card');if(cd)new MutationObserver(()=>place()).observe(cd,{attributes:true,attributeFilter:['class']});
addEventListener('resize',()=>place());
safe(()=>map.on('dragstart',()=>{if(!M||C.hidden||small()||C.contains(document.activeElement))return;auto=true;paint()}));
C.addEventListener('keydown',e=>{if(e.key==='Escape'&&!small()){auto=true;paint();C.querySelector('.mcMin')?.focus()}});
const rs=$i('res');if(rs)new MutationObserver(()=>place()).observe(rs,{attributes:true,childList:true,attributeFilter:['hidden','class','style']});
const qq=$i('q');if(qq){qq.addEventListener('focus',()=>place());qq.addEventListener('blur',()=>setTimeout(place,150))}
setInterval(()=>{if(!document.hidden&&!C.hidden&&!C.contains(document.activeElement))paint()},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
})();
