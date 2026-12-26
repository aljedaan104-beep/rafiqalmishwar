// رفيق المشوار: البداية وشاشة الترحيب
// ================= البداية =================
document.body.dataset.environment=RafiqConfig.profile;
if(RafiqConfig.profile!=='production')setTimeout(()=>toast(RafiqConfig.profile==='staging'?'بيئة اختبار — استخدم بيانات تجريبية':RafiqConfig.profile==='pilot'?(RafiqConfig.workerUrl&&RafiqConfig.brokers.length?'نسخة تجريبية على الموقع':'نسخة اختبار على الموقع — الخدمات المشتركة معطّلة مؤقتًا'):'نسخة معاينة — الخدمات المشتركة معطّلة',5000),1500);
render();loadNames();
try{const restored=sessionStorage.getItem('rafiq.restoreNotice');if(restored){sessionStorage.removeItem('rafiq.restoreNotice');setTimeout(()=>toast('✅ تم استرجاع '+restored+' خانات من بياناتك'),700)}}catch(_){}
if(track.on)startGeo();
try{if(sessionStorage.getItem('rafiq.moved')){sessionStorage.removeItem('rafiq.moved');setTimeout(()=>toast('نقلت محفوظاتك من العنوان القديم ✅ أهلاً بك في rafiqalmishwar.com',6000),900)}}catch(e){}
// ===== شاشة ترحيب أول مرة: ثلاث مزايا أساسية بس =====
const WEL=[['search','اسأل رفيق','ابحث عن أي مكان أو اضغط المايك وتكلّم. رفيق يدلك ويرسم لك المسار، حتى البري بين نقطتين.'],
  ['users','طلعة مع الربع','شارك موقعك المباشر مع ربعك، حطوا نقطة تجمّع، وتكلموا باللاسلكي. كل شي مشفّر وبموافقة صاحب الطلعة.'],
  ['compass','أمانك في البر','احفظ الخرائط قبل تطلع، وأثرك يتحفظ تلقائياً عشان ترجع على نفس طريقك، مع تنبيهات الطقس والغروب.']];
function welcome(force){if(!force&&(!NEWUSER||navigator.webdriver||LS.get('rafiq.welcome','')==='1'||/[#&](g|c|trip|import)=|RM1:|#install/.test(location.hash)))return;
  let i=0;const W=document.createElement('div');W.id='wel';W.setAttribute('role','dialog');W.setAttribute('aria-modal','true');W.setAttribute('aria-label','مرحباً برفيق المشوار');
  const paint=()=>{const [ic,t,d]=WEL[i];W.innerHTML=`<div class="wcard"><button class="wskip" id="wSkip">تخطّي</button>
      <div class="wico">${ico(ic)}</div><h2>${t}</h2><p>${d}</p>
      <div class="wdots">${WEL.map((_,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</div>
      <button class="btn pri big" id="wNext">${i<WEL.length-1?'التالي':'يلا نبدأ'}</button></div>`;
    W.querySelector('#wNext').onclick=()=>{if(i<WEL.length-1){i++;paint()}else done()};W.querySelector('#wSkip').onclick=done;W.querySelector('#wNext').focus()};
  const done=()=>{LS.set('rafiq.welcome','1');W.classList.add('out');setTimeout(()=>W.remove(),250)};
  let x0=null;W.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});W.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;
    if(Math.abs(dx)>50){if(dx>0&&i<WEL.length-1){i++;paint()}else if(dx<0&&i>0){i--;paint()}}},{passive:true});
  document.body.appendChild(W);paint()}
setTimeout(()=>welcome(false),900);
setTimeout(()=>{try{bsMarks();ptMarks();if(BS.camp&&(!BS.camp.chk||Date.now()-BS.camp.chk.at>3*3600e3))campCheck(false)}catch(e){}},2500);
{const c=String(location.hash).match(/[#&]c=([a-z0-9]{8,16})\.([A-Za-z0-9_-]{20,24})(?:\.([A-Za-z0-9_-]{0,80}))?/);
  if(c){gjoin.o=c[1];gjoin.k=c[2];try{gjoin.n=td.decode(ub64(c[3]||''))}catch(e){gjoin.n=''}try{history.replaceState(null,'',location.pathname)}catch(e){}
    setTimeout(()=>{if(gjoin.o===myId)return toast('هذا رابط مجموعتك أنت. أرسله لربعك');setView('gjoin',true)},700)}}
{const m=String(location.hash).match(/[#&]g=([a-z0-9]{8,16})\.([A-Za-z0-9_-]{16,32})\.([A-Za-z0-9_-]{16})(?:\.([a-z0-9]{6,16}))?/),old=/trip=[a-z0-9]{8,16}\./.test(location.hash);let saved=LSj('rafiq.trip',null);
  if(saved&&saved.v!==3){LS.del('rafiq.trip');saved=null}
  if(old&&!m){setTimeout(()=>toast('هذا رابط رحلة من النسخة القديمة. اطلب من صاحب الرحلة يرسل رابط جديد',8000),900);try{history.replaceState(null,'',location.pathname)}catch(e){}}
  else if(m){(async()=>{try{
      if(saved&&saved.room===m[1]){if(!await resumeSaved(saved))toast('تعذّر استئناف الرحلة المحفوظة؛ يمكنك حذف سجلها من القائمة');return}
      if(saved){if(!confirm('لديك رحلة محفوظة. فتح دعوة أخرى يستبدل سجل الرحلة على هذا الجهاز فقط. هل تريد المتابعة؟')){try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}await resumeSaved(saved);return}}
      if(!await openRoom(m[1],m[2],m[3]))return;live.ic=m[4]||'';
      // The saved record is retained until the new join request is successfully prepared.
      $('jName').value=myName();$('joinModal').hidden=false;$('jName').focus();updateJoinModal()
    }catch(_){toast('تعذّر فتح الدعوة. جرّب الرابط مجدداً')}})()}
  else if(saved){resumeSaved(saved).then(ok=>{if(!ok)toast('تعذّر استئناف الرحلة المحفوظة؛ يمكنك حذف سجلها من القائمة')}).catch(()=>toast('تعذّر استئناف الرحلة'))}
  else if(location.hash.includes('RM1:')){const hash=location.hash;try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}importCode(hash,{hash:true})}
  else{LS.del('rafiq.draft')}}// ما نرجّع آخر طريق عند فتح التطبيق، عشان ما تظل نقطة قديمة على الخريطة
setInterval(()=>{if(!$('joinModal').hidden)updateJoinModal()},2000);
