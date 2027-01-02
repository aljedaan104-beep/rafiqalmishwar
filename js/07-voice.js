// 35.7: القراءة الصوتية (ردود رفيق، وإرشاد القيادة، والجولات، وأذان التنبيه المنطوق) مقفلة افتراضياً.
// تنفتح من الإعدادات ← الصوت. المقفل ما يقرأ شي، ويكمّل الخطوة اللي بعد القراءة على طول. نغمات التنبيه واللاسلكي ما تتأثر.
window.ttsOn=()=>LS.get('rafiq.tts','0')==='1';
(()=>{try{const S=window.speechSynthesis;if(!S||S.__rf)return;const o=S.speak.bind(S);S.__rf=1;
  S.speak=u=>{if(ttsOn())return o(u);setTimeout(()=>{try{u.dispatchEvent(new Event('end'))}catch(_){try{u.onend&&u.onend({})}catch(__){}}},0)}}catch(_){}})();
// رفيق المشوار: الأوامر الصوتية والوضع الصوتي الدائم
// ================= الأوامر الصوتية: أوامر سريعة تتنفذ على طول، والباقي يروح لرفيق الذكي =================
const spClean=t=>String(t||'').replace(/[\u{1F000}-\u{1FFFF}\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F\u200D·•«»*#_`|]/gu,' ').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim();
var SPG=0;// رقم الجلسة: أي «أوقف» يرفعه، فما يكمل شي معلّق بعده
// أحسن صوت عربي في الجهاز: الأصوات المحسّنة والطبيعية أول، وبعدها السعودي
function arVoice(){const L=speechSynthesis.getVoices().filter(v=>/^ar/i.test(v.lang));if(!L.length)return null;const sc=v=>(/premium|enhanced|neural|natural|online|wavenet/i.test(v.name)?100:0)+(/maged|majed|hamed|zariyah|laila|google/i.test(v.name)?20:0)+(/ar[-_]SA/i.test(v.lang)?10:0)+(v.localService?0:3);return L.sort((a,b)=>sc(b)-sc(a))[0]}
try{speechSynthesis.onvoiceschanged=()=>{}}catch(e){}
// مستوى صوت رفيق (كلامه واللاسلكي والفيديو). المنبهات ما تتأثر عشان ما تفوتك
const RAFIQ_LOW_VOLUME=0.05;var VOL=RAFIQ_LOW_VOLUME;const SPC={u:null,t:'',i:0,done:null};
function spUtt(t,done){const g=SPG;const d0=done;done=d0&&(()=>{if(g===SPG)d0()});const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.volume=VOL;u.__done=done;SPC.u=u;SPC.t=t;SPC.i=0;u.onstart=()=>{SPC.u=u;SPC.t=t;SPC.i=0};u.onboundary=e=>{if(SPC.u===u)SPC.i=e.charIndex||0};const v=arVoice();if(v)u.voice=v;
  u.onend=u.onerror=()=>{if(u.__dead)return;if(SPC.u===u)SPC.u=null;try{done&&done()}catch(e){}if(window.vmLater)vmLater(700)};return u}
function speak(t,done){if(!('speechSynthesis' in window)||(drv.on&&drv.mute)){done&&done();return}try{if(window.vmStop)vmStop();speechSynthesis.cancel();speechSynthesis.speak(spUtt(spClean(t),done))}catch(e){done&&done()}}
// الوضع الصوتي: التنبيهات تنقرأ بالدور بدون ما تقطع بعض
function speakQ(t){t=spClean(t);if(!t||!('speechSynthesis' in window)||(drv.on&&drv.mute))return;const now=Date.now();if(t===speakQ.last&&now-speakQ.t<6000)return;speakQ.last=t;speakQ.t=now;
  try{if(window.vmStop)vmStop();speechSynthesis.speak(spUtt(t))}catch(e){}}
const normAr=t=>String(t||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[؟?!.,،]/g,' ').replace(/\s+/g,' ').trim();
const ovOn=k=>{const b=document.querySelector('[data-ov="'+k+'"]');return b&&b.getAttribute('aria-pressed')==='true'};
const ovSet=(k,on)=>{const b=document.querySelector('[data-ov="'+k+'"]');if(b&&ovOn(k)!==on)b.click()};
const ACTIONS={
  drive_start:['ابدأ القيادة',()=>startDrive()],drive_end:['أنهيت القيادة',()=>stopDrive()],
  panel_small:['صغّرت لوحة القيادة',()=>{if(!drv.on)startDrive();if(!drv.mini)$('dvMin').click()}],panel_big:['كبّرت لوحة القيادة',()=>{if(drv.mini)$('drive').click()}],
  mute:['كتمت الصوت',()=>{if(!drv.mute)$('dvMute').click()}],unmute:['شغّلت الصوت',()=>{if(drv.mute)$('dvMute').click()}],
  night_on:['شغّلت الوضع الليلي',()=>themeSet('night')],night_off:['طفيت الوضع الليلي',()=>themeSet('day')],settings:['فتحت الإعدادات',()=>setView('set',true)],prayer:['هذي أوقات الصلاة',()=>setView('pray',true)],red_on:['شغّلت الوضع الأحمر',()=>themeSet('red')],
  back_track:['أرجعك على نفس أثرك',()=>btStart()],
  heading_up:['الخريطة مع اتجاه سيرك',()=>{drv.hup=true;LS.set('rafiq.hup','1');hupApply()}],north_up:['الشمال فوق',()=>{drv.hup=false;LS.set('rafiq.hup','0');hupApply()}],
  my_location:['هذا موقعك',()=>{drv.follow=0;locate()}],zoom_in:['',()=>map.zoomIn()],zoom_out:['',()=>map.zoomOut()],
  share_location:['فتحت مشاركة الرحلة',()=>openTripEntry()],walkie:['فتحت اللاسلكي',()=>{if(!wtOk())return 'nogroup';WT.open=true;WT.unread=0;wtPaint()}],
  speaker_on:['شغّلت سماعة اللاسلكي',()=>{if(!wtOk())return 'nogroup';wtSpk(true)}],speaker_off:['قفلت سماعة اللاسلكي',()=>{if(!wtOk())return 'nogroup';wtSpk(false)}],
  weather:['هذا الطقس',()=>setView('wx',true)],route_screen:['فتحت طريق ومسافة',()=>setView('measure',true)],offline_maps:['فتحت الخرائط بدون نت',()=>setView('offline',true)],
  clear_saved:['فتحت مسح المحفوظات',()=>{cleanOpen=true;setView('saved',true)}],clear_search:['مسحت سجل البحث',()=>qhClear()],
  rain_on:['أظهرت المطر',()=>ovSet('rain',true)],rain_off:['أخفيت المطر',()=>ovSet('rain',false)],clouds_on:['أظهرت السحب',()=>ovSet('cloud',true)],clouds_off:['أخفيت السحب',()=>ovSet('cloud',false)],
  traffic_on:['أظهرت الزحمة',()=>{if(typeof trfOK==='function'&&!trfOK())return 'notraffic';ovSet('traffic',true)}],traffic_off:['أخفيت الزحمة',()=>ovSet('traffic',false)],cams_on:['أظهرت الكاميرات',()=>ovSet('cams',true)],cams_off:['أخفيت الكاميرات',()=>ovSet('cams',false)],
  sand_on:['أظهرت الرمال',()=>ovSet('sand',true)],sand_off:['أخفيت الرمال',()=>ovSet('sand',false)],
  map_satellite:['خريطة القمر الصناعي',()=>showBase('sat')],map_normal:['الخريطة العادية',()=>showBase(gKey?'goo':'vec')],
  route_offroad:['وضع الطريق البري',()=>{setView('measure',true);setMode('bar')}],close:['',()=>{const R=$('res');if(!R.hidden){R.hidden=true;askMode(false)}else if(view!=='home')setView('home')}],
  share_app:['',()=>shareApp()],compass:['',()=>{const t=pts.length>1?[pts[pts.length-1],endName('b')||'نقطة الوصول']:window.__cmpPlace?[[window.__cmpPlace[0],window.__cmpPlace[1]],window.__cmpPlace[2]]:null;if(!t){toast('حدد نقطة أول: اضغط مطولاً على الخريطة');return}cmpOpen(t[0],t[1])}],compass_off:['قفلت البوصلة',()=>cmpClose()],
  vm_on:['شغّلت الوضع الصوتي. قل يا رفيق وبعدها طلبك',()=>vmSet(true)],vm_off:['وقّفت الوضع الصوتي. اضغط المايك إذا تبيني',()=>vmSet(false)],
  wt_talk:['',()=>{if(!wtOk())return 'nogroup';wtVoiceSend()}]};
const ACT_SAY={zoom_in:'كبّرت الخريطة',zoom_out:'صغّرت الخريطة'};
function cmdKey(p){for(const[re,k]of VCMD)if(re.test(p))return k;return null}
function multiCmd(n){if(!/\sو/.test(n))return null;const parts=n.split(/\s+و(?=\S)/).map(x=>x.trim()).filter(Boolean);if(parts.length<2||parts.length>4)return null;
  const keys=[];let verb='';for(const p of parts){const k=cmdKey(p)||cmdKey('و'+p)||(verb&&cmdKey(verb+' '+p));if(!k||!ACTIONS[k])return null;keys.push(k);verb=p.split(/\s+/)[0]}
  return keys}
function runActions(keys){const said=[];for(const k of keys){const a=ACTIONS[k];use('act_'+k);let r;try{r=a[1]()}catch(e){continue}if(r==='nogroup')continue;const t=r==='notraffic'?'طبقة الزحمة غير متاحة الحين':a[0]||ACT_SAY[k];if(t&&!said.includes(t))said.push(t)}
  const m=said.join('، و');if(m){toast('🎙 '+m);speak(m)}else toast('ما قدرت أنفذ الأمر');return true}
function runAction(k){const a=ACTIONS[k];if(!a)return false;use('act_'+k);let r;try{r=a[1]()}catch(e){toast('ما قدرت أنفذ الأمر');return true}
  if(r==='nogroup'){toast('اللاسلكي لأعضاء الطلعة بس، ابدأ «مع الربع» أول');speak('اللاسلكي لأعضاء الطلعة بس');return true}
  if(r==='notraffic'){toast('🚦 طبقة الزحمة الحية غير متاحة الحين');speak('طبقة الزحمة غير متاحة الحين');return true}
  if(a[0]){toast('🎙 '+a[0]);speak(a[0])}return true}
// كلمات لكل أمر (بعد التطبيع)
const VCMD=[[/(ابدا|شغل|فعل)\s*(وضع\s*)?(القياده|السواقه)|^(يلا\s*)?(نمشي|نسوق)$/,'drive_start'],[/(انه|انهي|اوقف|وقف|طفي|سكر)\s*(وضع\s*)?(القياده|السواقه)|^وصلت$/,'drive_end'],
  [/(ارجعني|رجعني|رجعنا|ارجعنا|ودني|دلني)\s*(على|ع)?\s*(نفس)?\s*(اثري|الاثر|طريقي|طريقنا|اثرنا)|(ارجع|نرجع)\s*(على|ع)\s*(نفس)?\s*(الاثر|اثري|الطريق اللي جينا منه)/,'back_track'],
  [/(صغر|نزل)\s*(اللوحه|الشاشه|لوحه القياده)/,'panel_small'],[/(كبر|رجع|افتح)\s*(اللوحه|الشاشه|لوحه القياده)/,'panel_big'],
  [/(اكتم|سكت|اقفل|طفي)\s*(الصوت)|^(اسكت|كتم)$/,'mute'],[/(شغل|افتح|رجع)\s*(الصوت)/,'unmute'],
  [/(شغل|فعل)?\s*(الوضع\s*)?الليلي|الوضع الداكن/,'night_on'],[/(طفي|الغ|اقفل)\s*(الوضع\s*)?الليلي|الوضع النهاري|نهاري/,'night_off'],
  [/الشمال\s*فوق/,'north_up'],[/(اتجاه\s*السير|دور\s*الخريطه|الخريطه\s*مع\s*السير)/,'heading_up'],
  [/^(موقعي|وين\s*انا|ارجع\s*لموقعي|اين\s*انا)$/,'my_location'],[/(كبر|قرب)\s*(الخريطه)?(\s*شوي)?$|^قرب$|^زوم$/,'zoom_in'],[/(صغر|بعد)\s*الخريطه(\s*شوي)?$|^بعد$/,'zoom_out'],
  [/(شارك|ارسل)\s*موقعي|(ابدا|ابي)\s*(مشاركه|اشارك)|مع\s*الربع/,'share_location'],[/(افتح|شغل)?\s*اللاسلكي/,'walkie'],
  [/(افتح|شغل)\s*السماعه/,'speaker_on'],[/(اقفل|سكر|طفي)\s*السماعه/,'speaker_off'],
  [/(اوقات|مواقيت|وقت|متى)\s*(ال)?صلا|(متى|كم\s*باقي\s*على)\s*(الاذان|الفجر|الظهر|العصر|المغرب|العشاء)/,'prayer'],[/^(الطقس|الجو|افتح\s*الطقس|كيف\s*الجو)$/,'weather'],[/(طريق\s*ومسافه|قيس\s*(المسافه)?)/,'route_screen'],[/(طريق|وضع)\s*بري|الطريق\s*البري/,'route_offroad'],
  [/(افتح\s*)?(الاعدادات|الضبط)$/,'settings'],[/(الوضع|الاضاءه)\s*الاحمر/,'red_on'],[/(خرايط|خرائط)\s*بدون\s*(نت|انترنت)/,'offline_maps'],[/(امسح|احذف)\s*(سجل)?\s*البحث/,'clear_search'],[/(امسح|احذف)\s*(كل\s*)?(المحفوظات|البيانات)/,'clear_saved'],
  [/(اظهر|شغل|ورني|وريني|اضف|ضيف|حط|فعل|افتح)\s*(طبقه\s*)?المطر/,'rain_on'],[/(اخف|اخفي|طفي|شيل|الغ|سكر|اقفل)\s*(طبقه\s*)?المطر/,'rain_off'],[/(اظهر|شغل|ورني|وريني|اضف|ضيف|حط|فعل|افتح)\s*(طبقه\s*)?السحب/,'clouds_on'],[/(اخف|اخفي|طفي|شيل|الغ|سكر|اقفل)\s*(طبقه\s*)?السحب/,'clouds_off'],
  [/(اخف|اخفي|طفي|شيل|الغ|سكر|اقفل)\s*(طبقه\s*)?الزحمه/,'traffic_off'],[/(اظهر|شغل|ورني|وريني|اضف|ضيف|حط|فعل|افتح)\s*(طبقه\s*)?الزحمه/,'traffic_on'],[/(اخف|اخفي|طفي|شيل|الغ|سكر|اقفل)\s*(الكاميرات|ساهر)/,'cams_off'],[/(اظهر|شغل|ورني|وريني|اضف|ضيف|حط|فعل|افتح)\s*(الكاميرات|ساهر)/,'cams_on'],
  [/(اخف|اخفي|طفي|شيل|الغ|سكر|اقفل)\s*(طبقه\s*)?الرمال/,'sand_off'],[/(اظهر|شغل|ورني|وريني|اضف|ضيف|حط|فعل|افتح)\s*(طبقه\s*)?الرمال/,'sand_on'],
  [/(قمر\s*صناعي|الفضائيه|صور\s*فضائيه)/,'map_satellite'],[/(الخريطه\s*العاديه|رجع\s*الخريطه)/,'map_normal'],
  [/^(اقفل|سكر|ارجع|رجوع|خلاص|الغ)$/,'close'],[/شارك\s*التطبيق/,'share_app'],[/(اقفل|سكر|طفي)\s*البوصله/,'compass_off'],[/البوصله|وجهني|دلني/,'compass']];
// الطريق لواحد من الربع أو لنقطة التجمّع: بإحداثياته الفعلية من الرحلة
function tripFind(name){if(!live.joined)return null;const k=normAr(name||'').replace(/^(عند|موقع|مكان|لين|الي)\s+/,'');if(!k)return null;
  if(/تجمع|الوجهه|المكان المتفق|نقطه اللقاء/.test(k))return live.dest?{ll:[+live.dest.la,+live.dest.ln],n:live.dest.n}:null;
  const M=[...live.members.values()];const m=M.find(x=>normAr(x.n)===k)||M.find(x=>{const a=normAr(x.n);return a&&a.length>1&&(a.includes(k)||k.includes(a))})||(M.length===1&&/(الشخص|اللي معي|الربع|صاحبي|الثاني|العضو|رفيقي)/.test(k)?M[0]:null);
  return m?{ll:[+m.la,+m.ln],n:m.n}:null}
function routeToMember(name){if(!live.joined)return{ok:false,err:'ما أنت في رحلة جماعية'};const me=myPos;if(!me)return{ok:false,err:'موقعك ما تحدد للحين'};
  const t=tripFind(name);if(!t)return{ok:false,err:(/تجمع/.test(normAr(name||''))?'ما فيه نقطة تجمّع محددة':'ما لقيت «'+name+'» في الرحلة')};
  routeTo(me,t.ll,'طريقي إلى '+t.n);if(drv.on||(typeof mv!=='undefined'&&mv.on))setMode('car');toast('🧭 الطريق إلى '+t.n,3500);return{ok:true,n:t.n,km:Math.round(hav(me,t.ll)/100)/10}}
function voiceInvParse(n){const m=n.match(/(?:ارسل|ابعث|ادع|ادعي|شارك|رسل)(?:ه|ها|هم)?\s*(?:له|لهم)?\s*(?:ال)?(?:رابط|دعوه|رحله|طلعه|موقعي|مباشر|لايف)?\s*(?:ال)?(?:رابط|دعوه|رحله|طلعه|مباشر)?\s*(?:ل\s*|الي\s+|علي\s+)(.+)$/)||n.match(/^(?:ادع|ادعي|اعزم)\s+(.+)$/);
  if(!m||/^(ي|نا)(\s|$)/.test(m[1]))return null;const names=m[1].replace(/^(كل من|كلا من)\s+/,'').split(/\s+و\s*|\s+ثم\s+/).map(x=>x.replace(/^(الي|ل\s)\s*/,'').trim()).filter(x=>x&&x.length<=24&&!/^(الربع|الكل|الجميع)$/.test(x)&&!(typeof cityHit==='function'&&(cityHit(x)||cityHit('ال'+x))));return names.length?names:null}
function voiceCmd(t){if(RafiqAlong.parse(t)||RafiqProviders.nearby(t)){if(drv.on&&!drv.mini)$('dvMin').click();$('q').value=t;$('fSearch').requestSubmit();return true}const n=normAr(t);if(!n)return false;
  if(/(كلم|نادي|ارسل\s*(رساله\s*)?(صوتيه\s*)?(لل|ل|الي\s*ال)|رساله\s*(صوتيه\s*)?(لل|ل))\s*ربع|(ابي|ابغي)\s*اكلم\s*الربع/.test(n))return runAction('wt_talk');
  {const ga=n.match(/^(?:ابي\s*|ابغي\s*)?(?:اضف|ضيف|اضيف|دخل)\s+(.+?)\s+(?:لل|ل|الي\s*ال|في\s*ال)?مجموعه(?:ي|تي)?$/);if(ga){grpAdd(ga[1]);speak('جهّزت رابط المجموعة ل'+ga[1]);return true}}
  if(/^(افتح|وريني|اعرض)\s*(ال)?مجموع(ه|تي|اتي)/.test(n)){if(window.grpsOpen)grpsOpen();else setView('grp',true);return true}
  if(/^(افتح|وريني)\s*(شاشه\s*)?(ال)?بوصله$/.test(n)){setView('bsl',true);return true}
  if(/^(افتح|وريني)\s*(ال)?اماكن(ي)?$/.test(n)){PL.tab=/اماكني$/.test(n)?'mine':'near';setView('plc',true);return true}
  {const pm=n.match(/^(وين|ابي|دلني\s*علي|دور\s*لي)?\s*(اقرب)\s*(محطه|بنزين|وقود|ماء|موي[هة]|بير|بئر|صيانه|ورشه|بنشر|مسجد|جامع|بقاله|سوبرماركت|تموين)$/);
   if(pm&&!drv.on&&!/طريق|زحم/.test(n)){const w=pm[3];PL.f=/محط|بنزين|وقود/.test(w)?'fuel':/ماء|موي|بير|بئر/.test(w)?'water':/صيان|ورش|بنشر/.test(w)?'fix':/مسجد|جامع/.test(w)?'mosque':'shop';PL.tab='near';PL.near=null;setView('plc',true);plLoadNear();return true}}
  if(/(احفظ|سجل)\s*(مكان|موقع)\s*(ال)?سياره/.test(n)){carSave();return true}
  if(/(وين|ودني|وديني|رجعني)\s*(لل|ل|الي\s*ال)?سيار(ه|تي)/.test(n)){if(BS.car){bsTarget(BS.car.ll,'السيارة','car');return true}speak('ما حفظت مكان السيارة. قل احفظ مكان السيارة');return true}
  if(/(احفظ|سجل)\s*(ال)?مخيم/.test(n)){campSave();return true}
  if(/(افحص|شيك|تاكد)\s*(من\s*)?(ال)?مخيم/.test(n)){if(BS.camp){campCheck(true);return true}speak('ما فيه مخيم محفوظ');return true}
  if(/(ودني|وديني|رجعني)\s*(لل|ل|الي\s*ال)?مخيم/.test(n)){if(BS.camp){bsTarget(BS.camp.ll,'المخيم','camp');return true}speak('ما فيه مخيم محفوظ');return true}
  if(/(ارسل|ابعث)\s*(رساله\s*)?(ب)?موقعي\s*(بالواتس|واتساب|برساله|رساله)/.test(n)){sendMyLoc();return true}
  if(/(اخف|خفي|اخفي|شيل|سكر|صغر|صغير)\s*(ال)?ساع/.test(n)&&!/شوي|اكثر|زياده/.test(n)){window.luxShow&&luxShow(false);toast('🕰 صغّرت الساعة لأيقونة');return true}
  if(/(كبر|كبير)\s*(ال)?ساع/.test(n)){window.luxSize&&luxSize(1);toast('🕰 كبّرت الساعة');return true}
  if(/(صغر)\s*(ال)?ساع\S*\s*(شوي|اكثر|زياده)/.test(n)){window.luxSize&&luxSize(-1);toast('🕰 صغّرت الساعة');return true}
  if(/(اظهر|طلع|رجع|ورني|وريني|افتح)\s*(ال)?ساع/.test(n)){window.luxShow&&luxShow(true);toast('🕰 رجّعت الساعة');return true}
  if(/^(عندي|ابي|ابغي|ودي)\s*(اقتراح|اقترح|ملاحظه|اشتكي|شكوي)|^(افتح\s*)?(ال)?اقتراحات/.test(n)){setView('sugg',true);return true}
  if(/(رجع|ارجع|اعد)\s*(ال)?(ازرار|زر|المايك|اللوحه|لوحه الاوامر)\s*(لمكانها|مكانها|لمكانه|مكانه|الاصلي)/.test(n)){if(window.resetPos)resetPos();toast('🎙 رجّعت الأزرار لمكانها');return true}
  if(/(طفي|وقف|اوقف|اقفل|الغ|سكر)\s*(الوضع\s*)?(الصوتي|الاستماع)/.test(n))return runAction('vm_off');if(/(شغل|فعل|افتح)\s*(الوضع\s*)?(الصوتي|الاستماع)/.test(n))return runAction('vm_on');
  {const sv=n.match(/^(?:احفظ|سجل|خزن)\s*(?:رقم|جوال)\s+(.+?)\s+([\d٠-٩\s+]{9,})$/);if(sv){const ok=crewSave(sv[1],sv[2]);toast(ok?'📇 حفظت رقم '+sv[1]:'ما فهمت الرقم، قله مرة ثانية');speak(ok?'حفظت رقم '+sv[1]:'ما فهمت الرقم');return true}}
  {const nm=voiceInvParse(n);if(nm){voiceInvite(nm);return true}}
  {const rm=n.match(/(?:ارسم|ودني|دلني|وريني|اعطني)\s*(?:لي\s*)?(?:ال)?(?:طريق|مسار|مسافه)\s*(?:بيني\s*و\s*بين|الي|ل|عند)\s*(.+)$/);if(rm&&live.joined&&tripFind(rm[1])){routeToMember(rm[1]);return true}}
  if(n.length>60)return false;{const ks=multiCmd(n);if(ks)return runActions(ks)}for(const[re,k]of VCMD)if(re.test(n))return runAction(k);return false}
// زر مايك وقت القيادة (كبير وسهل)
function voiceOnce(fu){fu=fu===true;use(fu?'voice_followup':'voice');const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return toast('جوالك ما يدعم الأوامر الصوتية في المتصفح');
  if(voiceOnce.r){try{voiceOnce.r.stop()}catch(e){}return}vmStop();try{speechSynthesis.cancel()}catch(e){}
  const b=$('dvVoice');let said='';const r=new SR();voiceOnce.r=r;r.lang='ar-SA';r.interimResults=false;r.maxAlternatives=1;
  r.onstart=()=>{b&&b.classList.add('on');buzz(30)};r.onresult=e=>{said=e.results[0][0].transcript};
  r.onerror=e=>{if(fu&&e.error==='no-speech')return;toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'اسمح للمتصفح يستخدم المايكروفون':e.error==='no-speech'?'ما سمعت شي':'تعذّر التعرف على الصوت')};
  r.onend=()=>{voiceOnce.r=null;b&&b.classList.remove('on');if(!said.trim()){vmLater(900);return}vmDo(said)};
  try{r.start()}catch(e){voiceOnce.r=null;toast('تعذّر تشغيل المايكروفون');vmLater(2000)}}
// ================= الوضع الصوتي الدائم: يسمع «يا رفيق» على طول والتطبيق مفتوح، ويرد بالصوت =================
var VM={on:LS.get('rafiq.vmode','on')==='on',rec:null,blocked:!LS.get('rafiq.vmok',''),errs:0,t:0};
function vmBusy(){return document.hidden||voiceOnce.r||WT.rec||WT.playing||(('speechSynthesis' in window)&&(speechSynthesis.speaking||speechSynthesis.pending))}
function vmPaint(){const b=$('dvVoice');if(!b)return;b.hidden=!(drv.on||VM.on);b.classList.toggle('vmon',!!VM.rec)}
function vmStop(){clearTimeout(VM.t);const r=VM.rec;VM.rec=null;if(r){r.onend=r.onresult=r.onerror=null;try{r.abort()}catch(e){}}vmPaint()}
function vmLater(ms){clearTimeout(VM.t);if(VM.on&&!VM.blocked)VM.t=setTimeout(vmListen,ms||800)}
function vmListen(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR||!VM.on||VM.rec||VM.blocked)return vmPaint();if(vmBusy())return vmLater(1200);
  const r=new SR();r.lang='ar-SA';r.continuous=true;r.interimResults=false;r.maxAlternatives=1;VM.rec=r;let ok=false;
  r.onstart=()=>{ok=true;VM.errs=0;LS.set('rafiq.vmok','1');vmPaint()};
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){if(!e.results[i].isFinal)continue;const raw=String(e.results[i][0].transcript||''),n=normAr(raw);
    const m=n.match(/(?:^|\s)(?:يا\s*)?رفيق(?:ي|نا)?(?:\s+المشوار)?(?:\s+(.*))?$/);if(!m)continue;vmStop();const rest=m[1]?raw.replace(/^[\s\S]*?رفيق(?:ي|نا)?[\s،,.]*(?:المشوار[\s،,.]*)?/,'').trim()||m[1]:'';
    use('wake');if(rest)vmDo(rest);else{radioTone('ok');buzz(30);setTimeout(()=>voiceOnce(),260)}return}};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')VM.blocked=true;else if(e.error!=='no-speech'&&e.error!=='aborted')VM.errs++};
  r.onend=()=>{if(VM.rec!==r)return;VM.rec=null;if(!ok&&++VM.errs>=3)VM.blocked=true;vmPaint();vmLater(600)};
  try{r.start()}catch(e){VM.rec=null;VM.errs++;if(VM.errs>=3)VM.blocked=true;vmLater(2500)}vmPaint()}
function vmSet(on){VM.on=on;VM.used=Date.now();LS.set('rafiq.vmode',on?'on':'off');if(on){VM.blocked=false;VM.errs=0;vmLater(300)}else vmStop();vmPaint()}
// الجوال يحتاج لمسة منك أول مرة عشان يسمح للمايك (خاصة الآيفون)
document.addEventListener('pointerdown',()=>{if(VM.on&&VM.blocked){VM.blocked=false;VM.errs=0;vmLater(400)}},{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)vmStop();else vmLater(800)});
setTimeout(()=>{vmPaint();vmLater(1500)},1200);
// 35.8: الوضع الصوتي الدائم يتقفل لحاله بعد 10 دقائق بدون استخدام (إلا وأنت في وضع القيادة)، عشان المايك ما يسمع على الفاضي ويستهلك البطارية
setInterval(()=>{if(!VM.on||document.hidden)return;if(typeof drv!=='undefined'&&drv.on){VM.used=Date.now();return}if(Date.now()-(VM.used||Date.now())>600000){vmSet(false);toast('🎙️ قفّلت «يا رفيق» لأنه ما انستخدم 10 دقائق. تشغّله من الإعدادات',6000)}},60000);
function vmDo(said){VM.used=Date.now();toast('🎙 «'+said+'»',2500);if(!voiceCmd(said)){ai.voice=true;if(drv.on&&!drv.mini)$('dvMin').click();aiAsk(said)}vmLater(1500)}
const QH='rafiq.qhist';const qhGet=()=>{try{const v=JSON.parse(localStorage.getItem(QH)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch(e){return[]}};
function qhAdd(q){try{const l=[q,...qhGet().filter(x=>x!==q)].slice(0,8);localStorage.setItem(QH,JSON.stringify(l))}catch(e){}}
function qhClear(){try{localStorage.removeItem(QH)}catch(e){}}
// One search entry point. Preview provider handles geographic queries only after
// preserving shared-trip links, AI and the built-in smart question handlers.
let rafiqSearchTurn=0;
$('fSearch').onsubmit=async e=>{e.preventDefault();const turn=++rafiqSearchTurn,q=$('q').value.trim(),f=e.target;
  const backup=f.dataset.rfLegacy||(RafiqProviders.business(q)?'business':'');delete f.dataset.rfLegacy;
  const noai=!!f.dataset.noai;delete f.dataset.noai;
  RafiqProviders.cancel();window.RafiqUnifiedSearch?.cancel();if(!q)return;
  {const lk=q.match(/#(?:g|c)=[A-Za-z0-9_.-]+/);if(lk&&/rafiqalmishwar\.com|^#/.test(q)){$('q').value='';location.hash=lk[0];location.reload();return}}
  if(GLINK.test(q)||(!/[\u0600-\u06FFa-z]{3}/i.test(q.replace(/https?:\S+/g,''))&&parseLL(q))){$('q').value='';$('q').blur();$('res').hidden=true;pasteLoc(q);return}
  qhAdd(q);if(!backup&&AI_URL&&!noai){aiAsk(q);return}
  if(!backup&&await smartAsk(q))return;if(turn!==rafiqSearchTurn)return;
  if(!backup&&!noai&&window.RafiqUnifiedSearch?.search(q))return;
  const R=$('res');R.hidden=false;const reasons={empty:'لم يعثر قوقل على نتائج.',provider:'تعذّر الاتصال بقوقل.',timeout:'انتهت مهلة البحث في قوقل.',auth:'تعذر التحقق من مفتاح قوقل.',setup:'تعذر تهيئة قوقل.',manual:'تم اختيار البحث الاحتياطي.'};const label=reasons[backup]||'';const fallbackNote=backup==='store'?'<p class="rf-backup-note">نتائج بحث رفيق عن المنشآت</p>':backup?'<p class="rf-backup-note">'+label+' نتائج من بحث رفيق</p>':'';
  const P=RafiqProviders,c=map.getCenter();let gps=RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);
  let origin=gps?{lat:myPos[0],lng:myPos[1]}:c;
  const store=backup==='store',tiles=(store||backup==='business'||!backup)&&typeof OVT!=='undefined'?P.branchTiles(c,q,origin):[];
  let local=store?[]:namesIdx.map(x=>({...x,d:KIND[x.k]})),web=[],pending=tiles.length?2:1;
  let incomplete=false;
  const current=()=>turn===rafiqSearchTurn&&!R.hidden;
  const paint=()=>{
    if(!current())return;
    gps=RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);origin=gps?{lat:myPos[0],lng:myPos[1]}:c;
    const all=P.rank(q,[...local,...web],origin);
    const row=(x,i)=>{
      const dist=x.meters<1000?Math.round(x.meters)+' م':(x.meters/1000).toFixed(1)+' كم';
      const bearing=x.meters>=1&&typeof brgTxt==='function'?brgTxt([origin.lat,origin.lng],[x.lat,x.lng]):'';
      const label=[x.branchLabel,x.fuzzy?'اسم مشابه، تحقق من النتيجة':'',x.partial?'تطابق جزئي، الفرع غير مؤكد':x.remote&&!x.score?'اقتراح من الخريطة، تحقق من الاسم':'',x.d,dist+(gps?' من موقعك':' من مركز الخريطة'),bearing,x.remote?'OpenStreetMap':x.shop?'Overture Maps':''].filter(Boolean).join(' · ');
      return '<button type="button" data-i="'+i+'">'+esc(x.n)+'<small>'+esc(label)+'</small></button>'
    };
    R.innerHTML=fallbackNote+all.map(row).join('')+(pending?'<p>جارٍ البحث…</p>':incomplete?'<p role="status">'+(all.length?'النتائج جزئية.':'تعذّر إكمال البحث.')+' تحقق من الاتصال أو أعد المحاولة.</p>':all.length?'':'<p>لم تظهر نتائج. جرّب اسمًا أقصر أو حرّك الخريطة إلى الحي المطلوب.</p>');
    R.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=all[+b.dataset.i];rafiqSearchTurn++;P.cancel();showFound(x.lat,x.lng,x.n)});
    if(!pending&&incomplete&&typeof f.requestSubmit==='function'){
      const retry=document.createElement('button');retry.type='button';retry.textContent='إعادة البحث';
      retry.onclick=()=>{
        if(!current()||$('q').value.trim()!==q)return;
        if(tiles.length)OVT.retryFailed?.(tiles);
        if(backup)f.dataset.rfLegacy=backup;
        f.dataset.noai='1';f.requestSubmit()
      };
      R.append(retry)
    }
    if(!pending&&RafiqConfig.profile==='pilot'){
      const link=document.createElement('a');
      link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
      link.target='_blank';link.rel='noopener noreferrer';link.textContent='متابعة البحث في خرائط Google ↗';
      link.style.cssText='display:block;padding:14px 16px;background:#0f1630;color:#f8d36d;font-weight:700;text-align:center';
      R.append(link)
    }
  };
  paint();
  const jobs=[P.search('osm',{q,c},8000,()=>{incomplete=true}).then(rows=>{web=rows.map(x=>({...x,remote:true}));pending--;paint()})];
  if(tiles.length)jobs.push((async()=>{
    try{
      const request=OVT.get(tiles);
      const loaded=await (P.loadShopTiles?P.loadShopTiles(request):request);
      if(!Array.isArray(loaded)){incomplete=true;return}
      if(loaded.length<tiles.length)incomplete=true;
      if(!current())return;
      const matches=[];
      for(const tile of loaded){
        if(!current())return;
        if(!Array.isArray(tile)){incomplete=true;continue}
        for(const p of tile){
        if(!Array.isArray(p))continue;
        const [lat,lng,n,k,category]=p;
        matches.push({n,lat,lng,d:k==='fuel'?'محطة وقود':OVC[category]||OVKL[k]||'',shop:true})
      }
      }
      local=P.rank(q,[...local,...matches],origin)
    }catch{incomplete=true}finally{pending--;paint()}
  })());
  await Promise.allSettled(jobs);
};
$('q').addEventListener('input',()=>{rafiqSearchTurn++;if(!document.body.classList.contains('asking'))$('res').hidden=true;RafiqProviders.cancel();window.RafiqUnifiedSearch?.cancel();if(!$('q').value){$('res').hidden=true;if(document.body.classList.contains('asking')){askLayer.clearLayers();askMode(false)}}});
function qhDel(q){try{localStorage.setItem(QH,JSON.stringify(qhGet().filter(x=>x!==q)))}catch(e){}}
function askPanel(){const R=$('res');const h=qhGet(),back=ai.thread.length?'<button type="button" class="qhx" id="qhBack" style="margin-bottom:6px">↩ ارجع لمحادثة رفيق</button>':'';
  if(!h.length&&back){R.hidden=false;R.innerHTML=back+'<p class="fine">ما فيه عمليات بحث محفوظة.</p>';$('qhBack').onmousedown=e=>{e.preventDefault();aiPaint()};return}
  if(!h.length){if(R.querySelector('.qhl')||R.querySelector('.qhh')){R.hidden=true;R.innerHTML='';askMode(false)}return}
  R.hidden=false;
  R.innerHTML=back+'<div class="qhh"><p class="askh">عمليات البحث السابقة</p><button type="button" class="qhx" id="qhX">مسح الكل</button></div><div class="qhl">'+h.map(()=>'<div class="qhr"><button type="button" class="qhi"><span>🕘</span><b></b></button><button type="button" class="qhd" aria-label="حذف">✕</button></div>').join('')+'</div>';
  R.querySelectorAll('.qhr').forEach((r,i)=>{const q=h[i];r.querySelector('b').textContent=q;r.querySelector('.qhd').setAttribute('aria-label','حذف «'+q+'» من السجل');
    r.querySelector('.qhi').onmousedown=e=>{e.preventDefault();$('q').value=q;$('fSearch').requestSubmit()};
    r.querySelector('.qhd').onmousedown=e=>{e.preventDefault();qhDel(q);askPanel()}});
  $('qhX').onmousedown=e=>{e.preventDefault();qhClear();askPanel();toast('انمسح سجل البحث')};if($('qhBack'))$('qhBack').onmousedown=e=>{e.preventDefault();aiPaint()}}
$('q').addEventListener('focus',()=>{if($('q').value)return;const R=$('res');
  // إذا فيه محادثة ظاهرة نخليها، وإلا نعرض سجل البحث (حتى لو المحادثة مصغّرة أو مقفلة)
  if(ai.thread.length&&!R.hidden&&!R.classList.contains('mzd'))return;if(window.unMin)unMin(R);askPanel()});

const namesLayer=L.layerGroup().addTo(map);let namesTok=0,namesTimer=null,lastBox='',namesOn=LS.get('rafiq.names','1')!=='0';
$('nmOn').checked=namesOn;
$('nmOn').onchange=()=>{namesOn=$('nmOn').checked;LS.set('rafiq.names',namesOn?'1':'0');if(namesOn){lastBox='';loadNames()}else{namesLayer.clearLayers();$('nmInfo').textContent='الأسماء مخفية.'}};
let OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.openstreetmap.fr/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
{const g=LS.get('rafiq.ovp','');if(g&&OVERPASS.includes(g))OVERPASS=[g,...OVERPASS.filter(u=>u!==g)]}
// الخرائط اللي فيها أسماء أصلاً (حديثة، عامة، قوقل، هدهد) ما نكرر عليها أسماء الجبال والأودية
const NAMED_BASES=['vec','gen','goo','hud'];
let rfNamesDeferred=false;
const rfNamesPending=new Map();
function rfNamesQuery(q){
  if(rfNamesPending.has(q))return rfNamesPending.get(q);
  const p=Promise.resolve().then(()=>overpass(q)).finally(()=>rfNamesPending.delete(q));
  rfNamesPending.set(q,p);return p;
}
function rfNamesResume(){
 if(!document.hidden&&rfNamesDeferred){
  rfNamesDeferred=false;
  clearTimeout(namesTimer);namesTimer=setTimeout(loadNames,700)
 }
}
document.addEventListener('visibilitychange',rfNamesResume);
window.addEventListener('pageshow',rfNamesResume);
map.on('movestart',()=>{namesTok++;clearTimeout(namesTimer)});
async function loadNames(){
 ++namesTok;
 if(document.hidden){rfNamesDeferred=namesOn;return}
 rfNamesDeferred=false;

  if(!namesOn)return;
  if(NAMED_BASES.includes(document.body.dataset.base||LS.get('rafiq.base','vec'))){namesLayer.clearLayers();lastBox='';$('nmInfo').textContent='هذي الخريطة فيها الأسماء أصلاً. تظهر الأسماء الإضافية مع «برّية» و«تضاريس» و«فضائية».';return}
  if(map.getZoom()<10){namesLayer.clearLayers();lastBox='';$('nmInfo').textContent='قرّب الخريطة عشان تظهر الأسماء.';return}
  const b=map.getBounds().pad(.15);const box=[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()].map(x=>x.toFixed(3)).join(',');
  if(box===lastBox)return;const my=namesTok;$('nmInfo').textContent='جاري تحميل الأسماء…';
  const q=`[out:json][timeout:25];(node["natural"~"^(peak|hill|volcano|saddle|valley|ridge|cliff|rock|stone|sand|dune|plateau|spring)$"]["name"](${box});way["waterway"~"^(wadi|stream|river)$"]["name"](${box});way["natural"~"^(valley|ridge|cliff|sand|dune)$"]["name"](${box});node["place"~"^(locality|hamlet|village|isolated_dwelling)$"]["name"](${box}););out geom 500;`;
  let els=null;
  try{els=await rfNamesQuery(q)}catch(_){els=null}
  if(my!==namesTok||!namesOn)return;if(document.hidden){rfNamesDeferred=true;return}
  if(!els){$('nmInfo').textContent='تعذّر تحميل الأسماء الحين، حرّك الخريطة وبحاول مرة ثانية.';return}
  lastBox=box;namesLayer.clearLayers();namesIdx=[];const seen=new Set();let n=0;
  for(const e of els){const t=e.tags||{},nm=t['name:ar']||t.name;if(!nm)continue;let k,lat,lng;
    if(e.type==='node'){k=/^(peak|hill|volcano)$/.test(t.natural)?'peak':t.place?'place':'nat';lat=e.lat;lng=e.lon}
    else{const g=e.geometry||[];if(!g.length)continue;const isW=!!t.waterway||t.natural==='valley';k=isW?'wadi':'nat';
      if(isW||/ridge|cliff/.test(t.natural))L.polyline(g.map(p=>[p.lat,p.lon]),{color:isW?'#2f7fd0':'#8a5a2b',weight:isW?2:1.5,opacity:.6,dashArray:isW?null:'6 5',interactive:false}).addTo(namesLayer);
      const m=g.filter(Boolean)[Math.floor(g.filter(Boolean).length/2)];if(!m)continue;lat=m.lat;lng=m.lon}
    if(seen.has(k+nm))continue;seen.add(k+nm);n++;namesIdx.push({n:nm,k,lat,lng});
    const ele=parseFloat(t.ele),label=k==='peak'?'▲ '+nm+(isFinite(ele)?' ('+Math.round(ele)+' م)':''):nm;
    L.marker([lat,lng],{icon:L.divIcon({className:'',html:`<span class="lbl ${k}">${esc(label)}</span>`,iconSize:null,iconAnchor:[0,0]})}).on('click',()=>showFound(lat,lng,nm)).addTo(namesLayer)}
  $('nmInfo').textContent=n?`ظاهر ${n} اسم. اضغط أي اسم لخيارات أكثر.`:'ما فيه أسماء مسجلة لهذي المنطقة.'}
map.on('moveend',()=>{clearTimeout(namesTimer);namesTimer=setTimeout(loadNames,700);if(!myPos&&view==='home'){clearTimeout(paintWx.t);paintWx.t=setTimeout(paintWx,900)}});


// ================= «أوقف الكلام»: زر إغلاق، أو زر الإيقاف، أو Esc يسكّت رفيق ويلغي أي متابعة =================
function shh(){SPG++;try{speechSynthesis.cancel()}catch(e){}if(voiceOnce.r){const r=voiceOnce.r;voiceOnce.r=null;r.onend=r.onresult=null;try{r.abort()}catch(e){}$('dvVoice')&&$('dvVoice').classList.remove('on')}ai.voice=false;if(window.vmLater)vmLater(1500);shhPaint()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[aria-label^="إغلاق"],#dvEnd');if(b)shh()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')shh()});
// شريط الصوت: يطلع وقت ما رفيق يتكلم أو يشغّل اللاسلكي: خفض ورفع وإيقاف

function resetRafiqVolume(){
 if(SPC.u){
   SPC.u.__dead=true;
   SPC.u=null;
   SPG++;
   try{speechSynthesis.cancel()}catch(_){}
 }
 volSet(RAFIQ_LOW_VOLUME,true);
 const slider=$('volR');
 if(slider)slider.value=String(Math.round(RAFIQ_LOW_VOLUME*100));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetRafiqVolume()});
window.addEventListener('pagehide',resetRafiqVolume);
window.addEventListener('pageshow',event=>{if(event.persisted)resetRafiqVolume()});
function volSet(v,live){v=Math.round(Math.min(1,Math.max(0,v))*100)/100;
  if(v<=0){// للآخر = يسكت الحين، والمرة الجاية يرجع لآخر مستوى مسموع
    shh();try{if(WT.playing){WT.q.length=0;WT.playing.onended=null;WT.playing.stop();WT.playing=null;WT.now='';wtPaint()}}catch(_){}volPaint(0);return}
  VOL=document.hidden?RAFIQ_LOW_VOLUME:v;try{if(WT.outG)WT.outG.gain.value=1.4*VOL}catch(e){}try{const vv=$('wvV');if(vv)vv.volume=VOL}catch(e){}
  // الجملة اللي تنقال الحين: نكمّلها من مكانها بالمستوى الجديد (لما تترك الزر)
  if(!live)try{const u=SPC.u;if(u&&speechSynthesis.speaking&&Math.abs((u.volume||1)-VOL)>.01){const rest=SPC.t.slice(SPC.i).trim();u.__dead=true;speechSynthesis.cancel();if(rest){const n=spUtt(rest,u.__done);SPC.u=n;SPC.t=rest;SPC.i=0;speechSynthesis.speak(n)}else{SPC.u=null;u.__done&&u.__done()}}}catch(e){}
  volPaint()}
function volPaint(x){const v=x===undefined?VOL:x,r=$('volR'),l=$('volI');if(r&&document.activeElement!==r)r.value=Math.round(v*100);if(r)r.style.setProperty('--p',Math.round(v*100)+'%');if(l)l.textContent=v<=0?'🔇':v<.4?'🔈':v<.75?'🔉':'🔊'}
function shhPaint(){const b=$('sndBar');if(!b)return;let on=false;try{on=speechSynthesis.speaking||speechSynthesis.pending}catch(e){}on=on||!!voiceOnce.r||!!(window.WT&&WT.playing);if(on&&b.hidden)volPaint();b.hidden=!on;if(on){const q=$('qkInfo');let lift='';try{if(q&&!q.hidden&&getComputedStyle(q).display!=='none'){const t=q.getBoundingClientRect().top;if(t>0)lift=Math.round(innerHeight-t+10)+'px'}}catch(e){}if(b.style.bottom!==lift)b.style.bottom=lift}}
{const w=document.createElement('div');w.id='sndBar';w.hidden=true;w.setAttribute('role','group');w.setAttribute('aria-label','صوت رفيق');
 w.innerHTML='<span id="volI" aria-hidden="true">🔊</span><input type="range" id="volR" min="0" max="100" step="5" aria-label="مستوى صوت رفيق. للآخر يسكت">';
 document.body.appendChild(w);const r=$('volR');['pointerdown','touchstart','click'].forEach(ev=>r.addEventListener(ev,e=>e.stopPropagation()));
 r.addEventListener('input',()=>{const v=r.value/100;r.style.setProperty('--p',r.value+'%');if(v>0)volSet(v,true);else volPaint(0)});
 r.addEventListener('change',()=>{volSet(r.value/100);r.blur()});volPaint();(function visiblePulse(draw,delay){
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
})(shhPaint,400)}

;(()=>{
  const dialog=$('rfShop'),field=$('rfShopName'),form=$('fSearch');
  $('rfStore').onclick=()=>{
    field.value=$('q').value.trim();
    dialog.querySelector('.rf-status').textContent='';dialog.showModal();
    field.select();
  };
  $('rfShopClose').onclick=()=>dialog.close();
  $('rfShopForm').onsubmit=e=>{
    e.preventDefault();
    const value=field.value.trim();
    if(!value){field.value='';field.reportValidity();return}
    dialog.close();
    $('q').value=value;
    $('q').dispatchEvent(new Event('input'));
    form.dataset.rfLegacy='store';
    form.requestSubmit();
  };
})();

;
// Route-aware search 25.3
const RafiqAlong=(()=>{
 const P=RafiqProviders,limit=20000,band=1200;
 function parse(text){
  if(!text||/[#/:]/.test(text))return;
  const q=P.placeWords(text),m=q.match(/^(?:اقرب )?(محطه بنزين|محطه وقود|محطه|مسجد|جامع|صراف الي|صراف|مطعم|مقهي|كوفي|صيدليه|بقاله|مخبز|مستشفي|مكتبه|قرطاسيه) (علي طريقي|بطريقي|في طريقي|علي دربي|بدربي|علي الطريق|علي مساري|قدامي|باتجاه وجهتي|ما يبعدني عن مساري)( قبل الاذان)?$/);
  if(!m)return;
  if(m[1]==='جامع')m[1]='مسجد';if(m[1]==='قرطاسيه')m[1]='مكتبه';
  if(m[3]&&m[1]!=='مسجد')return;
  return {q:'اقرب '+(m[1]==='محطه'?'محطه وقود':m[1]),prayer:!!m[3],nearLine:m[2].startsWith('ما ')}
 }
 function path(geo,location){
  if(!Array.isArray(geo)||geo.length<2||geo.some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>90||Math.abs(p[1])>180))return;
  const k=111195,l=k*Math.cos(geo[0][0]*Math.PI/180),parts=[];
  let total=0;
  for(let i=1;i<geo.length;i++){
   const a=geo[i-1],b=geo[i],x=(b[1]-a[1])*l,y=(b[0]-a[0])*k,len=Math.hypot(x,y);
   if(len<.01)continue;
   parts.push({a,x,y,len,s:total});total+=len
  }
  if(!parts.length)return;
  function project(ll,segs){
   let best=Infinity,s=0;
   for(const p of segs){
    const x=(ll[1]-p.a[1])*l,y=(ll[0]-p.a[0])*k,t=Math.min(1,Math.max(0,(x*p.x+y*p.y)/(p.len*p.len)));
    const d=(x-t*p.x)**2+(y-t*p.y)**2;
    if(d<best){best=d;s=p.s+p.len*t}
   }
   return {s,side:Math.sqrt(best)}
  }
  const here=location&&project(location,parts),gps=!!here&&here.side<=250;
  const start=gps?here.s:0,end=Math.min(total,start+limit);
  function at(s){
   const p=parts.find(p=>p.s+p.len>=s)||parts.at(-1),t=Math.min(1,Math.max(0,(s-p.s)/p.len));
   return [p.a[0]+p.y*t/k,p.a[1]+p.x*t/l]
  }
  const keys=new Set();
  for(let i=start;;i+=2500){
   const [lat,lng]=at(Math.min(i,end));for(const id of P.tiles({lat,lng}))keys.add(id);
   if(i>=end)break
  }
  const range=parts.filter(p=>p.s<=end+band&&p.s+p.len>=start-band);
  return {gps,start,end,at,total,tiles:[...keys],locate(ll){
   const {s,side}=project(ll,range);
   if(s<=start+5||s>end||side>band||(s>=total-.01&&side>20))return;
   return {s,side,ahead:s-start}
  }}
 }
 function find(req,line,rows){
  const [lat,lng]=line.at(line.start),out=[];
  for(const r of P.rank(req.q,rows,{lat,lng},rows.length)){
   const pos=line.locate([r.lat,r.lng]);if(pos)out.push({...pos,n:r.n,lat:r.lat,lng:r.lng})
  }
  return out.sort((a,b)=>req.nearLine?a.side-b.side||a.ahead-b.ahead:a.ahead-b.ahead||a.side-b.side).slice(0,6)
 }
 const meters=n=>n<1000?Math.round(n)+' م':(n/1000).toFixed(1)+' كم';
 async function road(points,signal){
  const coords=points.map(([a,b])=>b.toFixed(6)+','+a.toFixed(6)).join(';');
  const response=await fetch('https://routing.openstreetmap.de/routed-car/route/v1/driving/'+coords+'?overview=false&steps=false',{signal});
  if(!response.ok)throw Error();
  const j=await response.json(),r=j.routes?.[0];
  if(j.code!=='Ok'||r?.legs?.length!==points.length-1||![r.distance,r.duration,r.legs[0].duration].every(v=>Number.isFinite(v)&&v>=0)||(j.waypoints!=null&&(!Array.isArray(j.waypoints)||j.waypoints.length!==points.length||j.waypoints.some(w=>!Number.isFinite(w?.distance)||w.distance<0||w.distance>120))))throw Error();
  return r
 }
 async function compare(line,r,signal,baseline={}){
  const a=line.at(line.start),b=line.at(baseline.end??Math.min(line.total,r.s+1500));
  const direct=baseline.direct??=await road([a,b],signal);
  if(signal.aborted)throw Error();
  const via=await road([a,[r.lat,r.lng],b],signal);
  return {distance:via.distance-direct.distance,time:via.duration-direct.duration,arrival:via.legs[0].duration}
 }
 return {parse,path,find,compare,meters}
})();
;(()=>{
 const A=RafiqAlong,form=$('fSearch'),input=$('q'),box=$('res'),legacy=form.onsubmit;
 let job;
 function stop(){job?.abort();job=null}
 input.addEventListener('input',stop);
 window.addEventListener('pagehide',stop);
 function current(){return mode==='car'?cur?.routes?.[cur.sel||0]:null}
 form.onsubmit=async function(e){
  stop();
  const text=input.value.trim(),req=A.parse(text);
  if(!req)return legacy.call(this,e);
  e.preventDefault();delete form.dataset.rfLegacy;delete form.dataset.noai;
  const turn=++rafiqSearchTurn;
  RafiqProviders.cancel();window.RafiqUnifiedSearch?.cancel();qhAdd(text);
  const controller=job=new AbortController(),route=current();
  box.hidden=false;box.classList.remove('mzd');box.replaceChildren();
  const note=document.createElement('p');note.className='rf-backup-note';box.append(note);
  const line=route&&A.path(route.geo,typeof myPos!=='undefined'&&Array.isArray(myPos)?myPos:null);
  // ما فيه طريق مخطط: نعرض الأقرب حولك بدل ما نوقف، ونوضح السبب
  if(!route){if(req.prayer){note.textContent='خطّط طريقًا بالسيارة أولًا ثم أعد البحث على مسارك.';return}
   input.value=req.q.replace(/^اقرب /,'أقرب ').replace(/ الي$/,' آلي').replace(/ه(?= |$)/g,'ة');form.dataset.noai='1';typeof toast==='function'&&toast('ما فيه طريق مخطط، هذي الأقرب حولك',3500);return legacy.call(this,e)}
  if(!line){note.textContent='خطّط طريقًا بالسيارة أولًا ثم أعد البحث على مسارك.';return}
  if(!line.gps&&typeof drv!=='undefined'&&drv.on){note.textContent='تعذّر تحديد تقدّمك على المسار. حدّث موقعك أو أعد حساب الطريق.';return}
  const driving=()=>typeof drv!=='undefined'&&drv.on;
  const lost=()=>line.gps&&!RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);
  const valid=()=>{
   if(turn!==rafiqSearchTurn||controller.signal.aborted||box.hidden||input.value.trim()!==text)return false;
   if(lost()||(!line.gps&&driving())){
    box.replaceChildren(note);note.textContent='الموقع غير دقيق أو قديم. حدّث موقعك ثم أعد البحث.';return false
   }
   if(line.gps&&typeof myPos!=='undefined'&&Array.isArray(myPos)){
    const [lat,lng]=line.at(line.start);
    if(RafiqProviders.distance({lat,lng},{lat:myPos[0],lng:myPos[1]})>350){box.replaceChildren(note);note.textContent='تغيّر موقعك، أعد البحث لتحديث النتائج.';return false}
   }
   if(current()!==route){box.replaceChildren(note);note.textContent='تغيّر المسار، أعد البحث.';return false}
   return true
  };
  if(!valid())return;
  note.textContent='أبحث أمامك على المسار…';
  try{
   const data=await RafiqProviders.loadShopTiles(OVT.get(line.tiles),10000,controller.signal);if(!valid())return;
   if(!data?.some(Array.isArray))throw Error();
   const rows=[];
   for(const tile of data)for(const p of Array.isArray(tile)?tile:[]){
    if(!Array.isArray(p))continue;
    const [lat,lng,n,k,c]=p;rows.push({lat,lng,n,shop:true,d:k==='fuel'?'محطة وقود':OVC[c]||OVKL[k]||''})
   }
   const matches=A.find(req,line,rows);
   const origin=line.gps?'من موضعك على الطريق':'من بداية المسار';
   note.textContent=(matches.length?'':'لم أجد نتائج في البيانات المتاحة. ')+origin+' · نطاق البحث '+A.meters(line.end-line.start)+' · حتى ١٫٢ كم جانبيًا'+(matches.length?' · حساب القيادة يرسل نقاط الطريق إلى OpenStreetMap':'');
   if(req.prayer&&matches.length)note.textContent+=' · اضغط حساب القيادة للتحقق من وقت الوصول قبل الأذان';
   const baseline={end:Math.min(line.total,Math.max(...matches.map(r=>r.s),line.start)+1500)};
   if(matches.length)note.textContent+=' · مقارنة إلى نقطة واحدة بعد '+A.meters(baseline.end-line.start);
   if(data.some(tile=>!Array.isArray(tile)))note.textContent='بعض بيانات الطريق غير متاحة، النتائج جزئية. '+note.textContent;
   const estimates=new Map(),intro=note.textContent;
   note.setAttribute?.('aria-live','polite');
   const cards=new Map(),queryTime=Date.now();
   function summarize(){
    const now=Date.now(),all=[...estimates.values()];
    const ranked=all.filter(x=>!req.prayer||x.deadline>now+x.arrival*1000)
      .sort((a,b)=>a.time-b.time||a.distance-b.distance);
    note.textContent=intro;
    for(const [r,card] of cards)card.title.textContent=r.n;
    if(all.length<2)return;
    if(!ranked.length){
     note.textContent='لم يتأكد الوصول قبل الأذان لأي من الخيارات المحسوبة. '+intro;return
    }
    const best=ranked[0],minutes=Math.ceil(best.time/60);
    const tied=ranked.filter(x=>Math.ceil(x.time/60)===minutes);
    const label=tied.length===1?best.name:'تعادل '+tied.map(x=>x.name).join(' و');
    const first=Math.min(...ranked.map(x=>Math.ceil(x.arrival/60)));
    const fastest=ranked.filter(x=>Math.ceil(x.arrival/60)===first);
    const different=!fastest.some(x=>tied.includes(x));
    for(const x of ranked){
     const tag=tied.includes(x)?'أقل التفاف زمني':different&&fastest.includes(x)?'أسرع وصول':'';
     if(tag){cards.get(x.stop).title.textContent=tag+' · '+x.stop.n}
    }
    const early=different?'أسرع وصول إلى التوقف · '+fastest.map(x=>x.name).join(' و')+' خلال نحو '+first+' د. ':'';
    const scope=req.prayer?' · يمكن بلوغ '+ranked.length+' من '+all.length+' خيارات محسوبة قبل الأذان حسب التقدير وقت الحساب':'';
    note.textContent='أقل وقت إضافي تقديري بين '+ranked.length+' من '+matches.length+' نتائج · '+label+' · '+minutes+' د تقريبًا'+scope+'، دون الزحام ومدة التوقف. '+early+intro;
   }
   let busy=false;
   for(const r of matches){
    const item=document.createElement('button'),details=document.createElement('small'),calc=document.createElement('button');
    item.type=calc.type='button';
    details.textContent='بعد '+A.meters(r.ahead)+' على المسار · البعد الجانبي '+A.meters(r.side)+' · Overture Maps';
    const title=document.createElement('span');title.textContent=r.n;cards.set(r,{title});item.append(title,details);item.onclick=()=>{if(valid()){stop();box.hidden=true;showFound(r.lat,r.lng,r.n)}};
    calc.textContent='حساب القيادة عبر المكان';calc.style.cssText='color:#77540b;background:#fff5d6;font-size:14px;padding:10px;width:100%;white-space:normal';
    calc.onclick=async()=>{
     if(!valid()||busy)return;
     estimates.delete(r);summarize();
     busy=true;calc.textContent='جارٍ حساب الفرق…';
     const sub=new AbortController(),abort=()=>sub.abort(),timer=setTimeout(abort,12000);
     controller.signal.addEventListener('abort',abort);
     try{
      const x=await A.compare(line,r,sub.signal,baseline);if(!valid())return;
      const minutes=s=>Math.ceil(Math.abs(s)/60)+' د';
      let msg='الوصول خلال نحو '+minutes(x.arrival)+' · ';
      msg+=x.distance<0||x.time<0?'اختلف الطريق، لا تتوفر مقارنة موثوقة':'زيادة تقريبية '+A.meters(x.distance)+' و'+minutes(x.time)+' مقارنة برحلة مباشرة إلى نقطة المقارنة على المسار، دون التوقف أو الزحام';
      let deadline=null;
      if(req.prayer){
       const now=Date.now();let p;try{p=prNext([r.lat,r.lng],queryTime)}catch(_){}
       if(Number.isFinite(p?.t))deadline=p.t;
       msg+=p&&Number.isFinite(p.t)?' · وصول تقديري '+(now+x.arrival*1000<p.t?'قبل ':'عند أو بعد ')+'أذان '+p.n:' · تعذّر تحديد الأذان'
      }
      if(x.time>=0&&x.distance>=0){
       const name=matches.some(m=>m!==r&&m.n===r.n)?r.n+' (بعد '+A.meters(r.ahead)+')':r.n;
       estimates.set(r,{name,time:x.time,distance:x.distance,arrival:x.arrival,deadline,stop:r});summarize()
      }
      calc.textContent=msg
     }catch(_){if(valid())calc.textContent='تعذّر حساب القيادة · اضغط لإعادة المحاولة'}
     finally{clearTimeout(timer);controller.signal.removeEventListener('abort',abort);busy=false}
    };
    box.append(item,calc)
   }
  }catch(_){if(valid())note.textContent='تعذّر تحميل بيانات الطريق، أعد البحث عند توفر الاتصال.'}
 }
})();
