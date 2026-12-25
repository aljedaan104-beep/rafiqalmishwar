// رفيق المشوار: المحفوظات، المسطرة، البر، المشاركة، إضافة للشاشة الرئيسية
// ================= المحفوظات =================
const KEY='rafiq.routes.v1';
const loadR=()=>RafiqData.readSaved(LSj(KEY,[]));
const storeR=a=>{if(!Array.isArray(a)||a.length>RafiqData.LIMIT.saved){toast('المحفوظات ممتلئة. احذف ما لا تحتاجه أولاً');return false}if(a.length){let raw;try{raw=JSON.parse(LS.get(KEY,'[]'))}catch(_){}if((!Array.isArray(raw)||RafiqData.readSaved(raw).length!==raw.length)&&!confirm('توجد بيانات قديمة غير صالحة في المحفوظات. حفظ هذا التغيير سيستبعدها؛ هل تتابع؟'))return false}return LS.set(KEY,JSON.stringify(a))||(toast('المتصفح منع الحفظ'),false)};
let shownTrack=null;
function thin(p,max){if(p.length<=max)return p;const step=p.length/max,out=[];for(let i=0;i<max;i++)out.push(p[Math.floor(i*step)]);out.push(p[p.length-1]);return out}

// ===== المسطرة: المس الخريطة وتنحسب المسافة والاتجاه بين النقاط =====
const RU={pts:LSj('rafiq.ruler',[]),lay:null};if(!Array.isArray(RU.pts))RU.pts=[];
function rulerStart(){setView('rul',false);if(!RU.pts.length)toast('📏 المس الخريطة عشان تحط أول نقطة')}
function ruSync(){LS.set('rafiq.ruler',JSON.stringify(RU.pts.slice(0,200)));if(RU.lay){map.removeLayer(RU.lay);RU.lay=null}if(view!=='rul'||!RU.pts.length)return;
  const g=[L.polyline(RU.pts,{color:'#0F1B3D',weight:7,opacity:.5,interactive:false}),L.polyline(RU.pts,{color:'#D4A64A',weight:4,dashArray:'8 7',interactive:false})];
  RU.pts.forEach((p,i)=>g.push(L.circleMarker(p,{radius:i===RU.pts.length-1?7:5,color:'#0F1B3D',weight:2,fillColor:i?'#D4A64A':'#fff',fillOpacity:1,interactive:false})));
  RU.lay=L.layerGroup(g).addTo(map)}

// ===== البر: حالة الربيع حولك، الفياض القريبة، مؤشر الفقع (كلها من بيانات مفتوحة: OpenStreetMap و Open-Meteo) =====
const BR={tab:LS.get('rafiq.brt','now'),d:{},at:{},busy:{},mk:null};if(!['now','fy','fq','tools'].includes(BR.tab))BR.tab='now';
const FQ=[{n:'الصمان',r:'الشرقية',ll:[26.3,47.3]},{n:'حفر الباطن',r:'الشرقية',ll:[28.4,46.0]},{n:'رفحاء',r:'الحدود الشمالية',ll:[29.6,43.5]},{n:'عرعر',r:'الحدود الشمالية',ll:[30.95,41.0]},
  {n:'طريف',r:'الحدود الشمالية',ll:[31.6,38.7]},{n:'الجوف',r:'الجوف',ll:[29.8,39.9]},{n:'الأرطاوية',r:'الرياض',ll:[26.5,45.35]},{n:'الزلفي',r:'الرياض',ll:[26.3,44.8]}];
function wasmStart(){const n=new Date(),y=n.getMonth()>=9&&!(n.getMonth()===9&&n.getDate()<16)?n.getFullYear():n.getFullYear()-1;return new Date(y,9,16)}
async function rainDaily(lls){// مطر يومي من بداية الوسم (16 أكتوبر) لكل موقع
  const st=wasmStart(),days=Math.ceil((Date.now()-st)/864e5)+1,la=lls.map(p=>(+p[0]).toFixed(2)).join(','),lo=lls.map(p=>(+p[1]).toFixed(2)).join(',');
  let u;if(days<=92)u=`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=precipitation_sum&timezone=auto&timeformat=unixtime&past_days=${days}&forecast_days=1`;
  else{const e=new Date(Date.now()-3*864e5).toISOString().slice(0,10),s0=new Date(st.getTime()-st.getTimezoneOffset()*6e4).toISOString().slice(0,10);u=`https://archive-api.open-meteo.com/v1/archive?latitude=${la}&longitude=${lo}&daily=precipitation_sum&timezone=auto&timeformat=unixtime&start_date=${s0}&end_date=${e}`}
  try{const r=await fetch(u);if(!r.ok)return null;let j=await r.json();j=Array.isArray(j)?j:[j];
    return j.map(x=>x&&x.daily?x.daily.time.map((t,i)=>[t*1000,x.daily.precipitation_sum[i]||0]).filter(([t])=>t>=st.getTime()-864e5&&t<=Date.now()):null)}catch(e){return null}}
function rainSum(a,from){return a?a.filter(([t])=>t>=from).reduce((s,[,v])=>s+v,0):0}
async function brLoad(force){const k=BR.tab;if(k==='tools'||BR.busy[k])return;const[ll]=brSpot(),key=k+wxKey(ll);if(!force&&BR.at[k]&&BR.at[k].key===key&&Date.now()-BR.at[k].t<3600000)return;if(!force&&BR.at[k]&&BR.at[k].key===key&&BR.at[k].fail&&Date.now()-BR.at[k].t<60000)return;
  BR.busy[k]=true;let ok=false;
  try{if(k==='now'){const[r]=(await rainDaily([ll]))||[];if(r){BR.d.now={r};ok=true}}
    else if(k==='fq'){const rs=await rainDaily(FQ.map(x=>x.ll));if(rs){BR.d.fq=rs;ok=true}}
    else if(k==='fy'){const R=100000,q=`[out:json][timeout:25];(node["name"~"^(ال)?(روض|فيض|خبرا|خبراء)"](around:${R},${ll[0]},${ll[1]});way["name"~"^(ال)?(روض|فيض|خبرا|خبراء)"](around:${R},${ll[0]},${ll[1]}););out center 120;`;
      const els=await overpass(q);if(els){const bad=/^(suburb|neighbourhood|quarter|city_block|city|town|village|plot)$/;
        let fy=els.filter(e=>{const t=e.tags||{};return!(t.amenity||t.shop||t.building||t.highway||t.office||t.tourism==='hotel'||t.leisure==='park'||bad.test(t.place||'')||t.landuse==='residential')}).map(e=>{const t=e.tags||{},p=e.lat!=null?[e.lat,e.lon]:e.center?[e.center.lat,e.center.lon]:null;return p&&{n:t['name:ar']||t.name,ll:p,d:hav(ll,p)}}).filter(Boolean);
        const seen={};fy=fy.sort((a,b)=>a.d-b.d).filter(f=>{const z=f.n+Math.round(f.ll[0]*50)+Math.round(f.ll[1]*50);if(seen[z])return false;seen[z]=1;return true}).slice(0,25);
        if(fy.length){const rs=await rainDaily(fy.map(f=>f.ll));const m30=Date.now()-30*864e5;fy.forEach((f,i)=>{f.r30=rs&&rs[i]?rainSum(rs[i],m30):null;f.rs=rs&&rs[i]?rainSum(rs[i],0):null})}
        BR.d.fy=fy;ok=true}}}catch(e){}
  BR.busy[k]=false;BR.at[k]={key,t:Date.now(),fail:!ok};if(view==='barr'&&BR.tab===k)render()}
function brSpot(){if(myPos)return[myPos,'حولك'];const c=map.getCenter();return[[c.lat,c.lng],'حول وسط الخريطة']}
function brMark(ll,n){if(BR.mk)map.removeLayer(BR.mk);BR.mk=L.marker(ll,{icon:L.divIcon({className:'',html:`<div class="bsmk pt">🌱</div>`,iconSize:[30,30],iconAnchor:[15,15]}),title:n,zIndexOffset:800}).bindTooltip(esc(n),{permanent:true,direction:'top',offset:[0,-14]}).addTo(map)}
const brWait=k=>`<div class="empty">${BR.at[k]&&BR.at[k].fail?'ما قدرت أجيب البيانات، تأكد من النت واضغط ↻ <button class="btn sm" id="brRef">↻ حاول مرة ثانية</button>':'جاري التحميل…'}</div>`;
const ndviBtn=()=>`<button class="btn ${OV.ndvi?'':'pri'}" id="brNdvi">${ico('leaf')}${OV.ndvi?'أطفي طبقة الربيع':'وريني الربيع على الخريطة'}</button>`;
function brNow(){const D=BR.d.now;if(!D)return brWait('now')+ndviBtn();const r=D.r,now=Date.now(),r30=rainSum(r,now-30*864e5),rs=rainSum(r,0),last=[...r].reverse().find(([,v])=>v>=1),ago=last?Math.floor((now-last[0])/864e5):null;
  const lv=r30>=25?['الربيع متوقع يكون حلو','good','نزل مطر زين بالشهر الأخير، والأرض غالباً بدت تخضر. شوف طبقة الربيع وتأكد.']:r30>=8?['بداية ربيع','mid','نزل شوي مطر، ممكن تشوف خضرة خفيفة في الفياض والشعاب.']:['الأرض ناشفة غالباً','dry','المطر قليل بالشهر الأخير، الخضرة إن وجدت تكون في الفياض بس.'];
  return`<div class="ajbox brst ${lv[1]}"><b>🌱 ${lv[0]}</b><small>${brSpot()[1]} · ${lv[2]}</small></div>
    <div class="tstat"><div><small>مطر آخر 30 يوم</small><b>${r30.toFixed(r30<10?1:0)} ملم</b></div><div><small>من بداية الوسم</small><b>${rs.toFixed(rs<10?1:0)} ملم</b></div><div><small>آخر مطر</small><b>${ago==null?'ما نزل':ago===0?'اليوم':ago===1?'أمس':'قبل '+ago+' يوم'}</b></div><div><small>صورة القمر</small><b>${ndviLabel()}</b></div></div>
    ${ndviBtn()}
    <p class="sub">الخضرة من صور القمر الصناعي MODIS (ناسا)، دقتها 250 م وتتحدث كل 8 أيام تقريباً. المطر من Open-Meteo (محسوب، مو رصد محطة).</p>`}
function brFy(){const F=BR.d.fy;if(!F)return brWait('fy');if(!F.length)return`<div class="empty">ما لقيت فياض أو رياض مسجّلة في الخريطة المفتوحة لحد 100 كم ${brSpot()[1]}.</div>`+ndviBtn();
  return`<p class="sub">أقرب ${F.length} روضة وفيضة لحد 100 كم ${brSpot()[1]}، مرتّبة بالأقرب. اضغط وحدة عشان أوديك لها على الخريطة مع طبقة الربيع.</p>
    <div class="ajd">${F.map((f,i)=>{const g=f.r30==null?['—','']:f.r30>=25?['مطر زين','good']:f.r30>=8?['مطر خفيف','mid']:['ناشفة غالباً','dry'];
      return`<button class="ajr fyr" data-fy="${i}"><b>${esc(f.n)}</b><span>${esc(fmtD(f.d))} · ${bearing(brSpot()[0],f.ll)}</span><span class="fyg ${g[1]}">${f.r30!=null?'💧 '+f.r30.toFixed(f.r30<10?1:0)+' ملم بالشهر · ':''}${g[0]}</span></button>`}).join('')}</div>
    <p class="sub">الأسماء من OpenStreetMap، والمطر من Open-Meteo. «مطر زين» يعني نزل عليها 25 ملم أو أكثر بآخر 30 يوم، وهذا تقدير مو تأكيد اخضرار. الطبقة الخضراء هي اللي تأكد.</p>`}
function brFq(){const R=BR.d.fq;if(!R)return brWait('fq');const st=wasmStart().getTime();
  const rows=FQ.map((x,i)=>{const r=R[i];if(!r)return null;const s=rainSum(r,0);let c=0,hit=null;for(const[t,v]of r){c+=v;if(c>=10&&!hit)hit=t}return{...x,i,s,hit}}).filter(Boolean).sort((a,b)=>b.s-a.s);
  const mx=Math.max(20,...rows.map(r=>r.s)),fd=t=>new Date(t).toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'long'});
  return`<p class="sub">ترتيب مناطق الفقع حسب مطر الوسم من ${fd(st)}. الفقع يحتاج مطر الوسم، ويطلع عادةً بعد شهرين لثلاثة من أول مطرة زينة.</p>
    <div class="ajd">${rows.map((r,k)=>{const lv=r.s>=50?['مطر ممتاز','good']:r.s>=30?['مطر جيد','good']:r.s>=15?['مطر متوسط','mid']:['مطر ضعيف','dry'];
      return`<button class="ajr fqr" data-fq="${r.i}"><b>${k+1}. ${esc(r.n)}</b><span class="fyg ${lv[1]}">${lv[0]}</span><span class="fqbar"><u style="width:${Math.min(100,r.s/mx*100)}%"></u></span>
        <span>${esc(r.r)} · ${r.s.toFixed(0)} ملم${myPos?' · '+esc(fmtD(hav(myPos,r.ll))):''}</span><span>${!r.hit?'⏳ ما نزل مطر كافي للحين':Date.now()>r.hit+80*864e5?'📅 وقته عدّى ('+fd(r.hit+60*864e5)+' – '+fd(r.hit+80*864e5)+')':Date.now()>=r.hit+60*864e5?'📅 وقته الحين تقريباً (لين '+fd(r.hit+80*864e5)+')':'📅 يُتوقع يطلع تقريباً: '+fd(r.hit+60*864e5)+' – '+fd(r.hit+80*864e5)}</span></button>`}).join('')}</div>
    <p class="sub"><b>تقديري:</b> محسوب من نماذج المطر (Open-Meteo) لنقطة وسط كل منطقة، مو من محطات رصد ولا من ناس شافوه. أكّد من طبقة الربيع وأهل المنطقة.</p>`}
function brTools(){const C=BS.camp,ck=C&&C.chk;return`<div class="qgrid">
      <button class="qa t-amber" id="brCamp"><span class="qi">⛺</span><b>مخيمي</b><small>${C?(ck?esc(ck.msg||'تم الفحص'):'محفوظ'):'احفظه وافحص السيول'}</small></button>
      <button class="qa t-teal" id="brBack"><span class="qi">${ico('home')}</span><b>الرجوع الآمن</b><small>${track.on?'يتسجّل الحين':track.pts.length>1?'مشيت '+esc(fmtD(trackLen())):'سجّل مسارك'}</small></button>
      <button class="qa t-blue" id="brOff"><span class="qi">${ico('layers')}</span><b>خرائط بدون نت</b><small>${offAreas.length?offAreas.length+' منطقة محفوظة':'للبر بدون تغطية'}</small></button>
      <button class="qa t-teal" id="brRuler"><span class="qi">${ico('ruler')}</span><b>المسطرة</b><small>قيس مسافة واتجاه</small></button>
    </div>${ndviBtn()}`}
function trkStats(){const P=track.pts;if(P.length<2)return'';const t0=P[0][2],t1=P[P.length-1][2],dur=t0&&t1?Math.max(0,t1-t0):0,d=trackLen(),v=dur>60000?d/(dur/3600000)/1000:0;
  const hm=ms=>{const m=Math.round(ms/60000);return m<60?m+' د':Math.floor(m/60)+' س '+(m%60)+' د'};
  return`<div class="tstat"><div><small>المسافة</small><b>${esc(fmtD(d))}</b></div><div><small>المدة</small><b>${dur?hm(dur):'—'}</b></div><div><small>متوسط السرعة</small><b>${v?v.toFixed(v<10?1:0)+' كم/س':'—'}</b></div><div><small>النقاط</small><b>${P.length}</b></div></div>`}
function saveTrackToList(name){if(track.pts.length<2)return toast('ما فيه مسار مسجّل للحين');const d=new Date(),a=loadR();
  a.unshift({id:String(Date.now()),kind:'track',name:name||('مساري '+d.toLocaleDateString('ar-SA-u-nu-latn')),pts:thin(track.pts.map(p=>[p[0],p[1]]),500),dist:trackLen(),date:d.toLocaleDateString('ar-SA-u-nu-latn')});
  if(storeR(a))toast('حفظت المسار في «محفوظاتي»')}
function showSavedTrack(r){if(shownTrack)map.removeLayer(shownTrack);
  shownTrack=L.layerGroup([L.polyline(r.pts,{color:'#8b5cf6',weight:6,opacity:.85,lineCap:'round'}),L.marker(r.pts[0],{icon:homeIcon()})]).addTo(map);
  map.fitBounds(L.latLngBounds(r.pts).pad(.25));toast('عرضت «'+r.name+'» على الخريطة')}

// ================= المشاركة =================
const code=()=>'RM1:'+btoa(unescape(encodeURIComponent(JSON.stringify({n:mname,m:mode,p:pts.map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)])}))));
function gmaps(p){const f=x=>x[0].toFixed(5)+','+x[1].toFixed(5);const mid=p.slice(1,-1).slice(0,9).map(f).join('|');return'https://www.google.com/maps/dir/?api=1&origin='+f(p[0])+'&destination='+f(p[p.length-1])+(mid?'&waypoints='+encodeURIComponent(mid):'')+'&travelmode='+(mode==='car'||mode==='bar'?'driving':'walking')}
const routeMsg=()=>{const d=cur.dist||cur.line;return`«${mname||'مشوار'}»\n${mnote?'📝 '+mnote+'\n':''}المسافة: ${fmtD(d)} · تقريباً ${mode==='car'?fmtT(cur.dur||d/13.9)+' بالسيارة':mode==='bar'?(cur.dur?fmtT(cur.dur):'—')+' بالسيارة (طريق بري)':fmtT(d/WALK)+' مشي'}\n\nافتح اتجاهات تقريبية في خرائط Google (قد تختلف عن المسار المختار وتتضمن حتى 9 نقاط مرور):\n${gmaps(pts)}\n\nرمز المسار لرفيق المشوار:\n${pts.length<=RafiqData.LIMIT.route?code():'المسار كبير؛ شارك ملف GPX من خيارات المسار بدلاً من الرمز.'}`};
async function copy(t){try{await navigator.clipboard.writeText(t);toast('تم النسخ')}catch(e){prompt2(t)}}
function prompt2(t){const ta=document.createElement('textarea');ta.className='in';ta.value=t;ta.readOnly=true;$('cv').prepend(ta);ta.select();toast('انسخ النص من الخانة')}
// ===== إضافة التطبيق للشاشة الرئيسية =====
// أندرويد (كروم وسامسونج): زر تثبيت مباشر. آيفون: ما تسمح Apple بالتثبيت التلقائي، فنعرض الخطوات بوضوح.
let bip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;if(view==='home')render()});
addEventListener('appinstalled',()=>{bip=null;$('instModal').hidden=true;LS.set('rafiq.instx','1');toast('✅ انضاف رفيق المشوار لشاشتك')});
const UA=navigator.userAgent,isIOS=/iPhone|iPad|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),isAndroid=/Android/.test(UA);
const inApp=/FBAN|FBAV|Instagram|Snapchat|Line\/|Twitter|TikTok|GSA\//.test(UA),iosOther=isIOS&&/CriOS|FxiOS|EdgiOS|OPiOS/.test(UA);
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const SH_IC='<svg viewBox="0 0 24 24" class="ii"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/></svg>',ADD_IC='<svg viewBox="0 0 24 24" class="ii"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
function openInstall(){if(isStandalone())return toast('التطبيق مضاف لشاشتك أصلاً 👍');const b=$('instBody'),go=$('instGo');go.hidden=true;
  if(bip){b.innerHTML='<p class="insts">اضغط الزر وبيطلع لك طلب «تثبيت التطبيق»، وافق عليه وبتلقى الأيقونة في شاشتك.</p>';go.hidden=false;go.textContent='📲 أضف التطبيق الحين';
    go.onclick=async()=>{const e=bip;bip=null;e.prompt();const r=await e.userChoice.catch(()=>({}));if(r.outcome==='accepted'){$('instModal').hidden=true;LS.set('rafiq.instx','1')}}}
  else if(isIOS&&(inApp||iosOther))b.innerHTML=`<ol class="instl"><li><span class="n">1</span><span>افتح الرابط في <b>Safari</b>: اضغط <b>⋯</b> أو أيقونة البوصلة واختر «فتح في Safari».</span></li><li><span class="n">2</span><span>في Safari اضغط زر المشاركة ${SH_IC}</span></li><li><span class="n">3</span><span>اختر «إضافة إلى الشاشة الرئيسية» ${ADD_IC} ثم «إضافة».</span></li></ol>`;
  else if(isIOS)b.innerHTML=`<ol class="instl"><li><span class="n">1</span><span>اضغط زر المشاركة ${SH_IC} تحت الشاشة. إذا ما شفته اضغط <b>⋯</b> ثم «مشاركة».</span></li><li><span class="n">2</span><span>انزل شوي واختر «إضافة إلى الشاشة الرئيسية» ${ADD_IC}</span></li><li><span class="n">3</span><span>خلّ «فتح كتطبيق ويب» مفعّل، واضغط «إضافة». خلاص!</span></li></ol><p class="insts">إذا فتحت الرابط من الواتساب وما لقيت الخيار، اضغط أيقونة البوصلة عشان يفتح في Safari أول.</p>`;
  else if(isAndroid)b.innerHTML=`<ol class="instl"><li><span class="n">1</span><span>اضغط القائمة <b>⋮</b> فوق في المتصفح. إذا فتحته من الواتساب، اختر «فتح في Chrome» أول.</span></li><li><span class="n">2</span><span>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ${ADD_IC}</span></li><li><span class="n">3</span><span>وافق، وبتلقى الأيقونة في شاشتك.</span></li></ol>`;
  else b.innerHTML='<p class="insts">افتح الرابط من جوالك عشان تضيفه لشاشتك. وفي الكمبيوتر تقدر تثبّته من أيقونة ⊕ في شريط عنوان المتصفح.</p>';
  $('instModal').hidden=false}
$('instX').onclick=()=>{$('instModal').hidden=true};$('instModal').onclick=e=>{if(e.target.id==='instModal')$('instModal').hidden=true};
// الرابط المختصر rafiqalmishwar.com/i يفتح التطبيق ويعرض خطوات الإضافة مباشرة
if(/^#install$/.test(location.hash)||/[?&]install\b/.test(location.search)){try{history.replaceState(null,'',location.pathname)}catch(e){}setTimeout(openInstall,900)}
// مشاركة رابط التطبيق مع رسالة جاهزة (واتساب والقروبات)
const APP_URL=location.origin+'/i/';
const APP_MSG='جرّب «رفيق المشوار»: الطرق والزحمة والطقس وكاميرات ساهر، ورحلات البر مع الربع، كله في تطبيق واحد ومجاني. افتح الرابط ويضيفه لشاشة جوالك بضغطتين 👇';
async function shareApp(){if(navigator.share){try{await navigator.share({title:'رفيق المشوار',text:APP_MSG,url:APP_URL});return}catch(e){if(e.name==='AbortError')return}}
  copy(APP_MSG+'\n'+APP_URL);toast('نسخت رابط التطبيق مع رسالة جاهزة، الصقها في القروب')}
async function shareText(title,t){if(navigator.share){try{await navigator.share({title,text:t});return true}catch(e){if(e.name==='AbortError')return false}}copy(t);return true}
function openWhatsApp(text){if(isPhone)location.href='whatsapp://send?text='+encodeURIComponent(text);else{const w=window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener');if(!w)copy(text)}}
function importCode(s,{hash=false}={}){const result=hash?RafiqData.routeHash(s):RafiqData.routeCode(s);
  if(!result.ok){toast(result.error==='size'?'رمز المسار كبير جداً':result.error==='route'?'المسار غير صالح: تحقق من الإحداثيات وعدد النقاط':'رمز المسار غير صحيح');return false}
  if(drv.on){toast('أوقف وضع القيادة قبل فتح مسار جديد');return false}
  if(pts.length&&!confirm('فتح هذا المسار يستبدل المسار الحالي. احفظ مسارك أولاً إن كنت تحتاجه. هل تتابع؟'))return false;
  const r=result.route;pts=r.points;mname=r.name;mnote='';LS.del('rafiq.mnote');ends={a:null,b:null};pendB=null;wantSel=0;mode=r.mode;
  setView('measure',false);setMode(r.mode);map.fitBounds(L.latLngBounds(pts).pad(.3));toast('فتحت المسار «'+r.name+'»');return true}
