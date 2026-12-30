// رفيق المشوار: شاشة البوصلة ومخيمي والسيارة، والأماكن
// ================= المرحلة 1: شاشة البوصلة ومخيمي والسيارة ولصق/إرسال الموقع =================
const BS={t:LSj('rafiq.bsT',null),car:LSj('rafiq.car',null),camp:LSj('rafiq.camp',null),pts:LSj('rafiq.pts',[]),raf:0,menu:'',wx:null,wxAt:0,mk:{}};
const bsSave=()=>{LS.set('rafiq.bsT',JSON.stringify(BS.t));LS.set('rafiq.car',JSON.stringify(BS.car));LS.set('rafiq.camp',JSON.stringify(BS.camp));LS.set('rafiq.pts',JSON.stringify(BS.pts))};
const bsDirs=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],bsDir=b=>bsDirs[Math.round(((b%360)+360)%360/45)%8];
// صيغة درجات ودقائق مثل 24°49.915'N
function ddm(v,pos,neg){const a=Math.abs(v),d=Math.floor(a),m=(a-d)*60;return d+'°'+m.toFixed(3)+"'"+(v>=0?pos:neg)}
const llDDM=ll=>ddm(ll[0],'N','S')+' '+ddm(ll[1],'E','W');
// يقرا الإحداثيات من أي نص: عشري، درجات ودقائق، درجات ودقائق وثواني، روابط قوقل وأبل والواتساب
function parseLL(raw){let s=String(raw||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/[،؛]/g,',').replace(/[″“”]/g,'"').replace(/[′‘’]/g,"'").replace(/º/g,'°');
  const fix=(a,b)=>{if(!isFinite(a)||!isFinite(b))return null;if(Math.abs(a)>90&&Math.abs(b)<=90)[a,b]=[b,a];
    // مقلوبة داخل المملكة: خط الطول (34-56) قبل خط العرض (16-33)
    if(a>34&&a<56.5&&b>16&&b<33)[a,b]=[b,a];if(Math.abs(a)>90||Math.abs(b)>180)return null;return[+a.toFixed(6),+b.toFixed(6)]};
  let m=s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/[?&](?:q|ll|query|destination|daddr|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i)||s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if(m)return fix(+m[1],+m[2]);
  // درجات/دقائق/ثواني مع اتجاه
  const re=/(\d{1,3})\s*[°d\s]\s*(\d{1,2}(?:\.\d+)?)\s*['m]?\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|''|s)?)?\s*([NSEWشجقغ])?/gi,parts=[];let x;
  if(/°|'|"/.test(s)){while((x=re.exec(s))&&parts.length<2){let v=+x[1]+(+x[2]||0)/60+(+x[3]||0)/3600;const h=(x[4]||'').toUpperCase();if(h==='S'||h==='W'||h==='ج'||h==='غ')v=-v;parts.push({v,h})}
    if(parts.length===2){let[a,b]=parts;if(/[EWقغ]/i.test(a.h||'')&&/[NSشج]/i.test(b.h||''))[a,b]=[b,a];return fix(a.v,b.v)}}
  const n=s.match(/-?\d{1,3}\.\d{3,}/g);if(n&&n.length>=2)return fix(+n[0],+n[1]);return null}
function bsMarks(){try{for(const[k,o]of Object.entries({car:BS.car,camp:BS.camp,t:BS.t&&(BS.t.k==='paste'||BS.t.k==='pt')?BS.t:null})){
    if(BS.mk[k]){map.removeLayer(BS.mk[k]);BS.mk[k]=null}if(!o||!o.ll)continue;
    const em=k==='car'?'🚙':k==='camp'?'⛺':'🎯';BS.mk[k]=L.marker(o.ll,{icon:L.divIcon({className:'',html:`<div class="bsmk ${k}">${em}</div>`,iconSize:[34,34],iconAnchor:[17,17]}),zIndexOffset:800,title:o.n||''}).addTo(map)}}catch(e){}}
function bsTarget(ll,n,k){BS.t={ll,n:String(n||'نقطة').slice(0,40),k:k||'pt',at:Date.now()};bsSave();bsMarks();use('bs_target_'+(k||'pt'));
  try{window.__cmp&&__cmp.start()}catch(e){}if(view!=='bsl')setView('bsl',true);else render();speak('البوصلة تأشر على '+BS.t.n)}
async function bsHere(){const ll=myPos||await getFix(10000);if(!ll){toast('ما قدرت أحدد موقعك. اسمح بالموقع وجرّب مرة ثانية');return null}return ll}
async function carSave(){const ll=await bsHere();if(!ll)return;BS.car={ll,t:Date.now()};bsSave();bsMarks();toast('🚙 حفظت مكان السيارة');speak('حفظت مكان السيارة');use('car_save');if(view==='bsl')render()}
async function campSave(){const ll=await bsHere();if(!ll)return;BS.camp={ll,t:Date.now(),chk:null};bsSave();bsMarks();toast('⛺ حفظنا مخيمك، نفحصه الحين');use('camp_save');if(view==='bsl')render();campCheck(true)}
// فحص المخيم: قربه من مجاري الأودية (OpenStreetMap) والمطر المتوقع خلال 48 ساعة (Open-Meteo)
async function campCheck(loud){const C=BS.camp;if(!C)return;C.busy=1;if(view==='bsl')render();const[la,lo]=C.ll;
  const ovq=`[out:json][timeout:20];(way["waterway"~"^(wadi|river|stream|canal|drain|ditch)$"](around:2500,${la},${lo});way["natural"="valley"](around:1500,${la},${lo}););out geom;`;
  const pR=(async()=>{try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=precipitation,precipitation_probability&timeformat=unixtime&forecast_days=3`);if(!r.ok)throw 0;
      const j=await r.json(),t=j.hourly.time,now=Date.now()/1000;let mm=0,pr=0;for(let i=0;i<t.length;i++){if(t[i]<now-3600||t[i]>now+48*3600)continue;mm+=+j.hourly.precipitation[i]||0;pr=Math.max(pr,+j.hourly.precipitation_probability[i]||0)}return{mm:+mm.toFixed(1),pr}}catch(e){return null}})();
  const pW=(async()=>{const el=await overpass(ovq);if(!el)return null;let best=Infinity,name='';const kx=111320*Math.cos(la*Math.PI/180),ky=110540;
      for(const w of el){const g=w.geometry||[];for(let i=1;i<g.length;i++){const ax=(g[i-1].lon-lo)*kx,ay=(g[i-1].lat-la)*ky,bx=(g[i].lon-lo)*kx,by=(g[i].lat-la)*ky,dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
          let u=L2?-(ax*dx+ay*dy)/L2:0;u=Math.max(0,Math.min(1,u));const d=Math.hypot(ax+u*dx,ay+u*dy);if(d<best){best=d;name=(w.tags&&(w.tags['name:ar']||w.tags.name))||''}}}
      return{d:isFinite(best)?Math.round(best):null,name}})();
  const[R,W]=await Promise.all([pR,pW]);const wd=W?W.d:undefined,mm=R?R.mm:null,pr=R?R.pr:null;
  let lv='ok',msg;const near=wd!=null&&wd<300,mid=wd!=null&&wd<800,rain=mm!=null&&(mm>=1||pr>=50),heavy=mm!=null&&(mm>=8||pr>=75);
  if(near&&heavy)lv='bad';else if((near&&rain)||(mid&&heavy))lv='warn';else if(near||rain)lv='note';
  const wTxt=W==null?'ما قدرت أفحص الأودية (النت ضعيف)':wd==null?'مخيمك بعيد عن مجاري الأودية المعروفة':'أقرب مجرى وادي'+(W.name?' («'+W.name+'»)':'')+' يبعد '+fmtD(wd);
  const rTxt=R==null?'وما قدرت أجيب توقعات المطر':mm<0.2&&pr<30?'وما فيه مطر متوقع خلال 48 ساعة':'والمتوقع خلال 48 ساعة: '+mm+' ملم مطر (احتمال '+pr+'%)';
  msg=wTxt+'، '+rTxt+'.';if(lv==='bad')msg='⚠️ خطر سيل: '+msg+' انقل المخيم لمكان أعلى وبعيد عن مجرى الوادي.';else if(lv==='warn')msg='انتبه: '+msg+' راقب الأجواء، وخلك جاهز تنقل.';
  C.chk={lv,msg,at:Date.now(),wd:wd??null,mm,pr};delete C.busy;bsSave();if(view==='bsl')render();use('camp_check_'+lv);
  if(loud||lv==='bad'||lv==='warn'){toast((lv==='ok'||lv==='note'?'✅ ':'⚠️ ')+msg,8000);if(lv==='bad'||lv==='warn')speak(msg)}}
// يعيد الفحص كل 3 ساعات والتطبيق مفتوح
setInterval(()=>{if(BS.camp&&!document.hidden&&(!BS.camp.chk||Date.now()-BS.camp.chk.at>3*3600e3))campCheck(false)},10*60e3);
// روابط قوقل ماب: الطويلة فيها الإحداثيات، والقصيرة (maps.app.goo.gl) يفكها الخادم
const GLINK=/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs|(?:www\.|maps\.)?google\.[a-z.]{2,6}\/maps|maps\.google\.[a-z.]{2,6})[^\s<>"'،]*/i;
async function linkLL(txt){const m=String(txt||'').match(GLINK);if(!m)return null;try{const r=await RafiqConfig.workerFetch('/link?u='+encodeURIComponent(m[0].slice(0,600)),{cache:'no-store'});if(!r.ok)return{err:r.status};const j=await r.json();
  if(Array.isArray(j.ll)&&j.ll.length===2&&isFinite(+j.ll[0])&&isFinite(+j.ll[1])&&Math.abs(+j.ll[0])<=90&&Math.abs(+j.ll[1])<=180)return{ll:[+j.ll[0],+j.ll[1]],name:String(j.name||'').slice(0,80)};return{err:404}}catch(e){return{err:0}}}
async function pasteLoc(txt){if(txt==null){try{txt=await navigator.clipboard.readText()}catch(e){txt=''}}let ll=parseLL(txt),nm='الموقع الملصوق';
  if(ll)try{const pm=decodeURIComponent(String(txt).match(GLINK)?.[0]||'').match(/\/maps\/place\/([^/@?]+)/);const pn=pm&&pm[1].replace(/\+/g,' ').trim();if(pn&&!/^-?\d/.test(pn))nm=pn}catch(e){}
  if(!ll&&GLINK.test(String(txt||''))){toast('🔗 أفتح الرابط…',4000);const r=await linkLL(txt);if(r&&r.ll){ll=r.ll;if(r.name)nm=r.name}else{toast(r&&r.err===429?'طلبات كثيرة، جرّب بعد دقيقة':r&&r.err===404?'الرابط ما فيه موقع واضح. افتحه في قوقل ماب، واضغط مطوّل على المكان وانسخ الإحداثيات':'ما قدرت أفتح الرابط الحين، تأكد من النت وجرّب مرة ثانية',6000);return}}
  if(!ll){BS.menu='paste';if(view!=='bsl')setView('bsl',true);else render();setTimeout(()=>{const f=$('bsPasteT');if(f){if(txt)f.value=txt;f.focus()}},200);if(txt)toast('ما لقيت إحداثيات واضحة في النص، الصقها هنا');return}
  BS.menu='';bsTarget(ll,nm,'paste');map.setView(ll,Math.max(map.getZoom(),14));toast('📋 '+llDDM(ll))}
async function sendMyLoc(){const ll=await bsHere();if(!ll)return;use('send_loc');
  const t=`📍 موقعي الحين:\nhttps://maps.google.com/?q=${ll[0].toFixed(6)},${ll[1].toFixed(6)}\n${llDDM(ll)}${window.__alt!=null?'\nالارتفاع: '+Math.round(__alt)+' م':''}\n— رفيق المشوار`;
  await shareText('موقعي',t)}
function bsHead(){try{const sp=+window.mySpd||0,c=window.__cmp&&__cmp.get(),d=window.__drvRef&&__drvRef();if(d&&typeof d.head==='number'&&!isNaN(d.head)&&sp>2.5)return{h:d.head,s:'gps'};if(c&&typeof c.head==='number'&&c.src)return{h:c.head,s:'mag'}}catch(e){}return null}
function nextFajr(ll){const now=Date.now();let p=prayers(ll[0],ll[1],now);if(p.fajr<=now)p=prayers(ll[0],ll[1],now+864e5);return p.fajr-now}
async function bsWx(ll){if(BS.wx!=null&&Date.now()-BS.wxAt<30*60e3)return;BS.wxAt=Date.now();try{const j=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ll[0].toFixed(3)}&longitude=${ll[1].toFixed(3)}&current=temperature_2m`)).json();BS.wx=Math.round(j.current.temperature_2m);if(view==='bsl')bsTick(true)}catch(e){}}
function bsTick(force){const R=$('bsRing');if(view!=='bsl'||!R){BS.raf=0;return}const me=myPos,H=bsHead(),T=BS.t;
  R.setAttribute('transform',`rotate(${H?-H.h:0} 100 100)`);const N=$('bsNeedle');
  if(T&&me){const b=brg(me,T.ll),d=hav(me,T.ll);N.setAttribute('transform',`rotate(${H?b-H.h:b} 100 100)`);N.style.opacity=1;
    if(force||!bsTick.n||Date.now()-bsTick.n>700){bsTick.n=Date.now();const de=$('bsDist'),ee=$('bsEta');if(de)de.innerHTML=d<5?'وصلت 🎉':fmtDh(d);const sp=(+window.mySpd||0)>1.5?+window.mySpd:1.25;if(ee)ee.textContent='⏱ '+fmtT(d/sp)+((+window.mySpd||0)>1.5?'':' مشي');
      const tb=$('bsTb');if(tb)tb.innerHTML=`<small>اتجاه الهدف</small><b>${Math.round(b)}°</b><span>${bsDir(b)}</span>`;}}
  else{N.style.opacity=T?.35:0}
  if(force||!bsTick.m||Date.now()-bsTick.m>1000){bsTick.m=Date.now();
    const hd=$('bsHd');if(hd)hd.textContent=H?Math.round(H.h)+'° '+bsDir(H.h)+(H.s==='gps'?' 🚗':''):'البوصلة متوقفة';
    if(me){const car=$('bsCar');if(car)car.innerHTML=`<small>🚙 السيارة</small><b>${BS.car?(hav(me,BS.car.ll)<5?'هنا':fmtDh(hav(me,BS.car.ll))):'—'}</b>`;
      const fj=$('bsFj');if(fj)fj.innerHTML=`<small>الفجر بعد</small><b>${esc(fmtLeft(nextFajr(me)))}</b>`;
      const lle=$('bsLL'),ae=$('bsAlt');if(lle)lle.textContent=llDDM(me);if(ae)ae.textContent=(window.__alt!=null?'الارتفاع '+Math.round(__alt)+' م · ':'')+'دقة ±'+Math.round(myAcc||0)+' م';bsWx(me)}
    const w=$('bsWx');if(w)w.textContent=BS.wx!=null?BS.wx+'°':''}
  BS.raf=requestAnimationFrame(()=>bsTick())}
function bsCompassSVG(){let t='';for(let d=0;d<360;d+=10){const big=d%30===0;t+=`<line x1="100" y1="${big?13:15}" x2="100" y2="21" transform="rotate(${d} 100 100)" stroke="${big?'#e9d28f':'#8b7748'}" stroke-width="${big?1.8:1}"/>`}
  const L=(c,a,col)=>`<text x="100" y="38" transform="rotate(${a} 100 100)" text-anchor="middle" font-size="15" font-weight="800" fill="${col}" font-family="Readex Pro,Tajawal,sans-serif">${c}</text>`;
  return`<svg viewBox="0 0 200 200" class="bsc" aria-hidden="true"><defs><linearGradient id="bsG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbefc4"/><stop offset=".35" stop-color="#d9bc6a"/><stop offset=".6" stop-color="#8f6d2b"/><stop offset="1" stop-color="#e3c97f"/></linearGradient>
    <radialGradient id="bsD" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#1f2c5e"/><stop offset="1" stop-color="#070c24"/></radialGradient>
    <linearGradient id="bsN" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7d58a"/><stop offset=".5" stop-color="#f7d58a"/><stop offset=".5" stop-color="#b9862f"/><stop offset="1" stop-color="#b9862f"/></linearGradient></defs>
    <circle cx="100" cy="100" r="96" fill="url(#bsD)" stroke="url(#bsG)" stroke-width="4"/>
    <g id="bsRing">${t}${L('ش',0,'#ff6b5a')}${L('ق',90,'#e9d28f')}${L('ج',180,'#e9d28f')}${L('غ',270,'#e9d28f')}</g>
    <path d="M100 2 l6 9 h-12z" fill="#e9d28f"/>
    <g id="bsNeedle" style="opacity:0;transition:opacity .3s"><path d="M100 30 L116 108 L100 98 L84 108 Z" fill="url(#bsN)" stroke="#5c4316" stroke-width=".8"/><path d="M100 98 L116 108 L100 170 L84 108Z" fill="#2a3566" opacity=".55"/></g>
    <circle cx="100" cy="100" r="7" fill="url(#bsG)"/><circle cx="100" cy="100" r="2.6" fill="#1b2347"/></svg>`}
// ================= المرحلة 2: الأماكن (أماكني + حولي) وحفظ النقطة =================
const PCAT={pin:['📍','مكان'],star:['⭐','مميز'],camp:['⛺','مخيم'],warn:['⚠️','تحذير'],water:['💧','ماء'],view:['🏞️','منظر'],fuel:['⛽','وقود'],car:['🚙','سيارة']};
const PNEAR={
  water:{e:'💧',n:'ماء',q:['nwr["natural"="spring"]','nwr["man_made"="water_well"]','nwr["amenity"="drinking_water"]','nwr["amenity"="water_point"]','nwr["man_made"="water_tap"]','nwr["man_made"="water_tower"]']},
  fuel:{e:'⛽',n:'وقود',q:['nwr["amenity"="fuel"]']},
  fix:{e:'🔧',n:'صيانة',r:25000,q:['nwr["shop"="car_repair"]','nwr["shop"="tyres"]','nwr["craft"="car_repair"]','nwr["amenity"="car_wash"]']},
  land:{e:'⛰️',n:'معالم',q:['node["natural"="peak"]["name"]','nwr["tourism"~"^(attraction|viewpoint)$"]','nwr["historic"]["name"]','nwr["natural"~"^(cave_entrance|arch|rock|valley|sand)$"]["name"]']},
  mosque:{e:'🕌',n:'مساجد',r:6000,q:['nwr["amenity"="place_of_worship"]["religion"="muslim"]']},
  shop:{e:'🛒',n:'تموين',r:15000,q:['nwr["shop"~"^(supermarket|convenience|greengrocer|butcher)$"]']},
  food:{e:'🍽️',n:'مطاعم ومقاهي',r:6000,q:['nwr["amenity"~"^(restaurant|fast_food|cafe|ice_cream)$"]','nwr["shop"~"^(bakery|pastry|confectionery)$"]']},
  pharm:{e:'💊',n:'صيدليات وصحة',r:10000,q:['nwr["amenity"~"^(pharmacy|hospital|clinic|doctors|dentist)$"]','nwr["healthcare"]["name"]']},
  bank:{e:'🏦',n:'بنوك وصرافات',r:10000,q:['nwr["amenity"~"^(bank|atm|bureau_de_change)$"]']},
  store:{e:'🛍️',n:'محلات',r:5000,q:['nwr["shop"]["shop"!~"^(supermarket|convenience|greengrocer|butcher|car_repair|tyres|bakery|pastry|confectionery)$"]']}};
const PL={tab:LS.get('rafiq.plTab','near'),f:'all',q:'',near:null,nearAt:0,nearKey:'',busy:false,form:null,fmt:LS.get('rafiq.llFmt','ddm')};
function plKind(t){t=t||{};if(t.amenity==='fuel')return'fuel';if(/^(restaurant|fast_food|cafe|ice_cream)$/.test(t.amenity)||/^(bakery|pastry|confectionery)$/.test(t.shop))return'food';if(/^(pharmacy|hospital|clinic|doctors|dentist)$/.test(t.amenity)||t.healthcare)return'pharm';if(/^(bank|atm|bureau_de_change)$/.test(t.amenity))return'bank';if(t.amenity==='car_wash')return'fix';if(t.shop&&!/^(supermarket|convenience|greengrocer|butcher|car_repair|tyres)$/.test(t.shop))return'store';if(/^(spring)$/.test(t.natural)||/^(water_well|water_tap|water_tower)$/.test(t.man_made)||/^(drinking_water|water_point)$/.test(t.amenity))return'water';
  if(t.shop==='car_repair'||t.shop==='tyres'||t.craft==='car_repair')return'fix';if(t.amenity==='place_of_worship')return'mosque';if(/^(supermarket|convenience|greengrocer|butcher)$/.test(t.shop))return'shop';return'land'}
function plLabel(t,k){t=t||{};const m={spring:'عين ماء',water_well:'بئر',drinking_water:'ماء شرب',water_point:'نقطة ماء',water_tap:'حنفية ماء',water_tower:'خزان ماء',peak:'قمة',viewpoint:'إطلالة',attraction:'معلم',cave_entrance:'كهف',arch:'قوس صخري',rock:'صخرة',valley:'وادي',sand:'رمال',fuel:'محطة وقود',car_repair:'صيانة سيارات',tyres:'بنشر وإطارات',supermarket:'سوبرماركت',convenience:'بقالة',place_of_worship:'مسجد',greengrocer:'خضار وفواكه',butcher:'ملحمة',car_wash:'مغسلة سيارات',restaurant:'مطعم',fast_food:'وجبات سريعة',cafe:'مقهى',ice_cream:'آيس كريم',bakery:'مخبز',pastry:'حلويات',confectionery:'حلويات',pharmacy:'صيدلية',hospital:'مستشفى',clinic:'عيادة',doctors:'عيادة',dentist:'أسنان',bank:'بنك',atm:'صراف آلي',bureau_de_change:'صرافة',clothes:'ملابس',mobile_phone:'جوالات',electronics:'إلكترونيات',furniture:'أثاث',hardware:'أدوات',perfumery:'عطور',jewelry:'مجوهرات',optician:'نظارات',books:'مكتبة',hairdresser:'حلاق',beauty:'تجميل',laundry:'مغسلة ملابس',dry_cleaning:'مغسلة ملابس',mall:'مجمع تجاري',department_store:'محل كبير',gift:'هدايا',toys:'ألعاب',cosmetics:'تجميل',tailor:'خياط',shoes:'أحذية',sports:'رياضة'};
  return m[t.natural]||m[t.man_made]||m[t.amenity]||m[t.tourism]||m[t.shop]||m[t.craft]||(t.historic?'موقع تاريخي':t.shop?'محل':t.healthcare?'صحة':PNEAR[k].n)}
async function plLoadNear(force){const me=myPos||await getFix(9000);if(!me){toast('ما قدرت أحدد موقعك');return}
  const f=PL.f,key=f+':'+me[0].toFixed(2)+','+me[1].toFixed(2);if(!force&&PL.near&&PL.nearKey===key&&Date.now()-PL.nearAt<10*60e3)return;
  PL.busy=true;if(view==='plc')render();const cats=f==='all'?['water','fuel','fix','land']:[f],R=c=>PNEAR[c].r||50000;
  const q=`[out:json][timeout:25];(${cats.flatMap(c=>PNEAR[c].q.map(x=>`${x}(around:${R(c)},${me[0]},${me[1]});`)).join('')});out center tags 600;`;
  const [el,ov,gp]=await Promise.all([overpass(q),ovNear(me,f==='all'?['fuel','fix']:[f]),gpNear(me,f)]);PL.busy=false;if(!el&&!ov.length&&!gp.length){toast('ما قدرت أجيب الأماكن، تأكد من النت');if(view==='plc')render();return}
  const seen=new Set();PL.near=(el||[]).map(e=>{const la=e.lat??(e.center&&e.center.lat),lo=e.lon??(e.center&&e.center.lon);if(la==null)return null;const t=e.tags||{},k=plKind(t),nm=t['name:ar']||t.name||t.brand||'';
      const id=(nm||k)+la.toFixed(3)+lo.toFixed(3);if(seen.has(id))return null;seen.add(id);return{ll:[la,lo],n:nm||plLabel(t,k),lab:plLabel(t,k),k,d:hav(me,[la,lo]),b:brg(me,[la,lo])}})
    .filter(Boolean);const osm=PL.near.filter(p=>!gp.some(g=>ovSame(g,p))),ov2=ov.filter(o=>!osm.some(p=>ovSame(p,o))&&!gp.some(g=>ovSame(g,o)));PL.near=gp.concat(osm,ov2).sort((a,b)=>a.d-b.d).slice(0,60);PL.ovN=PL.near.filter(p=>p.src==='ov').length;PL.gN=PL.near.filter(p=>p.src==='g'||p.src==='tt').length;PL.nearAt=Date.now();PL.nearKey=key;use('places_near_'+f);if(view==='plc')render()}
function ptMarks(){try{(BS.mk.pts||[]).forEach(m=>map.removeLayer(m));BS.mk.pts=BS.pts.map(p=>L.marker(p.ll,{icon:L.divIcon({className:'',html:`<div class="bsmk pt">${(PCAT[p.c]||PCAT.pin)[0]}</div>`,iconSize:[30,30],iconAnchor:[15,15]}),title:p.n,zIndexOffset:700})
    .on('click',()=>bsTarget(p.ll,p.n,'pt')).addTo(map))}catch(e){}}
// تحويل الإحداثيات بين الصيغ الثلاث
function llParts(v,fmt){const a=Math.abs(v),d=Math.floor(a),mf=(a-d)*60,m=Math.floor(mf),s=(mf-m)*60;return fmt==='dd'?[v.toFixed(6)]:fmt==='ddm'?[String(d),mf.toFixed(3)]:[String(d),String(m),s.toFixed(1)]}
function llFromParts(p,fmt,neg){const n=p.map(x=>+String(x).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace('٫','.'));if(n.some(x=>!isFinite(x)))return NaN;
  let v=fmt==='dd'?n[0]:fmt==='ddm'?n[0]+n[1]/60:n[0]+n[1]/60+n[2]/3600;return neg?-Math.abs(v):v}
function plFormLL(){const F=PL.form,fmt=PL.fmt,g=id=>[...document.querySelectorAll('[data-'+id+']')].map(i=>i.value);const la=llFromParts(g('fla'),fmt,false),lo=llFromParts(g('flo'),fmt,false);
  return isFinite(la)&&isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180?[+la.toFixed(6),+lo.toFixed(6)]:null}
function plCoordInputs(ll){const fmt=PL.fmt,a=llParts(ll[0],fmt),b=llParts(ll[1],fmt),w=fmt==='dd'?['']:fmt==='ddm'?['°',"'"]:['°',"'",'"'];
  const row=(arr,k)=>`<div class="plC">${arr.map((v,i)=>`<input class="in" inputmode="decimal" data-${k}="${i}" value="${esc(v)}"><span>${w[i]}</span>`).join('')}</div>`;
  return`<label class="fine">خط العرض (شمال N)</label>${row(a,'fla')}<label class="fine">خط الطول (شرق E)</label>${row(b,'flo')}`}
const invq={list:[],next:''};

// ===== محلات Overture Maps (بيانات مفتوحة: ميتا ومايكروسوفت وFoursquare وغيرهم) مقسمة مربعات 0.1° =====
const OVT=RafiqRuntime.createBatchCache({ttlMs:3600000,retryMs:30000,maxEntries:32,maxWeight:60000,weight:v=>v.length,batchSize:4,maxConcurrent:2,maxPending:128,load:keys=>Promise.all(keys.map(async k=>{
  if(!/^-?\d+_-?\d+$/.test(k))return null;const[la,lo]=k.split('_').map(Number);if(Math.abs(la)>900||Math.abs(lo)>1800)return [];
  const{status,data}=await RafiqRuntime.fetchJSON('data/ov/'+k+'.json');return status===404?[]:Array.isArray(data)?data:null
}))});const OVKL={fuel:'محطة وقود',fix:'صيانة سيارات',mosque:'مسجد',pharm:'صحة',food:'مطعم أو مقهى',shop:'تموين',bank:'بنك أو صراف',store:'محل'};
const OVC={"pharmacy and drug store":"صيدلية",restaurant:'مطعم','fast food restaurant':'وجبات سريعة',cafe:'مقهى','coffee shop':'مقهى',bakery:'مخبز',pharmacy:'صيدلية',hospital:'مستشفى',clinic:'عيادة',dentist:'أسنان',atm:'صراف آلي',bank:'بنك',supermarket:'سوبرماركت','grocery store':'بقالة','convenience store':'بقالة','gas station':'محطة وقود','car wash':'مغسلة سيارات','automotive repair':'صيانة سيارات','tire shop':'بنشر وإطارات',mosque:'مسجد','clothing store':'ملابس','mobile phone store':'جوالات','electronics store':'إلكترونيات','furniture store':'أثاث','hardware store':'أدوات','jewelry store':'مجوهرات',barber:'حلاق','beauty salon':'تجميل',laundry:'مغسلة ملابس','shopping mall':'مجمع تجاري','dessert shop':'حلويات','juice bar':'عصيرات','ice cream shop':'آيس كريم','books music and video store':'مكتبة','office supply store':'مكتبة'};
async function ovTile(k){return (await OVT.get([k]))[0]||[]}
async function ovNear(me,kinds){try{const R=kinds.length===1?(PNEAR[kinds[0]].r||50000):25000,dl=Math.min(3,Math.ceil(R/11000)),la=Math.floor(me[0]*10),lo=Math.floor(me[1]*10),ks=[];
  for(let i=-dl;i<=dl;i++)for(let j=-dl;j<=dl;j++)ks.push((la+i)+'_'+(lo+j));const ts=await Promise.all(ks.map(ovTile)),out=[];
  for(const t of ts)for(const [a,b,n,k,c] of t){if(!kinds.includes(k))continue;const ll=[a,b],d=hav(me,ll);if(d>R)continue;out.push({ll,n,lab:OVC[c]||OVKL[k],k,d,b:brg(me,ll),src:'ov'})}
  return out}catch(e){return[]}}
const ovNorm=s=>normAr(String(s||'').toLowerCase()).replace(/\s+/g,'');
function ovSame(p,o){const d=hav(p.ll,o.ll);if(d<40&&p.k===o.k)return true;if(d>200)return false;const a=ovNorm(p.n),b=ovNorm(o.n);return a.length>2&&b.length>2&&(a.includes(b)||b.includes(a))}

// ===== محلات قوقل (Google Places الرسمي عن طريق خادم رفيق؛ المفتاح ما يطلع للجوال) =====
const GPK=new Set(['fuel','fix','mosque','food','pharm','bank','shop','store']),GPC=new Map();
const GPP=new Map();
async function gpNear(me,f){if(!AI_URL||!GPK.has(f)||!navigator.onLine)return[];const key=f+':'+me[0].toFixed(3)+','+me[1].toFixed(3);
  // طلب واحد بس لنفس المكان حتى لو انطلب مرتين بنفس اللحظة
  if(GPP.has(key)){await GPP.get(key);if(GPC.has(key))return GPC.get(key).map(p=>({...p,d:hav(me,p.ll),b:brg(me,p.ll)}));return[]}
  let rel;GPP.set(key,new Promise(r=>rel=r));try{return await gpFetch(me,f,key)}finally{rel();GPP.delete(key)}}
async function gpFetch(me,f,key){if(!AI_URL)return [];
  // نفس الجلسة بس (شروط قوقل ما تسمح نخزّن نتائجهم)
  if(GPC.has(key))return GPC.get(key).map(p=>({...p,d:hav(me,p.ll),b:brg(me,p.ll)}));
  try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);
    const r=await RafiqConfig.workerFetch('/places?lat='+me[0].toFixed(5)+'&lng='+me[1].toFixed(5)+'&k='+f+'&r='+Math.min(50000,PNEAR[f].r||50000),{signal:ac.signal});clearTimeout(t);
    if(!r.ok){const j=await r.json().catch(()=>({}));if(j.error==='daily'&&!gpNear.told){gpNear.told=1;toast('خلص حد قوقل لليوم، أعرض لك المصادر المفتوحة',4000)}return[]}
    const j=await r.json(),src=j.src==='tt'?'tt':'g',TTL={'petrol station':'محطة وقود','café/pub':'مقهى','cafe/pub':'مقهى','pharmacy':'صيدلية','hospital':'مستشفى','doctor':'عيادة','dentist':'أسنان','place of worship':'مسجد','bank':'بنك','cash dispenser':'صراف آلي','car wash':'مغسلة سيارات','repair facility':'صيانة سيارات'},lb=p=>src==='tt'?(TTL[String(p.t).toLowerCase()]||OVC[String(p.t).toLowerCase()]||OVKL[f]):(p.t||PNEAR[f].n),out=(j.places||[]).map(p=>({ll:[p.la,p.lo],n:p.n||lb(p),lab:lb(p)+(p.tmp?' · مغلق مؤقتاً':''),k:f,src,gid:p.id,ad:p.ad}));
    GPC.set(key,out);return out.map(p=>({...p,d:hav(me,p.ll),b:brg(me,p.ll)}))}catch(e){return[]}}
