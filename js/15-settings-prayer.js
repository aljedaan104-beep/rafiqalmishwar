// رفيق المشوار: الألوان والمظهر، النسخة الاحتياطية، الاستيراد، الأذونات، الصلاة، المنبهات، الشريط تحت
// ===== ألوان الخريطة بطابع «ليل البر»: رملي هادي بالنهار، وكحلي الشعار عند اختيار الوضع الليلي =====
let palNight=null;
function mapDark(){return document.body.classList.contains('drvnight')}
function mapPal(force){const g=typeof vec!=='undefined'&&vec.gl;if(!g)return;let m;try{m=g.getMaplibreMap()}catch(e){return}if(!m||!m.isStyleLoaded())return;
  const night=mapDark();if(!force&&palNight===night)return;palNight=night;
  const C=night?{bg:'#121A31',land:'#172040',res:'#1A2446',bld:'#222C52',water:'#0B2545',green:'#16303A',sand:'#1E2440',mw:'#9C7631',prim:'#4A4F6A',road:'#2C3658',cas:'#0F1630',txt:'#C9D1E6',halo:'#0F1630'}
                :{bg:'#F4EDE1',land:'#F1E9DB',res:'#ECE3D3',bld:'#E3D8C5',water:'#B5D0E3',green:'#DCE4C6',sand:'#F1E2C0',mw:'#EDB453',prim:'#F7D795',road:'#FFFFFF',cas:'#E2D6C1',txt:'#3B3F4C',halo:'#FFFCF7'};
  const set=(id,p,v)=>{try{m.setPaintProperty(id,p,v)}catch(e){}};
  for(const l of m.getStyle().layers||[]){const id=l.id;
    if(l.type==='background')set(id,'background-color',C.bg);
    else if(l.type==='fill'){if(/water|ocean|lake|river/.test(id))set(id,'fill-color',C.water);else if(/building/.test(id))set(id,'fill-color',C.bld);else if(/park|wood|grass|forest|green|farm|scrub|wetland/.test(id))set(id,'fill-color',C.green);else if(/sand|beach|desert|bare/.test(id))set(id,'fill-color',C.sand);else if(/residential|landuse|landcover|urban/.test(id))set(id,'fill-color',C.res)}
    else if(l.type==='line'){if(/water|river|stream|canal/.test(id)){set(id,'line-color',C.water)}else if(/casing/.test(id))set(id,'line-color',C.cas);
      else if(/motorway|trunk/.test(id))set(id,'line-color',C.mw);else if(/primary|secondary/.test(id))set(id,'line-color',C.prim);else if(/road|street|minor|tertiary|service|track|path/.test(id)&&!/rail|ferry|boundary/.test(id))set(id,'line-color',C.road)}
    else if(l.type==='symbol'&&l.layout&&l.layout['text-field']){set(id,'text-color',C.txt);set(id,'text-halo-color',C.halo)}}
  document.body.classList.toggle('mapnight',night)}
setInterval(()=>mapPal(),600000);
function setNight(on){drv.night=on;document.body.classList.toggle('drvnight',!!on);setTimeout(()=>mapPal(),50);const b=$('dvNight');if(b)b.textContent=on?'☀️ نهاري':'🌙 ليلي'}

// ===== المظهر: نهاري افتراضي أو حسب الشمس أو ليلي أو أحمر (يحافظ على نظرك بالليل في البر) =====
if(!LS.get('rafiq.theme','')&&LS.get('rafiq.night','')==='on')LS.set('rafiq.theme','night');
function themeGet(){const t=LS.get('rafiq.theme','day');
  // The previous automatic setting now defaults to daylight. Solar switching is opt-in.
  return ['solar','night','red'].includes(t)?t:'day'}
function themeNight(){const t=themeGet();if(t==='day')return false;if(t!=='solar')return true;const p=myPos||[24.71,46.67];try{return isDark(p,Date.now())}catch(e){return false}}
function applyTheme(force){const n=themeNight();if(force||n!==!!drv.night)setNight(n);document.body.classList.toggle('redm',themeGet()==='red')}
function themeSet(t){LS.set('rafiq.theme',t);applyTheme(true);if(view==='set')render()}
setInterval(()=>applyTheme(),120000);setTimeout(()=>applyTheme(true),1500);

// ===== النسخة الاحتياطية: ملف واحد فيه أماكنك وسيارتك ومخيمك ومساراتك ومجموعتك وإعداداتك =====
const fileError=e=>({size:'الملف أكبر من الحد المسموح',limit:'الملف يتجاوز حد النقاط أو المسارات. قسّمه ثم استورده',coordinate:'في الملف إحداثيات غير صالحة. لم نغيّر بياناتك',format:'صيغة الملف غير صالحة',empty:'ما لقيت بيانات قابلة للاستيراد',value:'النسخة تحتوي بيانات غير صالحة. لم نغيّر بياناتك',storage:'تعذّر الوصول إلى التخزين المحلي'}[e]||'تعذّر قراءة الملف');
async function bkSave(){const r=RafiqData.backupCollect(localStorage);if(!r.ok)return toast(fileError(r.error));if(!Object.keys(r.data).length)return toast('ما فيه بيانات قابلة للحفظ للحين');
  if(r.invalid&&!confirm('توجد '+r.invalid+' خانات قديمة أو غير صالحة لن تُدرج في النسخة. هل تريد حفظ بقية البيانات؟'))return;
  const day=new Date().toISOString().slice(0,10),fn='Rafiq backup '+day+'.json',type='application/json',blob=new Blob([JSON.stringify({app:'rafiq-almishwar',v:1,at:Date.now(),data:r.data})],{type});
  if(blob.size>RafiqData.LIMIT.backup)return toast('النسخة كبيرة؛ قلّل المحفوظات ثم أعد المحاولة');
  const done=()=>{LS.set('rafiq.bkAt',String(Date.now()));use('backup');if(view==='set')render()};
  try{const fl=new File([blob],fn,{type});if(isPhone&&navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:fn});done();toast('💾 تم تسليم النسخة للمشاركة. احتفظ بها في مكان آمن');return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);done();toast('💾 بدأ تنزيل النسخة؛ تحقق من ملف التنزيل')}catch(_){toast('ما قدرت أنزّل النسخة، حاول مرة ثانية')}}
function pickFile(accept,cb,max=RafiqData.LIMIT.text){const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;if(f.size>max)return toast(fileError('size'));const r=new FileReader();
  r.onerror=()=>toast('تعذّرت قراءة الملف. جرّب مرة ثانية');r.onabort=()=>toast('أُلغي فتح الملف');r.onload=()=>{try{cb(String(r.result||''),f.name)}catch(_){toast('تعذّر فتح الملف؛ تحقق من صيغته')}};try{r.readAsText(f)}catch(_){toast('تعذّرت قراءة الملف')}};i.click()}
function restoreBlocked(){return live.room||drv.on||track.on||offLocked()}
function bkRestore(){if(restoreBlocked())return toast('أنهِ الرحلة والقيادة والتسجيل وتنزيل الخرائط قبل الاسترجاع');pickFile('.json,application/json',txt=>{
  const p=RafiqData.backupPlan(txt);if(!p.ok)return toast(fileError(p.error)+(p.key?' ('+p.key+')':''));
  if(restoreBlocked())return toast('أنهِ النشاط الحالي قبل الاسترجاع');
  if(!confirm('سيتم استبدال '+p.entries.length+' خانات من بياناتك المحلية وإعادة فتح التطبيق. '+(p.skipped?'تجاهلنا '+p.skipped+' خانة غير قابلة للنقل. ':'')+'هل تريد المتابعة؟'))return;
  const r=RafiqData.writeAtomic(localStorage,p.entries);if(!r.ok)return toast(r.rollbackFailed?'فشل الاسترجاع والتراجع الكامل؛ لا تغلق التطبيق واحتفظ بنسختك':'ما قدرنا نحفظ النسخة (قد تكون مساحة التخزين ممتلئة). أرجعنا البيانات السابقة',7000);
  // pagehide persists track; synchronize it with the restored value before reloading.
  const values=new Map(p.entries);if(values.has('rafiq.track'))track=JSON.parse(values.get('rafiq.track'));
  try{sessionStorage.setItem('rafiq.restoreNotice',String(r.count))}catch(_){}use('restore');location.reload()
},RafiqData.LIMIT.backup)}

// ===== استيراد GPX/KML/GeoJSON: تحقق كامل ثم حفظ محلي =====
function geoParse(txt,fn){return RafiqData.geoFile(txt,fn)}
function geoImport(){pickFile('.gpx,.kml,.geojson,.json,application/gpx+xml,application/vnd.google-earth.kml+xml',(txt,fn)=>{
  const r=geoParse(txt,fn);if(!r.ok)return toast(fileError(r.error),5000);
  let rawRoutes;try{rawRoutes=JSON.parse(LS.get(KEY,'[]'))}catch(_){return toast('سجل المحفوظات غير سليم؛ لم نغيّر بياناتك')}const routes=loadR();if(!Array.isArray(rawRoutes)||rawRoutes.length!==routes.length||!Array.isArray(BS.pts))return toast('سجل المحفوظات غير سليم. لم نغيّر بياناتك',6000);const places=BS.pts.slice(),added=[];let nw=0;
  for(const w of r.W){if(places.some(p=>hav(p.ll,w.ll)<5))continue;places.unshift({id:rnd(8),n:(w.n||r.base+' '+(nw+1)).slice(0,40),ll:w.ll,c:'pin',t:Date.now()});nw++}
  if(places.length>RafiqData.LIMIT.waypoints||routes.length+r.T.length>RafiqData.LIMIT.saved)return toast('المحفوظات ممتلئة. احذف ما لا تحتاجه قبل الاستيراد؛ لم نحذف شيئاً',6000);
  const d=new Date();for(const t of r.T){const item={id:rnd(12),kind:'track',name:(t.n||r.base||'مسار مستورد').slice(0,50),pts:RafiqData.sample(t.pts,800),dist:lineLen(t.pts),date:d.toLocaleDateString('ar-SA-u-nu-latn')};added.push(item);routes.unshift(item)}
  if(!nw&&!added.length)return toast('كل النقاط موجودة في أماكنك بالفعل');
  if(!confirm('إضافة '+nw+' نقطة و'+added.length+' مسار إلى محفوظاتك؟'+(r.skipped?' تجاهلنا '+r.skipped+' عنصر غير مدعوم.':'')+(r.T.some(t=>t.pts.length>800)?' المسارات الطويلة ستُعرض بعد تبسيطها إلى 800 نقطة مع الاحتفاظ بالبداية والنهاية.':'')))return;
  const entries=[];if(nw)entries.push(['rafiq.pts',JSON.stringify(places)]);if(added.length)entries.push([KEY,JSON.stringify(routes)]);
  const save=RafiqData.writeAtomic(localStorage,entries);if(!save.ok)return toast(save.rollbackFailed?'فشل الحفظ والتراجع الكامل؛ احتفظ بملفك الأصلي':'تعذّر الحفظ، ولم نعتمد أي تغيير في المحفوظات',6000);
  if(nw){BS.pts=places;ptMarks()}use('import');if(added.length)showSavedTrack(added[added.length-1]);else if(nw)map.fitBounds(L.latLngBounds(r.W.map(w=>w.ll)).pad(.2));
  toast('📥 استوردت '+nw+' نقطة و'+added.length+' مسار بنجاح',5000)
})}

// ===== الأذونات: نعرض حالتها عشان تعرف وين المشكلة =====
async function permState(n){try{const r=await navigator.permissions.query({name:n});return r.state}catch(e){return''}}
async function permPaint(){const S={granted:['✅','مفعّل','ok'],denied:['⛔','مقفل','bad'],prompt:['❔','ما انسأل للحين','']};
  const set=(id,st)=>{const e=$(id);if(!e)return;const v=S[st]||['❔','غير معروف',''];e.innerHTML=v[0]+' '+v[1];e.className='pst '+v[2]};
  set('pmLoc',myPos?'granted':await permState('geolocation'));
  const c=window.__cmp&&window.__cmp.get&&window.__cmp.get();set('pmCmp',c!=null&&Number.isFinite(c.head)?'granted':(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'?'prompt':''));
  set('pmMic',await permState('microphone'));
  set('pmNot',typeof Notification==='undefined'?'':Notification.permission==='default'?'prompt':Notification.permission)}


// ===== أوقات الصلاة: حسب موقعك، مع منبه داخل التطبيق وتصدير للتقويم =====
let PRP=null;const PRN2={fajr:'الفجر',sun:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
function prSpot(){if(PRP)return[PRP.ll,PRP.n];if(myPos)return[myPos,'موقعك'];const c=map.getCenter();return[[c.lat,c.lng],'وسط الخريطة']}
function prNext(ll,now){const p=prayers(ll[0],ll[1],now);for(const k of['fajr','dhuhr','asr','maghrib','isha'])if(p[k]>now)return{k,n:PRN2[k],t:p[k]};return{k:'fajr',n:'الفجر',t:prayers(ll[0],ll[1],now+864e5).fajr}}
const prLeftTx=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`باقي ${h} س ${m} د`:m>=1?`باقي ${m} د ${x} ث`:`باقي ${x} ثانية`};
function prCfg(){const o=LSj('rafiq.pralarm',{});return{on:o.on&&typeof o.on==='object'?o.on:{},off:[0,5,10,15,30].includes(o.off)?o.off:0,voice:o.voice!==false,snd:o.snd==='siren'?'siren':'chime',fired:o.fired&&typeof o.fired==='object'?o.fired:{}}}
function prSave(A){LS.set('rafiq.pralarm',JSON.stringify(A))}
function prTick(){if(view!=='pray'){clearInterval(prTick.h);return}const e=$('prLeft');if(!e)return;const[ll]=prSpot(),nx=prNext(ll,Date.now());if(nx.t-Date.now()<=0||e.dataset.k&&e.dataset.k!==nx.k){render();return}e.dataset.k=nx.k;e.textContent=prLeftTx(nx.t-Date.now())}
let prAc=null,prBusy=0;function prUnlock(){try{prAc=prAc||new(window.AudioContext||window.webkitAudioContext)();prAc.resume().catch(()=>{});prIdle(4000)}catch(e){}}
// نوقف محرك الصوت إذا ما فيه منبه يرن، عشان ما يمسك سماعة الجوال ويخرب صوت رفيق والمايك
function prIdle(ms){clearTimeout(prIdle.h);prIdle.h=setTimeout(()=>{if(!prBusy&&prAc&&prAc.state==='running')prAc.suspend().catch(()=>{})},ms)}
function prChime(){try{prUnlock();const ac=prAc,t0=ac.currentTime;[[659,0],[784,.35],[988,.7],[784,1.25],[988,1.6],[1319,1.95]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.35,t0+d+.03);g.gain.exponentialRampToValueAtTime(.001,t0+d+.9);o.connect(g).connect(ac.destination);o.start(t0+d);o.stop(t0+d+1)})}catch(e){}}
function prRing(k,test){const A=prCfg(),n=PRN2[k]||'الصلاة',msg=k==='sun'?'🌅 الشروق':A.off&&!test?`🕌 باقي ${A.off} دقيقة على ${n}`:`🕌 حان وقت صلاة ${n}`;
  if(A.snd==='siren'){alRingUI({label:msg.replace(/^\S+\s/,''),snd:'siren',test:!!test})}else{prChime();try{navigator.vibrate&&navigator.vibrate([400,200,400,200,600])}catch(e){}}toast(msg+(test?' (تجربة)':''),8000);
  if(A.voice)setTimeout(()=>{try{speak(msg.replace(/^\S+\s/,''))}catch(e){}},2200);
  if(!test&&document.hidden&&'Notification' in window&&Notification.permission==='granted'){navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification('رفيق المشوار',{body:msg,tag:'pr-'+k,icon:'icon-192.png'})).catch(()=>{})}}

// ===== منبهاتي: منبهات حرة (دوام، موعد…) بأيام تتكرر أو مرة وحدة، وصوت صافرة شرطة أو نغمة هادئة =====
const ALS=[['siren','🚨 صافرة الشرطة'],['chime','🔔 نغمة هادئة']],AD=[[0,'أحد'],[1,'اثنين'],[2,'ثلاثاء'],[3,'أربعاء'],[4,'خميس'],[5,'جمعة'],[6,'سبت']];
const ALM={form:null,list(){const L=LSj('rafiq.alarms',[]);return Array.isArray(L)?L.filter(a=>a&&isFinite(a.h)&&isFinite(a.m)).map(a=>({...a,d:Array.isArray(a.d)?a.d:[],snd:a.snd==='chime'?'chime':'siren'})):[]},save(L){LS.set('rafiq.alarms',JSON.stringify(L))}};
const alClock=(h,m)=>clock(new Date(2000,0,1,h,m).getTime());
function alDays(a){if(!a.d.length)return a.once&&a.on?'مرة وحدة · '+alWhen(a.once):'مرة وحدة';if(a.d.length===7)return'كل يوم';const s=a.d.join();if(s==='0,1,2,3,4')return'أحد إلى خميس';if(s==='5,6')return'الويكند';return a.d.map(d=>AD[d][1]).join('، ')}
function alNextOnce(h,m){const n=new Date(),t=new Date(n.getFullYear(),n.getMonth(),n.getDate(),h,m,0,0);if(t.getTime()<=Date.now())t.setDate(t.getDate()+1);return t.getTime()}
function alNext(a){if(!a.on)return 0;if(!a.d.length)return a.once||0;const n=new Date();for(let i=0;i<8;i++){const t=new Date(n.getFullYear(),n.getMonth(),n.getDate()+i,a.h,a.m,0,0);if(t.getTime()>Date.now()&&a.d.includes(t.getDay()))return t.getTime()}return 0}
function alWhen(t){const d=dayOf(t);return(d===''?'اليوم ':d===' (بكرة)'?'بكرة ':new Date(t).toLocaleDateString('ar-SA-u-nu-latn',{weekday:'long'})+' ')+clock(t)}
function alCheck(){const L=ALM.list();if(!L.some(a=>a.on))return;const now=Date.now(),fired=LSj('rafiq.alfired',{});let ch=false,chL=false;
  for(const a of L){if(!a.on)continue;let t=0;
    if(!a.d.length)t=a.once||0;else{const n=new Date(),td=new Date(n.getFullYear(),n.getMonth(),n.getDate(),a.h,a.m,0,0);if(a.d.includes(td.getDay()))t=td.getTime()}
    if(!a.d.length&&t&&now-t>10*60000){a.on=false;chL=true;continue}
    if(!t||now<t||now-t>10*60000)continue;const id=a.id+'@'+t;if(fired[id])continue;fired[id]=now;ch=true;if(!a.d.length){a.on=false;chL=true}alRingUI(a)}
  if(ch){for(const k in fired)if(now-fired[k]>3*864e5)delete fired[k];LS.set('rafiq.alfired',JSON.stringify(fired))}if(chL){ALM.save(L);if(view==='pray')render()}}
// صافرة مثل نداء الشرطة: نغمة طالعة نازلة (wail) ثم سريعة (yelp)، مولّدة على الجوال
let alSnd=null;
function alSiren(){prUnlock();const ac=prAc;if(!ac)return null;const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),t0=ac.currentTime+.05,T=60;
  o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=2600;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.22,t0+.15);
  let t=t0;const fr=[o.frequency,o2.frequency];fr.forEach(p=>p.setValueAtTime(620,t0));
  while(t<t0+T){for(let i=0;i<2&&t<t0+T;i++){fr.forEach(p=>{p.linearRampToValueAtTime(1450,t+1.4);p.linearRampToValueAtTime(620,t+2.8)});t+=2.8}
    for(let i=0;i<14&&t<t0+T;i++){fr.forEach(p=>{p.linearRampToValueAtTime(1500,t+.12);p.linearRampToValueAtTime(700,t+.24)});t+=.24}}
  o2.detune.value=8;const g2=ac.createGain();g2.gain.value=.35;o.connect(f);o2.connect(g2).connect(f);f.connect(g).connect(ac.destination);o.start(t0);o2.start(t0);o.stop(t0+T);o2.stop(t0+T);
  return{stop(){try{const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+.08);o.stop(n+.1);o2.stop(n+.1)}catch(e){}}}}
function alChimeLoop(){prChime();const h=setInterval(()=>{prChime();prBusy=1},3200),k=setTimeout(()=>clearInterval(h),60000);return{stop(){clearInterval(h);clearTimeout(k)}}}
function alStop(){prBusy=0;prIdle(400);if(alSnd){alSnd.stop();alSnd=null}clearInterval(alStop.v);try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}const m=$('alRing');if(m)m.remove()}
function alRingUI(a){alStop();prBusy=1;alSnd=a.snd==='chime'?alChimeLoop():alSiren();const vib=()=>{try{navigator.vibrate&&navigator.vibrate([700,300,700,300,700])}catch(e){}};vib();alStop.v=setInterval(vib,3000);
  setTimeout(()=>{if(alSnd)alStop()},a.test?6000:60000);
  const m=document.createElement('div');m.id='alRing';m.setAttribute('role','alertdialog');m.setAttribute('aria-label','منبه '+a.label);
  m.innerHTML=`<div class="alrc"><button type="button" class="ib sm alx" aria-label="إغلاق المنبه" onclick="document.getElementById('alOff').click()">${ico('x')}</button><div class="alri">${a.snd==='chime'?'🔔':'🚨'}</div><b>${esc(a.label||'منبه')}</b><span class="num">${clock(Date.now())}</span>
    ${a.test?'<button class="btn pri" id="alOff">إيقاف</button>':'<div class="grid2"><button class="btn pri" id="alOff">إيقاف</button><button class="btn" id="alSnooze">غفوة 5 دقايق</button></div>'}</div>`;
  document.body.appendChild(m);$('alOff').onclick=alStop;$('alOff').focus();
  if($('alSnooze'))$('alSnooze').onclick=()=>{alStop();const L=ALM.list(),t=Date.now()+5*60000,d=new Date(t);L.push({id:rnd(8),label:(a.label||'منبه')+' (غفوة)',h:d.getHours(),m:d.getMinutes(),d:[],snd:a.snd,on:true,once:Math.floor(t/60000)*60000,snz:1});ALM.save(L);toast('😴 بيرن بعد 5 دقايق')};
  if(!a.test&&document.hidden&&'Notification' in window&&Notification.permission==='granted'){navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification('⏰ '+(a.label||'منبه'),{body:'رفيق المشوار',tag:'al-'+(a.id||''),requireInteraction:true,icon:'icon-192.png'})).catch(()=>{})}
  // نشيل منبهات الغفوة اللي خلصت
  if(!a.test){const L=ALM.list(),k=L.filter(x=>!(x.snz&&!x.on));if(k.length!==L.length)ALM.save(k)}}
function alIcs(){const L=ALM.list().filter(a=>a.on);if(!L.length)return toast('ما فيه منبهات شغّالة');const z=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),BD=['SU','MO','TU','WE','TH','FR','SA'];
  const o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rafiq Almishwar//Alarms//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:منبهاتي - رفيق'];
  for(const a of L){const t=alNext(a);if(!t)continue;o.push('BEGIN:VEVENT','UID:rafiq-al-'+a.id+'@rafiqalmishwar.com','DTSTAMP:'+z(new Date()),'DTSTART:'+z(new Date(t)),'DTEND:'+z(new Date(t+5*60000)),'SUMMARY:⏰ '+a.label.replace(/[,;\\]/g,' '));
    if(a.d.length)o.push('RRULE:FREQ=WEEKLY;BYDAY='+a.d.map(d=>BD[d]).join(','));o.push('TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+a.label.replace(/[,;\\]/g,' '),'TRIGGER:PT0M','END:VALARM','END:VEVENT')}
  o.push('END:VCALENDAR');const fn='Rafiq alarms.ics',blob=new Blob([o.join('\r\n')],{type:'text/calendar'});use('alarm_ics');
  (async()=>{try{const fl=new File([blob],fn,{type:'text/calendar'});if(isPhone&&navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:'منبهاتي'});return}}catch(e){if(e&&e.name==='AbortError')return}
    const x=document.createElement('a');x.href=URL.createObjectURL(blob);x.download=fn;document.body.appendChild(x);x.click();setTimeout(()=>{URL.revokeObjectURL(x.href);x.remove()},5000);toast('📅 افتح الملف وأضفه للتقويم')})()}
setInterval(alCheck,10000);setTimeout(alCheck,3000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)alCheck()});
// المتصفح ما يسمح بالصوت إلا بعد أول لمسة: نجهّز الصوت مع أول لمسة في التطبيق
addEventListener('pointerdown',function un(){const A=prCfg();if(!Object.values(A.on).some(Boolean)&&!ALM.list().some(a=>a.on))return;prUnlock();removeEventListener('pointerdown',un,true)},true);
function prCheck(){const A=prCfg();if(!Object.values(A.on).some(Boolean))return;const[ll]=prSpot(),now=Date.now(),p=prayers(ll[0],ll[1],now),day=new Date().toDateString();let ch=false;
  for(const k of Object.keys(A.on)){if(!A.on[k]||!p[k])continue;const at=p[k]-A.off*60000,id=day+k;if(now>=at&&now-at<10*60000&&!A.fired[id]){A.fired[id]=1;ch=true;prRing(k)}}
  if(ch){for(const id in A.fired)if(!id.startsWith(day))delete A.fired[id];prSave(A)}}
setInterval(prCheck,15000);setTimeout(prCheck,4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)prCheck()});
function prIcs(){const A=prCfg(),[ll,where]=prSpot(),ks=Object.keys(PRN2).filter(k=>A.on[k]);const use5=ks.length?ks:['fajr','dhuhr','asr','maghrib','isha'];
  const z=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),L0=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rafiq Almishwar//Prayer//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:أوقات الصلاة - رفيق'];
  const now=Date.now();for(let i=0;i<30;i++){const p=prayers(ll[0],ll[1],now+i*864e5);for(const k of use5){const t=p[k];if(t<now)continue;
    L0.push('BEGIN:VEVENT','UID:rafiq-'+k+'-'+t+'@rafiqalmishwar.com','DTSTAMP:'+z(new Date()),'DTSTART:'+z(new Date(t)),'DTEND:'+z(new Date(t+10*60000)),'SUMMARY:🕌 '+PRN2[k],'DESCRIPTION:حسب '+where+' - تقويم أم القرى','TRANSP:TRANSPARENT',
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+(A.off?'باقي '+A.off+' دقيقة على '+PRN2[k]:'حان وقت صلاة '+PRN2[k]),'TRIGGER:'+(A.off?'-PT'+A.off+'M':'PT0M'),'END:VALARM','END:VEVENT')}}
  L0.push('END:VCALENDAR');const fn='Rafiq prayer times.ics',blob=new Blob([L0.join('\r\n')],{type:'text/calendar'});use('pr_ics');
  (async()=>{try{const fl=new File([blob],fn,{type:'text/calendar'});if(isPhone&&navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:'أوقات الصلاة'});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);toast('📅 افتح الملف وأضفه للتقويم، وكل صلاة بتنبهك')})()}
// شارة الصلاة الجاية فوق الخريطة، جنب شارة الطقس
function prPill(){const b=$('mPr');if(!b)return;const[ll]=prSpot(),nx=prNext(ll,Date.now()),ms=nx.t-Date.now(),A=prCfg(),bell=A.on[nx.k]?'🔔':'';
  b.innerHTML=`<i>🕌</i><b>${nx.n} ${clock(nx.t).replace(/\s?[صم]$/,'')}</b>${ms<3600000?`<small class="prs">${Math.max(1,Math.ceil(ms/60000))} د</small>`:''}${bell}`;b.hidden=false;prPlace()}
function prPlace(){const b=$('mPr'),w=$('mWx');if(!b||b.hidden)return;['left','right','top','inset-inline-end','inset-inline-start'].forEach(k=>b.style.removeProperty(k));
  const W=w&&!w.hidden&&getComputedStyle(w).display!=='none'?w.getBoundingClientRect():null;if(W&&W.width){b.style.setProperty('top',W.top+'px','important');b.style.setProperty('left',(W.right+8)+'px','important');b.style.setProperty('right','auto','important')}
  // ما نخليها فوق زر ثاني: إذا تداخلت ننزلها سطر
  for(let n=0;n<4;n++){const r=b.getBoundingClientRect();if(!r.width)return;let hit=null;for(const o of document.querySelectorAll('#hamb,.fabs,#lux,#mWx,.top')){if(o===b)continue;const s=getComputedStyle(o);if(s.display==='none'||s.visibility==='hidden'||o.hidden)continue;const q=o.getBoundingClientRect();if(q.width&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top){hit=q;break}}
    if(!hit)return;b.style.setProperty('top',(hit.bottom+8)+'px','important')}}
$('mPr').onclick=()=>{use('pr_pill');setView('pray',true)};
try{const mo=new MutationObserver(()=>setTimeout(prPlace,60));mo.observe($('mWx'),{attributes:true,childList:true,subtree:true});setTimeout(()=>{const h=$('hamb');if(h)mo.observe(h,{attributes:true,attributeFilter:['style']})},1500)}catch(e){}
setInterval(prPill,30000);setTimeout(prPill,1200);setTimeout(prPill,3500);addEventListener('resize',()=>setTimeout(prPlace,150));
// ===== شريط التنقل: وظائف المشوار الأساسية + الأقسام المعتادة =====
const TABS=[['bsl','compass','البوصلة'],['plc','loc','الأماكن'],['home','layers','الخريطة'],['wx','cloud','الأجواء'],['barr','leaf','البر']];
(function(){
  const n=document.createElement('nav');n.id='tabs';n.setAttribute('aria-label','التنقل في رفيق المشوار');
  n.innerHTML=`<div class="rf-quick" role="group" aria-label="وظائف المشوار الأساسية">
    <button type="button" data-quick="route" aria-controls="card"><span aria-hidden="true">${ico('nav')}</span><b>خطط طريق</b></button>
    <button type="button" data-quick="trip" aria-controls="card"><span aria-hidden="true">${ico('users')}</span><b>رحلة جماعية</b></button>
    <button type="button" data-quick="offline" aria-controls="card"><span aria-hidden="true">${ico('save')}</span><b>دون اتصال</b></button>
  </div><div class="rf-tabs">${TABS.map(([k,ic,t])=>`<button type="button" data-tab="${k}" aria-controls="card"><span aria-hidden="true">${ico(ic)}</span><b>${t}</b></button>`).join('')}</div>`;
  document.body.appendChild(n);document.body.classList.add('tabsOn');
  try{new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(document.getElementById('map'))}catch(_){}
  n.addEventListener('click',ev=>{
    const q=ev.target.closest('[data-quick]');
    if(q){
      if(view!=='home')return;
      if(q.dataset.quick==='route')return setView('measure',false);
      if(q.dataset.quick==='trip')return openTripEntry();
      if(q.dataset.quick==='offline')return openOfflineFromHome();
      return
    }
    const b=ev.target.closest('[data-tab]');if(!b)return;const k=b.dataset.tab,cur=tabOf(view);use('tab_'+k);
    try{window.hmOpen&&hmOpen(false)}catch(_){}
    if(k==='home'){setView('home',false);return}
    // Reselecting the current section restores its panel instead of jumping to the map.
    if(k===cur){if(window.unMin)unMin(card);card.classList.add('open');return}
    if(k==='wx')return wxOpen();
    setView(k,true)
  })
})();
function tabOf(v){return TABS.some(([k])=>k===v)?v:null}
function tabPaint(){
  const c=tabOf(view),state=RafiqNav.quickState(tripNavState());
  document.querySelectorAll('#tabs [data-tab]').forEach(b=>{
    const on=b.dataset.tab===c;b.classList.toggle('on',on);
    if(on){if(b.getAttribute('aria-current')!=='page')b.setAttribute('aria-current','page')}else if(b.hasAttribute('aria-current'))b.removeAttribute('aria-current')
  });
  const route=document.querySelector('#tabs [data-quick="route"] b'),trip=document.querySelector('#tabs [data-quick="trip"] b');
  if(route&&route.textContent!==state.route)route.textContent=state.route;
  if(trip){if(trip.textContent!==state.trip)trip.textContent=state.trip;trip.parentElement.disabled=state.intent==='busy'}
}
