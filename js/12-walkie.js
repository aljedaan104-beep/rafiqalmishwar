// رفيق المشوار: اللاسلكي
// ================= اللاسلكي: محادثة صوتية جماعية لأعضاء الطلعة (اضغط مطولاً وتكلم) =================
// المايك والسماعة مقفلين افتراضياً: ما أحد ينجبر يتكلم أو يسمع. الصوت مشفّر بمفتاح المجموعة، ويوصل للي فاتحين التطبيق الحين بس، وما ينحفظ في الخادم.
const WT={mic:false,spk:false,ctx:null,rec:null,log:[],q:[],playing:null,unread:0,open:false,MAX:10,SR:8000};
const wtOk=()=>live.joined&&live.state==='member'&&!!live.gk;
function wtCtx(){try{if(!WT.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;WT.ctx=new C()}if(WT.ctx.state!=='running')WT.ctx.resume().catch(()=>{});return WT.ctx}catch(e){return null}}
function muEnc(x){const s=Math.max(-1,Math.min(1,x));const sg=s<0?0x80:0;let m=Math.min(32635,Math.abs(s)*32767)+132;let e=7;for(let k=0x4000;!(m&k)&&e>0;k>>=1)e--;const man=(m>>(e+3))&0x0F;return ~(sg|(e<<4)|man)&0xFF}
function muDec(u){u=~u&0xFF;const sg=u&0x80,e=(u>>4)&7,man=u&0x0F;let m=((man<<3)+132)<<e;m-=132;return(sg?-m:m)/32768}
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const b64d=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
// مخرج صوت اللاسلكي: ضاغط يرفع الصوت بدون تشويش
function wtOut(c){if(!WT.out||WT.outC!==c){const k=c.createDynamicsCompressor();k.threshold.value=-12;k.knee.value=6;k.ratio.value=10;k.attack.value=.002;k.release.value=.12;
  const g=c.createGain();g.gain.value=1.4*(window.VOL||1);k.connect(g);g.connect(c.destination);WT.out=k;WT.outG=g;WT.outC=c}return WT.out}
// نغمات النداء بأسلوب أجهزة اللاسلكي الأمنية (مولّدة بالكود)
function rTone(c,t,f0,f1,d,v,type){const o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;
  o.type=type||'square';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+d-.01);g.gain.linearRampToValueAtTime(0,t+d);
  o.connect(lp);lp.connect(g);g.connect(wtOut(c));o.start(t);o.stop(t+d+.02)}
function rNoise(c,t,d,v){const n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;
  const s=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=2200;bp.Q.value=.7;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(bp);bp.connect(g);g.connect(wtOut(c));s.start(t)}
function radioTone(kind){const c=wtCtx();if(!c)return 0;try{const t=c.currentTime+.02,V=.55;
  if(kind==='tx'){rTone(c,t,1750,1750,.07,V);rTone(c,t+.09,2350,2350,.07,V);rTone(c,t+.18,1750,1750,.07,V);rTone(c,t+.27,2350,2350,.11,V);return 420}
  if(kind==='rx'){rNoise(c,t,.16,.5);rTone(c,t+.14,1200,2600,.12,V);rTone(c,t+.27,2600,2600,.06,V);return 360}
  if(kind==='end'){rTone(c,t,2600,1200,.09,V);rTone(c,t+.1,1500,1500,.05,V*.8);rNoise(c,t+.16,.22,.45);return 420}
  if(kind==='ok'){rTone(c,t,1400,1400,.06,V,'sine');rTone(c,t+.09,2100,2100,.08,V,'sine');return 200}}catch(e){}return 0}
function wtBeep(){radioTone('ok')}
async function wtMic(on){if(!on){WT.mic=false;return wtPaint()}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('جهازك ما يدعم المايك من المتصفح');return}
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop());WT.mic=true;wtCtx();toast('🎙 المايك مفتوح: اضغط الزر مطولاً وتكلم')}
  catch(e){WT.mic=false;toast('ما سمح الجوال للمايك. فعّله من إعدادات المتصفح للموقع',4500)}wtPaint()}
function wtSpk(on){WT.spk=on;if(on){wtCtx();radioTone('ok');WT.unread=0;toast('🔊 السماعة شغالة: بتسمع الربع')}else{WT.q=[];if(WT.playing){try{WT.playing.stop()}catch(e){}WT.playing=null}}wtPaint()}
async function wtVoiceSend(){if(!WT.mic)await wtMic(true);if(!WT.mic)return;speak('تكلّم بعد النغمة',()=>setTimeout(()=>wtStart(true),150))}
async function wtStart(vad){if(WT.rec)return;use(vad===true?'walkie_voice':'walkie');if(!WT.mic)return toast('افتح المايك أول');if(!wtOk())return;vmStop();try{speechSynthesis.cancel()}catch(e){}
  const r={buf:[],sr:0,stop:false,t0:Date.now(),vad:vad===true,heard:false,loud:0};WT.rec=r;wtPaint();
  try{const c=wtCtx();r.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(r.stop){r.st.getTracks().forEach(t=>t.stop());WT.rec=null;return wtPaint()}
    r.sr=c.sampleRate;r.src=c.createMediaStreamSource(r.st);r.pr=c.createScriptProcessor(4096,1,1);
    r.pr.onaudioprocess=e=>{if(r.stop)return;const d=e.inputBuffer.getChannelData(0);r.buf.push(new Float32Array(d));
      if(r.vad&&!r.ending){const now=Date.now();let q=0;for(let i=0;i<d.length;i+=4)q+=d[i]*d[i];const rms=Math.sqrt(q/(d.length/4));
        if(now-r.t0>700&&rms>.02){r.heard=true;r.loud=now}if((r.heard&&now-r.loud>1600)||(!r.heard&&now-r.t0>6000)){r.ending=true;setTimeout(wtStop,0)}}};r.src.connect(r.pr);r.pr.connect(c.destination);
    radioTone('tx');try{navigator.vibrate&&navigator.vibrate([40,40,40])}catch(e){}
    r.tm=setTimeout(()=>wtStop(),WT.MAX*1000);r.iv=setInterval(wtPaint,250)}
  catch(e){WT.rec=null;wtPaint();toast('تعذّر تشغيل المايك')}}
async function wtStop(){const r=WT.rec;if(!r)return;r.stop=true;if(!r.pr){return}WT.rec=null;clearTimeout(r.tm);clearInterval(r.iv);
  try{r.src.disconnect();r.pr.disconnect()}catch(e){}r.st.getTracks().forEach(t=>t.stop());radioTone('end');vmLater(1500);
  if(r.vad&&!r.heard){wtPaint();return toast('ما سمعت كلام، ما أرسلت شي')}
  const n=r.buf.reduce((a,b)=>a+b.length,0);if(n<r.sr*.4){wtPaint();return toast('اضغط مطولاً وأنت تتكلم')}
  const all=new Float32Array(n);let o=0;for(const b of r.buf){all.set(b,o);o+=b.length}
  {let pk=0;for(let i=0;i<n;i++){const a=Math.abs(all[i]);if(a>pk)pk=a}const gn=pk>0?Math.min(5,.92/pk):1;if(gn>1.05)for(let i=0;i<n;i++)all[i]*=gn}
  const ratio=r.sr/WT.SR,len=Math.min(Math.floor(n/ratio),WT.SR*WT.MAX),u=new Uint8Array(len);
  for(let i=0;i<len;i++){const a=Math.floor(i*ratio),b=Math.min(n,Math.floor((i+1)*ratio));let sm=0;for(let j=a;j<b;j++)sm+=all[j];u[i]=muEnc(sm/Math.max(1,b-a))}
  const msg={n:myName()||'رفيق',c:myColor,t:Date.now(),d:b64e(u)};
  WT.log.unshift({id:myId,n:'أنا',t:msg.t,u,mine:true});WT.log.length=Math.min(WT.log.length,12);
  try{if(!live.cli||!live.cli.connected)throw 0;live.cli.publish(base()+'/v/'+myId,await enc(msg),{retain:false,qos:0});toast('📻 وصلت رسالتك للربع');window.rfCallPush&&rfCallPush('call')}catch(e){toast('ما انرسلت، تأكد من الإنترنت')}wtPaint()}
function wtGot(id,d){let u;try{u=b64d(d.d)}catch(e){return}const it={id,n:String(d.n||'رفيق').slice(0,24),t:+d.t||Date.now(),u};
  WT.log.unshift(it);WT.log.length=Math.min(WT.log.length,12);
  if(WT.spk||VM.on){WT.q.push(it);wtNext()}else{if(!WT.open)WT.unread++;radioTone('rx');try{navigator.vibrate&&navigator.vibrate([60,60,60])}catch(e){}toast('📻 '+it.n+' ينادي. افتح اللاسلكي وشغّل السماعة تسمعه',5000)}wtPaint();if(view==='trip')refresh(true)}
function wtPlay(it,done){const c=wtCtx();if(!c){done&&done();return}
  const sr=c.sampleRate,ratio=sr/WT.SR,len=Math.floor(it.u.length*ratio),buf=c.createBuffer(1,len,sr),ch=buf.getChannelData(0);
  for(let i=0;i<len;i++){const x=i/ratio,a=Math.floor(x),f=x-a,p=muDec(it.u[a]),q=a+1<it.u.length?muDec(it.u[a+1]):p;ch[i]=p+(q-p)*f}
  {let pk=0;for(let i=0;i<len;i+=2){const a=Math.abs(ch[i]);if(a>pk)pk=a}const gn=pk>0?Math.min(6,.95/pk):1;if(gn>1.05)for(let i=0;i<len;i++)ch[i]*=gn}
  const s=c.createBufferSource();s.buffer=buf;const g=c.createGain();g.gain.value=2.2;s.connect(g);g.connect(wtOut(c));
  WT.playing=s;WT.now=it.n;wtPaint();vmStop();s.onended=()=>{const w=radioTone('end');setTimeout(()=>{if(WT.playing===s){WT.playing=null;WT.now=''}wtPaint();done&&done()},w)};
  const w=radioTone('rx');setTimeout(()=>{try{s.start()}catch(e){}},w+40)}
function wtNext(){if(WT.playing||!WT.q.length)return;wtPlay(WT.q.shift(),()=>setTimeout(wtNext,250))}
function wtAgo(t){const m=Math.round((Date.now()-t)/6e4);return m<1?'الحين':'قبل '+m+' د'}
function wtPaint(){const fab=$('wtFab'),P=$('wtP');if(!fab||!P)return;const ok=wtOk();fab.hidden=!ok;document.body.classList.toggle('hasWt',ok);
  if(!ok){P.hidden=true;WT.open=false;return}
  fab.classList.toggle('talk',!!(WT.playing||WT.rec));const bd=fab.querySelector('i');bd.textContent=WT.unread>9?'9+':WT.unread||'';bd.hidden=!WT.unread;
  fab.classList.toggle('on',WT.mic||WT.spk);P.hidden=!WT.open;if(!WT.open)return;
  $('wtMicB').setAttribute('aria-pressed',WT.mic);$('wtMicB').querySelector('b').textContent=WT.mic?'المايك مفتوح':'المايك مقفول';
  $('wtSpkB').setAttribute('aria-pressed',WT.spk);$('wtSpkB').querySelector('b').textContent=WT.spk?'السماعة شغالة':'السماعة مقفلة';
  const pt=$('wtPtt');pt.disabled=!WT.mic;pt.classList.toggle('rec',!!WT.rec);
  const left=WT.rec?Math.max(0,WT.MAX-Math.floor((Date.now()-WT.rec.t0)/1000)):0;
  pt.querySelector('b').textContent=!WT.mic?'افتح المايك عشان تتكلم':WT.rec?'أتكلم… فك الزر للإرسال ('+left+')':'اضغط مطولاً وتكلم';
  $('wtSt').textContent=WT.playing?'🔊 '+WT.now+' يتكلم…':WT.spk?'تسمع الربع أول ما يتكلمون':'السماعة مقفلة: الرسائل تنحفظ هنا وتسمعها متى ما بغيت';
  const L=$('wtL');L.innerHTML=WT.log.length?'':'<p class="fine">ما فيه رسائل للحين</p>';
  WT.log.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='wti'+(it.mine?' mine':'');b.innerHTML='<span>▶</span><b></b><small></small>';
    b.querySelector('b').textContent=it.n;if(it.vid){b.querySelector('span').textContent='🎥';b.querySelector('small').textContent=wtAgo(it.t)+' · فيديو '+it.dur+' ث'+(it.mine?(it.seen&&it.seen.length?' · وصل لـ '+it.seen.join('، '):' · ما وصل أحد للحين'):'');b.onclick=()=>wvPlay(it)}else{b.querySelector('small').textContent=wtAgo(it.t)+' · '+Math.max(1,Math.round(it.u.length/WT.SR))+' ث';b.onclick=()=>{wtCtx();wtPlay(it)}}L.appendChild(b)})}
function wtUI(){if($('wtFab'))return;
  const f=document.createElement('button');f.id='wtFab';f.className='wtfab';f.hidden=true;f.setAttribute('aria-label','اللاسلكي: محادثة صوتية مع الربع');
  f.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="7" width="12" height="15" rx="2.5"/><path d="M9 7 8 2"/><path d="M9.5 12h5M9.5 15h5"/><circle cx="12" cy="18.5" r=".6" fill="currentColor"/></svg><i hidden></i>';
  f.onclick=()=>{WT.open=!WT.open;if(WT.open)WT.unread=0;wtPaint()};document.body.appendChild(f);
  const P=document.createElement('div');P.id='wtP';P.className='wtp';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-label','اللاسلكي');
  P.innerHTML=`<div class="wth"><b>📻 اللاسلكي مع الربع</b><button class="ib sm" id="wtX" aria-label="إغلاق">${ico('x')}</button></div>
  <div class="wtt"><button type="button" id="wtMicB" aria-pressed="false"><span>🎙</span><b></b></button><button type="button" id="wtSpkB" aria-pressed="false"><span>🔈</span><b></b></button></div>
  <button type="button" class="wtptt" id="wtPtt"><span class="wtdot"></span><b></b></button>
  <button type="button" class="wtvid" id="wtVid">🎥 صوّر فيديو 10 ثواني وأرسله للربع</button>
  <p class="wtst" id="wtSt"></p><div class="wtl" id="wtL"></div>
  <p class="fine">ما أحد يسمعك إلا اللي فاتحين السماعة، ولا أحد ينجبر يتكلم. الصوت والفيديو مشفّرين، ويوصلون للي فاتحين التطبيق الحين، والرسالة لين ${WT.MAX} ثواني.</p>`;
  document.body.appendChild(P);
  $('wtX').onclick=()=>{WT.open=false;wtPaint()};$('wtVid').onclick=()=>wvOpen();$('wtMicB').onclick=()=>wtMic(!WT.mic);$('wtSpkB').onclick=()=>wtSpk(!WT.spk);
  const pt=$('wtPtt');pt.addEventListener('pointerdown',e=>{e.preventDefault();try{pt.setPointerCapture(e.pointerId)}catch(_){}wtStart()});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>pt.addEventListener(ev,()=>wtStop()));pt.addEventListener('contextmenu',e=>e.preventDefault());
  let was=false;setInterval(()=>{if(document.hidden)return;const ok=wtOk();if(ok!==was){was=ok;if(!ok){WT.mic=false;WT.spk=false;WT.log.forEach(x=>{if(x.url)URL.revokeObjectURL(x.url)});WT.log=[];if(window.wvClose)wvClose();WT.q=[];WT.unread=0;if(WT.rec)wtStop()}wtPaint()}},1000)}
let connectJob=null,connectRetry=0,cancelConnectAttempt=null;
// جسر الوسيطين: كان كل جوال يتصل بأول وسيط يشتغل عنده، فلو صاحب الرحلة على وسيط والعضو (مثلاً على 4G) على الثاني ما يوصلهم شي من بعض.
// الحين بعد ما نتصل بالأول نتصل بالثاني بعد: كل نشر يروح للاثنين، ونستقبل من الاثنين مع حذف المكرر
const brSeen=new Map();
// فحص الاتصال (يطلع في شاشة انتظار الموافقة): حالة كل وسيط، وكم رسالة وصلت من الرحلة
const DG=window.__dg={b:{},n:0,lib:''};const dgK=u=>/emqx/.test(u)?'1':'2';
function brDup(t,b,src){const s=String(b),k=t+'|'+s.length+'|'+s.slice(0,64)+s.slice(-64),now=Date.now(),o=brSeen.get(k);
  if(o&&o.src!==src&&now-o.t<60000){brSeen.delete(k);return true}brSeen.set(k,{src,t:now});
  if(brSeen.size>800)for(const [x,v] of brSeen)if(now-v.t>60000)brSeen.delete(x);return false}
function brBridge(cli,used,room,active){const other=BROKERS.find(u=>u!==used);if(!other||cli._c2)return;const M=window.mqtt.connect?window.mqtt:window.mqtt.default;let c2;
  try{c2=M.connect(other,{clientId:'rafiq_'+myId+'_'+rnd(4),clean:true,keepalive:30,reconnectPeriod:8000,connectTimeout:9000})}catch(_){return}cli._c2=c2;
  const pub0=cli.publish.bind(cli),end0=cli.end.bind(cli);
  cli.publish=(t,d,o,cb)=>{try{if(c2.connected)c2.publish(t,d,o)}catch(_){}return pub0(t,d,o,cb)};
  cli.end=(...a)=>{try{c2.end(true)}catch(_){}return end0(...a)};
  DG.b[dgK(other)]='try';c2.on('offline',()=>{DG.b[dgK(other)]='off'});c2.on('reconnect',()=>{DG.b[dgK(other)]='try'});
  c2.on('connect',()=>{DG.b[dgK(other)]='on';if(!active()||live.cli!==cli){try{c2.end(true)}catch(_){}return}c2.subscribe(roomBase(room)+'/#',{qos:1});setTimeout(()=>{if(active()&&live.cli===cli){healT=0;heal();maybeSend(true)}},3500)});
  c2.on('message',(t,b)=>{DG.n++;if(active()&&live.cli===cli&&!brDup(t,b,2))onMsg(t,b)});c2.on('error',()=>{if(!c2.connected)DG.b[dgK(other)]='fail'})}
function connect(){if(!BROKERS.length)return Promise.resolve(false);if(!live.room||live.cli)return Promise.resolve(false);const room=live.room,epoch=roomEpoch;
  if(connectJob&&connectJob.epoch===epoch)return connectJob.promise;
  const active=()=>live.room===room&&roomEpoch===epoch,job={epoch};connectJob=job;
  const retry=()=>{if(!active())return;clearTimeout(connectRetry);connectRetry=setTimeout(()=>{if(active()&&!live.cli)connect()},15000)};
  job.promise=(async()=>{
    setStatus('wait');try{if(!window.mqtt){let timer;try{await Promise.race([loadJS('https://cdn.jsdelivr.net/npm/mqtt@5.15.2/dist/mqtt.min.js'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),12000)})])}finally{clearTimeout(timer)}}}catch(_){DG.lib='fail';if(active()){toast('تعذّر تحميل خدمة الرحلة، تأكد من الإنترنت');setStatus('off');retry()}return false}
    if(!active())return false;const M=window.mqtt.connect?window.mqtt:window.mqtt.default;
    for(const broker of BROKERS){if(!active())return false;
      DG.lib='ok';DG.b[dgK(broker)]='try';const ok=await new Promise(res=>{
        let cli,done=false,tm=0;
        const fail=()=>{if(done)return;DG.b[dgK(broker)]='fail';done=true;clearTimeout(tm);if(cancelConnectAttempt===fail)cancelConnectAttempt=null;try{cli?.end(true)}catch(_){}res(false)};
        try{cli=M.connect(broker,{clientId:'rafiq_'+myId+'_'+rnd(4),clean:true,keepalive:30,reconnectPeriod:4000,connectTimeout:9000})}catch(_){fail();return}
        cancelConnectAttempt=fail;tm=setTimeout(fail,10000);
        cli.on('connect',()=>{DG.b[dgK(broker)]='on';if(!active()||done&&live.cli!==cli){try{cli.end(true)}catch(_){}if(!done)fail();return}
          if(!done){done=true;clearTimeout(tm);if(cancelConnectAttempt===fail)cancelConnectAttempt=null;live.cli=cli;res(true);brBridge(cli,broker,room,active)}
          setStatus('on');cli.subscribe(roomBase(room)+'/#',{qos:1});flushPend();maybeSend(true);heal()});
        cli.on('message',(t,b)=>{DG.n++;if(active()&&live.cli===cli&&!brDup(t,b,1))onMsg(t,b)});
        cli.on('reconnect',()=>{DG.b[dgK(broker)]='try';if(active()&&live.cli===cli)setStatus('wait')});cli.on('offline',()=>{DG.b[dgK(broker)]='off';if(active()&&live.cli===cli)setStatus('off')});
        cli.on('error',()=>{if(!done)fail()})});
      if(ok)return true}
    if(active()){setStatus('off');toast('ما قدرت أتصل بخدمة الرحلة، بحاول مرة ثانية بعد شوي');retry()}return false
  })().catch(()=>{if(active()){setStatus('off');retry()}return false}).finally(()=>{if(connectJob===job)connectJob=null});
  return job.promise
}

// إصلاح ذاتي: كل ما رجع الاتصال (خصوصاً بعد ما يرجع الجوال من الواتساب وسوكت الاتصال ميت)
// صاحب الرحلة يعيد نشر معلومات الرحلة والموافقات، واللي طلبه معلّق يعيد إرسال طلبه. كلها رسائل محفوظة فما يصير تكرار
let healT=0;
setInterval(()=>{if(!live.room||!live.cli||!live.cli.connected)return;if(live.owner){const missing=[...live.roster.keys()].some(id=>id!==myId&&!live.members.has(id));if(missing||Date.now()-healT>300000){healT=0;heal()}}else if(live.state==='pending'&&Date.now()-healT>60000){healT=0;heal()}},45000);
async function heal(){if(!live.room||Date.now()-healT<3000)return;healT=Date.now();
  try{if(live.owner&&live.ownPrivKey){await pubL('info',{title:live.title,by:live.by||myName(),oid:myId,opub:live.meJ,t:Date.now()});if(live.roster.size>1)await grantAll()}
    else if(live.state==='pending'&&live.meJ){if(window.knockOwner)knockOwner();await pubL('req/'+myId,{n:myName(),pub:live.meJ,t:Date.now(),ic:live.ic,s:window.mySub?mySub():null})}}catch(e){try{errLog('trip','heal: '+(e&&e.message||e))}catch(_){}}}
// لما يرجع التطبيق للواجهة بعد غياب: نعيد الاتصال على طول بدل ما ننتظر انتهاء مهلة السوكت الميت
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
  if(!live.room||!live.cli)return;if(Date.now()-hiddenAt>8000){try{setStatus('wait');live.cli.reconnect()}catch(e){}}else heal()});
async function maybeSend(force){
  if(!live.joined||live.state!=='member'||!live.cli||!live.cli.connected||!myPos||!live.gk||!live.sending)return;
  const now=Date.now(),moved=live.lastSentPos?hav(live.lastSentPos,myPos):Infinity;
  if(!force&&now-live.lastSent<20000&&moved<15)return;
  live.lastSent=now;live.lastSentPos=myPos.slice();const room=live.room,cli=live.cli,epoch=roomEpoch;
  try{const data=await enc({n:myName(),c:myColor,la:+myPos[0].toFixed(6),ln:+myPos[1].toFixed(6),a:Math.round(myAcc||0),v:Math.round((window.mySpd||0)*10)/10,t:now,s:false,ps:window.mySub?mySub():null});
    if(epoch!==roomEpoch||room!==live.room||cli!==live.cli||!cli.connected||!live.joined||!live.sending)return;
    cli.publish(roomBase(room)+'/m/'+myId,data,{retain:true,qos:0})
  }catch(_){}}
async function wake(){try{if(live.keepAwake&&live.joined&&'wakeLock' in navigator&&document.visibilityState==='visible'){live.wake=await navigator.wakeLock.request('screen')}else if(live.wake){await live.wake.release();live.wake=null}}catch(e){}}

let roomOpening=false;
async function openRoom(room,keyStr,fp,{defer=false}={}){
  if(!BROKERS.length){toast('الرحلات المشتركة غير متاحة في هذه البيئة');return false}
  if(live.room||roomOpening||typeof room!=='string'||!/^[a-z0-9]{8,16}$/.test(room)||typeof keyStr!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(keyStr)||typeof fp!=='string'||!/^[A-Za-z0-9_-]{16}$/.test(fp)){toast('رابط الدعوة غير صالح أو توجد رحلة مفتوحة');return false}
  roomOpening=true;const epoch=roomEpoch;try{const key=await impAes(keyStr);if(roomEpoch!==epoch||live.room)return false;
    roomEpoch++;live.lk=key;live.room=room;live.keyStr=keyStr;live.fp=fp;healT=0;if(!defer)connect();return true
  }catch(_){toast('رابط الدعوة غير صالح');return false}finally{roomOpening=false}}
// استرجاع مفتاح جهازي لهذي الرحلة (أو إنشاؤه)
async function ensureMyKey(saved){const epoch=roomEpoch;let privJ,meJ;
  if(saved&&saved.priv&&saved.me){privJ=saved.priv;meJ=saved.me}else{const kp=await newPair();privJ=await expJ(kp.privateKey);const pb=await expJ(kp.publicKey);meJ={x:pb.x,y:pb.y}}
  const priv=await impPriv(privJ);if(epoch!==roomEpoch)throw Error('room changed');live.priv=priv;live.meJ=meJ;live.privJ=privJ}
function acceptTrip(){live.joined=true;saveTrip();try{history.replaceState(null,'','#g='+live.room+'.'+live.keyStr+'.'+live.fp)}catch(e){}
  startGeo();maybeSend(true);setView('trip');
  const vis=[...live.members.values()].map(m=>[m.la,m.ln]);if(live.dest)vis.push([live.dest.la,live.dest.ln]);if(myPos)vis.push(myPos);
  if(vis.length>1)map.fitBounds(L.latLngBounds(vis).pad(.25))}
// طلب الانضمام: يوصل لصاحب الرحلة، وننتظر موافقته
async function requestJoin(){if(!live.room||live.joined||live.state!=='none')return{ok:false};
  const epoch=roomEpoch,room=live.room,saved=LSj('rafiq.trip',null);await ensureMyKey(saved?.room===room?saved:null);
  if(epoch!==roomEpoch||room!==live.room)return{ok:false};
  live.state='pending';if(!saveTrip()){live.state='none';return{ok:false,storage:true}}
  const req={n:myName(),pub:live.meJ,t:Date.now(),ic:live.ic,s:window.mySub?mySub():null};let sent=false;try{sent=await pubL('req/'+myId,req)}catch(_){if(epoch===roomEpoch)live.pend['L:req/'+myId]=req}
  if(epoch!==roomEpoch||room!==live.room)return{ok:false};
  try{history.replaceState(null,'','#g='+live.room+'.'+live.keyStr+'.'+live.fp)}catch(_){}if(!live.joined)setView('wait',true);if(window.knockOwner)knockOwner(true);
  return{ok:true,queued:!sent}}
async function cancelJoin(){const epoch=roomEpoch,connected=!!live.cli?.connected;await pubRaw('req/'+myId,'');if(epoch!==roomEpoch)return;closeRoom();setView('home');toast(connected?'لغيت طلب الانضمام':'ألغيت الطلب من جهازك؛ قد يبقى عند صاحب الرحلة لحين الاتصال')}
// إنهاء الرحلة (صاحبها): يوصل كل عضو إشعار، ومع الحذف نمسح كل البيانات
async function endTrip(wipe){if(!live.cli?.connected)return toast('اتصل بالإنترنت قبل إنهاء الرحلة للجميع. يمكنك إيقاف مشاركة موقعك مؤقتاً.');try{window.knockUnreg&&knockUnreg()}catch(_){}const t=live.title,epoch=roomEpoch;
  for(const id of live.roster.keys()){if(epoch!==roomEpoch)return;if(id!==myId)await sendGrant(id,{st:'end'})}
  for(const id of live.reqs.keys()){if(epoch!==roomEpoch)return;await sendGrant(id,{st:'end',to:live.reqs.get(id)})}
  if(epoch!==roomEpoch)return;await pub('dest',null).catch(()=>{});if(epoch!==roomEpoch)return;
  if(wipe){for(const [prefix,items] of [['p/',live.pois],['m/',live.roster],['req/',live.reqs]])for(const id of items.keys()){if(epoch!==roomEpoch)return;await pubRaw(prefix+id,'')}
    setTimeout(()=>{if(epoch!==roomEpoch)return;try{live.cli&&live.cli.publish(base()+'/info','',{retain:true,qos:0})}catch(e){}},1500)}
  setTimeout(()=>{if(epoch===roomEpoch){closeRoom();setView('home')}},wipe?1800:400);toast(wipe?'تم تجهيز طلب حذف «'+(t||'')+'» وإنهائها':'تم إرسال طلب إنهاء الرحلة؛ تحقق من وصوله للربع')}
// خروج العضو: يمسح موقعه ونقاطه، ويبلّغ صاحب الرحلة
async function delMine(){const epoch=roomEpoch;for(const p of live.pois.values()){if(epoch!==roomEpoch)return;if(p.from===myId)await pubRaw('p/'+p.id,'')}if(epoch===roomEpoch)await leaveTrip(true)}
async function leaveTrip(quiet){const epoch=roomEpoch,connected=!!live.cli?.connected;try{await pubL('bye/'+myId,{from:myId,t:Date.now()})}catch(e){}if(epoch!==roomEpoch)return;closeRoom();setView('home');toast(connected?'طلعت من الرحلة وأوقفت مشاركة موقعك':'طلعت من الرحلة على جهازك؛ قد تبقى آخر بيانات عند الربع لحين الاتصال',5000)}
function closeRoom(silent,preserveSaved=false){
  roomEpoch++;clearTimeout(connectRetry);if(cancelConnectAttempt)cancelConnectAttempt();connectJob=null;healT=0;
  if(live.cli){const c=live.cli;try{if(live.joined&&!silent&&c.connected){const timer=setTimeout(()=>{try{c.end(true)}catch(_){}},1500);c.publish(base()+'/m/'+myId,'',{retain:true,qos:0},()=>{clearTimeout(timer);c.end()})}else c.end(true)}catch(e){}}
  for(const m of live.members.values())map.removeLayer(m.mk);for(const p of live.pois.values())map.removeLayer(p.mk);live.pois=new Map();live.pickPoi=false;placeDest(null);endPick();
  Object.assign(live,{room:null,keyStr:null,lk:null,gk:null,gkStr:null,ep:0,fp:'',opub:null,opubJ:null,oid:'',priv:null,privJ:null,meJ:null,ownPrivKey:null,state:'none',grantRaw:null,
    cli:null,status:'off',joined:false,owner:false,title:'',by:'',sos:false,sending:true,dest:null,lastSent:0,lastSentPos:null,pend:{}});
  live.members=new Map();live.roster=new Map();live.reqs=new Map();live.rej=new Set();live.raw=new Map();live.inv=new Map();live.blk=new Set();live.ic='';
  if(!preserveSaved)LS.del('rafiq.trip');wake();try{history.replaceState(null,'',location.pathname)}catch(e){}stopGeoIfIdle()}
// صاحب الرحلة: مفاتيح جديدة، وهو أول عضو
async function createTrip(){if(!BROKERS.length){toast('الرحلات المشتركة غير متاحة في هذه البيئة');return false}if(live.room)return false;const startEpoch=roomEpoch,room=rnd(10),key=b64u(crypto.getRandomValues(new Uint8Array(16)));
  const kp=await newPair(),pj=await expJ(kp.privateKey),pb=await expJ(kp.publicKey),me={x:pb.x,y:pb.y},priv=await impPriv(pj),pub=await impPub(me),fp=await fpOf(me);
  if(startEpoch!==roomEpoch||live.room||!await openRoom(room,key,fp,{defer:true}))return false;const epoch=roomEpoch;
  live.privJ=pj;live.priv=priv;live.ownPrivKey=priv;live.meJ=me;live.opubJ=me;live.opub=pub;
  live.owner=true;live.oid=myId;live.title=wiz.title;live.by=myName();live.state='member';
  if(!await rotateKey()||epoch!==roomEpoch)return false;live.roster=new Map([[myId,{n:myName(),pub:live.meJ}]]);
  pubL('info',{title:live.title,by:live.by,oid:myId,opub:live.meJ,t:Date.now()});
  if(wiz.dest){live.dest={...wiz.dest,by:myName(),from:myId,t:Date.now()};placeDest(live.dest);pub('dest',live.dest)}
  live.joined=true;if(!saveTrip())toast('بدأت الرحلة ولكن تعذّر حفظ سجل الاستئناف على جهازك',6000);connect();try{history.replaceState(null,'','#g='+room+'.'+key+'.'+fp)}catch(_){}
  startGeo();return true}
// استكمال رحلة محفوظة بعد إعادة فتح التطبيق
async function resumeSaved(s){if(!BROKERS.length)return false;if(!s||s.v!==3||live.room||!s.priv||!s.me||!['member','pending'].includes(s.state))return false;let openedEpoch=-1;
  try{if(!await openRoom(s.room,s.key,s.fp,{defer:true}))return false;openedEpoch=roomEpoch;
    live.title=String(s.title||'').slice(0,50);live.owner=!!s.owner;await ensureMyKey(s);if(openedEpoch!==roomEpoch)return false;
    if(live.owner){const pub=await impPub(live.meJ),gk=await impAes(s.gk);if(openedEpoch!==roomEpoch)return false;live.ownPrivKey=live.priv;live.opubJ=live.meJ;live.opub=pub;live.oid=myId;live.gkStr=s.gk;live.gk=gk;live.ep=+s.ep||1;
      live.roster=new Map((s.roster||[]).map(r=>[r.id,{n:r.n,pub:r.pub}]));live.rej=new Set(s.rej||[]);live.inv=new Map(Array.isArray(s.inv)?s.inv:[]);live.state='member';acceptTrip();connect();return true}
    live.ic=s.ic||'';live.state=s.state==='member'?'member-wait':'pending';connect();
    if(s.state==='member')toast('جاري الرجوع للرحلة…');else setView('wait',true);return true
  }catch(_){if(openedEpoch===roomEpoch)closeRoom(true,true);return false}}
// شاشة الموافقة للمدعو
function updateJoinModal(){if($('joinModal').hidden)return;
  $('jBy').textContent=live.by?live.by+' يدعوك لرحلة':'وصلتك دعوة لرحلة';
  $('jTitle').textContent=live.title?('«'+live.title+'»'+(live.dest?' · الوجهة: '+live.dest.n:'')):(live.status==='on'?'رحلة مع الربع'+(live.dest?' · الوجهة: '+live.dest.n:''):'جاري تحميل تفاصيل الرحلة…')}
let joinBusy=false;
$('joinForm').onsubmit=async e=>{e.preventDefault();if(joinBusy)return;const v=$('jName').value.trim();if(!v){$('jName').focus();return toast('اكتب اسمك أولاً')}if(!nameOk(v)){$('jName').focus();return nameBad()}
  if(!LS.set('rafiq.name',v.slice(0,24)))return toast('تعذّر حفظ اسمك في الجهاز');
  joinBusy=true;const submit=$('jSubmit'),cancel=$('jNo');submit.disabled=cancel.disabled=true;submit.setAttribute('aria-busy','true');const label=submit.textContent;submit.textContent='جاري تجهيز الطلب…';
  try{const r=await requestJoin();if(!r.ok)return toast(r.storage?'لم نتمكن من حفظ طلب الانضمام؛ تحقق من مساحة التخزين':'تعذّر تجهيز الطلب، جرّب مرة ثانية');
    $('joinModal').hidden=true;if(!live.joined)toast(r.queued?'طلبك محفوظ، وسيعاد إرساله عند الاتصال':'تم إرسال الطلب؛ انتظر موافقة صاحب الرحلة')
  }catch(_){toast('تعذّر تجهيز طلب الانضمام، حاول مرة ثانية')}
  finally{joinBusy=false;submit.disabled=cancel.disabled=false;submit.removeAttribute('aria-busy');submit.textContent=label}
};
$('jNo').onclick=()=>{if(joinBusy)return;$('joinModal').hidden=true;const saved=LSj('rafiq.trip',null);closeRoom(true,!!saved&&saved.room!==live.room);setView('home')};
$('joinModal').addEventListener('keydown',e=>{if(e.key==='Escape'&&!joinBusy){e.preventDefault();$('jNo').click()}else if(e.key==='Tab'){const a=[...$('joinModal').querySelectorAll('input,button')].filter(x=>!x.disabled);if(!a.length)return;const first=a[0],last=a[a.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});


