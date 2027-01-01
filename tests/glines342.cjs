// 34.2 خطوط المسافات: كل عضو له خط لمدير الرحلة بس، ويشتغل مع 20
const fs=require('fs'),assert=require('assert'),vm=require('vm'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const src=R('js/42-group-lines.js'),idx=R('index.html'),v=R('js/13-views.js');
assert(idx.includes('js/min/42-group-lines.js?v='),'loaded in index');
assert(v.includes('id="mGLines"')&&v.includes("LS.set('rafiq.glines'")&&v.includes('ومدير الرحلة'),'menu toggle');
const body=src.slice(src.indexOf('function pairs'),src.indexOf('function clear'));
const hav=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const ctx={hav};vm.createContext(ctx);vm.runInContext(body+';this.pairs=pairs',ctx);
const pts=[...Array(21)].map((_,i)=>({id:'m'+i,n:'x'+i,p:[24.8+0.01*Math.cos(i),46.7+0.01*Math.sin(i*1.7)]}));
const P=ctx.pairs(pts,'m5');
assert.strictEqual(P.length,20,'one line per member to the owner');
assert(P.every(q=>q.a.id==='m5'&&q.b.id!=='m5'),'every line starts at the owner');
assert(Math.abs(P[0].d-hav(pts[5].p,P[0].b.p))<1e-6,'distance is to the owner');
assert.strictEqual(ctx.pairs(pts,'nobody').length,0,'no owner position = no lines');
console.log('glines342 ok');
