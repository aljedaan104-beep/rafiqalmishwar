// رفيق المشوار: مجموعاتي (35.5): مجموعات ثابتة مشتركة مثل مجموعات الواتساب
// أي واحد يسوي مجموعة ويصير مديرها، ويرسل رابطها. اللي يفتح الرابط تنحفظ المجموعة في جواله بعد.
// أي عضو يفتح دردشة مؤقتة للمجموعة أو يدعوهم لطلعة، ويوصل الإشعار للكل.
// الحفظ: في جوالات الأعضاء بس. عند خدمة الاتصال تنحفظ بطاقات الأعضاء وحالة المجموعة مشفّرة بمفتاح المجموعة (اللي في الرابط بس).
// حالة المجموعة (الاسم، والمطرودين) موقّعة بمفتاح المدير، فما أحد غيره يقدر يغيّرها.
(()=>{
'use strict';
const $i=id=>document.getElementById(id);
const esc2=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ECDSA={name:'ECDSA',namedCurve:'P-256'},SIG={name:'ECDSA',hash:'SHA-256'};
let GS=LSj('rafiq.groups',[]);if(!Array.isArray(GS))GS=[];
const save=()=>LS.set('rafiq.groups',JSON.stringify(GS));
const gT=g=>RafiqConfig.topicRoot+'/g1/'+g.g;
const gLink=g=>location.origin+location.pathname+'#G='+g.g+'.'+g.k+'.'+g.f+'.'+b64u(te.encode(String(g.n||'').slice(0,30)));
const members=g=>Object.entries(g.mem||{}).filter(([id])=>!(g.rm||[]).includes(id)).map(([id,m])=>({id,...m}));
const others=g=>members(g).filter(m=>m.id!==myId);
window.rfGroups2=()=>GS;

// ---------- الاتصال بخدمة الاتصال (الخدمتين مع بعض) ----------
async function mq(){if(!BROKERS.length)throw new Error('mqtt_disabled');if(!window.mqtt)await loadJS('https://cdn.jsdelivr.net/npm/mqtt@5.15.2/dist/mqtt.min.js');
  const M=window.mqtt.connect?window.mqtt:window.mqtt.default;
  const cs=await Promise.all(BROKERS.map(u=>new Promise(res=>{let c;try{c=M.connect(u,{clientId:'rafiqG_'+myId+'_'+rnd(4),clean:true,keepalive:30,reconnectPeriod:0,connectTimeout:9000})}catch(_){return res(null)}
    const tm=setTimeout(()=>{try{c.end(true)}catch(_){}res(null)},10000);c.once('connect',()=>{clearTimeout(tm);res(c)});c.on('error',()=>{if(!c.connected){clearTimeout(tm);try{c.end(true)}catch(_){}res(null)}})})));
  const ok=cs.filter(Boolean);if(!ok.length)throw new Error('mqtt');return ok}
const pubAll=(cs,t,s)=>{for(const c of cs)try{c.publish(t,s,{qos:1,retain:true})}catch(_){}};

// ---------- التوقيع ----------
async function signSt(g,st){const k=await crypto.subtle.importKey('jwk',g.ak,ECDSA,false,['sign']);return b64u(new Uint8Array(await crypto.subtle.sign(SIG,k,te.encode(JSON.stringify(st)))))}
async function verSt(pub,st,sig){try{const k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:pub.x,y:pub.y,ext:true},ECDSA,false,['verify']);return await crypto.subtle.verify(SIG,k,ub64(sig),te.encode(JSON.stringify(st)))}catch(_){return false}}
async function stMsg(g){const st={g:g.g,n:g.n,a:g.aid||'',rm:g.rm||[],v:g.v||1,x:g.x?1:0};return aesE(await impAes(g.k),{st,pub:g.apub,sig:await signSt(g,st)})}
async function cardMsg(g){return aesE(await impAes(g.k),{id:myId,n:myName()||'رفيق',s:window.mySub?mySub():null,t:Date.now()})}

// ---------- المزامنة: نقرأ المحفوظ عند خدمة الاتصال، وننشر بطاقتي وحالة المجموعة (لو أنا المدير) ----------
let syncing=null,syncAt=0;
async function sync(force,only){if(!GS.length||!BROKERS.length)return;if(syncing)return syncing;if(!force&&Date.now()-syncAt<600000)return;syncAt=Date.now();
  syncing=(async()=>{let cs;try{cs=await mq()}catch(_){return}const list=GS.filter(g=>!g.out&&(!only||g.g===only)),seenMe=new Set(),seenSt=new Map();
    const onM=async(t,b)=>{const str=String(b),g=list.find(x=>t.startsWith(gT(x)+'/'));if(!g)return;const rest=t.slice(gT(g).length+1);let d;
      if(rest==='a'){if(!str)return;try{d=await aesD(await impAes(g.k),str)}catch(_){return}if(!d||!d.st||d.st.g!==g.g||!d.pub||await fpOf(d.pub)!==g.f||!await verSt(d.pub,d.st,d.sig))return;
        seenSt.set(g.g,+d.st.v||0);if((+d.st.v||0)>=(g.v||0)){g.n=String(d.st.n||g.n).slice(0,30);g.rm=Array.isArray(d.st.rm)?d.st.rm.map(String).slice(0,200):[];g.v=+d.st.v||1;g.apub=d.pub;if(d.st.a)g.aid=String(d.st.a).slice(0,16);
          if(d.st.x&&!g.adm){g.out='closed'}else if(g.rm.includes(myId)&&!g.adm){g.out='removed'}}return}
      if(rest.startsWith('m/')){const id=rest.slice(2);if(!/^[a-z0-9]{8,16}$/.test(id))return;if(!str){if(g.mem)delete g.mem[id];return}
        try{d=await aesD(await impAes(g.k),str)}catch(_){return}if(!d||d.id!==id)return;if(id===myId){seenMe.add(g.g);return}
        g.mem=g.mem||{};g.mem[id]={n:String(d.n||'رفيق').slice(0,24),s:window.subOk?subOk(d.s):null,t:+d.t||Date.now()}}};
    for(const c of cs){c.on('message',onM);for(const g of list)c.subscribe(gT(g)+'/#',{qos:1})}
    await new Promise(r=>setTimeout(r,4500));
    for(const g of list){if(g.out)continue;const myS=JSON.stringify(window.mySub?mySub():null);
      if(!seenMe.has(g.g)||g.myS!==myS||Date.now()-(g.myT||0)>3*86400000){pubAll(cs,gT(g)+'/m/'+myId,await cardMsg(g));g.myS=myS;g.myT=Date.now()}
      g.mem=g.mem||{};g.mem[myId]={n:myName()||'رفيق',s:window.mySub?mySub():null,t:Date.now()};
      if(g.adm&&(seenSt.get(g.g)||0)<(g.v||1))pubAll(cs,gT(g)+'/a',await stMsg(g))}
    const gone=GS.filter(g=>g.out&&!g.told);for(const g of gone){g.told=1;toast(g.out==='closed'?'📪 مجموعة «'+g.n+'» انحذفت من مديرها':'🚫 انطلعت من مجموعة «'+g.n+'»',6000)}
    save();setTimeout(()=>cs.forEach(c=>{try{c.end()}catch(_){}}),1500);paint()})().finally(()=>{syncing=null});return syncing}
setTimeout(()=>sync(),4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});

// ---------- إنشاء، دخول، طلوع، طرد ----------
async function create(name){name=String(name||'').trim().slice(0,30);if(!name)return toast('اكتب اسم المجموعة');if(!myName())return toast('اكتب اسمك في خانة «اسمك» أول');
  const kp=await crypto.subtle.generateKey(ECDSA,true,['sign','verify']),ak=await crypto.subtle.exportKey('jwk',kp.privateKey),pj=await crypto.subtle.exportKey('jwk',kp.publicKey),apub={x:pj.x,y:pj.y};
  const g={g:rnd(10),k:b64u(crypto.getRandomValues(new Uint8Array(16))),f:await fpOf(apub),n:name,adm:true,aid:myId,ak,apub,mem:{[myId]:{n:myName(),s:window.mySub?mySub():null,t:Date.now()}},rm:[],v:1,t:Date.now()};
  GS.unshift(g);save();try{use('grps_new')}catch(_){}await sync(true,g.g);return g}
async function join(g,name){if(GS.some(x=>x.g===g.g&&!x.out)){toast('أنت عضو في «'+g.n+'» من قبل');return GS.find(x=>x.g===g.g)}
  GS=GS.filter(x=>x.g!==g.g);Object.assign(g,{adm:false,mem:{},rm:[],v:0,t:Date.now()});GS.unshift(g);save();try{use('grps_join')}catch(_){}await sync(true,g.g);
  if(g.out){toast('ما تقدر تدخل هذي المجموعة');GS=GS.filter(x=>x!==g);save();return null}toast('✅ انضممت لمجموعة «'+g.n+'»');return g}
async function leaveG(g){let cs;try{cs=await mq()}catch(_){return toast('تأكد من النت وجرّب مرة ثانية')}
  if(g.adm){g.x=1;g.v=(g.v||1)+1;pubAll(cs,gT(g)+'/a',await stMsg(g));for(const m of members(g))pubAll(cs,gT(g)+'/m/'+m.id,'')}else pubAll(cs,gT(g)+'/m/'+myId,'');
  setTimeout(()=>cs.forEach(c=>{try{c.end()}catch(_){}}),1500);GS=GS.filter(x=>x!==g);save();toast(g.adm?'حذفت المجموعة عند الكل':'طلعت من المجموعة');show()}
async function kick(g,id){if(!g.adm||id===myId)return;let cs;try{cs=await mq()}catch(_){return toast('تأكد من النت وجرّب مرة ثانية')}
  g.rm=[...new Set([...(g.rm||[]),id])];g.v=(g.v||1)+1;if(g.mem)delete g.mem[id];pubAll(cs,gT(g)+'/a',await stMsg(g));pubAll(cs,gT(g)+'/m/'+id,'');save();setTimeout(()=>cs.forEach(c=>{try{c.end()}catch(_){}}),1500);detail(g)}
async function rename(g,n){n=String(n||'').trim().slice(0,30);if(!g.adm||!n)return;let cs;try{cs=await mq()}catch(_){return toast('تأكد من النت وجرّب مرة ثانية')}
  g.n=n;g.v=(g.v||1)+1;pubAll(cs,gT(g)+'/a',await stMsg(g));save();setTimeout(()=>cs.forEach(c=>{try{c.end()}catch(_){}}),1500);detail(g)}

// ---------- الإشعار لكل الأعضاء بطلب واحد (الخادم 9.9)، ولو قديم: واحد واحد ----------
async function ringAll(list,msg){const subs=list.map(m=>m.s).filter(Boolean);if(!subs.length)return 0;
  try{const r=await RafiqConfig.workerFetch('/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subs,msg})});const j=await r.json();if(r.ok&&typeof j.n==='number')return j.n}catch(_){}
  let n=0;for(const s of subs.slice(0,18)){try{if(await grpPush({s},msg))n++}catch(_){}}return n}

// ---------- الواجهة ----------
function ui(){let o=$i('gsO');if(o)return o;o=document.createElement('div');o.id='gsO';o.className='gso';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','مجموعاتي');
  o.innerHTML='<div class="gsh"><button class="ib" id="gsX" aria-label="إغلاق">✕</button><b id="gsT">مجموعاتي</b><span></span></div><div class="gsb" id="gsB"></div>';document.body.appendChild(o);
  $i('gsX').onclick=()=>{if(o.dataset.at==='detail')show();else close()};return o}
function close(){const o=$i('gsO');if(o)o.hidden=true;document.body.classList.remove('gsopen')}
function open(){const o=ui();o.hidden=false;document.body.classList.add('gsopen');return o}
function paint(){const o=$i('gsO');if(!o||o.hidden)return;if(o.dataset.at==='list')show(true);else if(o.dataset.at==='detail'){const g=GS.find(x=>x.g===o.dataset.g);if(g)detail(g,true);else show(true)}}
function show(noSync){const o=open();o.dataset.at='list';$i('gsT').textContent='مجموعاتي';const L=GS.filter(g=>!g.out);
  $i('gsB').innerHTML=`<div class="gsnew"><input class="in" id="gsN" maxlength="30" placeholder="اسم مجموعة جديدة، مثل: ربع البر"><button class="btn pri" id="gsMk">➕ سوّها</button></div>
   ${L.length?L.map(g=>`<button class="gsrow" data-g="${esc2(g.g)}"><b>${esc2(g.n)}</b><small>${members(g).length} عضو${g.adm?' · أنت المدير':''}</small></button>`).join(''):'<p class="fine">ما عندك مجموعات للحين. سوّ وحدة وأرسل رابطها لربعك، واللي يفتحه يصير عضو وتنحفظ المجموعة عنده بعد.</p>'}
   <button class="gsrow" id="gsCrew"><b>📇 ربعي</b><small>القائمة القديمة (${(typeof crew!=='undefined'?crew:[]).length} اسم) · تقدر تحوّلهم لمجموعة مشتركة</small></button>
   ${window.mySub&&mySub()?'':'<button class="btn" id="gsPush">🔔 فعّل الإشعارات عشان توصلك دردشات المجموعات ودعواتها</button>'}
   <p class="fine">الدردشة في المجموعة مؤقتة: تنمسح لما يطلع آخر واحد. وبطاقات الأعضاء تنحفظ مشفّرة، وما يقراها إلا اللي معه رابط المجموعة.</p>`;
  $i('gsMk').onclick=async()=>{const b=$i('gsMk');b.disabled=true;try{const g=await create($i('gsN').value);if(g)detail(g)}finally{b.disabled=false}};
  $i('gsN').onkeydown=e=>{if(e.key==='Enter')$i('gsMk').click()};
  $i('gsCrew').onclick=()=>{close();setView('grp',true)};
  if($i('gsPush'))$i('gsPush').onclick=async()=>{if(typeof pushEnable==='function'&&await pushEnable()){toast('🔔 تفعّلت');GS.forEach(g=>g.myS='');save();sync(true)}else toast('ما تفعّلت. في الآيفون لازم تفتح رفيق من الشاشة الرئيسية')};
  $i('gsB').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=GS.find(x=>x.g===b.dataset.g);if(g)detail(g)});if(!noSync)sync(true)}
function detail(g,noSync){const o=open();o.dataset.at='detail';o.dataset.g=g.g;$i('gsT').textContent=g.n;const M=members(g),me=myId;
  $i('gsB').innerHTML=`<div class="gsact"><button class="btn pri big" id="gsChat">💬 افتح دردشة للمجموعة</button><button class="btn big" id="gsTrip">🚙 طلعة للمجموعة</button><button class="btn" id="gsInv">🔗 ادعُ برابط المجموعة</button></div>
   <h3 class="sh">الأعضاء (${M.length})</h3><div class="gsmem">${M.map(m=>`<div class="gsm"><b>${esc2(m.id===me?'أنت':m.n)}</b><small>${m.s?'🔔 يوصله إشعار':'🔕 بدون إشعارات'}${m.id===g.aid?' · 👑 المدير':''}</small>${g.adm&&m.id!==me?`<button class="ib sm danger" data-kick="${esc2(m.id)}" aria-label="طلّع ${esc2(m.n)}">✕</button>`:''}</div>`).join('')}</div>
   <p class="fine">اللي ما انضموا للحين يطلعون هنا بعد ما يفتحون الرابط. والقائمة تتحدّث كل ما تفتح المجموعة.</p>
   ${g.adm?'<button class="btn" id="gsRen">✏️ غيّر اسم المجموعة</button>':''}<button class="btn danger" id="gsLeave">${g.adm?'🗑️ احذف المجموعة عند الكل':'🚪 اطلع من المجموعة'}</button>`;
  $i('gsInv').onclick=()=>shareText('رفيق المشوار','👥 '+(myName()||'ربعك')+' يدعوك لمجموعة «'+g.n+'» في «رفيق المشوار». افتح الرابط واضغط «انضم»:\n'+gLink(g));
  $i('gsChat').onclick=async()=>{if(!window.chStartGroup)return;const b=$i('gsChat');b.disabled=true;try{await sync(true,g.g);close();await chStartGroup(g.n,others(g),ringAll)}finally{b.disabled=false}};
  $i('gsTrip').onclick=()=>tripFor(g);
  if($i('gsRen'))$i('gsRen').onclick=()=>{const n=prompt('الاسم الجديد',g.n);if(n)rename(g,n)};
  $i('gsLeave').onclick=()=>{if(confirm(g.adm?'تحذف «'+g.n+'» عند كل الأعضاء؟':'تطلع من «'+g.n+'»؟'))leaveG(g)};
  $i('gsB').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{const m=(g.mem||{})[b.dataset.kick];if(m&&confirm('تطلّع '+m.n+' من المجموعة؟'))kick(g,b.dataset.kick)});
  if(!noSync)sync(true,g.g)}

// طلعة للمجموعة: نجهّز الطلعة، وكل عضو يوصله رابط باسمه (يدخل بدون انتظار الموافقة)
async function tripFor(g){if(live.joined&&!live.owner)return toast('أنت داخل طلعة غيرك. الدعوات من مديرها بس');
  if(!live.joined){if(!myName())return toast('اكتب اسمك أول');try{if(typeof wiz!=='undefined'){wiz.title=g.n;wiz.dest=null}}catch(_){}toast('📍 أجهّز الطلعة…');let ok=false;try{ok=await createTrip()}catch(_){}if(!ok)return toast('ما قدرت أجهّز الطلعة، تأكد من النت')}
  await sync(true,g.g);const O=others(g);let n=0;
  for(const m of O){if(!m.s)continue;try{if(await grpPush({s:m.s},{t:'🚙 طلعة لمجموعة «'+g.n+'»',b:(myName()||'ربعك')+' يدعوكم. اضغط هنا وادخل على طول',u:inviteUrl(m.id),k:'inv'}))n++}catch(_){}}
  const rest=O.filter(m=>!m.s);close();
  if(rest.length){await shareText('رفيق المشوار','🚙 '+(myName()||'ربعك')+' يدعوكم لطلعة «'+(live.title||g.n)+'». افتح الرابط وانضم:\n'+(window.inviteUrlMulti?inviteUrlMulti():inviteUrl()))}
  toast((n?'🔔 وصل إشعار الدعوة لـ '+n+'. ':'')+(rest.length?'والباقين ('+rest.length+') أرسلت لهم الرابط':''),7000);try{setView('trip',true)}catch(_){}}

// الدخول من رابط المجموعة
function fromHash(){const m=String(location.hash).match(/[#&]G=([a-z0-9]{10})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{16})(?:\.([A-Za-z0-9_-]{0,80}))?/);if(!m)return;
  let n='';try{n=td.decode(ub64(m[4]||'')).slice(0,30)}catch(_){}try{history.replaceState(null,'',location.pathname)}catch(_){}
  const g={g:m[1],k:m[2],f:m[3],n:n||'مجموعة'};const o=open();o.dataset.at='join';$i('gsT').textContent='دعوة لمجموعة';
  const had=GS.find(x=>x.g===g.g&&!x.out);if(had)return detail(had);
  $i('gsB').innerHTML=`<div class="gsjoin"><div class="gsbig">👥</div><h2>مجموعة «${esc2(g.n)}»</h2><p class="fine">تصير عضو، وتنحفظ المجموعة في جوالك. توصلك دردشاتها المؤقتة ودعوات طلعاتها.</p>
   <label class="fine" for="gsMe">اسمك</label><input class="in" id="gsMe" maxlength="24" value="${esc2(myName())}" placeholder="اكتب اسمك">
   <label class="gschk"><input type="checkbox" id="gsNot" checked> 🔔 فعّل الإشعارات (في الآيفون افتح رفيق من الشاشة الرئيسية)</label>
   <button class="btn pri big" id="gsJoin">✅ انضم للمجموعة</button></div>`;
  $i('gsJoin').onclick=async()=>{const nm=$i('gsMe').value.trim().slice(0,24);if(!nm){$i('gsMe').focus();return toast('اكتب اسمك')}LS.set('rafiq.name',nm);const b=$i('gsJoin');b.disabled=true;b.textContent='أنضم…';
    const want=$i('gsNot').checked;const r=await join(g,nm);if(!r){b.disabled=false;b.textContent='✅ انضم للمجموعة';return}detail(r);
    if(want&&typeof pushEnable==='function'&&!(window.mySub&&mySub())){let ok=false;try{ok=await Promise.race([pushEnable(),new Promise(res=>setTimeout(()=>res(false),15000))])}catch(_){}
      if(ok){r.myS='';save();sync(true,r.g)}else toast('ما تفعّلت الإشعارات. تقدر تفعّلها بعدين من «مجموعاتي»',5000)}}}
addEventListener('hashchange',fromHash);setTimeout(fromHash,800);
window.grpsOpen=()=>show();
// من الطلعة: «ادعُ من مجموعاتي» تختار مجموعة، وكل أعضاءها يوصلهم رابط الطلعة
window.grpsPick=function(){const o=open();o.dataset.at='pick';$i('gsT').textContent='ادعُ مجموعة للطلعة';const L=GS.filter(g=>!g.out);
  $i('gsB').innerHTML=(L.length?L.map(g=>`<button class="gsrow" data-g="${esc2(g.g)}"><b>${esc2(g.n)}</b><small>${others(g).length} عضو يوصلهم رابط الطلعة</small></button>`).join(''):'<p class="fine">ما عندك مجموعات للحين.</p>')+
   `<button class="gsrow" id="gsPc"><b>📇 ربعي</b><small>اختر أشخاص من القائمة القديمة</small></button><button class="btn" id="gsPn">➕ سوّ مجموعة جديدة</button>`;
  $i('gsB').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=GS.find(x=>x.g===b.dataset.g);if(g)tripFor(g)});
  $i('gsPc').onclick=()=>{close();setView('grp',true)};$i('gsPn').onclick=()=>show()};
// تحويل «ربعي» القديمة لمجموعة مشتركة: نسوي مجموعة «ربعي» ونرسل رابطها لكل واحد (إشعار، أو واتساب للباقين)
window.grpsFromCrew=async function(){const C=(typeof crew!=='undefined'?crew:[]);if(!C.length)return toast('قائمة ربعي فاضية');if(!myName())return toast('اكتب اسمك أول');
  let g=GS.find(x=>x.adm&&!x.out&&x.fromCrew);if(!g){g=await create('ربعي');if(!g)return;g.fromCrew=1;save()}let n=0;
  for(const c of C){if(!c.s)continue;try{if(await grpPush(c,{t:'👥 '+myName()+' يدعوك لمجموعة «'+g.n+'»',b:'اضغط وانضم، عشان توصلك دردشات المجموعة وطلعاتها',u:gLink(g),k:'inv'}))n++}catch(_){}}
  const rest=C.filter(c=>!c.s).length;if(rest)await shareText('رفيق المشوار','👥 '+myName()+' يدعوك لمجموعة «'+g.n+'» في «رفيق المشوار». افتح الرابط واضغط «انضم»:\n'+gLink(g));
  toast((n?'🔔 وصلت الدعوة لـ '+n+'. ':'')+(rest?'والباقين ('+rest+') بالرابط. ':'')+'اللي يضغط «انضم» يطلع في المجموعة',8000);detail(g)};window.__gsync=(f,o)=>sync(f,o);
})();
