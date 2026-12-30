// ===== تطبيق الجوال الأصلي (آيفون وأندرويد عن طريق Capacitor): ميزات ما يقدر عليها الموقع =====
// على الموقع العادي ما يسوي أي شي. داخل التطبيق:
// 1) تسجيل المسار يكمل والشاشة مطفية أو التطبيق بالخلفية (BackgroundGeolocation)
// 2) منبهات الصلاة تنجدول كإشعارات حقيقية في الجوال، ترن حتى لو التطبيق مقفول (LocalNotifications)
// 3) الشاشة ما تطفي في وضع القيادة (KeepAwake)
// 4) مشاركة الجوال الأصلية لو المتصفح الداخلي ما يدعمها (Share)
(()=>{const C=window.Capacitor;if(!C||typeof C.isNativePlatform!=='function'||!C.isNativePlatform())return;
document.documentElement.classList.add('native');
const P=n=>{try{return C.registerPlugin(n)}catch(e){return null}};
const BG=P('BackgroundGeolocation'),LN=P('LocalNotifications'),KA=P('KeepAwake'),SH=P('Share');
window.RAFIQ_NATIVE={platform:C.getPlatform()};

// ---- 1) تسجيل المسار في الخلفية ----
let wid=null,wpend=null;
function bgFeed(loc,err){if(err||!loc||!Number.isFinite(loc.latitude)||!Number.isFinite(loc.longitude))return;
  try{geoOk({coords:{latitude:loc.latitude,longitude:loc.longitude,accuracy:Number.isFinite(loc.accuracy)?loc.accuracy:30,altitude:loc.altitude??null,altitudeAccuracy:loc.altitudeAccuracy??null,heading:loc.bearing??null,speed:loc.speed??null},timestamp:Number(loc.time)||Date.now()})}catch(e){}}
function bgOn(){if(!BG||wid||wpend)return;
  wpend=BG.addWatcher({backgroundTitle:'رفيق يسجّل مسارك',backgroundMessage:'عشان ترجع من نفس طريقك. وقّف التسجيل من «الرجوع الآمن»',requestPermissions:true,stale:false,distanceFilter:8},bgFeed)
    .then(id=>{wid=id;wpend=null;if(!track.on)bgOff()}).catch(()=>{wpend=null})}
function bgOff(){if(!BG||!wid)return;const id=wid;wid=null;BG.removeWatcher({id}).catch(()=>{})}
if(typeof startTrack==='function'){const s0=startTrack,t0=stopTrack;
  window.startTrack=function(){const r=s0.apply(this,arguments);bgOn();return r};
  window.stopTrack=function(){const r=t0.apply(this,arguments);bgOff();return r}}
setTimeout(()=>{try{if(track&&track.on)bgOn()}catch(e){}},1500);

// ---- 2) منبهات الصلاة كإشعارات الجوال ----
const PR_BASE=7000,PR_MAX=40;let prT=0;
async function prSchedule(){if(!LN||typeof prCfg!=='function'||typeof prayers!=='function')return;
  try{const A=prCfg(),keys=Object.keys(A.on).filter(k=>A.on[k]);
    const pend=await LN.getPending().catch(()=>({notifications:[]}));const old=(pend.notifications||[]).filter(n=>n.id>=PR_BASE&&n.id<PR_BASE+PR_MAX).map(n=>({id:n.id}));
    if(old.length)await LN.cancel({notifications:old}).catch(()=>{});
    if(!keys.length)return;
    let perm=await LN.checkPermissions();if(perm.display!=='granted')perm=await LN.requestPermissions();if(perm.display!=='granted')return;
    const[ll]=prSpot(),now=Date.now(),list=[];
    for(let d=0;d<3&&list.length<PR_MAX;d++){const p=prayers(ll[0],ll[1],now+d*864e5);
      for(const k of keys){if(!p[k])continue;const at=p[k]-A.off*60000;if(at<=now+30000)continue;
        const n=PRN2[k]||'الصلاة',body=k==='sun'?'🌅 الشروق':A.off?`🕌 باقي ${A.off} دقيقة على ${n}`:`🕌 حان وقت صلاة ${n}`;
        list.push({id:PR_BASE+list.length,title:'رفيق المشوار',body,schedule:{at:new Date(at),allowWhileIdle:true}});if(list.length>=PR_MAX)break}}
    if(list.length)await LN.schedule({notifications:list})}catch(e){console.warn('native prayer',e)}}
const prLater=ms=>{clearTimeout(prT);prT=setTimeout(prSchedule,ms)};
if(typeof LS==='object'&&LS&&typeof LS.set==='function'){const set0=LS.set;LS.set=function(k){const r=set0.apply(this,arguments);if(k==='rafiq.pralarm')prLater(800);return r}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')prLater(2000)});
prLater(4000);setInterval(()=>prLater(0),6*36e5);

// ---- 3) الشاشة شغالة في وضع القيادة ----
let awake=false;setInterval(()=>{if(!KA)return;const want=typeof drv==='object'&&!!drv&&!!drv.on;if(want===awake)return;awake=want;(want?KA.keepAwake():KA.allowSleep()).catch(()=>{awake=!want})},2000);

// ---- 4) المشاركة ----
if(SH&&!navigator.share){try{navigator.share=d=>SH.share({title:d&&d.title,text:d&&d.text,url:d&&d.url,dialogTitle:'شارك'})}catch(e){}}
})();
