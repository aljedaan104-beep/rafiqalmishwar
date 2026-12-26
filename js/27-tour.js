// رفيق المشوار: جولة تعريفية بالصوت — التطبيق يشتغل لحاله قدامك: إصبع يضغط، أوامر تنكتب، وشرح مكتوب ومنطوق. توقفها وتكمل بيدك أي وقت
const TR={on:false,i:0,play:true,mute:false,tok:0,save:null};
const trW=ms=>new Promise(r=>setTimeout(r,ms));
const trEl=s=>{const e=typeof s==='function'?s():document.querySelector(s);return e&&e.getClientRects().length?e:null};
async function trType(t){const q=$('q');q.focus();q.value='';for(const ch of t){q.value+=ch;q.dispatchEvent(new Event('input'));await trW(110)}q.blur();const f=$('fSearch');f.dataset.noai='1';f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}))}
const trCenter=()=>{try{return myPos||[map.getCenter().lat,map.getCenter().lng]}catch(e){return[24.7136,46.6753]}};
const trClick=s=>{const e=trEl(s);if(e)e.click()};
const TSTEPS=[
 {say:'أهلاً بك في جولة رفيق المشوار. سأستخدم التطبيق أمامك خطوةً بخطوة. ويمكنك الإيقاف في أي وقت.',act:()=>{setView('home');TR.save.c=trCenter();map.setView(TR.save.c,14,{animate:false})}},
 {say:'هنا حالة الطقس في موقعك الآن. وبجانبها وقت الصلاة القادمة.',to:'#mWx'},
 {say:'وهذه الساعة الذهبية، فيها بوصلة واتجاه القبلة. يمكنك تكبيرها وسحبها إلى أي مكان.',to:'#lux',tap:false},
 {say:'يمكنك أن تسأل رفيق بالكتابة أو بالصوت. سأكتب الآن: أقرب محطة.',to:'#q',tap:false,act:()=>trType('أقرب محطة'),after:2500},
 {say:'في صفحة الأماكن تجد أقرب الماء والوقود والصيانة والمطاعم والصيدليات. ولكل مكان زر توجّه.',pre:()=>{$('res').hidden=true;try{askMode(false)}catch(e){}},to:'#tabs [data-tab="plc"]'},
 {say:'ويمكنك اختيار التصنيف الذي تريده، مثل المطاعم والمقاهي.',to:'[data-f="food"]',after:1500},
 {say:'وعندما تقرّب الخريطة، تظهر المحلات بأسمائها. اضغط أي محل، لتظهر بطاقته والمسافة إليه.',pre:async()=>{setView('home');map.setView(TR.save.c,17,{animate:false});for(let k=0;k<12&&!document.querySelector('.shmk');k++)await trW(250);await trW(500)},to:()=>{const cx=innerWidth/2,cy=innerHeight*.48;let best=null,bd=1e9;for(const e of document.querySelectorAll('.shmk i')){const r=e.getBoundingClientRect();if(r.top<innerHeight*.25||r.bottom>innerHeight*.7)continue;const d=Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy);if(d<bd){bd=d;best=e}}return best&&best.parentElement}},
 {say:'في صفحة الأجواء: الحرارة والرياح والغبار. وتوقعات الأيام القادمة، وأماكن المطر حولك.',pre:()=>{const k=$('qkInfo');if(k)k.hidden=true},to:'#tabs [data-tab="wx"]',after:1500},
 {say:'وفي صفحة البر: حالة الربيع من صور الأقمار الصناعية. وأقرب الفياض، ومؤشر الفقع.',to:'#tabs [data-tab="barr"]',after:1500},
 {say:'ومن زر الطبقات تغيّر شكل الخريطة. وتضيف طبقات مثل الزلازل والبراكين.',pre:()=>{setView('home');map.setView(TR.save.c,13,{animate:false})},to:'#fLay'},
 {say:'هذه آخر الزلازل في المنطقة، والبراكين في المملكة. وينبهك التطبيق إذا وقع زلزال قوي بالقرب منك.',pre:()=>{$('lay').hidden=true;OV.quake=true;OV.volc=true;ovApply();map.setView([24.5,43],5,{animate:false})},after:2500},
 {say:'اضغط وقت الصلاة، لتظهر لك الأوقات كاملة. ومعها منبه للصلاة، أو لأي موعد.',pre:()=>{OV.quake=TR.save.quake;OV.volc=TR.save.volc;ovApply();map.setView(TR.save.c,14,{animate:false})},to:'#mPr',after:1500},
 {say:'في الشريط أسفل الخريطة يمكنك تخطيط طريقك، وفتح الرحلة الجماعية، أو حفظ الخرائط قبل الطلعة.',pre:()=>setView('home'),to:'#tabs [data-quick="route"]',tap:false,after:900},
 {say:'ومن هذه القائمة تفتح أدوات المشوار ومجموعتك والإعدادات.',to:'#hamb',after:900},
 {say:'في مجموعتي تضيف أصدقاءك مرة واحدة، ثم تدعوهم لأي رحلة بضغطة. وفي الرحلة ترون مواقع بعضكم، وتتحدثون باللاسلكي.',pre:()=>$('hGrp')?.scrollIntoView({block:'center'}),to:'#hGrp'},
 {say:'من زر الطبقات افتح أدوات الخريطة، ثم اختر القيادة لعرض سرعتك واستقبال أوامرك بالصوت.',pre:()=>setView('home'),to:'#fLay',after:1500},
 {say:'انتهت الجولة. التطبيق الآن بين يديك. وتجد الجولة في القائمة متى شئت.',pre:()=>{try{if(drv.on)stopDrive()}catch(e){}setView('home');map.setView(TR.save.c,14,{animate:false})}}
];
function trUI(){if($('tourBar'))return;const f=document.createElement('div');f.id='tourF';f.hidden=true;document.body.appendChild(f);
  const b=document.createElement('div');b.id='tourBar';b.setAttribute('role','dialog');b.setAttribute('aria-label','جولة تعريفية');
  b.innerHTML=`<div class="tbh"><span id="tourN"></span><input type="range" id="tourVr" min="0" max="100" step="5" aria-label="مستوى الصوت"><button type="button" id="tourMute" aria-label="كتم الصوت">🔊</button><button type="button" id="tourX" aria-label="إغلاق الجولة">✕</button></div>
  <p id="tourT" aria-live="polite"></p><div class="tbc"><button type="button" id="tourPrev">‹ رجوع</button><button type="button" id="tourPlay" class="pri">⏸ إيقاف</button><button type="button" id="tourNext">التالي ›</button></div>`;
  document.body.appendChild(b);
  $('tourX').onclick=trEnd;const tv=$('tourVr');tv.value=Math.round(VOL*100);tv.style.setProperty('--p',tv.value+'%');tv.addEventListener('input',()=>{tv.style.setProperty('--p',tv.value+'%');if(+tv.value>0)volSet(tv.value/100,true)});tv.addEventListener('change',()=>{if(+tv.value===0){TR.mute=true;$('tourMute').textContent='🔇';try{speechSynthesis.cancel()}catch(e){}}else{if(TR.mute){TR.mute=false;$('tourMute').textContent='🔊'}volSet(tv.value/100)}});$('tourMute').onclick=()=>{TR.mute=!TR.mute;$('tourMute').textContent=TR.mute?'🔇':'🔊';$('tourMute').setAttribute('aria-label',TR.mute?'شغّل الصوت':'كتم الصوت');if(TR.mute)try{speechSynthesis.cancel()}catch(e){}};
  $('tourPlay').onclick=()=>{TR.play?trPause():(TR.play=true,trPaint(),trGo(TR.i+1))};$('tourNext').onclick=()=>trGo(TR.i+1);$('tourPrev').onclick=()=>trGo(Math.max(0,TR.i-1));
  // لمسة منك على التطبيق = توقف الجولة وتكمل بيدك
  document.addEventListener('pointerdown',e=>{if(TR.on&&TR.play&&e.isTrusted&&!e.target.closest('#tourBar,#tourStart'))trPause(true)},true)}
function trPaint(){$('tourPlay').textContent=TR.play?'⏸ إيقاف':'▶ كمّل';$('tourN').textContent=`جولة رفيق · ${TR.i+1} من ${TSTEPS.length}`;$('tourPrev').disabled=TR.i===0}
function trPause(byUser){TR.play=false;TR.tok++;try{speechSynthesis.cancel()}catch(e){}$('tourF').hidden=true;trPaint();if(byUser)toast('وقفت الجولة. كمّل بيدك، أو اضغط «كمّل»',3500)}
function trPos(el){const b=$('tourBar'),r=el?el.getBoundingClientRect():null;b.classList.toggle('low',!!(r&&r.top<innerHeight*.45))}
async function trFinger(el,tap){const f=$('tourF'),r=el.getBoundingClientRect();f.hidden=false;f.classList.remove('tap');f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top+r.height/2)+'px';await trW(650);if(tap!==false){f.classList.add('tap');await trW(260)}}
function trSay(t,tok){return new Promise(res=>{const lim=Math.max(4500,t.length*110)+3000;let done=false;const fin=()=>{if(!done){done=true;res()}};setTimeout(fin,TR.mute?Math.max(3200,t.length*65):lim);
  if(TR.mute||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const parts=t.split(/(?<=[.:؟!])\s+/).filter(Boolean);const say=k=>{if(tok!==TR.tok||TR.mute)return fin();if(k>=parts.length)return fin();const u=spUtt(parts[k],()=>say(k+1));u.rate=.92;speechSynthesis.speak(u)};say(0)}catch(e){fin()}})}
async function trGo(i){if(!TR.on)return;{const li=$('luxInfo');if(li&&!li.hidden&&window.luxInfoClose)luxInfoClose();else if(li)li.hidden=true}if(i>=TSTEPS.length)return trEnd();const tok=++TR.tok;TR.i=i;trPaint();try{speechSynthesis.cancel()}catch(e){}$('tourF').hidden=true;
  const S=TSTEPS[i];$('tourT').textContent=S.say;try{if(S.pre)await S.pre()}catch(e){}if(tok!==TR.tok)return;
  await trW(250);const el=S.to?trEl(S.to):null;trPos(el);
  const talk=trSay(S.say,tok);
  try{if(el){await trFinger(el,S.tap);if(tok!==TR.tok)return;if(S.tap!==false){const f=$('tourF').getBoundingClientRect();let t=el.isConnected?el:null;if(!t){f;const fx=f.left+f.width/2,fy=f.top+f.height/2;$('tourF').hidden=true;const u=document.elementFromPoint(fx,fy);$('tourF').hidden=false;t=u&&(u.closest('.shmk,button,[role=button]')||u)}t&&t.click()}}if(S.act)await S.act()}catch(e){}
  await Promise.all([talk,trW(S.after||800)]);if(tok!==TR.tok||!TR.play)return;await trW(350);if(tok===TR.tok&&TR.play)trGo(i+1)}
function trStart(){if(TR.on)return;trUI();const s=$('tourStart');if(s)s.remove();try{hmOpen(false)}catch(e){}
  TR.on=true;TR.play=true;TR.save={quake:!!OV.quake,volc:!!OV.volc,c:null};document.body.classList.add('touring');$('tourBar').hidden=false;use&&use('tour');trGo(0)}
function trEnd(){if(!TR.on)return;TR.on=false;TR.tok++;try{speechSynthesis.cancel()}catch(e){}$('tourF').hidden=true;$('tourBar').hidden=true;document.body.classList.remove('touring');
  try{if(drv.on)stopDrive()}catch(e){}if(TR.save){OV.quake=TR.save.quake;OV.volc=TR.save.volc;try{ovApply()}catch(e){}}$('lay').hidden=true;const k=$('qkInfo');if(k)k.hidden=true;$('res').hidden=true;try{hmOpen(false)}catch(e){}setView('home')}
// بطاقة البداية: ضغطة منك تشغّل الصوت (الجوال ما يسمح بالصوت بدون ضغطة)
function trOffer(){if(TR.on||$('tourStart'))return;const c=document.createElement('div');c.id='tourStart';c.setAttribute('role','dialog');c.setAttribute('aria-label','جولة تعريفية');
  c.innerHTML=`<div class="tsc"><div class="tsi">🎬</div><b>جولة على رفيق المشوار</b><p>دقيقتين: التطبيق يشتغل قدامك لحاله، ويشرح لك بالصوت كل ميزة. توقفها وتكمل بيدك أي وقت.</p><button type="button" class="btn pri" id="tourGo">▶ ابدأ الجولة</button><button type="button" class="btn ghost" id="tourLater">لاحقاً</button></div>`;
  document.body.appendChild(c);$('tourGo').onclick=()=>{try{speechSynthesis.speak(new SpeechSynthesisUtterance(' '))}catch(e){}trStart()};$('tourLater').onclick=()=>c.remove()}
window.trOffer=trOffer;window.trStart=trStart;window.trEnd=trEnd;
if(/^#(tour|%D8%AC%D9%88%D9%84%D8%A9|جولة)$/i.test(location.hash))setTimeout(trOffer,1500);
