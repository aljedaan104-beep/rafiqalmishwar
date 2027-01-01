// 34.1 خطوط المسافات بين الربع: كل واحد له خط لأقرب واحد، بدون تكرار، ويشتغل مع 20
const fs=require('fs'),assert=require('assert'),vm=require('vm'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const src=R('js/42-group-lines.js'),idx=R('index.html'),v=R('js/13-views.js');
assert(idx.includes('js/min/42-group-lines.js?v='),'loaded in index');
assert(v.includes('id="mGLines"')&&v.includes("LS.set('rafiq.glines'"),'menu toggle');
// نشغّل دالة الأزواج على 20 نقطة
const body=src.slice(src.indexOf('function pairs'),src.indexOf('function clear'));
const hav=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const ctx={hav};vm.createContext(ctx);vm.runInContext(body+';this.pairs=pairs',ctx);
const pts=[...Array(21)].map((_,i)=>({id:'m'+i,n:'x'+i,p:[24.8+0.01*Math.cos(i),46.7+0.01*Math.sin(i*1.7)]}));
const P=ctx.pairs(pts);
assert(P.length>=11&&P.length<=21,'one line per person at most: '+P.length);
const keys=P.map(q=>[q.a.id,q.b.id].sort().join('|'));assert(new Set(keys).size===keys.length,'no duplicate lines');
for(const x of pts){const near=pts.filter(y=>y!==x).reduce((b,y)=>hav(x.p,y.p)<hav(x.p,b.p)?y:b);assert(keys.includes([x.id,near.id].sort().join('|')),'nearest of '+x.id)}
console.log('glines341 ok');
