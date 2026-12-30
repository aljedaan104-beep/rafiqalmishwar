const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={console};vm.createContext(ctx);ctx.globalThis=ctx;
vm.runInContext(fs.readFileSync(__dirname+'/../js/00-place-providers.js','utf8'),ctx);
const P=ctx.RafiqProviders;let n=0;const eq=(a,b,m)=>{assert.equal(a,b,m);n++};
// الجملة اللي قالها صاحب المشروع، وصيغ قريبة
eq(P.placeWords('العزيز وصلني لأقرب مكتبة على طريقي'),'اقرب مكتبه علي طريقي');
eq(P.placeWords('يا رفيق وديني لأقرب صيدلية'),'اقرب صيدليه');
eq(P.placeWords('خذني الى اقرب مسجد'),'اقرب مسجد');
eq(P.nearby('وصلني لأقرب مكتبة'),'مكتبه');
eq(P.nearby('اقرب قرطاسية'),'مكتبه');
eq(P.nearby('مكتبة قريبة مني'),'مكتبه');
eq(P.nearby('مكتبة جرير'),undefined,'brand names stay a name search');
eq(P.nearby('أقرب مكتبة'),'مكتبه');
// ما نكسر القديم
eq(P.nearby('اقرب محطة بنزين'),'محطه وقود');eq(P.nearby('وين اقرب جامع'),'مسجد');
eq(P.placeWords('العزيزية'),'العزيزيه','a place name starting with العزيز is untouched');
// الترتيب يطابق المكتبات فقط
const c={lat:24.7,lng:46.7},rows=[{n:'مكتبة الرشد',lat:24.701,lng:46.7,d:'مكتبة',shop:true},{n:'مطعم',lat:24.7005,lng:46.7,d:'مطعم',shop:true},{n:'قرطاسية النور',lat:24.71,lng:46.7,d:'مكتبة',shop:true}];
rows.push({n:'Computer House بيت الكمبيوتر',lat:24.7002,lng:46.7,d:'مكتبة',shop:true},{n:'Professional Game محترف ألعاب',lat:24.7001,lng:46.7,d:'مكتبة',shop:true});
const r=P.rank('أقرب مكتبة',rows,c);eq(r.length,2);eq(r[0].n,'مكتبة الرشد');
// على الطريق
const voice=fs.readFileSync(__dirname+'/../js/07-voice.js','utf8'),places=fs.readFileSync(__dirname+'/../js/10-compass-places.js','utf8');
assert.match(voice,/\|مكتبه\|قرطاسيه\) \(علي طريقي/);n++;
assert.match(voice,/if\(!route\)\{if\(req\.prayer\)/);n++;
assert.match(places,/'books music and video store':'مكتبة','office supply store':'مكتبة'/);n++;
console.log('library312: '+n+' assertions PASS');
