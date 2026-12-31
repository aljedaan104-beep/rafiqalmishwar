// 32.6 لوحة القيادة تتحرك وتحفظ مكانها
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),css=R('css/app.css');
assert(hz.includes("g.className='dvgrip'")&&hz.includes("'rafiq.dvpos'"),'grip + saved position');
assert(hz.includes("P.style.setProperty('left',x+'px','important')"),'inline left beats the stylesheet');
assert(!/#drive\.dvmoved\{[^}]*inset:auto/.test(css),'dvmoved must not reset left/top');
assert(hz.includes("document.addEventListener('click',stop,{capture:true,once:true})"),'a drag is not a tap that expands the mini panel');
console.log('dvmove326 ok');
