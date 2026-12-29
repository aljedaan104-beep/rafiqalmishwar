const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
const AIR={ap:null,apP:null};let calls=0,mode='fail';const navigator={onLine:true};
const c={AIR,navigator,AbortController,setTimeout,clearTimeout,fetch:async()=>{calls++;return {ok:mode!=='fail',json:async()=>mode==='invalid'?{}:{a:[]}}}};
vm.createContext(c);vm.runInContext(s.slice(s.indexOf('async function airports()'),s.indexOf('const apName')),c);
(async()=>{assert.match(c.airportStatus(),/جاري/);await Promise.allSettled([c.airports(),c.airports()]);assert.equal(calls,1);assert.equal(AIR.apP,null);assert.match(c.airportStatus(),/airRetryAp/);navigator.onLine=false;assert.match(c.airportStatus(),/لا يوجد اتصال/);navigator.onLine=true;mode='invalid';await assert.rejects(c.airports());assert.equal(AIR.apError,true);mode='ok';const p=c.airports();assert.match(c.airportStatus(),/جاري/);await p;assert.equal(AIR.apError,false);assert.match(c.airportStatus(),/لا توجد بيانات/);await c.airports();assert.equal(calls,3);console.log('airportux296 PASS')})().catch(e=>{console.error(e);process.exitCode=1});
