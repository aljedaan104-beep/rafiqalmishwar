// 34.0 وضع القيادة الخفيف: انحذفت اللوحة الكبيرة
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(css.includes('body.dvlean #drive{display:none!important}'),'big panel never shows');
assert(hz.includes("['dvTurn','dvAdvice'].forEach")&&hz.includes("T.appendChild(e)"),'turn guidance and advice moved to the top');
for(const k of['end','mute','dest','more'])assert(hz.includes(`data-k="${k}"`),'bar button '+k);
assert(hz.includes("!(drv.spd<5&&nc.d<60)"),'no camera alert when standing at it');
assert(!/dvgrip|dvHide|dvTopFree/.test(hz),'old drag/hide code removed');
console.log('lean340 ok');
