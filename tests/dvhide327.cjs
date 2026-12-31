// 32.7 زر إخفاء لوحة القيادة، وشريط البحث يطلع فوق لما اللوحة مو فوق
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(hz.includes("hb.id='dvHide'")&&hz.includes("sh.id='dvShow'"),'hide + show buttons');
assert(hz.includes("e.target.closest('#dvHide')")&&hz.includes('},true);'),'hide is caught before the mini-expand capture listener');
assert(css.includes('body.driving.dvTopFree:has(#drive.dvmini) .top{top:max(8px'),'search bar goes back to the top');
console.log('dvhide327 ok');
