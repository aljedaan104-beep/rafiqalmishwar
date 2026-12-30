// 32.0: Leaflet داخل التطبيق (يشتغل بدون نت)، والتنسيقات في ملف يحفظه الجوال، وزر التحديث ما يطلع لأول زيارة
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');let n=0;const R=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const idx=R('index.html');
assert.doesNotMatch(idx,/cdnjs|<style/,'no CDN leaflet, no inline CSS');n++;
assert.ok(idx.length<40000,'index.html small: '+idx.length);n++;
for(const f of ['js/vendor/leaflet-1.9.4.js','css/leaflet-1.9.4.css','css/app.min.css']){const m=idx.match(new RegExp(f.replace(/[./]/g,'\\$&')+'\\?v=([0-9a-f]{8})'));assert.ok(m,f);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/../'+f)).digest('hex').slice(0,8),m[1],f+' hash');}n++;
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/../js/vendor/leaflet-1.9.4.js')).digest('hex').slice(0,16),'db49d009c841f5ca','official leaflet 1.9.4');n++;
const rel=JSON.parse(R('app-release.js').match(/const RAFIQ_RELEASE = (\{[\s\S]*\});/)[1]);
assert.deepEqual(rel.remote,[]);assert.ok(rel.local.some(x=>x.url.startsWith('js/vendor/leaflet')));n++;
assert.match(R('js/00-pwa.js'),/if\(!navigator\.serviceWorker\?\.controller&&!installed\)return;/);n++;
console.log('speed320: '+n+' assertions PASS');
