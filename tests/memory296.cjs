const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
(async()=>{const AIR={ac:[]};let requests=0;const c={AIR,view:'air',RafiqConfig:{workerFetch:async()=>{requests++;return {ok:true,json:async()=>({route:[]})}}},airports:async()=>{},drawPlanes(){},setView(){}};vm.createContext(c);vm.runInContext(s.slice(s.indexOf("AIR.sel='';"),s.indexOf('const apAr=')),c);
for(let i=0;i<200;i++){const a={id:'id'+i,cs:'ABC'+i,ll:[24,46]};AIR.ac=[a];c.openPlane(a.id);await c.planeRoute(a);await Promise.resolve();assert.equal(Object.keys(AIR.trail).length,1);assert.ok(Object.keys(AIR.routes).length<=64)}
assert.equal(requests,200);await c.planeRoute(AIR.ac[0]);assert.equal(requests,200);assert.equal(Object.keys(AIR.routes).length,64);console.log('memory296 PASS: 200 selections, 1 trail, 64 route entries');})().catch(e=>{console.error(e);process.exitCode=1});
