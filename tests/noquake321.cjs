// 32.1: الزلازل والبراكين انحذفت، وبطاقة التفاصيل (qkShow) باقية لأن المحلات والعلامات ونقطة الخريطة تستخدمها
const assert=require('node:assert/strict'),fs=require('node:fs');let n=0;const R=p=>fs.readFileSync(__dirname+'/../'+p,'utf8'),X=p=>fs.existsSync(__dirname+'/../'+p);
assert.ok(!X('js/24-quakes.js')&&!X('js/min/24-quakes.js'));n++;
const all=fs.readdirSync(__dirname+'/../js').filter(f=>f.endsWith('.js')).map(f=>R('js/'+f)).join('\n')+R('index.html')+R('css/app.css');
assert.doesNotMatch(all,/earthquake\.usgs|qkApply|volcDraw|الزلازل|البراكين|i-quake|i-volcano/);n++;
assert.match(R('js/24-card.js'),/^function qkShow\(html\)/m);n++;
assert.match(R('index.html'),/<script defer src="js\/min\/24-card\.js\?v=[0-9a-f]{8}"><\/script>/);n++;
for(const f of ['js/25-shops-map.js','js/29-near-marks.js','js/30-map-pick.js'])assert.match(R(f),/qkShow\(/);n++;
console.log('noquake321: '+n+' assertions PASS');
