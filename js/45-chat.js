// رفيق المشوار: دردشة مجموعتي المؤقتة (35.2)
// جلسة يفتحها صاحب المجموعة، ويدخلها ربعه بالرابط أو بالإشعار.
// الرسائل مشفّرة من جوال لجوال (AES-GCM بمفتاح في الرابط بس) وتمر على خدمة الاتصال بدون حفظ (retain:false).
// ما تنحفظ في أي مكان: لا في الخادم ولا في الجوال. اللي يدخل متأخر ما يشوف اللي قبله، واللي جواله مسكّر تفوته.
// لما يطلع آخر واحد ما يبقى منها شي.
(()=>{
'use strict';
const $i=id=>document.getElementById(id);
const CH={on:false,sid:'',ks:'',key:null,owner:'',oname:'',clis:[],msgs:[],seen:new Set(),peers:new Map(),kicked:new Set(),hb:0,rec:null};
window.rfChat=CH;
const MAXV=45,VBR=24000;
const root=()=>RafiqConfig.topicRoot+'/k1/'+CH.sid;
const esc2=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=()=>location.origin+location.pathname+'#k='+CH.sid+'.'+CH.ks+'.'+CH.owner+'.'+b64u(te.encode((CH.oname||'').slice(0,24)));
const hhmm=t=>{try{return new Date(t).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})}catch(_){return''}};

// ---------- الاتصال: كل الخدمات مع بعض، وحذف المكرر برقم الرسالة ----------
async function connect(){if(!BROKERS.length)throw new Error('mqtt_disabled');
  if(!window.mqtt)await loadJS('https://cdn.jsdelivr.net/npm/mqtt@5.15.2/dist/mqtt.min.js');const M=window.mqtt.connect?window.mqtt:window.mqtt.default,sid=CH.sid;
  const ups=BROKERS.map(u=>new Promise(res=>{let c;try{c=M.connect(u,{clientId:'rafiqk_'+myId+'_'+rnd(4),clean:true,keepalive:30,reconnectPeriod:6000,connectTimeout:9000})}catch(_){return res(null)}
    CH.clis.push(c);const tm=setTimeout(()=>res(null),10000);
    c.on('connect',()=>{clearTimeout(tm);if(!CH.on||CH.sid!==sid){try{c.end(true)}catch(_){}return res(null)}c.subscribe(root()+'/#',{qos:0});hello();res(c)});
    c.on('message',(t,b)=>{if(CH.on&&CH.sid===sid)onMsg(t,String(b))});c.on('error',()=>{})}));
  const any=await Promise.race([Promise.all(ups).then(a=>a.some(Boolean)),new Promise(r=>{ups.forEach(p=>p.then(c=>{if(c)r(true)}))})]);
  if(!any)throw new Error('mqtt')}
async function send(kind,obj,qos){if(!CH.on||!CH.key)return false;const s=await aesE(CH.key,{...obj,u:myId,n:myName()||'رفيق',t:Date.now()});return pubAll(root()+'/'+kind,s,{qos:qos||0,retain:false})}
function pubAll(t,s,o){let ok=false;for(const c of CH.clis)if(c&&c.connected){try{c.publish(t,s,o);ok=true}catch(_){}}return ok}
// اللايف داخل الدردشة: نفس لايف الطلعة، بس يمر على قناة الدردشة
if(window.rfLiveReg)rfLiveReg({k:'chat',ok:()=>CH.on,dec:s=>aesD(CH.key,s),
  send:async(t,obj,retain)=>{if(!CH.on||!pubAll(root()+'/'+t,obj===null?'':await aesE(CH.key,obj),{qos:1,retain:retain!==false}))throw new Error('net')},
  clr:t=>{try{pubAll(root()+'/'+t,'',{qos:1,retain:true})}catch(_){}}});
const hello=()=>send('p',{k:'hi'});

async function onMsg(topic,str){const kind=topic.slice(root().length+1),seg=kind.split('/');
  if(/^l[vrgpc]$/.test(seg[0])){if(window.lvMsg&&seg.length<=2)lvMsg(seg[0],seg[1],str,'chat');return}
  if(!str||str.length>420000)return;let d;try{d=await aesD(CH.key,str)}catch(_){return}
  if(!d||typeof d.u!=='string'||d.u===myId&&kind!=='x')return;if(Math.abs(Date.now()-(+d.t||0))>600000)return;
  const n=String(d.n||'رفيق').slice(0,24);
  if(kind==='p'){if(CH.kicked.has(d.u))return;if(d.k==='bye'){CH.peers.delete(d.u)}else{const isNew=!CH.peers.has(d.u);CH.peers.set(d.u,{n,t:Date.now()});if(isNew&&d.k==='hi'){sys('👋 '+n+' دخل الدردشة');hello()}}paintTop();return}
  if(kind==='x'){if(d.u!==CH.owner)return;if(d.k==='kick'&&d.who){CH.kicked.add(d.who);CH.peers.delete(d.who);if(d.who===myId){leave(true);toast('🚫 '+(CH.oname||'صاحب المجموعة')+' طلّعك من الدردشة',6000);return}sys('🚫 '+String(d.wn||'').slice(0,24)+' انطلع من الدردشة');paintTop()}return}
  if(kind==='v'){vidGot(d,n);return}
  if(kind==='m'){if(CH.kicked.has(d.u)||!d.i||CH.seen.has(d.i))return;CH.seen.add(d.i);if(!CH.peers.has(d.u)){CH.peers.set(d.u,{n,t:Date.now()});paintTop()}
    const m={i:String(d.i).slice(0,16),u:d.u,n,t:+d.t,k:d.k==='voice'?'voice':'txt',x:String(d.x||'').slice(0,2000)};
    if(m.k==='voice'){if(typeof d.a!=='string'||!/^(audio\/(mp4|webm|ogg|aac|mpeg))/.test(String(d.mt||'')))return;m.a=d.a;m.mt=String(d.mt).split(';')[0];m.d=Math.min(MAXV,+d.d||0)}
    add(m);if(document.hidden||!open()){try{radioTone('rx')}catch(_){}}}}

// ---------- الواجهة ----------
const open=()=>{const o=$i('chO');return o&&!o.hidden};
function ui(){let o=$i('chO');if(o)return o;o=document.createElement('div');o.id='chO';o.className='cho';o.setAttribute('role','dialog');o.setAttribute('aria-label','دردشة المجموعة');o.hidden=true;
  o.innerHTML=`<div class="chw" id="chW" aria-hidden="true"></div>
  <div class="chh"><button class="ib" id="chX" aria-label="اطلع من الدردشة">✕</button><div class="chtt"><b id="chT">دردشة المجموعة</b><small id="chP"></small></div><button class="btn sm" id="chInv">🔗 ادعُ</button></div>
  <button class="chlive" id="chLive" type="button">🔴 افتح لايف للمجموعة (20 دقيقة)</button>
  <div class="chnote">💬 مؤقتة: ما تنحفظ في أي مكان، وتنمسح لما يطلع آخر واحد</div>
  <div class="chl" id="chL" aria-live="polite"></div>
  <div class="chtrip" id="chTrip" hidden><button class="btn sm" id="chSendTrip">📍 أرسل رابط طلعتي</button></div>
  <div class="chb"><button class="ib chvid" id="chVid" aria-label="صوّر فيديو قصير">🎥</button><button class="ib chmic" id="chMic" aria-label="اضغط وسجّل رسالة صوتية">🎙️</button><textarea id="chIn" rows="1" maxlength="2000" placeholder="اكتب رسالة…" aria-label="الرسالة"></textarea><button class="btn pri" id="chGo" aria-label="أرسل">إرسال</button></div>`;
  document.body.appendChild(o);
  $i('chX').onclick=()=>{if(confirm('تطلع من الدردشة؟ الرسائل تنمسح من جوالك، وإذا كنت آخر واحد تنتهي الدردشة'))leave()};
  $i('chInv').onclick=()=>shareText('دردشة رفيق','💬 '+(myName()||'ربعك')+' يدعوك لدردشة مؤقتة في «رفيق المشوار» (تنمسح لما يطلع آخر واحد):\n'+link());
  const go=async()=>{const t=$i('chIn').value.trim();if(!t)return;$i('chIn').value='';const m={i:rnd(12),u:myId,n:myName()||'رفيق',t:Date.now(),k:'txt',x:t.slice(0,2000)};CH.seen.add(m.i);add(m);
    if(!await send('m',{i:m.i,k:'txt',x:m.x}))toast('ما انرسلت، تأكد من الاتصال')};
  $i('chGo').onclick=go;$i('chIn').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go()}};
  $i('chSendTrip').onclick=async()=>{if(!live.joined||!live.owner)return;const u=window.inviteUrlMulti?inviteUrlMulti():inviteUrl();const t='🚙 رابط طلعتي «'+(live.title||'طلعة')+'»: '+u;
    const m={i:rnd(12),u:myId,n:myName()||'رفيق',t:Date.now(),k:'txt',x:t};CH.seen.add(m.i);add(m);await send('m',{i:m.i,k:'txt',x:t})};
  $i('chVid').onclick=()=>{if(typeof wvOpen!=='function')return toast('التصوير مو متاح هنا');wvOpen(vidSend)};
  $i('chLive').onclick=()=>{const R=window.rfLive;if(!R)return;if(!R.use('chat'))return toast('فيه لايف شغّال في الطلعة، خلّصه أول');R.active()?R.show():R.start()};
  const mic=$i('chMic');mic.onpointerdown=e=>{e.preventDefault();recStart()};mic.onpointerup=mic.onpointerleave=mic.onpointercancel=()=>recStop();
  o.addEventListener('click',e=>{const b=e.target.closest('[data-trip]');if(b){const h=b.dataset.trip;if(!confirm('تطلع من الدردشة وتدخل الطلعة؟'))return;leave();location.hash=h;location.reload();return}
    const k=e.target.closest('[data-kick]');if(k&&CH.owner===myId){const u=k.dataset.kick,p=CH.peers.get(u);if(p&&confirm('تطلّع '+p.n+' من الدردشة؟')){send('x',{k:'kick',who:u,wn:p.n});CH.kicked.add(u);CH.peers.delete(u);sys('🚫 '+p.n+' انطلع من الدردشة');paintTop()}}});
  return o}
function wmark(){const w=$i('chW');if(!w)return;const t=(myName()||'رفيق')+' · '+hhmm(Date.now());if(w.dataset.t===t)return;w.dataset.t=t;w.textContent='';for(let i=0;i<30;i++){const s=document.createElement('span');s.textContent=t;w.appendChild(s)}}
function paintTop(){if(!$i('chP'))return;const now=Date.now();for(const [u,p] of CH.peers)if(now-p.t>45000)CH.peers.delete(u);
  const names=[...CH.peers.entries()];$i('chT').textContent='دردشة مجموعة '+(CH.oname||'');
  $i('chP').innerHTML='حاضر '+(names.length+1)+': أنت'+(names.length?'، '+names.map(([u,p])=>CH.owner===myId?`<button class="chkick" data-kick="${esc2(u)}" title="طلّعه">${esc2(p.n)} ✕</button>`:esc2(p.n)).join('، '):'');
  $i('chTrip').hidden=!(live.joined&&live.owner)}
function sys(t){add({i:'s'+rnd(8),k:'sys',x:t,t:Date.now()})}
function bubble(m){if(m.k==='sys')return`<div class="chs">${esc2(m.x)}</div>`;const me=m.u===myId;
  let body='';if(m.k==='vid'){body=`<video controls playsinline preload="metadata" src="${esc2(m.url)}"></video><small>🎥 ${Math.round(m.d||0)} ث</small>`}else if(m.k==='voice'){body=`<audio controls preload="none" src="data:${esc2(m.mt)};base64,${esc2(m.a)}"></audio><small>🎙️ ${Math.round(m.d||0)} ث</small>`}
  else{const h=esc2(m.x).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u.length>60?u.slice(0,57)+'…':u}</a>`);body=`<p>${h}</p>`;
    const g=m.x.match(/#g=[a-z0-9]{8,16}\.[A-Za-z0-9_-]{16,32}\.[A-Za-z0-9_-]{16}(?:\.[a-z0-9]{6,16})?/);if(g&&/rafiqalmishwar\.com|localhost/.test(m.x)&&!me)body+=`<button class="btn sm pri" data-trip="${esc2(g[0])}">🚙 ادخل الطلعة</button>`}
  return`<div class="chm${me?' chme':''}"><b>${me?'أنت':esc2(m.n)}</b>${body}<time>${hhmm(m.t)}</time></div>`}
function add(m){CH.msgs.push(m);if(CH.msgs.length>300)CH.msgs.splice(0,CH.msgs.length-300);const L=$i('chL');if(!L)return;const near=L.scrollHeight-L.scrollTop-L.clientHeight<120;L.insertAdjacentHTML('beforeend',bubble(m));if(near||m.u===myId)L.scrollTop=L.scrollHeight}

// ---------- مقاطع الفيديو (نفس مصوّر اللاسلكي: لين 10 ثواني، مقسّم قطع 60 ك.ب) ----------
const VP=new Map(),VCH=60000;
const b64x=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
async function vidSend(blob,dur,prog){if(!CH.on)throw new Error('off');const s=b64x(new Uint8Array(await blob.arrayBuffer())),k=Math.ceil(s.length/VCH),id=rnd(10),mt=(blob.type||'video/mp4').split(';')[0];if(k>40)throw new Error('big');
  for(let j=0;j<k;j++){prog&&prog(Math.round(j/k*100));if(!await send('v',{i:id,j,k,mt,du:dur,d:s.slice(j*VCH,(j+1)*VCH)},1))throw new Error('net');await new Promise(r=>setTimeout(r,60))}
  const m={i:id,u:myId,n:myName()||'رفيق',t:Date.now(),k:'vid',url:URL.createObjectURL(blob),d:dur};CH.seen.add(id);add(m)}
function vidGot(d,n){if(CH.kicked.has(d.u)||!d.i||CH.seen.has(d.i)||!/^video\/(mp4|webm|quicktime)$/.test(String(d.mt||'')))return;const key=d.u+':'+d.i;let p=VP.get(key);
  if(!p){if(!(d.k>0&&d.k<=40))return;p={k:+d.k,got:new Array(+d.k),n:0,t0:Date.now()};VP.set(key,p)}const j=+d.j;if(!(j>=0&&j<p.k)||p.got[j])return;p.got[j]=String(d.d);p.n++;
  for(const [kk,q] of VP)if(Date.now()-q.t0>120000)VP.delete(kk);if(p.n<p.k)return;VP.delete(key);CH.seen.add(d.i);
  let u8;try{const bin=atob(p.got.join(''));u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i)}catch(_){return}
  add({i:d.i,u:d.u,n,t:+d.t,k:'vid',url:URL.createObjectURL(new Blob([u8],{type:d.mt})),d:Math.min(15,+d.du||0)});if(document.hidden||!open()){try{radioTone('rx')}catch(_){}}}

// ---------- الرسائل الصوتية ----------
const amime=()=>{const M=window.MediaRecorder;if(!M)return null;for(const m of['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'])try{if(M.isTypeSupported(m))return m}catch(_){}return''};
async function recStart(){if(CH.rec)return;const mt=amime();if(mt===null)return toast('جوالك ما يدعم تسجيل الصوت هنا');let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(_){return toast('اسمح لرفيق بالمايك من إعدادات الجوال')}
  let r;try{r=new MediaRecorder(st,{...(mt?{mimeType:mt}:{}),audioBitsPerSecond:VBR})}catch(_){try{r=new MediaRecorder(st)}catch(e){st.getTracks().forEach(t=>t.stop());return toast('تعذّر التسجيل')}}
  const parts=[],t0=Date.now();CH.rec={r,st,t0};r.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
  r.onstop=async()=>{st.getTracks().forEach(t=>t.stop());const d=(Date.now()-t0)/1000;$i('chMic')?.classList.remove('on');if(d<0.8)return toast('اضغط مطوّل وتكلّم، وارفع إصبعك للإرسال');
    const blob=new Blob(parts,{type:(r.mimeType||mt||'audio/mp4').split(';')[0]}),buf=new Uint8Array(await blob.arrayBuffer());if(buf.length>300000)return toast('الرسالة طويلة، خلّها أقصر');
    let s='';for(let i=0;i<buf.length;i+=0x8000)s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));const a=btoa(s),m={i:rnd(12),u:myId,n:myName()||'رفيق',t:Date.now(),k:'voice',a,mt:blob.type,d};
    CH.seen.add(m.i);add(m);if(!await send('m',{i:m.i,k:'voice',a,mt:blob.type,d}))toast('ما انرسلت، تأكد من الاتصال')};
  r.start();$i('chMic')?.classList.add('on');toast('🎙️ تسجيل… ارفع إصبعك للإرسال',2500);CH.rec.tm=setTimeout(recStop,MAXV*1000)}
function recStop(){const R=CH.rec;if(!R)return;CH.rec=null;clearTimeout(R.tm);try{R.r.state!=='inactive'&&R.r.stop()}catch(_){R.st.getTracks().forEach(t=>t.stop())}}

// ---------- فتح وطلوع ----------
async function enter(sid,ks,owner,oname){if(CH.on&&CH.sid===sid){show();return}if(CH.on)leave(true);
  if(!myName()){const n=(prompt('اكتب اسمك عشان يعرفك ربعك في الدردشة')||'').trim().slice(0,24);if(!n)return;LS.set('rafiq.name',n)}
  Object.assign(CH,{on:true,sid,ks,key:await impAes(ks),owner,oname,clis:[],msgs:[],seen:new Set(),peers:new Map(),kicked:new Set()});
  ui();$i('chL').innerHTML='';show();sys(owner===myId?'فتحت دردشة لمجموعتك. ادعُ ربعك بالإشعار أو بالرابط':'دخلت دردشة مجموعة '+(oname||'ربعك'));paintTop();
  try{history.replaceState(null,'',location.pathname+'#k='+sid+'.'+ks+'.'+owner+'.'+b64u(te.encode((oname||'').slice(0,24))))}catch(_){}
  try{await connect()}catch(_){sys('⚠️ ما قدرت أتصل. تأكد من النت، وبحاول مرة ثانية تلقائياً')}
  clearInterval(CH.hb);CH.hb=setInterval(()=>{if(!CH.on)return clearInterval(CH.hb);send('p',{k:'on'});paintTop();if(open())wmark()},15000);wmark()}
function show(){const o=ui();o.hidden=false;document.body.classList.add('chopen');paintTop();wmark();setTimeout(()=>{const L=$i('chL');if(L)L.scrollTop=L.scrollHeight},30)}
async function leave(quiet){if(!CH.on||CH.leaving)return;CH.leaving=1;recStop();try{const R=window.rfLive;if(R&&R.ctx()==='chat'&&R.active()){if(R.isHost())await R.end();else if(R.me())await R.leave()}}catch(_){}CH.leaving=0;for(const m of CH.msgs)if(m.url)try{URL.revokeObjectURL(m.url)}catch(_){};try{send('p',{k:'bye'})}catch(_){}const cl=CH.clis;setTimeout(()=>cl.forEach(c=>{try{c.end(true)}catch(_){}}),400);
  clearInterval(CH.hb);Object.assign(CH,{on:false,sid:'',ks:'',key:null,owner:'',oname:'',clis:[],msgs:[],seen:new Set(),peers:new Map(),kicked:new Set()});
  const o=$i('chO');if(o){o.hidden=true;$i('chL').innerHTML=''}document.body.classList.remove('chopen');
  if(/[#&]k=/.test(location.hash))try{history.replaceState(null,'',location.pathname)}catch(_){}if(!quiet)toast('طلعت من الدردشة، وانمسحت رسائلها من جوالك')}
window.chLeave=leave;
setInterval(()=>{const b=$i('chLive'),R=window.rfLive;if(!b||!CH.on||!R)return;const on=R.active(),mine=R.ctx()==='chat';const mm=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
  b.classList.toggle('on',on&&mine);b.disabled=on&&!mine;b.textContent=on&&!mine?'🔴 فيه لايف في الطلعة':on?(R.me()?'🔴 ارجع للايف · '+mm(R.left()):'🔴 '+R.hn()+' فاتح لايف · انضم · '+mm(R.left())):'🔴 افتح لايف للمجموعة (20 دقيقة)'},1000);

// صاحب المجموعة يفتح جلسة: إشعار للي مفعّلين من المحددين، والباقين بالرابط
window.chStart=async function(){if(!BROKERS.length)return toast('الدردشة غير متاحة في هذه البيئة');if(!myName())return toast('اكتب اسمك في خانة «اسمك» أول');
  const sid=rnd(10),ks=b64u(crypto.getRandomValues(new Uint8Array(16)));await enter(sid,ks,myId,myName());
  const sel=(typeof crew!=='undefined'?crew:[]).filter(x=>x.sel!==false&&x.s);let n=0;
  await Promise.all(sel.map(async c=>{try{if(await grpPush(c,{t:'💬 '+(myName()||'ربعك')+' فتح دردشة للمجموعة',b:'ادخل الحين. الدردشة مؤقتة وتنمسح لما يطلع آخر واحد',u:link(),k:'chat',ttl:3600}))n++}catch(_){}}));
  sys(n?'🔔 وصل إشعار لـ '+n+' من مجموعتك. والباقين ادعهم بزر «🔗 ادعُ»':'اضغط «🔗 ادعُ» وأرسل الرابط لربعك')};

// مجموعة من «مجموعاتي»: نفس الدردشة، والإشعار يروح لكل أعضاء المجموعة بطلب واحد
window.chStartGroup=async function(gname,list,ring){if(!BROKERS.length)return toast('الدردشة غير متاحة في هذه البيئة');if(!myName())return toast('اكتب اسمك أول');
  const sid=rnd(10),ks=b64u(crypto.getRandomValues(new Uint8Array(16)));await enter(sid,ks,myId,gname);
  const n=await ring(list,{t:'💬 '+(myName()||'ربعك')+' فتح دردشة «'+gname+'»',b:'ادخل الحين. الدردشة مؤقتة وتنمسح لما يطلع آخر واحد',u:link(),k:'chat',ttl:3600});
  const miss=list.filter(m=>!m.s).length;sys((n?'🔔 وصل إشعار لـ '+n+' من «'+gname+'». ':'')+(miss?miss+' بدون إشعارات، ادعهم بزر «🔗 ادعُ»':n?'':'ما فيه أحد مفعّل الإشعارات، ادعهم بزر «🔗 ادعُ»'))};

// الدخول من الرابط أو من الإشعار
function fromHash(){const m=String(location.hash).match(/[#&]k=([a-z0-9]{10})\.([A-Za-z0-9_-]{22})\.([a-z0-9]{8,16})(?:\.([A-Za-z0-9_-]{0,80}))?/);if(!m)return;
  let on='';try{on=td.decode(ub64(m[4]||'')).slice(0,24)}catch(_){}enter(m[1],m[2],m[3],on)}
addEventListener('hashchange',fromHash);setTimeout(fromHash,700);
document.addEventListener('visibilitychange',()=>{if(CH.on&&!document.hidden)hello()});
addEventListener('pagehide',()=>{if(CH.on)try{send('p',{k:'bye'})}catch(_){}});
})();
