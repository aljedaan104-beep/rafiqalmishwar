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
        btn.remove();if(applying&&idle())location.reload();
        else toast('تم تثبيت التحديث. أعد فتح رفيق بعد انتهاء المشوار');
      },{once:true});
      document.body.append(btn);return;
    }
    try{if(typeof toast==='function')toast('تحديث جاهز. بعد إنهاء مشوارك، اقفل كل صفحات رفيق وافتحه من جديد.',7000)}catch(_){}
  }
  async function check(){
    if(!reg||!navigator.onLine||Date.now()-lastCheck<30*60e3)return;
    lastCheck=Date.now();
    try{await reg.update();tell()}catch(_){}
  }
  async function start(){
    if(started||!window.isSecureContext||!('serviceWorker' in navigator))return;
    started=true;
    try{
      reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
      reg.addEventListener('updatefound',()=>{
        const installing=reg.installing;
        installing?.addEventListener('statechange',()=>{if(installing.state==='installed')tell()});
      });
      tell();check();
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){tell();check()}});
      addEventListener('online',()=>{tell();check()});
    }catch(_){started=false} // A failed install must not interrupt online navigation.
  }
  return Object.freeze({start,check});
})();
