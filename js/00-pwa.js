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
    // أول زيارة: الصفحة جاية من النت وهي أحدث نسخة، فما فيه «تحديث» نعرضه (كان يطلع زر التحديث لكل زائر جديد)
    if(!navigator.serviceWorker?.controller&&!installed)return;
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
  let lastResult='',busy=null,manualTask=null;
  const localVersion=()=>document.getElementById?.('rfVersion')?.textContent?.trim()||'';
  const status=()=>lastResult||'لم تفحص الإصدار في هذه الجلسة';
  function feedback(message,record=false){
    const settings=document.querySelector?.('#rfReleaseStatus');
    if(record){
      lastResult='آخر فحص · '+message;
      if(settings)settings.textContent=lastResult;
    }
    const box=document.querySelector?.('#rfShop[open] .rf-status');
    if(box)box.textContent=message;
    else if(!settings||!record)toast(message,record?8500:3000);
  }
  async function publishedVersion(){
    if(!localVersion()||typeof fetch!=='function')return '';
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),5500);
    try{
      // Read only the generated JSON payload. Never run downloaded scripts.
      const response=await fetch('./app-release.js?check='+Date.now(),{
        cache:'no-store',credentials:'omit',redirect:'error',signal:abort.signal
      });
      if(!response.ok)return '';
      const match=(await response.text()).match(/const RAFIQ_RELEASE\s*=\s*(\{[\s\S]*\});\s*$/);
      if(!match)return '';
      const {version,id}=JSON.parse(match[1]);
      return typeof version==='string'&&/^\d{1,4}\.\d{1,4}$/.test(version)&&/^[a-f0-9]{24}$/.test(id)?version:'';
    }catch{return ''}
    finally{clearTimeout(timer)}
  }
  function report(remote,ok){
    const local=localVersion();
    const prefix=local?'المفتوح '+local+' · '+(remote?'المنشور '+remote:'تعذر التحقق من الإصدار المنشور')+' · ':'';
    const detail=installed?'التحديث مثبت. اختر فتح الإصدار الجديد':
      reg?.installing?'جارٍ تنزيل ملفات رفيق…':reg?.waiting?
      'التحديث جاهز. ارجع للخريطة وأغلق البحث ثم اضغط تحديث رفيق الآن':
      !ok?'تعذر فحص ملفات التحديث. أعد المحاولة عند استقرار الاتصال':
      !remote?(local?'أعد الفحص بعد قليل':'لم يظهر تحديث جديد'):remote===local?'رقم الإصدار مطابق':'الإصداران مختلفان. أعد الفحص بعد قليل';
    feedback(prefix+detail,true);
  }
  function check(manual=false){
    if(manual&&manualTask)return manualTask;
    if(!navigator.onLine){
      if(manual)feedback((localVersion()?'المفتوح '+localVersion()+' · ':'')+'تعذر التحقق من المنشور. تحقق من اتصال الإنترنت',true);
      return;
    }
    if(!busy&&reg&&!installed){
      if(!manual&&Date.now()-lastCheck<5*60e3)return;
      lastCheck=Date.now();
      busy=Promise.resolve().then(()=>reg.update()).then(()=>{tell();return true})
        .catch(()=>{lastCheck=0;return false}).finally(()=>{busy=null});
    }
    if(!manual)return busy;
    const settings=document.querySelector?.('#rfReleaseStatus');
    if(settings)settings.textContent='جارٍ فحص التحديثات…';
    else feedback('جارٍ فحص التحديثات…');
    document.body?.classList?.add?.('rf-checking');
    manualTask=Promise.all([publishedVersion(),busy||false]).then(([version,ok])=>report(version,ok||(!reg&&!!version)))
      .finally(()=>{manualTask=null;document.body?.classList?.remove?.('rf-checking')});
    return manualTask;
  }
  document.addEventListener('click',e=>{
    if(e.target.closest?.('button.rf-check'))check(true);
  },true);
  async function start(){
    // التطبيق الأصلي (آيفون وأندرويد) ملفاته داخله وتتحدث مع تحديث المتجر، فما نسجّل عامل الخدمة عشان ما يقدّم نسخة قديمة
    if(started||!window.isSecureContext||!('serviceWorker' in navigator)||window.Capacitor?.isNativePlatform?.())return;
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
        installing?.addEventListener('statechange',()=>{if(installing.state==='installed'){tell();if(reg.waiting&&typeof setTimeout==='function')setTimeout(()=>{if(!manualTask&&!lastResult&&reg.waiting&&idle())feedback('تحديث رفيق جاهز من شاشة الخريطة')},300)}
        if(installing.state==='redundant'&&!reg.waiting&&typeof toast==='function')toast('تعذر تثبيت التحديث. أعد الفحص')});
      });
      tell();await check();
      if(window.setInterval)window.setInterval(()=>{if(!document.hidden)check()},5*60e3);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){tell();check()}});
      addEventListener('online',()=>{tell();check()});
    }catch(_){started=false} // A failed install must not interrupt online navigation.
  }
  return Object.freeze({start,check,status});
})();
