// 32.2 شاشة المبتدئ: ثلاث أوضاع وبطاقة وشريط بثلاث أزرار
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../js/40-modes.js','utf8'),dock=fs.readFileSync(__dirname+'/../js/35-dock.js','utf8'),idx=fs.readFileSync(__dirname+'/../index.html','utf8'),views=fs.readFileSync(__dirname+'/../js/13-views.js','utf8');
for(const m of['barr','safar','mashwar'])assert(src.includes(m+':{n:'),'mode '+m);
assert(/js\/min\/40-modes\.js\?v=[0-9a-f]{8}/.test(idx),'40-modes loaded');
assert(fs.existsSync(__dirname+'/../js/min/40-modes.js'),'min built');
assert(dock.includes("['voice','mic','رفيق']")&&!dock.includes("['journeys','nav','مشاويري'],['nearby'"),'dock has 3 buttons');
assert(views.includes('data-go="${k}"'),'journeys/nearby tools moved into the menu');
assert(src.includes("if(body.classList.contains('rfMC'))"),'place() guards against observer loops');
assert(src.includes('falcon-wide.svg'),'picker waits for the intro falcon');
console.log('modes322 ok');
