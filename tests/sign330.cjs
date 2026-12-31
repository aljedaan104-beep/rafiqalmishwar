// 33.0 دائرة حد السرعة الحمراء طول القيادة، فاضية لو ما عرفنا الحد
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(hz.includes("const shOn=()=>{const on=!P.hidden&&drv.on;"),'circle shows whenever driving');
assert(hz.includes("sh.innerHTML=n==='؟'?'':"),'empty when the limit is unknown');
assert(css.includes('#dvLim b.q{visibility:hidden}'),'panel sign is empty too, no ؟');
console.log('sign330 ok');
