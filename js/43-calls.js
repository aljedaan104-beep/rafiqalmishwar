// رفيق المشوار: تنبيهات النداء للربع اللي تطبيقهم مسكّر
// كل عضو يشارك اشتراك الإشعارات حقه مع موقعه (مشفّر بمفتاح الطلعة). لما أحد ينادي أو يرسل فيديو أو يفتح لايف،
// يوصل إشعار للي موقعهم ما تحدّث من أكثر من دقيقة ونص (غالباً التطبيق عندهم مسكّر). مرة كل دقيقة لكل واحد بالأكثر.
(()=>{
'use strict';
if(typeof live==='undefined')return;
const PS=new Map(),LAST=new Map();
const HOSTS=[/^fcm\.googleapis\.com$/,/^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,/^web\.push\.apple\.com$/,/^([a-z0-9-]+\.)*notify\.windows\.com$/];
// اشتراك سليم: رابط https من مزوّدي الإشعارات المعروفين، ومفتاحين
window.subOk=function(s){try{if(!s||typeof s!=='object')return null;const u=new URL(s.endpoint);if(u.protocol!=='https:'||!HOSTS.some(r=>r.test(u.hostname)))return null;
 const k=s.keys||{};if(typeof k.p256dh!=='string'||typeof k.auth!=='string'||k.p256dh.length>120||k.auth.length>40)return null;return{endpoint:u.href,keys:{p256dh:k.p256dh,auth:k.auth}}}catch(_){return null}};
window.mySub=function(){try{if(!('Notification' in window)||Notification.permission!=='granted')return null;return subOk(LSj('rafiq.psub',null))}catch(_){return null}};
{const o=window.upsertMember;if(typeof o==='function')window.upsertMember=function(id,d){try{const s=d&&subOk(d.ps);if(s)PS.set(id,s)}catch(_){}return o.apply(this,arguments)}}
{const o=window.removeMember;if(typeof o==='function')window.removeMember=function(id){PS.delete(id);LAST.delete(id);return o.apply(this,arguments)}}
const MSG={call:n=>['📻 '+n+' ينادي','افتح رفيق المشوار وشغّل السماعة تسمع النداء'],vid:n=>['🎥 فيديو من '+n,'افتح رفيق المشوار وشوفه في اللاسلكي'],live:n=>['🔴 '+n+' فتح لايف','افتح رفيق المشوار وانضم. اللايف 20 دقيقة بس']};
window.rfCallPush=function(kind){try{
 if(!live.room||live.state!=='member'||typeof grpPush!=='function'||!MSG[kind])return 0;
 const now=Date.now(),[t,b0]=MSG[kind](myName()||'واحد من الربع'),b='«'+(live.title||'الطلعة')+'» · '+b0;let n=0;
 for(const [id,s] of PS){if(id===myId)continue;const m=live.members.get(id);if(!m||!live.roster.has(id))continue;
  if(now-m.t<90000)continue; // موقعه يتحدّث الحين: التطبيق مفتوح وبيسمع النغمة
  if(now-(LAST.get(id)||0)<60000&&kind!=='live')continue;LAST.set(id,now);n++;
  grpPush({s},{t,b,u:'https://rafiqalmishwar.com/',k:kind,ttl:kind==='live'?1200:180})}
 return n}catch(_){return 0}};
// زر في اللاسلكي يفعّل الإشعارات، عشان يوصلك النداء واللايف حتى لو رفيق مسكّر
function pushBtn(){const P=document.getElementById('wtP');if(!P)return;let b=document.getElementById('wtPush');
 const need=typeof pushOK==='function'&&pushOK()&&!mySub();
 if(!b){if(!need)return;b=document.createElement('button');b.type='button';b.id='wtPush';b.className='wtvid';b.textContent='🔔 نبّهني بالنداء واللايف حتى لو رفيق مسكّر';
  b.onclick=async()=>{b.disabled=true;const ok=typeof pushEnable==='function'&&await pushEnable();b.disabled=false;
   if(ok){toast('🔔 تمام، يوصلك النداء واللايف حتى لو التطبيق مسكّر',5000);try{live.lastSent=0;maybeSend(true)}catch(_){}}else toast('ما تفعّلت الإشعارات. في الآيفون لازم تضيف رفيق للشاشة الرئيسية أول',6000);pushBtn()};
  const f=P.querySelector('.fine');P.insertBefore(b,f||null)}
 b.hidden=!need}
{const o=window.wtPaint;if(typeof o==='function')window.wtPaint=function(){const r=o.apply(this,arguments);try{pushBtn()}catch(_){}return r}}
})();
