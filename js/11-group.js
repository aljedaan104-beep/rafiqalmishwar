// رفيق المشوار: مجموعتي والإشعارات
// ===== مجموعتي: أسماء يوصلها رابط الطلعة إشعار فوري على جوالها =====
// تضيف الشخص مرة وحدة برابط «انضم لمجموعتي»، يفتحه ويوافق على الإشعارات، فيوصلك اشتراكه مشفّر.
// بعدها أي دعوة طلعة له توصله إشعار، ولما يضغطه يدخل الرحلة على طول بدون انتظار موافقتك.
const GRP={key:LS.get('rafiq.gkey',''),cli:null,t:0};
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const grpTopic=(o,j)=>RafiqConfig.topicRoot+'/c1/'+o+'/j/'+(j||'+');
async function grpMq(){if(!BROKERS.length)throw new Error('mqtt_disabled');if(GRP.cli&&GRP.cli.connected)return GRP.cli;
  if(!window.mqtt)await loadJS('https://cdn.jsdelivr.net/npm/mqtt@5.15.2/dist/mqtt.min.js');const M=window.mqtt.connect?window.mqtt:window.mqtt.default;
  for(const u of BROKERS){const c=await new Promise(res=>{const cli=M.connect(u,{clientId:'rafiqg_'+myId+'_'+rnd(4),clean:true,keepalive:30,reconnectPeriod:5000,connectTimeout:9000});
      const tm=setTimeout(()=>{try{cli.end(true)}catch(e){}res(null)},10000);cli.once('connect',()=>{clearTimeout(tm);res(cli)});cli.on('error',()=>{})});if(c){GRP.cli=c;return c}}
  throw new Error('mqtt')}
function grpLink(){if(!GRP.key){GRP.key=b64u(crypto.getRandomValues(new Uint8Array(16)));LS.set('rafiq.gkey',GRP.key)}
  return location.origin+location.pathname+'#c='+myId+'.'+GRP.key+'.'+b64u(te.encode((myName()||'').slice(0,24)))}
const grpMsg=()=>`${myName()||'ربعك'} يبي يضيفك لمجموعته في «رفيق المشوار»، عشان توصلك دعوات طلعاته بإشعار على طول.\nافتح الرابط واضغط «وافق»:\n${grpLink()}`;
async function grpAdd(name){if(!BROKERS.length)return toast('المجموعات غير متاحة في هذه البيئة');if(!myName()){if(view!=='grp')setView('grp',true);setTimeout(()=>{const f=$('gpMe');if(f){f.focus();f.classList.add('need')}},250);toast('اكتب اسمك في خانة «اسمك» أول، عشان يعرف ربعك مين اللي يدعوهم');speak('اكتب اسمك أول');return}
  const c=name?crewFind(name):null;const msg=grpMsg();
  if(c&&c.p){const u=(isPhone?'whatsapp://send?phone=':'https://wa.me/')+c.p+(isPhone?'&text=':'?text=')+encodeURIComponent(msg);if(isPhone)location.href=u;else{const w=window.open(u,'_blank','noopener');if(!w)copy(msg)}}
  else await shareText('رفيق المشوار',msg);grpSync()}
// صاحب المجموعة: يستقبل طلبات الانضمام المحفوظة عند الوسيط ويمسحها بعد ما يقراها
var grpSync=async function(){if(!BROKERS.length)return;if(!GRP.key||document.hidden)return;try{const cli=await grpMq();if(GRP.sub)return;GRP.sub=1;const k=await impAes(GRP.key);
    cli.on('message',async(t,buf)=>{const str=buf.toString();if(!str||!t.startsWith(RafiqConfig.topicRoot+'/c1/'+myId+'/j/'))return;const jid=t.split('/').pop();
      try{const d=await aesD(k,str);if(!d||d.id!==jid)return;const n=String(d.n||'').trim().slice(0,24)||'بدون اسم';
        const s=d.s&&typeof d.s.endpoint==='string'&&d.s.keys?{endpoint:d.s.endpoint,keys:{p256dh:String(d.s.keys.p256dh),auth:String(d.s.keys.auth)}}:null;
        let c=crew.find(x=>x.id===jid)||crew.find(x=>normAr(x.n)===normAr(n));if(!c){c={n,p:''};crew.unshift(c)}c.id=jid;if(s)c.s=s;else delete c.s;c.t=Date.now();saveCrew();
        cli.publish(t,'',{retain:true,qos:1});toast('🔔 '+c.n+' انضم لمجموعتك'+(s?'، وتوصله دعواتك بإشعار':' (بدون إشعارات)'),6000);if(view==='grp')render()}catch(e){}});
    cli.subscribe(grpTopic(myId),{qos:1})}catch(e){GRP.sub=0}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){GRP.sub=0;if(GRP.cli){try{GRP.cli.end(true)}catch(e){}GRP.cli=null}}else if(GRP.key)setTimeout(grpSync,600)});
setTimeout(()=>{if(GRP.key)grpSync()},2500);
async function grpPush(c,msg){try{const r=await RafiqConfig.workerFetch('/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sub:c.s,msg})});const j=await r.json();
    if(j.gone){delete c.s;saveCrew()}return !!j.ok}catch(e){return false}}
// المستلم: يفعّل الإشعارات على جواله
var pushEnable=async function(){if(!AI_URL||!pushOK())return false;try{
    if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')return false;
    const reg=await navigator.serviceWorker.ready;let vk=LS.get('rafiq.vapid','');if(!vk){vk=(await(await RafiqConfig.workerFetch('/vapid')).json()).key;LS.set('rafiq.vapid',vk)}
    let sb=await reg.pushManager.getSubscription();
    if(sb&&sb.options&&sb.options.applicationServerKey&&b64u(new Uint8Array(sb.options.applicationServerKey))!==vk){await sb.unsubscribe();sb=null}
    if(!sb)sb=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub64(vk)});
    const j=sb.toJSON();LS.set('rafiq.psub',JSON.stringify({endpoint:j.endpoint,keys:j.keys}));return true}catch(e){try{errLog('push',String(e&&e.message||e))}catch(_){}return false}}
const gjoin={o:'',k:'',n:''};
async function grpJoin(withPush){if(!BROKERS.length)return toast('المجموعات غير متاحة في هذه البيئة');const nm=($('gjName')&&$('gjName').value.trim())||myName();if(!nm){toast('اكتب اسمك عشان يعرفك');return}if(!nameOk(nm))return nameBad();LS.set('rafiq.name',nm.slice(0,24));
  const b=$('gjGo');if(b)b.disabled=true;let s=null;if(withPush){if(await pushEnable())s=LSj('rafiq.psub',null);else toast('ما تفعّلت الإشعارات، بتوصلك الدعوات على الواتساب',5000)}
  try{const cli=await grpMq();const k=await impAes(gjoin.k);cli.publish(grpTopic(gjoin.o,myId),await aesE(k,{id:myId,n:nm.slice(0,24),s,t:Date.now()}),{retain:true,qos:1});
    const g=LSj('rafiq.groups',[]);if(!g.find(x=>x.o===gjoin.o)){g.unshift({o:gjoin.o,n:gjoin.n});LS.set('rafiq.groups',JSON.stringify(g.slice(0,30)))}
    toast('✅ صرت في مجموعة '+(gjoin.n||'ربعك')+(s?'. أي طلعة يسويها يوصلك إشعار':''),7000);speak('صرت في مجموعة '+(gjoin.n||'ربعك'));setView('home')}
  catch(e){if(b)b.disabled=false;toast('ما قدرت أوصل، تأكد من النت وجرّب مرة ثانية')}}
async function voiceInvite(names){names=[...new Set((names||[]).map(x=>String(x).trim()).filter(Boolean))].slice(0,15);if(!names.length){toast('قل أسماء اللي تبي تدعوهم');return false}
  if(live.joined&&!live.owner){toast('الدعوات من مدير الرحلة بس');speak('الدعوات من مدير الرحلة بس');return false}
  if(!live.joined){if(!myName())LS.set('rafiq.name','صاحب الرحلة');wiz.title='رحلة '+myName();wiz.dest=null;toast('📍 أجهّز الرحلة…');
    let ok=false;try{ok=await createTrip()}catch(e){}if(!ok){toast('ما قدرت أجهّز الرحلة، تأكد من النت وجرّب مرة ثانية');return false}}
  invq.grp=0;invq.list=names.map(n=>{const c=crewFind(n);return{n:c?c.n:n,p:c?c.p:'',s:c&&c.s?1:0,url:inviteUrl(c&&c.id),sent:false}});
  // أعضاء «مجموعتي»: الرابط يوصلهم إشعار على طول
  const done=[];await Promise.all(invq.list.map(async it=>{const c=crewFind(it.n);if(!c||!c.s)return;
    use('grp_invite');if(await grpPush(c,{t:'🚙 دعوة طلعة من '+(myName()||'ربعك'),b:'«'+(live.title||'طلعة')+'»'+(live.dest?' · الوجهة: '+live.dest.n:'')+'. اضغط هنا وانضم',u:it.url})){it.sent=true;it.push=true;done.push(it.n)}}));
  const left=invq.list.filter(x=>!x.sent);invq.next=left.length?left[0].n:'';setView('invq',true);const miss=left.filter(x=>!x.p).length;
  speak((done.length?'وصل إشعار الدعوة ل'+done.join(' و')+'. ':'')+(left.length?'جهّزت '+(left.length===1?'رابط ':left.length+' روابط ')+(done.length?'للباقين':'')+'. اضغط أرسل عند كل اسم'+(miss?'، وبعض الأسماء ما عندي رقمها':''):'وإذا فتحه بيدخل الرحلة على طول'));return true}
function invSend(i){const it=invq.list[i];if(!it)return;const msg=it.msg||inviteMsg(it.url);
  if(it.p){const u=(isPhone?'whatsapp://send?phone=':'https://wa.me/')+it.p+(isPhone?'&text=':'?text=')+encodeURIComponent(msg);if(isPhone)location.href=u;else{const w=window.open(u,'_blank','noopener');if(!w)copy(msg)}}
  else shareText('رفيق المشوار',msg);
  it.sent=true;const nx=invq.list.find(x=>!x.sent);invq.next=nx?nx.n:'';render()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&view==='invq'&&invq.next){const n=invq.next;setTimeout(()=>{toast('📨 الحين أرسل لـ'+n,4000);speak('الحين أرسل ل'+n)},500)}});
const saveTrip=()=>{if(!live.room)return;const o={v:3,room:live.room,key:live.keyStr,fp:live.fp,title:live.title,owner:live.owner,state:live.state==='member-wait'?'member':live.state,priv:live.privJ,me:live.meJ};
  if(live.owner)Object.assign(o,{gk:live.gkStr,ep:live.ep,roster:[...live.roster].map(([id,m])=>({id,n:m.n,pub:m.pub})),rej:[...live.rej],inv:[...live.inv].slice(-200)});else if(live.ic)o.ic=live.ic;
  return LS.set('rafiq.trip',JSON.stringify(o))};

// Capture the transport and room before asynchronous encryption. Never publish old room data in a new room.
async function pub(topic,obj){if(obj!==null&&!live.gk)return false;const room=live.room,cli=live.cli,epoch=roomEpoch;if(!room)return false;
  if(!cli||!cli.connected){live.pend[topic]=obj;return false}
  const data=obj===null?'':await enc(obj);if(room!==live.room||epoch!==roomEpoch||cli!==live.cli)return false;
  if(!cli.connected){live.pend[topic]=obj;return false}cli.publish(roomBase(room)+'/'+topic,data,{retain:true,qos:0});return true}
async function pubL(topic,obj){const room=live.room,cli=live.cli,epoch=roomEpoch;if(!room)return false;
  if(!cli||!cli.connected){live.pend['L:'+topic]=obj;return false}
  const data=obj===null?'':await encL(obj);if(room!==live.room||epoch!==roomEpoch||cli!==live.cli)return false;
  if(!cli.connected){live.pend['L:'+topic]=obj;return false}cli.publish(roomBase(room)+'/'+topic,data,{retain:true,qos:1});return true}
async function pubRaw(topic,str){if(!live.room)return false;if(!live.cli||!live.cli.connected){live.pend['R:'+topic]=str;return false}live.cli.publish(base()+'/'+topic,str,{retain:true,qos:1});return true}
async function flushPend(){const p=live.pend,epoch=roomEpoch;live.pend={};for(const t in p){if(epoch!==roomEpoch)return;try{if(t.startsWith('L:'))await pubL(t.slice(2),p[t]);else if(t.startsWith('R:'))await pubRaw(t.slice(2),p[t]);else await pub(t,p[t])}catch(_){if(epoch===roomEpoch&&!(t in live.pend))live.pend[t]=p[t]}}}

// وجهة الرحلة
const destIcon=d=>L.divIcon({className:'',html:`<div class="flagmk"><span>${esc(d.n)}</span><b><svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/></svg></b></div>`,iconSize:null,iconAnchor:[0,0]});
function placeDest(d){if(!d){if(live.destMk){map.removeLayer(live.destMk);live.destMk=null}return}
  if(!live.destMk){live.destMk=L.marker([d.la,d.ln],{icon:destIcon(d),zIndexOffset:950}).addTo(map);live.destMk.on('click',()=>{if(live.dest&&myPos)routeTo(myPos,[live.dest.la,live.dest.ln],'الطريق إلى '+live.dest.n)})}
  else{live.destMk.setLatLng([d.la,d.ln]);live.destMk.setIcon(destIcon(d))}}
function setDest(d){const nd={n:String(d.n||'نقطة التجمّع').slice(0,50),la:+(+d.la).toFixed(6),ln:+(+d.ln).toFixed(6),by:myName(),from:myId,t:Date.now()};
  live.dest=nd;placeDest(nd);pub('dest',nd);setView('trip');offTip([nd.la,nd.ln]);toast('صارت «'+nd.n+'» نقطة التجمّع للجميع')}
function startPick(){live.picking=true;pickHintTx('اضغط على مكان التجمّع في الخريطة');$('pickHint').hidden=false;card.classList.remove('open')}
function endPick(){live.picking=false;$('pickHint').hidden=true}

// الأعضاء
function memberIcon(m){const stale=Date.now()-m.t>180000;return L.divIcon({className:'',html:`<div class="mk ${stale?'stale':''} " style="--c:${m.c}"><b>${esc(m.n[0]||'؟')}</b><span>${esc(m.n)}</span></div>`,iconSize:null,iconAnchor:[0,0]})}
const MEET_R=150;
// الوقت المتوقع للوصول: بسرعته الحالية إذا يمشي، وإلا تقدير (سيارة للبعيد، مشي للقريب)
function etaTo(ll,dst,v){const d=hav(ll,dst);if(d<MEET_R)return 'وصل';const road=d*1.3;if(v>2)return 'تقريباً '+fmtT(road/v);return 'تقريباً '+(d>2500?fmtT(road/(55/3.6))+' بالسيارة':fmtT(road/WALK)+' مشي')}
function upsertMember(id,d){if(!d||!RafiqData.ll([d.la,d.ln]))return;const la=d.la,ln=d.ln;
  const prev=live.members.get(id);
  const m={id,n:String(d.n||'رفيق').slice(0,24),c:/^#[0-9a-f]{6}$/i.test(d.c)?d.c:'#888888',la,ln,a:+d.a||0,t:+d.t||Date.now(),s:!!d.s,mk:prev&&prev.mk,anchor:prev&&prev.anchor,mvT:prev?prev.mvT:(+d.t||Date.now()),far:prev&&prev.far,stopA:prev&&prev.stopA,lost:prev&&prev.lost,v:Math.max(0,+d.v||0),arr:prev&&prev.arr};trackMove(m,[la,ln],m.t);
  if(live.dest){const inn=hav([la,ln],[live.dest.la,live.dest.ln])<MEET_R;if(inn&&prev&&!prev.arr&&prev.at!==live.dest.t){toast('✅ '+m.n+' وصل «'+live.dest.n+'»',5000);try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}}m.arr=inn;m.at=inn?live.dest.t:(prev&&prev.at)}
  if(!m.mk){m.mk=L.marker([la,ln],{icon:memberIcon(m),zIndexOffset:800}).addTo(map);m.mk.on('click',()=>{const x=live.members.get(id);if(!x)return;
      const box=document.createElement('div');box.className='pop';box.innerHTML=`<b>${esc(x.n)}</b><br>${myPos?esc(fmtD(hav(myPos,[x.la,x.ln]))+' · '+bearing(myPos,[x.la,x.ln])):''}<br>${ago(x.t)}`;
      if(myPos){const g=document.createElement('button');g.textContent='دلّني عليه';g.onclick=()=>{map.closePopup();routeTo(myPos,[x.la,x.ln],'الطريق إلى '+x.n)};box.appendChild(g)}
      {const c=document.createElement('button');c.textContent='🧭 بوصلة';c.onclick=()=>{map.closePopup();cmpOpen([x.la,x.ln],x.n,id)};box.appendChild(c)}
      {const c=document.createElement('button');c.textContent='🚗 الطريق له';c.onclick=()=>{map.closePopup();if(!myPos)return toast('جاري تحديد موقعك');routeTo(myPos,[+x.la,+x.ln],'طريقي إلى '+x.n)};box.appendChild(c)}
      L.popup().setLatLng([x.la,x.ln]).setContent(box).openOn(map)})}
  else{m.mk.setLatLng([la,ln]);m.mk.setIcon(memberIcon(m))}
  live.members.set(id,m);
  if(!prev&&live.joined)toast(m.n+' انضم للرحلة');
  refresh(true)}
function removeMember(id){const m=live.members.get(id);if(m){map.removeLayer(m.mk);live.members.delete(id);refresh(true)}}

async function onMsg(topic,payload){if(!live.room||!topic.startsWith(base()+'/')||payload.length>400000)return;const epoch=roomEpoch,active=()=>epoch===roomEpoch,parts=topic.split('/'),kind=parts[3],str=payload.toString(),id=parts[4];
  try{
    if(kind==='info'){if(!str)return;const d=await decL(str);
      // نتأكد إن المعلومات من صاحب المجموعة الحقيقي: بصمة مفتاحه لازم تطابق اللي في الرابط
      if(!active()||!d?.opub||await fpOf(d.opub)!==live.fp||!active())return;
      if(!live.opub){const pub=await impPub(d.opub);if(!active())return;live.opubJ=d.opub;live.opub=pub;live.oid=String(d.oid||'')}
      live.title=String(d.title||'').slice(0,50);live.by=String(d.by||'').slice(0,24);if(live.state!=='none')saveTrip();
      if(live.grantRaw){const g=live.grantRaw;live.grantRaw=null;await onGrant(g)}
      if(!active())return;updateJoinModal();refresh(true);return}
    if(kind==='g'){if(id!==myId)return;if(!str)return;let g=str;
      // الموافقة فيها مفتاح صاحب الرحلة العام: نتحقق منه ببصمة الرابط، فما نحتاج رسالة «info» عشان نفك الموافقة
      if(g[0]==='O'){const bar=g.indexOf('|'),xy=g.slice(1,bar).split('.');g=g.slice(bar+1);
        if(!live.opub&&xy.length===2){const oj={x:xy[0],y:xy[1]};if(await fpOf(oj)===live.fp&&active()){const pub=await impPub(oj);if(!active())return;live.opubJ=oj;live.opub=pub}}}
      if(!active())return;if(!live.opub||!live.priv){live.grantRaw=g;return}return onGrant(g)}
    if(kind==='req'){if(!live.owner||!id||id===myId)return;
      if(!str){live.reqs.delete(id);refresh(true);return}
      const d=await decL(str);if(!active()||!d?.pub||!d.pub.x)return;const n=String(d.n||'رفيق').slice(0,24);
      if(live.roster.has(id)){const r=live.roster.get(id);if(r.pub&&r.pub.x===d.pub.x)return}
      if(live.rej.has(id))return;
      {const c=String(d.ic||''),iv=c&&live.inv.get(c);
       if(!iv||(!iv.m&&iv.by&&iv.by!==id)){if(!live.blk)live.blk=new Set();if(!live.blk.has(id)){live.blk.add(id);
           await sendGrant(id,{st:'fwd',to:{n,pub:d.pub}});if(!active())return;await pubRaw('req/'+id,'');toast('🚫 '+n+' حاول يدخل برابط منقول أو قديم، ورفضته تلقائياً. إذا تبيه أرسل له رابط دعوة جديد',8000)}return}
       if(!iv.by&&!iv.m){iv.by=id;saveTrip()}
       // عضو من «مجموعتي» ورابطه باسمه: يدخل على طول بدون انتظار موافقة
       if(iv.f&&iv.f===id){live.reqs.set(id,{n,pub:d.pub,t:+d.t||Date.now(),s:window.subOk?subOk(d.s):null});await approveReq(id);return}}
      const isNew=!live.reqs.has(id);live.reqs.set(id,{n,pub:d.pub,t:+d.t||Date.now(),s:window.subOk?subOk(d.s):null});
      if(isNew){toast('🙋 '+n+' يطلب الانضمام للرحلة',6000);try{navigator.vibrate&&navigator.vibrate([120,80,120])}catch(e){}}
      refresh(true);return}
    if(kind==='bye'){if(!live.owner||!id||!str)return;const d=await decL(str);if(active()&&live.roster.has(id)&&d?.from===id){removeFromGroup(id,true)}return}
    if(kind==='va'){if(!str||!id||id===myId||live.state!=='member')return;const d=await dec(str);if(active()&&d&&window.wvAck)wvAck(id,d);return}
    if(kind==='vv'){if(!str||!id||id===myId||live.state!=='member')return;const d=await dec(str);if(active()&&d&&typeof d.d==='string'&&d.d.length<=150000&&typeof d.id==='string'&&Math.abs(Date.now()-(+d.t||0))<180000&&window.wvGot)wvGot(id,d);return}
    if(kind==='v'){if(!str||!id||id===myId||live.state!=='member')return;const d=await dec(str);if(active()&&d&&typeof d.d==='string'&&d.d.length<220000&&Math.abs(Date.now()-(+d.t||0))<180000)wtGot(id,d);return}
    // اللايف (44-live.js): الإعلان والطلبات والموافقات والمسارات
    if(kind==='lv'||kind==='lr'||kind==='lg'||kind==='lp'||kind==='lc'){if(live.state==='member'&&window.lvMsg)await lvMsg(kind,id,str);return}
    // بيانات المجموعة: نحفظ آخر نسخة، ونفكها إذا عندنا المفتاح الصحيح
    if(kind==='m'||kind==='p'||kind==='dest'){live.raw.set(topic,str);return applyRaw(topic,str)}
  }catch(e){}}
async function applyRaw(topic,str){const epoch=roomEpoch,ep=live.ep;if(!live.room||!topic.startsWith(base()+'/'))return;const parts=topic.split('/'),kind=parts[3],id=parts[4];
  try{
    if(kind==='m'){if(!id||id===myId)return;if(!str)return removeMember(id);if(!live.roster.has(id))return removeMember(id);const d=await dec(str);if(epoch===roomEpoch&&ep===live.ep)upsertMember(id,d)}
    else if(kind==='p'){if(!id)return;if(!str)return removePoi(id);const d=await dec(str);if(epoch===roomEpoch&&ep===live.ep)upsertPoi(id,d)}
    else if(kind==='dest'){if(!str){if(live.dest){live.dest=null;placeDest(null);toast('انلغت نقطة التجمّع');refresh(true)}return}
      const d=await dec(str);if(epoch!==roomEpoch||ep!==live.ep||!d||!RafiqData.ll([d.la,d.ln]))return;const la=d.la,ln=d.ln;const isNew=!live.dest||live.dest.t!==d.t;
      live.dest={n:String(d.n||'نقطة التجمّع').slice(0,50),la,ln,by:String(d.by||'').slice(0,24),from:d.from,t:+d.t||0};placeDest(live.dest);offTip([la,ln]);
      if(isNew&&d.from!==myId&&live.joined)toast((d.by||'أحد الربع')+' حدد نقطة التجمّع: '+live.dest.n,5000);refresh(true)}
  }catch(e){}}
const poiData=p=>({k:p.k,n:p.n,la:p.la,ln:p.ln,by:p.by,from:p.from,t:p.t});
async function reapplyAll(){const epoch=roomEpoch;for(const [t,v] of live.raw){if(epoch!==roomEpoch)return;await applyRaw(t,v)}}
// رسالة صاحب المجموعة لي وحدي: قبول (مع مفتاح المجموعة) أو رفض أو طرد أو إنهاء
async function onGrant(str){const epoch=roomEpoch;let d;if(!['pending','member-wait','member'].includes(live.state))return;try{d=await aesD(await pairKey(live.priv,live.opub),str)}catch(e){try{errLog('trip','grant decrypt failed')}catch(_){}return}
  if(epoch!==roomEpoch||!d||!d.st)return;
  if(d.st==='ok'){const newEp=d.ep;if(typeof d.gk!=='string'||!Number.isSafeInteger(newEp)||newEp<1||newEp<live.ep||!Array.isArray(d.roster)||d.roster.length>1000)return;const wasPending=live.state==='pending',first=live.state!=='member',epChanged=newEp!==live.ep;
    const key=await impAes(d.gk);if(epoch!==roomEpoch)return;live.gk=key;live.gkStr=d.gk;live.ep=newEp;
    live.roster=new Map((d.roster||[]).filter(r=>r&&r.id).map(r=>[String(r.id),{n:String(r.n||'رفيق').slice(0,24)}]));
    if(d.title)live.title=String(d.title).slice(0,50);if(d.by&&!live.by)live.by=String(d.by).slice(0,24);
    for(const id of [...live.members.keys()])if(!live.roster.has(id))removeMember(id);
    live.state='member';saveTrip();await reapplyAll();if(epoch!==roomEpoch)return;
    if(first){$('joinModal').hidden=true;acceptTrip();radioTone('rx');try{navigator.vibrate&&navigator.vibrate([120,80,200])}catch(e){}toast(wasPending?'✅ '+(live.by||'صاحب الرحلة')+' وافق على انضمامك لطلعة «'+(live.title||'الطلعة')+'». الحين تشوف الربع ويشوفونك':'✅ انضممت لطلعة «'+(live.title||'الطلعة')+'»',7000)}
    else if(epChanged){live.lastSent=0;maybeSend(true);for(const p of live.pois.values())if(p.from===myId)pub('p/'+p.id,poiData(p))}
    refresh(true);return}
  const msg={fwd:'🚫 هذا الرابط منقول أو مستخدم من قبل. اطلب من مدير الرحلة يرسل لك رابط دعوة خاص فيك',no:'❌ صاحب الرحلة ما وافق على طلب الانضمام',out:'🚫 صاحب الرحلة شالك من الرحلة',end:'🚫 صاحب الرحلة أنهى الرحلة'}[d.st];
  if(!msg)return;toast(msg,7000);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
  closeRoom(true);$('joinModal').hidden=true;setView('home')}
// ---- أدوات صاحب المجموعة ----
async function sendGrant(id,body){const epoch=roomEpoch,r=live.roster.get(id)||live.reqs.get(id)||body.to,pubJ=(r&&r.pub)||(body.to&&body.to.pub),priv=live.ownPrivKey,oj=live.opubJ||live.meJ;
  if(!pubJ||!priv||!oj)return false;const b={...body},title=live.title,by=live.by||myName();delete b.to;
  const k=await pairKey(priv,await impPub(pubJ));if(epoch!==roomEpoch)return false;const data=await aesE(k,{...b,title,by,t:Date.now()});if(epoch!==roomEpoch)return false;
  return pubRaw('g/'+id,'O'+oj.x+'.'+oj.y+'|'+data)}
const rosterList=()=>[...live.roster].map(([id,m])=>({id,n:m.n}));
async function grantAll(){const epoch=roomEpoch;for(const id of live.roster.keys()){if(epoch!==roomEpoch)return;if(id!==myId)await sendGrant(id,{st:'ok',gk:live.gkStr,ep:live.ep,roster:rosterList(),title:live.title})}}
async function approveReq(id){const epoch=roomEpoch,r=live.reqs.get(id);if(!r)return;live.roster.set(id,{n:r.n,pub:r.pub});live.reqs.delete(id);saveTrip();
  await grantAll();if(epoch!==roomEpoch)return;await pubRaw('req/'+id,'');if(epoch!==roomEpoch)return;refresh(true);toast('جهّزت موافقة انضمام '+r.n+'، ينتظر الاتصال لاستلامها');
  // إذا جواله مسكّر: يوصله إشعار إنه انضم
  if(r.s)grpPush({s:r.s},{t:'✅ انضممت لطلعة «'+(live.title||'الطلعة')+'»',b:(live.by||myName()||'صاحب الرحلة')+' وافق على انضمامك. افتح رفيق المشوار تشوف الربع',u:'https://rafiqalmishwar.com/',k:'join',ttl:21600})}
async function rejectReq(id){const epoch=roomEpoch,r=live.reqs.get(id);if(!r)return;live.rej.add(id);live.reqs.delete(id);saveTrip();
  await sendGrant(id,{st:'no',to:r});if(epoch!==roomEpoch)return;await pubRaw('req/'+id,'');if(epoch!==roomEpoch)return;refresh(true);toast('رفضت طلب '+r.n)}
async function rotateKey(){const epoch=roomEpoch,raw=crypto.getRandomValues(new Uint8Array(16)),key=await impAes(raw);if(epoch!==roomEpoch)return false;live.gkStr=b64u(raw);live.gk=key;live.ep++;saveTrip();return true}
async function removeFromGroup(id,left){const epoch=roomEpoch,r=live.roster.get(id);if(!r||id===myId)return;live.roster.delete(id);
  if(!left)await sendGrant(id,{st:'out',to:r});
  if(epoch!==roomEpoch||!await rotateKey()||epoch!==roomEpoch)return;await grantAll();if(epoch!==roomEpoch)return;await pubRaw('m/'+id,'');if(epoch!==roomEpoch)return;removeMember(id);
  // نعيد نشر بياناتنا بالمفتاح الجديد
  live.lastSent=0;maybeSend(true);if(live.dest)await pub('dest',live.dest);for(const p of live.pois.values())if(p.from===myId)await pub('p/'+p.id,poiData(p));
  refresh(true);toast(left?(r.n+' طلع من الرحلة'):('شلت '+r.n+' من الرحلة، وما عاد يشوف شي'))}

function setStatus(s){live.status=s;refresh(true)}

