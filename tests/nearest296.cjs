const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
const fn=src.slice(src.indexOf('function nearest('),src.indexOf('// ===== الطائرات حولك'));
const ctx={AIR:{ap:[]},hav:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])};vm.createContext(ctx);vm.runInContext(fn,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
let seed=42;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
let checks=0;
for(const size of [0,1,5,40,41,1000,10000]){
 ctx.AIR.ap=Array.from({length:size},(_,id)=>({id,ll:[Math.floor(rnd()*90),Math.floor(rnd()*180)]}));
 for(const n of [0,1,5,40])for(const ll of [[0,0],[24,46],[90,180]]){
 const expected=ctx.AIR.ap.map(a=>({a,d:ctx.hav(ll,a.ll)})).sort((a,b)=>a.d-b.d).slice(0,n);
 assert.deepEqual(plain(ctx.nearest(ll,n)),expected);checks++;
 }
}
console.log('nearest equivalence:',checks,'PASS');
