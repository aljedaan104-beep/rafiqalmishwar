// 35.6 رقم الإشعارات على أيقونة التطبيق: كل إشعار يزيد 1 (لين 99)، والفتح يصفّره
const assert=require('node:assert/strict'),fs=require('node:fs');
const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');
const fn=sw.slice(sw.indexOf("const BADGE="),sw.indexOf("self.addEventListener('message'"));
const store=new Map(),calls=[];
global.caches={open:async()=>({match:async k=>store.has(k)?{text:async()=>store.get(k)}:undefined,put:async(k,r)=>{store.set(k,await r.text())}})};
global.Response=class{constructor(b){this.b=b}async text(){return this.b}};
global.self={navigator:{setAppBadge:async n=>calls.push(n),clearAppBadge:async()=>calls.push(0)}};
const badgeAdd=new Function(fn+';return badgeAdd')();
(async()=>{await badgeAdd(1);await badgeAdd(1);await badgeAdd(1);assert.deepEqual(calls,[1,2,3]);
for(let i=0;i<120;i++)await badgeAdd(1);assert.equal(calls.at(-1),99,'cap 99');
await badgeAdd(0);assert.equal(calls.at(-1),0);await badgeAdd(1);assert.equal(calls.at(-1),1,'restarts after clear');
assert.ok(/e\.waitUntil\(badgeAdd\(1\)\)/.test(sw),'push adds');
const page=fs.readFileSync(__dirname+'/../js/43-calls.js','utf8');assert.ok(page.includes("navigator.clearAppBadge")&&page.includes("rfBadge:'clear'"),'page clears');
console.log('badge ok')})().catch(e=>{console.error(e);process.exit(1)});
