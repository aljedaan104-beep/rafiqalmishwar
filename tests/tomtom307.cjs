const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const {default:w}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(__dirname+'/../worker/rafiq-ai.js')).toString('base64'));
const origin='https://rafiqalmishwar.com',store=new Map(),urls=[];
global.caches={default:{match:async r=>{const v=store.get(r.url);return v?v.clone():undefined},put:async(r,res)=>{store.set(r.url,res)}}};
global.fetch=async u=>{urls.push(String(u));return new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}})};
const waits=[],ctx={waitUntil:p=>waits.push(p)};
const req=(q,o=origin)=>new Request('https://worker.test/tt'+q,{headers:o?{Origin:o}:{}});
// بدون مفتاح
assert.equal((await w.fetch(req('?z=5&x=20&y=13'),{},ctx)).status,503);
const env={TOMTOM_KEY:' secret-tt '};
// بدون Origin مسموح
assert.equal((await w.fetch(req('?z=5&x=20&y=13',''),env,ctx)).status,403);
// قيم غلط
for(const q of ['?z=5&x=32&y=1','?z=-1&x=0&y=0','?z=23&x=0&y=0','?z=a&x=0&y=0','?z=1&x=0'])assert.equal((await w.fetch(req(q),env,ctx)).status,400,q);
assert.equal(urls.length,0);
// أول طلب يروح TomTom بالعربي و512، والمفتاح ما يطلع في الرد
let r=await w.fetch(req('?z=5&x=20&y=13'),env,ctx);await Promise.all(waits);
assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/png');assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
assert.equal(urls.length,1);assert.match(urls[0],/^https:\/\/api\.tomtom\.com\/map\/1\/tile\/basic\/main\/5\/20\/13\.png\?key=secret-tt&tileSize=512&language=ar$/);
assert.ok(!JSON.stringify([...r.headers]).includes('secret'));
// الطلب الثاني من الذاكرة المؤقتة
r=await w.fetch(req('?z=5&x=20&y=13'),env,ctx);assert.equal(r.status,200);assert.equal(urls.length,1);assert.equal((await r.arrayBuffer()).byteLength,4);
// الحد اليومي
r=await w.fetch(req('?z=6&x=1&y=1'),{...env,TT_TILES_DAY:'1'},ctx);assert.equal(r.status,429);assert.equal(urls.length,1);
// خطأ من TomTom
global.fetch=async()=>new Response('no',{status:403});
r=await w.fetch(req('?z=7&x=1&y=1'),env,ctx);assert.equal(r.status,502);
// POST ممنوع
assert.equal((await w.fetch(new Request('https://worker.test/tt?z=1&x=0&y=0',{method:'POST',headers:{Origin:origin},body:'{}'}),env,ctx)).status,405);
// التطبيق: المسار مسموح في workerFetch، و«عامة» تستخدم TomTom وترجع لـ Esri إذا فشل
const cfg=fs.readFileSync(__dirname+'/../js/00-config.js','utf8'),core=fs.readFileSync(__dirname+'/../js/01-core.js','utf8');
assert.match(cfg,/\\\/tt\\\?\[\^#\]\*/);
assert.match(core,/RafiqConfig\.workerUrl\+'\/tt\?z=\{z\}&x=\{x\}&y=\{y\}'/);
assert.match(core,/crossOrigin:'anonymous'/);
assert.match(core,/if\(tt\)LS\.set\('rafiq\.ttbad'/);
assert.doesNotMatch(core,/rafiq\.d5/);
assert.ok(core.includes("if(LS.get('rafiq.ttbad','')){LS.set('rafiq.ttbad','');if(!generic.rafiqTT)replaceRaster('gen','primary')}"));
console.log('tomtom307: 28 assertions PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
