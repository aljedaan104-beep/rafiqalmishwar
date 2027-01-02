// رفيق المشوار: اللايف (القيست) داخل الطلعة — صوت وصورة لين 10 أشخاص، 20 دقيقة من بداية البث، وبعدها ينحذف
// أي واحد من الربع يفتح لايف ويصير مديره. يوصل للكل تنبيه، واللي يبي ينضم يطلب، والمدير يقبل أو يرفض أو يطرد.
// البث يمر على Cloudflare Realtime (SFU) بدون تسجيل. الإشارات (مين في اللايف ومساراته) مشفّرة بمفتاح الطلعة على نفس قناة الطلعة.
// لما يخلص اللايف: نمسح كل رسائله من القناة، ونقفل الكاميرا والمايك، وما يبقى شي في الجهاز.
(()=>{
'use strict';
if(typeof live==='undefined'||typeof wtOk!=='function')return;
const MAX=10,VBR=350000;
const LV={cur:null,htk:'',me:null,reqs:new Map(),okU:new Set(),all:new Set(),seen:'',wait:null,q:Promise.resolve(),tick:0,face:'user',open:false};
window.__lv=LV;
const $i=id=>document.getElementById(id);
const now=()=>Date.now();
const left=()=>LV.cur?Math.max(0,LV.cur.dl-now()):0;
const mmss=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const isHost=()=>!!(LV.cur&&LV.cur.host===myId);
const active=()=>!!(LV.cur&&left()>0);
async function api(op,body){let r;try{r=await RafiqConfig.workerFetch('/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,uid:myId,...body})})}catch(e){throw new Error('net')}
 let j={};try{j=await r.json()}catch(_){}if(!r.ok||j.error)throw new Error((j.error||('http'+r.status))+(j.error==='sfu'&&j.status?'_'+j.status:''));return j}
const ERR={not_found:'الخادم للحين على نسخة قديمة. انشر الخادم 9.7 من Cloudflare (Deploy)',sfu:'Cloudflare Realtime رفض الطلب. تأكد من REALTIME_APP_ID و REALTIME_APP_TOKEN',NotAllowedError:'اسمح لرفيق بالكاميرا والمايك من إعدادات الجوال',NotFoundError:'ما لقيت كاميرا أو مايك في الجهاز',NotReadableError:'الكاميرا مشغولة في تطبيق ثاني',worker_unavailable:'الخادم غير متاح هنا',live_off:'اللايف مو مفعّل للحين. صاحب المشروع يفعّله من Cloudflare',cap:'اللايف متوقف هالشهر، وصلنا حد الحماية. النداء والفيديو شغالين',full:'اللايف مليان (10 أشخاص)',ended:'اللايف خلص',kicked:'المدير طلّعك من اللايف',net:'ما قدرت أوصل، تأكد من الإنترنت',auth:'انتهت صلاحية الدخول، اطلب من جديد',rate:'طلبات كثيرة، انتظر دقيقة'};
const say=e=>{const m=String(e&&e.message||''),k=ERR[m]?m:/^sfu/.test(m)?'sfu':(e&&ERR[e.name])?e.name:'';toast('🔴 '+(ERR[k]||'ما قدرت، جرّب مرة ثانية')+' · رمز: '+String((e&&(e.message||e.name))||'؟').slice(0,40),9000)};
// ---------- قناة الطلعة ----------
// 35.3: اللايف يشتغل في مكانين: الطلعة (الافتراضي) أو دردشة المجموعة. X هو القناة الحالية، وما يتغيّر إلا واللايف مقفول
const TRIP={k:'trip',ok:()=>live.state==='member'&&!!live.room&&wtOk(),
 send:async(t,obj,retain)=>{if(!live.cli||!live.cli.connected)throw new Error('net');live.cli.publish(base()+'/'+t,obj===null?'':await enc(obj),{retain:retain!==false,qos:1})},
 clr:t=>{try{live.cli&&live.cli.connected&&live.cli.publish(base()+'/'+t,'',{retain:true,qos:1})}catch(_){}},dec:s=>dec(s)};
let X=TRIP;const CTX={trip:TRIP};
const send=(t,obj,retain)=>X.send(t,obj,retain),clr=t=>X.clr(t);
// قناة ثانية (دردشة المجموعة) تسجّل نفسها هنا. الإعلان عن لايف جديد يحوّل القناة لو ما فيه لايف شغّال
window.rfLiveReg=c=>{CTX[c.k]=c};window.rfLiveCtxK=()=>X.k;
function use(k){const c=CTX[k||'trip'];if(!c)return false;if(c===X)return true;if(LV.cur&&LV.cur.dl>Date.now())return false;X=c;return true}
async function annc(){if(!isHost())return;LV.cur.t=now();await send('lv',{id:LV.cur.id,host:myId,hn:LV.cur.hn,dl:LV.cur.dl,roster:LV.cur.roster,t:LV.cur.t})}
window.lvMsg=async function(kind,id,str,ck){
 {const c=CTX[ck||'trip'];if(!c)return;if(c!==X){if(LV.cur&&LV.cur.dl>Date.now()||kind!=='lv'||!str)return;X=c}}
 if(!X.ok())return;
 if(kind==='lv'){
  if(!str){if(LV.cur&&!isHost())end(true,'انتهى اللايف');return}
  let d;try{d=await X.dec(str)}catch(_){return}
  if(!d||typeof d.id!=='string'||!Array.isArray(d.roster))return;
  if(!(+d.dl>now())){clr('lv');if(LV.cur&&LV.cur.id===d.id)end(true);return} // لايف خلص: نمسح رسالته من القناة
  if(LV.cur&&LV.cur.id!==d.id&&LV.me){return} // أنا في لايف ثاني
  const isNew=!LV.cur||LV.cur.id!==d.id;
  if(isHost()&&LV.cur.id===d.id)return;
  LV.cur={id:d.id,host:String(d.host),hn:String(d.hn||'واحد من الربع').slice(0,24),dl:+d.dl,roster:d.roster.slice(0,MAX).map(r=>({u:String(r.u),n:String(r.n||'').slice(0,24),sid:String(r.sid||''),tk:String(r.tk||''),tr:(r.tr||[]).slice(0,2).map(t=>({name:String(t.name||''),kind:t.kind==='audio'?'audio':'video'}))}))};
  if(isNew&&LV.seen!==d.id&&d.host!==myId){LV.seen=d.id;radioTone('rx');try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(_){}toast('🔴 '+LV.cur.hn+' فتح لايف. اضغط 🔴 فوق عشان تنضم',7000)}
  if(!LV.me&&LV.cur.roster.some(r=>r.u===myId))clr('lp/'+myId); // بقايا دخول قديم (مثلاً بعد إعادة فتح التطبيق)
  if(LV.me)sync();paint();return}
 if(!LV.cur||!isHost()){ // رسالة لي من المدير
  if(kind==='lg'&&id===myId&&str){let d;try{d=await X.dec(str)}catch(_){return}if(!d||!LV.cur||d.id!==LV.cur.id)return;clr('lg/'+myId);
   if(d.no){LV.wait=null;toast('🔴 المدير ما قبل طلبك هالمرة',5000);paint()}
   else if(d.out){end(true,'🚫 المدير طلّعك من اللايف')}
   else if(d.atk&&LV.wait&&!LV.me)enter(d.atk)}
  return}
 // أنا المدير
 if(kind==='lr'&&id&&id!==myId){
  if(!str){LV.reqs.delete(id);paint();return}
  let d;try{d=await X.dec(str)}catch(_){return}if(!d||d.id!==LV.cur.id||!/^[A-Za-z0-9_-]{43}$/.test(String(d.h||'')))return;
  if(!LV.reqs.has(id)){radioTone('ok');toast('🙋 '+String(d.n||'واحد').slice(0,24)+' يبي ينضم للايف',5000)}
  LV.all.add(id);LV.reqs.set(id,{n:String(d.n||'رفيق').slice(0,24),h:String(d.h),t:+d.t||now()});paint();return}
 if(kind==='lp'&&id&&id!==myId){
  const R=LV.cur.roster;
  if(!str){LV.okU.delete(id);const i=R.findIndex(r=>r.u===id);if(i>=0){R.splice(i,1);await annc().catch(()=>{});sync();paint()}return}
  let d;try{d=await X.dec(str)}catch(_){return}if(!d||d.id!==LV.cur.id||!LV.okU.has(id))return;
  const m={u:id,n:String(d.n||'رفيق').slice(0,24),sid:String(d.sid||''),tk:String(d.tk||''),tr:(d.tr||[]).slice(0,2).map(t=>({name:String(t.name||''),kind:t.kind==='audio'?'audio':'video'}))};
  const i=R.findIndex(r=>r.u===id);if(i>=0)R[i]=m;else if(R.length<MAX)R.push(m);else return;
  await annc().catch(()=>{});sync();paint()}};
// ---------- WebRTC ----------
const Q=f=>{LV.q=LV.q.then(f,f);return LV.q};
async function media(){const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:{facingMode:LV.face,width:{ideal:480},height:{ideal:360},frameRate:{ideal:15,max:15}}});return st}
async function connect(sid,tk){
 const me={sid,tk,pc:null,st:null,tr:[],pulled:new Set(),mids:new Map(),streams:new Map(),mic:true,cam:true};LV.me=me;
 me.st=await media();
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});me.pc=pc;
 pc.ontrack=e=>{const mid=e.transceiver&&e.transceiver.mid,x=me.mids.get(mid);if(!x)return;let s=me.streams.get(x.u);if(!s){s=new MediaStream();me.streams.set(x.u,s)}s.addTrack(e.track);paint()};
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&LV.me===me)toast('🔴 الاتصال باللايف ضعيف',4000)};
 const tx=me.st.getTracks().map(t=>pc.addTransceiver(t,{direction:'sendonly'}));
 await pc.setLocalDescription(await pc.createOffer());
 const tracks=tx.map(t=>({mid:t.mid,trackName:myId+'-'+t.sender.track.kind+'-'+rnd(4),kind:t.sender.track.kind}));
 const j=await api('push',{id:LV.cur.id,dl:LV.cur.dl,sid,tk,sdp:{type:'offer',sdp:pc.localDescription.sdp},tracks});
 await pc.setRemoteDescription(j.sessionDescription);
 me.tr=tracks.map(t=>({name:t.trackName,kind:t.kind}));
 for(const t of tx)if(t.sender.track&&t.sender.track.kind==='video'){try{const p=t.sender.getParameters();p.encodings=p.encodings&&p.encodings.length?p.encodings:[{}];p.encodings[0].maxBitrate=VBR;p.encodings[0].maxFramerate=15;await t.sender.setParameters(p)}catch(_){}}
 return me}
function sync(){const me=LV.me;if(!me||!LV.cur)return;
 const want=[];for(const r of LV.cur.roster){if(r.u===myId||!r.sid)continue;for(const t of r.tr){const k=r.u+'|'+t.name;if(!me.pulled.has(k)){me.pulled.add(k);want.push({uid:r.u,sessionId:r.sid,tk:r.tk,trackName:t.name,kind:t.kind})}}}
 // اللي طلعوا من اللايف: نشيل صورهم ونقفل مساراتهم
 const inR=new Set(LV.cur.roster.map(r=>r.u)),gone=[];for(const [mid,x] of me.mids)if(!inR.has(x.u)){gone.push(mid);me.mids.delete(mid);me.streams.delete(x.u);for(const k of [...me.pulled])if(k.startsWith(x.u+'|'))me.pulled.delete(k)}
 if(gone.length)Q(()=>api('close',{id:LV.cur.id,dl:LV.cur.dl,sid:me.sid,tk:me.tk,mids:gone}).catch(()=>{}));
 if(want.length)Q(()=>pull(me,want));paint()}
async function pull(me,want){if(LV.me!==me||!LV.cur)return;
 try{const j=await api('pull',{id:LV.cur.id,dl:LV.cur.dl,sid:me.sid,tk:me.tk,tracks:want});
  for(const t of j.tracks||[]){if(t.errorCode||!t.mid)continue;const w=want.find(x=>x.trackName===t.trackName);if(w)me.mids.set(t.mid,{u:w.uid,kind:w.kind})}
  if(j.requiresImmediateRenegotiation&&j.sessionDescription){await me.pc.setRemoteDescription(j.sessionDescription);await me.pc.setLocalDescription(await me.pc.createAnswer());
   await api('reneg',{id:LV.cur.id,dl:LV.cur.dl,sid:me.sid,tk:me.tk,sdp:{type:'answer',sdp:me.pc.localDescription.sdp}})}}
 catch(e){for(const w of want)me.pulled.delete(w.uid+'|'+w.trackName);if(e&&e.message==='cap')say(e);else setTimeout(sync,5000)}}
// ---------- فتح ودخول وخروج ----------
async function start(){
 if(!X.ok())return toast(X.k==='chat'?'اللايف داخل الدردشة بس':'اللايف للربع داخل الطلعة بس');if(active())return show();
 if(!navigator.mediaDevices||!window.RTCPeerConnection)return toast('جهازك ما يدعم اللايف من المتصفح');
 LV.busy=true;paint();
 try{const j=await api('start',{});
  LV.cur={id:j.id,host:myId,hn:myName()||'أنا',dl:j.dl,roster:[]};LV.htk=j.htk;LV.okU=new Set([myId]);LV.all=new Set();LV.reqs.clear();LV.seen=j.id;
  const me=await connect(j.sid,j.tk);LV.cur.roster.push({u:myId,n:myName()||'المدير',sid:me.sid,tk:me.tk,tr:me.tr});
  await annc();window.rfCallPush&&rfCallPush('live');radioTone('tx');toast('🔴 فتحت لايف. وصل تنبيه للربع، وعندك 20 دقيقة',5000);show()}
 catch(e){const h=isHost();if(h){try{await api('end',{id:LV.cur.id,dl:LV.cur.dl,htk:LV.htk,sids:[]})}catch(_){}}stopMe();LV.cur=null;say(e)}
 LV.busy=false;paint()}
async function ask(){if(!active()||LV.me||LV.wait)return;
 const r=b64u(crypto.getRandomValues(new Uint8Array(24))),h=b64u(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(r))));
 LV.wait={r,h,t:now()};try{await send('lr/'+myId,{id:LV.cur.id,n:myName()||'رفيق',h,t:now()})}catch(e){LV.wait=null;say(e)}paint()}
function cancelAsk(){LV.wait=null;clr('lr/'+myId);paint()}
async function enter(atk){const w=LV.wait;if(!w||!LV.cur)return;LV.busy=true;paint();
 try{const j=await api('join',{id:LV.cur.id,dl:LV.cur.dl,atk,r:w.r});const me=await connect(j.sid,j.tk);LV.wait=null;clr('lr/'+myId);
  await send('lp/'+myId,{id:LV.cur.id,n:myName()||'رفيق',sid:me.sid,tk:me.tk,tr:me.tr});radioTone('ok');toast('🔴 دخلت اللايف',3000);sync()}
 catch(e){stopMe();LV.wait=null;clr('lr/'+myId);say(e)}LV.busy=false;paint()}
async function admit(u){const q=LV.reqs.get(u);if(!q||!isHost())return;
 if(LV.okU.size>=MAX)return toast('🔴 اللايف مليان (10 أشخاص)');
 try{const j=await api('admit',{id:LV.cur.id,dl:LV.cur.dl,htk:LV.htk,who:u,h:q.h});LV.okU.add(u);LV.reqs.delete(u);await send('lg/'+u,{id:LV.cur.id,to:u,atk:j.atk});clr('lr/'+u)}catch(e){say(e)}paint()}
async function deny(u){if(!isHost())return;LV.reqs.delete(u);try{await send('lg/'+u,{id:LV.cur.id,to:u,no:1})}catch(_){}clr('lr/'+u);paint()}
async function kick(u){if(!isHost()||u===myId)return;const r=LV.cur.roster.find(x=>x.u===u);
 try{await api('kick',{id:LV.cur.id,dl:LV.cur.dl,htk:LV.htk,who:u,vsid:r?r.sid:''})}catch(_){}
 LV.okU.delete(u);LV.cur.roster=LV.cur.roster.filter(x=>x.u!==u);try{await send('lg/'+u,{id:LV.cur.id,to:u,out:1})}catch(_){}await annc().catch(()=>{});sync();paint()}
function stopMe(){const me=LV.me;LV.me=null;if(!me)return;try{me.st&&me.st.getTracks().forEach(t=>t.stop())}catch(_){}try{me.pc&&me.pc.close()}catch(_){}me.streams.clear();me.mids.clear()}
// نهاية اللايف (أو خروجي منه). ما نخلي أي رسالة له في القناة
async function end(silent,msg){const c=LV.cur,host=isHost();
 if(host&&c){try{await api('end',{id:c.id,dl:c.dl,htk:LV.htk,sids:c.roster.map(r=>r.sid)})}catch(_){}
  clr('lv');for(const u of new Set([...LV.all,...LV.okU,...LV.reqs.keys()])){if(u===myId)continue;clr('lg/'+u);clr('lr/'+u);clr('lp/'+u)}}
 if(LV.me&&!host){clr('lp/'+myId)}if(LV.wait)clr('lr/'+myId);
 stopMe();LV.wait=null;LV.reqs.clear();LV.okU.clear();if(host)LV.all.clear();LV.htk='';
 if(host||!c||left()<=0||msg)LV.cur=null;
 if(msg)toast(msg,5000);else if(!silent)toast(host?'🔴 أنهيت اللايف، وانمسح من كل مكان':'🔴 طلعت من اللايف',4000);
 try{radioTone('end')}catch(_){}if(!LV.cur)hide();paint()}
function leave(){if(isHost())return end();const c=LV.cur;end(false);LV.cur=c&&left()>0?c:null;paint()}
// ---------- الواجهة ----------
function ui(){if($i('lvO'))return;
 const o=document.createElement('div');o.id='lvO';o.className='lvo';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','اللايف');
 o.innerHTML='<div class="lvh"><b id="lvT">🔴 لايف</b><span id="lvC" class="lvc">20:00</span><span id="lvN" class="lvn"></span><button class="ib sm" id="lvX" aria-label="صغّر اللايف">'+ico('x')+'</button></div><div id="lvR" class="lvr"></div><div id="lvG" class="lvg"></div><div id="lvP" class="lvp"></div><div id="lvB" class="lvb"></div><p class="fine lvf">اللايف 20 دقيقة من بدايته، ولين 10 أشخاص. ما ينسجّل في أي مكان، ولما يخلص ينمسح. انتبه: أي أحد يقدر يصوّر شاشته بجوال ثاني.</p>';
 document.body.appendChild(o);$i('lvX').onclick=hide;
 const pill=document.createElement('button');pill.id='lvPill';pill.className='lvpill';pill.hidden=true;pill.type='button';pill.onclick=show;document.body.appendChild(pill);
 const P=$i('wtP');if(P&&!$i('wtLive')){const b=document.createElement('button');b.type='button';b.id='wtLive';b.className='wtvid wtlive';b.onclick=()=>{if(!use('trip'))return toast('فيه لايف شغّال في دردشة المجموعة، خلّصه أول');WT.open=false;wtPaint();active()?show():start()};const v=$i('wtVid');P.insertBefore(b,v?v.nextSibling:null)}}
function show(){ui();LV.open=true;document.body.classList.add('lvopen');paint()}
function hide(){LV.open=false;document.body.classList.remove('lvopen');paint()}
function tile(u,n,s,mine){const d=document.createElement('div');d.className='lvt'+(mine?' lvme':'');d.dataset.u=u;d.dataset.k=s?s.getTracks().length:0;
 const v=document.createElement('video');v.playsInline=true;v.autoplay=true;v.muted=!!mine;v.setAttribute('playsinline','');if(s){v.srcObject=s;v.play&&v.play().catch(()=>{})}d.appendChild(v);
 const b=document.createElement('b');b.textContent=n+(u===(LV.cur&&LV.cur.host)?' 👑':'');d.appendChild(b);
 if(isHost()&&u!==myId){const k=document.createElement('button');k.type='button';k.className='lvk';k.textContent='طرد';k.onclick=()=>kick(u);d.appendChild(k)}
 if(!s||!s.getVideoTracks().length){const e=document.createElement('i');e.textContent=(n||'؟')[0];d.appendChild(e)}return d}
function paint(){
 const P=$i('wtLive');if(P){P.hidden=!wtOk();P.disabled=!!LV.busy;P.textContent=active()&&X!==TRIP?'🔴 فيه لايف في دردشة المجموعة':active()?(LV.me?'🔴 ارجع للايف · '+mmss(left()):'🔴 '+LV.cur.hn+' فاتح لايف · انضم'):'🔴 افتح لايف مع الربع (20 دقيقة)'}
 const pill=$i('lvPill');if(pill){pill.hidden=!(active()&&X.ok()&&!LV.open);pill.textContent='🔴 لايف · '+mmss(left())}
 const o=$i('lvO');if(!o)return;o.hidden=!(LV.open&&LV.cur);document.body.classList.toggle('lvopen',!o.hidden);if(o.hidden)return;
 const c=LV.cur,me=LV.me;$i('lvT').textContent='🔴 لايف '+c.hn;$i('lvC').textContent=mmss(left());$i('lvC').classList.toggle('low',left()<120000);$i('lvN').textContent=c.roster.length+'/'+MAX;
 // طلبات الانضمام (للمدير)
 const R=$i('lvR');R.innerHTML='';if(isHost())for(const [u,q] of LV.reqs){const d=document.createElement('div');d.className='lvq';d.innerHTML='<span>🙋 <b></b> يبي ينضم</span>';d.querySelector('b').textContent=q.n;
  const a=document.createElement('button');a.className='btn pri sm';a.textContent='قبول';a.onclick=()=>admit(u);const n=document.createElement('button');n.className='btn ghost sm';n.textContent='رفض';n.onclick=()=>deny(u);d.append(a,n);R.appendChild(d)}
 // الصور
 const G=$i('lvG'),keep=new Set();const list=me?[{u:myId,n:'أنا',s:me.st,mine:1},...c.roster.filter(r=>r.u!==myId).map(r=>({u:r.u,n:r.n,s:me.streams.get(r.u)}))]:[];
 G.className='lvg n'+Math.min(list.length,MAX);
 for(const x of list){keep.add(x.u);const old=G.querySelector('[data-u="'+CSS.escape(x.u)+'"]');const s=x.s||null;
  if(old&&old.querySelector('video').srcObject===s&&+old.dataset.k===(s?s.getTracks().length:0)&&!!old.querySelector('.lvk')===(isHost()&&x.u!==myId))continue;const t=tile(x.u,x.n,s,x.mine);if(old)G.replaceChild(t,old);else G.appendChild(t)}
 for(const el of [...G.children])if(!keep.has(el.dataset.u))el.remove();
 // قبل الدخول
 const Pp=$i('lvP');Pp.innerHTML='';if(!me){const p=document.createElement('div');p.className='lvpre';
  p.innerHTML='<b></b><small></small>';p.querySelector('b').textContent='🔴 '+c.hn+' فاتح لايف';p.querySelector('small').textContent='فيه '+c.roster.length+' من '+MAX+' · باقي '+mmss(left());
  const b=document.createElement('button');b.className='btn pri';if(LV.wait){b.textContent='ينتظر موافقة المدير… (ألغِ)';b.onclick=cancelAsk}else{b.textContent='🙋 اطلب تنضم';b.onclick=ask}b.disabled=!!LV.busy;p.appendChild(b);Pp.appendChild(p)}
 // الأزرار
 const B=$i('lvB');B.innerHTML='';if(me){const mk=(t,f,on)=>{const b=document.createElement('button');b.type='button';b.className='lvbtn'+(on===false?' off':'');b.textContent=t;b.onclick=f;B.appendChild(b)};
  mk(me.mic?'🎙 المايك':'🔇 المايك',()=>{me.mic=!me.mic;me.st.getAudioTracks().forEach(t=>t.enabled=me.mic);paint()},me.mic);
  mk(me.cam?'📷 الكاميرا':'🚫 الكاميرا',()=>{me.cam=!me.cam;me.st.getVideoTracks().forEach(t=>t.enabled=me.cam);paint()},me.cam);
  mk('🔄 لف',flip);mk(isHost()?'⏹ أنهِ اللايف':'🚪 اطلع',()=>isHost()?end():leave())}}
async function flip(){const me=LV.me;if(!me)return;LV.face=LV.face==='user'?'environment':'user';
 try{const n=await navigator.mediaDevices.getUserMedia({video:{facingMode:LV.face,width:{ideal:480},height:{ideal:360},frameRate:{ideal:15,max:15}}}),nt=n.getVideoTracks()[0];
  const s=me.pc.getSenders().find(x=>x.track&&x.track.kind==='video');if(s)await s.replaceTrack(nt);const ot=me.st.getVideoTracks()[0];if(ot){me.st.removeTrack(ot);ot.stop()}me.st.addTrack(nt);nt.enabled=me.cam;paint()}catch(_){toast('ما قدرت ألف الكاميرا')}}
// العدّاد: كل ثانية. لما تخلص الـ 20 دقيقة يقفل اللايف عند الكل
setInterval(()=>{if(!LV.cur){const p=$i('lvPill');if(p&&!p.hidden)p.hidden=true;return}
 if(left()<=0){const h=isHost();end(true,h?'🔴 خلصت الـ 20 دقيقة، وانقفل اللايف وانمسح':'🔴 خلصت الـ 20 دقيقة، وانقفل اللايف');return}
 if(!X.ok()){end(true);return}
 const c=$i('lvC');if(c)c.textContent=mmss(left());const p=$i('lvPill');if(p&&!p.hidden)p.textContent='🔴 لايف · '+mmss(left());const w=$i('wtLive');if(w&&LV.cur)paint()},1000);
{const o=window.wtPaint;if(typeof o==='function')window.wtPaint=function(){const r=o.apply(this,arguments);try{ui();paint()}catch(_){}return r}}
window.rfLive={start,show,hide,ask,leave,end,use,active,isHost:()=>isHost(),me:()=>!!LV.me,ctx:()=>X.k,left,hn:()=>LV.cur?LV.cur.hn:''};

// ---------- حماية اللايف من التصوير ----------
// 1) علامة مائية: اسم اللي يشاهد والوقت فوق الصور. لو صوّر ونشر يبان مين اللي صوّر
// 2) داخل تطبيق الجوال: أندرويد يمنع لقطة الشاشة والتسجيل طول ما اللايف مفتوح، وآيفون (ما يسمح بالمنع) يعرف اللقطة والتسجيل
//    فنبلّغ الكل «فلان صوّر الشاشة / يسجّل الشاشة»، ونغطّي الصور عند اللي يسجّل طول التسجيل
LV.rec=new Map();
const NC=window.Capacitor,SEC=(()=>{try{return NC&&NC.isNativePlatform&&NC.isNativePlatform()?NC.registerPlugin('RafiqSecure'):null}catch(_){return null}})();
function wmark(){const o=$i('lvO');if(!o)return;let w=$i('lvW');if(!w){w=document.createElement('div');w.id='lvW';w.setAttribute('aria-hidden','true');o.appendChild(w)}
 let t=(myName()||'رفيق')+' · ';try{t+=new Date().toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})}catch(_){t+=new Date().toTimeString().slice(0,5)}
 if(w.dataset.t===t)return;w.dataset.t=t;w.textContent='';for(let i=0;i<24;i++){const s=document.createElement('span');s.textContent=t;w.appendChild(s)}}
function recBar(){const o=$i('lvO');if(!o)return;let b=$i('lvRec');if(!b){b=document.createElement('div');b.id='lvRec';b.setAttribute('role','status');o.appendChild(b)}
 const ids=new Set((LV.cur&&LV.cur.roster||[]).map(r=>r.u));for(const u of [...LV.rec.keys()])if(!ids.has(u))LV.rec.delete(u);
 const n=[...LV.rec.values()];b.hidden=!n.length;b.textContent=n.length?'🔴 يسجّل الشاشة الحين: '+n.join('، '):''}
let secOn=false;
async function natSec(on){if(!SEC)return;try{const r=await SEC.set({on});if(on&&r&&r.captured)window.dispatchEvent(new CustomEvent('rfcap',{detail:{k:'rec',on:true}}))}catch(_){}}
setInterval(()=>{if(document.hidden&&!LV.cur)return;const o=$i('lvO'),on=!!(LV.open&&LV.cur&&o&&!o.hidden);if(on){wmark();recBar()}if(!LV.cur){LV.rec.clear();if(o)o.classList.remove('lvblur')}if(on!==secOn){secOn=on;natSec(on)}},1000);
let lastShot=0;
window.addEventListener('rfcap',async e=>{const d=e.detail||{},k=d.k==='rec'?'rec':'shot',on=d.on!==false;if(!LV.cur||!active())return;
 if(k==='rec'){const o=$i('lvO');if(o)o.classList.toggle('lvblur',on);if(on)toast('🔴 الشاشة تتسجّل: غطّينا صور اللايف عندك، وبلّغنا الربع',6000)}
 if(!LV.me)return;if(k==='shot'){if(now()-lastShot<4000)return;lastShot=now()}
 try{await send('lc/'+myId,{id:LV.cur.id,n:myName()||'رفيق',k,on,t:now()},false)}catch(_){}});
const lv0=window.lvMsg;
window.lvMsg=async function(kind,id,str,ck){if(kind!=='lc')return lv0(kind,id,str,ck);
 if(CTX[ck||'trip']!==X||!X.ok()||!str||!id||id===myId||!LV.cur)return;let d;try{d=await X.dec(str)}catch(_){return}
 if(!d||d.id!==LV.cur.id||Math.abs(now()-(+d.t||0))>120000)return;const n=String(d.n||'رفيق').slice(0,24);
 if(d.k==='rec'){if(d.on){LV.rec.set(id,n);toast('🔴 '+n+' يسجّل الشاشة',7000);try{radioTone('rx')}catch(_){}}else{LV.rec.delete(id);toast(n+' وقّف تسجيل الشاشة',4000)}recBar()}
 else{toast('📸 '+n+' صوّر الشاشة',7000);try{radioTone('rx')}catch(_){}}};
})();
