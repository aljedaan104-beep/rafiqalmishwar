const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const {default:w}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(__dirname+'/../worker/rafiq-ai.js')).toString('base64'));
const origin='https://rafiqalmishwar.com',store=new Map();let n=0;
global.caches={default:{match:async r=>{const v=store.get(r.url);return v?v.clone():undefined},put:async(r,res)=>{store.set(r.url,res)}}};
const ctx={waitUntil:p=>p};
const req=q=>new Request('https://worker.test/air'+q,{headers:{Origin:origin}});
const plane=(hex,seen,lat=24.8)=>({hex,flight:hex.toUpperCase(),lat,lon:46.6,alt_baro:10000,seen_pos:seen});
const run=async(lol,fi,q)=>{store.clear();global.fetch=async u=>{const s=String(u);const v=s.includes('adsb.lol')?lol:fi;if(v==='down')return new Response('x',{status:503});return new Response(JSON.stringify(s.includes('adsb.lol')?{ac:v}:{now:1,aircraft:v,resultCount:v.length}),{headers:{'content-type':'application/json'}})};const r=await w.fetch(req(q||'?lat=24.71&lon=46.67&dist=60'),{},ctx);return [r.status,await r.json()]};
// المصدرين يندمجون بدون تكرار، ونأخذ أحدث موقع
let [st,j]=await run([plane('aaa',5),plane('bbb',2)],[plane('bbb',1,24.9),plane('ccc',3)]);
assert.equal(st,200);n++;assert.equal(j.ac.length,3);n++;
assert.equal(j.ac.find(a=>a.hex==='bbb').lat,24.9,'newer position wins');n++;
assert.equal(j.src,'api.adsb.lol+opendata.adsb.fi');n++;
// واحد طايح: نرجع الثاني
[st,j]=await run('down',[plane('ccc',1)]);assert.equal(st,200);n++;assert.equal(j.ac.length,1);n++;assert.equal(j.src,'opendata.adsb.fi');n++;
// واحد فاضي: المصدر يكون اللي فيه طيارات بس
[st,j]=await run([],[plane('ddd',1)]);assert.equal(j.src,'opendata.adsb.fi');n++;
// الاثنين طايحين
[st]=await run('down','down');assert.equal(st,502);n++;
// التطبيق: الزر ما يولّع أثناء التعريف، ويعرض اسم المصدرين
const air=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
assert.match(air,/setAttribute\('aria-pressed',on&&!AIR\.intro\?'true':'false'\)/);n++;
assert.match(air,/includes\('\+'\)\?'adsb\.lol و adsb\.fi'/);n++;
console.log('airmerge313: '+n+' assertions PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
