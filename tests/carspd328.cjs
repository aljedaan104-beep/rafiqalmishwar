// 32.8 سرعتك على السيارة، وشارة حد السرعة فوق زر الطبقات لما اللوحة مخفية
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(hz.includes("t.className='mespd'")&&hz.includes("document.querySelector('.mecar')"),'speed label on the car');
assert(hz.includes("$i('fLay')")&&hz.includes("r.top-S-10"),'limit sign sits above the layers button');
assert(css.includes('rotate(calc(-1 * var(--mr,0deg))) translateY(36px)'),'label stays upright when the map turns');
console.log('carspd328 ok');
