// رفيق المشوار: جولة تعريفية بالصوت — التطبيق يشتغل لحاله قدامك: إصبع يضغط، أوامر تنكتب، وشرح مكتوب ومنطوق. توقفها وتكمل بيدك أي وقت
const TR={on:false,i:0,play:true,mute:false,tok:0,save:null};
const trW=ms=>new Promise(r=>setTimeout(r,ms));
const trEl=s=>{const e=typeof s==='function'?s():document.querySelector(s);return e&&e.getClientRects().length?e:null};
async function trType(t){const q=$('q');q.focus();q.value='';for(const ch of t){q.value+=ch;q.dispatchEvent(new Event('input'));await trW(110)}q.blur();const f=$('fSearch');f.dataset.noai='1';f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}))}
const trCenter=()=>{try{return myPos||[map.getCenter().lat,map.getCenter().lng]}catch(e){return[24.7136,46.6753]}};
const trClick=s=>{const e=trEl(s);if(e)e.click()};
const TSTEPS=[
 {say:'هلا والله! هذي جولة سريعة على رفيق المشوار. اترك الجوال عليّ، وإذا حبيت توقف اضغط إيقاف وكمّل بيدك.',act:()=>{setView('home');TR.save.c=trCenter();map.setView(TR.save.c,14,{animate:false})}},
 {say:'هنا الطقس عند مكانك الحين، وجنبه وقت الصلاة الجاية.',to:'#mWx'},
 {say:'والساعة الذهبية فيها بوصلة واتجاه القبلة، وتقدر تكبّرها وتصغّرها وتسحبها لأي مكان.',to:'#lux',tap:false},
 {say:'تقدر تسأل رفيق بالكتابة أو بالمايك. خلني أكتب: أقرب محطة.',to:'#q',tap:false,act:()=>trType('أقرب محطة'),after:2500},
 {say:'في الأماكن تلقى أقرب ماء ووقود وصيانة ومطاعم وصيدليات وبنوك، وكل مكان له زر توجّه يوديك له.',pre:()=>{$('res').hidden=true;try{askMode(false)}catch(e){}},to:'#tabs [data-tab="plc"]'},
 {say:'وتختار التصنيف اللي تبيه، مثلاً المطاعم والمقاهي.',to:'[data-f="food"]',after:1500},
 {say:'وإذا قرّبت الخريطة تطلع المحلات بأسمائها. اضغط أي محل، وتطلع لك بطاقته وكم يبعد عنك.',pre:async()=>{setView('home');map.setView(TR.save.c,17,{animate:false});for(let k=0;k<12&&!document.querySelector('.shmk');k++)await trW(250);await trW(500)},to:()=>{const cx=innerWidth/2,cy=innerHeight*.48;let best=null,bd=1e9;for(const e of document.querySelectorAll('.shmk i')){const r=e.getBoundingClientRect();if(r.top<innerHeight*.25||r.bottom>innerHeight*.7)continue;const d=Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy);if(d<bd){bd=d;best=e}}return best&&best.parentElement}},
 {say:'الأجواء: الحرارة والرياح والغبار، وتوقعات الأيام الجاية، ووين بيجي المطر حولك.',pre:()=>{const k=$('qkInfo');if(k)k.hidden=true},to:'#tabs [data-tab="wx"]',after:1500},
 {say:'والبر: حالة الربيع حولك من صور القمر الصناعي، وأقرب الفياض، ومؤشر الفقع.',to:'#tabs [data-tab="barr"]',after:1500},
 {say:'من زر الطبقات تغيّر شكل الخريطة، وتضيف عليها طبقات مثل الزلازل والبراكين.',pre:()=>{setView('home');map.setView(TR.save.c,13,{animate:false})},to:'#fLay'},
 {say:'هذي آخر الزلازل حول المنطقة، والبراكين في المملكة، والتطبيق ينبهك إذا صار زلزال قوي قريب منك.',pre:()=>{$('lay').hidden=true;OV.quake=true;OV.volc=true;ovApply();map.setView([24.5,43],5,{animate:false})},after:2500},
 {say:'واضغط وقت الصلاة، وتطلع لك الأوقات كاملة حسب موقعك، ومعها منبه للصلاة ولأي موعد تبيه.',pre:()=>{OV.quake=TR.save.quake;OV.volc=TR.save.volc;ovApply();map.setView(TR.save.c,14,{animate:false})},to:'#mPr',after:1500},
 {say:'ومن القائمة تبدأ طلعة مع الربع، وتفتح مجموعتك والإعدادات.',pre:()=>setView('home'),to:'#hamb',after:900},
 {say:'في مجموعتي تضيف ربعك مرة وحدة، وتدعوهم لأي طلعة بضغطة. وفي الطلعة تشوفون مواقع بعض، وتتكلمون باللاسلكي، وترسلون فيديو قصير.',to:'#hGrp'},
 {say:'ووضع القيادة يعرض سرعتك، وينبهك على كاميرات ساهر، وتعطيه أوامر بالصوت.',pre:()=>setView('home'),to:'#fDrive',after:1500},
 {say:'خلصنا! التطبيق الحين بين يديك. والجولة تلقاها في القائمة متى ما بغيتها.',pre:()=>{try{if(drv.on)stopDrive()}catch(e){}setView('home');map.setView(TR.save.c,14,{animate:false})}}
];
function trUI(){if($('tourBar'))return;const f=document.createElement('div');f.id='tourF';f.hidden=true;document.body.appendChild(f);
  const b=document.createElement('div');b.id='tourBar';b.setAttribute('role','dialog');b.setAttribute('aria-label','جولة تعريفية');
  b.innerHTML=`<div class="tbh"><span id="tourN"></span><button type="button" id="tourMute" aria-label="كتم الصوت">🔊</button><button type="button" id="tourX" aria-label="إغلاق الجولة">✕</button></div>
  <p id="tourT" aria-live="polite"></p><div class="tbc"><button type="button" id="tourPrev">‹ رجوع</button><button type="button" id="tourPlay" class="pri">⏸ إيقاف</button><button type="button" id="tourNext">التالي ›</button></div>`;
  document.body.appendChild(b);
  $('tourX').onclick=trEnd;$('tourMute').onclick=()=>{TR.mute=!TR.mute;$('tourMute').textContent=TR.mute?'🔇':'🔊';$('tourMute').setAttribute('aria-label',TR.mute?'شغّل الصوت':'كتم الصوت');if(TR.mute)try{speechSynthesis.cancel()}catch(e){}};
  $('tourPlay').onclick=()=>{TR.play?trPause():(TR.play=true,trPaint(),trGo(TR.i+1))};$('tourNext').onclick=()=>trGo(TR.i+1);$('tourPrev').onclick=()=>trGo(Math.max(0,TR.i-1));
  // لمسة منك على التطبيق = توقف الجولة وتكمل بيدك
  document.addEventListener('pointerdown',e=>{if(TR.on&&TR.play&&e.isTrusted&&!e.target.closest('#tourBar,#tourStart'))trPause(true)},true)}
function trPaint(){$('tourPlay').textContent=TR.play?'⏸ إيقاف':'▶ كمّل';$('tourN').textContent=`جولة رفيق · ${TR.i+1} من ${TSTEPS.length}`;$('tourPrev').disabled=TR.i===0}
function trPause(byUser){TR.play=false;TR.tok++;try{speechSynthesis.cancel()}catch(e){}$('tourF').hidden=true;trPaint();if(byUser)toast('وقفت الجولة. كمّل بيدك، أو اضغط «كمّل»',3500)}
function trPos(el){const b=$('tourBar'),r=el?el.getBoundingClientRect():null;b.classList.toggle('low',!!(r&&r.top<innerHeight*.45))}
async function trFinger(el,tap){const f=$('tourF'),r=el.getBoundingClientRect();f.hidden=false;f.classList.remove('tap');f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top+r.height/2)+'px';await trW(650);if(tap!==false){f.classList.add('tap');await trW(260)}}
function trSay(t,tok){return new Promise(res=>{const lim=Math.max(4000,t.length*95)+2500;let done=false;const fin=()=>{if(!done){done=true;res()}};setTimeout(fin,TR.mute?Math.max(3200,t.length*65):lim);
  if(TR.mute||!('speechSynthesis' in window))return;try{const s=SPG;speechSynthesis.cancel();const u=spUtt(t,fin);u.rate=1;speechSynthesis.speak(u)}catch(e){fin()}})}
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
