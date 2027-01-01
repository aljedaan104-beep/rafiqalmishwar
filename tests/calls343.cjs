// 34.3 نغمة الانضمام والنداء، وإشعارات النداء للي تطبيقهم مسكّر، وربط اللايف بقناة الطلعة
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const g=R('js/11-group.js'),w=R('js/12-walkie.js'),c=R('js/43-calls.js'),l=R('js/44-live.js'),idx=R('index.html'),sw=R('sw.js'),cfg=R('js/00-config.js');
assert(g.includes("acceptTrip();radioTone('rx')"),'tone when I get added');
assert(g.includes("k:'join'")&&g.includes('if(r.s)grpPush'),'push to the added person');
assert(w.includes("radioTone('rx');try{navigator.vibrate")&&w.includes('ينادي. افتح اللاسلكي'),'call tone even with speaker off');
assert(w.includes("rfCallPush('call')")&&w.includes('ps:window.mySub?mySub():null'),'call push + share my subscription');
assert(c.includes('now-m.t<90000')&&c.includes("kind==='live'?1200:180"),'push only to closed apps, short ttl');
assert(g.includes("kind==='lv'||kind==='lr'||kind==='lg'||kind==='lp'"),'live messages routed');
assert(l.includes('MAX=10')&&l.includes('VBR=350000')&&l.includes("clr('lv')"),'10 people, medium quality, cleared at end');
assert(cfg.includes('\\/live|'),'worker path allowed');assert(cfg.includes('\\/knock)$'),'knock path allowed');
for(const f of['43-calls','44-live'])assert(idx.includes('js/min/'+f+'.js?v='),f+' loaded');
assert(sw.includes('if(f&&c&&c.focus)return c.focus()'),'call notification focuses without reload');
console.log('calls343 ok');
