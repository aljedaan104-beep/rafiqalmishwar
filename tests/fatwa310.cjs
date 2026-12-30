const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../js/13-views.js','utf8');
const m=src.match(/const RF_TRAVEL_FATWAS=(\[[\s\S]*?\]);\n/);assert.ok(m,'data block');
const rows=JSON.parse(m[1]);let n=0;
assert.ok(rows.length>=20);
const topics=new Set(['الصلاة','الصيام','الطهارة','الطائرة']),urls=new Set();
for(const r of rows){
  assert.equal(r.length,5);assert.ok(['baz','uth'].includes(r[0]));assert.ok(topics.has(r[1]));
  assert.ok(r[2].length>5&&r[3].length>20);
  const u=new URL(r[4]);assert.equal(u.protocol,'https:');
  assert.ok(r[0]==='baz'?u.hostname==='binbaz.org.sa'&&/^\/fatwas\/\d+\//.test(u.pathname):/(^|\.)binothaimeen\.net$/.test(u.hostname));
  assert.ok(!urls.has(r[4]));urls.add(r[4]);n+=6;
}
assert.ok(rows.some(r=>r[0]==='baz')&&rows.some(r=>r[0]==='uth'));
assert.match(src,/href="\$\{esc\(url\)\}" target="_blank" rel="noopener noreferrer"/);
assert.match(fs.readFileSync(__dirname+'/../js/35-dock.js','utf8'),/if\(page==='home'\)return 'home';\n return 'more'/); // 32.2: أي صفحة غير الخريطة (ومنها الفتاوى) تتبع «المزيد»
console.log('fatwa310: '+(n+4)+' assertions PASS ('+rows.length+' fatwas)');
