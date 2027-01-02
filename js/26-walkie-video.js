// رفيق المشوار: فيديو اللاسلكي — صوّر مقطع لين 10 ثواني وأرسله للربع (مشفّر بمفتاح الطلعة، يوصل للي فاتحين التطبيق، وما ينحفظ في الخادم)
const WV={MAX:10,CH:60000,LIM:1400000,parts:new Map(),st:null,rec:null,blob:null,url:null,face:'environment',t0:0,iv:0};
function wvMime(){const M=window.MediaRecorder;if(!M)return null;for(const m of['video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp8,opus','video/webm'])try{if(M.isTypeSupported(m))return m}catch(e){}return ''}
function wvUI(){let o=$('wvR');if(o)return o;o=document.createElement('div');o.id='wvR';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','فيديو اللاسلكي');
  o.innerHTML=`<div class="wvbox"><div class="wvh"><b id="wvT">🎥 فيديو للربع</b><button type="button" class="ib sm" id="wvX" aria-label="إغلاق">${ico('x')}</button></div>
  <div class="wvstage"><video id="wvV" playsinline muted autoplay></video><span id="wvC" class="wvc" hidden></span></div>
  <p class="wvst" id="wvS"></p><div class="wvb" id="wvB"></div></div>`;
  document.body.appendChild(o);$('wvX').onclick=wvClose;return o}
function wvBtns(h){$('wvB').innerHTML=h}
function wvStopCam(){if(WV.st){WV.st.getTracks().forEach(t=>t.stop());WV.st=null}}
function wvClose(){WV.target=null;try{if(WV.rec&&WV.rec.state!=='inactive'){WV.rec.onstop=null;WV.rec.stop()}}catch(e){}clearInterval(WV.iv);wvStopCam();WV.rec=null;WV.blob=null;
  if(WV.url){URL.revokeObjectURL(WV.url);WV.url=null}const v=$('wvV');if(v){v.pause();v.removeAttribute('src');v.srcObject=null;v.load()}const o=$('wvR');if(o)o.hidden=true}
// 35.3: wvOpen(target) يفتح نفس المصوّر لمكان ثاني (دردشة المجموعة)، وtarget(blob,dur,progress) هو اللي يرسل
async function wvOpen(target){if(typeof target!=='function')target=null;if(!target&&!wtOk())return toast('الفيديو للربع داخل الطلعة بس');WV.target=target;if(wvMime()===null||!navigator.mediaDevices)return toast('جهازك ما يدعم تصوير الفيديو من المتصفح');
  try{speechSynthesis.cancel()}catch(e){}try{vmStop()}catch(e){}if(WT.rec)wtStop();WT.open=false;wtPaint();wvUI().hidden=false;$('wvT').textContent=target?'🎥 فيديو للدردشة':'🎥 فيديو للربع';$('wvS').textContent='أجهّز الكاميرا…';wvBtns('');await wvCam()}
async function wvCam(){wvStopCam();try{WV.st=await navigator.mediaDevices.getUserMedia({video:{facingMode:WV.face,width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}},audio:{echoCancellation:true,noiseSuppression:true}})}
  catch(e){$('wvS').textContent='ما سمح الجوال للكاميرا أو المايك. فعّلهم من إعدادات المتصفح لهذا الموقع وجرّب مرة ثانية';wvBtns('<button type="button" class="btn" id="wvAg">جرّب مرة ثانية</button>');$('wvAg').onclick=wvCam;return}
  const v=$('wvV');v.removeAttribute('src');v.controls=false;v.muted=true;v.srcObject=WV.st;v.classList.toggle('mir',WV.face==='user');try{await v.play()}catch(e){}
  $('wvS').textContent=`اضغط الزر الأحمر وصوّر، يوقف لحاله بعد ${WV.MAX} ثواني`;
  wvBtns(`<button type="button" class="wvflip" id="wvF" aria-label="اقلب الكاميرا">🔄</button><button type="button" class="wvrec" id="wvGo" aria-label="ابدأ التصوير"><i></i></button><span class="wvsp"></span>`);
  $('wvF').onclick=()=>{WV.face=WV.face==='user'?'environment':'user';wvCam()};$('wvGo').onclick=wvStart}
function wvStart(){const mt=wvMime();let r;try{r=new MediaRecorder(WV.st,{...(mt?{mimeType:mt}:{}),videoBitsPerSecond:300000,audioBitsPerSecond:32000})}catch(e){try{r=new MediaRecorder(WV.st)}catch(_){return toast('تعذّر التصوير على هذا الجهاز')}}
  const ch=[];WV.rec=r;r.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};r.onstop=()=>{clearInterval(WV.iv);$('wvC').hidden=true;WV.blob=new Blob(ch,{type:r.mimeType||mt||'video/mp4'});WV.dur=Math.min(WV.MAX,Math.max(1,Math.round((Date.now()-WV.t0)/1000)));wvStopCam();wvReview()};
  r.start(1000);WV.t0=Date.now();radioTone('tx');const c=$('wvC');c.hidden=false;const tick=()=>{const left=Math.max(0,WV.MAX-Math.floor((Date.now()-WV.t0)/1000));c.textContent='● '+left;if(Date.now()-WV.t0>=WV.MAX*1000&&r.state==='recording')r.stop()};tick();WV.iv=setInterval(tick,200);
  $('wvS').textContent='أصوّر… اضغط المربع إذا خلصت';wvBtns(`<span class="wvsp"></span><button type="button" class="wvrec on" id="wvStop" aria-label="أوقف التصوير"><i></i></button><span class="wvsp"></span>`);$('wvStop').onclick=()=>{if(r.state==='recording')r.stop()}}
function wvReview(){const v=$('wvV');v.srcObject=null;if(WV.url)URL.revokeObjectURL(WV.url);WV.url=URL.createObjectURL(WV.blob);v.src=WV.url;v.muted=false;v.volume=window.VOL||1;v.controls=true;v.classList.remove('mir');v.play().catch(()=>{});
  const kb=Math.round(WV.blob.size/1024),big=WV.blob.size>WV.LIM;
  $('wvS').textContent=big?`المقطع كبير (${kb} ك.ب) وما يمديني أرسله. صوّر مقطع أقصر أو أهدأ حركة`:`مقطع ${WV.dur} ثواني · ${kb} ك.ب. إذا عجبك أرسله للربع`;
  wvBtns(`<button type="button" class="btn" id="wvRe">↺ أعد التصوير</button>${big?'':'<button type="button" class="btn pri" id="wvSend">'+(WV.target?'📤 أرسل للدردشة':'📤 أرسل للربع')+'</button>'}`);
  $('wvRe').onclick=()=>{if(WV.url){URL.revokeObjectURL(WV.url);WV.url=null}WV.blob=null;wvCam()};if(!big)$('wvSend').onclick=wvSend}
async function wvSend(){const b=WV.blob;if(!b)return;const btn=$('wvSend');btn.disabled=true;btn.textContent='أرسل…';
  if(WV.target){try{await WV.target(b,WV.dur,p=>{btn.textContent='أرسل… '+p+'٪'});radioTone('end');wvClose()}catch(e){btn.disabled=false;btn.textContent='📤 أرسل';toast('ما انرسل، تأكد من الإنترنت وجرّب مرة ثانية')}return}
  try{if(!live.cli||!live.cli.connected)throw 0;const s=b64e(new Uint8Array(await b.arrayBuffer())),k=Math.ceil(s.length/WV.CH),id=rnd(8),t=Date.now(),mt=(b.type||'video/mp4').split(';')[0];
    const pub=p=>new Promise((ok,no)=>{live.cli.publish(base()+'/vv/'+myId,p,{retain:false,qos:1},e=>e?no(e):ok())});
    for(let i=0;i<k;i++){btn.textContent='أرسل… '+Math.round(i/k*100)+'٪';await pub(await enc({n:myName()||'رفيق',c:myColor,t,id,i,k,mt,du:WV.dur,d:s.slice(i*WV.CH,(i+1)*WV.CH)}))}
    wvLog({id:myId,vid0:id,n:'أنا',t,url:URL.createObjectURL(b),dur:WV.dur,mine:true,seen:[]});radioTone('end');toast('🎥 وصل الفيديو للربع');window.rfCallPush&&rfCallPush('vid');wvClose()}
  catch(e){btn.disabled=false;btn.textContent='📤 أرسل للربع';toast('ما انرسل، تأكد من الإنترنت وجرّب مرة ثانية')}}
function wvLog(it){it.vid=true;WT.log.unshift(it);while(WT.log.length>12){const x=WT.log.pop();if(x&&x.url)URL.revokeObjectURL(x.url)}wtPaint()}
function wvGot(id,d){const key=id+':'+d.id;let p=WV.parts.get(key);if(!p){if(!(d.k>0&&d.k<=40))return;p={k:+d.k,got:new Array(+d.k),n:0,t0:Date.now()};WV.parts.set(key,p)}
  const i=+d.i;if(!(i>=0&&i<p.k)||p.got[i])return;p.got[i]=String(d.d);p.n++;
  for(const [kk,q] of WV.parts)if(Date.now()-q.t0>120000)WV.parts.delete(kk);
  if(p.n<p.k)return;WV.parts.delete(key);let u;try{u=b64d(p.got.join(''))}catch(e){return}
  const mt=/^video\/(mp4|webm|quicktime)$/.test(d.mt)?d.mt:'video/mp4',it={id,n:String(d.n||'رفيق').slice(0,24),t:+d.t||Date.now(),url:URL.createObjectURL(new Blob([u],{type:mt})),dur:Math.min(WV.MAX,Math.max(1,+d.du||0))};
  wvLog(it);try{live.cli&&live.cli.connected&&enc({id:d.id,to:id,n:myName()||'رفيق'}).then(p=>live.cli.publish(base()+'/va/'+myId,p,{retain:false,qos:1}))}catch(e){}if(!WT.open)WT.unread++;radioTone('rx');toast('🎥 فيديو من '+it.n+'. افتح اللاسلكي وشوفه',5000);try{navigator.vibrate&&navigator.vibrate([60,60,60])}catch(e){}wtPaint();if(view==='trip')refresh(true)}
function wvPlay(it){try{speechSynthesis.cancel()}catch(e){}wvUI().hidden=false;wvStopCam();$('wvT').textContent='🎥 '+(it.mine?'فيديوك':'من '+it.n);const v=$('wvV');v.srcObject=null;v.classList.remove('mir');v.src=it.url;v.muted=false;v.volume=window.VOL||1;v.controls=true;v.play().catch(()=>{});
  $('wvS').textContent=wtAgo(it.t)+' · '+it.dur+' ثواني';wvBtns('<button type="button" class="btn" id="wvDone">تم</button>');$('wvDone').onclick=wvClose}

// إيصال: الربع يردون «وصلني» فيطلع لك مين شاف الفيديو
function wvAck(id,d){if(d.to!==myId)return;const it=WT.log.find(x=>x.mine&&x.vid0===d.id);if(!it)return;const n=String(d.n||'رفيق').slice(0,24);if(it.seen.includes(n))return;it.seen.push(n);toast('✅ وصل الفيديو لـ'+n,3500);wtPaint()}
