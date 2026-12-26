// PWA application lifecycle. No automatic reload or skipWaiting during a trip.
const RafiqPWA=(()=>{
  let reg=null,lastCheck=0,reported=false,started=false;
  let applying=false,deadline,installed=false,restoreButton;
  function idle(background=false){
    return document.body?.dataset.view==='home'&&(background||!document.hidden)&&
      typeof drv!=='undefined'&&!drv.on&&typeof geoActive==='function'&&!geoActive()&&typeof live!=='undefined'&&!live.joined&&!live.room&&
      typeof pts!=='undefined'&&!pts.length&&!document.querySelector('.rf-confirm-door,dialog[open],.rf-shop[open],#rfShop[open]')&&
      !document.getElementById('q')?.value&&!document.body.classList.contains('asking');
  }
  function tell(){
    if(reported||(!reg?.waiting&&!installed))return;
    reported=true;
    document.body?.classList?.add?.('rf-ready');
    if(document.createElement){
      const btn=document.createElement('button');btn.type='button';btn.textContent='تحديث رفيق الآن';btn.className='rf-update';
      const restore=()=>{
        clearTimeout(deadline);applying=false;btn.disabled=false;
        btn.textContent=installed?'فتح الإصدار الجديد':'تحديث رفيق الآن';
      };
      restoreButton=restore;restore();
      btn.onclick=()=>{
        if(!idle()){toast('أكمل مشوارك وأغلق البحث وارجع للرئيسية قبل التحديث');return}
        if(installed){location.reload();return}
        if(applying)return;
        if(!reg.waiting){check(true);return}
        applying=true;btn.disabled=true;btn.textContent='جارٍ التحقق من الصفحات…';
        deadline=setTimeout(()=>{restore();toast('تعذر تأكيد التحديث. حاول مرة أخرى')},10000);
        try{reg.waiting.postMessage({type:'RAFIQ_APPLY',protocol:2})}
        catch{restore();toast('تعذر بدء التحديث. حاول مرة أخرى')}
      };
      navigator.serviceWorker.addEventListener('message',e=>{
        if(e.data?.type!=='RAFIQ_OTHER_WINDOWS'||!applying)return;
        restore();
        toast(e.data.reason==='busy'?'صفحة أخرى مشغولة. أكمل مشوارك أو بحثك ثم أعد المحاولة':
          'تعذر التحقق من صفحة أخرى. بعد انتهاء المشوار أغلق صفحات رفيق القديمة وأعد المحاولة',7000);
      });
      document.body.append(btn);return;
    }
    try{if(typeof toast==='function')toast('تحديث جاهز. بعد إنهاء مشوارك، اقفل كل صفحات رفيق وافتحه من جديد.',7000)}catch(_){}
  }
  function feedback(message){
    const box=document.querySelector?.('#rfShop[open] .rf-status');
    if(box)box.textContent=message;
    else toast(message);
  }
  let busy=null;
  function check(manual=false){
    if(installed){if(manual)feedback('التحديث مثبت. اختر فتح الإصدار الجديد');return}
    if(!reg||!navigator.onLine){
      if(manual)feedback(!navigator.onLine?'تحقق من اتصال الإنترنت':'تعذر بدء خدمة التحديث. أعد المحاولة بعد قليل');
      return;
    }
    if(busy){if(manual)feedback('جارٍ فحص التحديثات…');return busy}
    if(!manual&&Date.now()-lastCheck<5*60e3)return;
    lastCheck=Date.now();
    if(manual)feedback('جارٍ فحص التحديثات…');
    document.body?.classList?.add?.('rf-checking');
    busy=Promise.resolve().then(()=>reg.update()).then(()=>{
      tell();
      if(manual)feedback(reg.installing?'جارٍ تنزيل ملفات رفيق…':reg.waiting?
        'التحديث جاهز. ارجع للخريطة وأغلق البحث ثم اضغط تحديث رفيق الآن':'لم يظهر تحديث جديد');
    }).catch(()=>{lastCheck=0;if(manual)feedback('تعذر فحص التحديثات. حاول مرة أخرى')})
    .finally(()=>{busy=null;document.body?.classList?.remove?.('rf-checking')});
    return busy;
  }
  document.addEventListener('click',e=>{
    if(e.target.closest?.('button.rf-check'))check(true);
  },true);
  async function start(){
    if(started||!window.isSecureContext||!('serviceWorker' in navigator))return;
    started=true;
    try{
      reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
      navigator.serviceWorker.addEventListener?.('controllerchange',()=>{
        const reopen=applying&&idle();
        installed=true;tell();restoreButton?.();
        if(reopen)location.reload();
        else toast('التحديث مثبت. افتح الإصدار الجديد عندما تنتهي');
      });
      navigator.serviceWorker.addEventListener?.('message',e=>{
        if(e.data?.type!=='RAFIQ_IDLE_CHECK'||!e.ports?.[0])return;
        let safe=false;
        try{safe=idle(!e.data.requester)}catch{}
        e.ports[0].postMessage({safe});e.ports[0].close();
      });
      reg.addEventListener('updatefound',()=>{
        const installing=reg.installing;
        installing?.addEventListener('statechange',()=>{if(installing.state==='installed'){tell();if(reg.waiting&&typeof setTimeout==='function')setTimeout(()=>feedback('تحديث رفيق جاهز من شاشة الخريطة'),300)}
        if(installing.state==='redundant'&&!reg.waiting&&typeof toast==='function')toast('تعذر تثبيت التحديث. أعد الفحص')});
      });
      tell();await check();
      if(window.setInterval)window.setInterval(()=>{if(!document.hidden)check()},5*60e3);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){tell();check()}});
      addEventListener('online',()=>{tell();check()});
    }catch(_){started=false} // A failed install must not interrupt online navigation.
  }
  return Object.freeze({start,check});
})();
