// PWA application lifecycle. No automatic reload or skipWaiting during a trip.
const RafiqPWA=(()=>{
  let reg=null,lastCheck=0,reported=false,started=false;
  let applying=false;
  function idle(){
    return document.body?.dataset.view==='home'&&!document.hidden&&
      typeof drv!=='undefined'&&!drv.on&&typeof geoActive==='function'&&!geoActive()&&typeof live!=='undefined'&&!live.joined&&!live.room&&
      typeof pts!=='undefined'&&!pts.length&&!document.querySelector('.rf-confirm-door')&&
      !document.getElementById('q')?.value&&!document.body.classList.contains('asking');
  }
  function tell(){
    if(!reg?.waiting||reported)return;
    reported=true;
    document.body?.classList?.add?.('rf-ready');
    if(document.createElement){
      const btn=document.createElement('button');btn.type='button';btn.textContent='تحديث رفيق الآن';btn.className='rf-update';
      btn.onclick=()=>{
        if(!idle()){toast('أكمل مشوارك وأغلق البحث وارجع للرئيسية قبل التحديث');return}
        if(!reg.waiting||applying)return;
        applying=true;reg.waiting.postMessage({type:'RAFIQ_APPLY'});
      };
      navigator.serviceWorker.addEventListener('message',e=>{
        if(e.data?.type==='RAFIQ_OTHER_WINDOWS'){applying=false;toast('أغلق صفحات رفيق الأخرى ثم اضغط التحديث')}
      });
      navigator.serviceWorker.addEventListener('controllerchange',()=>{
        document.body.classList.remove?.("rf-ready");btn.remove();if(applying&&idle())location.reload();
        else toast('تم تثبيت التحديث. أعد فتح رفيق بعد انتهاء المشوار');
      },{once:true});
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
