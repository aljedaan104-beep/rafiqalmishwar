// رفيق المشوار: الواجهات (كل الشاشات)
// ================= الواجهات =================
let tripEdit=false,tripSure='',rmSure='';
let view='home',menuOpen=false,lastRefresh=0,refreshT=null;
const navTrail=RafiqNav.createTrail();
const wiz={title:'',dest:null};
let homeConfirm=null;
function clearHomeConfirm(){homeConfirm=null}
function menuConfirm(key,action){
  if(homeConfirm?.key===key&&homeConfirm.until>Date.now()){clearHomeConfirm();return action()}
  homeConfirm={key,until:Date.now()+5000};render();toast('اضغط تأكيد الحذف خلال خمس ثوانٍ');
  setTimeout(()=>{if(homeConfirm?.key===key&&homeConfirm.until<=Date.now()){clearHomeConfirm();if(view==='home')render()}},5100)
}
function menuArmed(key){return homeConfirm?.key===key&&homeConfirm.until>Date.now()}
let shareBusy=false;
function tripNavState(){return {joined:live.joined,room:!!live.room,state:live.state,saved:!!LSj('rafiq.trip',null),busy:shareBusy,points:pts.length}}
async function openTripEntry(){
  const intent=RafiqNav.tripIntent(tripNavState());
  if(intent==='busy')return toast('جاري تجهيز الرحلة، لحظة…');
  if(intent==='active')return setView('trip',true);
  if(intent==='pending')return setView('wait',true);
  if(intent==='joining'||intent==='reconnecting'){
    if(intent==='joining'&&!$('joinModal').hidden){updateJoinModal();return}
    return toast('جاري الاتصال بالرحلة. حاول بعد لحظات.');
  }
  if(intent==='resume'){
    shareBusy=true;try{tabPaint();if(!await resumeSaved(LSj('rafiq.trip',null)))toast('تعذّر استئناف الرحلة. جرّب مرة ثانية.')}
    catch(_){toast('تعذّر استئناف الرحلة. تحقق من الاتصال.')}
    finally{shareBusy=false;tabPaint()}return;
  }
  // Starting a new location-sharing session always requires a deliberate confirmation.
  setView('w0',true);
}
async function startShare(){
  if(shareBusy)return;
  if(live.room||live.joined||LSj('rafiq.trip',null))return openTripEntry();
  if(!myName())return setView('w0',true);
  shareBusy=true;wiz.title='رحلة '+myName();wiz.dest=null;
  const b=$('w0Go');if(b){b.disabled=true;b.textContent='جاري تجهيز الرحلة…'}
  try{const reason=rfTripBlock();if(reason)return toast(reason);if(await createTrip())setView('w3',true);else toast('لم تبدأ المشاركة. تحقق من وجود رحلة مفتوحة قبل إعادة المحاولة.')}
  catch(_){toast('تعذّر بدء المشاركة. تأكد من الاتصال وحاول مرة ثانية.');if(live.room&&!live.joined)try{closeRoom(true,true)}catch(_){}}
  finally{shareBusy=false;if(view==='w0')render();tabPaint()}
}
function openOfflineFromHome(){off.est=null;off.layer=null;off.from=null;setView('offline',true)}
function setView(v,open){
  if(v==='sos')v='home';
  if(!Object.hasOwn(VIEWS,v))return;
  if(v!==view){
    clearTimeout(refreshT);refreshT=null;
    if(view==='offline'){off.est=null;off.from=null}
    if(window.hmOpen)hmOpen(false);else document.body.classList.remove('hmOpen');
    navTrail.visit(v);use('v_'+v);
  }
  if(document.body.classList.contains('asking')){$('res').hidden=true;askMode(false)}
  // Changing screens must not erase route points. Clearing remains an explicit action.
  view=v;menuOpen=false;tripEdit=false;tripSure='';
  if(open!==undefined)card.classList.toggle('open',!!open);
  if(v==='home'&&isMob())card.classList.remove('open');
  render();
}
function goBack(){
  let v=navTrail.previous();
  if(!Object.hasOwn(VIEWS,v)||(['trip','w3'].includes(v)&&!live.joined)||(v==='wait'&&!live.room))v='home';
  setView(v,v==='home'||v==='measure'?false:true)
}
function refresh(soon){if(document.hidden||typing()||!['home','trip','back'].includes(view))return;
  if(view==='home'&&!document.body.classList.contains('hmOpen')){tabPaint();paintWx();return}
  const now=Date.now(),target=view,run=()=>{refreshT=null;if(document.hidden||view!==target||typing())return;lastRefresh=Date.now();render()};
  if(now-lastRefresh>1500){clearTimeout(refreshT);run()}else if(refreshT===null)refreshT=setTimeout(run,soon?300:1500)
}
const steps=n=>`<div class="steps">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}<span>الخطوة ${['١','٢','٣'][n-1]} من ٣</span></div>`;
const ico=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;

const environmentNotice=()=>RafiqConfig.profile==='production'?'':'<p class="sub" role="status">'+(RafiqConfig.profile==='staging'?'بيئة اختبار — استخدم بيانات تجريبية':RafiqConfig.profile==='pilot'?(RafiqConfig.workerUrl&&RafiqConfig.brokers.length?'نسخة تجريبية على الموقع':'نسخة اختبار على الموقع — الخدمات المشتركة معطّلة مؤقتًا'):'نسخة معاينة — الخدمات المشتركة معطّلة')+'</p>';
// فتاوى السفر: كل فتوى فتحناها من الموقع الرسمي للشيخ وكتبنا ملخصها من نصها، مع رابطها الكامل (آخر تحقق 29 ديسمبر 2026)
const RF_TRAVEL_FATWAS=[
 [
  "baz",
  "الصلاة",
  "مشروعية الجمع والقصر للمسافر أثناء سفره",
  "القصر سنة للمسافر ما دام في سفره: يصلي الظهر والعصر والعشاء ركعتين. والنازل المستريح الأفضل له ألا يجمع، فإن احتاج إلى الجمع فلا حرج.",
  "https://binbaz.org.sa/fatwas/8858/%D9%85%D8%B4%D8%B1%D9%88%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AC%D9%85%D8%B9-%D9%88%D8%A7%D9%84%D9%82%D8%B5%D8%B1-%D9%84%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%A7%D8%AB%D9%86%D8%A7%D8%A1-%D8%B3%D9%81%D8%B1%D9%87"
 ],
 [
  "baz",
  "الصلاة",
  "هل الأفضل للمسافر القصر بلا جمع أو الجمع والقصر؟",
  "لا تلازم بين القصر والجمع؛ فللمسافر أن يقصر ولا يجمع، وترك الجمع أفضل إذا كان نازلًا غير سائر.",
  "https://binbaz.org.sa/fatwas/5044/%D9%87%D9%84-%D8%A7%D9%84%D8%A7%D9%81%D8%B6%D9%84-%D9%84%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%A7%D9%84%D9%82%D8%B5%D8%B1-%D8%A8%D9%84%D8%A7-%D8%AC%D9%85%D8%B9-%D8%A7%D9%88-%D8%A7%D9%84%D8%AC%D9%85%D8%B9-%D9%88%D8%A7%D9%84%D9%82%D8%B5%D8%B1"
 ],
 [
  "baz",
  "الصلاة",
  "متى يباح القصر والجمع للمسافر؟",
  "القصر في الرباعية فقط، والمغرب والفجر لا تقصران. ويبدأ القصر إذا فارق المسافر عمران بلده، أما ما دام في البلد فيصلي أربعًا.",
  "https://binbaz.org.sa/fatwas/12159/%D9%85%D8%AA%D9%89-%D9%8A%D8%A8%D8%A7%D8%AD-%D8%A7%D9%84%D9%82%D8%B5%D8%B1-%D9%88%D8%A7%D9%84%D8%AC%D9%85%D8%B9-%D9%84%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1"
 ],
 [
  "baz",
  "الصلاة",
  "مدة القصر في السفر",
  "السفر الذي تُترخص فيه رخصه هو ما يُعد سفرًا عرفًا، ومقداره تقريبًا ثمانون كيلو مترًا.",
  "https://binbaz.org.sa/fatwas/5024/%D9%85%D8%AF%D8%A9-%D8%A7%D9%84%D9%82%D8%B5%D8%B1-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D9%81%D8%B1"
 ],
 [
  "baz",
  "الصلاة",
  "حكم الجمع والقصر لمن سافر أكثر من أربعة أيام",
  "من عزم على الإقامة أكثر من أربعة أيام أتم عند الجمهور وهو الأحوط، ومن لم يجزم بمدة إقامته قصر ولا بأس أن يجمع.",
  "https://binbaz.org.sa/fatwas/1678/%D8%AD%D9%83%D9%85-%D8%A7%D9%84%D8%AC%D9%85%D8%B9-%D9%88%D8%A7%D9%84%D9%82%D8%B5%D8%B1-%D9%84%D9%85%D9%86-%D8%B3%D8%A7%D9%81%D8%B1-%D8%A7%D9%83%D8%AB%D8%B1-%D9%85%D9%86-%D8%A7%D8%B1%D8%A8%D8%B9%D8%A9-%D8%A7%D9%8A%D8%A7%D9%85"
 ],
 [
  "baz",
  "الصلاة",
  "قصر الصلاة لمن سفره دائمًا",
  "سائقو السيارات ومن يتكرر سفرهم في حكم المسافرين؛ يشرع لهم القصر ويجوز لهم الجمع.",
  "https://binbaz.org.sa/fatwas/20709/%C2%A0%D9%82%D8%B5%D8%B1-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D9%84%D9%85%D9%86-%D8%B3%D9%81%D8%B1%D9%87-%D8%AF%D8%A7%D9%89%D9%85%D8%A7"
 ],
 [
  "baz",
  "الصلاة",
  "هل تجب صلاة الجماعة على المسافر؟",
  "ليس للمسافر أن يصلي وحده في محل تقام فيه الجماعة، بل يصلي مع الناس ويتم معهم.",
  "https://binbaz.org.sa/fatwas/4512/%D9%87%D9%84-%D8%AA%D8%AC%D8%A8-%D8%B5%D9%84%D8%A7%D8%A9-%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D8%A9-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1"
 ],
 [
  "baz",
  "الصيام",
  "أيهما أفضل للمسافر الفطر أم الصيام؟",
  "الأفضل للمسافر الفطر مطلقًا، ومن صام فلا حرج. ويتأكد الفطر إذا اشتد الحر وعظمت المشقة، ولا فرق بين السفر بالطائرة وغيرها.",
  "https://binbaz.org.sa/fatwas/11677/%D8%A7%D9%8A%D9%87%D9%85%D8%A7-%D8%A7%D9%81%D8%B6%D9%84-%D9%84%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%A7%D9%84%D9%81%D8%B7%D8%B1-%D8%A7%D9%85-%D8%A7%D9%84%D8%B5%D9%8A%D8%A7%D9%85"
 ],
 [
  "baz",
  "الطهارة",
  "بعض أحكام السفر",
  "من رخص السفر: الفطر في رمضان، وقصر الصلاة، والجمع، والمسح على الخفين ثلاثة أيام بلياليها بدل يوم وليلة.",
  "https://binbaz.org.sa/fatwas/15059/%D8%A8%D8%B9%D8%B6-%D8%A7%D8%AD%D9%83%D8%A7%D9%85-%D8%A7%D9%84%D8%B3%D9%81%D8%B1"
 ],
 [
  "baz",
  "الطائرة",
  "كيف يؤدي المسلم الصلاة في الطائرة؟",
  "يصليها حسب طاقته: قائمًا يركع ويسجد إن استطاع، وإلا جالسًا يومئ. والأفضل أول الوقت، ولا بأس بتأخيرها لآخر الوقت ليصليها في الأرض.",
  "https://binbaz.org.sa/fatwas/4040/%D9%83%D9%8A%D9%81-%D9%8A%D9%88%D8%AF%D9%8A-%D8%A7%D9%84%D9%85%D8%B3%D9%84%D9%85-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D8%B7%D8%A7%D9%89%D8%B1%D8%A9"
 ],
 [
  "baz",
  "الطائرة",
  "ما كيفية الصلاة في الطائرة؟",
  "في الفريضة يستقبل القبلة ويدور مع الطائرة، وفي النافلة تكفيه جهة سيره.",
  "https://binbaz.org.sa/fatwas/4298/%D9%85%D8%A7-%D9%83%D9%8A%D9%81%D9%8A%D8%A9-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D9%81%D9%8A-%D8%A7%D9%84%D8%B7%D8%A7%D9%89%D8%B1%D8%A9"
 ],
 [
  "uth",
  "الصلاة",
  "هل يجب قصر الصلاة في السفر",
  "القصر سنة مؤكدة جدًا وليس بواجب. والجمع مسنون إذا جد به السير، أما النازل فالأفضل ألا يجمع، وإن جمع فلا بأس.",
  "https://binothaimeen.net/content/12046"
 ],
 [
  "uth",
  "الصلاة",
  "القول الراجح في قصر الصلاة وجمعها للمبتعث",
  "يرى الشيخ أن المقيم مدة محددة للدراسة ونحوها مسافر يقصر ولو طالت المدة، وهذا خلاف قول أكثر العلماء. والأفضل ألا يجمع إلا لمشقة.",
  "https://binothaimeen.net/content/1332"
 ],
 [
  "uth",
  "الصلاة",
  "هل يلزم المسافر النازل حضور الجماعة في المسجد؟",
  "يلزمه حضور الجماعة في المسجد، ويقصر إذا فاتته أو كان بعيدًا عن المساجد يشق عليه الحضور.",
  "https://binothaimeen.net/content/13453"
 ],
 [
  "uth",
  "الصلاة",
  "حكم أداء الراتبة في السفر",
  "تسقط عن المسافر راتبة الظهر والمغرب والعشاء فقط، أما راتبة الفجر وبقية النوافل فباقية.",
  "https://old.binothaimeen.net/content/9117"
 ],
 [
  "uth",
  "الصيام",
  "المسافر مخير بين الصيام والفطر",
  "يرى الشيخ أن الصوم أفضل للمسافر ما لم يشق عليه، فإن شق مشقة محتملة جاز، وإن كانت مشقة مؤثرة حرم عليه الصوم.",
  "https://binothaimeen.net/s/9q35fMH8"
 ],
 [
  "uth",
  "الطهارة",
  "مدة المسح على الخفين للمقيم والمسافر",
  "مدة المسح للمسافر ثلاثة أيام بلياليها، أي اثنتان وسبعون ساعة، تبدأ من أول مرة مسح.",
  "https://binothaimeen.net/content/7849"
 ],
 [
  "uth",
  "الطهارة",
  "أدلة المسح على الخفين",
  "من ابتدأ المسح مقيمًا ثم سافر أتم مسح مسافر، ومن ابتدأه مسافرًا ثم أقام أتم مسح مقيم.",
  "https://binothaimeen.net/content/556"
 ],
 [
  "uth",
  "الطهارة",
  "هل يلزم التيمم لكل صلاة؟",
  "المسافر الذي لم يجد الماء يتيمم، ولا يلزمه التيمم لكل صلاة ما لم ينتقض، وحمل الماء للوضوء ليس بواجب.",
  "https://binothaimeen.net/content/7384"
 ],
 [
  "uth",
  "الطائرة",
  "كيف يصلي إذا لم يجد الماء في الطائرة؟",
  "إن كانت الطائرة تهبط قبل خروج الوقت انتظر وصلِّ بوضوء وقيام، وإلا صلِّ في الطائرة على حسب حالك.",
  "https://binothaimeen.net/content/6944"
 ],
 [
  "uth",
  "الطائرة",
  "حكم الصلاة في الطائرة جالسًا مع إمكان القيام",
  "يقف إن تمكن، ويستقبل القبلة إن استطاع وإلا صلى حيث كان وجهه، ويركع ويسجد بحسب استطاعته.",
  "https://binothaimeen.net/content/1203"
 ],
 [
  "uth",
  "الطائرة",
  "الصلاة في الطائرة والجهل بالقبلة",
  "لا يؤخر الصلاة حتى يخرج وقتها، ويسأل المضيفين عن القبلة في الفريضة، أما النافلة فيصلي حيث كان وجهه.",
  "https://binothaimeen.net/content/8145"
 ]
];
const VIEWS={
home:{html(){
  const saved=LSj('rafiq.trip',null),nSaved=loadR().length;
  const btn=(id,icon,label,detail='')=>`<button class="rf-tool" id="${id}" type="button"><span class="rf-tool-icon" aria-hidden="true">${ico(icon)}</span><span><b>${label}</b>${detail?`<small>${detail}</small>`:''}</span></button>`;
  return `<div class="v rf-menu">
    <header class="rf-menu-head"><img src="logo.svg?v=3" alt="" width="36" height="36"><div><h2>رفيق المشوار</h2>${myName()?'<p>أهلاً '+esc(myName())+'</p>':''}</div><button class="ib" id="hMenuClose" aria-label="إغلاق القائمة">${ico('x')}</button></header>
    ${environmentNotice()}
    ${!isStandalone()&&(isIOS||isAndroid||bip)&&!LS.get('rafiq.instx','')?`<div class="hinst"><button id="hInst">📲 <b>أضف التطبيق لشاشتك</b><small>يفتح مثل أي تطبيق</small></button><button class="ib sm" id="hInstX" aria-label="إخفاء">${ico('x')}</button></div>`:''}
    ${saved&&!live.joined&&!live.room?`<div class="rf-resume"><button class="btn" id="hResume">${ico('users')}استئناف «${esc(saved.title||'الرحلة')}»</button><button id="hForget" class="ib${menuArmed('saved')?' rf-confirm':''}" aria-label="${menuArmed('saved')?'تأكيد حذف سجل الرحلة':'احذف سجل الرحلة من جهازي'}">${ico('trash')}</button></div>`:''}
    ${window.rfGroups?[['journeys','مشاويري'],['nearby','حولك']].map(([g,t])=>`<section class="rf-group" aria-label="${t}"><h3>${t}</h3><div class="rf-tools">${rfGroups[g].filter(([k])=>!['saved','back','grp'].includes(k)).map(([k,ic,n])=>`<button class="rf-tool" type="button" data-go="${k}"><span class="rf-tool-icon" aria-hidden="true">${ico(ic)}</span><span><b>${k==='route'?esc(RafiqNav.quickState(tripNavState()).route):k==='trip'?esc(RafiqNav.quickState(tripNavState()).trip):n}</b></span></button>`).join('')}</div></section>`).join(''):''}
    <section class="rf-group" aria-label="أدوات المشوار">
      <h3>أدوات المشوار</h3><div class="rf-tools">
        ${btn('hBack','shield','الرجوع الآمن',track.on?'مسارك قيد التسجيل':track.pts.length>1?'لديك مسار مسجّل':'تسجيل المسار والرجوع')}
        ${btn('hSaved','save','محفوظاتي',nSaved?nSaved+' مسار محفوظ':'المسارات المحفوظة')}
        ${btn('hGrp','users','مجموعاتي','الدردشة والطلعات')}
        ${btn('hSplit','check','حساب الطلعة','مين يحوّل لمين')}
        ${btn('hShare','share','شارك التطبيق')}
        ${btn('hFatwa','compass','فتاوى السفر','ابن باز وابن عثيمين')}
        ${btn('hFr24','plane','الطائرات حولك','تفتح في Flightradar24')}
      </div>
    </section>
    ${shownTrack?`<button class="btn ghost" id="hHideTrack">${ico('x')}إخفاء المسار المعروض</button>`:''}
    ${pts.length>1?`<div class="rf-current-route"><div><small>طريقك الحالي</small><b>${esc((endName('a')||'البداية')+' ← '+(endName('b')||'الوجهة'))}</b></div><button class="ib" id="hRtOpen" aria-label="افتح الطريق">${ico('nav')}</button><button class="ib${menuArmed('route')?' rf-confirm':''}" id="hRtClr" aria-label="${menuArmed('route')?'تأكيد مسح الطريق':'امسح الطريق'}">${ico('trash')}</button></div>`:''}
    <section class="rf-group" aria-label="التطبيق"><h3>التطبيق</h3><div class="rf-tools">
      ${window.rfModePick?btn('hMode','flag','غيّر الوضع',localStorage.getItem('rafiq.mcoff')==='1'?'وترجع بطاقة الوضع':'بر · سفر · مشوار'):''}${btn('hSet','dots','الإعدادات')}${btn('hTour','flag','جولة تعريفية')}
      ${btn('hSugg','chat','أرسل ملاحظة')}
    </div></section>
    <a class="rf-credit" href="https://fadaa4.com/" target="_blank" rel="noopener"><img src="fadaa4-mark.png" alt="" width="24" height="24"><span>من تطوير شركة الفضاء الرابع</span></a>
  </div>`},
 bind(){
  $('hMenuClose').onclick=()=>{if(window.hmOpen)hmOpen(false,true)};
  document.querySelectorAll('.rf-menu [data-go]').forEach(b=>b.onclick=()=>{try{hmOpen(false,true)}catch(_){}rfGo(b.dataset.go)});
  if($('hMode'))$('hMode').onclick=()=>{try{hmOpen(false,true)}catch(_){}window.rfModePick&&rfModePick(true)};
  $('hShare').onclick=shareApp;
  $('hFatwa').onclick=()=>setView('fatwa',true);
  $('hFr24').onclick=()=>{const c=(typeof myPos!=='undefined'&&myPos)||[map.getCenter().lat,map.getCenter().lng];window.open(`https://www.flightradar24.com/${(+c[0]).toFixed(2)},${(+c[1]).toFixed(2)}/9`,'_blank','noopener')};
  if($('hSplit'))$('hSplit').onclick=()=>{if(VIEWS.split)setView('split',true);else if(window.splitOpen)splitOpen();else toast('حدّث التطبيق عشان تفتح حساب الطلعة')};
  $('hBack').onclick=()=>setView('back',true);
  $('hSaved').onclick=()=>{cleanOpen=false;setView('saved',true)};
  $('hSet').onclick=()=>setView('set',true);
  $('hGrp').onclick=()=>{if(window.grpsOpen)grpsOpen();else setView('grp',true)};
  $('hSugg').onclick=()=>setView('sugg',true);
  $('hTour').onclick=()=>{try{hmOpen(false)}catch(_){}window.trOffer&&trOffer()};
  if($('hInst'))$('hInst').onclick=openInstall;
  if($('hInstX'))$('hInstX').onclick=()=>{LS.set('rafiq.instx','1');render()};
  if($('hResume'))$('hResume').onclick=openTripEntry;
  if($('hForget'))$('hForget').onclick=()=>menuConfirm('saved',()=>{LS.del('rafiq.trip');render();toast('حذفت سجل الرحلة من جهازك')});
  if($('hHideTrack'))$('hHideTrack').onclick=()=>{map.removeLayer(shownTrack);shownTrack=null;render()};
  if($('hRtOpen'))$('hRtOpen').onclick=()=>{setView('measure',false);map.fitBounds(L.latLngBounds(pts).pad(.2))};
  if($('hRtClr'))$('hRtClr').onclick=()=>menuConfirm('route',()=>{clearRoute();render();toast('مسحت الطريق من الخريطة')});
  paintWx()
 }},


w1:{html(){return`<div class="v">${steps(1)}
    <h2 class="ttl">وش اسم الرحلة؟</h2>
    <input class="in lg" id="wTitle" maxlength="40" placeholder="مثال: طلعة نفود الثويرات" value="${esc(wiz.title)}">
    <label class="lb" for="wName">اسمك اللي يشوفه الربع</label>
    <input class="in" id="wName" maxlength="24" placeholder="مثال: أبو فهد" value="${esc(myName())}">
    <div class="row2"><button class="btn ghost" id="wCancel">إلغاء</button><button class="btn pri" id="wNext">التالي</button></div></div>`},
 bind(){setTimeout(()=>{if(!wiz.title)$('wTitle').focus()},250);
  $('wCancel').onclick=()=>{if(!live.joined)placeDest(null);wiz.dest=null;setView('home')};
  $('wNext').onclick=()=>{const t=$('wTitle').value.trim(),n=$('wName').value.trim();if(!t){$('wTitle').focus();return toast('اكتب اسم الرحلة')}if(!n){$('wName').focus();return toast('اكتب اسمك')}if(!nameOk(n)){$('wName').focus();return nameBad()}
    wiz.title=t;LS.set('rafiq.name',n);$('wTitle').blur();$('wName').blur();setView('w2',false);if(myPos)map.setView(myPos,12);else startGeo()}}},

w2:{html(){const D=wiz.dest;return`<div class="v">${steps(2)}
    <h2 class="ttl">وين الوجهة؟</h2>
    ${D?`<div class="strip"><span class="ic">${ico('flag')}</span><span class="tx"><small>الوجهة</small><b style="font-size:20px">${esc(D.n)}</b><small>${myPos?esc(fmtD(hav(myPos,[D.la,D.ln]))+' منك · '+bearing(myPos,[D.la,D.ln])):'اضغط مكان ثاني لتغييرها'}</small></span></div>`
       :`<div class="empty">اضغط على مكان الوجهة في الخريطة، أو ابحث عنه من فوق</div>`}
    ${D?`<input class="in" id="wDestName" maxlength="40" placeholder="سمّ المكان (اختياري)، مثل: المخيم" value="${esc(D.n==='الوجهة'?'':D.n)}">`:''}
    <div class="row2"><button class="btn ghost" id="wPrev">رجوع</button><button class="btn pri" id="wNext2" ${D?'':'disabled'}>التالي</button></div>
    ${D?'':'<button class="btn ghost" id="wSkip" style="min-height:40px;font-size:14px;color:var(--mut)">بدون وجهة الحين</button>'}</div>`},
 bind(){$('wPrev').onclick=()=>setView('w1',true);
  if($('wDestName'))$('wDestName').oninput=e=>{wiz.dest.n=e.target.value.trim()||'الوجهة';placeDest(wiz.dest)};
  $('wNext2').onclick=next;if($('wSkip'))$('wSkip').onclick=next;
  async function next(){if(shareBusy)return;shareBusy=true;const b=$('wNext2'),skip=$('wSkip');if(b){b.disabled=true;b.textContent='لحظة…'}if(skip)skip.disabled=true;try{const reason=rfTripBlock();if(reason)return toast(reason);if(await createTrip())setView('w3',true);else if(view==='w2')toast('تعذّر تجهيز الرحلة؛ جرّب مجدداً')}catch(_){if(live.room&&!live.joined)closeRoom(true,true);toast('تعذّر تجهيز الرحلة')}finally{shareBusy=false;if(view==='w2')render();tabPaint()}}}},

wx:{html(){const[ll,where]=wxSpot(),P=ajCurrent(),T=WXT,w=WXC.peek(wxKey(ll)),html=w?wxHtml(w,where,ll):'';
  const tb=[['now','الحين'],['days','الأيام'],['wind','الرياح'],['rain','المطر']];
  return`<div class="v ajw">
    <div class="thead"><div class="ttl2">الأجواء</div><button class="ib" id="wxRef" aria-label="تحديث">↻</button><button class="ib" id="wxClose" aria-label="إغلاق">${ico('x')}</button></div>
    <div class="wxplace"><span>📍 ${esc(wxSpot()[1].replace(/^(عند|في) /,''))}</span>${WXP?'<button class="btn sm" id="wxMe">◎ موقعي</button>':''}<button class="btn sm" id="wxOther">🗺️ مكان ثاني</button></div>
    <div class="seg sset" id="wxTabs">${tb.map(([k,n])=>`<button type="button" data-v="${k}" class="${T===k?'on':''}" aria-pressed="${T===k}">${n}</button>`).join('')}</div>
    ${T==='now'?`<div class="wxb" id="wxBox"${html?'':' hidden'}>${html}</div><div id="wxStatus" class="empty"${html?' hidden':''}>${WXX.failed===ajIdentity()?'تعذّر تحميل الطقس؛ جرّب التحديث ↻':'جاري تحميل الطقس…'}</div>
      ${ajDust()}`
     :T==='wind'?ajWind():!P?`<div class="empty">${WXX.failed===ajIdentity()?'ما قدرت أجيب التوقعات، تأكد من النت واضغط ↻':'جاري تحميل التوقعات…'}</div>`
     :T==='days'?ajDays(P):ajRain(P)}
    <p class="src">المصدر: Open-Meteo (نماذج ECMWF و GFS و ICON) وجودة الهواء من Copernicus CAMS. توقعات وليست رصد مباشر.</p>
  </div>`},
 bind(){$('wxClose').onclick=()=>setView('home');$('wxRef').onclick=()=>{wxInvalidate();ajInvalidate();render()};
  $('wxTabs').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;WXT=b.dataset.v;LS.set('rafiq.wxt',WXT);use('wx_'+WXT);render()};
  $('wxOther').onclick=()=>{const c=map.getCenter(),ll=[c.lat,c.lng];WXP={ll,n:nearName(ll)||'وسط الخريطة'};toast('🗺️ هذا طقس وسط الخريطة. حرّك الخريطة واضغط «مكان ثاني» لمكان غيره');render()};
  if($('wxMe'))$('wxMe').onclick=()=>{WXP=null;render()};
  if($('wxAsk'))$('wxAsk').onclick=()=>aiAsk('وش رأيك بالأجواء اليوم وبكرة عند '+(WXP?WXP.n:'موقعي')+' للطلعة البرية؟ اذكر المطر والغبار والرياح والبرد');
  ajLoad()}},


pray:{html(){const[ll,where]=prSpot(),now=Date.now(),p=prayers(ll[0],ll[1],now),nx=prNext(ll,now),A=prCfg(),K=[21.422487,39.826206],qb=Math.round(brg(ll,K)),qd=hav(ll,K);
  const rows=[['fajr','الفجر'],['sun','الشروق'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
  return`<div class="v ajw prv">
    <div class="thead"><div class="ttl2">🕌 أوقات الصلاة</div><button class="ib" id="prClose" aria-label="إغلاق">${ico('x')}</button></div>
    <div class="wxplace"><span>📍 ${esc(where)}</span>${PRP?'<button class="btn sm" id="prMe">◎ موقعي</button>':''}<button class="btn sm" id="prOther">🗺️ مكان ثاني</button></div>
    <div class="prnext"><small>الصلاة الجاية</small><b>${nx.n}</b><span class="num">${clock(nx.t)}</span><em id="prLeft">${prLeftTx(nx.t-now)}</em></div>
    <div class="prlist">${rows.map(([k,n])=>{const t=p[k],past=t<now,cur=nx.k===k&&dayOf(nx.t)==='',on=!!A.on[k];
      return`<div class="prrow${cur?' cur':''}${past?' past':''}"><b>${n}</b><span class="num">${clock(t)}</span><button class="prbell${on?' on':''}" data-al="${k}" aria-pressed="${on}" aria-label="منبه ${n}">${on?'🔔':'🔕'}</button></div>`}).join('')}</div>
    <h3 class="sh">🕌 منبه الصلاة</h3>
    <p class="sub">اضغط الجرس جنب أي صلاة عشان ينبهك. ينبهك قبل الأذان بـ:</p>
    <div class="seg sset" id="prOff">${[0,5,10,15,30].map(m=>`<button type="button" data-v="${m}" class="${A.off===m?'on':''}" aria-pressed="${A.off===m}">${m?m+' د':'عند الأذان'}</button>`).join('')}</div>
    <div class="seg sset" id="prSnd">${ALS.map(([k,n])=>`<button type="button" data-v="${k}" class="${A.snd===k?'on':''}" aria-pressed="${A.snd===k}">${n}</button>`).join('')}</div>
    <label class="tgl"><input type="checkbox" id="prVoice"${A.voice?' checked':''}> ينطق «حان وقت صلاة…» مع صوت التنبيه</label>
    <div class="grid2"><button class="btn" id="prTest">🔊 جرّب المنبه</button><button class="btn" id="prIcs">📅 أضفه لتقويم جوالك</button></div>
    <p class="sub"><b>مهم:</b> منبه التطبيق يشتغل والتطبيق مفتوح. عشان ينبهك حتى لو قفلت التطبيق أو الجوال، اضغط «أضفه لتقويم جوالك»: يضيف مواعيد ${Object.values(A.on).filter(Boolean).length?'الصلوات اللي فعّلتها':'الصلوات الخمس'} لـ 30 يوم بتنبيه، بحسب ${esc(where)}.</p>
    <h3 class="sh">⏰ منبهاتي</h3>
    <p class="sub">منبه للدوام أو لأي موعد خاص. تختار الوقت والأيام والصوت.</p>
    <div class="allist">${ALM.list().length?ALM.list().map(a=>`<div class="alrow${a.on?'':' off'}"><button class="altg" data-alon="${a.id}" aria-pressed="${a.on}" aria-label="${a.on?'طفّ':'شغّل'} ${esc(a.label)}">${a.on?'🔔':'🔕'}</button>
        <span class="num">${alClock(a.h,a.m)}</span><b>${esc(a.label)}</b><small>${alDays(a)} · ${ALS.find(x=>x[0]===a.snd)[1]}</small><button class="ib sm" data-aldel="${a.id}" aria-label="احذف ${esc(a.label)}">${ico('trash')}</button></div>`).join(''):'<div class="empty">ما عندك منبهات للحين.</div>'}</div>
    ${ALM.form?`<div class="alform">
      <div class="alf1"><label>الوقت<input type="time" id="alT" value="${ALM.form.t}" required></label><label>الاسم<input type="text" id="alL" maxlength="30" placeholder="مثلاً: الدوام" value="${esc(ALM.form.l)}"></label></div>
      <div class="aldays" id="alD">${AD.map(([d,n])=>`<button type="button" data-d="${d}" class="${ALM.form.d.includes(d)?'on':''}" aria-pressed="${ALM.form.d.includes(d)}">${n}</button>`).join('')}</div>
      <p class="sub">${ALM.form.d.length?'يتكرر في الأيام المختارة.':'ما اخترت أيام: يرن مرة وحدة بس.'}</p>
      <div class="seg sset" id="alS">${ALS.map(([k,n])=>`<button type="button" data-v="${k}" class="${ALM.form.s===k?'on':''}" aria-pressed="${ALM.form.s===k}">${n}</button>`).join('')}</div>
      <div class="grid2"><button class="btn pri" id="alSave">حفظ المنبه</button><button class="btn" id="alCancel">إلغاء</button></div></div>`
    :`<div class="grid2"><button class="btn pri" id="alNew">＋ منبه جديد</button><button class="btn" id="alIcs"${ALM.list().length?'':' disabled'}>📅 منبهاتي للتقويم</button></div>`}
    <div class="grid2"><button class="btn" data-snd="siren">🚨 اسمع صافرة الشرطة</button><button class="btn" data-snd="chime">🔔 اسمع النغمة الهادئة</button></div>
    <div class="ajbox">🕋 القبلة من ${esc(where)}: <b>${qb}°</b> (${bearing(ll,K)}) · تبعد ${esc(fmtD(qd))}</div>
    <p class="src">الحساب على تقويم أم القرى (الفجر 18.5°، والعشاء بعد المغرب بساعة ونص، وفي رمضان ساعتين) ويتحسب على جوالك بدون نت. ممكن يختلف دقيقة أو دقيقتين عن تقويم المسجد.</p>
  </div>`},
 bind(){$('prClose').onclick=()=>setView('home');
  $('prOther').onclick=()=>{const c=map.getCenter(),ll=[c.lat,c.lng];PRP={ll,n:nearName(ll)||'وسط الخريطة'};render();prPill()};
  if($('prMe'))$('prMe').onclick=()=>{PRP=null;render();prPill()};
  document.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{const A=prCfg(),k=b.dataset.al;A.on[k]=!A.on[k];prSave(A);use('pr_alarm');if(A.on[k]){prUnlock();toast('🔔 بنبهك '+(A.off?'قبل '+PRN2[k]+' بـ '+A.off+' دقيقة':'وقت '+PRN2[k])+' والتطبيق مفتوح')}render()});
  $('prOff').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const A=prCfg();A.off=+b.dataset.v;prSave(A);render()};
  $('prVoice').onchange=e=>{const A=prCfg();A.voice=e.target.checked;prSave(A)};
  $('prTest').onclick=()=>{prUnlock();prRing(prNext(prSpot()[0],Date.now()).k,true)};
  $('prIcs').onclick=prIcs;
  $('prSnd').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const A=prCfg();A.snd=b.dataset.v;prSave(A);render()};
  document.querySelectorAll('[data-alon]').forEach(b=>b.onclick=()=>{const L=ALM.list(),a=L.find(x=>x.id===b.dataset.alon);if(!a)return;a.on=!a.on;if(a.on&&!a.d.length)a.once=alNextOnce(a.h,a.m);ALM.save(L);if(a.on)prUnlock();render()});
  document.querySelectorAll('[data-aldel]').forEach(b=>b.onclick=()=>{const L=ALM.list().filter(x=>x.id!==b.dataset.aldel);ALM.save(L);toast('حذفت المنبه');render()});
  document.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>{prUnlock();alRingUI({label:b.dataset.snd==='siren'?'تجربة صافرة الشرطة':'تجربة النغمة الهادئة',snd:b.dataset.snd,test:true})});
  if($('alNew'))$('alNew').onclick=()=>{const n=new Date(Date.now()+36e5);ALM.form={t:String(n.getHours()).padStart(2,'0')+':00',l:'',d:[0,1,2,3,4],s:'siren'};render();setTimeout(()=>{const t=$('alT');t&&t.focus()},50)};
  if($('alIcs'))$('alIcs').onclick=alIcs;
  if($('alCancel'))$('alCancel').onclick=()=>{ALM.form=null;render()};
  if($('alD'))$('alD').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const F=ALM.form;F.t=$('alT').value||F.t;F.l=$('alL').value;const d=+b.dataset.d;F.d=F.d.includes(d)?F.d.filter(x=>x!==d):[...F.d,d].sort();render()};
  if($('alS'))$('alS').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const F=ALM.form;F.t=$('alT').value||F.t;F.l=$('alL').value;F.s=b.dataset.v;render()};
  if($('alSave'))$('alSave').onclick=()=>{const F=ALM.form,v=($('alT').value||'').split(':');if(v.length<2||!isFinite(+v[0]))return toast('اختر وقت المنبه');
    const h=+v[0],m=+v[1],a={id:rnd(8),label:($('alL').value||'').trim().slice(0,30)||'منبه',h,m,d:F.d.slice(),snd:F.s,on:true,once:F.d.length?0:alNextOnce(h,m)};
    const L=ALM.list();L.push(a);L.sort((x,y)=>x.h*60+x.m-(y.h*60+y.m));ALM.save(L.slice(0,30));ALM.form=null;prUnlock();use('alarm_new');
    const nx=alNext(a);toast('⏰ «'+a.label+'» يرن '+(nx?alWhen(nx):'')+' والتطبيق مفتوح',6000);render()};
  clearInterval(prTick.h);prTick.h=setInterval(prTick,1000)}},

set:{html(){const t=themeGet(),bk=+LS.get('rafiq.bkAt','0'),seg=(id,cur,opts)=>`<div class="seg sset" id="${id}">${opts.map(([v,n])=>`<button type="button" data-v="${v}" class="${cur===v?'on':''}" aria-pressed="${cur===v}">${n}</button>`).join('')}</div>`;
  return`<div class="v sett">
    <div class="thead"><div class="ttl2">الإعدادات</div><button class="ib" id="stClose" aria-label="إغلاق">${ico('x')}</button></div>
    ${environmentNotice()}
    <p class="sub">رفيق المشوار · الإصدار <bdi dir="ltr">${esc($('rfVersion').textContent)}</bdi> · ${RafiqConfig.profile==="pilot"?"تجريبي عام":RafiqConfig.profile==="preview"?"معاينة خاصة":"تطبيق الويب"}</p>
    <p class="sub" id="rfReleaseStatus" role="status">${esc(RafiqPWA.status())}</p>
    <details><summary class="btn">حالة الخدمات</summary>
      <p class="sub">يتحقق الفحص من الإعدادات دون إرسال موقعك. الخدمة المهيأة تحتاج تجربة فعلية للتأكد من عملها.</p>
      <button id="stServices" type="button" class="btn">فحص الآن</button>
      <div id="stResults" role="status" aria-live="polite"></div>
    </details>
    <h3 class="sh">🎨 المظهر</h3>
    ${seg('stTheme',t,[['day','نهاري'],['night','ليلي'],['solar','حسب الشمس'],['red','أحمر']])}
    <p class="sub">${{solar:'يتبدّل المظهر حسب الشروق والغروب في موقعك.',day:'المظهر الافتراضي. تبقى الخريطة نهارية حتى بعد الغروب.',night:'داكن دائماً.',red:'كل الشاشة بالأحمر: ما يبهر عيونك بالليل في البر، وتبقى تشوف النجوم والطريق.'}[t]}</p>
    <h3 class="sh">🧭 اتجاه الخريطة وأنت تمشي</h3>
    ${seg('stHup',drv.hup?'1':'0',[['1','مع اتجاه سيرك'],['0','الشمال فوق']])}
    ${rfAdvice.settings()}<h3 class="sh">🎙️ الصوت</h3>
    <label class="tgl"><input type="checkbox" id="stTts"${window.ttsOn&&ttsOn()?' checked':''}> 🔊 القراءة الصوتية (رفيق يقرأ الردود وإرشاد القيادة)</label>
    <label class="tgl"><input type="checkbox" id="stVm"${VM.on?' checked':''}> الوضع الصوتي الدائم (قل «يا رفيق» وأمرك)</label>
    <h3 class="sh">💾 النسخة الاحتياطية</h3>
    <p class="sub">احفظ أماكنك ومساراتك وجهات الاتصال والإعدادات في ملف خاص. لا يشمل مفاتيح الرحلات والإشعارات أو الخرائط المنزّلة. احتفظ بالملف في مكان آمن، وأعد ربط الإشعارات بعد النقل.${isIOS&&!isStandalone()?' <b>مهم في الآيفون:</b> إذا التطبيق مو مضاف للشاشة الرئيسية، ممكن الجوال يمسح بياناته لو ما فتحته أسبوع.':''}</p>
    <div class="grid2"><button class="btn pri" id="stBk">📤 احفظ نسخة احتياطية</button><button class="btn" id="stRs">📥 رجّع نسخة</button></div>
    ${['pilot','production'].includes(RafiqConfig.profile)?'<button class="btn" id="stKeep">استعادة بيانات المجموعة المفقودة من هذا الجهاز</button><p class="sub">نسخة محلية مساعدة؛ لا تستبدل الموجود ولا تغني عن حفظ ملف احتياطي خاص بك.</p>':''}
    <p class="sub ${bk?'':'warnt'}">${bk?'آخر نسخة: '+new Date(bk).toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'long'}):'ما حفظت نسخة للحين.'}</p>
    <h3 class="sh">🗺️ الخرائط والملفات</h3>
    <div class="grid2"><button class="btn" id="stImp">📥 استيراد GPX / KML / GeoJSON</button><button class="btn" id="stPos">↺ رجّع الأزرار مكانها</button></div>
    <h3 class="sh">🔐 الأذونات</h3>
    <div class="plist">
      <div class="prow"><span>📍 الموقع</span><b id="pmLoc" class="pst">…</b><button class="btn sm" data-pm="loc">فعّل</button></div>
      <div class="prow"><span>🧭 البوصلة</span><b id="pmCmp" class="pst">…</b><button class="btn sm" data-pm="cmp">فعّل</button></div>
      <div class="prow"><span>🎙️ المايك</span><b id="pmMic" class="pst">…</b><button class="btn sm" data-pm="mic">فعّل</button></div>
      <div class="prow"><span>🔔 الإشعارات</span><b id="pmNot" class="pst">…</b><button class="btn sm" data-pm="not">فعّل</button></div>
    </div>
    <p class="sub">إذا شي «مقفل»: افتح إعدادات الجوال ← المتصفح (أو رفيق) ← واسمح له.</p>
    <h3 class="sh">ℹ️ عن رفيق</h3>
    <div class="grid2"><a class="btn ghost" href="privacy.html" target="_blank" rel="noopener">🔒 سياسة الخصوصية</a><button class="btn ghost" id="stQs">${ico('chat')}الأسئلة المتبقية اليوم</button></div>
    <a class="btn ghost" href="watch.html" target="_blank" rel="noopener">🕰 الساعة لسطح المكتب (افتحها من الكمبيوتر)</a>
    <a class="cpy" href="https://fadaa4.com/" target="_blank" rel="noopener"><img src="fadaa4-mark.png" alt="شعار شركة الفضاء الرابع"><span>© ${new Date().getFullYear()} رفيق المشوار<b>لشركة الفضاء الرابع</b></span></a>
  </div>`},
 bind(){$('stClose').onclick=()=>setView('home');
  $('stTheme').onclick=e=>{const b=e.target.closest('[data-v]');if(b)themeSet(b.dataset.v)};
  $('stHup').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;drv.hup=b.dataset.v==='1';LS.set('rafiq.hup',drv.hup?'1':'0');hupApply();render()};
  rfAdvice.bind();$('stVm').onchange=e=>vmSet(e.target.checked);$('stTts').onchange=e=>{LS.set('rafiq.tts',e.target.checked?'1':'0');if(!e.target.checked)try{speechSynthesis.cancel()}catch(_){}toast(e.target.checked?'🔊 القراءة الصوتية شغّالة':'🔇 قفّلت القراءة الصوتية')};
  RafiqServices.bind($('stServices'),$('stResults'));
  $('stBk').onclick=bkSave;$('stRs').onclick=bkRestore;if($('stKeep'))$('stKeep').onclick=restoreKeep;$('stImp').onclick=geoImport;
  $('stPos').onclick=()=>{if(window.resetPos)resetPos();toast('رجّعت الأزرار لمكانها')};
  $('stQs').onclick=()=>{let u=0;try{u=(JSON.parse(localStorage.getItem('rafiq.rq')||'{}').n)||0}catch(e){}toast(RQ.max>1000?'ما عليك حد يومي':'باقي لك اليوم '+Math.max(0,RQ.max-u)+' سؤال من '+RQ.max)};
  document.querySelectorAll('[data-pm]').forEach(b=>b.onclick=async()=>{const k=b.dataset.pm;
    if(k==='loc'){startGeo(true);toast('اسمح للموقع إذا طلب')}
    else if(k==='cmp'){try{await cmpSensor()}catch(e){}}
    else if(k==='mic'){try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop())}catch(e){toast('المايك مقفل من إعدادات الجوال')}}
    else if(k==='not'){try{if(typeof pushEnable==='function')await pushEnable();else await Notification.requestPermission()}catch(e){}}
    setTimeout(permPaint,800)});
  permPaint()}},

rul:{html(){const P=RU.pts,n=P.length,tot=lineLen(P),seg=n>1?hav(P[n-2],P[n-1]):0,deg=n>1?Math.round(brg(P[n-2],P[n-1])):null;
  return`<div class="v">
    <div class="thead"><div class="ttl2">📏 المسطرة</div><button class="ib" id="ruClose" aria-label="إغلاق">${ico('x')}</button></div>
    ${n?`<div class="tstat"><div><small>المجموع</small><b>${esc(fmtD(tot))}</b></div><div><small>آخر جزء</small><b>${n>1?esc(fmtD(seg)):'—'}</b></div><div><small>الاتجاه</small><b>${deg!=null?deg+'° '+bearing(P[n-2],P[n-1]):'—'}</b></div><div><small>النقاط</small><b>${n}</b></div></div>`
      :'<div class="empty">المس الخريطة عشان تحط نقاط، وأحسب لك المسافة والاتجاه بينها.</div>'}
    <div class="grid2"><button class="btn" id="ruUndo"${n?'':' disabled'}>↶ تراجع</button><button class="btn" id="ruMe">◎ ابدأ من موقعي</button></div>
    <div class="grid2"><button class="btn" id="ruSave"${n>1?'':' disabled'}>${ico('save')}احفظه</button><button class="btn" id="ruGpx"${n?'':' disabled'}>⬇ GPX</button></div>
    ${n?`<button class="btn ghost danger" id="ruClr">${ico('trash')}امسح وابدأ من جديد</button>`:''}
  </div>`},
 bind(){$('ruClose').onclick=()=>setView('home');
  $('ruUndo').onclick=()=>{RU.pts.pop();ruSync();render()};
  $('ruMe').onclick=async()=>{let p=myPos;if(!p){try{p=await getFix(8000)}catch(e){}}if(!p)return toast('ما قدرت أحدد موقعك');RU.pts=[[p[0],p[1]]];ruSync();render();map.setView(p,Math.max(map.getZoom(),14));toast('بدأت من موقعك، المس الخريطة للنقطة الجاية')};
  $('ruSave').onclick=()=>{if(RU.pts.length<2)return;const a=loadR(),d=new Date();a.unshift({id:String(Date.now()),kind:'track',name:'قياس '+d.toLocaleDateString('ar-SA-u-nu-latn'),pts:RU.pts.slice(),dist:lineLen(RU.pts),date:d.toLocaleDateString('ar-SA-u-nu-latn')});if(storeR(a))toast('حفظته في «محفوظاتي»')};
  $('ruGpx').onclick=()=>saveGpx('قياس '+new Date().toISOString().slice(0,10),RU.pts.length>1?RU.pts:null,RU.pts.map((p,i)=>[p[0],p[1],'نقطة '+(i+1)]));
  if($('ruClr'))$('ruClr').onclick=()=>{RU.pts=[];ruSync();render()}}},

barr:{html(){const T=BR.tab,tb=[['now','حالة الربيع'],['fy','الفياض'],['fq','الفقع']];
  return`<div class="v ajw">
    <div class="thead"><div class="ttl2">البر</div><button class="ib" id="brClose" aria-label="إغلاق">${ico('x')}</button></div>
    <div class="seg sset" id="brTabs">${tb.map(([k,n])=>`<button type="button" data-v="${k}" class="${T===k?'on':''}" aria-pressed="${T===k}">${n}</button>`).join('')}</div>
    ${T==='fy'?brFy():T==='fq'?brFq():brNow()}
  </div>`},
 bind(){$('brClose').onclick=()=>setView('home');
  $('brTabs').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;BR.tab=b.dataset.v;LS.set('rafiq.brt',BR.tab);use('barr_'+BR.tab);render()};
  const on=(id,f)=>{const x=$(id);if(x)x.onclick=f};
  on('brNdvi',()=>{OV.ndvi=!OV.ndvi;ovSave();ovApply();if(OV.ndvi){map.setZoom(Math.min(map.getZoom(),9));card.classList.remove('open')}render()});
  on('brRef',()=>{BR.at={};BR.d={};brLoad(true);render()});
  document.querySelectorAll('[data-fy]').forEach(x=>x.onclick=()=>{const f=(BR.d.fy||[])[+x.dataset.fy];if(!f)return;if(!OV.ndvi){OV.ndvi=true;ovSave();ovApply()}brMark(f.ll,f.n);map.setView(f.ll,11);card.classList.remove('open')});
  document.querySelectorAll('[data-fq]').forEach(x=>x.onclick=()=>{const r=FQ[+x.dataset.fq];if(!r)return;if(!OV.ndvi){OV.ndvi=true;ovSave();ovApply()}brMark(r.ll,r.n);map.setView(r.ll,8);card.classList.remove('open')});
  brLoad()}},
w0:{html(){return`<form class="v" id="tripStartForm">
    <h2 class="ttl">ابدأ رحلة جماعية</h2>
    <p class="sub">بعد بدء المشاركة، يمكن لأعضاء الرحلة الذين توافق عليهم رؤية موقعك المباشر عند توفره. تستطيع إيقاف إرسال الموقع أو إنهاء الرحلة من لوحة الرحلة.</p>
    <label class="lb" for="w0Name">اسمك الذي يظهر للأعضاء</label>
    <input class="in lg" id="w0Name" maxlength="24" placeholder="مثلاً: أبو فهد" autocomplete="nickname" value="${esc(myName())}" required>
    <button class="btn pri big" id="w0Go" type="submit"${shareBusy?' disabled':''}>${ico('users')}${shareBusy?'جاري تجهيز الرحلة…':'ابدأ مشاركة موقعي'}</button>
    <button class="btn ghost" type="button" id="w0X"${shareBusy?' disabled':''}>رجوع</button></form>`},
 bind(){
  const name=$('w0Name');if(!name.value)setTimeout(()=>{if(view==='w0'&&name.isConnected)name.focus()},80);
  $('tripStartForm').onsubmit=e=>{e.preventDefault();const v=name.value.trim();if(!v)return toast('اكتب اسمك');if(!nameOk(v))return nameBad();if(!LS.set('rafiq.name',v.slice(0,24)))return toast('تعذّر حفظ اسمك في الجهاز');$('w0X').disabled=true;startShare()};
  $('w0X').onclick=goBack
 }},

bsl:{html(){const T=BS.t,C=BS.camp,ck=C&&C.chk,m=BS.menu;
  const campBox=C?`<div class="bsCamp ${ck?ck.lv:''}"><div class="t">⛺ ${C.busy?'نفحص مخيمك…':ck?esc(ck.msg):'مخيمك محفوظ'}</div>
      ${ck&&!C.busy?`<div class="fine">حسب مجاري الأودية في OpenStreetMap وتوقعات Open-Meteo · آخر فحص ${new Date(ck.at).toLocaleTimeString('ar-SA',{hour:'numeric',minute:'2-digit'})}. ما يغني عن نظرك للمكان.</div>`:''}
      <div class="row"><button class="btn sm" data-b="campchk"${C.busy?' disabled':''}>🔄 افحص الحين</button><button class="btn sm" data-b="campgo">🧭 توجّه للمخيم</button><button class="btn sm danger" data-b="campend">إنهاء المخيم</button></div></div>`:'';
  const menu=m==='car'?`<div class="bsMenu"><b>🚙 السيارة</b>${BS.car?`<span class="fine">محفوظة من ${fmtLeft(Date.now()-BS.car.t)}</span>`:''}<div class="row">${BS.car?'<button class="btn pri sm" data-b="cargo">🧭 ودّني للسيارة</button>':''}<button class="btn sm" data-b="carsave">📍 ${BS.car?'حدّث مكانها هنا':'احفظ مكانها هنا'}</button>${BS.car?'<button class="btn sm danger" data-b="cardel">احذف</button>':''}</div></div>`
   :m==='save'?`<div class="bsMenu"><b>📍 حفظ مكانك الحين</b><input class="in" id="bsPtN" maxlength="40" placeholder="اسم المكان، مثل: بير الوادي"><div class="row"><button class="btn pri sm" data-b="ptsave">حفظ</button><button class="btn sm" data-b="close">إلغاء</button></div>
      ${BS.pts.length?`<div class="bsPts">${BS.pts.slice(0,8).map((p,i)=>`<button class="chip" data-pt="${i}">🧭 ${esc(p.n)}</button>`).join('')}</div>`:''}</div>`
   :m==='paste'?`<div class="bsMenu"><b>📋 لصق موقع</b><span class="fine">الصق رابط قوقل أو أبل، أو إحداثيات بأي صيغة (24.8319, 46.7884 أو 24°49.9'N …)</span><textarea class="in" id="bsPasteT" rows="2"></textarea><div class="row"><button class="btn pri sm" data-b="pastego">توجّه له</button><button class="btn sm" data-b="close">إلغاء</button></div></div>`:'';
  return`<div class="v bsl">
   <div class="thead"><div class="ttl2">البوصلة <span class="bsWx" id="bsWx"></span></div><button class="ib" id="bsClose" aria-label="إغلاق">${ico('x')}</button></div>
   <div class="bsTop">${T?`<div class="bsT"><div class="bsD" id="bsDist">…</div><div class="bsN">${esc(T.n)}</div><div class="bsE" id="bsEta"></div></div>
      <div class="bsTa"><button class="ib sm" data-b="tclear" aria-label="إلغاء الهدف">${ico('x')}</button><button class="ib sm" data-b="tmap" aria-label="اعرض على الخريطة">🗺</button></div>`
     :`<div class="bsT none"><b>اختر وين تتوجّه</b><span class="fine">السيارة، المخيم، مكان محفوظ، أو الصق موقع. أو اضغط مطوّلاً على الخريطة واختر «البوصلة».</span></div>`}</div>
   <div class="bsWheel">${bsCompassSVG()}<div class="bsQ tl" id="bsTb"></div><div class="bsQ tr"><small>اتجاهك</small><b id="bsHd">…</b></div><div class="bsQ bl" id="bsCar"></div><div class="bsQ br" id="bsFj"></div></div>
   ${campBox}
   <div class="bsGrid">
    <button class="bsTile" data-b="camp"><span>⛺</span>مخيمي</button>
    <button class="bsTile" data-b="car"><span>🚙</span>السيارة</button>
    <button class="bsTile" data-b="paste"><span>📋</span>لصق موقع</button>
    <button class="bsTile" data-b="send"><span>📤</span>أرسل موقعي</button></div>
   ${menu}
   <div class="bsLL"><button class="ib sm" data-b="copy" aria-label="نسخ الإحداثيات">⧉</button><b id="bsLL">جاري تحديد موقعك…</b><span id="bsAlt" class="fine"></span></div></div>`},
 bind(){$('bsClose').onclick=()=>setView('home');try{window.__cmp&&(__cmp.listen(),__cmp.geo())}catch(e){}
  $('cv').querySelectorAll('[data-b]').forEach(b=>b.onclick=async()=>{const x=b.dataset.b;try{window.__cmp&&__cmp.start()}catch(e){}
   if(x==='camp'){if(!BS.camp)campSave();else campCheck(true)}
   else if(x==='campchk')campCheck(true);else if(x==='campgo')bsTarget(BS.camp.ll,'المخيم','camp');
   else if(x==='campend'){BS.camp=null;if(BS.t&&BS.t.k==='camp')BS.t=null;bsSave();bsMarks();toast('أنهينا متابعة المخيم');render()}
   else if(x==='car'){BS.menu=BS.menu==='car'?'':'car';render()}
   else if(x==='carsave'){BS.menu='';await carSave()}else if(x==='cargo'){BS.menu='';bsTarget(BS.car.ll,'السيارة','car')}
   else if(x==='cardel'){BS.car=null;if(BS.t&&BS.t.k==='car')BS.t=null;BS.menu='';bsSave();bsMarks();render()}
   else if(x==='save'){BS.menu=BS.menu==='save'?'':'save';render();setTimeout(()=>$('bsPtN')&&$('bsPtN').focus(),100)}
   else if(x==='ptsave'){const n=($('bsPtN').value||'').trim()||('مكان '+(BS.pts.length+1));const ll=await bsHere();if(!ll)return;BS.pts.unshift({id:rnd(8),n:n.slice(0,40),ll,c:'pin',t:Date.now()});BS.pts=BS.pts.slice(0,300);BS.menu='';bsSave();ptMarks();use('pt_save');toast('📍 حفظت «'+n+'»');render()}
   else if(x==='paste'){if(BS.menu==='paste'){BS.menu='';render()}else pasteLoc()}
   else if(x==='pastego'){pasteLoc($('bsPasteT').value)}
   else if(x==='send')sendMyLoc();else if(x==='close'){BS.menu='';render()}
   else if(x==='tclear'){BS.t=null;bsSave();bsMarks();render()}else if(x==='tmap'&&BS.t){map.setView(BS.t.ll,Math.max(map.getZoom(),14));if(window.minEl)minEl(card)}
   else if(x==='copy'&&myPos)copy(myPos[0].toFixed(6)+', '+myPos[1].toFixed(6)+'\n'+llDDM(myPos))});
  $('cv').querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{const p=BS.pts[+b.dataset.pt];if(p){BS.menu='';bsTarget(p.ll,p.n,'pt')}});
  cancelAnimationFrame(BS.raf);BS.raf=requestAnimationFrame(()=>bsTick(true))}},
plc:{html(){const F=PL.form;
  if(F){const ll=F.ll||myPos||[map.getCenter().lat,map.getCenter().lng];return`<div class="v plc">
   <div class="thead"><div class="ttl2">${F.i!=null?'تعديل المكان':'حفظ نقطة جديدة'}</div><button class="ib" data-p="fcancel" aria-label="إغلاق">${ico('x')}</button></div>
   <label class="fine">اسم النقطة</label><input class="in" id="plN" maxlength="40" placeholder="مثال: بئر الردة" value="${esc(F.n||'')}">
   <label class="fine">التصنيف</label><div class="plCats">${Object.entries(PCAT).map(([k,v])=>`<button type="button" data-cat="${k}" aria-pressed="${(F.c||'pin')===k}" title="${v[1]}">${v[0]}</button>`).join('')}</div>
   <label class="fine">نوع الإحداثية</label><div class="seg" style="width:100%">${[['dd','عشري DD'],['ddm','درجات ودقائق DDM'],['dms','درجات/دقائق/ثواني DMS']].map(([k,t])=>`<button type="button" data-fmt="${k}" aria-pressed="${PL.fmt===k}">${t}</button>`).join('')}</div>
   <div id="plCo">${plCoordInputs(ll)}</div>
   <div class="row" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="btn sm" data-p="fpaste">📋 لصق إحداثية كاملة</button><button class="btn sm" data-p="fme">📍 موقعي الحين</button><button class="btn sm" data-p="fmap">🗺 وسط الخريطة</button></div>
   <div class="fine" id="plOk"></div>
   <div class="grid2"><button class="btn pri big" data-p="fsave">حفظ</button><button class="btn big" data-p="fcancel">إلغاء</button></div></div>`}
  const me=myPos,mine=BS.pts.filter(p=>!PL.q||p.n.includes(PL.q)),near=(PL.near||[]).filter(p=>!PL.q||p.n.includes(PL.q)||p.lab.includes(PL.q));
  const row=(p,i,isMine)=>{if(!isMine)i=(PL.near||[]).indexOf(p);const d=me?hav(me,p.ll):null,b=me?brg(me,p.ll):null,e=isMine?(PCAT[p.c]||PCAT.pin)[0]:PNEAR[p.k].e;
    return`<div class="plR"><span class="plI">${e}</span><div class="plT"><b>${esc(p.n)}</b><small>${isMine?esc((PCAT[p.c]||PCAT.pin)[1]):p.n===p.lab?'بدون اسم':esc(p.lab)}${d!=null?' · '+fmtD(d)+' '+bsDir(b):''}</small>${p.src==='g'?'<span class="gpa">Google Maps</span>':p.src==='tt'?'<span class="gpa">© TomTom</span>':''}</div>
      <button class="btn sm" data-more="${isMine?'m':'n'}${i}" aria-label="خيارات">⋯</button><button class="btn pri sm" data-go="${isMine?'m':'n'}${i}">توجّه</button></div>`};
  return`<div class="v plc">
   <div class="thead"><div class="ttl2">الأماكن</div><button class="ib" id="plClose" aria-label="إغلاق">${ico('x')}</button></div>
   <div class="parkActions"><button class="btn pri sm" data-p="new">＋ مكان جديد</button><button type="button" id="parkOpen" class="btn ghost sm">موقف سيارتي</button></div><div class="plTop"><input class="in" id="plQ" placeholder="ابحث في أماكنك والمواقع البرية" value="${esc(PL.q)}"></div>
   <div class="seg" style="width:100%"><button type="button" data-tab="mine" aria-pressed="${PL.tab==='mine'}">أماكني ${BS.pts.length}</button><button type="button" data-tab="near" aria-pressed="${PL.tab==='near'}">حولي ${PL.near?PL.near.length:''}</button></div>
   ${PL.tab==='near'?`<div class="plF">${[['all','الكل'],...Object.entries(PNEAR).map(([k,v])=>[k,v.e+' '+v.n])].map(([k,t])=>`<button class="plChip" data-f="${k}" aria-pressed="${PL.f===k}">${t}</button>`).join('')}</div>
     <p class="fine">${PL.busy?'⏳ أدوّر الأماكن حولك…':PL.near?`أقرب ${Math.min(near.length,60)} مكان${PL.f==='all'||!PNEAR[PL.f].r?' خلال 50 كم':' خلال '+(PNEAR[PL.f].r/1000)+' كم'} · من ${PL.gN?(PL.near.some(p=>p.src==='tt')?'TomTom و':'Google Maps و'):''}OpenStreetMap${PL.ovN?' وOverture Maps':''}`:'اختر نوع أو اسحب للتحديث'}</p>
     ${near.map((p,i)=>row(p,PL.near.indexOf(p),false)).join('')||(PL.busy?'':'<div class="empty">ما لقيت شي هنا. جرّب نوع ثاني.</div>')}
     ${PL.near&&!PL.busy?'<button class="btn sm" data-p="refresh">🔄 تحديث</button>':''}`
   :`${mine.map(p=>row(p,BS.pts.indexOf(p),true)).join('')||'<div class="empty">ما عندك أماكن محفوظة. اضغط «＋ مكان جديد» أو احفظ من شاشة البوصلة.</div>'}`}
   <div id="plMore"></div></div>`},
 bind(){if(PL.form){const F=PL.form;const ok=()=>{const ll=plFormLL(),o=$('plOk');if(o)o.innerHTML=ll?'✅ إحداثيات صالحة: <b dir="ltr">'+esc(llDDM(ll))+'</b>':'⚠️ تأكد من الأرقام';return ll};
    $('cv').querySelectorAll('[data-fla],[data-flo]').forEach(i=>i.oninput=ok);ok();
    $('cv').querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{F.c=b.dataset.cat;$('cv').querySelectorAll('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
    $('cv').querySelectorAll('[data-fmt]').forEach(b=>b.onclick=()=>{const ll=ok();F.n=$('plN').value;PL.fmt=b.dataset.fmt;LS.set('rafiq.llFmt',PL.fmt);if(ll)F.ll=ll;render()});
    $('cv').querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{const x=b.dataset.p;F.n=$('plN')?$('plN').value:F.n;
      if(x==='fcancel'){PL.form=null;render()}
      else if(x==='fme'){const ll=myPos||await getFix(9000);if(ll){F.ll=ll;render()}}
      else if(x==='fmap'){const c=map.getCenter();F.ll=[+c.lat.toFixed(6),+c.lng.toFixed(6)];render()}
      else if(x==='fpaste'){let t='';try{t=await navigator.clipboard.readText()}catch(e){t=prompt('الصق الإحداثية أو الرابط هنا')||''}const ll=parseLL(t);if(ll){F.ll=ll;render();toast('📋 '+llDDM(ll))}else toast('ما لقيت إحداثيات في النص')}
      else if(x==='fsave'){const ll=ok();if(!ll){toast('الإحداثيات مو صحيحة');return}const n=(F.n||'').trim()||('مكان '+(BS.pts.length+1));
        if(F.i!=null&&BS.pts[F.i])Object.assign(BS.pts[F.i],{n:n.slice(0,40),ll,c:F.c||'pin'});else BS.pts.unshift({id:rnd(8),n:n.slice(0,40),ll,c:F.c||'pin',t:Date.now()});
        BS.pts=BS.pts.slice(0,300);bsSave();ptMarks();use('pt_save_form');PL.form=null;PL.tab='mine';toast('📍 حفظت «'+n+'»');render()}});return}
  $('plClose').onclick=()=>setView('home');const q=$('plQ');q.oninput=()=>{PL.q=q.value.trim();clearTimeout(PL.qt);PL.qt=setTimeout(()=>{const p=q.selectionStart;render();const n=$('plQ');n.focus();try{n.setSelectionRange(p,p)}catch(e){}},250)};
  $('cv').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{PL.tab=b.dataset.tab;LS.set('rafiq.plTab',PL.tab);render();if(PL.tab==='near')plLoadNear()});
  $('cv').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{PL.f=b.dataset.f;PL.near=null;render();plLoadNear()});
  const it=k=>k[0]==='m'?BS.pts[+k.slice(1)]:(PL.near||[])[+k.slice(1)];
  $('cv').querySelectorAll('[data-go]').forEach(b=>b.onclick=async()=>{const p=it(b.dataset.go);if(!p)return;
    // شروط قوقل: أماكنهم تنعرض على خريطة قوقل، فنحوّل الخريطة لها قبل التوجيه
    if(p.src==='g'&&!map.hasLayer(gLayer)){if(await useGoogle('roadmap'))showBase('goo')}bsTarget(p.ll,p.n,'pt')});
  $('cv').querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>{const k=b.dataset.more,p=it(k);if(!p)return;const mine=k[0]==='m';
    $('plMore').innerHTML=`<div class="bsMenu"><b>${esc(p.n)}</b><span class="fine" dir="ltr">${esc(llDDM(p.ll))}</span><div class="row">
      <button class="btn sm" data-x="map">🗺 على الخريطة</button><button class="btn sm" data-x="g">Google خرائط</button><button class="btn sm" data-x="cp">⧉ نسخ</button>
      ${mine?'<button class="btn sm" data-x="ed">✏️ تعديل</button><button class="btn sm danger" data-x="del">حذف</button>':'<button class="btn sm" data-x="sv">📌 حفظ في أماكني</button>'}</div></div>`;
    $('plMore').scrollIntoView({block:'nearest',behavior:'smooth'});
    $('plMore').querySelectorAll('[data-x]').forEach(y=>y.onclick=()=>{const a=y.dataset.x;
      if(a==='map'){map.setView(p.ll,Math.max(map.getZoom(),15));if(window.minEl)minEl(card)}
      else if(a==='g')window.open('https://www.google.com/maps/dir/?api=1&destination='+p.ll[0]+','+p.ll[1],'_blank','noopener');
      else if(a==='cp')copy(p.ll[0].toFixed(6)+', '+p.ll[1].toFixed(6));
      else if(a==='sv'){BS.pts.unshift({id:rnd(8),n:p.n,ll:p.ll,c:p.k==='water'?'water':p.k==='fuel'?'fuel':'pin',t:Date.now()});bsSave();ptMarks();toast('📌 حفظته في أماكنك');render()}
      else if(a==='ed'){PL.form={i:+k.slice(1),n:p.n,c:p.c,ll:p.ll};render()}
      else if(a==='del'){BS.pts.splice(+k.slice(1),1);bsSave();ptMarks();render()}})});
  $('cv').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const x=b.dataset.p;if(x==='new'){PL.form={c:'pin'};render()}else if(x==='refresh')plLoadNear(true)});
  if(PL.tab==='near'&&!PL.near&&!PL.busy)plLoadNear()}},
fatwa:{html(){return `<div class="v" dir="rtl">
 <div class="thead"><div class="ttl2">فتاوى السفر</div><button class="ib" id="ftClose" aria-label="إغلاق">${ico('x')}</button></div>
 <p class="sub">مختارات موثقة من فتاوى الشيخ ابن باز والشيخ ابن عثيمين رحمهما الله. الإجابات ملخصات بأسلوبنا وليست نقلًا حرفيًا؛ راجع الفتوى الأصلية للتفاصيل والاستثناءات، وعند الاختلاف بين الشيخين ذكرنا قول كل واحد.</p>
 <label class="lb" for="ftSearch">ابحث في الفتاوى</label><input class="in" id="ftSearch" type="search" placeholder="القصر، الطائرة، المسح…">
 <label class="lb" for="ftSheikh">العالم</label><select class="in" id="ftSheikh"><option value="">الجميع</option><option value="baz">ابن باز</option><option value="uth">ابن عثيمين</option></select>
 <label class="lb" for="ftTopic">الموضوع</label><select class="in" id="ftTopic"><option value="">الكل</option>${[...new Set(RF_TRAVEL_FATWAS.map(x=>x[1]))].map(x=>`<option>${esc(x)}</option>`).join('')}</select>
 <p class="sub" id="ftCount" role="status"></p><div id="ftResults"></div></div>`},
 bind(){ $('ftClose').onclick=()=>{goBack();if(view==='home')window.hmOpen?.(true)};
 const norm=x=>x.normalize('NFKC').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
 const paint=()=>{const q=norm($('ftSearch').value.trim()),sh=$('ftSheikh').value,t=$('ftTopic').value;
 const rows=RF_TRAVEL_FATWAS.filter(x=>(!sh||x[0]===sh)&&(!t||x[1]===t)&&norm(x.slice(1,4).join(' ')).includes(q));
 $('ftCount').textContent=rows.length+' فتوى';$('ftResults').innerHTML=rows.map(([who,topic,title,answer,url])=>`<details style="margin:8px 0;padding:12px;border:1px solid currentColor;border-radius:12px"><summary style="cursor:pointer;min-height:32px;font-weight:700">${esc(title)}<small style="display:block;font-weight:400">${who==='baz'?'الشيخ ابن باز':'الشيخ ابن عثيمين'} · ${esc(topic)}</small></summary><p>${esc(answer)}</p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">قراءة الفتوى الأصلية</a></details>`).join('')||'<p>لا توجد نتائج مطابقة.</p>'};
 $('ftSearch').addEventListener('input',paint);$('ftSheikh').addEventListener('change',paint);$('ftTopic').addEventListener('change',paint);paint();}},
sugg:{html(){const d=LSj('rafiq.suggd',{});return`<div class="v">
    <div class="thead"><div class="ttl2">اقتراحاتك</div><button class="ib" id="sgClose" aria-label="إغلاق">${ico('x')}</button></div>
    <p class="sub">فكرة تبيها في التطبيق؟ مشكلة صارت معك؟ اكتبها هنا وتوصل لصاحب التطبيق مباشرة.</p>
    <div class="seg" id="sgKind" aria-label="نوع الرسالة" style="width:100%">
      <button type="button" data-k="idea" aria-pressed="${(d.k||'idea')==='idea'}">💡 اقتراح</button>
      <button type="button" data-k="bug" aria-pressed="${d.k==='bug'}">🛠 مشكلة</button>
      <button type="button" data-k="other" aria-pressed="${d.k==='other'}">💬 غير كذا</button></div>
    <textarea class="in" id="sgTxt" rows="6" maxlength="2000" placeholder="اكتب اقتراحك أو المشكلة بالتفصيل…">${esc(d.t||'')}</textarea>
    <input class="in" id="sgCt" maxlength="80" placeholder="وسيلة تواصل إذا تبي نرد عليك (اختياري)" value="${esc(d.c||'')}">
    <button class="btn" type="button" id="sgDiag">إضافة موجز التشخيص إلى النص</button>
    <button class="btn pri big" id="sgSend">أرسل</button>
    <p class="fine">راجع النص قبل الإرسال. بإمكانك إضافة موجز الأعطال اختيارياً، ووسيلة التواصل إذا رغبت.</p></div>`},
 bind(){$('sgClose').onclick=goBack;let k=(LSj('rafiq.suggd',{}).k)||'idea';
  const save=()=>LS.set('rafiq.suggd',JSON.stringify({k,t:$('sgTxt').value,c:$('sgCt').value}));
  $('sgKind').querySelectorAll('button').forEach(b=>b.onclick=()=>{k=b.dataset.k;$('sgKind').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));save()});
  $('sgTxt').oninput=save;$('sgCt').oninput=save;
  $('sgDiag').onclick=()=>{const lines=(window.errList?errList().slice(-3):[]).map(x=>String(x.k||'')+': '+String(x.m||'').slice(0,160));const lux=LSj('rafiq.luxdiag',null);if(lux)lines.push('تشخيص الساعة: '+JSON.stringify(lux).slice(0,400));if(!lines.length){toast('ما فيه تشخيص محفوظ حالياً');return}const t=$('sgTxt');t.value=(t.value+'\n\n[موجز فني]\n'+lines.join('\n')).trim().slice(0,2000);save();t.focus()};
  $('sgSend').onclick=async()=>{const t=$('sgTxt').value.trim();if(t.length<3){toast('اكتب اقتراحك أول');$('sgTxt').focus();return}
    const txt=t;
    const b=$('sgSend');b.disabled=true;b.textContent='جاري الإرسال…';
    try{const r=await RafiqIngest.sendFeedback({txt,kind:k,contact:$('sgCt').value.trim().slice(0,80)||null,dev:RQ.dev});if(!r.ok){if(r.status===429)throw new Error('rate');throw new Error('send')}
      LS.del?LS.del('rafiq.suggd'):localStorage.removeItem('rafiq.suggd');use('feedback_'+k);toast('✅ وصلت، شكراً لك. كل اقتراح نقراه',5000);speak('وصل اقتراحك، شكراً لك');setView('home')}
    catch(e){b.disabled=false;b.textContent='أرسل';toast(e&&e.message==='rate'?'عدد المحاولات كبير، جرّب لاحقاً. كلامك محفوظ':'ما وصلت، تأكد من النت وجرّب مرة ثانية. كلامك محفوظ')}}}},
grp:{html(){const L0=crew,sel=L0.filter(x=>x.sel!==false),selP=sel.filter(x=>x.s),selN=sel.filter(x=>!x.s);
  return`<div class="v gpv">
    <div class="thead"><div class="ttl2">ربعي</div><button class="ib" id="gpClose" aria-label="إغلاق">${ico('x')}</button></div>
    <label class="fine" for="gpMe" style="margin:0">اسمك (هذا اللي يشوفه ربعك في الدعوة)</label>
    <input class="in" id="gpMe" maxlength="24" placeholder="اكتب اسمك هنا، مثل: أبو فهد" value="${esc(myName())}">
    <button class="btn pri big" id="gpChat" type="button">👥 حوّل «ربعي» لمجموعة مشتركة</button>
    <p class="fine" style="margin-top:4px">يرسل لكل واحد هنا رابط مجموعة «ربعي». اللي ينضم تصير عنده المجموعة، وتقدرون تفتحون دردشة أو طلعة للكل من «مجموعاتي».</p>
    <label class="sh" for="gpN" style="display:block;font-weight:800;font-size:16px">أضف ربعك</label>
    <div class="gpadd"><input class="in" id="gpN" maxlength="24" placeholder="الاسم" autocomplete="off"><input class="in" id="gpP" inputmode="tel" maxlength="16" placeholder="رقم الجوال" autocomplete="off"><button class="btn pri" id="gpSave">أضف</button></div>
    ${L0.length?`<div class="gpbar"><b>${L0.length} في المجموعة · محدد ${sel.length}</b><button class="btn sm" id="gpAll">${sel.length===L0.length?'إلغاء الكل':'✓ تحديد الكل'}</button></div>
    <div class="gplist">${L0.map((x,i)=>{const on=x.sel!==false;return`<div class="gprow${on?' on':''}">
      <div class="gpyn" role="group" aria-label="${esc(x.n)}"><button type="button" data-gy="${i}" class="${on?'y':''}" aria-pressed="${on}">نعم</button><button type="button" data-gn="${i}" class="${on?'':'n'}" aria-pressed="${!on}">لا</button></div>
      <div class="gpi"><b>${esc(x.n)}</b><small>${x.p?'+'+esc(x.p)+' · ':''}${x.s?'<span class="gok">✅ يوصله إشعار</span>':'<span class="gnd">📩 يحتاج الرابط أول مرة</span>'}</small>
        ${x.p?'':`<input class="in sm" inputmode="tel" data-gpp="${i}" placeholder="أضف رقم ${esc(x.n)}">`}</div>
      <button class="ib sm danger" data-gpd="${i}" aria-label="احذف ${esc(x.n)}">${ico('trash')}</button></div>`}).join('')}</div>
    ${live.joined&&live.owner?`<div class="ajbox">🚙 أنت في رحلة «${esc(live.title||'طلعة')}». حدد ربعك تحت واضغط «أرسل دعوة الطلعة»، أو <button class="btn sm" id="gpLink" style="width:auto;display:inline-flex">🔗 أرسل رابط لشخص مو في القائمة</button></div>`:''}
    <h3 class="sh">📨 الإرسال للمحددين (${sel.length})</h3>
    <button class="btn pri big" id="gpTrip"${sel.length?'':' disabled'}>🚙 أرسل دعوة الطلعة</button>
    <p class="fine">${selP.length?'يوصل إشعار على طول لـ '+selP.length+' ('+selP.map(x=>esc(x.n)).join('، ')+').':''}${selN.length?' والباقين ('+selN.length+') تنفتح لك محادثة واتساب كل واحد والرسالة جاهزة، لأن كل واحد له رابط خاص فيه.':''}</p>
    ${selN.length?`<div class="grid2"><button class="btn" id="gpSms">💬 رابط المجموعة برسالة وحدة</button><button class="btn" id="gpWa">🟢 رابط المجموعة بالواتساب</button></div>
    <p class="fine">رابط المجموعة يروح لـ ${selN.length} اللي ما انضموا. «رسالة وحدة» تفتح الرسائل وفيها أرقامهم كلهم، تضغط إرسال مرة وحدة${isIOS?' (في الآيفون تطلع رسالة جماعية)':''}. بعد ما يفتحه الواحد ويوافق، يصير يوصله إشعار.</p>`:''}`
    :'<p class="fine">ما فيه أحد بعد في هذا الجهاز. اكتب الاسم والرقم واضغط «أضف».</p><div class="ajbox">📱 أضفت ربعك من جهاز ثاني؟ المجموعة تنحفظ في الجهاز اللي أضفتها فيه. تقدر تنقلها: في الجهاز الأول افتح «الإعدادات» واضغط «📤 احفظ نسخة احتياطية»، ووصّل الملف لهذا الجهاز (واتساب أو إيميل)، وبعدها هنا في «الإعدادات» اضغط «📥 رجّع نسخة». <button class="btn sm" id="gpBk" style="width:auto;display:inline-flex">افتح الإعدادات</button></div>'}
    <p class="fine">الأرقام تنحفظ في جوالك بس. في الآيفون: اللي ينضم لازم يكون مضيف التطبيق لشاشته الرئيسية ويفتحه من هناك عشان توصله الإشعارات.</p></div>`},
 bind(){$('gpClose').onclick=()=>setView(live.joined?'trip':'home');if($('gpChat'))$('gpChat').onclick=()=>{if(needName())return;use('grp_fromcrew');window.grpsFromCrew&&grpsFromCrew()};if($('gpBk'))$('gpBk').onclick=()=>setView('set',true);if($('gpLink'))$('gpLink').onclick=()=>{use('trip_link');shareText('رفيق المشوار',inviteMsg())};$('gpMe').oninput=e=>{const v=e.target.value.trim().slice(0,24);LS.set('rafiq.name',v);e.target.classList.toggle('need',!!v&&!nameOk(v))};$('gpMe').onchange=e=>{const v=e.target.value.trim();if(v&&!nameOk(v))nameBad()};
  const add=()=>{const n=$('gpN').value.trim().slice(0,24),raw=$('gpP').value.trim(),ph=raw?normPh(raw):'';if(!n){$('gpN').focus();return toast('اكتب الاسم')}if(raw&&!ph){$('gpP').focus();return toast('الرقم مو صحيح، اكتبه مثل 0555123456')}
    let c=crew.find(x=>normAr(x.n)===normAr(n));if(c){if(ph)c.p=ph;c.sel=true;toast('حدّثت '+c.n)}else{crew.push({n,p:ph,sel:true});toast('➕ أضفت '+n)}saveCrew();use('grp_add');render();setTimeout(()=>{const f=$('gpN');f&&f.focus()},60)};
  $('gpSave').onclick=add;$('gpN').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('gpP').focus()}};$('gpP').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
  const cv=$('cv'),setSel=(i,v)=>{const c=crew[i];if(!c)return;c.sel=v;saveCrew();render()};
  cv.querySelectorAll('[data-gy]').forEach(b=>b.onclick=()=>setSel(+b.dataset.gy,true));cv.querySelectorAll('[data-gn]').forEach(b=>b.onclick=()=>setSel(+b.dataset.gn,false));
  if($('gpAll'))$('gpAll').onclick=()=>{const all=crew.every(x=>x.sel!==false);crew.forEach(x=>x.sel=!all);saveCrew();render()};
  cv.querySelectorAll('[data-gpp]').forEach(inp=>inp.onchange=()=>{const c=crew[+inp.dataset.gpp],ph=normPh(inp.value);if(!c)return;if(!ph)return toast('الرقم مو صحيح');c.p=ph;saveCrew();toast('📇 حفظت رقم '+c.n);setTimeout(render,0)});
  cv.querySelectorAll('[data-gpd]').forEach(b=>b.onclick=()=>{const c=crew[+b.dataset.gpd];if(!c||!confirm('تحذف '+c.n+' من مجموعتك؟'))return;crew.splice(+b.dataset.gpd,1);saveCrew();setTimeout(render,0)});
  const needName=()=>{if(myName())return false;if($('gpMe').value.trim()){nameBad();$('gpMe').focus();$('gpMe').classList.add('need');return true}const f=$('gpMe');f.focus();f.classList.add('need');toast('اكتب اسمك أول، عشان يعرف ربعك مين اللي يدعوهم');return true};
  if($('gpTrip'))$('gpTrip').onclick=async()=>{if(needName())return;const L=crew.filter(x=>x.sel!==false).map(x=>x.n);if(!L.length)return;use('grp_trip_batch');$('gpTrip').disabled=true;try{await voiceInvite(L)}finally{const b=$('gpTrip');if(b)b.disabled=false}};
  if($('gpSms'))$('gpSms').onclick=()=>{if(needName())return;const L=crew.filter(x=>x.sel!==false&&!x.s),ph=L.filter(x=>x.p).map(x=>'+'+x.p),miss=L.filter(x=>!x.p).map(x=>x.n);
    if(!ph.length)return toast('ما عندي أرقامهم. أضف أرقامهم أول');use('grp_sms');const body=encodeURIComponent(grpMsg());
    location.href=isIOS?'sms:/open?addresses='+ph.join(',')+'&body='+body:'sms:'+ph.join(',')+'?body='+body;grpSync();
    if(miss.length)setTimeout(()=>toast('ما عندي رقم: '+miss.join('، ')+'. أضف أرقامهم أو أرسل لهم بالواتساب',7000),800)};
  if($('gpWa'))$('gpWa').onclick=()=>{if(needName())return;const L=crew.filter(x=>x.sel!==false&&!x.s);if(!L.length)return;use('grp_wa');const m=grpMsg();
    invq.list=L.map(x=>({n:x.n,p:x.p||'',s:0,msg:m,sent:false}));invq.next=invq.list[0].n;invq.grp=1;setView('invq',true);grpSync()}}},
gjoin:{html(){const ios=isIOS&&!isStandalone();return`<div class="v">
    <div class="thead"><div class="ttl2">دعوة للمجموعة</div><button class="ib" id="gjClose" aria-label="إغلاق">${ico('x')}</button></div>
    <h2 class="ttl">${esc(gjoin.n||'واحد من ربعك')} يبي يضيفك لمجموعته</h2>
    <p class="sub">إذا وافقت، أي طلعة يسويها يوصلك رابطها <b>إشعار على جوالك</b>، تضغطه وتدخل الرحلة على طول.</p>
    <input class="in" id="gjName" maxlength="24" placeholder="اسمك (عشان يعرفك)" value="${esc(myName())}">
    ${ios?`<div class="warn" style="margin:10px 0"><b>📲 في الآيفون الإشعارات تشتغل بس من التطبيق المضاف للشاشة الرئيسية.</b><br>1) اضغط زر المشاركة تحت ثم «إضافة إلى الشاشة الرئيسية». 2) افتح التطبيق من أيقونته. 3) الصق هذا الرابط في خانة البحث فوق.</div>
    <button class="btn pri big" id="gjCopy">انسخ الرابط</button><button class="btn ghost" id="gjNo" style="margin-top:8px">وافق بدون إشعارات</button>`
    :`<button class="btn pri big" id="gjGo">🔔 وافق وفعّل الإشعارات</button>${pushOK()?'':'<p class="fine">متصفحك ما يدعم الإشعارات. بتوصلك الدعوات على الواتساب.</p>'}`}
    <p class="fine">ما يوصله إلا اسمك وعنوان الإشعارات المشفّر حق جوالك، لا رقم ولا موقع.</p></div>`},
 bind(){$('gjClose').onclick=()=>setView('home');if($('gjGo'))$('gjGo').onclick=()=>grpJoin(pushOK());if($('gjNo'))$('gjNo').onclick=()=>grpJoin(false);
  if($('gjCopy'))$('gjCopy').onclick=()=>copy(location.origin+location.pathname+'#c='+gjoin.o+'.'+gjoin.k+'.'+b64u(te.encode(gjoin.n||'')))}},
invq:{html(){const L0=invq.list;return`<div class="v">
    <div class="thead"><div class="ttl2">أرسل الدعوات</div><button class="ib" id="iqClose" aria-label="إغلاق">${ico('x')}</button></div>
    <p class="sub">${invq.grp?'رابط المجموعة':'كل اسم له رابط خاص فيه'}. اضغط «أرسل»، يفتح واتساب والرسالة جاهزة، اضغط إرسال وارجع هنا للي بعده.</p>
    ${L0.map((x,i)=>`<div class="iqr${x.sent?' ok':''}"><div class="iqn"><b>${esc(x.n)}</b><small>${x.push?'🔔 وصله إشعار في التطبيق':x.p?'+'+esc(x.p):'ما عندي رقمه: بتختاره من جهات الاتصال'}</small></div>
      <button class="btn ${x.sent?'':'pri'} sm" data-iq="${i}">${x.push?'🔔 وصلته':x.sent?'✓ انرسلت':'أرسل'}</button></div>
      ${x.p||x.sent?'':`<div class="iqp"><input class="in" inputmode="tel" data-iqp="${i}" placeholder="رقم جوال ${esc(x.n)} (اختياري، ينحفظ للمرات الجاية)"></div>`}`).join('')}
    <p class="fine">تقدر تحفظ أرقام الربع بالصوت: «احفظ رقم سعد 0555123456». والمرة الجاية قل: «أرسل الرابط لسعد وفهد».</p></div>`},
 bind(){$('iqClose').onclick=()=>{if(invq.grp){invq.grp=0;setView('grp',true)}else setView(live.joined?'trip':'home')};
  $('cv').querySelectorAll('[data-iq]').forEach(b=>b.onclick=()=>invSend(+b.dataset.iq));
  $('cv').querySelectorAll('[data-iqp]').forEach(inp=>inp.onchange=()=>{const it=invq.list[+inp.dataset.iqp],ph=normPh(inp.value);if(!ph)return toast('الرقم مو صحيح');it.p=ph;crewSave(it.n,ph);toast('📇 حفظت رقم '+it.n);setTimeout(render,0)})}},
w3:{html(){return`<div class="v">
    <h2 class="ttl">رحلتك جاهزة للدعوات</h2>
    <p class="sub">يُرسل موقعك عند توفر إذن الموقع والاتصال. أرسل رابط لكل شخص لحاله: <b>كل رابط يدخّل شخص واحد بس</b>، ولو انتقل لغيره ينرفض تلقائياً. وأنت تقبل أو ترفض كل طلب.</p>
    <button class="btn pri big" id="wShare">${ico('share')}أرسل الدعوة</button>
    <div class="grid2"><button class="btn" id="wWa">${ico('chat')}واتساب</button><button class="btn" id="wCopy">${ico('copy')}نسخ الرابط</button></div>
    <button class="btn grn big" id="wGo">${ico('check')}ابدأ الرحلة</button></div>`},
 bind(){const own=f=>()=>{if(!live.owner)return toast('الدعوات من مدير الرحلة بس');f()};$('wShare').onclick=own(()=>shareText('رفيق المشوار',inviteMsg()));$('wWa').onclick=own(()=>openWhatsApp(inviteMsg()));$('wCopy').onclick=own(()=>copy(inviteMsg()));
  $('wGo').onclick=()=>{setView('trip',false);const v=[];if(myPos)v.push(myPos);if(live.dest)v.push([live.dest.la,live.dest.ln]);if(v.length>1)map.fitBounds(L.latLngBounds(v).pad(.3));else if(v.length)map.setView(v[0],13)}}},

wait:{html(){return`<div class="v">
    <div class="thead"><div class="ttl2">${esc(live.title||'طلب انضمام')}</div></div>
    <div class="waitb"><div class="spin" aria-hidden="true"></div><div><b>${live.by?'طلبك وصل لـ'+esc(live.by):'طلبك انرسل لصاحب الرحلة'}</b><p>أول ما يوافق، بتشوف مواقع الربع على الخريطة ويشوفون موقعك. خلّ التطبيق مفتوح أو ارجع له بعدين.</p></div></div>
    <div id="wSlow" hidden class="fuv warn">طوّلت الموافقة؟ يمكن الاتصال انقطع. اضغط «أعد إرسال الطلب»، أو اطلب من ${esc(live.by||'صاحب الرحلة')} يفتح التطبيق.</div>
    <button class="linkb" id="wDiagB" type="button" style="font-size:13px;opacity:.75;background:none;border:0;color:inherit;text-decoration:underline">🔍 طوّل الطلب؟ افحص الاتصال</button>
    <p class="sub" id="wDiag" dir="rtl" style="font-size:13px;opacity:.8" hidden></p>
    <button class="btn" id="wResend" hidden>↻ أعد إرسال الطلب</button>
    <button class="btn ghost" id="wCancel">${ico('x')}ألغِ الطلب</button></div>`},
 bind(){$('wCancel').onclick=cancelJoin;if($('wDiagB'))$('wDiagB').onclick=()=>{const e=$('wDiag');e.hidden=!e.hidden};const dg=()=>{const e=$('wDiag');if(view!=='wait'||!e)return clearInterval(window.__wD);const D=window.__dg||{b:{}},m={on:'✅',try:'⏳',fail:'❌',off:'❌'},x=k=>m[D.b[k]]||'—';
     e.textContent='فحص الاتصال: خدمة 1 '+x('1')+' · خدمة 2 '+x('2')+' · رسائل الرحلة '+(D.n||0)+' · صاحب الرحلة '+(live.by?'✅ وصل':'❌ ما وصل شي منه')+(D.lib==='fail'?' · ❌ مكتبة الاتصال ما تحمّلت':'')};clearInterval(window.__wD);window.__wD=setInterval(dg,1500);dg();clearTimeout(window.__wT);window.__wT=setTimeout(()=>{if(view==='wait'&&$('wSlow')){$('wSlow').hidden=false;$('wResend').hidden=false}},45000);
   $('wResend').onclick=()=>{healT=0;try{live.cli&&live.cli.reconnect()}catch(e){}setTimeout(heal,1500);if(window.knockOwner)knockOwner(true);toast('أعدت إرسال طلبك')}}},
trip:{html(){const D=live.dest,n=live.members.size+1,st={on:'مباشر',wait:'جاري الاتصال…',off:'غير متصل'}[live.status];
  const toD=(la,ln)=>D?' · للوجهة '+fmtD(hav([la,ln],[D.la,D.ln])):'';
  const list=[...live.members.values()].sort((a,b)=>(b.s-a.s)||(myPos?hav(myPos,[a.la,a.ln])-hav(myPos,[b.la,b.ln]):0));
  const sosN=0;
  return`<div class="v">
    <div class="thead"><div style="min-width:0"><div class="ttl2" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(live.title||'الرحلة')}</div><div class="status"><span class="dot ${live.status}"></span>${st} · ${n} في الرحلة${live.sending?'':' · موقعك متوقف'}</div></div>
      <button class="ib twt" id="tWt" aria-label="اللاسلكي: كلّم الربع">📻${WT.unread?`<i>${WT.unread>9?'9+':WT.unread}</i>`:''}</button><button class="ib" id="tMenu" aria-label="خيارات">${ico(menuOpen?'x':'dots')}</button></div>
    ${menuOpen?`<div class="menu">
      <button class="btn ghost" id="mDest">${ico('flag')}${D?'غيّر نقطة التجمّع':'حدد نقطة التجمّع'}</button>
      ${D?`<button class="btn ghost" id="mDestX">${ico('x')}ألغِ نقطة التجمّع</button>`:''}
      <button class="btn ghost" id="mSend">${ico('loc')}${live.sending?'أوقف مشاركة موقعي':'شغّل مشاركة موقعي'}</button>
      <label class="chk" style="padding:0 14px"><input type="checkbox" id="mWake" ${live.keepAwake?'checked':''}> خلّ الشاشة شغالة</label>
      <label class="chk" style="padding:0 14px"><input type="checkbox" id="mGLines" ${LS.get('rafiq.glines','1')!=='0'?'checked':''}> خطوط المسافة بين الربع ومدير الرحلة</label>
      <label class="chk" style="padding:0 14px"><input type="checkbox" id="mTal" ${tal.on?'checked':''}> نبّهني قبل الغروب والغبار والمطر</label>
      <button class="btn ghost" id="mMeasure">${ico('ruler')}قِس مسافة</button>
      <button class="btn ghost" id="mGpx">⬇ صدّر الرحلة GPX (مساري والنقاط)</button>
</div>`:''}
    <div class="tedit" role="group" aria-label="تحرير الطلعة">
      <button class="tb${tripEdit?' on':''}" id="teEdit">${ico('edit')}تعديل</button>
      ${live.owner?`<button class="tb warn${tripSure==='cancel'?' sure':''}" id="teCancel">${ico('ban')}${tripSure==='cancel'?'متأكد؟ اضغط ثاني':'إلغاء الطلعة'}</button>`:`<button class="tb warn${tripSure==='leave'?' sure':''}" id="teLeave">${ico('out')}${tripSure==='leave'?'متأكد؟ اضغط ثاني':'اطلع منها'}</button>`}
      <button class="tb danger${tripSure==='del'?' sure':''}" id="teDel">${ico('trash')}${tripSure==='del'?'متأكد؟ اضغط ثاني':'حذف'}</button>
    </div>
    ${tripSure?`<p class="tnote">${tripSure==='cancel'?'إلغاء الطلعة يوقفها عند كل الربع ويوصلهم تنبيه إنها انلغت.':tripSure==='leave'?'بتطلع من الطلعة ويختفي موقعك من خريطة الربع. تقدر ترجع لها بالرابط.':live.owner?'الحذف يلغي الطلعة عند الجميع ويمسح كل بياناتها: المواقع والوجهة والنقاط، والرابط ما يعود يشتغل.':'الحذف يطلّعك من الطلعة ويمسح النقاط اللي أضفتها أنت منها.'}</p>`:''}
    ${tripEdit?`<div class="tform">
      ${live.owner?`<label><span>اسم الطلعة</span><input class="in" id="teName" maxlength="50" value="${esc(live.title||'')}" placeholder="مثلاً: كشتة الثمامة"></label>`:`<p class="tnote" style="background:none;border:0;padding:0">الاسم يغيّره صاحب الرحلة. تقدر تحدد الوجهة أو تلغيها.</p>`}
      <div class="grid2"><button class="btn" id="teDest">${ico('flag')}${D?'غيّر نقطة التجمّع':'حدد نقطة التجمّع'}</button>${D?`<button class="btn ghost" id="teDestX">${ico('x')}ألغِ نقطة التجمّع</button>`:'<span></span>'}</div>
      <div class="grid2"><button class="btn pri" id="teSave">${ico('check')}احفظ التعديل</button><button class="btn ghost" id="teClose">تراجع</button></div>
    </div>`:''}
    ${live.owner&&live.reqs.size?`<div class="reqs"><div class="reqh">🙋 طلبات الانضمام <b>${live.reqs.size}</b></div>${[...live.reqs].sort((a,b)=>a[1].t-b[1].t).map(([id,r])=>`<div class="reqi"><div class="av" style="--c:#6E9BFF">${esc(r.n[0]||'؟')}</div><div class="reqn"><b>${esc(r.n)}</b><small>${ago(r.t)}</small></div><button class="btn pri sm" data-ok="${esc(id)}">${ico('check')}قبول</button><button class="btn ghost sm" data-no="${esc(id)}">رفض</button></div>`).join('')}</div>`:''}
    ${D?`<button class="strip" id="tDest"><span class="ic">${ico('flag')}</span><span class="tx"><small>باقي لنقطة التجمّع · ${esc(D.n)}</small><b>${myPos?fmtDh(hav(myPos,[D.la,D.ln])):'…'}</b><small>${myPos?bearing(myPos,[D.la,D.ln])+' · تقريباً '+fmtT(hav(myPos,[D.la,D.ln])*1.25/WALK)+' مشي':'جاري تحديد موقعك'}</small></span><span class="go">${ico('nav')}دلّني</span></button>
      <div class="meet"><div class="meeth"><b>📍 مين وصل نقطة التجمّع</b><span>${[...live.members.values()].filter(m=>hav([m.la,m.ln],[D.la,D.ln])<MEET_R).length+(myPos&&hav(myPos,[D.la,D.ln])<MEET_R?1:0)} من ${n}</span><button class="btn ghost sm" id="tDestCmp" type="button">🧭 بوصلة</button></div>
        ${[...(myPos?[{n:'أنا',la:myPos[0],ln:myPos[1],v:window.mySpd||0,me:1}]:[]),...live.members.values()].map(m=>({m,d:hav([m.la,m.ln],[D.la,D.ln])})).sort((a,b)=>a.d-b.d).map(({m,d})=>`<div class="meetr${d<MEET_R?' ok':''}"><span>${d<MEET_R?'✅':'🚗'}</span><b>${esc(m.n)}</b><small>${d<MEET_R?'وصل':fmtD(d)+' · '+etaTo([m.la,m.ln],[D.la,D.ln],m.v||0)}</small></div>`).join('')}</div>`
       :`<button class="btn ghost sm" id="tSetDest" style="justify-self:start">${ico('flag')}حدد نقطة التجمّع (اختياري)</button>`}
    <div class="grid3">
      <button class="act ${card.classList.contains('open')?'on':''}" id="tPeople">${ico('users')}الربع (${n})</button>
      ${live.owner?`<button class="act" id="tInvite">${ico('users')}ادعُ من مجموعاتي</button>`:`<button class="act" id="tInvite" aria-disabled="true" style="opacity:.55">${ico('share')}الدعوة من المدير</button>`}
      <button class="act" id="tBack">${ico('home')}رجوع آمن</button>
    </div>
    <button class="btn" id="tPoi">📍 أضف نقطة للربع<small style="font-weight:400;color:var(--mut);margin-inline-start:6px">مخيم، تغريز، ماء…</small></button>
    <div class="more v">
      <div class="mem"><div class="av" style="--c:${myColor}">${esc((myName()||'أ')[0])}</div><div><div class="n">${esc(myName())} (أنت)</div><div class="m">${!myPos?'جاري تحديد موقعك…':(live.sending?'موقعك ظاهر للربع':'مشاركة موقعك متوقفة')+esc(toD(myPos[0],myPos[1]))}</div></div><div></div></div>
      ${list.map(m=>{const d=myPos?fmtD(hav(myPos,[m.la,m.ln]))+' · '+bearing(myPos,[m.la,m.ln]):'';return`<div class="mem"><div class="av" style="--c:${m.c}">${esc(m.n[0]||'؟')}</div><div><div class="n">${esc(m.n)}${memBadge(m)}</div><div class="m">${esc(d)}${d?' · ':''}${ago(m.t)}${esc(toD(m.la,m.ln))}</div></div>
        <div class="acts"><button class="ib" data-f="${esc(m.id)}" aria-label="وريني مكانه">${ico('loc')}</button><button class="ib" data-g="${esc(m.id)}" aria-label="دلّني عليه">${ico('nav')}</button>${live.owner?`<button class="ib rmb${rmSure===m.id?' sure':''}" data-rm="${esc(m.id)}" aria-label="شيله من الرحلة">${rmSure===m.id?'متأكد؟':ico('x')}</button>`:''}</div></div>`}).join('')}
      ${[...live.roster].filter(([id])=>id!==myId&&!live.members.has(id)).map(([id,r])=>`<div class="mem off"><div class="av" style="--c:#7d8aa3">${esc((r.n||'؟')[0])}</div><div><div class="n">${esc(r.n)}</div><div class="m">انضم، وما وصل موقعه للحين</div></div>${live.owner?`<div class="acts"><button class="ib rmb${rmSure===id?' sure':''}" data-rm="${esc(id)}" aria-label="شيله من الرحلة">${rmSure===id?'متأكد؟':ico('x')}</button></div>`:''}</div>`).join('')}
      ${list.length?'':'<div class="empty">ما انضم أحد للحين. اضغط «ادعُ أحد» وأرسل الرابط.</div>'}
      ${live.pois.size?`<div class="ttl3">نقاط الربع (${live.pois.size})</div>${[...live.pois.values()].sort((a,b)=>b.t-a.t).map(p=>`<div class="mem"><div class="av poiav">${POI_T[p.k][0]}</div><div><div class="n">${esc(p.n||POI_T[p.k][1])}</div><div class="m">${esc(POI_T[p.k][1])} · ${esc(p.by||'')} · ${ago(p.t)}${myPos?' · '+esc(fmtD(hav(myPos,[p.la,p.ln]))):''}</div></div><div class="acts"><button class="ib" data-pf="${esc(p.id)}" aria-label="وريني مكانها">${ico('loc')}</button><button class="ib" data-pg="${esc(p.id)}" aria-label="دلّني عليها">${ico('nav')}</button></div></div>`).join('')}`:''}
    </div></div>`},
 bind(){
  $('tMenu').onclick=()=>{menuOpen=!menuOpen;render()};
  // تحرير الطلعة: تعديل، إلغاء (للمنظّم) أو خروج، حذف. الإلغاء والحذف يحتاجون ضغطتين
  const sure=(k,fn)=>{if(tripSure!==k){tripSure=k;tripEdit=false;render();clearTimeout(sure.t);sure.t=setTimeout(()=>{if(tripSure===k){tripSure='';render()}},6000);return}tripSure='';fn()};
  $('teEdit').onclick=()=>{tripEdit=!tripEdit;tripSure='';render();if(tripEdit)setTimeout(()=>$('teName')&&$('teName').focus(),50)};
  if($('teCancel'))$('teCancel').onclick=()=>sure('cancel',()=>endTrip(false));
  if($('teLeave'))$('teLeave').onclick=()=>sure('leave',()=>leaveTrip());
  document.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>approveReq(b.dataset.ok));
  document.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>rejectReq(b.dataset.no));
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const id=b.dataset.rm;if(rmSure!==id){rmSure=id;render();clearTimeout(window.__rmT);window.__rmT=setTimeout(()=>{if(rmSure===id){rmSure='';render()}},5000);return}rmSure='';removeFromGroup(id)});
  $('teDel').onclick=()=>sure('del',()=>live.owner?endTrip(true):delMine());
  if(tripEdit){
    $('teSave').onclick=async()=>{const n=$('teName');if(!n){tripEdit=false;return render()}const t=n.value.trim().slice(0,50);if(!t)return toast('اكتب اسم للطلعة');live.title=t;await pubL('info',{title:t,by:live.by||myName(),oid:myId,opub:live.opubJ,t:Date.now()});await grantAll();saveTrip();tripEdit=false;render();toast('عدّلت اسم الطلعة عند الجميع')};
    $('teClose').onclick=()=>{tripEdit=false;render()};
    $('teDest').onclick=()=>{tripEdit=false;render();startPick()};
    if($('teDestX'))$('teDestX').onclick=()=>{live.dest=null;placeDest(null);pub('dest',null);render();toast('ألغيت نقطة التجمّع')}}
  if(menuOpen){
    $('mDest').onclick=()=>{menuOpen=false;render();startPick()};
    if($('mDestX'))$('mDestX').onclick=()=>{live.dest=null;placeDest(null);pub('dest',null);menuOpen=false;render();toast('ألغيت نقطة التجمّع')};
    $('mSend').onclick=()=>{live.sending=!live.sending;if(live.sending)maybeSend(true);menuOpen=false;render();toast(live.sending?'رجعت مشاركة موقعك':'وقفت مشاركة موقعك، الربع يشوفون آخر مكان لك')};
    $('mWake').onchange=e=>{live.keepAwake=e.target.checked;wake()};
    if($('mGLines'))$('mGLines').onchange=e=>{LS.set('rafiq.glines',e.target.checked?'1':'0');window.rfGroupLines&&window.rfGroupLines()};
    $('mMeasure').onclick=()=>setView('measure',false);
    $('cv').querySelectorAll('[data-gf]').forEach(b=>b.onclick=()=>{gal.far=+b.dataset.gf;LS.set('rafiq.galert',JSON.stringify(gal));render()});
    $('cv').querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{gal.stop=+b.dataset.gs;LS.set('rafiq.galert',JSON.stringify(gal));render()});
    $('mGpx').onclick=()=>{const w=[...live.pois.values()].map(p=>[p.la,p.ln,POI_T[p.k][1]+(p.n?' · '+p.n:''),p.by?'أضافها '+p.by:'']);if(live.dest)w.push([live.dest.la,live.dest.ln,'الوجهة: '+live.dest.n,'']);saveGpx(live.title||'رحلة',track.pts,w)};
}
  if($('tDest'))$('tDest').onclick=()=>{const D=live.dest;if(!myPos)return map.setView([D.la,D.ln],14);routeTo(myPos,[D.la,D.ln],'الطريق إلى '+D.n)};
  if($('tSetDest'))$('tSetDest').onclick=startPick;if($('mTal'))$('mTal').onchange=e=>{tal.on=e.target.checked;LS.set('rafiq.talert',tal.on?'1':'0');toast(tal.on?'🔔 بنبهك قبل الغروب وإذا جاك غبار أو مطر':'🔕 وقفت تنبيهات الطلعة');if(tal.on){tal.last=0;talCheck();try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(_){}}};if($('tDestCmp'))$('tDestCmp').onclick=()=>{const D=live.dest;if(D)cmpOpen([D.la,D.ln],D.n)};
  $('tPeople').onclick=()=>{card.classList.toggle('open');render()};
  $('tInvite').onclick=()=>{if(!live.owner)return toast('الدعوات من مدير الرحلة بس. اطلب منه يرسل رابط للشخص اللي تبيه',5000);use('trip_to_grp');if(window.grpsPick)grpsPick();else setView('grp',true)};
  $('tBack').onclick=()=>setView('back',true);if($('tWt'))$('tWt').onclick=()=>{WT.open=true;WT.unread=0;wtPaint()};
  $('tPoi').onclick=()=>setView('poi',true);
  $('cv').querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{const p=live.pois.get(b.dataset.pf);if(p){map.setView([p.la,p.ln],Math.max(map.getZoom(),15));card.classList.remove('open');poiPop(p.id)}});
  $('cv').querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{const p=live.pois.get(b.dataset.pg);if(!p)return;if(!myPos)return toast('جاري تحديد موقعك');routeTo(myPos,[p.la,p.ln],POI_T[p.k][1]+(p.n?' · '+p.n:''))});
  $('cv').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const m=live.members.get(b.dataset.f);if(m){map.setView([m.la,m.ln],Math.max(map.getZoom(),15));card.classList.remove('open')}});
  $('cv').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const m=live.members.get(b.dataset.g);if(!m)return;if(!myPos)return toast('جاري تحديد موقعك');routeTo(myPos,[m.la,m.ln],'الطريق إلى '+m.n)})}},

back:{html(){const has=track.pts.length>1,st=track.pts[0];
  return`<div class="v">
    <div class="thead"><div class="ttl2">الرجوع الآمن</div><button class="ib" id="bkClose" aria-label="إغلاق">${ico('x')}</button></div>
    ${has?`<button class="strip back" id="bkFocus"><span class="ic">${ico('home')}</span><span class="tx"><small>المسافة لنقطة البداية</small><b>${myPos?fmtDh(hav(myPos,st)):'…'}</b><small>${myPos?bearing(myPos,st)+' · ':''}مشيت ${esc(fmtD(trackLen()))}</small></span></button>
      ${trkStats()}
      <p class="sub">ارجع على <b style="color:var(--acc)">الخط البرتقالي المنقّط</b>، هو نفس الطريق اللي مشيته. التسجيل يشتغل حتى بدون إنترنت ما دامت الصفحة مفتوحة.</p>
      <button class="btn pri big" id="bkTrace">↩ ارجعني على نفس أثري</button>
      <div class="grid2"><button class="btn" id="bkShow">${ico('fit')}وريني المسار</button><button class="btn" id="bkRoute">${ico('nav')}أقصر طريق للبداية</button></div>
      <div class="grid2"><button class="btn" id="bkSave">${ico('save')}احفظ المسار</button><button class="btn" id="bkToggle">${ico(track.on?'x':'rec')}${track.on?'أوقف التسجيل':'كمّل التسجيل'}</button></div>
      <button class="btn" id="bkGpx">⬇ صدّر المسار GPX</button>
      <label class="tgl"><input type="checkbox" id="bkAuto"${autoTrk()?' checked':''}> يبدأ حفظ الأثر تلقائياً في الطلعات والبر</label>
      <button class="btn ghost danger" id="bkClear">${ico('trash')}امسح المسار وابدأ من هنا</button>`
    :`<div class="empty">${track.on?'التسجيل شغّال. أول ما تمشي بيظهر خط برتقالي منقّط بطريقك، وتقدر ترجع عليه بأمان.':'شغّل التسجيل قبل ما تمشي، وبيحفظ طريقك عشان ترجع عليه بأمان حتى لو ما فيه شبكة.'}</div>
      ${track.on?'':`<button class="btn pri big" id="bkStart">${ico('rec')}ابدأ تسجيل مساري</button>`}
      <label class="tgl"><input type="checkbox" id="bkAuto"${autoTrk()?' checked':''}> يبدأ حفظ الأثر تلقائياً في الطلعات والبر</label>`}
  </div>`},
 bind(){$('bkClose').onclick=goBack;
  if($('bkStart'))$('bkStart').onclick=()=>{startTrack();render()};
  if($('bkTrace'))$('bkTrace').onclick=()=>btStart();
  if($('bkAuto'))$('bkAuto').onchange=e=>{LS.set('rafiq.autotrk',e.target.checked?'1':'0');toast(e.target.checked?'👣 الأثر بيتحفظ تلقائياً في الطلعات والبر':'الأثر ما يتحفظ إلا إذا شغلته بنفسك')};
  if($('bkFocus'))$('bkFocus').onclick=()=>map.setView(track.pts[0],Math.max(map.getZoom(),15));
  if($('bkShow'))$('bkShow').onclick=()=>{const v=track.pts.map(p=>[p[0],p[1]]);if(myPos)v.push(myPos);map.fitBounds(L.latLngBounds(v).pad(.2));card.classList.remove('open')};
  if($('bkRoute'))$('bkRoute').onclick=()=>{if(!myPos)return toast('جاري تحديد موقعك');routeTo(myPos,[track.pts[0][0],track.pts[0][1]],'الرجوع للبداية')};
  if($('bkSave'))$('bkSave').onclick=()=>saveTrackToList(live.title?'مسار '+live.title:'');
  if($('bkGpx'))$('bkGpx').onclick=()=>saveGpx('مساري '+new Date().toISOString().slice(0,10),track.pts,[[track.pts[0][0],track.pts[0][1],'نقطة البداية','']]);
  if($('bkToggle'))$('bkToggle').onclick=()=>{track.on?stopTrack():startTrack();render()};
  if($('bkClear'))$('bkClear').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.lastChild.textContent='متأكد؟ اضغط مرة ثانية';return}clearTrack();render();toast('بدأ مسار جديد من مكانك')}}},

measure:{html(){const d=cur.dist||cur.line,has=pts.length>1;return`<div class="v meas${has?'':' np'}">
    <div class="thead"><div class="ttl2">طريق ومسافة</div><button class="ib" id="msClose" aria-label="إغلاق">${ico('x')}</button></div>
    <div class="modes" role="group" aria-label="طريقة التنقل"><button id="mCar" aria-pressed="${mode==='car'}">${ico('car')}سيارة</button><button id="mBar" aria-pressed="${mode==='bar'}">${ico('dune')}بري</button><button id="mWalk" aria-pressed="${mode==='walk'}">${ico('walk')}مشي</button><button id="mLine" aria-pressed="${mode==='line'}">${ico('ruler')}مستقيم</button></div>
    <p class="fine barh" id="barHint"${mode==='bar'?'':' hidden'}>🏜️ يفضّل الطرق الترابية والبرية المرسومة في الخريطة، ويكمل بالمعبّد إذا ما فيه. تحتاج غالباً دفع رباعي، والوقت تقريبي.</p>
    <div class="ft rbox">
      <div class="ftr"><label class="rf-end-label pa" for="fromIn">من</label><input class="in" id="fromIn" placeholder="مثلاً حي المونسية" value="${esc(endName('a'))}" autocomplete="off" enterkeyhint="search"><button class="ib sm" id="fromMe" aria-label="من موقعي" title="من موقعي">${ico('loc')}</button></div>
      <div class="acr res glass" id="fromRes" hidden></div>
      <div class="ftr"><label class="rf-end-label pb" for="toIn">إلى</label><input class="in" id="toIn" placeholder="مثلاً حي الملز" value="${esc(endName('b'))}" autocomplete="off" enterkeyhint="search"><button class="ib sm" id="ftSwap" aria-label="بدّل" title="بدّل البداية والنهاية">${ico('swap')}</button></div>
      <div class="acr res glass" id="toRes" hidden></div>
    </div>
    <details class="rnote rf-route-advanced"${mnote?' open':''}><summary>ارسم المسار بالوصف أو الصوت</summary><label for="rNote">وصف المسار</label>
      <div class="rnw"><textarea class="in" id="rNote" rows="2" maxlength="600" placeholder="اكتب أو اضغط المايك وقل الطريق اللي تبي تسلكه، مثلاً: من ذعبلوتن شمال لين شيبة، بعدين غرب مع طريق شيبة لين يبرين">${esc(mnote)}</textarea><button class="rmic" id="rMic" type="button" aria-label="قل وصف المسار بصوتك" title="قل وصف المسار بصوتك">${ico('mic')}</button></div>
      <button class="btn" id="rDraw" type="button">✨ خلّ رفيق يرسم المسار من الوصف</button></details>
    <div class="mhero${has?'':' empty0'}">
      <div class="mh1"><div class="n num" id="dist">${has?fmtDh(d):'—'}</div><div class="mtime"><b class="num" id="sWalk">${has?(mode==='car'?fmtT(cur.dur||d/13.9):mode==='bar'?(cur.dur?fmtT(cur.dur):'—'):fmtT(d/WALK)):'—'}</b><span id="sWalkL">${mode==='car'?'الوقت الحين':mode==='bar'?'وقت تقريبي':'وقت المشي'}</span></div></div>
      <div class="sub" id="hint"></div>
      <div class="mchips"><span>📐 <b class="num" id="sLine">${has?fmtD(cur.line):'—'}</b> خط مستقيم</span><span${(mode==='bar'||mode==='line')&&has?'':' hidden'}>🧭 الاتجاه <b class="num" id="sBrg">${has?brgTxt(pts[0],pts[pts.length-1]):'—'}</b></span><span${mode==='car'?' hidden':''}>📍 <b class="num" id="sPts">${pts.length}</b> نقاط</span><span${mode==='car'?'':' hidden'}>📷 <b class="num" id="sCam">${cur.cams!=null?cur.cams:'—'}</b> <i id="sCamL">كاميرات ساهر</i></span></div>
    </div>
    <div class="fuelbox" id="fuelBox"${(mode==='car'||mode==='bar')&&has?'':' hidden'}></div>
    <div class="trf"${mode==='car'&&has?'':' hidden'} id="trfRow"><span id="trfTxt">🚦 الوقت المعروض بدون زحمة.</span><span class="trb"><button class="ib" id="bTrfRe" aria-label="حدّث الزحمة" title="حدّث الزحمة">↻</button><a class="btn" id="bTraffic" target="_blank" rel="noopener" href="${has?gmapsDrive():'#'}">Google</a></span></div>
    <div class="rts" id="rtList" hidden></div>
    <div class="grid2 jrow" id="jRow"${mode==='car'&&has?'':' hidden'}><button class="btn jgo" id="bJourney">✨ بطاقة المشوار</button><button class="btn" id="bPlay">▶ شاهد المشوار</button></div>
    <button class="btn drvgo" id="bDrive"><span class="dgi">${ico('car')}</span><span><b>ابدأ القيادة</b><small>السرعة المسموحة وتنبيه كاميرات ساهر</small></span></button>
    <button class="btn cmpgo" id="bCmp"${has?'':' hidden'}>🧭 بوصلة لنقطة الوصول</button>
    <div class="tools"><button class="tb" id="bUndo">${ico('undo')}<span>تراجع</span></button><button class="tb" id="bRev">${ico('swap')}<span>عكس</span></button><button class="tb danger" id="bClear">${ico('trash')}<span>مسح</span></button><button class="tb more1" id="msMore">${ico(card.classList.contains('open')?'x':'save')}<span>${card.classList.contains('open')?'أقل':'حفظ وأكثر'}</span></button></div>
    <div class="more v">
      <input class="in" id="mName" placeholder="اسم المسار، مثلاً: مشوار الثمامة" value="${esc(mname)}">
      <div class="grid3"><button class="btn pri" id="bSave">${ico('save')}حفظ</button><button class="btn" id="bShare">${ico('share')}مشاركة</button><button class="btn" id="bWa">${ico('chat')}واتساب</button></div>
      <div class="grid2"><button class="btn" id="bGpx">⬇ ملف GPX</button><button class="btn" id="bOffR">${ico('layers')}احفظه بدون نت</button></div>
      <details><summary>فتح مسار وصلك برمز</summary><textarea class="in" id="code" placeholder="الصق الرسالة أو الرمز (RM1:…)"></textarea><button class="btn grn" id="bImp" style="margin-top:8px;width:100%">افتح المسار</button></details>
    </div>
    <div class="more"><div class="wxb" id="wxBox"${wxDisplay()?'':' hidden'}>${wxDisplay()}</div></div>
  </div>`},
 bind(){S('hint',pts.length===0?'اضغط على الخريطة لنقطة البداية':pts.length===1?'الحين اضغط نقطة الوصول':'اسحب النقطة أو اضغطها لحذفها');
  $('msClose').onclick=goBack;fuPaint();{const rn=$('rNote');if(rn){rn.oninput=()=>{mnote=rn.value;LS.set('rafiq.mnote',mnote)};
    {const mb=$('rMic'),SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
     mb.onclick=()=>{if(!SR)return toast('متصفحك ما يدعم الكلام. جرّب Chrome أو Safari الحديث');if(rec){rec.stop();return}
      const base=rn.value.trim();let said='';rec=new SR();rec.lang='ar-SA';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
      const put=t=>{rn.value=(base?base+' ':'')+t;mnote=rn.value;LS.set('rafiq.mnote',mnote)};
      rec.onstart=()=>{mb.classList.add('on');buzz(30);toast('تكلّم الحين… وإذا خلصت اضغط المايك مرة ثانية. قل «ارسم» في الأخير وبيرسمه رفيق',4000)};
      rec.onresult=e=>{said=[...e.results].map(r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim();put(said)};
      rec.onerror=e=>{toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'اسمح للمتصفح يستخدم المايكروفون من إعدادات الموقع':e.error==='no-speech'?'ما سمعت شي، جرّب مرة ثانية':'تعذّر التعرف على الصوت')};
      rec.onend=()=>{mb.classList.remove('on');rec=null;if(!said)return;
        const m=said.match(/^(.*?)[\s،,.]*(?:يا رفيق\s*)?(ارسم(?:ه|ها)?(?: المسار| الطريق)?|ارسمه لي|ارسم لي)[\s.!؟]*$/);
        if(m){put(m[1].trim());if(rn.value.trim().length>=6)$('rDraw').click();else toast('قل وصف المسار أول، بعدين «ارسم»')}else toast('كتبت وصفك. اضغط «خلّ رفيق يرسم المسار» أو قل «ارسم»')};
      try{rec.start()}catch(e){rec=null;toast('تعذّر تشغيل المايكروفون')}}}
    $('rDraw').onclick=async()=>{const t=rn.value.trim();if(t.length<6)return toast('اكتب وصف المسار أول');if(!AI_URL)return toast('رفيق الذكي مو متاح الحين');
      const a=endName('a'),b=endName('b');
      if(ai.busy)return toast('رفيق مشغول، لحظة');
      const wantMe=/(موقعي|مكاني|من هنا|من عندي|انا فيه|أنا فيه)/.test(t),wantDrv=/((شغ?ّ?ل|ابد[أا]|فعّ?ل)\s*(وضع\s*)?(ال)?(قياد|سواق))|(و?(يلا\s*)?(نسوق|سوق|نمشي)\s*$)/.test(t);
      $('rDraw').disabled=true;let me=null;
      if(wantMe){toast('📍 أحدد موقعك…',3000);me=await getFix(15000);if(!me){$('rDraw').disabled=false;return toast('ما قدرت أحدد موقعك. اسمح للمتصفح باستخدام الموقع، أو اضغط زر تحديد الموقع ثم جرّب مرة ثانية',7000)}}
      ai.draw=true;ai.drive=wantDrv;toast('✨ رفيق يرسم المسار من وصفك…',4000);
      aiAsk((me?'نقطة البداية هي موقعي الحالي بالضبط: '+me[0].toFixed(5)+', '+me[1].toFixed(5)+' (سمّها «موقعي»، ولا تستخدم وسط الخريطة). ':'')+(wantDrv?'القيادة بتشتغل تلقائياً بعد الرسم، لا تستخدم app_action. ':'')+'ارسم لي في «طريق ومسافة» مسار '+(a&&!me?'من «'+a+'» ':'')+(b?'إلى «'+b+'» ':'')+'حسب هذا الوصف: «'+t+'». إذا ذكر الوصف أحد من الربع أو «الشخص اللي معي» أو نقطة التجمّع، خذ إحداثياتهم من group_trip ولا تبحث عن أسمائهم. حدّد باقي النقاط بـ find_place، وإذا ما لقيت مكان صغير في البر أو طلبت «الهجر» أو «القرى» أو «الآبار» في منطقة، استخدم places_in_area على حدود المنطقة (الربع الخالي تقريباً: جنوب 17.5، غرب 44.5، شمال 23.5، شرق 55.5) واختر منها اللي يناسب الوصف ورتّبها بترتيب منطقي للسير. ولا تخمّن إحداثيات. وبعدها ارسمه بـ set_route_points بالترتيب (البداية، نقاط المرور، الوصول). إذا احتجت تسأل، اعرض الخيارات كاملة بأرقام'+(mode==='line'||mode==='bar'?' بوضع '+mode:'')+'. وقل لي باختصار وش رسمت.')}}}paintWx();bindEnd('a');bindEnd('b');$('fromMe').onclick=()=>{if(!myPos){startGeo();return toast('جاري تحديد موقعك، حاول بعد ثواني')}setEnd('a',myPos,'موقعي')};$('bJourney').onclick=jOpen;$('bPlay').onclick=playRoute;$('bTrfRe').onclick=()=>{update();toast('جاري تحديث الزحمة')};paintTrf();paintRoutes();$('ftSwap').onclick=()=>{if(pts.length<2)return;pts.reverse();const t=ends.a;ends.a=ends.b;ends.b=t;update();render()};$('mCar').onclick=()=>setMode('car');if($('mBar'))$('mBar').onclick=()=>setMode('bar');$('mWalk').onclick=()=>setMode('walk');$('bDrive').onclick=()=>{if(mode!=='car'&&pts.length>1)setMode('car');startDrive()};if($('bCmp'))$('bCmp').onclick=()=>{if(pts.length<2)return toast('حدد نقطة الوصول');cmpOpen(pts[pts.length-1],endName('b')||'نقطة الوصول')};$('mLine').onclick=()=>setMode('line');
  $('bUndo').onclick=()=>{pts.pop();update()};$('bRev').onclick=()=>{pts.reverse();update()};
  $('bClear').onclick=()=>{clearRoute();const n=$('mName');if(n)n.value=''};
  $('mName').oninput=e=>{mname=e.target.value;saveDraft()};
  $('msMore').onclick=()=>{card.classList.toggle('open');render()};
  $('bSave').onclick=()=>{if(pts.length<2)return toast('حدد نقطتين على الأقل');const d=new Date(),a=loadR();mname=$('mName').value.trim()||'مشوار '+d.toLocaleDateString('ar-SA-u-nu-latn');$('mName').value=mname;
    a.unshift({id:String(Date.now()),name:mname,note:mnote||'',pts:pts.map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)]),mode,dist:cur.dist||cur.line,date:d.toLocaleDateString('ar-SA-u-nu-latn')});if(storeR(a))toast('تم حفظ «'+mname+'»')};
  $('bShare').onclick=()=>pts.length<2?toast('حدد نقطتين على الأقل'):shareText('رفيق المشوار',routeMsg());
  $('bWa').onclick=()=>pts.length<2?toast('حدد نقطتين على الأقل'):openWhatsApp(routeMsg());
  $('bImp').onclick=()=>importCode($('code').value);
  $('bGpx').onclick=()=>pts.length<2?toast('حدد نقطتين على الأقل'):saveGpx(mname||((endName('a')||'')+' - '+(endName('b')||'')),curGeo(),ptsWpts());
  $('bOffR').onclick=()=>{if(pts.length<2)return toast('حدد الطريق أول');off.layer=null;off.est=offPlan('route');off.from='measure';setView('offline',true)}}},

offline:{html(){const p=off.est||(!offLocked()?(off.est=offPlan('area')):null),mb=offMB(p),L0={gen:'عادية',topo:'تضاريس',sat:'قمر صناعي'};
  return`<div class="v">
    <div class="thead"><div class="ttl2">خرائط بدون إنترنت</div><button class="ib" id="ofClose" aria-label="إغلاق">${ico('x')}</button></div>
    ${OFF_PAUSED?`<p class="sub" role="status">⏸️ <b>حفظ الخرائط الجديدة متوقف مؤقتاً.</b> نرتّب ترخيص الخرائط، وبيرجع قريب إن شاء الله. الخرائط اللي حفظتها قبل باقية وتقدر تشوفها تحت.</p>`:`<p class="sub">احفظ الخريطة وأنت متصل، وتظهر لك في البر حتى لو انقطعت الشبكة. تأكد من اكتمال الحفظ وجرب الخريطة قبل مغادرة الشبكة. تحديد الموقع يعتمد على توفر GPS.</p>`}
    ${OFF_PAUSED&&!off.busy&&!off.mutating?'':off.mutating?`<p class="fine" role="status">جارٍ تحديث الخرائط المحفوظة…</p>`:off.busy?`<div class="ofp"><div class="ofbar"><i id="ofBar" style="width:${off.total?off.done/off.total*100:0}%"></i></div><small id="ofTxt">حُفظت ${off.saved||0} من ${off.total} · تعذّر ${off.fail}</small></div><button class="btn danger" id="ofStop">${ico('x')}وقّف الحفظ</button>`:`
    <div class="galr"><span>نوع الخريطة</span><div class="seg">${['gen','topo','sat'].map(k=>`<button data-ol="${k}" aria-pressed="${(off.layer||curBase())===k}">${L0[k]}</button>`).join('')}</div></div>
    ${p&&p.keys?`<button class="btn pri big" id="ofGo">${ico('save')}${p.kind==='route'?'احفظ الطريق':'احفظ المنطقة الظاهرة'}<small class="ofs">${p.keys.size*OFF_URL[p.layer].length} صورة · حوالي ${mb} ميجا · تفاصيل حتى تقريب ${p.z1}</small></button>`
      :`<div class="empty">${p&&p.kind==='route'?'الطريق طويل مرة، قسّمه لجزئين واحفظ كل جزء.':'المنطقة الظاهرة كبيرة، قرّب الخريطة على المكان اللي بتروحه وارجع هنا.'}</div>`}
    ${p&&p.kind==='route'?`<button class="btn ghost" id="ofArea">بدلها احفظ المنطقة الظاهرة</button>`:jRoute()||pts.length>1?`<button class="btn ghost" id="ofRoute">احفظ على طول طريق المشوار</button>`:''}
    <p class="fine">نصيحة: كبّر الخريطة على منطقة الطلعة قبل الحفظ. كل ما صغرت المنطقة زادت التفاصيل.</p>`}
    ${offAreas.length?`<div class="ttl3">المحفوظ على جوالك</div>${offAreas.map(a=>`<div class="item"><div><b>${esc(a.name)}</b><div class="fine">${L0[a.layer]||''} · ${a.n} صورة · ${esc(a.d)} · ${a.state==='complete'?'مكتملة':a.state==='partial'?'غير مكتملة ('+(a.saved||0)+' من '+a.n+')':'بحاجة للتحقق'}</div></div><div class="grid2"><button class="btn" data-ov="${esc(a.id)}">وريني</button><button class="btn danger" data-od="${esc(a.id)}"${offLocked()?' disabled':''}>حذف</button>${!OFF_PAUSED&&a.format===2&&a.state!=='complete'?'<button class="btn" data-or="'+esc(a.id)+'"'+(offLocked()?' disabled':'')+'>أكمل الحفظ</button>':''}</div></div>`).join('')}`:''}
  </div>`},
 bind(){$('ofClose').onclick=()=>{off.est=null;if(off.from){const v=off.from;off.from=null;setView(v,false)}else goBack()};
  if($('ofStop'))$('ofStop').onclick=offStop;
  if($('ofGo'))$('ofGo').onclick=()=>{const p=off.est;off.est=null;offSave(p)};
  if($('ofArea'))$('ofArea').onclick=()=>{off.est=offPlan('area');render()};
  if($('ofRoute'))$('ofRoute').onclick=()=>{off.est=offPlan('route');render()};
  $('cv').querySelectorAll('[data-ol]').forEach(b=>b.onclick=()=>{off.layer=b.dataset.ol;const k=off.est&&off.est.kind||'area';off.est=offPlan(k);showBase(off.layer);render()});
  $('cv').querySelectorAll('[data-ov]').forEach(b=>b.onclick=()=>{const a=offAreas.find(x=>x.id===b.dataset.ov);if(!a)return;showBase(a.layer);if(a.box)map.fitBounds([[a.box[0],a.box[1]],[a.box[2],a.box[3]]]);else if(a.geo)map.fitBounds(L.latLngBounds(a.geo));card.classList.remove('open')});
  $('cv').querySelectorAll('[data-or]').forEach(b=>b.onclick=()=>{const a=offAreas.find(x=>x.id===b.dataset.or);if(a)offRetry(a)});
  $('cv').querySelectorAll('[data-od]').forEach(b=>b.onclick=()=>{const a=offAreas.find(x=>x.id===b.dataset.od);if(!a)return;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='متأكد؟';return}offDelete(a)});
  if(!offLocked()&&!off.est)off.est=offPlan('area')}},

poi:{html(){return`<div class="v">
    <div class="thead"><div class="ttl2">نقطة للربع</div><button class="ib" id="poClose" aria-label="إغلاق">${ico('x')}</button></div>
    <div class="poit">${Object.entries(POI_T).map(([k,[e,n]])=>`<button data-pk="${k}" aria-pressed="${poiDraft.k===k}"><b>${e}</b>${n}</button>`).join('')}</div>
    <input class="in" id="poN" maxlength="60" placeholder="ملاحظة (اختياري): مثلاً «الرمل ناعم، نزّلوا هواء الكفرات»" value="${esc(poiDraft.n)}">
    <div class="grid2"><button class="btn pri" id="poMe">${ico('loc')}في موقعي الحين</button><button class="btn" id="poMap">${ico('flag')}أختار على الخريطة</button></div>
    <p class="fine">النقطة تظهر لكل الربع على الخريطة، وتقدر تحذفها أنت أو منظم الرحلة.</p></div>`},
 bind(){$('poClose').onclick=()=>setView('trip');
  $('cv').querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{poiDraft.k=b.dataset.pk;$('cv').querySelectorAll('[data-pk]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('poN').oninput=e=>poiDraft.n=e.target.value;
  $('poMe').onclick=()=>{if(!myPos){startGeo();return toast('جاري تحديد موقعك، حاول بعد ثواني')}addPoi(myPos)};
  $('poMap').onclick=()=>{live.pickPoi=true;pickHintTx('اضغط على مكان '+POI_T[poiDraft.k][1]+' في الخريطة');$('pickHint').hidden=false;card.classList.remove('open')}}},

saved:{html(){const a=loadR();return`<div class="v">
    <div class="thead"><div class="ttl2">المحفوظات والمسح</div><button class="ib" id="svClose" aria-label="إغلاق">${ico('x')}</button></div>
    ${a.length?a.map(r=>`<div class="item"><div><b>${esc(r.name)}</b><div class="fine">${r.kind==='track'?'مسار مسجّل · ':''}${esc(fmtD(r.dist))} · ${esc(r.date)}</div></div>
      <div class="grid3"><button class="btn pri" data-a="open" data-id="${esc(r.id)}">عرض</button><button class="btn" data-a="gpx" data-id="${esc(r.id)}">⬇ GPX</button><button class="btn danger" data-a="del" data-id="${esc(r.id)}">حذف</button></div></div>`).join('')
    :'<div class="empty">ما عندك شي محفوظ للحين. احفظ مسارك من «الرجوع الآمن» أو من «قِس مسافة».</div>'}
    <details class="clean"${cleanOpen?' open':''}><summary>🧹 تنظيف الجوال</summary>
      <p class="fine">اضغط الزر مرتين للتأكيد. الحذف من هذا الجوال بس، وما يأثر على أحد ثاني.</p>
      <div class="cl">
        <button class="btn" data-c="route"${pts.length||LS.get('rafiq.draft','')?'':' disabled'}>🛣️ آخر بحث وطريق</button>
        <button class="btn" data-c="saved"${a.length?'':' disabled'}>🔖 كل المحفوظات${a.length?' ('+a.length+')':''}</button>
        <button class="btn" data-c="track"${track.pts.length?'':' disabled'}>👣 مساري المسجّل</button>
        <button class="btn" data-c="cams"${myCams().length?'':' disabled'}>📷 كاميراتي${myCams().length?' ('+myCams().length+')':''}</button>
        <button class="btn" data-c="off"${offAreas.length?'':' disabled'}>🗺️ الخرائط بدون نت${offAreas.length?' ('+offAreas.length+')':''}</button>
        <button class="btn" data-c="qhist"${qhGet().length?'':' disabled'}>🕘 سجل البحث${qhGet().length?' ('+qhGet().length+')':''}</button>
        <button class="btn" data-c="names">🏷️ أسماء الأماكن المخزنة</button>
      </div>
      <button class="btn danger" data-c="all" style="width:100%;margin-top:8px">⚠️ امسح كل شي من هذا الجوال</button>
    </details>
    <details class="clean errs"${errList().length?' open':''}><summary>🔧 تقرير الأعطال${errList().length?' ('+errList().length+')':''}</summary>
      ${errList().length?`<p class="fine">صار ${errList().length} خطأ على جوالك. أرسل التقرير عشان نصلحها. يتضمن نوع الخطأ والجهاز وقد تحتوي رسائل الأخطاء على تفاصيل إضافية. راجع التقرير قبل مشاركته.</p>
      <div class="errl">${errList().slice(-5).reverse().map(x=>`<div><b>${esc(new Date(x.t).toLocaleString('ar-SA-u-nu-latn',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</b> · ${esc(x.m.slice(0,80))}${x.n>1?' ×'+x.n:''}</div>`).join('')}</div>
      <div class="grid2"><button class="btn pri" id="errSend">📤 أرسل التقرير</button><button class="btn" id="errClr">امسح السجل</button></div>`:'<p class="fine">ما صار أي خطأ على جوالك. 👍</p>'}
    </details>
    <label class="tgl" style="margin:10px 0"><input type="checkbox" id="vmTgl"${VM.on?' checked':''}> 🎙 الوضع الصوتي الدائم: قل «يا رفيق» وبعدها طلبك، ورفيق يرد عليك بالصوت</label>
    <div class="grid2"><button class="btn ghost" id="wAgain" type="button">👋 الشرح السريع</button><a class="btn ghost" href="privacy.html" target="_blank" rel="noopener">🔒 سياسة الخصوصية</a></div>
    <a class="byf4" href="https://fadaa4.com/" target="_blank" rel="noopener"><img src="fadaa4-mark.png" alt=""><span>من تطوير<b>شركة الفضاء الرابع للمقاولات العامة</b></span></a></div>`},
 bind(){$('svClose').onclick=goBack;if($('vmTgl'))$('vmTgl').onchange=e=>vmSet(e.target.checked);if($('wAgain'))$('wAgain').onclick=()=>welcome(true);if($('errSend'))$('errSend').onclick=()=>{const a=errList(),t='تقرير أعطال رفيق المشوار ('+a.length+')\n'+a.map(x=>new Date(x.t).toISOString().slice(0,16).replace('T',' ')+' | '+x.k+' | '+x.v+' | '+x.d+' | '+x.m+(x.s?' @'+x.s:'')+(x.n>1?' ×'+x.n:'')).join('\n');shareText('تقرير أعطال',t)};if($('errClr'))$('errClr').onclick=()=>{errClear();render();toast('انمسح سجل الأعطال')};
  $('cv').querySelector('details.clean').ontoggle=e=>cleanOpen=e.target.open;
  $('cv').querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.dataset.t=b.textContent;b.textContent='متأكد؟ اضغط مرة ثانية';b.classList.add('danger');setTimeout(()=>{if(b.isConnected&&b.dataset.sure){delete b.dataset.sure;b.textContent=b.dataset.t;b.classList.remove('danger')}},4000);return}
    const c=b.dataset.c;
    if(c==='route'){clearRoute();toast('مسحت آخر بحث وطريق')}
    else if(c==='saved'){if(!storeR([]))return;if(shownTrack){map.removeLayer(shownTrack);shownTrack=null}toast('حذفت كل المحفوظات')}
    else if(c==='track'){track={on:false,pts:[]};saveTrack(true);drawTrack();toast('حذفت مسارك المسجّل')}
    else if(c==='cams'){LS.del('rafiq.mycams');if(drv.cams)drv.cams=drv.cams.filter(x=>!x.mine);ovNote.ptsk=null;paintPts();toast('حذفت الكاميرات اللي أضفتها')}
    else if(c==='off'){toast(await offClearAll()?'حذفت الخرائط المحفوظة بدون نت':'تعذّر حذف الخرائط أو يوجد حفظ جارٍ')}
    else if(c==='qhist'){qhClear();toast('مسحت سجل البحث')}
    else if(c==='names'){LS.del('rafiq.names');toast('مسحت أسماء الأماكن المخزنة، وبتنزل من جديد')}
    else if(c==='all'){if(offLocked())return toast('أنهِ حفظ الخرائط أو أوقفه قبل مسح البيانات');if(typeof rafiqKeepLocal!=='undefined'&&rafiqKeepLocal&&!(await rafiqKeepLocal.clear()))return toast('تعذّر مسح النسخة المحلية، لم نكمل حذف البيانات');if(live.room)closeRoom();try{const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('rafiq.'))ks.push(k)}ks.forEach(k=>localStorage.removeItem(k));for(const k of await caches.keys())if(k.startsWith('rafiq-'))await caches.delete(k)}catch(e){return toast('تعذّر إكمال المسح؛ قد تكون بعض البيانات حُذفت')}track={on:false,pts:[]};
      toast('مسحت كل شي، وبتنفتح الصفحة من جديد');setTimeout(()=>location.replace(location.pathname),1200);return}
    render()});
  $('cv').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=loadR(),r=a.find(x=>x.id===b.dataset.id);if(!r)return;
    if(b.dataset.a==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='متأكد؟';return}if(storeR(a.filter(x=>x!==r))){render();toast('حذفته')};return}
    const p=r.pts.map(x=>[+x[0],+x[1]]).filter(x=>isFinite(x[0])&&isFinite(x[1]));if(p.length<2)return;
    if(b.dataset.a==='gpx')return saveGpx(r.name,r.kind==='track'?r.pts:p,r.kind==='track'?[]:[[p[0][0],p[0][1],'البداية'],[p[p.length-1][0],p[p.length-1][1],'الوجهة']]);
    if(r.kind==='track'){showSavedTrack({...r,pts:p});setView(live.joined?'trip':'home',false)}
    else{pts=p;mname=r.name;mode=r.mode==='line'?'line':r.mode==='car'?'car':r.mode==='bar'?'bar':'walk';mnote=String(r.note||'');LS.set('rafiq.mnote',mnote);setView('measure',false);update();map.fitBounds(L.latLngBounds(pts).pad(.3))}})}}
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(view==='wx')render();else refresh(true)}});
function render(){
  const V=VIEWS[view],cv=$('cv'),menuRefresh=view==='home'&&document.body.classList.contains('hmOpen');
  const focused=menuRefresh&&cv.contains(document.activeElement)?document.activeElement.id:null,scroll=menuRefresh?card.scrollTop:0;
  document.body.dataset.view=view;card.setAttribute('aria-label',view==='home'?'قائمة أدوات المشوار':'لوحة المشوار');
  const w=$('mWx');if(w){if(w.innerHTML!==wxMini)w.innerHTML=wxMini;w.hidden=!wxMini}
  cv.innerHTML=V.html();V.bind&&V.bind();
  const head=cv.querySelector?.('.thead,.rf-menu-head');
  const weather=head?.querySelector('#wxRef');
  if(weather){
    weather.classList.add('rf-check');
    weather.setAttribute('aria-label','تحديث الأجواء والتحقق من تحديث رفيق');
  }else{
    const refresh=document.createElement('button');
    refresh.type='button';refresh.className='ib rf-check';refresh.textContent='↻';
    refresh.title='التحقق من تحديث رفيق';refresh.setAttribute('aria-label',refresh.title);
    if(head)head.insertBefore(refresh,head.querySelector(':scope > button'));
    else (cv.querySelector('.ttl,.v')||cv).prepend(refresh);
  }
  if(menuRefresh){card.scrollTop=scroll;const b=focused&&$(focused);if(b?.isConnected)b.focus({preventScroll:true})}
  try{tabPaint();ruSync()}catch(_){}
}

// نقرات الخريطة حسب الخطوة
map.on('contextmenu',e=>{const ll=[e.latlng.lat,e.latlng.lng];const box=document.createElement('div');box.className='pop';box.innerHTML='<b>'+esc(nearName(ll)||'نقطة على الخريطة')+'</b><br>'+(myPos?esc(fmtD(hav(myPos,ll))):'');
  const g=document.createElement('button');g.textContent='🧭 بوصلة لهنا';g.onclick=()=>{map.closePopup();cmpOpen(ll,nearName(ll)||'النقطة')};box.appendChild(g);
  L.popup().setLatLng(e.latlng).setContent(box).openOn(map)});
map.on('click',e=>{if(!$('lay').hidden){$('lay').hidden=true;return}$('res').hidden=true;
  const ll=[e.latlng.lat,e.latlng.lng];
  if(view==='w2'){wiz.dest={n:nearName(ll)||'الوجهة',la:ll[0],ln:ll[1]};placeDest(wiz.dest);render();return}
  if(live.pickPoi){live.pickPoi=false;$('pickHint').hidden=true;addPoi(ll);return}
  if(live.pickCam){live.pickCam=false;$('pickHint').hidden=true;const c={id:'m'+Date.now(),p:[+ll[0].toFixed(6),+ll[1].toFixed(6)],max:null,dir:null,mine:true},a=myCams();a.push(c);LS.set('rafiq.mycams',JSON.stringify(a));if(drv.cams)drv.cams.push(c);ovNote.ptsk=null;paintPts();toast('📷 أضفت الكاميرا في جوالك، وبنبهك عندها وأنت تسوق');shareCam(c);return}
  if(live.picking){endPick();setDest({n:nearName(ll)||'نقطة التجمّع',la:ll[0],ln:ll[1]});return}
  if(view==='measure'){pts.push(ll);update();return}
  if(view==='rul'){RU.pts.push(ll);ruSync();render();return}
  if(!wide()&&card.classList.contains('open')){card.classList.remove('open');return}
  // الخريطة الرئيسية: ضغطة أولى تقفل أي بطاقة مفتوحة، والضغطة على مكان فاضي تفتح بطاقة النقطة
  if(view==='home'&&!document.body.classList.contains('driving')&&window.mpCard){const q=$('qkInfo');if(q&&!q.hidden)return;setTimeout(()=>mpCard(ll),0)}});

$('fFit').onclick=()=>{const all=[...pts];for(const m of live.members.values())all.push([m.la,m.ln]);if(myPos)all.push(myPos);if(live.dest)all.push([live.dest.la,live.dest.ln]);for(const p of track.pts)all.push([p[0],p[1]]);
  if(!all.length)return toast('ما فيه شي أعرضه للحين');if(all.length===1)map.setView(all[0],15);else map.fitBounds(L.latLngBounds(all).pad(.25))};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(live.joined){maybeSend(true);wake()}}else saveTrack(true)});
setInterval(()=>{if(!live.room)return;maybeSend();for(const m of live.members.values())m.mk.setIcon(memberIcon(m));groupCheck();refresh()},15000);


;(()=>{
'use strict';
const key='rafiq.parking.v1';
const valid=p=>p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180&&Number.isFinite(p.acc)&&p.acc>0;
function best(old,geo,start){
 if(!geo?.coords||!Number.isFinite(geo.timestamp)||geo.timestamp<start||geo.timestamp>Date.now())return old;
 const c=geo.coords,p={lat:c.latitude,lng:c.longitude,acc:c.accuracy,measured:geo.timestamp};
 return valid(p)&&Date.now()-geo.timestamp<30000&&(!old||old.acc>p.acc)?p:old;
}
let pin;
function openParking(){
 if(document.getElementById('parkDialog'))return;
 let saved;
 try{saved=JSON.parse(localStorage.getItem(key))}catch{return toast('تعذّر فتح بيانات الموقف على هذا الجهاز')}
 const d=document.createElement('dialog');d.id='parkDialog';d.dir='rtl';d.setAttribute('aria-labelledby','parkTitle');
 d.innerHTML=`<form><div class="parkRow"><strong id="parkTitle">موقف سيارتي</strong><button type="button" class="ib" aria-label="إغلاق" data-close>×</button></div>
 <p data-info></p><button type="button" class="btn pri" data-show>وين سيارتي؟</button>
 <label>الطابق كما على اللوحة<input class="in" name="level" maxlength="18" placeholder="مثلاً B2 أو الأرضي"></label>
 <label>الموقف أو العمود<input class="in" name="slot" maxlength="32" placeholder="مثلاً C-127"></label>
 <label>علامة قريبة<input class="in" name="note" maxlength="100" placeholder="مثلاً بجوار المصعد الأخضر"></label>
 <button type="button" class="btn ghost" data-locate>حدّد موقعي الآن</button>
 <button type="button" class="btn ghost" data-manual>اكتفِ بتفاصيل اللوحة</button>
 <p aria-live="polite" data-status></p>
 <small>الطابق تسجّله بنفسك. تُحفظ التفاصيل على هذا الجهاز فقط. لحفظ موقف جديد استبدل بيانات الموقف السابق.</small>
 <button class="btn pri" data-save>حفظ الموقف</button>
 <div class="parkRow"><button type="button" class="btn ghost" data-new>موقف جديد</button><button type="button" class="btn ghost" data-delete>حذف المحفوظ</button></div></form>`;
 document.body.append(d);
 const el=k=>d.querySelector('[data-'+k+']'),f=d.querySelector('form'),fields=['level','slot','note'];
 let point=valid(saved?.point)?saved.point:null,watch=null,timer,epoch=0,fresh=!saved;
 let pending=false,failed=false;
 const controls=()=>{
  el('manual').hidden=!point;
  el('show').hidden=!point||pending||fresh;
 };
 const status=t=>el('status').textContent=t;
 const accuracy=()=>point?'نطاق الدقة المبلغ عنه نحو '+Math.ceil(point.acc)+' م'+(point.acc>25?'، الإشارة ضعيفة. تأكد من رقم العمود.':''):'يمكن حفظ تفاصيل اللوحة دون إحداثيات.';
 const stop=()=>{epoch++;clearTimeout(timer);if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;el('save').disabled=false;el('locate').disabled=false};
 const clearPin=()=>{if(pin){map.removeLayer(pin);pin=null}};
 function reset(data){
  stop();pending=failed=false;fresh=!data;point=valid(data?.point)?data.point:null;
  fields.forEach(k=>f.elements[k].value=data?.[k]||'');
  el('info').textContent=data?'آخر حفظ '+new Date(data.at).toLocaleString('ar-SA'):'أدخل تفاصيل اللوحة أو حدّد موقع السيارة.';
  controls();el('delete').hidden=!saved;el('new').hidden=!data;
  el('save').textContent=data?'تحديث الموقف':'حفظ الموقف';status(accuracy());
 }
 const pause=()=>{
  if(watch===null)return;
  stop();status('توقف تحديد الموقع عند مغادرة التطبيق. اضغط تحديد الموقع للمحاولة مجددًا.');
 };
 const visibility=()=>{if(document.hidden)pause()};
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',pause);
 d.onclose=()=>{
  document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('pagehide',pause);
  stop();d.remove()
 };el('close').onclick=()=>d.close();
 el('new').onclick=()=>reset(null);
 el('manual').onclick=()=>{
  stop();point=null;pending=failed=false;controls();
  status('اضغط حفظ لاعتماد تفاصيل اللوحة فقط دون إحداثيات.')
 };
 el('locate').onclick=()=>{
  failed=true;
  if(!navigator.geolocation)return status('الموقع غير متاح. أدخل بيانات اللوحة.');
  stop();const token=epoch,start=Date.now();let sample=null;
  el('save').disabled=el('locate').disabled=true;status('جارٍ تحسين الدقة لمدة تصل إلى ١٢ ثانية…');
  const finish=()=>{if(epoch!==token)return;stop();if(sample){failed=false;pending=true;point=sample;controls();status(accuracy()+' اضغط حفظ لاعتماد الموقع.')}else status('لم نحصل على موقع جديد. '+(point?'بقيت الإحداثيات السابقة.':'يمكن حفظ تفاصيل اللوحة.'))};
  timer=setTimeout(finish,12000);
  try{watch=navigator.geolocation.watchPosition(g=>{
   if(epoch!==token)return;sample=best(sample,g,start);if(sample?.acc<=5)finish()
  },e=>{if(e.code===1)finish()},{enableHighAccuracy:true,maximumAge:0,timeout:11000})}catch{finish()}
 };
 el('show').onclick=()=>{
  if(!valid(saved?.point))return;
  const {lat,lng,acc}=saved.point;d.close();setView('home');clearPin();
  const label=document.createElement('div');label.dir='rtl';
  label.textContent=['سيارتي',saved.level&&'الطابق '+saved.level,saved.slot,saved.note,'دقة تقريبية '+Math.ceil(acc)+' م'].filter(Boolean).join(' · ');
  const ll=[lat,lng];map.setView(ll,18);
  if(acc>25&&map.fitBounds)map.fitBounds(L.circle(ll,{radius:acc}).getBounds(),{padding:[32,32],maxZoom:18});
  pin=L.layerGroup([L.circle(ll,{radius:acc,color:'#98701b',weight:1}),L.marker(ll).bindPopup(label)]).addTo(map);
  pin.getLayers()[1].openPopup();
 };
 el('delete').onclick=()=>{
  if(!confirm('حذف الموقف المحفوظ من هذا الجهاز؟'))return;
  try{localStorage.removeItem(key)}catch{return status('تعذّر الحذف')}
  saved=null;clearPin();reset(null);status('تم حذف الموقف')
 };
 f.onsubmit=e=>{
  e.preventDefault();if(el('save').disabled)return;
  const data=Object.fromEntries(fields.map(k=>[k,f.elements[k].value.trim()]));
  if(!point&&!Object.values(data).some(Boolean))return status('أدخل تفاصيل الموقف أو حدّد الموقع أولًا.');
  if(point&&failed&&!confirm('لم نحصل على موقع جديد. هل تريد الاحتفاظ بالإحداثيات السابقة مع هذه التفاصيل؟'))return;
  if(point&&pending&&(point.acc>25||Date.now()-point.measured>60000||point.measured>Date.now())){
   const warn=point.acc>25?'نطاق الدقة التقريبي '+Math.ceil(point.acc)+' م.':'مرّت أكثر من دقيقة أو تغيّر توقيت الجهاز.';
   if(!confirm(warn+' هل تحفظ هذه النقطة؟ يمكنك الإلغاء وإعادة التحديد أو الاكتفاء بتفاصيل اللوحة.'))return;
  }
  if(saved&&fresh&&!confirm('استبدال الموقف السابق؟'))return;
  const next={...data,point,at:Date.now()};
  try{localStorage.setItem(key,JSON.stringify(next))}catch{return status('تعذّر الحفظ. تحقق من مساحة الجهاز وإعدادات التخزين.')}
  clearPin();saved=next;reset(saved);status('تم الحفظ على هذا الجهاز. '+accuracy())
 };
 reset(saved);d.showModal()
}
document.addEventListener('rafiq:parking',openParking);
document.addEventListener('click',e=>{if(e.target.closest?.('#parkOpen'))openParking()});
})();
function rfTripBlock(){
 if(!BROKERS.length)return 'الرحلات غير مهيأة في هذه النسخة. تحقّق من التحديثات.';
 if(!globalThis.crypto?.subtle)return 'افتح رفيق عبر اتصال آمن في متصفح يدعم تشفير الرحلات.';
 if(navigator.onLine===false)return 'الجهاز غير متصل. أعد الاتصال ثم ابدأ المشاركة.';
 return '';
}
