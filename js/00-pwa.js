// PWA application lifecycle. No automatic reload or skipWaiting during a trip.
const RafiqPWA=(()=>{
  let reg=null,lastCheck=0,reported=false,started=false;
  function tell(){
    if(!reg?.waiting||reported)return;
    reported=true;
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
