// 33.0/34.0 دائرة حد السرعة الحمراء طول القيادة، فاضية لو ما عرفنا الحد
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(hz.includes("sh.innerHTML=n?'<b>'+n+'</b>':''"),'empty when the limit is unknown');
assert(css.includes('#dvLim b.q{visibility:hidden}'),'old panel sign has no ؟ either');
assert(/\.dvshow\{[^}]*border:6px solid #D7262E/.test(css),'red ring');
console.log('sign330 ok');
